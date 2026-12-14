import {WeaponTimer} from "../vendor/vanillajs/weapons.js";
import {overlap} from "../platform/sim.js";
import {B,LEVELS} from "./levels.js";
import {walk,load,interact,gates,guidance,notify} from "./world.js";
import {schedule,resolve} from "./director.js";
import {combat} from "./combat.js";

export {B,U} from "./levels.js";
export {load};
export const RULES="a2-006-v1", DT=1/60, LIMIT=90000;
const axis=v=>v===0 || v===1 || v===-1;
const mask=v=>Number.isInteger(v) && v>=0 && v<32;
export const validInput=i=>!!i && axis(i.x) && axis(i.y) && axis(i.ax) && axis(i.ay) && mask(i.held) && mask(i.pressed);

export function create(profile="authored",category="campaign") {
  if (!["authored","adaptive"].includes(profile) ||
    !["campaign","practice","any","100","survival"].includes(category)) throw Error("invalid BREACH mode");
  const s={profile,category,rules:RULES,tick:0,ended:null,cycle:0,score:0,secrets:0,assists:0,deaths:0,
    lives:category==="campaign"?2:0,shots:0,hits:0,kills:0,serial:0,
    commands:"",previous:0,events:[],
    timer:new WeaponTimer({magazineSize:LIMIT,reserve:0,interval:7*DT}),
    ledger:{ammo:{generated:12,spent:0,discarded:0},cells:{generated:0,spent:0,discarded:0}},
    p:{hp:100,maxHp:100,ammo:12,cells:0,shield:0,upgrade:false,weapon:"spark",cooldown:0,dx:0,dy:0}};
  load(s,0);
  return s;
}

function play(s,i,press) {
  if (press&B.next) {
    s.assists++;
    if (s.category==="practice") {
      s.p.hp=100;
      if (s.level===LEVELS.length-1) {
        s.cycle++;
        s.secrets=s.score=0;
      }
      load(s,(s.level+1)%LEVELS.length);
      return;
    }
  }
  if (s.notice && !--s.notice) s.message="";
  walk(s,i,press);
  schedule(s);
  gates(s);
  interact(s,press,i.held);
  combat(s,i,press,DT);
  resolve(s);
  gates(s);
  if (!s.p.hp) {
    s.deaths++; s.events.push("death");
    if (s.category==="practice") s.assists++;
    else if (s.lives) s.lives--;
    else { s.ended="lost"; return; }
    s.p.hp=100; s.p.inv=150;
    notify(s,"Emergency suit restart");
  }
  if (s.exit.open && (press&B.use) && overlap(s.p,s.exit) && !s.events.includes("clear")) {
    s.events.push("exit");
    if (s.level+1===LEVELS.length) s.ended="won";
    else load(s,s.level+1);
  }
}

export function step(s,i) {
  if (s.ended) return;
  if (!validInput(i)) throw Error("invalid BREACH input");
  s.tick++; s.localTick++; s.events=[];
  s.commands+=String.fromCharCode(i.x+1,i.y+1,i.ax+1,i.ay+1,i.held,i.pressed);
  const press=i.pressed&~s.previous;
  s.previous=i.held;
  play(s,i,press);
  if (!s.ended && s.tick>=LIMIT) s.ended="limit";
}

export function snapshot(s) {
  const {commands,timer,...view}=s;
  return structuredClone({...view,...guidance(s)});
}

export async function digest(s) {
  const bytes=new TextEncoder().encode(JSON.stringify({...s,timer:s.timer.snapshot()}));
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
}
