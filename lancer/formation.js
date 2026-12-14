import {direction2D} from "../vendor/vanillajs/motion2d.js";
import {triangle} from "../resistance/world.js";
import {emit} from "../tempest/events.js";
import {U,LEVELS} from "./levels.js";
import {rect,cx,cy,place,clamp} from "./flight.js";

const kinds={F:"fighter",I:"interceptor",D:"drone",T:"turret",G:"gunship",
  A:"ambush",S:"shield",M:"swarm",C:"carrier",H:"guardian"};
// Width, height, integrity, initial pattern.
const models={
  fighter:[18,12,10,"dart"],interceptor:[22,12,13,"fan"],drone:[14,14,10,"wave"],
  turret:[20,22,21,"lane"],gunship:[36,22,40,"fan"],ambush:[20,10,14,"dart"],
  shield:[26,24,27,"ring"],swarm:[12,10,6,"dart"],carrier:[54,28,63,"lane"],
  guardian:[36,30,54,"beam"],wing:[32,22,54,"fan"],relay:[26,16,48,"wave"],core:[38,32,240,"ring"]
};

export function safeSpawn(s,a) {
  // Closest point of the proposed rectangle must clear the 80px disk.
  const x=cx(s.p),y=cy(s.p);
  return (clamp(x,a.x,a.x+a.w)-x)**2+(clamp(y,a.y,a.y+a.h)-y)**2>=(80*U)**2;
}
function actor(id,kind,slot) {
  const [w,h,hp,pattern]=models[kind];
  return {...rect(id,kind,0,0,w,h),hp,maxHp:hp,pattern,slot,guard:false,flash:0,age:0,
    state:"entry",reason:"approach",rest:15+slot*9,cycle:0,boss:false,formation:"",ox:0,oy:0};
}
function spawn(s,a) {
  if (!safeSpawn(s,a)) { s.stats.denied++; return false; }
  a.vx=a.vy=0;
  s.enemies.push(a); s.stats.spawns++;
  return true;
}

const wave=(t,period,height)=>Math.round((triangle(t,period)-period/2)*2*height/period);
function offset(f,a,s) {
  const k=a.slot,t=f.age, row=k-(f.score.length-1)/2;
  let x=0,y=row*28;
  if (f.kind==="wedge") x=35*Math.abs(row);
  if (f.kind==="escort") { x=k===1?24:-22; y=row*44; }
  if (f.kind==="circle") {
    const [u,v]=direction2D((Math.floor(16*k/f.score.length)+Math.floor(t/7))%16);
    // Interpolate between consecutive Q12 headings to avoid position jumps.
    const [r,q]=direction2D((Math.floor(16*k/f.score.length)+Math.floor(t/7)+1)%16);
    const mix=(a,b)=>Math.round((a+(b-a)*(t%7)/7)*46/4096);
    x=mix(u,r); y=mix(v,q);
  }
  if (f.kind==="sine") {
    x=24*k;
    // A delayed copy of a 16-heading wave follows each preceding member.
    const index=t+32-8*k, j=Math.floor(index/6);
    const h=n=>direction2D(n%16)[1];
    y+=Math.round((h(j)+(h(j+1)-h(j))*(index%6)/6)*25/4096);
  }
  if (f.kind==="split") {
    const spread=clamp(Math.min(t-76,221-t),0,48);
    x=(k%2?1:-1)*spread; y+=Math.sign(row)*spread/2;
  }
  if (f.kind==="dive") {
    const dive=clamp(Math.min(t-87-5*k,260+5*k-t),0,82);
    x=-3*dive;
    y+=(f.home>135*U?-1:1)*dive;
  }
  if (f.kind==="pincer") {
    const sign=k%2?-1:1;
    x=k===2?55:0;
    y=sign*(90-clamp(t-62,0,70));
  }
  a.ox=x*U-a.w/2; a.oy=y*U-a.h/2;
  // A member breaking ranks leaves the rigid-offset domain.
  if (t>=275 && ["drone","ambush"].includes(a.kind)) {
    a.ox=a.x-3*U-f.x; a.oy=a.y-f.y;
  } else if (t>100 && ["drone","ambush"].includes(a.kind)) {
    const speed=a.kind==="drone"?16:26;
    a.ox=a.x-f.x+clamp(s.p.x-a.x,-speed,speed);
    a.oy=a.y-f.y+clamp(s.p.y-a.y,-speed,speed);
  }
  place(a,f.x+a.ox,clamp(f.y+a.oy,18*U,252*U-a.h));
  a.oy=a.y-f.y;
}
function join(s,f,k,replacement=false) {
  const a=actor(f.id+"."+k+(replacement?"r":""),kinds[f.score[k]],k);
  a.formation=f.id;
  offset(f,a,s);
  if (spawn(s,a)) f.members.push(a.id);
}
export function formation(s,kind,y,score) {
  const f={id:"squad"+(++s.serial),kind,x:554*U,y:y*U,home:y*U,age:0,score,
    state:"entry",members:[],replaced:false};
  for (let i=0;i<score.length;i++) join(s,f,i);
  if (f.members.length) s.formations.push(f);
  return f;
}
export function regroup(s) {
  const alive=new Set(s.enemies.map(a=>a.id));
  s.formations=s.formations.filter(f=>{
    f.members=f.members.filter(id=>alive.has(id));
    if (f.members.length) return true;
    s.stats.retiredFormations++;
    return false;
  });
}
export function march(s) {
  for (const f of s.formations) {
    const t=++f.age, still=f.score.includes("T");
    f.x-=still?U:t<78?3*U:t>265?4*U:4;
    if (!still) f.y=f.home+wave(t+50,100,14*U);
    f.state=t<78?"entry":t>265?"retreat":
      f.kind==="split" && t<221?(t<=148?"divide":"regroup"):
      f.kind==="dive" && t<265?"dive":"formation";
    const group=s.enemies.filter(a=>a.formation===f.id);
    for (const a of group) {
      offset(f,a,s);
      a.age++;
      a.guard=a.kind==="shield" && a.age%112<46 ||
        a.kind==="guardian" && a.age%134>=100 ||
        a.kind==="gunship" && a.age%150<28;
      a.state=f.state; a.reason="follow "+f.kind;
      if (f.age>100 && f.age<275 && ["drone","ambush"].includes(a.kind)) {
        a.state="pursuit"; a.reason=a.kind==="ambush"?"spring trap":"track pilot";
      }
      if (a.x+a.w<0 || f.age>610) a.departed=true;
    }
    if (f.kind==="escort" && t>=145 && !f.replaced && group.some(a=>a.kind==="carrier")) {
      const slot=[0,2].find(k=>!group.some(a=>a.slot===k));
      if (slot!==undefined && f.x>200*U) {
        f.replaced=true;
        join(s,f,slot,true);
      }
    }
  }
  s.enemies=s.enemies.filter(a=>!a.departed);
  regroup(s);
}

const parts=[[14,10],[14,108],[18,90],[18,54]];
export function guardian(s) {
  const spec=LEVELS[s.level];
  const b={...rect("boss"+(++s.serial),spec.boss,506,65,118,140),age:0,phase:1,guard:true,rest:0};
  s.boss=b;
  for (const [k,kind] of ["wing","wing","relay","core"].entries()) {
    const a=actor(b.id+"."+k,kind,k);
    a.boss=true; a.guard=kind==="core";
    a.x=b.x+parts[k][0]*U; a.y=b.y+parts[k][1]*U;
    if (kind==="core") a.hp=a.maxHp=282+48*s.level;
    if (!spawn(s,a)) throw Error("invalid arena entry");
  }
  s.message=spec.title+" · break the relay below the eye"; s.notice=160;
  emit(s,"activate",b);
}

export function advanceBoss(s) {
  const b=s.boss;
  if (!b) return;
  const t=++b.age, phase=b.phase;
  if (b.rest) b.rest--;
  const x=Math.max(334,506-2*t);
  const dx=phase===1?0:wave(t,84,phase===2?12:23);
  const dy=wave(t+40,(124-20*phase),25+phase*5);
  place(b,b.x+clamp((x+dx)*U-b.x,-2*U,2*U),b.y+clamp((65+dy)*U-b.y,-2*U,2*U));
  b.guard=!!b.rest || s.enemies.some(a=>a.kind==="relay");
  for (const a of s.enemies) if (a.boss) {
    a.age++;
    const [x,y]=parts[a.slot];
    place(a,b.x+x*U,b.y+y*U);
    a.guard=a.kind==="core" && b.guard;
    a.state=a.guard?"protected":"observation";
    a.reason=a.guard?(b.rest?"phase lock":"relay intact"):"phase "+phase;
  }
}
