// Orison transmissions. Each deck has its own key, pulse rate, chord roots
// and call sign. Music follows ticks, never the reverse.
import {envelope} from "../iron/sound.js";

// MIDI root, ticks per sixteenth, eight bars, eight-note radio fragment.
// -1 is a rest. Fragments interleave with a delayed octave answer.
const score=[
  [34,9,[0,0,8,8,3,3,10,5],[7,14,-1,12,3,7,10,-1]],
  [38,11,[0,8,5,5,3,3,1,1],[12,-1,15,14,7,-1,3,10]],
  [31,7,[0,0,5,8,0,0,10,3],[3,7,12,3,-1,7,10,14]],
  [35,8,[0,1,0,6,3,1,5,1],[13,12,-1,6,3,-1,7,6]],
  [36,10,[0,3,8,10,0,5,3,8],[14,-1,10,7,3,7,14,15]],
  [32,7,[0,8,1,7,0,3,5,1],[0,7,3,0,12,10,7,13]]
];
const hz=midi=>440*2**((midi-69)/12);
const control=id=>document.getElementById(id);
const volume=id=>Number(control(id).value)/100;
let audio,music,fx,active=false,enabled=false,next=0;

function levels() {
  if(!audio) return;
  const t=audio.currentTime;
  music.gain.setTargetAtTime(enabled && active?volume("music"):0,t,.012);
  fx.gain.setTargetAtTime(enabled?volume("sfx"):0,t,.012);
}
export function playing(on) {
  active=on;
  next=0;
  levels();
}
export async function toggleSound() {
  if(!audio) {
    audio=new AudioContext();
    music=audio.createGain();
    fx=audio.createGain();
    music.gain.value=fx.gain.value=0;
    const mix=audio.createDynamicsCompressor();
    mix.threshold.value=-10;
    mix.connect(audio.destination);
    music.connect(mix);
    fx.connect(mix);
    control("music").oninput=control("sfx").oninput=levels;
  }
  await audio.resume();
  enabled=!enabled;
  levels();
  if(enabled) envelope(audio,fx,330,1320,.15,"triangle");
  return enabled;
}

// Slowly diverging stereo sine waves behind the sharp percussion.
function pad(start,duration,pitch,pan) {
  const osc=audio.createOscillator(),amp=audio.createGain(),out=audio.createStereoPanner();
  out.pan.value=pan;
  osc.frequency.setValueAtTime(pitch,start);
  osc.frequency.linearRampToValueAtTime(pitch+pan,start+duration);
  amp.gain.setValueAtTime(0,start);
  amp.gain.linearRampToValueAtTime(.043,start+duration*.22);
  amp.gain.linearRampToValueAtTime(.026,start+duration*.69);
  amp.gain.linearRampToValueAtTime(0,start+duration);
  osc.connect(amp).connect(out).connect(music);
  osc.start(start);
  osc.stop(start+duration);
}

function pulse({level,tick,state}) {
  const [key,period,chords,tune]=score[level];
  if(tick%period || next-audio.currentTime>.15) return;
  const beat=period/60,step=tick/period,bar=Math.floor(step/16)%8,n=step%16;
  const root=key+chords[bar],urgent=state==="escalation" || state==="engagement";
  const delay=Math.max(0,next-audio.currentTime);
  next=audio.currentTime+delay+beat;
  if(n===0) {
    for(const [offset,pan] of [[12,-.45],[19,.52],[level===3?25:27,-.8],[31,.77]]) {
      pad(audio.currentTime+delay,beat*19,hz(root+offset),pan);
    }
  }
  const note=(midi,length,wave,gain,lag=0)=>{
    const f=hz(midi);
    envelope(audio,music,f,f,length*beat,wave,delay+lag*beat,gain);
  };
  if([0,3,6,8,10,14].includes(n)) note(root+(n===6?7:n===14?12:0),4.8,"triangle",1.6);
  const motif=tune[(Math.floor(n/2)+bar*3)%8];
  if(n%2===0 && motif>=0 && (n<10 || bar%2)) {
    note(root+24+motif,5,"sine",1.9);
    note(root+36+motif,1.1,"square",.4);
    note(root+12+motif,4.5,"triangle",.37,3);
  }
  if(n%8===0 || urgent && (n===6 || n===11)) envelope(audio,music,179,36,.2,"triangle",delay,1.9);
  if(urgent || n%8===4) {
    envelope(audio,music,n%4===0?220:2710,92,.072,"square",delay,n%4===0?1:.3);
    if(n%4===2) note(root+12,.94,"sawtooth",1);
  }
}

const cues={
  fire:[[986,123,.078,"square"],[570,88,.089]],
  prism:[[1575,89,.13,"sawtooth"],[889,66,.14],[1657,197,.097,"square",.045]],
  enemy:[[172,643,.116,"sawtooth"],[442,57,.17,"square",.052]],
  hit:[[146,49,.072],[754,143,.048,"square"]],
  hurt:[[227,45,.22,"sawtooth"],[126,32,.19],[87,58,.11,"triangle",.12]],
  kill:[[126,27,.32],[679,35,.13,"sawtooth"],[208,39,.13,"square",.046]],
  break:[[438,83,.17,"square"],[347,23,.23,"sawtooth",.04],[124,58,.17,"triangle",.08]],
  dash:[[162,1725,.115,"sine"],[304,46,.137,"sawtooth"]],
  use:[[197,394,.094],[394,788,.14,"triangle",.072]],
  swap:[[194,356,.047,"square"],[260,166,.056,"triangle",.042]],
  pickup:[[587,587,.14],[880,880,.16,"triangle",.06]],
  log:[392,784,988,1175].map((f,i)=>[f,f,.22,"triangle",i*.068]),
  warning:[[415,466,.215,"square"],[415,466,.214,"square",.256]],
  spawn:[[1260,51,.163,"sine"],[179,201,.11,"sawtooth",.075]],
  boss:[[73,39,.88],[116,62,.8,"sawtooth"],[92,49,.61,"sawtooth",.38]],
  clear:[294,349,440,587].map((f,i)=>[f,f,.33,"triangle",i*.102]),
  exit:[330,494,740,988,1319].map((f,i)=>[f,f,.38,"triangle",i*.092]),
  death:[[147,27,1],[185,34,.83,"square",.032],[220,40,.92,"triangle",.11]],
  deny:[[140,120,.09,"square"],[140,120,.09,"square",.11]]
};
const spatial=new Set(["enemy","hit","kill","spawn","boss"]);
export function effects(before,s) {
  if(!enabled || audio.state!=="running") return;
  if(active && volume("music")) pulse(s);
  if(!volume("sfx")) return;
  const events=new Set(s.events);
  if(s.level!==before.level || s.ended==="won") events.add("exit");
  for(const event of events) {
    let output=fx;
    if(s.pan && spatial.has(event)) {
      output=audio.createStereoPanner();
      output.pan.value=s.pan*.88;
      output.connect(fx);
    }
    for(const [a,b,d,wave="triangle",delay] of cues[event]??[]) {
      envelope(audio,output,a,b,d,wave,delay,1.45);
    }
  }
}
