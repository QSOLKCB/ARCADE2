// Local Chrome only. Measure the same flight with a fixed one-pixel
// synchronisation cost. Painting cadence and sound never drive the pilot.
import {checkBrowser,manualFrames} from "./browser.js";
import {route} from "./lancer-route.js";
import {create,step,digest} from "../lancer/sim.js";
import assert from "node:assert/strict";

const profile="lancer-master-meridian",inputs=route("100",profile);
const base=create(profile,"100");
for (const i of inputs) step(base,i);
const receipt=await digest(base);
await checkBrowser(async(page,url)=>{
  await page.addInitScript(manualFrames);
  await page.goto(url+"lancer/index.html");
  for (const bank of [512,0]) {
    const result=await page.evaluate(async ({profile,inputs,bank})=>{
      const {create,step,digest,snapshot}=await import("./sim.js");
      const {render}=await import("./render.js");
      const {createObserver}=await import("./observer.js");
      const canvas=document.createElement("canvas");
      canvas.width=480; canvas.height=270;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      const s=create(profile,"100"),observer=createObserver();
      const options={capacity:bank,profile:"spectacle",shake:true,motion:1,flashes:true};
      observer.reset(snapshot(s),options);
      const samples=[];
      for (const frame of inputs) {
        const begin=performance.now();
        step(s,frame);
        const v=snapshot(s);
        observer.tick(v,options);
        render(ctx,v,null,{...options,visual:observer.visual});
        ctx.getImageData(0,0,1,1);
        samples.push(performance.now()-begin);
        if (s.tick%120===0) await new Promise(resolve=>setTimeout(resolve,0));
      }
      samples.sort((a,b)=>a-b);
      const q=p=>+samples[Math.ceil(samples.length*p)-1].toFixed(3);
      const {peak,dropped}=observer.visual.pool;
      return {bank,ticks:s.tick,receipt:await digest(s),events:s.eventCount,peak,dropped,
        p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)};
    },{profile,inputs,bank});
    console.log(JSON.stringify(result));
    assert.equal(result.receipt,receipt);
    assert.equal(result.events,base.eventCount);
    assert(result.peak<=bank && (bank?result.peak>0:result.dropped>0));
  }
});
