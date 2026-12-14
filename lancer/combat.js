import {direction2D} from "../vendor/vanillajs/motion2d.js";
import {emit} from "../tempest/events.js";
import {U,B,SHIPS} from "./levels.js";
import {rect,cx,cy,contact,clamp,hurt} from "./flight.js";
import {regroup} from "./formation.js";
import {projectile,LIMITS} from "./patterns.js";

export const ARMS={
  pulse:{gap:6,speed:146,life:58,spread:[0],size:[9,4]},
  fan:{gap:11,speed:108,life:72,spread:[0,1,15],size:[6,4]},
  rail:{gap:21,speed:102,life:80,spread:[0],size:[46,4]},
  seeker:{gap:13,speed:86,life:95,spread:[0],size:[7,6]},
  prism:{gap:16,speed:119,life:74,spread:[14,2],size:[8,6]},
  lance:{gap:0,speed:162,life:53,spread:[0],size:[32,14]},
  missile:{gap:23,speed:89,life:92,spread:[0],size:[11,6]}
};
const primary=["pulse","fan","rail","seeker","prism"];
export const CADENCE=6;
function fire(s,kind,power) {
  const p=s.p,w=ARMS[kind];
  if (s.bolts.filter(b=>!b.hostile).length+w.spread.length>LIMITS.friendly) return false;
  const id="activation"+(++s.serial);
  s.shots++;
  emit(s,"fire",p,{source:id,kind,dx:1});
  for (const k of w.spread) {
    const [vx,vy]=direction2D(k);
    projectile(s,p.id,id,kind,false,cx(p)+8*U,cy(p),...w.size,
      Math.round(vx*w.speed/4096),Math.round(vy*w.speed/4096),power,w.life);
  }
  return true;
}

export function control(s,i,press) {
  const p=s.p,actions=i.held|press;
  if (press&B.swap) {
    p.weapon=primary[(primary.indexOf(p.weapon)+1)%primary.length];
    emit(s,"swap",p,{kind:p.weapon});
  }
  if (actions&B.charge) p.charge=Math.min(60,p.charge+1);
  if (!(i.held&B.charge) && p.charge) {
    if ((press&B.release) && p.charge>=18) fire(s,"lance",Math.floor(p.charge*(s.ship==="lancer"?1.2:1)));
    p.charge=0;
  }
  if (actions&B.fire && !p.cooldown) {
    const base=SHIPS[s.ship].power+p.power;
    const factor={pulse:1,fan:.8,rail:1.6,seeker:s.ship==="wraith"?2.4:1.7,prism:1.45};
    if (fire(s,p.weapon,Math.round(base*factor[p.weapon]))) p.cooldown=ARMS[p.weapon].gap;
  }
  if (actions&B.missile && !p.secondary && p.ammo && fire(s,"missile",28)) {
    p.secondary=ARMS.missile.gap; p.ammo--; s.stats.missiles++;
  }
}

export function purge(s) {
  for (const b of s.bolts) b.retired=true;
  s.stats.retired+=s.bolts.length;
  s.stats.cancelled+=s.reservations.filter(r=>r.left).length;
  s.bolts=[]; s.reservations=[];
}

// Only an eligible positive-health crossing can trigger the next phase.
// Thresholds stop overkill, so even two lances in one tick cannot skip a phase.
function switchPhase(s,a) {
  const b=s.boss;
  b.phase++; b.rest=38; b.guard=a.guard=true;
  a.cycle=0; a.rest=Math.max(12,a.rest);
  s.stats.phases++;
  emit(s,"phase",b,{amount:b.phase});
  // The broken shell becomes solid drifting cover in a different lane.
  const y=b.phase===2?44:175;
  const panel=rect(b.id+"-plate"+b.phase,"gate",481,y,28,56);
  Object.assign(panel,{terrain:true,hp:24,maxHp:24,flash:0,home:panel.y,age:0});
  s.terrain.push(panel);
}

function destroyed(s,t,b) {
  const prop=t.terrain;
  if (prop) s.destroyed++;
  else s.kills++;
  s.score+=t.kind==="core"?3000:t.boss?550:prop?40:100;
  emit(s,"destroy",t,{source:b.id,target:t.id});
  emit(s,"explosion",t,{amount:t.boss?80:24});
  if (t.kind==="relay") {
    const core=s.enemies.find(a=>a.kind==="core");
    s.boss.guard=core.guard=false;
    s.message="Relay down · strike the exposed eye"; s.notice=104;
    emit(s,"activate",core);
  } else if (t.kind==="core") {
    s.clear=75; s.stats.clears++;
    emit(s,"clear",s.boss);
  } else if (["carrier","guardian","gunship","wing"].includes(t.kind)) {
    const d=rect("drop-"+t.id,t.kind==="wing"?"repair":"power",0,0,14,14);
    d.x=cx(t)-7*U; d.y=cy(t)-7*U;
    s.items.push(d);
  }
}

export function hit(s,b,t) {
  if (b.retired || !b.life || !t.hp || s.clear || s.tick<(b.next[t.id]??0)) {
    s.refused++;
    return false;
  }
  b.next[t.id]=b.kind==="rail"?s.tick+CADENCE:Number.MAX_SAFE_INTEGER;
  const data={source:b.id,target:t.id};
  if (t.guard) {
    s.refused++; emit(s,"blocked",t,data);
    return true;
  }
  const floor=t.kind==="core"?(3-s.boss.phase)*t.maxHp/3:0;
  const amount=Math.min(t.hp-floor,b.power);
  t.hp-=amount; t.flash=4; s.hits++;
  emit(s,t.terrain?"fracture":"hit",t,{...data,amount});
  if (!t.hp) destroyed(s,t,b);
  else if (t.hp===floor) switchPhase(s,t);
  return true;
}

function home(s,b) {
  let target=null, best=Infinity;
  for (const a of s.enemies) {
    if (!a.hp || a.guard || cx(a)<cx(b) || a.x>480*U) continue;
    const d=(cx(a)-cx(b))**2+2*(cy(a)-cy(b))**2;
    if (d<best) { best=d; target=a; }
  }
  if (target) {
    const turn=b.kind==="missile"?24:13;
    const desired=clamp(cy(target)-cy(b),-80,80);
    b.vy+=clamp(desired-b.vy,-turn,turn);
  }
}
// Piecewise linear paths. The velocity on each tick is the full segment.
// A prism reflects at the next tick boundary, never by jumping between points.
function travel(s,b) {
  if (b.kind==="seeker" || b.kind==="missile") home(s,b);
  // Four Q12 turns make an expanding pinwheel. Rotate only on tick
  // boundaries. Warning dots show the initial tangent, as for waves.
  if (b.kind==="spiral" && b.age>0 && b.age<=64 && b.age%16===0) {
    const [c,d]=direction2D(1);
    [b.vx,b.vy]=[Math.round((c*b.vx-d*b.vy)/4096),Math.round((d*b.vx+c*b.vy)/4096)];
  }
  if (b.kind==="wave") {
    b.baseVy??=b.vy;
    b.vy=b.baseVy+(b.age%36<18?14:-14);
  }
  if (b.kind==="prism" && ((b.y<=18*U && b.vy<0) || (b.y+b.h>=252*U && b.vy>0))) b.vy=-b.vy;
  b.x+=b.vx; b.y+=b.vy;
  b.age++;
}

function friendly(s,b,targets) {
  const contacts=[];
  for (const t of targets) if (t.hp && t.x<480*U && t.x+t.w>0) {
    const at=contact(b,t);
    if (at!==Infinity) contacts.push({at,t});
  }
  // Stable ties follow terrain then encounter and member order.
  contacts.sort((a,c)=>a.at-c.at);
  for (const {t} of contacts) {
    if (!hit(s,b,t)) continue;
    if (!["rail","lance"].includes(b.kind)) return false;
  }
  return true;
}
function hostile(s,b) {
  const p=s.p,m=p.module, area=b.kind==="beam" || b.kind==="field";
  const pilot=contact(b,p), shield=area||m.cd?Infinity:contact(b,m);
  if (!area && s.terrain.some(t=>{
    const at=contact(b,t);
    return t.hp && at!==Infinity && at<=Math.min(pilot,shield);
  })) {
    emit(s,"impact",b);
    return false;
  }
  if (shield!==Infinity && shield<=pilot) {
    m.state="broken"; m.cd=105; s.stats.blocks++;
    emit(s,"blocked",m,{source:b.id,target:m.id});
    return false;
  }
  if (pilot!==Infinity && !b.next[p.id]) {
    b.next[p.id]=Number.MAX_SAFE_INTEGER;
    hurt(s,b);
    return area;
  }
  return true;
}

export function settle(s) {
  const targets=s.terrain.concat(s.enemies),live=[];
  for (const b of s.bolts) {
    travel(s,b);
    const keep=b.hostile?hostile(s,b):friendly(s,b,targets);
    b.life--;
    if (keep && b.life>0 && b.x+b.w>=0 && b.x<480*U && b.y+b.h>=0 && b.y<270*U)
      live.push(b);
    else { b.retired=true; s.stats.retired++; }
    if (s.clear) break;
  }
  if (s.clear) {
    // Count only the projectiles still owned by this world.
    s.bolts=s.bolts.filter(b=>!b.retired);
    purge(s);
    s.enemies=[]; s.terrain=[]; s.boss=null;
  } else {
    s.bolts=live;
    for (const a of targets) if (a.hp && contact(s.p,a)!==Infinity) hurt(s,a);
    s.enemies=s.enemies.filter(a=>a.hp);
    s.terrain=s.terrain.filter(a=>a.hp && a.x+a.w>=0);
  }
  regroup(s);
}
