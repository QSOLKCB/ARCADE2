import {overlap,sweep} from "../platform/sim.js";
import {triangle} from "../resistance/world.js";
import {aim} from "../iron/input.js";
import {U,B,centre,box,enemy,LEVELS} from "./levels.js";
import {cover,motors} from "./world.js";
import {emit} from "./events.js";

// Independent fictional pulse behaviours. Recovery is shared on swap.
// Halo can intersect for several ticks. Its cadence is per (orb, target).
export const CADENCE=8;
export const CLASSES={
  pulse:{interval:6,power:6,speed:138,size:5,life:53},
  comet:{interval:25,power:33,speed:92,size:10,life:67},
  halo:{interval:31,power:10,speed:36,size:30,life:119}
};
const weapons=Object.keys(CLASSES);
const direction=(x,y,k)=>{
  const n=k/(Math.sqrt(x*x+y*y)||1);
  return [Math.round(n*x),Math.round(n*y)];
};

function cast(s,actor,kind,dx,dy,size,speed,power,life) {
  const [x,y]=centre(actor), hostile=actor!==s.p;
  const [vx,vy]=direction(dx,dy,speed);
  const b={...box("pulse"+(++s.serial),kind,0,0,size,size),hostile,owner:actor.id,vx,vy,
    power,life,next:{},detonated:false};
  b.x=x-b.w/2; b.y=y-b.h/2;
  s.bolts.push(b);
  return b;
}

function operator(s,i,press) {
  const p=s.p;
  if (p.cooldown) p.cooldown--;
  if (press&B.swap) {
    p.weapon=weapons[(weapons.indexOf(p.weapon)+1)%weapons.length];
    emit(s,"swap",p,{kind:p.weapon});
  }
  if (p.cooldown || p.stun || !((i.held|press)&B.fire)) return;
  const w=CLASSES[p.weapon];
  const b=cast(s,p,p.weapon,p.ax,p.ay,w.size,w.speed,w.power+(p.boost?4:0),w.life);
  p.cooldown=w.interval;
  s.shots++;
  emit(s,"fire",p,{source:b.id,kind:p.weapon,dx:p.ax,dy:p.ay});
}

function hurt(s,source,power,dir) {
  const p=s.p;
  if (p.inv || !p.hp) return;
  const amount=Math.min(p.hp,p.boost?Math.ceil(power/2):power);
  p.hp-=amount;
  p.inv=68; p.stun=7; p.dash=0;
  p.vx=dir*30;
  emit(s,"hurt",p,{source:source.id,target:p.id,amount,dx:dir});
}

// One admission ledger travels with each attack. Once spent, the attack
// cannot re-enter the target until its declared cadence, even on a block.
function damage(s,b,t,queue) {
  if (!t.hp || t.broken || t.active===false || s.tick<(b.next[t.id]??0)) return;
  b.next[t.id]=b.kind==="halo"?s.tick+CADENCE:Number.MAX_SAFE_INTEGER;
  const data={source:b.id,target:t.id,dx:Math.sign(b.vx||0),dy:Math.sign(b.vy||0)};
  if (t.guard) { emit(s,"blocked",t,data); return; }
  const object=t.broken!==undefined;
  data.amount=Math.min(t.hp,b.power);
  t.hp-=data.amount; t.flash=4;
  emit(s,object?"fracture":"hit",t,data);
  if (!object) s.hits++;
  if (t.hp) {
    if (t.boss) {
      const phase=t.hp*3<=t.maxHp?3:t.hp*3<=2*t.maxHp?2:1;
      if (phase!==t.phase) {
        t.phase=phase; t.shield=30; t.guard=true; t.windup=0; t.rest=18;
        emit(s,"phase",t,{amount:phase});
      }
    }
    return;
  }
  if (object) {
    t.broken=true;
    s.destroyed++; s.score+=50;
    if (t.kind==="crate") {
      const drop=box("drop-"+t.id,s.destroyed%2?"fuel":"med",0,0,16,16);
      drop.x=t.x+(t.w-drop.w)/2; drop.y=t.y+t.h-drop.h;
      s.items.push({...drop,taken:false});
    }
    if (t.kind==="motor") {
      for (const h of s.hazards) if (h.motor===t.id) {
        h.disabled=true; h.warning=h.active=false;
        emit(s,"activate",h,{source:t.id,target:h.id});
      }
    }
    if (["barrel","motor","bridge"].includes(t.kind)) {
      // Secondary attacks are new identities. Each broken source schedules
      // exactly once. Newly created work is appended, never recursed.
      queue.push({...t,id:"burst-"+t.id,power:t.kind==="barrel"?36:22,next:{}});
    }
  } else {
    s.kills++;
    s.score+=t.boss?2000:t.kind==="atlas"?400:100;
    if (t.boss) {
      s.arena=false;
      if (s.category!=="survival") {
        s.gate.open=true;
        emit(s,"clear",s.gate,{source:t.id,target:s.gate.id});
      }
      s.bolts=s.bolts.filter(a=>!a.hostile);
    }
    emit(s,"explosion",t,{source:t.id,amount:t.boss?100:30});
  }
  emit(s,"destroy",t,data);
}

function inBurst(b,t,r) {
  if (b.kind==="bridge") {
    // A falling panel strikes the vertical column below its old span.
    return t.x+t.w>b.x && t.x<b.x+b.w && t.y+t.h>b.y+b.h;
  }
  const [x,y]=centre(b);
  const dx=Math.max(t.x-x,0,x-t.x-t.w),dy=Math.max(t.y-y,0,y-t.y-t.h);
  return dx*dx+dy*dy<=r*r;
}

// Process all direct observations in stable order, then breadth-first bursts.
// A repeated trigger is inert even if the same expired pulse is submitted again.
export function settle(s,contacts,bursts=[]) {
  if (!contacts.length && !bursts.length) return 0;
  // A detector can report detached copies of a token within one batch.
  // First observation supplies its parameters and owns the lifetime ledger.
  const attacks=new Map();
  function token(b) {
    if (!attacks.has(b.id)) attacks.set(b.id,b);
    return attacks.get(b.id);
  }
  const queue=bursts.map(token);
  for (const {attack,target} of contacts) damage(s,token(attack),target,queue);
  const targets=s.objects.concat(s.enemies);
  for (let j=0;j<queue.length;j++) {
    const b=queue[j];
    if (b.detonated) continue;
    b.detonated=true;
    const radius=b.kind==="barrel"?82:b.kind==="comet"?57:46;
    emit(s,"explosion",b,{amount:radius});
    for (const t of targets) if (inBurst(b,t,radius*U)) damage(s,b,t,queue);
  }
  return queue.length;
}

function projectiles(s) {
  const contacts=[],bursts=[],targets=s.objects.concat(s.enemies);
  // Detect on a single pre-settlement geometry. Single-contact pulses stop
  // at the original cover even if another pulse destroys it on this tick.
  s.bolts=s.bolts.filter(b=>{
    const x=b.x,y=b.y;
    b.life--;
    for (let i=1;i<=4;i++) {
      b.x=x+Math.trunc(i*b.vx/4); b.y=y+Math.trunc(i*b.vy/4);
      const outside=b.y+b.h<0 || b.y>=s.solids[0].y || b.x+b.w<0 || b.x>=s.width;
      if (b.hostile) {
        if (outside) return false;
        const wall=s.objects.find(o=>!o.broken && overlap(o,b));
        if (wall) {
          emit(s,"impact",b,{target:wall.id});
          return false;
        }
        if (overlap(s.p,b)) { hurt(s,b,b.power,Math.sign(b.vx)); return false; }
        continue;
      }
      let stopped=outside;
      if (!outside) for (const t of targets) {
        if (!t.hp || t.active===false || !overlap(t,b)) continue;
        if (b.kind!=="comet") contacts.push({attack:b,target:t});
        if (b.kind==="halo") continue;
        emit(s,"impact",b,{target:t.id,dx:Math.sign(b.vx),dy:Math.sign(b.vy)});
        stopped=true; break;
      }
      if (stopped || (!b.life && i===4)) {
        if (b.kind==="comet") bursts.push(b);
        return false;
      }
    }
    return b.life>0;
  });
  settle(s,contacts,bursts);
  s.enemies=s.enemies.filter(a=>a.hp);
}

function launch(s,a) {
  const boss=a.boss, {tx,ty,phase}=a;
  const n=boss?phase:1;
  const speed=boss?42+phase*4:36;
  const power=boss?12:a.kind==="atlas"?10:7;
  const size=boss?10:6;
  cast(s,a,"plasma",tx,ty,size,speed,power,154);
  if (boss) {
    // Distinct patterns: ground sweeps, a narrow fan, falling rain, a
    // spinning cross, forged outriders, then the combined final machine.
    if (["crusher","convoy","tempest"].includes(a.kind)) {
      const b=cast(s,a,"plasma",a.face,0,12,speed+6,10,125);
      b.y=s.solids[0].y-b.h;
    }
    if (["convoy","forge","tempest"].includes(a.kind) || n===3) {
      for (const k of [-1,1]) cast(s,a,"plasma",5*tx-k*ty,5*ty+k*tx,8,speed,power,154);
    }
    if (["kiln","tempest"].includes(a.kind)) {
      for (let j=0;j<n+1;j++) {
        const b=cast(s,a,"plasma",a.face*(2+j),-5,9,62,10,115);
        b.gravity=2;
      }
    }
    if (a.kind==="dynamo" || a.kind==="tempest" && n===3) {
      for (const y of [-2,-1,1,2]) cast(s,a,"plasma",a.face*3,y,8,speed,9,124);
    }
    if (a.kind==="forge" && a.cycle%2===0 && s.enemies.length<36) {
      const add=enemy(a.id+"-child"+a.cycle,"roller",a.x/U-30);
      add.active=true;
      s.enemies.push(add);
    }
  }
  emit(s,"enemy",a,{dx:a.ax,dy:a.ay,amount:phase});
  a.cycle++;
  a.rest=boss?49-7*phase:a.kind==="atlas"?47:72;
}

function opponents(s) {
  const p=s.p,walls=cover(s);
  for (const a of s.enemies.slice()) {
    if (a.flash) a.flash--;
    const [x,y]=centre(p),[cx,cy]=centre(a);
    const dx=x-cx,dy=y-cy;
    if (!a.active) {
      if (Math.abs(dx)>(a.boss?337:306)*U || a.boss && motors(s).length) continue;
      a.active=true;
      if (a.boss) { s.arena=true; s.bossId=a.id; }
      emit(s,"activate",a);
    }
    if (Math.abs(dx)>430*U) continue;
    a.age++;
    a.face=Math.sign(dx)||a.face;
    if (a.kind==="roller") {
      a.vx=sweep(a,19*a.face,"x",walls); a.x+=a.vx;
      if (overlap(p,a)) hurt(s,a,6,a.face);
      continue;
    }
    if (a.kind==="drone") {
      const next=a.homeY+triangle(a.age*15,30*U)-15*U;
      a.vy=next-a.y; a.y=next;
    }
    if (a.shield) a.shield--;
    a.guard=!!a.shield || a.kind==="atlas" && a.age%120>=90;
    if (a.guard) continue;
    if (a.windup) {
      if (!--a.windup) launch(s,a);
      continue;
    }
    if (a.rest) { a.rest--; continue; }
    a.windup=a.boss?25:22;
    a.tx=dx||a.face; a.ty=dy;
    [a.ax,a.ay]=aim(a.tx,a.ty);
  }
}

export function combat(s,i,press) {
  for (const o of s.objects) if (o.flash) o.flash--;
  operator(s,i,press);
  opponents(s);
  for (const b of s.bolts) if (b.gravity) b.vy+=b.gravity;
  projectiles(s);
  for (const h of s.hazards) {
    if (h.disabled) continue;
    const offset=(s.localTick+h.offset)%160;
    h.warning=offset>=122;
    const active=offset<50;
    if (active && !h.active) emit(s,"activate",h);
    h.active=active;
    if (active && overlap(s.p,h)) hurt(s,h,10,-s.p.face);
  }
}
