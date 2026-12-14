import {B,U,enemy,LEVELS} from "./levels.js";
import {load,walk,reward,objective} from "./world.js";
import {combat} from "./combat.js";
import {emit} from "./events.js";
import {overlap} from "../platform/sim.js";

export {B,U,load};
export const DT=1/60, RULES="a2-007-v1", LIMIT=90000;
const dir=x=>x===-1||x===0||x===1;
const mask=x=>Number.isInteger(x)&&x>=0&&x<128;
export const validInput=i=>!!i&&dir(i.x)&&dir(i.ax)&&dir(i.ay)&&mask(i.held)&&mask(i.pressed);

export function create(profile="flow",category="campaign") {
  if (profile!=="flow" || !["practice","campaign","survival","any","100"].includes(category))
    throw Error("invalid Tempest profile or category");
  const s={profile,category,rules:RULES,tick:0,score:0,wave:0,countdown:1,ended:null,
    lives:category==="campaign"?2:0,deaths:0,assists:0,kills:0,hits:0,shots:0,destroyed:0,secrets:0,
    visit:0,serial:0,previous:0,events:[],eventCount:0,omitted:0,commands:"",
    p:{hp:100,maxHp:100,weapon:"pulse",cooldown:0,boost:0,fuel:0}};
  load(s,0);
  return s;
}

function survival(s) {
  if (s.enemies.length || --s.countdown>0) return;
  s.countdown=90;
  const wave=++s.wave, id="wave"+wave+"-";
  const right=s.p.x<230*U;
  if (!(wave%4)) {
    const spec=LEVELS[(wave/4-1)%6];
    s.enemies.push(enemy(id+spec.boss,spec.boss,right?350:5,null,spec.hp));
  } else {
    s.enemies.push(enemy(id+"base",wave%3===0?"atlas":"sentry",right?410:18),
      enemy(id+"wheel","roller",right?356:74));
    if (wave>1) s.enemies.push(enemy(id+"wing","drone",right?334:113,112));
  }
  s.bolts=[];
}

function play(s,i,press) {
  if (press&B.next) {
    s.assists++;
    if (s.category==="practice") {
      if (s.level===LEVELS.length-1) s.secrets=0;
      s.p.hp=100;
      load(s,(s.level+1)%LEVELS.length);
      return;
    }
  }
  if (s.notice && !--s.notice) s.message="";
  if (s.category==="survival") survival(s);
  walk(s,i,press);
  combat(s,i,press);
  if (!s.p.hp) {
    emit(s,"death",s.p);
    s.deaths++;
    if (s.category==="practice") s.assists++;
    else if (s.lives) s.lives--;
    else { s.ended="lost"; return; }
    s.p.hp=100; s.p.inv=150;
  }
  reward(s);
  if (s.gate.open && overlap(s.p,s.gate)) {
    if (s.level===LEVELS.length-1) s.ended="won";
    else {
      s.p.hp=Math.min(100,s.p.hp+25);
      load(s,s.level+1);
    }
  }
}

export function step(s,i) {
  if (s.ended) return;
  if (!validInput(i)) throw Error("invalid Tempest input");
  s.tick++; s.localTick++; s.events=[];
  s.commands+=String.fromCharCode(i.x+1,i.ax+1,i.ay+1,i.held,i.pressed);
  const press=i.pressed&~s.previous;
  s.previous=i.held;
  play(s,i,press);
  if (!s.ended && s.tick>=LIMIT) s.ended="limit";
}

export function snapshot(s) {
  const {commands,...view}=s;
  return structuredClone({...view,objective:objective(s)});
}

export async function digest(s) {
  const bytes=new TextEncoder().encode(JSON.stringify(s));
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
}
