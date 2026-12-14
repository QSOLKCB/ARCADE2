import {triangle} from "../resistance/world.js";
import {emit} from "../tempest/events.js";
import {SHIPS,PROFILES,DIFFICULTIES,LEVELS,U,B} from "./levels.js";
import {rect,place,move,collect} from "./flight.js";
import {formation,march,guardian,advanceBoss} from "./formation.js";
import {schedule,reconcile} from "./patterns.js";
import {settle,purge,control} from "./combat.js";
export * from "./levels.js";
export {digest} from "../tempest/sim.js";
export const RULES="a2-008-v1",DT=1/60,LIMIT=90000;
const axis=x=>x===-1 || x===0 || x===1;
const mask=(x,n)=>Number.isInteger(x) && x>=0 && x<n;
export const validInput=i=>!!i && axis(i.x) && axis(i.y) && mask(i.held,256) && mask(i.pressed,512);

export function create(profile=PROFILES[0], category="campaign") {
  if (!PROFILES.includes(profile) || !["practice","campaign","survival","rush","any","100"].includes(category))
    throw Error("invalid sortie");
  const [ship,difficulty,route]=profile.split("-");
  const s={rules:RULES,category,profile,ship,difficulty,route,budget:DIFFICULTIES[difficulty].budget,
    tick:0,level:0,previous:0,visit:0,serial:0,score:0,kills:0,destroyed:0,secrets:0,wave:0,
    shots:0,hits:0,refused:0,assists:0,lives:category==="campaign"?2:0,deaths:0,ended:null,
    commands:"",eventCount:0,omitted:0,events:[],
    stats:{peakBolts:0,peakThreat:0,refused:0,spawns:0,damage:0,phases:0,denied:0,
      retiredFormations:0,created:0,retired:0,blocks:0,clears:0,fired:0,cancelled:0,
      minWarning:0,missiles:0},
    bolts:[],reservations:[]};
  load(s,0);
  return s;
}

function load(s,n) {
  s.stats.retiredFormations+=s.formations?.length??0;
  purge(s);
  const hp=SHIPS[s.ship].hp, old=s.p;
  const p={...rect("pilot",s.ship,93,132,6,6),hp,maxHp:hp,inv:0,charge:0,cooldown:0,
    secondary:0,weapon:old?.weapon??"pulse",speed:old?.speed??1,precision:false,ammo:8,
    power:old?.power??0,module:{...rect("kite","module",116,129,12,12),state:"front",dock:"front",cd:0}};
  Object.assign(s,{p,level:n,scroll:0,gravity:0,localTick:0,clear:0,enemies:[],items:[],
    terrain:[],formations:[],boss:null,message:LEVELS[n].brief,notice:160});
  s.visit++;
}

function drift(s) {
  for (const a of s.items) place(a,a.x-U,a.y);
  for (const a of s.terrain) {
    a.age++;
    const range={rock:18,spore:22,press:44,crystal:26}[a.kind]??0;
    const d=range?triangle(a.age,range*2)-range:0;
    const delta=a.kind==="press"?(a.home<100*U?1:-1)*(d+range)/2:d;
    place(a,a.x-U,a.home+delta*U);
  }
}
function stage(s) {
  const t=s.localTick, l=LEVELS[s.level];
  if (s.category==="survival") {
    if (t%152===1) {
      const row=LEVELS[s.wave%6].waves[Math.floor(s.wave/6)%8];
      formation(s,...row.slice(1)); s.wave++;
      s.message="Endurance · wave "+s.wave; s.notice=76;
      if (!(s.wave%4)) s.items.push(rect("cache"+s.wave,"repair",481,115,14,14));
    }
    return;
  }
  const rush=s.category==="rush";
  if (!rush) {
    for (const [due,kind,y,score] of l.waves) if (due===t) formation(s,kind,y,score);
    for (const [due,kind,y,h] of l.terrain) if (due===t) {
      const size={wall:62,gate:18,rock:42,spore:32,press:48,crystal:26}[kind];
      const hp=kind==="wall"?65:kind==="gate"?28:20;
      const a=rect("prop"+(++s.serial),kind,481,y,size,h);
      const range={rock:18,spore:22,crystal:26}[kind]??0;
      s.terrain.push({...a,hp,maxHp:hp,flash:0,home:a.y,age:range,terrain:true});
    }
    for (const [due,kind,y] of l.items) if (due===t)
      s.items.push(rect("item"+(++s.serial),kind,481,y-8,16,16));
  }
  if (t===(rush?1:l.length)) guardian(s);
}

function update(s,i,press) {
  if (press&B.next) {
    s.assists++;
    if (s.category==="practice") {
      if (s.level===5) s.secrets=0;
      load(s,(s.level+1)%6);
      return;
    }
  }
  if (s.notice && !--s.notice) s.message="";
  if (s.clear) {
    if (!--s.clear) {
      if (s.level===5) s.ended="won";
      else load(s,s.level+1);
    }
    return;
  }
  if (s.category!=="rush" && !s.boss) s.scroll+=U;
  s.gravity=s.level===4 && !s.boss?(Math.floor(s.localTick/160)%2?8:-8):0;
  move(s,i,press);
  drift(s); collect(s);
  for (const a of s.terrain.concat(s.enemies)) if (a.flash) a.flash--;
  march(s); advanceBoss(s); stage(s);
  settle(s);
  if (!s.p.hp) {
    s.deaths++; emit(s,"death",s.p);
    if (s.category==="practice") s.assists++;
    else if (s.lives) s.lives--;
    else { reconcile(s); s.ended="lost"; return; }
    s.p.hp=s.p.maxHp; s.p.inv=180;
  }
  if (s.clear) {
    s.message="Guardian silent · sector clear"; s.notice=s.clear;
    return;
  }
  control(s,i,press);
  schedule(s);
  s.stats.peakBolts=Math.max(s.stats.peakBolts,s.bolts.length);
}
export function step(s,i) {
  if (s.ended) return;
  if (!validInput(i)) throw Error("invalid flight input");
  s.tick++; s.localTick++; s.events=[];
  s.commands+=String.fromCharCode(i.x+1,i.y+1,i.held,i.pressed);
  const press=i.pressed&~s.previous;
  s.previous=i.held;
  update(s,i,press);
  if (!s.ended && s.tick>=LIMIT) s.ended="limit";
}

export function snapshot(s) {
  const {commands,...state}=s;
  const objective=s.category==="survival"?"Survive the flotilla · wave "+s.wave:s.clear?"Sector clear":
    s.boss?s.enemies.some(a=>a.kind==="relay")?"Shatter the relay below the eye":
    s.boss.guard?"Phase lock · evade":"Strike the exposed eye":
    "Reach "+LEVELS[s.level].title+" · "+s.secrets+" / 12 cores";
  return structuredClone({...state,objective});
}
