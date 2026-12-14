import {direction2D} from "../vendor/vanillajs/motion2d.js";
import {emit} from "../tempest/events.js";
import {U,LEVELS,DIFFICULTIES} from "./levels.js";
import {rect,cx,cy,clamp} from "./flight.js";

export const COST={dart:1,ring:2,fan:2,spiral:2,lane:2,wave:1,beam:2,field:2};
export const LIMITS={hostile:72,friendly:64};
export const threat=s=>s.reservations.reduce((sum,r)=>sum+r.cost,0);
const distance=(x,y,p)=>(cx(p)-x)**2+(cy(p)-y)**2;
const polar=(k,v)=>{
  const [x,y]=direction2D((k+16)%16);
  return [Math.round(x*v/4096),Math.round(y*v/4096)];
};
function pattern(s,a) {
  const n=a.cycle;
  if (a.kind==="core") return LEVELS[s.level].attacks[2*(s.boss.phase-1)+n%2];
  if (a.kind==="wing") return (n+a.slot+s.level)%2?"dart":"wave";
  if (a.kind==="carrier" && n%2) return "field";
  if (a.kind==="guardian" && n%2) return "spiral";
  if (a.kind==="gunship" && n%2) return "lane";
  if (a.kind==="interceptor" && n%2) return "dart";
  return a.pattern;
}

// Telegraph geometry and orientation are latched. A moving owner does not
// chase the pilot with its aim during a warning.
export function reserve(s,a,kind=pattern(s,a)) {
  const cfg=DIFFICULTIES[s.difficulty], cost=COST[kind];
  const x=cx(a),y=cy(a),tx=cx(s.p),ty=cy(s.p);
  if (!a.hp || !cost || a.guard || a.rest || x>452*U || x<50*U ||
      distance(x,y,s.p)<(72*U)**2 || s.reservations.some(r=>r.owner===a.id&&r.left)) {
    a.reason="outside firing window";
    return false;
  }
  if (threat(s)+cost>s.budget) {
    a.reason="pressure limit"; s.stats.refused++;
    return false;
  }
  const v=cfg.speed, vectors=[],areas=[];
  const dx=tx-x,dy=ty-y, norm=Math.sqrt(dx*dx+dy*dy);
  const direct=(k=0)=>vectors.push([Math.round((dx-k*dy)*v/norm),Math.round((dy+k*dx)*v/norm)]);
  if (kind==="beam") {
    const q=rect("sweep","beam",0,0,480,7);
    q.y=ty-q.h/2;
    q.vy=ty<135*U?U:-U;
    areas.push(q);
  } else if (kind==="field") {
    const q=rect("column","field",0,16,38,238);
    q.x=clamp(tx-q.w/2,0,480*U-q.w);
    areas.push(q);
  } else if (kind==="ring" || kind==="spiral") {
    for (let k=0;k<16;k+=2) vectors.push(polar(k+(kind==="spiral"?a.cycle%16:0),v));
  } else if (kind==="lane") {
    // Even and odd volleys cover interleaved slopes to the left.
    const shift=(a.lanes??0)%2?1:-1;
    for (let k=-2;k<=2;k++) vectors.push([-v,Math.round((4*k+shift)*v/12)]);
  } else {
    direct();
    if (kind==="fan") { direct(.27); direct(-.27); }
  }
  const left=cfg.warning+(areas.length?22:0);
  s.reservations.push({id:"attack"+(++s.serial),kind,owner:a.id,cost,x,y,tx,ty,areas,
    vectors,left,born:s.tick});
  a.state="telegraph"; a.reason="locked "+kind;
  s.stats.peakThreat=Math.max(s.stats.peakThreat,threat(s));
  return true;
}

export function projectile(s,owner,attack,kind,hostile,x,y,w,h,vx,vy,power,life) {
  const b=rect("bolt"+(++s.serial),kind,0,0,w,h);
  Object.assign(b,{owner,attack,hostile,x:x-b.w/2,y:y-b.h/2,vx,vy,power,life,
    age:0,next:{},retired:false});
  s.bolts.push(b);
  s.stats.created++;
  return b;
}
function discharge(s,r,a) {
  const cfg=DIFFICULTIES[s.difficulty], n=r.vectors.length+r.areas.length;
  if (s.bolts.filter(b=>b.hostile).length+n>LIMITS.hostile ||
      (!r.areas.length && distance(r.x,r.y,s.p)<(56*U)**2)) {
    s.stats.cancelled++;
    a.reason="launch refused"; a.rest=cfg.recovery;
    return false;
  }
  for (const [vx,vy] of r.vectors)
    projectile(s,a.id,r.id,r.kind,true,r.x,r.y,6,6,vx,vy,1,184);
  for (const z of r.areas)
    projectile(s,a.id,r.id,r.kind,true,cx(z),cy(z),z.w/U,z.h/U,0,z.vy,1,24);
  emit(s,"enemy",a,{source:r.id,kind:r.kind});
  s.stats.fired++; s.stats.minWarning=Math.min(s.stats.minWarning||Infinity,s.tick-r.born);
  a.rest=cfg.recovery+(a.boss?0:15);
  if (r.kind==="lane") a.lanes=(a.lanes??0)+1;
  a.cycle++; a.state="attack"; a.reason="release "+r.kind;
  return true;
}

// Each warning owns cost until cancelled or its last released hazard retires.
// Released shots survive ordinary owner destruction. A stage clear purges all.
export function reconcile(s) {
  s.reservations=s.reservations.filter(r=>{
    if (!r.left) return s.bolts.some(b=>b.attack===r.id);
    if (s.enemies.some(a=>a.id===r.owner && a.hp && !a.guard)) return true;
    s.stats.cancelled++;
    return false;
  });
}
export function schedule(s) {
  reconcile(s);
  const pending=new Set();
  s.reservations=s.reservations.filter(r=>{
    if (!r.left) return true;
    const a=s.enemies.find(a=>a.id===r.owner);
    pending.add(a.id);
    a.state="telegraph"; a.reason="locked "+r.kind;
    return --r.left>0 || discharge(s,r,a);
  });
  // Rotate the first bidder. This affects admission order, never damage.
  const n=s.enemies.length;
  for (let k=0;k<n;k++) {
    const a=s.enemies[(k+s.tick)%n];
    if (pending.has(a.id)) continue;
    if (a.rest) { a.rest--; a.state="recovery"; a.reason="recharge"; continue; }
    if (a.guard) { a.state="protected"; a.reason="shield cycle"; continue; }
    if (a.kind==="ambush" && a.age<100) { a.reason="observe"; continue; }
    if (a.kind==="swarm" && a.slot%2) { a.reason="close flank"; continue; }
    if (a.kind==="drone" && a.age<96) continue;
    reserve(s,a);
  }
}
