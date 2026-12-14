// STEEL TEMPEST's transport contract with a wavetable score for the Meridian.
// Each voice keeps one looping, single-channel source. Only gain, stereo
// position and read rate change during play. Audio time never enters a replay.
import {U} from "./levels.js";

// MIDI root, ticks per sixteenth, bass intervals, flight and guardian leads.
// Each pair of bars brings a response in the other stereo channel.
const score=[
  [38,7,[0,0,-2,5,3,3,5,7],
    [7,,10,12,,7,5,, 3,5,,7,,2,3,5],
    [0,7,12,,0,5,10,, 3,10,15,12,7,5,2,3]],
  [33,9,[0,3,0,7,8,5,3,1],
    [0,,,1,3,7,,5, 8,,,7,5,,3,1],
    [8,7,,1,7,5,,1, 3,5,7,8,10,8,7,5]],
  [36,8,[0,-2,0,3,0,-2,-5,-1],
    [3,,6,7,10,,13,, 12,10,,7,6,,1,0],
    [6,7,,6,3,0,,1, 0,6,3,1,0,-5,-2,1]],
  [35,7,[0,0,5,5,7,8,7,3],
    [12,7,,0,,7,12,, 10,7,,3,5,7,,10],
    [7,0,7,0,12,,10,7, 8,7,5,3,7,,2,3]],
  [40,10,[0,-5,3,-2,0,-5,8,3],
    [12,,14,,,10,,7, 5,,3,,0,,2,5],
    [12,,15,14,10,7,,10, 7,,3,5,2,-2,3,7]],
  [37,8,[0,1,0,-5,3,1,-2,-1],
    [0,3,,7,8,,12,10, 8,,7,3,1,,7,6],
    [0,12,1,13,8,7,3,1, 3,15,7,12,10,8,7,1]]
];

// Priority then [wave, from Hz, to Hz, seconds, gain, optional delay].
// Wave 3 uses a noise table and the rates are multiples of its native speed.
const launch={
  pulse:[2,[0,1046,278,.064,.068],[1,1468,480,.041,.034]],
  fan:[2,[2,690,128,.092,.064],[3,2.1,.69,.06,.036]],
  rail:[2,[1,118,784,.13,.083],[0,400,1800,.092,.053]],
  seeker:[2,[0,540,1220,.081,.054],[0,858,311,.087,.059,.043]],
  prism:[2,[1,788,526,.088,.06],[2,1100,740,.1,.04,.064]],
  missile:[3,[3,.3,1.87,.34,.105],[1,110,55,.145,.089]],
  lance:[4,[1,104,1200,.42,.128],[3,.24,1.6,.37,.105],[2,260,64,.317,.068]],
  module:[1,[0,1270,790,.046,.049]]
};
const hostile={
  dart:[2,[1,340,74,.136,.095]],
  ring:[3,[0,292,515,.31,.082],[0,439,774,.24,.074,.036]],
  fan:[2,[2,279,84,.16,.077],[3,1.8,.87,.075,.063]],
  spiral:[3,[1,582,221,.23,.094],[0,277,1176,.284,.064,.051]],
  lane:[3,[2,410,281,.104,.074],[2,362,241,.128,.07,.086]],
  wave:[3,[0,177,932,.16,.092],[1,923,106,.175,.077,.102]],
  beam:[4,[1,392,49,.47,.103],[2,547,139,.43,.088],[3,1,.34,.44,.08]],
  field:[4,[0,96,70,.394,.137],[0,143,108,.239,.105],[2,529,792,.268,.044,.09]]
};
const cues={
  impact:[1,[0,351,76,.043,.047],[3,1.33,.85,.054,.044]],
  hit:[1,[2,283,124,.054,.061],[3,1.76,.48,.047,.057]],
  fracture:[1,[3,1.6,.31,.128,.089],[1,192,80,.129,.064]],
  destroy:[2,[3,.76,.13,.224,.091],[1,120,52,.174,.073]],
  blocked:[2,[0,1640,1260,.122,.054],[0,1260,1520,.102,.032,.047]],
  explosion:[3,[3,1.45,.1,.38,.159],[0,136,36,.364,.146],[1,87,38,.24,.094,.032]],
  activate:[4,[0,574,588,.076,.065],[2,747,790,.089,.042,.087]],
  hurt:[5,[2,279,63,.18,.089],[1,147,72,.217,.088],[3,.91,.35,.174,.103]],
  boost:[4,[1,220,880,.35,.11],[2,554,1109,.17,.045,.104]],
  swap:[3,[1,440,660,.088,.078],[0,880,660,.086,.059,.046]],
  phase:[5,[0,311,622,.56,.115],[2,466,932,.427,.058],[3,.28,1.14,.34,.064]],
  pickup:[4,[1,784,784,.128,.106],[0,1175,1175,.21,.111,.08]],
  clear:[6,...[392,587,784,988].map((f,i)=>[1,f,f,.58,.109,i*.111])],
  death:[6,[1,392,55,.813,.132],[0,493,65,.74,.112],[3,.87,.12,.65,.104]],
  land:[1,[3,.48,.23,.08,.07]],
  jump:[1,[0,265,488,.062,.071]],
  dash:[2,[2,384,83,.118,.082]]
};
const pitch=n=>440*2**((n-69)/12);
const parts=[1,2,0,0,1,0,3,3];
const copies=4;
export const VOICES=parts.length+4*copies;

function instrument(ctx) {
  const buses={music:ctx.createGain(),sfx:ctx.createGain(),master:ctx.createGain()};
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-13;
  limiter.ratio.value=9;
  buses.music.connect(limiter);
  buses.sfx.connect(limiter);
  limiter.connect(buses.master).connect(ctx.destination);
  buses.master.gain.value=0;
  // Smooth fundamental, glass overtones, narrow metallic pulse and static.
  let seed=233;
  const tables=[
    t=>Math.sin(t),
    t=>.68*Math.sin(t)+.19*Math.sin(t*2)+.13*Math.sin(t*5),
    t=>.52*Math.sin(t)+.28*Math.sin(t*3)+.13*Math.sin(t*4)+.07*Math.sin(t*7),
    ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1)
  ].map((wave,k)=>{
    const length=k===3?16384:256;
    const buffer=ctx.createBuffer(1,length,ctx.sampleRate),samples=buffer.getChannelData(0);
    for (let i=0;i<length;i++) samples[i]=wave(2*Math.PI*i/length);
    return buffer;
  });
  function channel(bus,k) {
    const src=ctx.createBufferSource(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
    src.buffer=tables[k];
    src.loop=true;
    amp.gain.value=0;
    src.connect(amp).connect(pan).connect(bus);
    src.start();
    return {rate:src.playbackRate,volume:amp.gain,pan:pan.pan,scale:k===3?1:256/ctx.sampleRate,
      end:0,priority:0};
  }
  const song=parts.map(k=>channel(buses.music,k));
  const fx=tables.map((_,k)=>Array.from({length:copies},()=>channel(buses.sfx,k)));
  return {buses,song,fx,effects:fx.flat()};
}

function silence(voices,t) {
  for (const v of voices) {
    v.volume.cancelScheduledValues(t);
    v.volume.setValueAtTime(0,t);
    v.end=0;
  }
}
function note(v,t,a,b,d,loud,stereo,attack=.003) {
  for (const param of [v.volume,v.pan,v.rate]) param.cancelScheduledValues(t);
  v.rate.setValueAtTime(a*v.scale,t);
  v.rate.exponentialRampToValueAtTime(b*v.scale,t+d);
  v.pan.setValueAtTime(stereo,t);
  v.volume.setValueAtTime(0,t);
  v.volume.linearRampToValueAtTime(loud,t+attack);
  v.volume.exponentialRampToValueAtTime(.0001,t+d-.001);
  v.volume.linearRampToValueAtTime(0,t+d);
  v.end=t+d;
}

function sequence(bank,t,theme,boss,step,d) {
  const n=step%16,bar=(step>>4)%8,root=theme[0]+theme[2][bar];
  const motif=theme[boss?4:3],lead=motif[n];
  if (n%4===0 || n===7 || (boss && n%2===0)) {
    const bass=pitch(root+(n%4?12:0));
    note(bank[0],t,bass*1.08,bass,d*1.87,.144,0);
  }
  if (lead!==undefined) {
    const f=pitch(root+24+lead);
    note(bank[1],t,f*.971,f,d*(boss?1.7:2.93),.078,-.15,.008);
  }
  const reply=motif[(n+11)%16];
  if ((bar%2 || boss) && reply!==undefined) {
    const f=pitch(root+36+reply);
    note(bank[2],t,f,f,d*2.9,.046,.56);
  }
  if (!n) {
    const f=pitch(root+12);
    note(bank[3],t,f,f*1.006,d*15.84,.088,-.64,d*2.5);
    note(bank[4],t,f*1.5,f*1.49,d*15.84,.066,.64,d*3.5);
  }
  if (!n || n===7 || n===10 || boss && n%4===0) note(bank[5],t,178,39,.18,.169,0);
  if (n%8===4 || boss && n===15) note(bank[6],t,1.13,.3,.137,.086,-.28);
  if (n%2 || boss) note(bank[7],t,2.34,1.96,n%4===3?.079:.047,.032,.37);
}

const counters=()=>({accepted:0,refused:0,skipped:0,stolen:0,peak:0,notes:0});
export function createMixer(factory=()=>new AudioContext()) {
  let ctx,bank,on=false,active=false,failed=false,terminal=false;
  let count=counters(),last=-1,origin=0,track=-1,next=0;
  const levels={master:.75,music:.5,sfx:.8};
  function quiet() {
    if (!bank || failed) return;
    silence(bank.song,ctx.currentTime);
    silence(bank.effects,ctx.currentTime);
    next=0;
  }
  function voices() {
    if (!bank || failed) return 0;
    let live=0;
    for (const lanes of [bank.song,bank.effects]) for (const v of lanes) if (v.end>ctx.currentTime) live++;
    return live;
  }
  function safe(fn) {
    if (failed) return;
    try { fn(); } catch {
      failed=true;
      on=false;
      try { bank?.buses.master.disconnect(); } catch {}
    }
  }
  function volumes(values={}) {
    Object.assign(levels,values);
    if (!bank) return;
    safe(()=>{
      for (const [id,gain] of Object.entries(bank.buses)) {
        const now=ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(on?levels[id]:0,now,.008);
      }
      if (!on || !levels.master) quiet();
      if (!levels.sfx) silence(bank.effects,ctx.currentTime);
      if (!levels.music) silence(bank.song,ctx.currentTime);
    });
  }
  function trigger(e,x,now) {
    const sound=e.type==="fire"?launch[e.kind]:e.type==="enemy"?hostile[e.kind]:cues[e.type];
    if (!sound) { count.skipped++; return; }
    const dx=(e.x-x)/U;
    const pan=Math.min(.87,Math.max(-.87,dx/205));
    const attenuation=1/(1+Math.abs(dx)/300);
    const [priority,...layers]=sound;
    for (const [wave,a,b,d,peak,delay=0] of layers) {
      let slot;
      for (const v of bank.fx[wave]) {
        if (v.end<=now) { slot=v; break; }
        if (v.priority<priority && (!slot || v.priority<slot.priority ||
          v.priority===slot.priority && v.end<slot.end)) slot=v;
      }
      if (!slot) { count.refused++; continue; }
      if (slot.end>now) { silence([slot],now); count.stolen++; }
      note(slot,now+delay,a,b,d,peak*attenuation,pan);
      slot.priority=priority;
      count.accepted++;
    }
  }
  function observe({level,tick,boss,x,events,ended}) {
    if (tick<=last) return;
    last=tick;
    terminal=!!ended;
    const key=level*2+Number(!!boss);
    if (track!==key) { track=key; origin=tick; next=0; }
    if (!on || !active || !levels.master || ctx.state!=="running") {
      count.skipped+=events.length;
      return;
    }
    const now=ctx.currentTime,theme=score[level],period=theme[1]-(boss?1:0);
    if (levels.music && !terminal && (tick-origin)%period===0 && next<=now+.12) {
      sequence(bank.song,Math.max(now,next),theme,boss,(tick-origin)/period,period/60);
      next=Math.max(now,next)+period/60;
      count.notes++;
    }
    if (levels.sfx) for (const e of events) trigger(e,x,now);
    else count.skipped+=events.length;
    count.peak=Math.max(count.peak,voices());
  }
  return {
    async toggleSound() {
      if (failed) return false;
      if (!bank) safe(()=>{
        ctx=factory();
        bank=instrument(ctx);
        ctx.onstatechange=()=>safe(()=>{if (ctx.state!=="running") quiet();});
      });
      if (failed) return false;
      if (!on) try { await ctx.resume(); } catch { failed=true; return false; }
      on=!on;
      volumes();
      return on;
    },
    volumes,
    tick:frame=>safe(()=>observe(frame)),
    reset() { safe(quiet); count=counters(); last=track=-1; terminal=false; },
    playing(value) {
      active=value;
      if (!active && bank) safe(()=>{
        if (!terminal) quiet();
        else silence(bank.song,ctx.currentTime);
      });
    },
    stats:()=>({...count,limit:VOICES,voices:voices(),muted:!on||!levels.master,
      state:failed?"unavailable":ctx?.state??"off"})
  };
}

const audio=createMixer();
export const playing=audio.playing;
export const audioTick=audio.tick;
export const resetAudio=audio.reset;
export const audioStats=audio.stats;
let bound=false;
export function toggleSound() {
  if (!bound) {
    const sliders=["master","music","sfx"].map(id=>document.getElementById(id));
    const read=()=>audio.volumes(Object.fromEntries(sliders.map(el=>[el.id,Number(el.value)/100])));
    for (const slider of sliders) slider.addEventListener("input",read);
    read();
    bound=true;
  }
  return audio.toggleSound();
}
