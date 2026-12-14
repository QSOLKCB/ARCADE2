// Native Web Audio signal probe. Render one graph per clip with a scripted
// presentation clock. This does not measure speakers, latency or musical taste.
import {checkBrowser} from "./browser.js";
import {TYPES} from "../tempest/events.js";
import {LEVELS,U} from "../tempest/levels.js";

await checkBrowser(async (page,base)=>{
  await page.goto(base+"index.html");
  const report=await page.evaluate(async({types,stages,U})=>{
    const {createMixer,VOICES}=await import("./tempest/sound.js");
    const rate=48000;
    const check=(ok,source)=>{ if (!ok) throw Error(source); };
    const digests=new Set();
    async function render({name,type,kind="",level=0,boss=false,distance=0,
      master=1,sfx=1,music=type?0:1,muted=false,suspended=false,stress=false,unique=false}) {
      const length=stress?1800:type?90:240;
      let now=0,sources=0;
      class Probe extends OfflineAudioContext {
        get currentTime() { return now; }
        get state() { return suspended?"suspended":"running"; }
        async resume() {}
        createOscillator() { sources++; return super.createOscillator(); }
        createBufferSource() { sources++; return super.createBufferSource(); }
      }
      const ctx=new Probe(2,rate*length/60,rate), mixer=createMixer(()=>ctx);
      mixer.volumes({master,music,sfx});
      check(await mixer.toggleSound(),name+" initialisation");
      mixer.playing(true);
      if (muted) await mixer.toggleSound();
      let serial=0;
      const event=(type,kind,x)=>Object.freeze({id:++serial,type,kind,x});
      for (let tick=1;tick<length;tick++) {
        now=tick/60;
        const events=[];
        if (stress) {
          for (let i=0;i<18;i++) {
            const type=["impact","fracture","fire","enemy","explosion","blocked"][(tick+i)%6];
            events.push(event(type,type==="fire"?"comet":"crusher",((i*47+tick)%400-200)*U));
          }
          if (tick%20===0) events.push(event("hurt","",0));
        } else if (type && tick===12) events.push(event(type,kind,distance*U));
        const frame=Object.freeze({level,tick,boss,events:Object.freeze(events),x:0});
        mixer.tick(frame);
        mixer.tick(frame);
        const stats=mixer.stats();
        check(stats.voices<=VOICES && stats.state!=="unavailable",name+" voice budget");
      }
      const stats=mixer.stats();
      check(sources===VOICES,name+" changed native source count "+sources);
      const buffer=await ctx.startRendering();
      const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
      function levels(samples) {
        let peak=0,power=0;
        for (const sample of samples) {
          peak=Math.max(peak,Math.abs(sample));
          power+=sample*sample;
        }
        return {peak,rms:Math.sqrt(power/samples.length)};
      }
      const a=levels(l),b=levels(r),peak=Math.max(a.peak,b.peak);
      if (muted || suspended || !master || (!stress && (type?!sfx:!music))) {
        check(peak===0,name+" leakage");
      } else {
        check(peak>.0001 && peak<1 && a.rms>0 && b.rms>0,name+" output "+peak);
        if (unique) {
          const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",l))).join(",");
          check(!digests.has(hash),name+" duplicate clip");
          digests.add(hash);
        }
      }
      return {a,b,peak,stats,sources,serial};
    }
    const peaks=[];
    for (const [level,name] of stages.entries()) for (const boss of [false,true])
      peaks.push((await render({name,level,boss,unique:true})).peak);
    for (const type of types) {
      const kinds=type==="fire"?["pulse","comet","halo"]:type==="enemy"?["drone","crusher"]:
        type==="fracture"?["crate","glass"]:[""];
      for (const kind of kinds) peaks.push((await render({name:type+" "+kind,type,kind,unique:true})).peak);
    }
    const probe=extra=>render({name:"spatial",type:"hit",...extra});
    const left=await probe({distance:-180}),right=await probe({distance:180});
    check(left.a.rms>3*left.b.rms && right.b.rms>3*right.a.rms,"pan orientation");
    const near=await probe({distance:0}),far=await probe({distance:650});
    check(near.a.rms**2+near.b.rms**2>5*(far.a.rms**2+far.b.rms**2),"distance attenuation");
    for (const lowered of [{master:.25},{sfx:.25}]) {
      const quiet=await probe(lowered);
      check(quiet.a.rms<near.a.rms*.4 && quiet.a.rms>0,"volume adjustment");
    }
    const fullSong=await render({name:"music"});
    const quietSong=await render({name:"music",music:.25});
    check(quietSong.a.rms>0 && quietSong.a.rms<fullSong.a.rms*.4,"music volume adjustment");
    for (const silent of [{master:0},{sfx:0},{muted:true},{suspended:true}]) await probe(silent);
    await render({name:"music off",music:0});
    const stress=await render({name:"30s overload",level:5,boss:true,stress:true});
    check(stress.stats.stolen>0 && stress.stats.refused>0 && stress.stats.peak===VOICES,"overload coverage");
    // 1,799 batches of three groups (2+2+3+3+4+3 layers) and 89 extra
    // three-layer hurt cues. Replaying each frame must add no requests.
    check(stress.stats.accepted+stress.stats.refused===1799*3*17+89*3,"unexpected layer count");
    const ctx=new AudioContext(), mixer=createMixer(()=>ctx);
    try {
      check(await mixer.toggleSound(),"native context unavailable");
      mixer.playing(true);
      await ctx.suspend();
      check(ctx.state==="suspended","native suspension");
      const sample={level:0,x:0,boss:false,events:[{id:1,type:"impact",x:0}]};
      mixer.tick({...sample,tick:1});
      check(mixer.stats().skipped===1 && !mixer.stats().accepted,"suspended event leakage");
      await ctx.resume();
      mixer.tick({...sample,tick:2,events:[]});
      check(mixer.stats().accepted===0,"repeated suspended event");
      mixer.tick({...sample,tick:3,events:[{id:2,type:"impact",x:0}]});
      check(mixer.stats().accepted===2,"resume did not accept a fresh event");
    } finally { await ctx.close(); }
    return {unique:digests.size,minPeak:Math.min(...peaks),maxPeak:Math.max(...peaks),stress};
  },{types:TYPES,stages:LEVELS.map(a=>a.name),U});
  console.log("STEEL TEMPEST · 48 kHz stereo",JSON.stringify(report));
});
