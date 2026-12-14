// Actual Web Audio nodes at 48 kHz. A controlled audio clock schedules all
// events before offline rendering. Device timing and listening stay owner checks.
import {checkBrowser} from "./browser.js";
import {LEVELS,U} from "../lancer/levels.js";
import {TYPES} from "../tempest/events.js";

await checkBrowser(async (page,base)=>{
  await page.goto(base+"index.html");
  const result=await page.evaluate(async({levels,U,types})=>{
    const {createMixer,VOICES}=await import("./lancer/sound.js");
    const rate=48000,hashes=new Set();
    const check=(value,label)=>{ if (!value) throw Error(label); };
    const fire=["pulse","fan","rail","seeker","prism","missile","lance","module"];
    const enemy=["dart","ring","fan","spiral","lane","wave","beam","field"];
    const workload=[["fire","pulse"],["enemy","beam"],["impact"],["fire","lance"],
      ["enemy","wave"],["hit"],["explosion"],["hurt"]];
    async function render({level=0,boss=false,type,kind="",x=0,mute=false,stress=false,
      music=type?0:1,master=1,sfx=1,unique=false}) {
      const label=levels[level]+(boss?" guardian ":" flight ")+(type??" score ")+kind;
      const ticks=stress?1800:type?90:240;
      let time=0,voices=0,serial=0,tables=0;
      class Probe extends OfflineAudioContext {
        get currentTime() { return time; }
        get state() { return "running"; }
        async resume() {}
        createBuffer(...args) { tables++; return super.createBuffer(...args); }
        createBufferSource() { voices++; return super.createBufferSource(); }
      }
      const graph=new Probe(2,ticks*rate/60,rate);
      const output=createMixer(()=>graph);
      output.volumes({music,master,sfx});
      check(await output.toggleSound(),label+" activation failed");
      if (mute) await output.toggleSound();
      output.playing(true);
      const event=(type,kind,x)=>Object.freeze({id:++serial,type,kind,x:x*U});
      for (let tick=1;tick<ticks;tick++) {
        time=tick/60;
        const batch=[];
        if (stress) {
          for (let j=0;j<16;j++) {
            const [cue,k]=workload[(tick+j)%workload.length];
            batch.push(event(cue,k,(tick*7+j*43)%480-240));
          }
        } else if (type && tick===6) batch.push(event(type,kind,x));
        const frame=Object.freeze({level,boss,tick,x:0,events:Object.freeze(batch)});
        output.tick(frame);
        output.tick(frame);
        check(output.stats().voices<=VOICES,label+" voice overflow");
      }
      const stats=output.stats(),audio=await graph.startRendering();
      check(stats.state==="running" && tables===4 && voices===VOICES,label+" source/buffer count");
      const left=audio.getChannelData(0),right=audio.getChannelData(1);
      let peak=0,l=0,r=0;
      for (let n=0;n<audio.length;n++) {
        peak=Math.max(peak,Math.abs(left[n]),Math.abs(right[n]));
        l+=left[n]**2; r+=right[n]**2;
      }
      if (mute || !master || (!stress && (type?!sfx:!music))) check(peak===0,label+" silence");
      else check(peak>.0001 && peak<1 && l>0 && r>0,label+" invalid signal "+peak);
      if (unique) {
        const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",left)).join(",");
        check(!hashes.has(hash),label+" repeated signal");
        hashes.add(hash);
      }
      return {l,r,peak,stats,voices,tables,events:serial};
    }
    const peaks=[];
    for (const level of levels.keys()) for (const boss of [false,true])
      peaks.push((await render({level,boss,unique:true})).peak);
    for (const type of types) for (const kind of type==="fire"?fire:type==="enemy"?enemy:[""])
      peaks.push((await render({type,kind,unique:true})).peak);
    const probe=options=>render({type:"hit",...options});
    const near=await probe(),left=await probe({x:-180}),right=await probe({x:180}),far=await probe({x:600});
    check(left.l>9*left.r && right.r>9*right.l,"pan direction");
    check(near.l+near.r>5*(far.l+far.r),"distance falloff");
    for (const opts of [{master:.25},{sfx:.25}]) check((await probe(opts)).l<near.l*.16,"gain scale");
    check((await render({music:.25})).l<(await render({})).l*.16,"music scale");
    await probe({mute:true});
    await probe({master:0});
    await probe({sfx:0});
    await render({music:0});
    const {peak,stats,voices,tables,events}=await render({stress:true,level:5,boss:true});
    // 1,799 ticks, two rotations of the 8-layer-recipe table per tick.
    const requested=1799*2*(2+3+2+3+2+2+3+3);
    check(stats.accepted+stats.refused===requested,"duplicate frame or missing voice request");
    check(stats.stolen>0 && stats.refused>0 && stats.peak===VOICES,"saturation not reached");
    const ctx=new AudioContext();
    try {
      const output=createMixer(()=>ctx);
      check(await output.toggleSound(),"live graph failed");
      output.playing(true);
      await ctx.suspend();
      const frame={level:0,boss:false,x:0,events:[{id:1,type:"fire",kind:"missile",x:0}]};
      output.tick({...frame,tick:1});
      check(output.stats().state==="suspended" && output.stats().skipped===1,"suspension");
      await ctx.resume();
      output.tick({...frame,tick:2,events:[]});
      check(output.stats().accepted===0,"late playback");
      output.tick({...frame,tick:3,events:[{...frame.events[0],id:2}]});
      check(output.stats().accepted===2,"fresh launch");
    } finally { await ctx.close(); }
    return {unique:hashes.size,minPeak:Math.min(...peaks),maxPeak:Math.max(...peaks),
      overload:{peak,voices,tables,events,requested,stats}};
  },{levels:LEVELS.map(a=>a.name),U,types:TYPES});
  console.log("VOID LANCER · 48 kHz stereo",JSON.stringify(result));
});
