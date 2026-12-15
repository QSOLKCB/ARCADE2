import {FixedClock} from "../vendor/vanillajs/time.js";
import {SurfaceInput,bindDisplay} from "../core/surface.js";
import {B,DEFAULT_KEYS} from "../core/input.js";
import {LEVELS} from "./levels.js";
import {create,step,digest,replay,DT,U,LIMIT,RULES} from "./sim.js";
import {formatTicks,newTiming,observe,eligible,ghostAt,loadBest,saveBest} from "./speedrun.js";
globalThis.performance?.mark?.("arcade:entry");

const $=id=>document.getElementById(id),canvas=$("world"),ctx=canvas.getContext("2d");
const clock=new FixedClock({step:DT,maxFrame:.1,maxSteps:6}),input=new SurfaceInput();
const {GamepadReader,BUTTON:P}=globalThis.QsolInput,pad=new GamepadReader();
let profile="flow",state=create(profile),records=[],playing=null,running=false,token=0,last=0,dropped=0,frameMs=0,bind=null,sound=false,audio=null;
globalThis.performance?.mark?.("arcade:state");
let firstDraw=true;
let category="practice",timing=newTiming(),best=null,bestMessage="",bestEpoch=0,ghost=false,writeQueue=Promise.resolve();
const pbCache=new Map();
const selection=()=>profile+":"+category;
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
function rememberBest(record){
 const key=record.profile+":"+record.category,prior=pbCache.get(key);
 if(!prior||record.ticks<prior.ticks)pbCache.set(key,record);
 return pbCache.get(key);
}
async function refreshBest(){
 const epoch=++bestEpoch,p=profile,c=category;
 best=pbCache.get(selection())||null;bestMessage=c==="practice"?"Practice — no records":"Checking local record…";
 if(c==="practice")return;
 try{
  const record=await loadBest(storage,p,c);
  if(epoch!==bestEpoch)return;
  best=record?rememberBest(record):pbCache.get(selection())||null;
  bestMessage=best?"Verified personal best":"No personal best yet";
 }catch(e){if(epoch===bestEpoch)bestMessage="Local record unavailable: "+String(e.message||e);}
}
function finishSpeedrun(){
 if(playing||category==="practice")return;
 const c=category,p=profile,key=selection(),s=state,inputs=records.slice();
 if(!eligible(s,c)){bestMessage="100% not completed — collect all three secrets";return;}
 bestMessage="Verifying completion…";
 const task=async()=>{
  try{
   const recording={schema:2,rules:RULES,profile:p,inputs,digest:await digest(s)};
   const result=await saveBest(storage,recording,c),record=rememberBest(result.best);
   if(selection()===key){
    best=record;
    bestMessage=result.saved?(result.improved?"NEW VERIFIED PERSONAL BEST":"Completed — personal best retained"):"Verified run; not saved: "+result.reason;
   }
  }catch(e){if(selection()===key)bestMessage="Run not admitted: "+String(e.message||e);}
 };
 writeQueue=writeQueue.then(task,task);
}
$("runmode").onchange=e=>{const c=e.target.value;if(!["practice","any","100"].includes(c))return;category=c;bind=null;reset();refreshBest();};
$("ghost").onchange=e=>{ghost=e.target.checked;};
window.addEventListener("storage",e=>{if(e.key===null||e.key.startsWith("arcade2:sector-zero:pb:"))refreshBest();});
const status=t=>$("status").textContent=t;
function clear(){input.clear();pad.reset();}
function pause(t="Paused"){token++;running=false;clock.setPaused(true);clear();$("start").textContent=state.tick&&!state.ended&&(!playing||records.length<playing.inputs.length)?"Resume":"Start";status(t);}
function reset(){pause("Ready");clock.reset();state=create(profile);records=[];playing=null;$("start").textContent="Start";timing=newTiming();dropped=0;$("receipt").textContent="";showProfile();}
function start(){if(bind||document.hidden||!document.hasFocus())return;if(state.ended||(playing&&records.length>=playing.inputs.length))reset();token++;clear();running=true;$("start").textContent="Start";clock.setPaused(false);canvas.focus({preventScroll:true});status("Running");}
function showProfile(){for(const p of ["classic","flow"])$(p).setAttribute("aria-pressed",String(p===profile));}
for(const p of ["classic","flow"])$(p).onclick=()=>{profile=p;bind=null;reset();refreshBest();};
$("start").onclick=start;$("pause").onclick=()=>pause();$("restart").onclick=()=>{bind=null;reset();start();};
const editable=e=>e.target?.closest?.("input,select,textarea,button,a");
function bindings(){$("bindings").textContent=Object.entries(input.bindings).filter(([,a])=>["left","right","up","down","jump","fire"].includes(a)).map(([k,a])=>k+": "+a).join(" · ");}
$("bind").onclick=()=>{pause("Press a new key");bind=$("action").value;};
$("defaults").onclick=()=>{bind=null;input.bindings={...DEFAULT_KEYS};pause();bindings();};
window.addEventListener("keydown",e=>{
 if(bind&&!e.repeat){e.preventDefault();if(e.code!=="Escape"){input.bindings[e.code]=bind;input.key(e.code,true,false,false);bindings();}bind=null;status("Ready");return;}
 if(e.code==="Escape"){if(!e.repeat){e.preventDefault();running?pause():start();}return;}
 if(!Object.hasOwn(input.bindings,e.code))return;
 if(running&&!editable(e))e.preventDefault();
 input.key(e.code,true,e.repeat,running&&!editable(e)&&!playing);
});
window.addEventListener("keyup",e=>input.key(e.code,false));
window.addEventListener("blur",()=>{bind=null;pause("Focus lost");});
document.addEventListener("visibilitychange",()=>{if(document.hidden){bind=null;pause("Tab hidden");}});
bindDisplay(canvas,()=>running,message=>{bind=null;pause(message);});
const interactive=()=>running&&!playing;
for(const el of document.querySelectorAll("[data-action]")) input.attach(el,el.dataset.action,interactive);
function poll(){
 pad.poll();if(pad.lost&&running){pause("Controller disconnected");return;}
 if(pad.pressed(P.START)){running?pause():start();return;}
 if(!running||playing||!input.acceptsPad(pad))return;
 const x=pad.held(P.LEFT)?-127:pad.held(P.RIGHT)?127:Math.round(pad.axis(0)*127);
 input.source("pad",x,(pad.held(P.SOUTH)?B.jump:0)|(pad.held(P.WEST)||pad.held(P.RT)?B.fire:0)|(pad.held(P.UP)||pad.axis(1)<-.5?B.up:0)|(pad.held(P.DOWN)||pad.axis(1)>.5?B.down:0));
}
$("sound").onclick=async()=>{try{audio??=new AudioContext();await audio.resume();sound=!sound;$("sound").textContent=sound?"Sound on":"Sound off";$("sound").setAttribute("aria-pressed",String(sound));}catch{status("Audio unavailable");}};
function beep(f){if(!sound||audio?.state!=="running")return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type="square";o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f/2,t+.06);g.gain.setValueAtTime(.025,t);g.gain.exponentialRampToValueAtTime(.001,t+.065);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.07);}
function tick(){
 if(!running)return;
 if(playing&&records.length>=playing.inputs.length){pause("Replay complete");return;}
 const i=playing?playing.inputs[records.length]:input.sample(),shots=state.shots,jumps=state.jumps,score=state.score,hp=state.hp;
 const priorLevel=state.level,priorTick=state.tick;
 records.push(i);step(state,i);observe(timing,state,priorLevel,priorTick);
 if(state.shots>shots)beep(140);if(state.jumps>jumps)beep(420);if(state.score>score)beep(780);if(state.hp<hp)beep(90);
 if(state.ended){pause(state.ended==="won"?"CAMPAIGN COMPLETE":state.ended==="lost"?"MISSION FAILED":"Time limit");if(state.ended==="won")finishSpeedrun();}
 else if(playing&&records.length===playing.inputs.length)pause("Replay complete");
}
$("export").onclick=async()=>{
 pause("Exporting replay");const g=token,s=state;
 try{const r={schema:2,rules:RULES,profile,inputs:records.slice(),digest:await digest(s)};
 if(g!==token)return;const url=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="arcade2-platform-replay.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$("receipt").textContent=r.digest;status("Replay exported");}
 catch(e){if(g===token)status("Export failed: "+e.message);}
};
$("import").onchange=async e=>{
 const file=e.target.files[0];e.target.value="";if(!file)return;
 bind=null;pause("Verifying replay");const g=token;
 try{
  if(file.size>3_000_000)throw Error("file too large");
  const raw=await file.text();if(g!==token)return;
  const r=JSON.parse(raw),s=replay(r),hash=await digest(s);
  if(g!==token)return;if(hash!==r.digest)throw Error("digest mismatch");
  profile=s.profile;reset();refreshBest();playing=r;$("receipt").textContent=hash;
  if(!r.inputs.length){pause("Empty replay verified");return;}
  start();status("Verified replay playing");
 }catch(e){if(g===token){status("Replay rejected");$("receipt").textContent=String(e.message);}}
};
const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
const label=(x,y,t,c="#f0e6cb")=>{ctx.fillStyle=c;ctx.font="10px monospace";ctx.fillText(t,x,y);};
function render(){
 const s=state,l=LEVELS[s.level],p=s.p,camX=Math.round(Math.max(0,Math.min(l.width-480,p.x/U-180))),camY=Math.round(Math.max(0,Math.min(l.height-270,p.y/U-130)));
 const palettes=[["#17263d","#293e55","#485c69","#597f8d"],["#2b1d37","#463046","#6b4c57","#cb7759"],["#121c35","#263153","#3d5277","#768ccd"]];
 const [bg,back,wall,trim]=palettes[s.level];
 rect(0,0,480,270,bg);
 for(let x=-Math.floor(camX/3)%96;x<480;x+=96){rect(x,0,48,270,back);for(let y=12;y<270;y+=48){rect(x+8,y,32,3,wall);rect(x+13,y+8,4,4,"#b4ad78");}}
 const R=(x,y,w,h,c)=>rect(x-camX,y-camY,w,h,c);
 for(const [x,y,w,h] of l.solids){
  R(x,y,w,h,wall);R(x,y,w,3,trim);
  for(let a=x+3;a<x+w;a+=16){R(a,y+5,1,Math.max(1,h-6),back);if(h>16)R(a+4,y+10,6,2,trim);}
 }
 for(const [x,y,w,h] of l.ladders){R(x+2,y,2,h,"#b79c65");R(x+w-4,y,2,h,"#b79c65");for(let a=y;a<y+h;a+=8)R(x+2,a,w-4,2,"#e0be77");}
 R(s.liftX/U,l.lift[1],l.lift[2],l.lift[3],"#c99759");R(s.liftX/U,l.lift[1],l.lift[2],2,"#f3dc91");
 const [ex,ey,ew,eh]=l.exit,locked=s.keys.some(k=>k.active);R(ex,ey,ew,eh,locked?"#9a4856":"#298868");R(ex+4,ey+4,ew-8,eh-4,locked?"#3f293c":"#73e8a3");label(ex-camX-6,ey-camY-4,locked?"LOCKED":"EXIT");
 for(const c of s.crates)if(c.hp>0){R(c.x/U,c.y/U,16,16,"#96603d");R(c.x/U+2,c.y/U+2,12,2,"#e4b269");R(c.x/U+2,c.y/U+12,12,2,"#d39356");R(c.x/U+7,c.y/U+4,2,8,"#432a29");}
 for(const k of [...s.keys,...s.pickups])if(k.active){const x=k.x/U,y=k.y/U;R(x,y+3,12,7,k.type==="key"?"#ffdf64":k.type==="health"?"#6aeba0":k.type==="ammo"?"#72c9ee":"#dba3ff");R(x+2,y+5,3,3,"#fff8da");if(k.type==="health"){R(x+5,y+2,2,10,"#fff8da");R(x+2,y+5,8,2,"#fff8da");}}
 for(const e of s.enemies)if(e.hp>0){const x=e.x/U,y=e.y/U;R(x+2,y+4,12,13,e.turret?"#cf785f":"#ad78c6");R(x+4,y,8,6,"#e0b1a0");R(x+6,y+2,5,2,"#ffdf64");R(x,y+17,6,5,"#687581");R(x+10,y+17,6,5,"#687581");}
 for(const b of s.bullets)R(b.x/U,b.y/U,4,2,"#b3fff1");
 for(const b of s.incoming)R(b.x/U,b.y/U,4,3,"#ff855e");
 const rival=ghost&&category!=="practice"&&!playing?ghostAt(best?.trace,s.tick,s.level):null;
 if(rival){ctx.save();ctx.globalAlpha=.48;R(rival.x/U,rival.y/U,12,22,"#9eacff");R(rival.x/U+2,rival.y/U+2,8,5,"#e1e5ff");ctx.restore();}
 const x=p.x/U,y=p.y/U;
 if(!p.inv||s.tick%8<4){const stride=p.vx?Math.floor(s.tick/5)%2:0;R(x+2,y,8,7,"#f2c483");R(x+1,y+7,10,9,"#36c5aa");R(x+2,y+16,4,6-stride,"#8fa5c4");R(x+7,y+16,4,5+stride,"#8fa5c4");R(x+(p.facing>0?7:-4),y+9,9,3,"#d3e2ee");R(x+(p.facing>0?7:3),y+2,2,2,"#18263a");}
 rect(0,0,480,26,"#101522");label(8,10,l.name,"#f5cc6a");label(389,10,formatTicks(s.tick),"#82e6c8");label(8,22,"HP "+s.hp+"  AMMO "+s.ammo+"  KEYS "+s.keys.filter(k=>!k.active).length+"/"+s.keys.length+"  SCORE "+s.score,"#b4e9d7");
 if(!running){rect(83,105,314,60,"#101522");label(101,126,$("status").textContent,"#f5cc6a");label(101,148,"START / RESUME  ·  ESC","#82e6c8");}
}
function frame(now){
 const dt=last?Math.max(0,(now-last)/1000):0;last=now;frameMs=dt*1000;poll();
 if(running)dropped+=clock.advance(dt,tick).dropped;
 render();
 if(firstDraw){firstDraw=false;globalThis.performance?.mark?.("arcade:render");}
 const s=state;
 $("runclock").textContent=formatTicks(s.tick);
 $("splitlist").textContent=LEVELS.map((l,n)=>{const t=timing.splits[n],pb=best?.splits[n];return (n+1)+". "+(t===undefined?"—":formatTicks(t))+(t!==undefined&&pb!==undefined?" ("+(t<pb?"−":t>pb?"+":"±")+formatTicks(Math.abs(t-pb))+")":"");}).join("\n");
 $("besttime").textContent=best?formatTicks(best.ticks):"—";$("beststatus").textContent=bestMessage;
 $("metrics").textContent=["Profile "+profile,"Tick "+s.tick+" / "+LIMIT,"Frame ms "+frameMs.toFixed(1),"Dropped s "+dropped.toFixed(3),"Jumps "+s.jumps,"Coyote "+s.coyoteJumps,"Buffered "+s.bufferedJumps,"Delay "+s.lastJumpDelay+" ticks","Grounded "+s.p.grounded,"Shots / hits "+s.shots+" / "+s.hits,"Secrets "+s.secrets,"Pad "+(pad.armed?"armed":pad.connected?"neutral required":"none")].join("\n");
 requestAnimationFrame(frame);
}
showProfile();bindings();pause("Ready");refreshBest();requestAnimationFrame(frame);
