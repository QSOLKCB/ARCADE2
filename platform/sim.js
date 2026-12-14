import {createBody2D,stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {WeaponTimer} from "../vendor/vanillajs/weapons.js";
import {B} from "../core/input.js";
import {LEVELS} from "./levels.js";

export const DT=1/60, U=256, LIMIT=54000, RULES="a2-002-v2";
export const PROFILES=Object.freeze({
  classic:Object.freeze({speed:512,acceleration:128,drag:128,jumpSpeed:512,gravity:8,fallSpeed:512,coyote:0,buffer:0,variable:false}),
  flow:Object.freeze({speed:512,acceleration:128,drag:128,jumpSpeed:512,gravity:8,fallSpeed:512,coyote:6,buffer:6,variable:true})
});
const W=12*U,H=22*U, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const box=([x,y,w,h])=>({x:x*U,y:y*U,w:w*U,h:h*U});
const item=([x,y],type)=>({...box([x,y,12,12]),type,active:true});
export const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const playerBox=p=>({x:p.x,y:p.y,w:W,h:H});
// A Foundry session binds one compiled room to its own state. Never swap
// campaign tables or motor profiles, even briefly during an A/B playtest.
const level=s=>s.room??LEVELS[s.level];
const solidBoxes=s=>[...level(s).solids.map(box),...s.crates.filter(c=>c.hp>0),...(s.keys.some(k=>k.active)?[box(level(s).exit)]:[])];
const liftBox=s=>level(s).lift&&({...box(level(s).lift),x:s.liftX});
const weapon=()=>new WeaponTimer({magazineSize:LIMIT,reserve:0,interval:8*DT});
function load(s,n){
 s.level=n;const l=level(s);s.localTick=0;s.p={x:l.spawn[0]*U,y:l.spawn[1]*U,vx:0,vy:0,grounded:true,facing:1,coyote:0,buffer:0,bufferAt:-1,inv:0};
 s.keys=l.keys.map(k=>item(k,"key"));
 s.crates=l.crates.map(c=>({...box([...c,16,16]),hp:2}));
 s.pickups=s.room?l.secrets.map(c=>item(c,"secret")):[item(l.secret,"secret"),item([l.width-100,338],"health")];
 s.enemies=[...l.robots.map(([x,y,lo,hi])=>({...box([x,y,16,22]),lo:lo*U,hi:hi*U,dir:1,hp:2,turret:false})),...l.turrets.map(([x,y])=>({...box([x,y,16,22]),hp:3,turret:true}))];
 s.bullets=[];s.incoming=[];s.liftX=l.lift?l.lift[0]*U:null;s.weapon=weapon();
}
function initial(profile,room){
 const s={rules:RULES,profile,tick:0,hp:6,ammo:160,score:0,shots:0,hits:0,jumps:0,lastJumpDelay:-1,coyoteJumps:0,bufferedJumps:0,secrets:0,ended:null};
 if(room)s.room=room;
 load(s,0);
 if(room)s.p.grounded=grounded(s.p,solidBoxes(s),liftBox(s));
 return s;
}
export function create(profile="flow"){
 if(!Object.hasOwn(PROFILES,profile))throw Error("invalid platform profile");
 return initial(profile);
}
export function createRoom(room){
 return initial("foundry",room);
}
// Continuous axis sweep with strict overlap on the other axis. Stops at exact
// contact even if the requested displacement crosses a thin obstacle.
export function sweep(a,delta,axis,solids){
 const other=axis==="x"?"y":"x",size=axis==="x"?"w":"h",os=axis==="x"?"h":"w";
 let d=delta;
 for(const b of solids){
  if(a[other]>=b[other]+b[os]||a[other]+a[os]<=b[other])continue;
  if(d>0&&a[axis]+a[size]<=b[axis])d=Math.min(d,b[axis]-a[axis]-a[size]);
  else if(d<0&&a[axis]>=b[axis]+b[size])d=Math.max(d,b[axis]+b[size]-a[axis]);
 }
 return d;
}
function grounded(p,solids,lift){
 const a=playerBox(p);
 return sweep(a,1,"y",lift?[...solids,lift]:solids)===0;
}
function hurt(s){
 if(s.p.inv)return;
 s.hp--;s.p.inv=90;if(s.hp<=0)s.ended="lost";
}
function inputOK(i){return i&&Number.isInteger(i.x)&&Math.abs(i.x)<=127&&Number.isInteger(i.held)&&i.held>=0&&i.held<=63&&Number.isInteger(i.pressed)&&i.pressed>=0&&i.pressed<=63;}
function projectile(s,b,targets){
 const a={x:b.x,y:b.y,w:3*U,h:2*U};
 const inside=targets.find(t=>overlap(a,t));
 const dx=inside?0:sweep(a,b.dx,"x",targets);b.x+=dx;b.ttl--;
 if(inside||dx!==b.dx){
  const probe={...a,x:b.x+Math.sign(b.dx)};
  const target=inside||targets.find(t=>overlap(probe,t));
  if(target&&target.hp>0){target.hp--;s.hits++;if(!target.hp){s.score+=100;if(s.crates.includes(target))s.pickups.push({...item([0,0],"ammo"),x:target.x,y:target.y});}}
  return false;
 }
 return b.ttl>0&&b.x>=0&&b.x<level(s).width*U;
}
export function step(s,i){
 if(!inputOK(i))throw Error("invalid platform input");
 if(s.ended)return;
 const p=s.p,l=level(s),c=s.room?.motor??PROFILES[s.profile],held=b=>Boolean(i.held&b),edge=b=>Boolean(i.pressed&b);
 s.tick++;s.localTick++;if(p.inv)p.inv--;
 const solids=solidBoxes(s),oldLift=liftBox(s);
 if(oldLift){
  const phase=s.localTick%(l.lift[4]*2*2),offset=phase<=l.lift[4]*2?phase:l.lift[4]*4-phase;
  s.liftX=(l.lift[0]*U)+offset*(U/2);
  if(p.y+H===oldLift.y&&p.x<oldLift.x+oldLift.w&&p.x+W>oldLift.x)p.x+=sweep(playerBox(p),s.liftX-oldLift.x,"x",solids);
 }
 const lift=liftBox(s);
 p.grounded=grounded(p,solids,lift);
 if(p.grounded)p.coyote=c.coyote+1;
 if(edge(B.jump)){p.buffer=c.buffer+1;p.bufferAt=s.tick;}
 const ladder=l.ladders.map(box).find(b=>overlap(playerBox(p),b));
 const jump=p.buffer>0&&(p.grounded||p.coyote>0);
 // An accepted jump owns this tick, including a buffered press from an earlier tick.
 const climb=ladder&&!jump&&!edge(B.jump)&&(held(B.up)||held(B.down));
 if(jump){
  s.jumps++;s.lastJumpDelay=s.tick-p.bufferAt;if(!p.grounded)s.coyoteJumps++;if(s.lastJumpDelay)s.bufferedJumps++;
  p.buffer=0;p.coyote=0;
 }
 // Donor motor is evaluated in unobstructed space: its velocity is reused,
 // while the rectangular world adapter owns contact and Y-down conversion.
 const motor={speed:c.speed,acceleration:c.acceleration,drag:c.drag,jumpSpeed:c.jumpSpeed,gravity:c.gravity,fallSpeed:c.fallSpeed};
 const vy=c.variable&&!held(B.jump)&&!jump&&p.vy< -180?-180:p.vy;
 const body=createBody2D({x:0,y:10000,vx:p.vx,vy:-vy,grounded:jump||p.grounded});
 const next=stepBody2D(body,{x:Math.sign(i.x),jump},{profile:"platform",motor,bounds:{minX:-100000,maxX:100000,minY:-100000,maxY:100000},groundY:-100000});
 if(i.x)p.facing=Math.sign(i.x);
 const dx=sweep(playerBox(p),next.vx,"x",solids);
 const nx=clamp(p.x+dx,0,l.width*U-W);p.vx=nx-p.x===next.vx?next.vx:0;p.x=nx;
 const want=climb?(Number(held(B.down))-Number(held(B.up)))*384:-next.vy;
 // The lift is one-way; ceilings and walls are fully solid.
 const vertical=want>0&&lift?[...solids,lift]:solids;
 const dy=sweep(playerBox(p),want,"y",vertical);
 const ny=Math.max(0,p.y+dy);p.vy=ny-p.y===want?want:0;p.y=ny;
 p.grounded=grounded(p,solids,lift);
 if(p.grounded&&p.vy>0)p.vy=0;
 if(p.coyote)p.coyote--;if(p.buffer)p.buffer--;
 if(climb){p.coyote=0;p.vy=0;}
 if(s.weapon.step(DT,{fire:s.ammo>0&&(held(B.fire)||edge(B.fire))}).some(e=>e.type==="shot")){
  s.ammo--;s.shots++;
  // Spawn inside player so adjacent walls cannot be skipped.
  s.bullets.push({x:p.x+(p.facing>0?W-3*U:0),y:p.y+10*U,dx:p.facing*6*U,ttl:100});
 }
 s.bullets=s.bullets.filter(b=>projectile(s,b,[...solidBoxes(s),...s.enemies.filter(e=>e.hp>0)]));
 for(const e of s.enemies){
  if(e.hp<=0)continue;
  if(!e.turret){e.x+=e.dir*128;if(e.x<=e.lo||e.x>=e.hi){e.x=clamp(e.x,e.lo,e.hi);e.dir*=-1;}}
  else if(s.localTick%105===0&&Math.abs(p.x-e.x)<240*U)s.incoming.push({x:e.x+8*U,y:e.y+10*U,dx:p.x<e.x?-3*U:3*U,ttl:100});
  if(overlap(playerBox(p),e))hurt(s);
 }
 s.incoming=s.incoming.filter(b=>{
  const a={x:b.x,y:b.y,w:3*U,h:2*U},targets=[...solidBoxes(s),playerBox(p)];
  const dx=sweep(a,b.dx,"x",targets);b.x+=dx;b.ttl--;
  if(overlap({...a,x:b.x},playerBox(p))||(dx!==b.dx&&overlap({...a,x:b.x+Math.sign(b.dx)},playerBox(p)))){hurt(s);return false;}
  return dx===b.dx&&b.ttl>0;
 });
 for(const k of s.keys)if(k.active&&overlap(playerBox(p),k)){k.active=false;s.score+=250;}
 for(const k of s.pickups)if(k.active&&overlap(playerBox(p),k)){
  k.active=false;if(k.type==="secret"){s.secrets++;s.score+=500;}else if(k.type==="health")s.hp=Math.min(6,s.hp+2);else s.ammo=Math.min(240,s.ammo+24);
 }
 if(!s.ended&&!s.keys.some(k=>k.active)&&overlap(playerBox(p),box(l.exit))){
  s.score+=1000;if(s.room||s.level===LEVELS.length-1)s.ended="won";else{ s.hp=Math.min(6,s.hp+1);s.ammo=Math.max(120,s.ammo);load(s,s.level+1);}
 }
 if(s.room&&p.y>=l.height*U)s.ended="lost";
 if(!s.ended&&s.tick>=LIMIT)s.ended="limit";
}
export function snapshot(s){const {weapon,...rest}=s;return {...rest,weapon:weapon.snapshot()};}
export function replay(r){
 if(!r||r.schema!==2||r.rules!==RULES||typeof r.profile!=="string"||!Array.isArray(r.inputs)||r.inputs.length>LIMIT)throw Error("invalid platform replay");
 const s=create(r.profile);
 for(const i of r.inputs){if(s.ended)throw Error("input after terminal");step(s,i);}
 return s;
}
export async function digest(s){
 const bytes=new TextEncoder().encode(JSON.stringify(snapshot(s)));
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
}
