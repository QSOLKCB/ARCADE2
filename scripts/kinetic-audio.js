// Exercise the live Web Audio graph on a synthetic 60 Hz timeline.
// Adapted from scripts/brawler-audio.js. No microphone or playback needed.
import {checkBrowser} from "./browser.js";
import {LEVELS} from "../kinetic/levels.js";

const events=["jump","launch","push","break","power","use","transfer","secret","reset","rewind","death","checkpoint","clear"];
const clips=[...LEVELS.map(({name},level)=>({name,level})),...events.map(event=>({name:event,event}))];
await checkBrowser(async (page,base)=>{
  await page.goto(base+"kinetic/index.html");
  console.log(await page.evaluate(async clips=>{
    const peaks=[],digests=new Set();
    for(const [index,{name,event,level=0}] of clips.entries()) {
      let time=0, ctx;
      window.AudioContext=class extends OfflineAudioContext {
        constructor() { super(1,48000*4,48000); ctx=this; }
        get currentTime() { return time; }
        get state() { return "running"; }
        async resume() {}
      };
      const sound=await import("./sound.js?clip="+index);
      document.getElementById("sfx").value=event?"100":"0";
      document.getElementById("music").value=event?"0":"100";
      await sound.toggleSound();
      sound.playing(true);
      for(let tick=1;tick<240;tick++) {
        time=tick/60;
        const events=event && tick===63?[event]:[];
        sound.effects({level},Object.freeze({level,tick,events:Object.freeze(events)}));
      }
      const samples=(await ctx.startRendering()).getChannelData(0).subarray(24000);
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",samples))).join(",");
      const peak=samples.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
      if(!(peak>.001 && peak<1)) throw Error(name+" peak "+peak);
      if(digests.has(hash)) throw Error("Duplicate clip "+name);
      peaks.push(peak);
      digests.add(hash);
    }
    return {unique:digests.size,minPeak:Math.min(...peaks),maxPeak:Math.max(...peaks)};
  },clips));
});
