// Probe every deck and cue, including the actual stereo routing. As in
// KINETIC, the offline graph advances on a synthetic 60 Hz event timeline.
import {checkBrowser} from "./browser.js";
import {LEVELS} from "../breach/levels.js";

const events=["fire","prism","enemy","hit","hurt","kill","break","dash","use","swap","pickup","log",
  "warning","spawn","boss","clear","exit","death","deny"];
const clips=[...LEVELS.map(({name},level)=>({name,level})),...events.map(event=>({name:event,event})),
  ...[-1,1].map(pan=>({name:"pan "+pan,event:"enemy",pan}))];
await checkBrowser(async (page,base)=>{
  await page.goto(base+"breach/index.html");
  console.log(await page.evaluate(async clips=>{
    const peaks=[],digests=new Set();
    for(const [index,{name,event,level=0,pan=0}] of clips.entries()) {
      let time=0,ctx;
      window.AudioContext=class extends OfflineAudioContext {
        constructor() { super(2,48000*4,48000); ctx=this; }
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
        sound.effects({level},Object.freeze({level,tick,events:Object.freeze(events),pan,
          state:tick<147?"exploration":"engagement"}));
      }
      const buffer=await ctx.startRendering();
      const left=buffer.getChannelData(0).subarray(24000),right=buffer.getChannelData(1).subarray(24000);
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",left))).join(",");
      const peak=samples=>samples.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
      const l=peak(left),r=peak(right);
      if(!(Math.min(l,r)>.001 && Math.max(l,r)<1)) throw Error(name+" peaks "+l+" "+r);
      if((pan<0 && l<3*r) || (pan>0 && r<3*l)) throw Error("Incorrect stereo balance "+name);
      if(digests.has(hash)) throw Error("Duplicate clip "+name);
      peaks.push(l,r);
      digests.add(hash);
    }
    return {unique:digests.size,minPeak:Math.min(...peaks),maxPeak:Math.max(...peaks)};
  },clips));
});
