import {stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {overlap,sweep} from "../platform/sim.js";
import {B,U} from "./levels.js";

export const bodies = s => [...s.crates,s.p];
export const obstacles = s => [...s.solids.filter(a=>!a.broken), ...s.machines.filter(m=>
  m.range || (!m.on && (m.kind==="door" || m.kind==="gate")))];
const across = (a,b) => a.x < b.x+b.w && b.x < a.x+a.w;
const beside = (a,b) => a.y < b.y+b.h && b.y < a.y+a.h;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const bounded = v => clamp(v,-512,512);
const solid = a => !a.oneWay;
export const surface = (a,m) => a.y+a.h===m.y+m.h && across(a,m);

// Isolate the collision substep. External drives, clamps and the following
// drag step are explicitly outside this observation.
export function impact(m1,v1,m2,v2) {
  if (![m1,m2].every(m=>Number.isInteger(m)&&m>=1&&m<=16) ||
      ![v1,v2].every(v=>Number.isInteger(v)&&Math.abs(v)<=512)) throw RangeError("impact domain");
  const before=m1*v1+m2*v2;
  const velocity=Math.trunc(before/(m1+m2)) || 0, after=(m1+m2)*velocity;
  return {velocity,before,after,residual:after-before};
}

// Contacts are observations. Retain a still valid support across seams, then
// prefer the smallest id in code-unit order. One-way surfaces have no sides.
export function contacts(s) {
  const world=[...obstacles(s),...bodies(s)];
  for (const a of bodies(s)) {
    const feet=[], hits=[];
    for (const b of world) if (a!==b) {
      if (across(a,b) && a.y+a.h===b.y) { if (a.vy>=0) feet.push(b.id); hits.push(b.id); }
      else if (!b.oneWay && ((beside(a,b) && (a.x+a.w===b.x || b.x+b.w===a.x)) ||
        (across(a,b) && b.y+b.h===a.y))) hits.push(b.id);
    }
    if (!feet.includes(a.support)) a.support=feet.sort()[0] ?? null;
    a.grounded=a.support!==null;
    a.contacts=hits.sort();
  }
}

// Valid spawns and ordinary sweeps need no correction. Admit a small initial
// overlap only when a face translation clears every blocker in one operation.
export function repair(s) {
  for (const a of bodies(s)) {
    const walls=[...obstacles(s).filter(solid),...bodies(s).filter(b=>b!==a)];
    const offsets=[];
    for (const b of walls) if (overlap(a,b)) offsets.push(
      [0,b.y-a.y-a.h],[0,b.y+b.h-a.y],[b.x-a.x-a.w,0],[b.x+b.w-a.x,0]);
    if (!offsets.length) continue;
    const norm=([x,y])=>Math.abs(x)+Math.abs(y);
    const fix=offsets.sort((u,v)=>norm(u)-norm(v)||u[1]-v[1]||u[0]-v[0]).find(([dx,dy])=>{
      const c={...a,x:a.x+dx,y:a.y+dy};
      return norm([dx,dy])<=4*U && c.x>=0 && c.x+c.w<=s.width && c.y>=0 && !walls.some(b=>overlap(c,b));
    });
    if (!fix) return false;
    a.x+=fix[0]; a.y+=fix[1]; s.corrections++;
  }
  return true;
}

function clip(s,a,d,axis,walls) {
  const limit=axis==="x"?clamp(d,-a.x,s.width-a.w-a.x):Math.max(-a.y,d);
  return sweep(a,limit,axis,axis==="y" && d>0?walls:walls.filter(solid));
}

// A drive reserves a whole displacement before committing. Upward strokes
// sweep the leading face, so a falling rider need not already be supported.
// Propagate required travel through stacks. A ceiling vetoes the entire stroke.
export function drive(s,m) {
  m.dx=m.dy=0; m.blocked=false;
  const horizontal=m.kind==="bridge", scale=m.kind==="scale";
  if (!m.on && !scale) return;
  const offset=horizontal?m.x-m.x0:m.y0-m.y;
  const all=bodies(s);
  if (scale) m.dir=m.on && all.some(a=>a.support===m.id)?1:-1;
  const d=clamp(m.dir*m.speed,-offset,m.range-offset);
  const dx=horizontal?d:0, dy=horizontal?0:-d;
  const moving=new Map([[m,dy]]);
  for (const a of all) if (a.support===m.id) moving.set(a,dy);
  for (let n=0;n<all.length;n++) {
    for (const [base,travel] of moving) for (const a of all) {
      if (a===base || !across(a,base)) continue;
      const gap=base.y-a.y-a.h;
      if (gap<0) continue;
      if (travel<0 && gap < -travel) moving.set(a,Math.min(moving.get(a)??0,travel+gap));
      if (gap===0 && a.support===base.id && !moving.has(a)) moving.set(a,travel);
    }
  }
  const walls=[...obstacles(s),...all].filter(b=>!moving.has(b));
  for (const [a,travel] of moving) {
    if (a===m && a.oneWay) continue; // rails may recess into the floor
    if (clip(s,a,dx,"x",walls)!==dx || clip(s,a,travel,"y",walls)!==travel) {
      m.blocked=true; m.dir=-m.dir; return;
    }
  }
  for (const [a,travel] of moving) { a.x+=dx; a.y+=travel; }
  m.dx=dx; m.dy=dy;
  if (offset+d===m.range || offset+d===0) m.dir=-m.dir;
}

function prepare(s,a) {
  a.impulseX=a.impulseY=a.forceX=a.forceY=0;
  const ice=s.solids.some(b=>b.id===a.support && b.kind==="ice");
  a.friction=!a.grounded?2:ice?1:a===s.p?24:9;
  let belt=0, water=false;
  for (const m of s.machines) if (m.on) {
    if (m.kind==="belt" && a.grounded && surface(a,m)) belt=m.speed;
    if (!overlap(a,m)) continue;
    if (m.kind==="fan") a.forceY-=24;
    if (m.kind==="magnet" && a.metal) a.forceX+=22;
    if (m.kind==="water") {
      water=true;
      if (a.y+a.h/2>m.y) a.forceY-=22;
    }
  }
  return {belt,water};
}

function motor(p,i,press,water) {
  if (p.grounded || water) p.coyote=7;
  if (press & B.jump) p.buffer=7;
  const jump=!!(p.buffer && p.coyote);
  if (i.x) p.facing=i.x;
  if (jump) { p.coyote=p.buffer=0; p.cut=true; }
  if (p.coyote) p.coyote--;
  if (p.buffer) p.buffer--;
  if (!jump && !(i.held&B.jump) && p.cut) {
    p.cut=false;
    p.vy=Math.max(p.vy,-94);
  }
  const motor={speed:i.held&B.run?128:80,acceleration:p.grounded?(p.friction===1?5:22):11,
    drag:p.friction,jumpSpeed:224,gravity:11,fallSpeed:512};
  const v=stepBody2D({vx:p.vx,vy:-p.vy,grounded:jump},{x:i.x,jump},
    {profile:"platform",groundY:-10000,motor});
  p.ax=v.vx-p.vx;
  p.ay=motor.gravity;
  if (jump) p.impulseY=-motor.jumpSpeed-p.vy;
  p.vx=v.vx; p.vy=-v.vy;
  return jump;
}

function move(s,a,i,press) {
  const player=a===s.p, {belt,water}=prepare(s,a);
  if (player) {
    if (motor(a,i,press,water)) s.events.push("jump");
  } else {
    a.ax=-Math.sign(a.vx)*Math.min(Math.abs(a.vx),a.friction);
    a.ay=11;
    a.vx+=a.ax; a.vy+=a.ay;
  }
  a.vx=bounded(a.vx+a.forceX);
  a.vy=bounded(a.vy+a.forceY);
  if (a.forceX) a.vx=Math.min(a.vx,96);
  if (a.forceY && !a.cut) a.vy=Math.max(a.vy,-144);
  if (water && !a.cut) a.vy=clamp(a.vy,-68,80);
  let walls=[...obstacles(s),...bodies(s).filter(b=>b!==a)];
  const dx=bounded(a.vx+belt);
  const travel=clip(s,a,dx,"x",walls);
  a.x+=travel;
  if (dx!==travel) {
    const face=b=>beside(a,b) && (dx>0?a.x+a.w===b.x:a.x===b.x+b.w);
    const barrier=walls.find(b=>b.kind==="barrier" && face(b));
    const cargo=player && s.crates.find(face);
    if (barrier && Math.abs(a.vx)>=108) {
      barrier.broken=true;
      walls=walls.filter(b=>b!==barrier);
      s.events.push("break");
    } else if (cargo && i.x===Math.sign(dx) && a.grounded) {
      // The initial impact and the motor doing work against the box are
      // separate. A sustained push cannot accumulate unbounded velocity.
      const first=s.pushing!==cargo.id;
      s.pushing=cargo.id;
      if (first) {
        const hit=impact(a.mass,a.vx,cargo.mass,cargo.vx);
        s.momentum=hit;
        a.impulseX=hit.velocity-a.vx;
        cargo.impulseX=hit.velocity-cargo.vx;
        a.vx=cargo.vx=hit.velocity;
        s.events.push("push");
      }
      const push=i.x*Math.min(48,Math.abs(dx-travel));
      const room=clip(s,cargo,push,"x",walls.filter(b=>b!==cargo));
      cargo.x+=room;
      a.x+=clip(s,a,room,"x",walls);
      if (!room) a.vx=cargo.vx=0;
      else a.vx=room;
    } else a.vx=0;
  }
  const dy=clip(s,a,a.vy,"y",walls);
  a.y+=dy;
  if (dy!==a.vy) a.vy=-Math.trunc(a.vy*a.restitution/256) || 0;
  const coil=s.machines.find(m=>m.kind==="spring" && m.on && surface(a,m) && a.vy>=0);
  if (coil && a.spring!==coil.id) {
    a.impulseY=-352-a.vy; a.vy=-352; a.cut=false; a.coyote=a.buffer=0;
    s.events.push("launch");
  }
  if (coil) a.spring=coil.id;
  else if (!s.machines.some(m=>m.id===a.spring && surface(a,m))) a.spring=null;
}

export function advanceBodies(s,i,press) {
  // Lower cargo first, deterministic authored id order on ties.
  const crates=[...s.crates].sort((a,b)=>b.y-a.y || (a.id<b.id?-1:1));
  for (const c of crates) move(s,c,i,press);
  contacts(s);
  move(s,s.p,i,press);
  contacts(s);
  if (!s.p.contacts.includes(s.pushing)) s.pushing=null;
  for (const a of bodies(s)) {
    if (a.grounded && a.vy>=0) a.vy=0;
    if (![a.vx,a.vy,a.x,a.y].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=1_000_000))
      throw RangeError("motion outside world domain");
  }
}
