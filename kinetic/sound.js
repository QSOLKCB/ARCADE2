// Original music-box suite. Per-level tonics, tempos, chord changes and
// answering motifs. Integer game ticks select the notes, Web Audio plays them.
import {envelope} from "../iron/sound.js";

const tracks=[
  [43,10,[0,5,2,7,0,5,9,7],[4,7,14,12,-1,9,7,2]],
  [37,8,[0,0,3,5,0,8,5,3],[7,-1,3,2,12,10,-1,7]],
  [40,9,[0,10,8,5,0,3,8,7],[14,12,7,-1,10,15,14,12]],
  [38,12,[0,5,8,7,3,5,8,10],[12,-1,7,14,-1,15,14,-1]],
  [35,8,[0,1,5,7,0,1,10,8],[12,13,-1,7,0,5,7,8]],
  [41,7,[0,3,10,5,0,8,10,7],[7,3,0,12,10,7,-1,5]]
];

let audio,music,effectsBus,enabled=false,active=false,next=0;
const control=name=>document.getElementById(name);
const volume=name=>Number(control(name).value)/100;

function levels() {
  if(!audio) return;
  const t=audio.currentTime;
  music.gain.setTargetAtTime(enabled && active?volume("music"):0,t,.012);
  effectsBus.gain.setTargetAtTime(enabled?volume("sfx"):0,t,.012);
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
    effectsBus=audio.createGain();
    music.gain.value=effectsBus.gain.value=0;
    music.connect(audio.destination);
    effectsBus.connect(audio.destination);
    control("music").oninput=control("sfx").oninput=levels;
  }
  await audio.resume();
  enabled=!enabled;
  levels();
  if(enabled) envelope(audio,effectsBus,330,990,.13,"triangle");
  return enabled;
}

function score(level,tick) {
  const [base,period,chords,tune]=tracks[level];
  if(tick%period || next-audio.currentTime>.16) return;
  const beat=period/60,pulse=tick/period,bar=Math.floor(pulse/16)%8,n=pulse%16;
  const root=base+chords[bar],third=level===0?4:3;
  const delay=Math.max(0,next-audio.currentTime);
  next=audio.currentTime+delay+beat;
  const note=(midi,duration,wave,gain,offset=0)=>{
    const hz=440*2**((midi-69)/12);
    envelope(audio,music,hz,hz,duration*beat,wave,delay+offset,gain);
  };
  // The left hand repeats a broken chord. A second bright partial sounds
  // briefly at the attack of each treble note, like a struck metal tine.
  if(n%2===0) {
    const offset=[0,7,12,7,third,7,12,19][n/2];
    note(root+offset,4,"triangle",1.9);
    const lead=tune[(n/2+2*(bar%3))%8];
    if(lead>=0) {
      note(root+24+lead,4.3,"triangle",.88);
      note(root+36+lead,1.2,"square",.6);
      note(root+24+lead,3.2,"sine",.9,beat*1.5);
    }
  }
  if(n%8===0) {
    for(const offset of [0,12+third,19]) note(root+offset,12,"sine",1.7);
  }
  if(n%4===0 || n===11) envelope(audio,music,134,41,.14,"triangle",delay,1.95);
  if(n%4===2 || bar>=4 && n%2) {
    envelope(audio,music,n===6?2400:1580,434,.036,"square",delay,.65);
  }
}

// Composite physical cues. Each has its own pitch, articulation or rhythm.
const cues={
  jump:[[247,573,.114]],
  launch:[[131,1235,.25],[440,1320,.16,"square",.07]],
  push:[[127,67,.14,"sawtooth"],[89,43,.2]],
  break:[[105,31,.2],[816,99,.21,"sawtooth"],[1217,313,.11,"square",.08]],
  power:[[90,380,.25,"sawtooth"],[160,110,.08,"square",.21],[95,39,.14,"triangle",.25]],
  use:[[744,160,.05,"square"],[197,86,.078,"triangle",.05]],
  transfer:[[493,493,.12],[740,740,.16,"triangle",.073],[987,987,.13,"square",.12]],
  secret:[[659,659,.23],[784,784,.23,"square",.09],[1174,1174,.24,"triangle",.17]],
  reset:[[880,110,.28],[440,55,.28,"square",.06]],
  rewind:[[260,112,.117,"sawtooth"]],
  death:[[330,65,.36,"square"],[196,44,.36,"triangle",.08]],
  checkpoint:[[349,349,.19],[523,523,.32,"triangle",.09]],
  clear:[392,494,587,784,1175].map((hz,k)=>[hz,hz,.28,"triangle",k*.085])
};

export function effects(before,s) {
  if(!enabled || audio.state!=="running") return;
  if(active && volume("music")) score(s.level,s.tick);
  if(!volume("sfx")) return;
  const events=new Set(s.events);
  if(s.level!==before.level || s.ended==="won") events.add("clear");
  for(const event of events) {
    if(event==="rewind" && s.tick%7) continue;
    for(const [a,b,d,wave="triangle",delay] of cues[event]??[]) {
      envelope(audio,effectsBus,a,b,d,wave,delay,1.6);
    }
  }
}
