// Optional local Chrome. Measure live display scheduling separately from
// deterministic rendering workloads. Does not override RAF timestamps.
import assert from "node:assert/strict";
import {checkBrowser} from "./browser.js";
import {distribution} from "./performance-stats.js";

function report(info,samples) {
  const ms=Object.fromEntries(Object.entries(samples).map(([key,values])=>[key,distribution(values)]));
  console.log(JSON.stringify({...info,ms,samples}));
}

function instrument() {
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=callback=>raf(time=>{
    const start=performance.now();
    const probe=window.probe;
    if (probe) probe.tail=null;
    callback(time);
    const end=performance.now();
    if (!probe || probe.tail===null) return;
    const {samples}=probe;
    if (probe.previous!==undefined) samples.interval.push(time-probe.previous);
    samples.callback.push(end-start);
    samples.tail.push(end-probe.tail);
    probe.previous=time;
    if (samples.interval.length===120) {
      window.probe=null;
      probe.done({steps:probe.steps,droppedSeconds:probe.dropped,samples});
    }
  });
}

async function live(page,base,lab,round) {
  const editor=lab==="foundry";
  await page.goto(base+(lab==="core"?"":lab+"/")+"index.html");
  if (editor) await page.waitForFunction(()=>document.querySelector("#fingerprint").textContent.includes("SHA-256"));
  const {samples,...info}=await page.evaluate(async({base,editor})=>{
    const {FixedClock}=await import(base+"vendor/vanillajs/time.js");
    const original=FixedClock.prototype.advance;
    FixedClock.prototype.advance=function(...args) {
      const result=original.apply(this,args);
      const p=window.probe;
      if (p) {
        p.steps+=result.steps;
        p.dropped+=result.dropped;
        p.tail=performance.now();
      }
      return result;
    };
    return new Promise((done,reject)=>{
      window.probe={samples:{interval:[],callback:[],tail:[]},steps:0,dropped:0,done};
      setTimeout(()=>reject(Error("Incomplete RAF sample "+JSON.stringify(window.probe))),15000);
      document.getElementById(editor?"play":"start").click();
    });
  },{base,editor});
  report({work:"live",lab,round,...info},samples);
  assert(info.steps>0);
}

// Accelerated replay on a detached canvas. Keep snapshots, observers and
// explicit readback outside the render timer. No display cadence inferred.
async function draw(page,base,lab,profile) {
  const {route}=await import("./"+lab+"-route.js");
  const inputs=route("100",profile);
  const sim=await import("../"+lab+"/sim.js");
  const s=sim.create(profile,"100");
  for (const input of inputs) sim.step(s,input);
  assert.equal(s.ended,"won");
  const expected=await sim.digest(s);
  for (const round of [1,2]) {
    await page.goto(base+lab+"/index.html");
    const {samples,...info}=await page.evaluate(async({inputs,profile})=>{
      const {create,step,snapshot,digest}=await import("./sim.js");
      const {createObserver}=await import("./observer.js");
      const {render}=await import("./render.js");
      const sound=await import("./sound.js");
      const opts={capacity:512,profile:"spectacle",shake:true,motion:1,flashes:true,speed:1};
      const s=create(profile,"100"),observer=createObserver();
      observer.reset(snapshot(s),opts);
      if (sound.audioStats().muted) await sound.toggleSound();
      sound.playing(true);
      const canvas=document.createElement("canvas");
      canvas.width=480;
      canvas.height=270;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      const samples={submission:[],throughReadback:[]},entries=[];
      for (const i of inputs) {
        step(s,i);
        const v=snapshot(s);
        observer.tick(v,opts);
        const start=performance.now();
        render(ctx,v,null,{...opts,visual:observer.visual});
        const submitted=performance.now();
        ctx.getImageData(0,0,1,1);
        samples.throughReadback.push(performance.now()-start);
        samples.submission.push(submitted-start);
        // Probe the cost at stage boundaries with a second identical draw.
        // No second visual/audio observer delivery, tick or distribution sample.
        if (entries.at(-1)?.level!==s.level) {
          const begin=performance.now();
          render(ctx,v,null,{...opts,visual:observer.visual});
          const repeat=performance.now()-begin;
          ctx.getImageData(0,0,1,1);
          entries.push({level:s.level,tick:s.tick,repeat});
        }
        if (s.tick%120===0) await new Promise(resolve=>setTimeout(resolve,0));
      }
      const {peak,dropped,capacity}=observer.visual.pool;
      const audio=sound.audioStats();
      sound.playing(false);
      return {peak,dropped,capacity,audio,receipt:await digest(s),entries,samples};
    },{inputs,profile});
    report({work:"draw",lab,profile,round,...info},samples);
    assert.equal(info.receipt,expected);
    assert.equal(samples.submission.length,inputs.length);
    assert(info.peak>0 && info.peak<=info.capacity);
    assert.equal(info.audio.state,"running");
    assert(info.audio.peak>0 && info.audio.peak<=info.audio.limit);
  }
}

await checkBrowser(async(page,base)=>{
  await page.addInitScript(instrument);
  for (const round of [1,2]) {
    for (const lab of ["core","platform","iron","resistance","brawler","kinetic","breach","tempest","lancer","foundry"])
      await live(page,base,lab,round);
  }
  await draw(page,base,"tempest","flow");
  await draw(page,base,"lancer","lancer-master-meridian");
});
