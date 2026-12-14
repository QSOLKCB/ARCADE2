// Optional local Chrome benchmark. The command stream comes from the same
// tick-zero pilot as the race checks. The harness does not access a live run.
import assert from "node:assert/strict";
import {checkBrowser,manualFrames} from "./browser.js";
import {create,step,digest} from "../tempest/sim.js";
import {route} from "./tempest-route.js";
import {makePool,burst,evolve} from "../tempest/effects.js";

const inputs=route("100"), s=create("flow","100");
const batches=[];
for (const i of inputs) {
  step(s,i);
  batches.push(s.events);
}
assert.equal(s.ended,"won");
const receipt=await digest(s);
console.log("Objectives",receipt);

function quantiles(samples) {
  const order=samples.slice().sort((a,b)=>a-b);
  const q=p=>+order[Math.ceil(p*order.length)-1].toFixed(3);
  return {n:order.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)};
}

// Same particle kernels, event recipes, slots and update order. The alternate
// policy replaces retired slot objects before reuse. Alternate measurement
// order to reduce bias. This isolates one allocation decision in Bun.
function measure(fresh) {
  const opts={profile:"spectacle",motion:1}, pool=makePool(opts);
  let replaced=0;
  const begin=performance.now();
  for (const batch of batches) {
    const end=pool.count;
    evolve(pool,opts);
    if (fresh) for (let i=pool.count;i<end;i++) {
      pool.slots[i]={};
      replaced++;
    }
    for (const e of batch) burst(pool,e,opts);
  }
  const elapsed=performance.now()-begin;
  return {elapsed,replaced,peak:pool.peak,dropped:pool.dropped,count:pool.count,live:pool.slots.slice(0,pool.count)};
}
const series=[[],[]];
for (let round=0;round<14;round++) {
  const pair=[];
  for (const f of [round%2,1-round%2]) {
    const {elapsed,replaced,...state}=measure(f);
    if (round>=2) series[f].push(elapsed);
    if (f && round===0) console.log("Replacements",replaced);
    pair[f]=state;
  }
  assert.deepEqual(pair[0],pair[1]);
}
console.log("Bun particle pass ms",JSON.stringify({reuse:quantiles(series[0]),replace:quantiles(series[1])}));

await checkBrowser(async(page,base)=>{
  await page.addInitScript(manualFrames);
  await page.goto(base+"tempest/index.html");
  // Invoked from Playwright with user activation so the actual AudioContext
  // is running. No system audio capture or output device is required.
  for (const profile of ["classic","enhanced","spectacle","exhausted"]) {
    const result=await page.evaluate(async ({profile,inputs})=>{
      const {create,step,snapshot,digest}=await import("./sim.js");
      const {createObserver}=await import("./observer.js");
      const {render}=await import("./render.js");
      const sound=await import("./sound.js");
      const opts={profile:profile==="exhausted"?"spectacle":profile,motion:1,shake:true,flashes:true,speed:1};
      if (profile==="exhausted") opts.capacity=0;
      const s=create("flow","100"), o=createObserver();
      o.reset(snapshot(s),opts);
      if (sound.audioStats().muted) await sound.toggleSound();
      sound.playing(true);
      const canvas=document.createElement("canvas");
      canvas.width=480; canvas.height=270;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      const samples=[];
      let maxEvents=0,peakBolts=0;
      for (const input of inputs) {
        const start=performance.now();
        step(s,input);
        const v=snapshot(s);
        o.tick(v,opts);
        render(ctx,v,null,{...opts,visual:o.visual});
        // Synchronise canvas work. This deliberately includes a one-pixel
        // readback and is neither a displayed frame interval nor an FPS test.
        ctx.getImageData(0,0,1,1);
        samples.push(performance.now()-start);
        if (o.visual.pool.count>o.visual.pool.capacity) throw Error("particle overflow");
        maxEvents=Math.max(maxEvents,v.events.length);
        peakBolts=Math.max(peakBolts,v.bolts.length);
        if (s.tick%120===0) {
          if (o.repeat()!==0) throw Error("consumer duplicate");
          await new Promise(resolve=>setTimeout(resolve,0));
        }
      }
      const {capacity,peak,dropped}=o.visual.pool;
      const audio=sound.audioStats();
      sound.playing(false);
      return {samples,capacity,peak,dropped,maxEvents,peakBolts,audio,
        events:s.eventCount,stats:o.delivery.stats,receipt:await digest(s)};
    },{profile,inputs});
    const {samples,...r}=result;
    console.log(profile,JSON.stringify({...r,frameMs:quantiles(samples)}));
    assert.equal(samples.length,inputs.length);
    assert.equal(r.receipt,receipt);
    assert.equal(r.events,s.eventCount);
    assert.equal(r.audio.state,"running");
    assert(r.audio.peak>0 && r.audio.peak<=r.audio.limit);
    assert(r.peak<=r.capacity);
    if (profile==="exhausted") assert(r.peak===0 && r.dropped>0);
    for (const row of Object.values(r.stats)) {
      assert.equal(row.accepted,s.eventCount);
      assert(row.suppressed>0);
    }
  }
});
