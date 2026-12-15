import {FixedClock} from "./vendor/vanillajs/time.js";
import {SurfaceInput,bindDisplay} from "./core/surface.js";
import {B,DEFAULT_KEYS} from "./core/input.js";
import {create,step,PRESETS,RANGES,digest,replay,DT,LIMIT} from "./core/sim.js";
globalThis.performance?.mark?.("arcade:entry");
const $=id=>document.getElementById(id), canvas=$("world"), ctx=canvas.getContext("2d");
const clock=new FixedClock({step:DT,maxFrame:.1,maxSteps:6}), input=new SurfaceInput();
const {GamepadReader,BUTTON:P}=globalThis.QsolInput, pad=new GamepadReader();
let profile="flow", tuning={...PRESETS.flow}, state=create(profile,tuning), records=[], running=false, playing=null, last=0, frameMs=0, dropped=0, bind=null, generation=0, audio=null, sound=false;
globalThis.performance?.mark?.("arcade:state");
let firstDraw=true;
const status=s=>$("status").textContent=s;
function clear(){input.clear();pad.reset();}
function pause(message="Paused"){generation++;running=false;clock.setPaused(true);clear();$("start").textContent=state.tick&&!state.ended&&(!playing||records.length<playing.inputs.length)?"Resume":"Start";status(message);}
function reset(){pause("Ready");clock.reset();state=create(profile,tuning);records=[];playing=null;$("start").textContent="Start";dropped=0;$("receipt").textContent="";showProfile();}
function start(){if(bind||document.hidden||!document.hasFocus())return;if(state.ended||(playing&&records.length>=playing.inputs.length)){reset();}generation++;clear();running=true;$("start").textContent="Start";clock.setPaused(false);canvas.focus({preventScroll:true});status("Running");}
function showProfile(){
 $("legacy").setAttribute("aria-pressed",String(profile==="legacy"));$("flow").setAttribute("aria-pressed",String(profile==="flow"));
 $("profile").textContent=profile==="legacy"?"Press for each shot, slower turns and committed jump.":"Hold to fire, tighter braking, buffered and variable-height jumps.";
}
function controls(){
 $("tuning").replaceChildren();
 for(const [key,[min,max]] of Object.entries(RANGES)){
  const label=document.createElement("label"), n=document.createElement("span"), value=document.createElement("output"), el=document.createElement("input");
  n.textContent=key;value.textContent=tuning[key];Object.assign(el,{type:"range",min,max,step:1,value:tuning[key]});el.addEventListener("input",()=>{value.textContent=el.value;});el.addEventListener("change",()=>{tuning[key]=Number(el.value);reset();});
  label.append(n,value,el);$("tuning").append(label);
 }
}
function choose(p){profile=p;tuning={...PRESETS[p]};reset();controls();}
$("legacy").onclick=()=>choose("legacy");$("flow").onclick=()=>choose("flow");$("defaults").onclick=()=>choose(profile);
$("start").onclick=start;$("pause").onclick=()=>pause();$("restart").onclick=()=>{reset();start();};
const editable=e=>e.target?.closest?.("input,select,textarea,button,a");
function bindings(){ $("bindings").textContent=Object.entries(input.bindings).map(([k,a])=>k+": "+a).join(" · "); }
$("bind").onclick=()=>{pause("Press a new key");bind=$("action").value;};
$("resetkeys").onclick=()=>{bind=null;input.bindings={...DEFAULT_KEYS};pause();bindings();};
window.addEventListener("keydown",e=>{
 if(bind&&!e.repeat){e.preventDefault();if(e.code!=="Escape"){input.bindings[e.code]=bind;input.key(e.code,true,false,false);bindings();}bind=null;status("Ready");return;}
 if(e.code==="Escape"){if(!e.repeat){e.preventDefault();if(running)pause();else start();}return;}
 if(!Object.hasOwn(input.bindings,e.code))return;
 if(!editable(e)&&running)e.preventDefault();
 input.key(e.code,true,e.repeat,running&&!editable(e)&&!playing);
});
window.addEventListener("keyup",e=>input.key(e.code,false));
window.addEventListener("blur",()=>{bind=null;pause("Focus lost");});
document.addEventListener("visibilitychange",()=>{if(document.hidden){bind=null;pause("Tab hidden");}});
bindDisplay(canvas,()=>running,message=>{bind=null;pause(message);});
const interactive=()=>running&&!playing;
for(const el of document.querySelectorAll("[data-action]")) input.attach(el,el.dataset.action,interactive);
input.attach(canvas,"fire",interactive);
function poll(){
 pad.poll();if(pad.lost&&running){pause("Controller disconnected");return;}
 if(pad.pressed(P.START)){if(running)pause();else start();return;}
 if(!running||playing||!input.acceptsPad(pad))return;
 const x=pad.held(P.LEFT)?-127:pad.held(P.RIGHT)?127:Math.round(pad.axis(0)*127);
 let m=(pad.held(P.SOUTH)?B.jump:0)|(pad.held(P.WEST)||pad.held(P.RT)?B.fire:0)|(pad.held(P.EAST)?B.dash:0)|(pad.held(P.NORTH)?B.crouch:0)|(pad.held(P.UP)||pad.axis(1)<-.5?B.up:0)|(pad.held(P.DOWN)||pad.axis(1)>.5?B.down:0);
 input.source("pad",x,m);
}
$("sound").onclick=async()=>{try{audio??=new AudioContext();await audio.resume();sound=!sound;$("sound").textContent=sound?"Sound on":"Sound off";$("sound").setAttribute("aria-pressed",String(sound));}catch{status("Audio unavailable");}};
function beep(freq){if(!sound||audio?.state!=="running")return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type="triangle";o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq/2,t+.045);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.06);}
function tick(){
 if(!running)return;
 if(playing&&records.length>=playing.inputs.length){pause("Replay complete");return;}
 const i=playing?playing.inputs[records.length]:input.sample(),shots=state.shots,hits=state.hits;
 records.push(i);step(state,i);if(state.shots>shots)beep(130);if(state.hits>hits)beep(350);
 if(state.ended){pause(state.clear?"Street cleared":state.hp<=0?"Run lost":"Time limit");}
 else if(playing&&records.length===playing.inputs.length)pause("Replay complete");
}
$("export").onclick=async()=>{
 pause("Exporting replay");const g=generation,s=state;const r={schema:1,profile,tuning:{...tuning},inputs:records.slice(),digest:await digest(s)};
 if(g!==generation)return;const url=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="arcade2-flow-replay.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$("receipt").textContent=r.digest;status("Replay exported");
};
$("import").onchange=async e=>{
 const file=e.target.files[0];e.target.value="";if(!file)return;
 pause("Verifying replay");
 const token=generation;
 try{
  if(file.size>2_000_000)throw Error("file too large");
  const text=await file.text();
  if(token!==generation)return;
  const r=JSON.parse(text),s=replay(r),hash=await digest(s);
  if(token!==generation)return;
  if(hash!==r.digest)throw Error("digest mismatch");
  profile=s.profile;tuning={...s.c};reset();controls();playing=r;running=true;clock.setPaused(false);status("Verified replay playing");$("receipt").textContent=hash;canvas.focus();
 }catch(err){if(token===generation){status("Replay rejected");$("receipt").textContent=String(err.message);}}
};
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function render(){
 const px=state.body.x/256,py=state.body.y/256,cam=Math.max(0,Math.min(840,px-260));
 const sky=ctx.createLinearGradient(0,0,0,420);sky.addColorStop(0,"#102736");sky.addColorStop(1,"#60464c");rect(0,0,960,420,sky);
 for(let i=0;i<20;i++){const x=i*120-cam*.24;rect(x,95+(i*29)%70,90,210,"#203646");for(let j=0;j<4;j++)rect(x+12+j*17,145+(i*29)%70,6,22,"#36505c");}
 for(let i=0;i<16;i++){const x=i*140-cam*.6;rect(x,190,105,115,"#26343e");rect(x+8,205,89,8,"#52717b");rect(x+15,225,76,65,"#1b272f");}
 rect(0,296,960,124,"#283d46");for(let k=0;k<3;k++){rect(0,309+k*36,960,2,"#49616a");for(let i=0;i<20;i++)rect(i*85-cam%85,328+k*36,28,2,"#7d7960");}
 for(let i=0;i<20;i++){const x=i*96-cam;rect(x,294,3,9,"#e3b565");}
 const entities=[...state.enemies.filter(e=>e.hp>0).map(e=>({...e,z:e.z*256,enemy:true})),{x:px,z:state.z,player:true}].sort((a,b)=>a.z-b.z);
 for(const e of entities){const x=e.x-cam,y=346+e.z/8,alt=e.player?py:0;ctx.globalAlpha=.4;ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(x,y,15,5,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 if(e.player){const h=state.crouched?20:34,walk=Math.abs(state.body.vx)>0?Math.sin(state.tick*.5)*5:0;rect(x-10,y-alt-h,20,h-9,state.inv&&state.tick%6<3?"#f2cd87":"#63dccc");rect(x-7,y-alt-h-8,14,12,"#d7f1e8");rect(x-9+walk,y-alt-10,7,10,"#426e76");rect(x+2-walk,y-alt-10,7,10,"#426e76");rect(x+(state.facing>0?6:-25),y-alt-h+8,19,6,"#c2cad2");if(state.flash)rect(x+state.facing*23-4,y-alt-h+5,8,10,"#ffeab1");}
 else{rect(x-13,y-31,26,26,"#aa694f");rect(x-10,y-38,20,10,"#d5ad6a");rect(x-7,y-33,14,4,"#ffe290");rect(x-14,y-45,e.hp*9,3,"#f2bd6a");}
 }
 for(const b of state.bullets)rect(b.x-cam,346+b.z/8-b.y-22,12,3,"#9dfff2");
 for(const b of state.incoming)rect(b.x-cam,346+b.z/8-15,7,5,"#ff8a57");
 const exit=1740-cam;rect(exit,264,5,124,"#6ef1af");rect(exit-24,248,54,16,"#2d6f56");
 rect(14,14,322,55,"#0b1922");ctx.fillStyle="#e1f0ed";ctx.font="16px monospace";ctx.fillText(profile.toUpperCase()+"  /  HP "+state.hp+"  /  "+state.enemies.filter(e=>e.hp>0).length+" DRONES",24,36);ctx.fillStyle="#84c8b5";ctx.fillText("SECTOR 01  ·  "+Math.floor(px)+" / 1740",24,58);
 if(!running){rect(286,151,388,82,"#0b1922");ctx.textAlign="center";ctx.fillStyle="#d5ede5";ctx.font="22px monospace";ctx.fillText($("status").textContent,480,184);ctx.font="14px monospace";ctx.fillText("START / RESUME  ·  ESC",480,210);ctx.textAlign="start";}
}
function frame(now){
 const dt=last?Math.max(0,(now-last)/1000):0;last=now;frameMs=dt*1000;poll();
 if(running){const r=clock.advance(dt,tick);dropped+=r.dropped;}
 render();
 if(firstDraw){firstDraw=false;globalThis.performance?.mark?.("arcade:render");}
 $("metrics").textContent=["Tick       "+state.tick+" / "+LIMIT,"Frame ms   "+frameMs.toFixed(1),"Dropped s  "+dropped.toFixed(3),"Held mask  "+input.held,"Pending    "+input.pending,"Shots      "+state.shots,"Hits       "+state.hits,"Last shot  "+state.lastShotTick,"Jumps      "+state.jumps,"Jump delay "+state.lastJumpDelay+" ticks","Velocity   "+state.body.vx+" subunits/tick","Pad        "+(pad.armed?"armed":pad.connected?"neutral required":"none")].join("\n");requestAnimationFrame(frame);
}
showProfile();controls();bindings();pause("Ready");requestAnimationFrame(frame);
