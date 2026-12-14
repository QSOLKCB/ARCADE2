import {expect,test} from "bun:test";
import {createMixer,VOICES} from "../tempest/sound.js";
import {createDelivery} from "../tempest/events.js";
import {U} from "../tempest/levels.js";

// Deterministic scheduling spy. The native signal tests use separate real
// AudioNodes in scripts/tempest-audio.js rather than this accounting model.
function output() {
  const ctx={currentTime:0,state:"running",sampleRate:48000,destination:{},
    starts:0,writes:0,volumes:[],createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),
    resume() { this.state="running"; }};
  const node=properties=>({connect(next){return next;},disconnect(){},...properties});
  function set(value,time) {
    if (!Number.isFinite(value)||time<ctx.currentTime) throw Error("bad schedule");
    ctx.writes++;
    this.value=value;
  }
  const param=()=>({setValueAtTime:set,setTargetAtTime:set,linearRampToValueAtTime:set,
    exponentialRampToValueAtTime:set,cancelScheduledValues(){}});
  ctx.createGain=()=>{
    const gain=param();
    ctx.volumes.push(gain);
    return node({gain});
  };
  ctx.createDynamicsCompressor=()=>node({threshold:param(),ratio:param(),attack:param(),release:param()});
  ctx.createStereoPanner=()=>node({pan:param()});
  ctx.createOscillator=()=>node({frequency:param(),start(){ctx.starts++;}});
  ctx.createBufferSource=()=>node({playbackRate:param(),start(){ctx.starts++;}});
  return ctx;
}
const event=(id,type="impact",kind="")=>Object.freeze({id,type,kind,x:80*U});
const sample=(tick,events,ended=null)=>Object.freeze({
  tick,events:Object.freeze(events),x:30*U,boss:false,level:0,ended
});
const flood=(n,start=1)=>Array.from({length:n},(_,i)=>event(start+i));
async function start() {
  const ctx=output(), mixer=createMixer(()=>ctx);
  mixer.volumes({music:0});
  mixer.playing(true);
  expect(await mixer.toggleSound()).toBe(true);
  expect(ctx.starts).toBe(24);
  return {ctx,mixer};
}

test("equal-priority saturation, independent timbres and higher-priority preemption",async()=>{
  const {ctx,mixer}=await start();
  // Four impacts occupy every sine and noise slot. A fifth loses both layers.
  mixer.tick(sample(1,flood(5)));
  expect(mixer.stats()).toMatchObject({limit:24,voices:8,accepted:8,refused:2,stolen:0});
  // Explosion takes one sine, two noise slots and one free triangle.
  mixer.tick(sample(2,[event(6,"explosion")]));
  expect(mixer.stats()).toMatchObject({voices:9,accepted:12,refused:2,stolen:3});
  // Sustained weak hits cannot steal a powerful arrival.
  mixer.tick(sample(3,flood(30,7)));
  expect(mixer.stats()).toMatchObject({voices:9,accepted:12,refused:62,stolen:3});
  ctx.currentTime=1;
  expect(mixer.stats().voices).toBe(0);
  mixer.tick(sample(4,flood(4,37)));
  expect(mixer.stats()).toMatchObject({voices:8,accepted:20,refused:62,stolen:3});
  expect(ctx.starts).toBe(24);
});

test("consumer identity, duplicate samples and independent restart transport",async()=>{
  const {ctx,mixer}=await start();
  const delivery=createDelivery(["audio","flash"]);
  const first=event(1), pair=[first,first,event(2)];
  const admitted=[];
  delivery.accept("audio",pair,e=>admitted.push(e));
  delivery.accept("flash",pair,()=>{});
  const a=sample(1,admitted);
  mixer.tick(a);
  expect(mixer.stats().accepted).toBe(4);
  const writes=ctx.writes;
  mixer.tick(a);
  delivery.accept("audio",pair,()=>{throw Error("double delivery");});
  expect(delivery.stats.audio).toEqual({last:2,accepted:2,suppressed:4});
  expect(ctx.writes).toBe(writes);
  mixer.playing(false);
  expect(mixer.stats().voices).toBe(0);
  mixer.playing(true);
  mixer.tick(a);
  expect(mixer.stats().accepted).toBe(4);
  mixer.reset();
  mixer.tick(sample(1,[first]));
  expect(mixer.stats()).toMatchObject({accepted:2,voices:2});
  mixer.tick(sample(2,[event(2,"clear")],"won"));
  mixer.playing(false);
  expect(mixer.stats().voices).toBeGreaterThan(0);
  mixer.reset();
  expect(mixer.stats().voices).toBe(0);
  expect(ctx.starts).toBe(VOICES);
});

test("muting and context suspension drop events without queueing a burst",async()=>{
  const {ctx,mixer}=await start();
  mixer.tick(sample(1,[event(1,"explosion")]));
  expect(mixer.stats().voices).toBe(4);
  ctx.state="suspended";
  ctx.onstatechange();
  expect(mixer.stats().voices).toBe(0);
  mixer.tick(sample(2,flood(18)));
  ctx.state="running";
  ctx.onstatechange();
  mixer.tick(sample(3,[]));
  expect(mixer.stats()).toMatchObject({voices:0,skipped:18});
  mixer.volumes({master:0});
  mixer.tick(sample(4,flood(8)));
  mixer.volumes({master:1,sfx:0});
  mixer.tick(sample(5,flood(10)));
  expect(await mixer.toggleSound()).toBe(false);
  mixer.volumes({sfx:1});
  mixer.tick(sample(6,flood(4)));
  expect(await mixer.toggleSound()).toBe(true);
  mixer.tick(sample(7,[]));
  expect(mixer.stats()).toMatchObject({voices:0,accepted:4,skipped:40,muted:false});
  expect(ctx.starts).toBe(VOICES);
});

test("unavailable output, failed resume and failed live scheduling degrade locally",async()=>{
  const missing=createMixer(()=>{throw Error("no audio");});
  expect(await missing.toggleSound()).toBe(false);
  expect(missing.stats()).toMatchObject({state:"unavailable",voices:0});
  const suspended=output();
  suspended.resume=()=>Promise.reject(Error("denied"));
  const refused=createMixer(()=>suspended);
  expect(await refused.toggleSound()).toBe(false);
  expect(refused.stats()).toMatchObject({state:"unavailable",voices:0});
  const {ctx,mixer}=await start();
  for (const v of ctx.volumes) v.setValueAtTime=()=>{throw Error("device lost");};
  mixer.tick(sample(1,flood(4)));
  expect(mixer.stats()).toMatchObject({state:"unavailable",voices:0});
  mixer.reset();
  expect(await mixer.toggleSound()).toBe(false);
});

test("muted, absent, suspended and oversubscribed audio leave the replay receipt intact",async()=>{
  const {create,digest,step,B}=await import("../tempest/sim.js");
  const receipts=[];
  for (const mode of ["headless","audible","muted","unavailable","suspended","overloaded"]) {
    const s=create(),ctx=output(),delivery=createDelivery(["audio"]);
    const mixer=createMixer(()=>{
      if (mode==="unavailable") throw Error("missing device");
      return ctx;
    });
    if (mode!=="headless") {
      mixer.playing(true);
      await mixer.toggleSound();
      if (mode==="muted") await mixer.toggleSound();
      if (mode==="suspended") {
        ctx.state="suspended";
        ctx.onstatechange();
      }
    }
    for (let n=0;n<900 && !s.ended;n++) {
      const held=B.fire | (n%80<24 ? B.jump:0);
      step(s,{x:1,ax:1,ay:0,held,pressed:(n===0?B.fire:0)|(n%80===0?B.jump:0)});
      if (mode==="headless") continue;
      ctx.currentTime=n/60;
      const events=[];
      delivery.accept("audio",s.events,e=>events.push(Object.freeze({...e})));
      // Inject overload only in the consumer. No synthetic events enter the world.
      if (mode==="overloaded") events.push(...flood(16,s.tick*1000));
      mixer.tick(Object.freeze({tick:s.tick,level:s.level,boss:s.arena,x:s.p.x+s.p.w/2,
        events:Object.freeze(events),ended:s.ended}));
    }
    const stats=mixer.stats();
    if (mode==="overloaded") {
      expect(stats.refused).toBeGreaterThan(0);
      expect(stats.peak).toBeLessThanOrEqual(24);
    } else if (mode==="audible") {
      expect(stats.accepted).toBeGreaterThan(0);
      expect(stats.state).toBe("running");
    } else expect(stats.accepted).toBe(0);
    receipts.push(await digest(s));
  }
  expect(new Set(receipts).size).toBe(1);
});
