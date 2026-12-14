import {expect,test} from "bun:test";
import {createMixer,VOICES} from "../lancer/sound.js";
import {createDelivery} from "../tempest/events.js";
import {create,step,digest} from "../lancer/sim.js";

// Measure graph ownership and scheduled writes independently of native sample
// analysis. Writes after failure are visible even if their volume is zero.
function recorder() {
  const ctx={currentTime:0,sampleRate:48000,destination:{},state:"running",
    writes:0,tables:[],sources:[],async resume() { this.state="running"; }};
  function write(value,t) {
    if (!Number.isFinite(value) || !Number.isFinite(t) || t<ctx.currentTime) throw Error("bad schedule");
    ctx.writes++;
  }
  const param=()=>({setTargetAtTime:write,setValueAtTime:write,cancelScheduledValues(){},
    linearRampToValueAtTime:write,exponentialRampToValueAtTime:write});
  const node=values=>({...values,connect(next){return next;},disconnect(){}});
  ctx.createBuffer=(_,n)=>{
    const table=new Float32Array(n);
    ctx.tables.push(table);
    return {getChannelData:()=>table};
  };
  ctx.createBufferSource=()=>node({playbackRate:param(),start(){ctx.sources.push(this);}});
  ctx.createDynamicsCompressor=()=>node({threshold:param(),ratio:param()});
  ctx.createGain=()=>node({gain:param()});
  ctx.createStereoPanner=()=>node({pan:param()});
  return ctx;
}
const event=(id,type="fire",kind="pulse")=>Object.freeze({id,type,kind,x:64*16});
const frame=(tick,events=[],patch={})=>Object.freeze({level:0,boss:false,x:48*16,events:Object.freeze(events),tick,...patch});
const salvo=(count=5)=>Array.from({length:count},(_,i)=>event(i+1));
async function transport() {
  const ctx=recorder(),output=createMixer(()=>ctx);
  output.volumes({music:0});
  output.playing(true);
  expect(await output.toggleSound()).toBe(true);
  return {ctx,output};
}

test("a warning can preempt lower priority launches on a matching channel only",async()=>{
  const {ctx,output}=await transport();
  expect(ctx.sources.length).toBe(24);
  expect(ctx.tables.map(a=>a.length)).toEqual([256,256,256,16384]);
  expect(ctx.sources.every(v=>v.loop)).toBe(true);
  // Five pulse activations share two four-slot banks.
  output.tick(frame(1,salvo()));
  expect(output.stats()).toMatchObject({voices:8,accepted:8,refused:2,stolen:0});
  output.tick(frame(2,[event(6,"activate")]));
  // The signal has one full bank and one previously unused timbre.
  expect(output.stats()).toMatchObject({voices:9,accepted:10,refused:2,stolen:1});
  output.tick(frame(3,[event(7)]));
  expect(output.stats()).toMatchObject({voices:9,accepted:10,refused:4,stolen:1});
  ctx.currentTime=.5;
  expect(output.stats().voices).toBe(0);
  output.tick(frame(4,[event(8,"enemy","beam")]));
  expect(output.stats()).toMatchObject({voices:3,accepted:13,peak:9});
  expect(ctx.sources.length).toBe(VOICES);
});

test("observer redelivery, pause, mute and context losses cannot queue deferred notes",async()=>{
  const {ctx,output}=await transport(),delivery=createDelivery(["audio"]);
  const batch=[event(1),event(1),event(2,"fire","module")],admitted=[];
  delivery.accept("audio",batch,e=>admitted.push(e));
  const f=frame(1,admitted);
  output.tick(f);
  const writes=ctx.writes;
  output.tick(f);
  delivery.accept("audio",batch,()=>{throw Error("duplicate");});
  expect(ctx.writes).toBe(writes);
  expect(output.stats()).toMatchObject({voices:3,accepted:3});
  output.playing(false);
  expect(output.stats().voices).toBe(0);
  output.playing(true);
  ctx.state="suspended";
  ctx.onstatechange();
  output.tick(frame(2,salvo()));
  ctx.state="running";
  ctx.onstatechange();
  output.tick(frame(3));
  expect(output.stats()).toMatchObject({voices:0,skipped:5});
  output.volumes({master:0});
  output.tick(frame(4,salvo()));
  output.volumes({master:1,sfx:0});
  output.tick(frame(5,salvo()));
  expect(await output.toggleSound()).toBe(false);
  output.volumes({sfx:1});
  output.tick(frame(6,salvo()));
  expect(await output.toggleSound()).toBe(true);
  output.tick(frame(7));
  expect(output.stats()).toMatchObject({voices:0,skipped:20,accepted:3,muted:false});
  output.reset();
  output.tick(frame(1,[event(1,"clear")],{ended:"won"}));
  output.playing(false);
  expect(output.stats()).toMatchObject({voices:4,accepted:4,skipped:0});
  output.reset();
  expect(output.stats().voices).toBe(0);
  expect(ctx.sources.length).toBe(VOICES);
});

test("flight and guardian phrases restart without source growth even in rapid catch-up",async()=>{
  const {ctx,output}=await transport();
  output.volumes({music:.5});
  for (let i=0;i<7200;i++) {
    ctx.currentTime=Math.floor(i/6)*.1;
    output.tick(frame(i+1,[event(i+1)],{level:Math.floor(i/1200),boss:i%1200>=600}));
    if (output.stats().voices>VOICES) throw Error("voice overflow");
  }
  expect(ctx.sources.length).toBe(VOICES);
  expect(output.stats().notes).toBeGreaterThan(800);
  expect(output.stats().refused).toBeGreaterThan(0);
  expect(output.stats().state).toBe("running");
});

test("device absence, denied resume and runtime errors stay local to the sound consumer",async()=>{
  const missing=createMixer(()=>{throw Error("unavailable");});
  expect(await missing.toggleSound()).toBe(false);
  const denied=recorder();
  denied.resume=async()=>{throw Error("denied");};
  const suspended=createMixer(()=>denied);
  expect(await suspended.toggleSound()).toBe(false);
  const {ctx,output}=await transport();
  for (const v of ctx.sources) v.playbackRate.setValueAtTime=()=>{throw Error("device lost");};
  output.tick(frame(1,salvo()));
  for (const mixer of [missing,suspended,output]) {
    expect(mixer.stats()).toMatchObject({voices:0,state:"unavailable"});
    mixer.reset();
    expect(await mixer.toggleSound()).toBe(false);
  }
});

test("same decisions and receipt with unavailable, suspended, muted, audible and saturated sound",async()=>{
  const receipts=new Set();
  for (const mode of ["headless","audible","missing","suspended","muted","saturated"]) {
    const s=create("lancer-master-meridian","rush"),ctx=recorder();
    const out=createMixer(()=>{
      if (mode==="missing") throw Error("unavailable");
      return ctx;
    });
    if (mode!=="headless") {
      await out.toggleSound();
      out.playing(true);
      if (mode==="muted") await out.toggleSound();
      if (mode==="suspended") { ctx.state="suspended"; ctx.onstatechange(); }
    }
    let warnings=0;
    const delivery=createDelivery(["audio"]),overload=salvo(20);
    for (let i=0;i<620 && !s.ended;i++) {
      step(s,{x:0,y:(i%120<60?1:-1),held:1,pressed:i===0?1:0});
      if (s.reservations.some(r=>r.left)) warnings++;
      if (mode==="headless") continue;
      const observed=[];
      delivery.accept("audio",s.events,e=>observed.push(Object.freeze({...e})));
      // Saturate the downstream scheduler only, after gameplay event admission.
      if (mode==="saturated") observed.push(...overload);
      ctx.currentTime=i/60;
      out.tick(frame(s.tick,observed,{x:s.p.x+s.p.w/2,boss:!!s.boss,ended:s.ended}));
    }
    expect(warnings).toBeGreaterThan(0);
    expect(s.stats.fired).toBeGreaterThan(0);
    if (mode==="saturated") expect(out.stats().refused).toBeGreaterThan(1000);
    else if (mode==="audible") expect(out.stats().accepted).toBeGreaterThan(0);
    else expect(out.stats().accepted).toBe(0);
    receipts.add(await digest(s));
  }
  expect(receipts.size).toBe(1);
});
