import {B,MODES,PROFILES,U} from "./actions.js";
import {load,advanceWave,spawnPlayer,solids,tether,collect,drop} from "./world.js";
import {advanceActor,commands,movePlayer,pursue,settle,expire,release} from "./combat.js";

export {U};
export const DT=1/60, LIMIT=108000, RULES="a2-004-v1";
const axis=v=>Number.isInteger(v) && Math.abs(v)<=1;
const mask=v=>Number.isInteger(v) && v>=0 && v<=255;
export function validInput(i) {
  return !!i && axis(i.x) && axis(i.y) && mask(i.held) && mask(i.pressed);
}

export function create(profile="juno",category="campaign") {
  if (!PROFILES.includes(profile) || !MODES.includes(category)) throw Error("invalid fighter or category");
  const s={profile,category,rules:RULES,tick:0,time:0,ended:null,next:2,serial:1,
    buffer:null,pending:null,score:0,secrets:0,deaths:0,comboUntil:0,contacts:[],
    stats:{accepted:0,rejected:0,executed:0,expired:0,last:"Ready",expiry:"",
      combo:0,bestCombo:0,damage:0,received:0,hits:0,blocks:0,interruptions:0,knockdowns:0,kills:0}};
  load(s,0);
  return s;
}

function worldStep(s,i) {
  s.time++;
  s.local++;
  if (s.gap) s.gap--;
  if (s.time>s.comboUntil) s.stats.combo=0;
  for (const a of [s.p,...s.enemies]) advanceActor(s,a);
  const pending=s.pending;
  s.pending=null;
  commands(s,pending ? {...pending,pressed:i.pressed|pending.pressed,held:i.held|pending.held} : i,false);
  const walls=solids(s);
  movePlayer(s,i,walls);
  for (const e of s.enemies) pursue(s,e,walls);
  tether(s);
  settle(s);
  collect(s);
  if (!s.p.hp) {
    s.deaths++;
    if (s.category==="practice" || (s.category==="campaign" && s.deaths<=2)) {
      drop(s,s.p);
      release(s,s.p);
      spawnPlayer(s,s.checkpoint);
      s.p.inv=96;
    } else s.ended="lost";
  }
  if (!s.ended) {
    const old=s.level;
    advanceWave(s);
    if (s.level!==old) {
      expire(s,"stage change");
      s.stats.combo=0;
    }
  }
}

export function step(s,i) {
  if (s.ended) return;
  if (!validInput(i)) throw Error("invalid fighter input");
  s.tick++;
  s.contacts=[];
  s.fx=s.fx.filter(f=>++f.age<=16);
  if (s.hitstop) {
    // IGT and input capture keep running. The action clock, its deadlines,
    // movement, hazard phases, animation ages and recovery all freeze.
    s.hitstop--;
    // Retain the direction of a complete tap. Resolve a jump + strike chord
    // in the normal order on thaw, before an attack can lock out the jump.
    if (s.pending) s.pending.pressed|=i.pressed;
    else if (i.pressed&(B.jump|B.dodge)) s.pending={x:i.x,y:i.y,held:i.held,pressed:i.pressed};
    else commands(s,i,true);
  } else worldStep(s,i);
  if (s.tick>=LIMIT && !s.ended) s.ended="limit";
  if (s.ended) expire(s,"run ended");
}
export const snapshot=s=>structuredClone(s);
export async function digest(s) {
  const bytes=new TextEncoder().encode(JSON.stringify(s));
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}
