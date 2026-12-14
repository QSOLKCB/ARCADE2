import {stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {sweep, overlap} from "../platform/sim.js";
import {U} from "./actions.js";
import {LEVELS} from "./levels.js";
import {FIGHTERS} from "./moves.js";

export const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
const TOP = 146*U, BOTTOM = 245*U, WEST = 20*U;
export const FOES = {
  punk:     {hp:37,speed:18,key:"jab"},
  runner:   {hp:29,speed:33,key:"rush"},
  brute:    {hp:82,speed:13,key:"slam"},
  grappler: {hp:53,speed:21,key:"clinch"},
  guard:    {hp:56,speed:17,key:"sweep"},
  carrier:  {hp:42,speed:19,key:"jab"},
  acrobat:  {hp:36,speed:27,key:"vault"},
  elite:    {hp:62,speed:24,key:"flurry"},
  boss:     {hp:178,speed:24}
};
export function effect(s,kind,a,face=a.face||1,move="",heavy=false) {
  s.fx.push({kind,x:a.x,y:a.y,z:a.z||0,face,age:0,heavy,move});
}

const uses = {pipe:6,club:4,bottle:1,crate:1};
const widths = {barrel:12,sign:9,bench:26,stall:28};
export function place(s,kind,x,y,drop=null) {
  const item = {id:s.next++,kind,x,y,z:0,owner:0,uses:uses[kind]||0,drop,
    hp:widths[kind] ? (kind==="stall" ? 26 : 15) : 0, flying:false};
  s.items.push(item);
  return item;
}
export function equip(a,item) {
  if (!item?.uses || item.owner || item.flying || a.weapon) return false;
  item.owner = a.id;
  a.weapon = item.id;
  return true;
}
export function drop(s,a) {
  const item = s.items.find(o=>o.id===a.weapon);
  if (item) Object.assign(item,{owner:0,x:a.x,y:a.y,z:0});
  a.weapon = 0;
  return item;
}
export function wear(s,a) {
  const item = s.items.find(o=>o.id===a.weapon);
  if (item && --item.uses===0) {
    drop(s,a);
    effect(s,"break",item,a.face,item.kind);
    s.items.splice(s.items.indexOf(item),1);
  }
}
export function collect(s) {
  const p = s.p;
  if (!p.grounded || p.down || p.heldBy || !p.hp) return;
  s.items = s.items.filter(o=>{
    if (Math.abs(o.x-p.x)>20*U || Math.abs(o.y-p.y)>14*U) return true;
    if (o.kind==="food" && p.hp<p.maxHp) p.hp=Math.min(p.hp+40,p.maxHp);
    else if (o.kind==="shield") p.shield=540;
    else if (o.kind==="tape") { s.secrets++; s.score+=1000; }
    else return true;
    effect(s,"pickup",o,1,o.kind);
    return false;
  });
}
function actor(id,kind,name,x,y,hp,face) {
  return {id,kind,name,x,y,z:0,vx:0,vy:0,vz:0,grounded:true,face,hp,maxHp:hp,
    guard:false,stun:0,inv:0,down:0,dodge:0,grab:0,heldBy:0,weapon:0,attack:null,
    phase:1,run:0,boss:kind==="boss",push:0,wait:0,turn:0,grip:0,crash:null};
}
export function spawnPlayer(s,x=96*U) {
  s.p = {...actor(1,s.profile,s.profile.toUpperCase(),x,198*U,FIGHTERS[s.profile].hp,1),
    shield:0,meter:100,counter:0,evade:0,dx:0,dy:0};
}
// On the fixed Neon court, interleave visiting crews with a boss every
// fourth wave. The later groups attack from both edges. No ambient RNG.
const gauntlet=[[0,0],[1,1],[3,1],[0,3],[2,1],[4,2],[5,1],[0,3],
  [3,3],[4,3],[5,4],[0,3]].map(([level,index])=>LEVELS[level].waves[index]);
export function encounter(s) {
  const stage=LEVELS[s.level], survival=s.category==="survival";
  const [mark,...group] = survival ? gauntlet[s.wave%gauntlet.length] : stage.waves[s.wave];
  s.wave++;
  s.checkpoint=survival ? 230*U : mark*U;
  s.gate=survival ? s.exit : Math.min(s.exit-40*U,(mark+265)*U);
  s.gap=12;
  for (const [kind,offset,depth] of group) {
    const {p}=s;
    const bonus = survival ? Math.min(150,3*(s.wave-1)) : s.level*2;
    let x=clamp((mark+offset)*U,WEST,s.gate);
    if (survival) {
      x=clamp(p.x+offset*U,WEST,s.gate);
      if (Math.abs(x-p.x)<92*U) x=p.x-Math.sign(offset)*128*U;
      if (kind==="boss" && s.wave>=8) {
        const partner=actor(s.next++,"elite","ELITE",p.x<230*U ? 411*U : 45*U,
          235*U,FOES.elite.hp+bonus,p.x<230*U ? -1 : 1);
        s.enemies.push(partner);
      }
    }
    const boss=kind==="boss";
    const hp=FOES[kind].hp+bonus+(boss ? s.level*27 : 0);
    const e=actor(s.next++,kind,boss ? stage.boss : kind.toUpperCase(),x,depth*U,hp,x>p.x ? -1 : 1);
    if (kind==="carrier") equip(e,place(s,["pipe","club","bottle"][s.wave%3],e.x,e.y));
    s.enemies.push(e);
  }
}
export function load(s,level) {
  const stage=LEVELS[level], survival=s.category==="survival";
  const hp=s.p?.hp;
  Object.assign(s,{level,exit:(survival ? 440 : stage.exit)*U,local:0,items:[],zones:[],
    wave:0,enemies:[],reservation:0,fx:[],gap:0,rest:0,hitstop:0});
  spawnPlayer(s);
  if (hp) s.p.hp=Math.min(s.p.maxHp,hp+60);
  for (const [kind,x,y,dropKind] of stage.items) {
    if (!survival || x<360) place(s,kind,x*U,y*U,dropKind);
  }
  if (!survival) for (const [kind,x,y,w,h,period,offset=0] of stage.zones) {
    s.zones.push({id:s.next++,kind,x:x*U,y:y*U,w:w*U,h:h*U,period,offset,
      dir:kind==="belt" ? period : 0,warning:false,active:kind==="belt",pulse:null});
  }
  encounter(s);
}
export function advanceWave(s) {
  if (s.enemies.length) return;
  if (s.category==="survival") {
    if (++s.rest<65) return;
    s.rest=0;
    // Keep survival bounded even when the player ignores all supplies.
    s.items=s.items.filter(o=>o.owner || o.flying).concat(
      s.items.filter(o=>!o.owner && !o.flying).slice(-5));
    if (s.wave%3===0) place(s,"food",220*U,161*U);
    encounter(s);
    return;
  }
  const next=LEVELS[s.level].waves[s.wave];
  s.gate=s.exit;
  if (next && s.p.x>=next[0]*U) encounter(s);
  else if (!next && s.p.x>=s.exit) {
    if (s.level===LEVELS.length-1) s.ended="won";
    else load(s,s.level+1);
  }
}

export function inZone(a,z) {
  return overlap({x:a.x-5*U,y:a.y-3*U,w:10*U,h:6*U},
    {x:z.x-z.w/2,y:z.y-z.h/2,w:z.w,h:z.h});
}
export function solids(s) {
  return s.items.filter(o=>o.hp).map(o=>{
    const r=widths[o.kind]*U;
    return {x:o.x-r,y:o.y-7*U,w:2*r,h:14*U};
  });
}

// Integer planar motor with a second, independent jump arc. Footprints sweep
// against furniture. Enemies can sidestep a blockage or vault over it.
export function travel(s,a,dx,dy,walls) {
  if (a.heldBy) return;
  if (a.z || a.vz) {
    a.vz-=4;
    a.z=Math.max(0,a.z+a.vz);
    if (!a.z) a.vz=0;
  }
  a.grounded=!a.z;
  if (a.push) {
    dx+=a.push;
    a.push=Math.trunc(a.push*7/8);
  }
  if (a.grounded) for (const zone of s.zones) {
    if (zone.dir && inZone(a,zone)) dx+=zone.dir*15;
  }
  const x=a.x,y=a.y;
  if (a.z<12*U && !a.dodge && !a.down) {
    const feet={x:x-7*U,y:y-4*U,w:14*U,h:8*U};
    const free=sweep(feet,dx,"x",walls);
    if (free!==dx && a!==s.p && !a.attack && !a.stun) {
      // Commit to the chosen side long enough to clear the obstacle.
      if (!a.detour) a.detour=a.y<196*U ? 1 : -1;
      dy=a.detour*24;
    } else if (a.detour && dx) a.detour=0;
    dx=free;
    feet.x+=dx;
    dy=sweep(feet,dy,"y",walls);
  }
  const moved=stepBody2D({x,y},{impulseX:dx,impulseY:dy},
    {profile:"shmup",bounds:{minX:WEST,maxX:s.gate,minY:TOP,maxY:BOTTOM}});
  a.vx=moved.x-x; a.vy=moved.y-y;
  a.x=moved.x; a.y=moved.y;
}
export function tether(s) {
  const actors=[s.p,...s.enemies];
  for (const a of actors) if (a.grab) {
    const target=actors.find(t=>t.id===a.grab);
    target.x=clamp(a.x+a.face*24*U,WEST,s.gate);
    target.y=a.y;
    target.face=-a.face;
    target.z=target.vz=target.vx=target.vy=0;
    target.grounded=true;
  }
}
