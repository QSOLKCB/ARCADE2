// One private Web Audio graph per transport. Each lane keeps its source, VCA
// and panner for the lifetime of the graph. A note schedules parameters only.
import {U} from "./levels.js";

const band=["triangle","triangle","square","sine","sine","sine","noise","noise"];
const timbres=["sine","triangle","square","noise"];
const layers=4;
export const VOICES=band.length+layers*timbres.length;
const pitch=n=>440*2**((n-69)/12);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// Root, ticks per sixteenth, eight-bar bass changes, lead and boss response.
// An empty slot sustains the previous note. Boss entries reset the downbeat.
const themes=[
  [35,8,[0,0,3,5,0,-2,7,5],
    [0,,7,10,,12,,7, 3,,,5,,7,3,],
    [12,0,,7,10,,3,5, 7,3,,10,7,,2,3]],
  [38,7,[0,7,5,0,-2,3,5,7],
    [7,,,5,,3,2,, 0,2,3,,10,,12,],
    [0,0,3,,7,8,,10, 7,,5,3,2,3,,5]],
  [32,9,[0,0,1,0,5,3,-2,1],
    [0,,0,3,6,,5,, 0,,,7,,6,3,],
    [6,,1,0,1,0,6,, 7,8,6,,12,0,1,0]],
  [39,8,[0,5,3,7,8,7,3,5],
    [12,,,14,15,,10,, 7,5,,3,,7,,10],
    [7,12,14,,15,12,,10, 7,8,10,,12,8,3,]],
  [34,7,[0,0,-2,0,3,0,5,1],
    [0,7,,0,,3,,10, 7,,6,5,3,,2,],
    [12,10,7,6,,3,5,6, 7,3,0,,10,7,6,3]],
  [36,8,[0,-2,3,5,8,5,3,-2],
    [0,,3,,7,10,,12, 15,,,10,7,,2,],
    [12,0,7,0,10,0,14,0, 15,3,14,2,10,0,7,-2]]
];

// Each layer specifies timbre, start/end frequency (rate for the noise bed),
// duration, peak and optional delay in seconds. Priority is local to timbre.
const cues={
  pulse:[2,["square",1180,148,.054,.049],["noise",1.75,.65,.048,.068]],
  comet:[3,["triangle",329,33,.235,.135],["noise",1.1,.14,.21,.12],["square",150,69,.12,.04]],
  halo:[3,["sine",244,1680,.18,.088],["triangle",742,187,.29,.081],["sine",650,2000,.18,.032,.075]],
  enemy:[2,["square",356,100,.14,.048],["sine",588,152,.095,.051]],
  boss:[4,["triangle",118,43,.415,.132],["square",332,111,.25,.057],["sine",653,195,.26,.062,.062]],
  impact:[1,["noise",1.8,.64,.041,.068],["sine",448,90,.036,.052]],
  hit:[2,["triangle",284,87,.083,.073],["noise",1.44,.45,.072,.062]],
  blocked:[2,["sine",1398,1200,.165,.055],["square",1640,1427,.096,.026],["noise",1.8,.95,.04,.04]],
  fracture:[1,["noise",1.24,.31,.15,.076],["square",410,57,.106,.032]],
  glass:[1,["sine",3136,1046,.135,.04],["triangle",1700,659,.17,.041,.023],["noise",2.4,.66,.108,.073]],
  explosion:[4,["sine",158,29,.62,.155],["noise",1.43,.06,.49,.17],["triangle",85,33,.5,.121,.046],["noise",.48,.12,.62,.09,.077]],
  destroy:[3,["square",126,29,.18,.042],["triangle",177,33,.29,.09],["noise",.73,.19,.24,.085]],
  land:[1,["sine",156,53,.091,.092],["noise",.64,.32,.079,.062]],
  activate:[2,["square",116,316,.21,.032],["triangle",70,230,.215,.065],["noise",.35,.72,.141,.054]],
  phase:[4,["sine",220,440,.43,.071],["square",165,330,.36,.039,.05],["triangle",110,220,.53,.088]],
  hurt:[5,["square",285,64,.22,.063],["sine",135,38,.263,.117],["noise",.63,.11,.22,.08]],
  death:[6,["triangle",218,33,.81,.135],["square",329,41,.67,.064],["noise",1.43,.12,.65,.115]],
  pickup:[3,["sine",660,660,.155,.064],["triangle",990,990,.22,.073,.077]],
  clear:[6,...[294,440,587,740].map((v,i)=>["triangle",v,v,.43,.118,.083*i])],
  dash:[2,["noise",.22,2,.12,.102],["sine",141,522,.117,.053]],
  swap:[2,["triangle",622,280,.048,.078],["square",392,622,.041,.032,.052]],
  boost:[4,["triangle",110,440,.39,.118],["sine",164,654,.34,.105],["noise",.15,1.2,.215,.047]],
  jump:[1,["triangle",226,542,.096,.064]]
};
const bosses=new Set(["crusher","convoy","kiln","dynamo","forge","tempest"]);
function cue(e) {
  if (e.type==="fire") return cues[e.kind];
  if (e.type==="enemy" && bosses.has(e.kind)) return cues.boss;
  if (e.type==="fracture" && e.kind==="glass") return cues.glass;
  return cues[e.type];
}

function graph(ctx) {
  const music=ctx.createGain(), sfx=ctx.createGain(), master=ctx.createGain();
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-12;
  limiter.ratio.value=8;
  limiter.attack.value=.003;
  limiter.release.value=.13;
  music.connect(limiter); sfx.connect(limiter);
  limiter.connect(master).connect(ctx.destination);
  master.gain.value=0;
  // A single seeded, looping noise table feeds percussion and transients.
  const noise=ctx.createBuffer(1,16384,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  let seed=155;
  for (let i=0;i<samples.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    samples[i]=seed/2147483648-1;
  }
  function lane(wave,bus) {
    const gain=ctx.createGain(), pan=ctx.createStereoPanner();
    gain.gain.value=0;
    const source=wave==="noise"?ctx.createBufferSource():ctx.createOscillator();
    if (wave==="noise") { source.buffer=noise; source.loop=true; }
    else source.type=wave;
    source.connect(gain).connect(pan).connect(bus);
    source.start();
    return {wave,rate:source.frequency??source.playbackRate,amp:gain.gain,pan:pan.pan,end:0,priority:0};
  }
  return {music,sfx,master,
    song:band.map(w=>lane(w,music)),
    fx:timbres.flatMap(w=>Array.from({length:layers},()=>lane(w,sfx)))};
}

function silence(lanes,now) {
  for (const v of lanes) {
    v.amp.cancelScheduledValues(now);
    v.amp.setValueAtTime(0,now);
    v.end=0;
  }
}
function play(v,t,from,to,duration,peak,pan,attack=.003) {
  for (const p of [v.rate,v.pan,v.amp]) p.cancelScheduledValues(t);
  v.rate.setValueAtTime(from,t);
  v.rate.exponentialRampToValueAtTime(to,t+duration);
  v.pan.setValueAtTime(pan,t);
  v.amp.setValueAtTime(0,t);
  v.amp.linearRampToValueAtTime(peak,t+attack);
  v.amp.exponentialRampToValueAtTime(.0001,t+duration-.001);
  v.amp.linearRampToValueAtTime(0,t+duration);
  v.end=t+duration;
}

function arrange(song,time,theme,boss,step,d) {
  const n=step%16, bar=(step>>4)%8, base=theme[0]+theme[2][bar];
  const motif=theme[boss?4:3], note=motif[n], reply=motif[(n+13)%16];
  const bass=pitch(base+(n===6||n===14?7:n===10?12:0));
  if (n%4===0 || n===6 || n===10 || boss && n%2===0)
    play(song[0],time,bass*1.06,bass,1.9*d,.124,-.06);
  if (note!==undefined) {
    const f=pitch(base+24+note+(bar===7?5:0));
    play(song[1],time,f*.98,f,d*(boss?1.4:2.55),.074,.27,.007);
  }
  if (reply!==undefined && (boss || n%2===1)) {
    const f=pitch(base+36+reply);
    play(song[2],time,f,f,.94*d,.019,-.52);
  }
  if (n===0||n===8) {
    const low=pitch(base+12), high=pitch(base+(n?22:19));
    play(song[3],time,low,low*.994,d*7.94,.063,-.65,d*1.55);
    play(song[4],time,high,high*1.008,d*7.94,.048,.65,d*1.55);
  }
  if (n%8===0 || n===6 || boss && (n===3||n===10||n===14))
    play(song[5],time,146,38,.157,.156,0);
  if (n%8===4 || boss && n===15)
    play(song[6],time,1.19,.37,.116,.071,.14);
  if (n%2===0 || boss) play(song[7],time,2.61,2.09,n%4===2?.069:.034,.026,-.22);
}

const counts=()=>({peak:0,accepted:0,refused:0,stolen:0,skipped:0,notes:0});
export function createMixer(contextFactory=()=>new AudioContext()) {
  let ctx, mix, enabled=false, active=false, terminal=false, failed=false;
  let count=counts(), last=-1, track=-1, origin=0, next=0;
  let levels={master:.8,music:.5,sfx:.75};
  function stop(all=true) {
    next=0;
    if (!mix) return;
    silence(mix.song,ctx.currentTime);
    if (all) silence(mix.fx,ctx.currentTime);
  }
  function channels() {
    if (!mix) return;
    for (const name of ["music","sfx","master"]) {
      const param=mix[name].gain,t=ctx.currentTime;
      param.cancelScheduledValues(t);
      param.setTargetAtTime(name==="master"&&!enabled?0:levels[name],t,.008);
    }
    if (!enabled || !levels.master) stop();
    else {
      if (!levels.music) silence(mix.song,ctx.currentTime);
      if (!levels.sfx) silence(mix.fx,ctx.currentTime);
    }
  }
  function voices(t) {
    let n=0;
    if (mix) for (const bank of [mix.song,mix.fx]) for (const v of bank) if (v.end>t) n++;
    return n;
  }
  function trigger(e,x,now) {
    const instrument=cue(e);
    if (!instrument) { count.skipped++; return; }
    const priority=instrument[0], dx=(e.x-x)/U;
    const pan=clamp(dx/180,-1,1)*.89, distance=1/(1+Math.abs(dx)/260);
    for (let i=1;i<instrument.length;i++) {
      const [wave,from,to,duration,peak,delay=0]=instrument[i];
      let slot;
      for (const v of mix.fx) {
        if (v.wave!==wave) continue;
        if (v.end<=now) { slot=v; break; }
        if (v.priority<priority && (!slot || v.priority<slot.priority ||
            v.priority===slot.priority && v.end<slot.end)) slot=v;
      }
      if (!slot) { count.refused++; continue; }
      if (slot.end>now) { silence([slot],now); count.stolen++; }
      slot.priority=priority;
      play(slot,now+delay,from,to,duration,peak*distance,pan);
      count.accepted++;
    }
  }
  function tick({level,tick,boss,x,events,ended}) {
    if (tick<=last) return;
    last=tick;
    terminal=!!ended;
    const key=level*2+Number(!!boss);
    if (key!==track) { track=key; origin=tick; next=0; }
    if (!enabled || !active || !levels.master || ctx.state!=="running") {
      count.skipped+=events.length;
      return;
    }
    const now=ctx.currentTime;
    if (levels.music && !terminal) {
      const theme=themes[level], period=theme[1]-(boss?1:0), elapsed=tick-origin;
      if (elapsed%period===0 && next<=now+.12) {
        const time=Math.max(next,now);
        arrange(mix.song,time,theme,boss,elapsed/period,period/60);
        next=time+period/60;
        count.notes++;
      }
    }
    if (levels.sfx) for (const e of events) trigger(e,x,now);
    else count.skipped+=events.length;
    count.peak=Math.max(count.peak,voices(now));
  }
  // Missing output is a local, silent consumer failure. No retry backlog.
  function fail() {
    enabled=false; failed=true;
    try { mix?.master.disconnect(); } catch {}
  }
  function safe(fn) {
    if (!failed) try { fn(); } catch { fail(); }
  }
  return {
    async toggleSound() {
      if (failed) return false;
      try {
        if (!mix) {
          ctx=contextFactory();
          mix=graph(ctx);
          ctx.onstatechange=()=>safe(()=>{ if (ctx.state!=="running") stop(); });
        }
        if (!enabled) await ctx.resume();
        enabled=!enabled;
        channels();
      } catch { fail(); }
      return enabled;
    },
    volumes(values) {
      levels={...levels,...values};
      safe(channels);
    },
    playing(on) {
      active=on;
      if (!on) safe(()=>stop(!terminal));
    },
    reset() {
      last=track=-1;
      terminal=false;
      count=counts();
      safe(stop);
    },
    tick(frame) { safe(()=>tick(frame)); },
    stats() {
      return {...count,voices:mix&&!failed?voices(ctx.currentTime):0,limit:VOICES,
        state:failed?"unavailable":ctx?.state??"off",muted:!enabled||!levels.master};
    }
  };
}

const output=createMixer();
export const playing=on=>output.playing(on);
export const audioStats=()=>output.stats();
export const audioTick=frame=>output.tick(frame);
export const resetAudio=()=>output.reset();
let bound=false;
export function toggleSound() {
  if (!bound) {
    const sliders=["master","music","sfx"].map(id=>document.getElementById(id));
    const update=()=>output.volumes(Object.fromEntries(sliders.map(el=>[el.id,Number(el.value)/100])));
    for (const slider of sliders) slider.addEventListener("input",update);
    update();
    bound=true;
  }
  return output.toggleSound();
}
