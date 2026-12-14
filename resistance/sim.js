import {MOTION2D_SCALE as U} from "../vendor/vanillajs/motion2d.js";
import {overlap} from "../platform/sim.js";
import {B} from "./actions.js";
import {GROUND,LEVELS} from "./levels.js";
import {initCombat,resetCombat,combat,finishCombat,transaction,openArmoury,spendKey,LOCKERS,MAX_HP} from "./combat.js";
import {box,move,triangle,hazards} from "./world.js";

export {MAX_HP,U};
export const DT=1/60, LIMIT=54000, RULES="a2-003a-v1";
const axis = (n,limit) => Number.isInteger(n) && Math.abs(n)<=limit;
const mask = n => Number.isInteger(n) && n>=0 && n<=511;
const menuOnly = i => !i.held && !i.pressed && !i.x && !i.ax && !i.ay;
export function validInput(i) {
  return !!i && axis(i.x,127) && axis(i.ax,1) && axis(i.ay,1) && mask(i.held) && mask(i.pressed) &&
    Number.isInteger(i.order) && i.order>=-1 && i.order<=LOCKERS.length && (!i.order || menuOnly(i));
}

const types = {
  walker:[18,23,2], sentry:[22,24,4], drone:[22,16,2], hopper:[18,18,3], kite:[24,16,3],
  warden:[44,54,22], crusher:[50,54,32], oracle:[64,72,38], boss:[70,78,52]
};
function opponent([type,x,feet,travel=0,key=0],level) {
  const [w,h,base] = types[type];
  const gate = ["warden","crusher","oracle","boss"].includes(type);
  const hp = base+(gate?level:0);
  return {
    ...box(x,feet-h,w,h), type,hp,maxHp:hp,phase:1,active:false,gate,key:!!key,
    hover:type==="oracle" || (type==="warden" && feet<GROUND),
    shielded:false, flash:0,dir:-1,cooldown:52+x%26,age:0,volleys:0,
    homeX:x*U,homeY:(feet-h)*U,travel:travel*U
  };
}

function spawn(s,respawn=false) {
  const x = s.checkpoint ? LEVELS[s.level].checkpoint : 68;
  s.p = {...box(x,GROUND-26,14,26),vx:0,vy:0,facing:1,ax:1,ay:0,climbing:false,
    grounded:true,crouch:false,inv:respawn?90:0,coyote:0,buffer:0};
  s.inReach = false;
  s.incoming = [];
  resetCombat(s);
}
function load(s,level) {
  const l = LEVELS[level];
  s.level = level;
  s.localTick = 0;
  s.checkpoint = false;
  s.crates = l.crates.map(([x,drop])=>({...box(x,GROUND-20,20,20),drop,hp:2,flash:0}));
  for (const x of l.barricades) s.crates.push({...box(x,GROUND-38,28,38),barricade:true,hp:9,flash:0});
  s.enemies = l.enemies.map(a=>opponent(a,level));
  s.pickups = [{...box(...l.secret,14,14),type:"secret"}];
  s.prisoner = {...box(...l.prisoner,28,32),freed:false};
  s.lifts = l.lifts.map(([x,y,w,h,d])=>({...box(x,y-24,w,h),homeY:(y-24)*U,travel:(d-24)*U}));
  spawn(s);
}

export function create(profile="direct",category="practice") {
  if (!["direct","rotary"].includes(profile) || !["practice","any","rescue","100"].includes(category))
    throw Error("invalid Resistance settings");
  const s = {rules:RULES,profile,category,tick:0,ended:null,hp:MAX_HP,jumps:0,score:0,secrets:0,rescues:0,deaths:0};
  initCombat(s);
  load(s,0);
  return s;
}

function rescue(s,i) {
  const c = s.prisoner,p = s.p;
  s.inReach = !c.freed && Math.abs(p.x+p.w/2-c.x-c.w/2)<=32*U &&
    Math.abs(p.y+p.h/2-c.y-c.h/2)<=28*U;
  if (!s.inReach || !(i.pressed & B.use) || !spendKey(s)) return;
  s.inReach = false;
  c.freed = true;
  s.rescues++;
  s.score += 1000;
  s.hp = Math.min(MAX_HP,s.hp+2);
}

function volley(s,e) {
  const cx = e.x+e.w/2, cy = e.y+e.h/2;
  const orb = (dx,dy,y=cy) => {
    if (s.incoming.length<12) s.incoming.push({x:cx-3*U,y:y-3*U,w:6*U,h:6*U,dx,dy,ttl:150});
  };
  const track = () => {
    const x=s.p.x+s.p.w/2-cx, y=s.p.y+s.p.h/2-cy;
    const scale = 2*U/Math.max(U,Math.abs(x),Math.abs(y));
    orb(Math.trunc(x*scale),Math.trunc(y*scale));
  };
  e.volleys++;
  const odd = e.volleys%2;
  const high = (GROUND-20)*U, low = (GROUND-7)*U;
  switch (e.type) {
    case "boss":
      if (e.phase===1) {
        orb(-3*U,0,odd?high:low);
        orb(-3*U,0,(GROUND-60)*U);
      } else {
        for (const dy of [-240,-56,128]) orb(-640,dy);
        if (e.phase===3 && odd) track();
      }
      e.cooldown = [0,80,70,60][e.phase];
      break;
    case "crusher":
      // Alternating lanes, then an extra anti-air pulse during overdrive.
      orb(-3*U,0,odd?high:low);
      if (e.phase===2 && !odd) orb(-3*U,0,(GROUND-52)*U);
      e.cooldown = e.phase===1?82:66;
      break;
    case "oracle":
      if (e.phase===1 || odd) track();
      else for (const dy of [64,210,410]) orb(-2*U,dy);
      e.cooldown = [0,88,76,64][e.phase];
      break;
    case "warden":
      if (e.hover) {
        if (odd) track();
        else for (const dy of [96,224,384]) orb(-2*U,dy);
      } else if (e.volleys%3===0) track();
      else orb(-3*U,0,odd?high:low);
      e.cooldown = 68;
      break;
    case "sentry":
      orb(e.dir*3*U,0,e.y+5*U);
      e.cooldown = odd?24:132;
      break;
    default:
      track();
      e.cooldown = e.type==="drone"?122:150;
  }
}

// Project from the current pose. A moving target can still change a tracking
// shot before launch. Never spend the machine's live volley or cooldown.
export function previewVolley(s,e) {
  const view = {p:s.p,incoming:[]};
  volley(view,{...e});
  return view.incoming;
}

function enemies(s) {
  const p = s.p;
  for (const e of s.enemies) {
    if (e.flash) e.flash--;
    if (!e.hp) continue;
    // Sleep outside the visible lane. A returning actor gets a fresh
    // warning, never an immediate attack from a suspended timer.
    const dx=e.x-p.x, dy=e.y+e.h/2-p.y-p.h/2;
    const active = dx<=272*U && dx>=-118*U && Math.abs(dy)<=116*U;
    if (!active) {
      e.active = e.shielded = false;
      e.cooldown = Math.max(e.cooldown,30);
      continue;
    }
    e.active = true;
    e.age++;
    e.dir = dx>0?-1:1;
    if (e.hover) e.y = e.homeY-triangle(e.age,32)*U/2;
    if (e.travel) {
      const speed = e.type==="walker" ? 144 : 256;
      e.x = e.homeX+triangle(e.age*speed,e.travel);
      if (e.type==="drone") e.y = e.homeY+(triangle(e.age,36)-18)*U;
      if (e.type==="kite") e.y = e.homeY+triangle(e.age,84)*U;
      if (e.type==="hopper") {
        const t = Math.min(60,e.age%106);
        e.y = e.homeY-t*(60-t)*16;
      }
    }
    if (e.type==="crusher") e.phase = e.hp*2>e.maxHp?1:2;
    if (e.type==="oracle" || e.type==="boss") {
      e.phase = e.hp*3>e.maxHp*2 ? 1 : e.hp*3>e.maxHp ? 2 : 3;
      if (e.type==="boss" && e.phase===3) e.y = e.homeY-triangle(e.age,76)*U/2;
    }
    if (--e.cooldown===0) volley(s,e);
    // The blue shell closes only during the visible wind-up. Each major
    // machine leaves at least 42 ticks open after its volley.
    e.shielded = ["oracle","crusher","boss"].includes(e.type) && e.cooldown<=18;
  }
}

function hazardsAndOrbs(s) {
  const p = s.p;
  let hurt = hazards(s.level).some(a=>overlap(p,a)) || s.enemies.some(e=>e.hp && overlap(p,e));
  s.incoming = s.incoming.filter(b=>{
    b.x += b.dx;
    b.y += b.dy;
    if (s.crates.some(c=>c.barricade && c.hp && overlap(b,c))) return false;
    if (overlap(p,b)) { hurt=true; return false; }
    return --b.ttl>0 && b.y<GROUND*U && b.y+b.h>0 && Math.abs(b.x-p.x)<=310*U && Math.abs(b.y-p.y)<=170*U;
  });
  if (hurt && !p.inv && !s.shield) {
    s.hp--;
    p.inv = 90;
  }
}

function travel(s,i) {
  const l = LEVELS[s.level];
  s.localTick++;
  if (s.p.inv) s.p.inv--;
  for (const c of s.crates) if (c.flash) c.flash--;
  move(s,i);
  enemies(s);
  combat(s,i);
  rescue(s,i);
  hazardsAndOrbs(s);
  finishCombat(s);
  if (!s.hp) {
    s.deaths++;
    if (s.category==="practice") {
      s.hp = MAX_HP;
      spawn(s,true);
    } else s.ended = "lost";
  } else if (s.p.x>=l.exit*U && Math.abs(s.p.y+s.p.h-l.exitY*U)<=26*U) {
    s.score += 1000;
    if (s.level===LEVELS.length-1) s.ended = "won";
    else {
      // Grant the stage recovery before quoting Repair, so a key can never
      // buy HP that deployment would have restored for free.
      s.hp = Math.min(MAX_HP,s.hp+4);
      openArmoury(s,s.level);
    }
  } else if (s.category==="practice" && s.p.x>=l.checkpoint*U) {
    s.checkpoint = true;
  }
}

export function step(s,i) {
  if (!validInput(i) || (s.armoury ? !menuOnly(i) : i.order!==0)) throw Error("invalid Resistance input");
  if (s.ended) return;
  s.tick++;
  if (s.armoury) {
    if (i.order) transaction(s,i.order);
    if (!s.armoury) load(s,s.level+1);
  } else travel(s,i);
  if (!s.ended && s.tick>=LIMIT) s.ended = "limit";
}

export function snapshot(s) {
  const {timer,secondaryTimer,...state} = s;
  return {...structuredClone(state),timer:timer.snapshot(),secondaryTimer:secondaryTimer.snapshot()};
}
export async function digest(s) {
  const data = new TextEncoder().encode(JSON.stringify(snapshot(s)));
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256",data));
  return Array.from(bytes,n=>n.toString(16).padStart(2,"0")).join("");
}
