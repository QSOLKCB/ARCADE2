import {stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {triangle} from "../resistance/world.js";
import {sweep,overlap} from "../platform/sim.js";
import {U,B,LEVELS,box,layout} from "./levels.js";
import {emit} from "./events.js";

const motor={speed:46,acceleration:8,drag:14,jumpSpeed:134,gravity:6,fallSpeed:150};
const crawl={...motor,speed:18};
export const cover=s=>s.objects.filter(o=>!o.broken && o.kind!=="bridge");
export const motors=s=>s.objects.filter(o=>!o.broken && o.kind==="motor");
export const surfaces=s=>[...s.solids,...s.machines,...s.objects.filter(o=>!o.broken),
  ...s.enemies.filter(a=>a.boss&&s.category!=="survival")];

export function load(s,n) {
  Object.assign(s,layout(n,++s.visit,s.category==="survival"),{localTick:0,level:n,bolts:[],arena:false,
    message:s.category==="survival"?"Survive the scrapyard shift":LEVELS[n].brief,notice:200});
  Object.assign(s.p,box("pilot","pilot",38,190,18,32),{vx:0,vy:0,face:1,ax:1,ay:0,grounded:true,
    coyote:6,buffer:0,crouch:false,dash:0,dir:1,dashCD:0,stun:0,inv:0});
}

function across(a,b) { return a.x<b.x+b.w && a.x+a.w>b.x; }

// Moving platforms are one-way. Transport only the previous rider or feet
// actually crossed from below. Blocked carry slips instead of embedding.
function machinery(s,walls) {
  const p=s.p;
  for (const m of s.machines) {
    const x=m.x,y=m.y;
    const travel=triangle(s.localTick*U,m.travel);
    if (m.kind==="lift") m.y=m.homeY-travel;
    else m.x=m.homeX+travel;
    m.vx=m.x-x; m.vy=m.y-y;
    if (!travel || travel===m.travel) emit(s,"activate",m);
    const foot=p.y+p.h;
    if (!across(p,{...m,x}) || foot>y || p.vy<0) continue;
    if (foot===y && m.vx) p.x+=sweep(p,m.vx,"x",walls);
    if (foot===y || foot>=m.y) {
      const others=m.vy>0?surfaces(s).filter(a=>a!==m):walls;
      p.y+=sweep(p,m.y-foot,"y",others);
    }
  }
}

export function walk(s,i,press) {
  const p=s.p,walls=cover(s);
  if (s.category!=="survival") {
    const hull=s.enemies.find(a=>a.boss);
    if (hull) walls.push(hull);
  }
  if (p.inv) p.inv--;
  if (p.boost) p.boost--;
  if (p.dashCD) p.dashCD--;
  if (press&B.boost && !p.boost && p.fuel>=50) {
    p.fuel-=50; p.boost=300;
    emit(s,"boost",p);
  }
  machinery(s,walls);
  const terrain=surfaces(s);
  const standing=sweep(p,1,"y",terrain)===0;
  if (standing) p.coyote=6;
  if (press&B.jump) p.buffer=7;
  const jump=!!(p.coyote && p.buffer && !p.stun);
  if (jump) { p.coyote=p.buffer=0; emit(s,"jump",p); }
  const duck=!!(standing && (i.held|press)&B.crouch && !jump);
  const height=(duck?20:32)*U;
  const body={...p,y:p.y+p.h-height,h:height};
  if (duck || !walls.some(a=>overlap(a,body))) {
    p.crouch=duck; p.y=body.y; p.h=height;
  }
  if (i.x) p.face=i.x;
  p.ax=i.ax || (i.ay?0:p.face); p.ay=i.ay;
  if ((press&B.dash) && !p.dashCD && !p.stun) {
    p.dir=p.face; p.dash=8; p.dashCD=60; p.inv=Math.max(p.inv,12);
    emit(s,"dash",p,{dx:p.face});
  }
  const launchVy=!(i.held&B.jump) && p.vy<0?Math.max(-46,p.vy):p.vy;
  const v=stepBody2D({y:10000,vx:p.vx,vy:-launchVy,grounded:standing||jump},
    {x:i.x,jump},{profile:"platform",motor:p.crouch?crawl:motor});
  let dx=p.dash?p.dir*94:v.vx,dy=-v.vy;
  if (p.stun) { dx=p.vx; p.stun--; }
  if (p.dash) p.dash--;
  const mx=Math.max(-p.x,Math.min(s.width-p.w-p.x,sweep(p,dx,"x",walls)));
  p.x+=mx;
  p.vx=mx===dx?dx:0;
  const my=Math.max(8*U-p.y,sweep(p,dy,"y",dy>0?terrain:walls));
  p.y+=my;
  p.grounded=sweep(p,1,"y",terrain)===0 && dy>=0;
  p.vy=p.grounded||my!==dy?0:dy;
  if (p.grounded && !p.stun && !standing && dy>20) emit(s,"land",p,{amount:dy});
  if (p.coyote) p.coyote--;
  if (p.buffer) p.buffer--;
}

export function reward(s) {
  const p=s.p;
  for (const a of s.items) {
    if (a.taken || !overlap(p,a)) continue;
    if (a.kind==="core") {
      s.score+=1000; s.secrets++;
      s.notice=100; s.message="Storm core · "+s.secrets+" / 12";
    } else if (a.kind==="fuel") {
      if (p.fuel>=100) continue;
      p.fuel=Math.min(100,p.fuel+50);
    } else {
      if (p.hp>=100) continue;
      p.hp=Math.min(100,p.hp+28);
    }
    a.taken=true;
    emit(s,"pickup",a,{target:p.id});
  }
}

export function objective(s) {
  if (s.category==="survival") return "Scrapyard shift · Wave "+s.wave;
  if (s.gate.open) return "Exit right or turn back for missed cores.";
  const left=motors(s);
  if (left.length) {
    const goal=left[0], dx=goal.x-s.p.x;
    return "Break "+left.length+" storm motor"+(left.length>1?"s":"")+" · "+(dx<-18*U?"← ":"→ ")+Math.round(Math.abs(dx)/U)+" m"+
      (goal.y<150*U?" · Elevated, jump or aim up":"");
  }
  return s.arena?"Take down "+LEVELS[s.level].title+" · evade the warning lines.":"Reach "+LEVELS[s.level].title+" on the right.";
}
