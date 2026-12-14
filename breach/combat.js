import {aim} from "../iron/input.js";
import {overlap} from "../platform/sim.js";
import {B,U,center} from "./levels.js";
import {blockers,distance,move} from "./world.js";
import {killed} from "./director.js";

const directions=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
function delta(a,b) {
  const [x,y]=center(a), [u,v]=center(b);
  return [u-x,v-y];
}
function vector(x,y,speed) {
  const k=speed/(Math.sqrt(x*x+y*y)||1);
  return [Math.round(x*k),Math.round(y*k)];
}

// Parametric segment clipped against closed rects. A grazing ray counts as
// occluded. A bolt still tests its own extent against cover during travel.
function sight(a,b,walls) {
  const [x,y]=center(a), [dx,dy]=delta(a,b);
  return !walls.some(w=>{
    let lo=0,hi=1;
    for (const [p,d,l,r] of [[x,dx,w.x-3*U,w.x+w.w+3*U],[y,dy,w.y-3*U,w.y+w.h+3*U]]) {
      if (!d) {
        if (p<l || p>r) return false;
      } else {
        const near=(l-p)/d, far=(r-p)/d;
        lo=Math.max(lo,Math.min(near,far));
        hi=Math.min(hi,Math.max(near,far));
        if (lo>hi) return false;
      }
    }
    return true;
  });
}

function cast(s,a,kind,dx,dy,power) {
  const hostile=a!==s.p, size=(hostile?6:4)*U;
  const [x,y]=center(a);
  const [vx,vy]=vector(dx,dy,hostile?37+4*a.phase:110);
  s.bolts.push({id:"pulse"+(++s.serial),x:x-size/2,y:y-size/2,w:size,h:size,
    vx,vy,kind,hostile,power,life:130});
}

const nest=a=>a.label==="NEST" && !a.taken;
function operator(s,i,press,walls,dt) {
  const p=s.p;
  if (press&B.swap && p.ammo) {
    p.weapon=p.weapon==="spark"?"prism":"spark";
    s.events.push("swap");
  }
  const fire=!!((i.held|press)&B.fire);
  const ready=s.timer.step(dt,{fire}).length;
  p.cooldown=Math.round(s.timer.snapshot().cooldown/dt);
  if (i.ax||i.ay) { p.ax=i.ax; p.ay=i.ay; }
  else if (!fire && (i.x||i.y)) { p.ax=i.x; p.ay=i.y; }
  if (!ready) return;
  let dx=p.ax,dy=p.ay;
  if (!i.ax && !i.ay) {
    const candidates=s.enemies.filter(a=>!a.protected).concat(s.items.filter(a=>nest(a)&&a.room===s.room))
      .sort((a,b)=>distance(p,a)-distance(p,b));
    const target=candidates.find(a=>sight(p,a,walls)) || candidates[0];
    if (target && distance(p,target)) {
      [dx,dy]=delta(p,target);
      [p.ax,p.ay]=aim(dx,dy);
    } else if (i.x||i.y) { dx=p.ax=i.x; dy=p.ay=i.y; }
  }
  const prism=p.weapon==="prism";
  cast(s,p,p.weapon,dx,dy,prism?11:p.upgrade?7:4);
  if (prism) {
    for (const k of [-1,1]) cast(s,p,"prism",5*dx-k*dy,5*dy+k*dx,9);
    s.ledger.ammo.spent++;
    if (!--p.ammo) p.weapon="spark";
  }
  s.events.push(prism?"prism":"fire");
  s.shots++;
}

function hurt(s,amount) {
  const p=s.p;
  if (p.inv) return;
  const absorbed=Math.min(amount,p.shield);
  p.shield-=absorbed;
  const loss=Math.min(p.hp,amount-absorbed);
  p.hp-=loss;
  p.inv=50;
  if (loss) s.director.damage.push({tick:s.localTick,amount:loss});
  s.events.push("hurt");
}

const speed={mite:31,stalker:23,sentry:16,spitter:15,guard:14,warden:13};
function hostile(s,a,walls) {
  if (a.born===s.localTick) return;
  if (a.flash) a.flash--;
  if (a.cooldown) a.cooldown--;
  const p=s.p, boss=a.kind==="warden", patrol=a.kind==="sentry";
  const ranged=boss || patrol || a.kind==="spitter";
  const melee=a.kind==="guard"?44:32;
  const d=distance(a,p);
  if (a.windup) {
    if (--a.windup) return;
    if (ranged) {
      cast(s,a,"acid",a.tx,a.ty,boss?12:8);
      if (boss && a.phase>=2) {
        for (const [x,y] of directions) if (a.phase===3 || !x || !y) cast(s,a,"acid",x,y,8);
      }
    } else if (d<=(melee*U)**2 && sight(a,p,walls)) hurt(s,a.kind==="guard"?14:a.kind==="mite"?6:9);
    a.cooldown=boss?50-8*a.phase:45;
    s.events.push("enemy");
    return;
  }
  if (boss) a.phase=a.hp<=70?3:a.hp<=145?2:1;
  const [dx,dy]=delta(a,p);
  const clear=sight(a,p,walls);
  if (!a.cooldown && clear && (ranged || d<=((melee-7)*U)**2)) {
    [a.ax,a.ay]=aim(dx,dy);
    if (!a.ax && !a.ay) a.ay=1;
    a.tx=dx; a.ty=dy||(!dx?1:0);
    a.windup=ranged?28:18;
    a.vx=a.vy=0;
    return;
  }
  // Each chamber has an unobstructed cross. Fallen behind cover, a unit
  // heads for that cross until it has line of sight again.
  let x=dx,y=dy;
  if (!clear) {
    [x,y]=delta(a,s.rooms.find(r=>r.id===s.room));
    if (Math.abs(y)<18*U) y=0;
    else x=0;
  } else if (patrol) {
    if (Math.abs(dx)>170*U) a.patrol=Math.sign(dx);
    x=a.patrol; y=0;
  } else if (ranged && d<(100*U)**2 || !ranged && d<(13*U)**2) {
    x=y=0;
  }
  const [vx,vy]=vector(x,y,speed[a.kind]);
  move(a,vx,vy,walls);
  if (patrol && vx!==a.vx) a.patrol*=-1;
}

function shield(s,a) {
  if (a.kind!=="warden" || s.category==="survival") return;
  for (const [limit,label] of [[145,"DAWN"],[70,"DUSK"]]) {
    if (a.hp>limit) continue;
    const coil=s.items.find(i=>i.label===label);
    if (coil.taken) continue;
    a.hp=limit;
    a.protected=coil.enabled=true;
    a.phase=limit===145?2:3;
    s.events.push("warning");
    return;
  }
}

function travel(s,b,walls) {
  // Four substeps, at most 28 subunits per axis. Endpoints always sum
  // to the original displacement, including negative velocities.
  const x=b.x,y=b.y;
  for (let t=1;t<=4;t++) {
    b.x=x+Math.trunc(t*b.vx/4);
    b.y=y+Math.trunc(t*b.vy/4);
    const solid=walls.find(a=>overlap(b,a) && (a.kind!=="cargo" || a.hp>0));
    if (solid) {
      if (solid.kind==="cargo" && (solid.hp-=b.power)<=0) s.events.push("break");
      return false;
    }
    if (b.hostile) {
      if (overlap(b,s.p)) { hurt(s,b.power); return false; }
    } else {
      const pod=s.level===3 && s.items.find(i=>nest(i) && overlap(b,i));
      if (pod) {
        pod.hp=Math.max(0,pod.hp-b.power);
        if (!pod.hp) {
          pod.taken=true; s.score+=150;
          s.events.push("break");
        }
        return false;
      }
      const a=s.enemies.find(a=>a.hp>0 && overlap(a,b));
      if (a) {
        if (a.protected) return false;
        a.hp-=b.power; a.flash=4; s.hits++;
        shield(s,a);
        s.events.push("hit");
        if (a.hp<=0) {
          killed(s,a);
          s.kills++; s.score+=a.cost*100;
          s.events.push("kill");
        }
        return false;
      }
    }
  }
  return --b.life>0;
}

export function combat(s,i,press,dt) {
  const walls=blockers(s);
  operator(s,i,press,walls,dt);
  for (const a of s.enemies) hostile(s,a,walls);
  s.bolts=s.bolts.filter(b=>travel(s,b,walls));
  s.enemies=s.enemies.filter(a=>a.hp>0);
  s.props=s.props.filter(a=>a.kind!=="cargo" || a.hp>0);
  for (const h of s.hazards) {
    const t=(s.localTick+h.phase)%180;
    h.active=t<58; h.warning=t>=144;
    if (h.active && overlap(h,s.p)) hurt(s,9);
  }
}
