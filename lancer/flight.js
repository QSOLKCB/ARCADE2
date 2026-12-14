import {stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {emit} from "../tempest/events.js";
import {SHIPS,U,B} from "./levels.js";

export const rect=(id,kind,x,y,w,h)=>({id,kind,x:x*U,y:y*U,w:w*U,h:h*U,vx:0,vy:0});
export const cx=a=>a.x+a.w/2, cy=a=>a.y+a.h/2;
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function place(a,x,y) {
  a.vx=x-a.x; a.vy=y-a.y;
  a.x=x; a.y=y;
}

// World rectangles carry end positions and actual displacements including clipping.
// Intersect the two closed overlap-time intervals in relative coordinates.
// Infinity means no contact. Tangents count. No divisions by a stationary axis.
export function contact(a,b) {
  const x=a.vx-b.vx, y=a.vy-b.vy;
  const l=b.x-a.x-a.w+x, r=l+a.w+b.w;
  const t=b.y-a.y-a.h+y, d=t+a.h+b.h;
  if ((!x && (l>0 || r<0)) || (!y && (t>0 || d<0))) return Infinity;
  const enter=Math.max(0,x?(x>0?l:r)/x:0,y?(y>0?t:d)/y:0);
  const exit=Math.min(1,x?(x>0?r:l)/x:1,y?(y>0?d:t)/y:1);
  return enter<=exit?enter:Infinity;
}

const bounds={minX:13*U,maxX:395*U,minY:23*U,maxY:243*U};
export function move(s,i,press) {
  const p=s.p,m=p.module;
  if (p.inv) p.inv--;
  if (p.cooldown) p.cooldown--;
  if (p.secondary) p.secondary--;
  if (m.cd && !--m.cd) { m.state=m.dock; emit(s,"activate",m); }
  if (press&B.speed) p.speed=(p.speed+1)%3;
  if (press&B.module && !m.cd) {
    m.state=m.dock=m.dock==="front"?"rear":"front";
    emit(s,"swap",m);
  }
  p.precision=!!((i.held|press)&B.precision);
  const base=p.precision?16:SHIPS[s.ship].speed+12*(p.speed-1);
  const speed=i.x && i.y?Math.round(base*181/256):base;
  const body=stepBody2D(p,{x:i.x,y:i.y,impulseY:p.precision?0:s.gravity},
    {profile:"shmup",motor:{speed},bounds});
  place(p,body.x,body.y);
  place(m,cx(p)+(m.dock==="front"?26:-26)*U-m.w/2,cy(p)-m.h/2);
  // A dock change teleports the module. It cannot intercept along the gap.
  if (press&B.module) m.vx=m.vy=0;
}

export function hurt(s,cause) {
  const p=s.p;
  if (p.inv || !p.hp) { s.refused++; return; }
  p.hp--; p.inv=93; s.stats.damage++;
  emit(s,"hurt",p,{source:cause.id,target:p.id,amount:1});
  if (p.power) {
    p.power--;
    const a=rect("lost-"+s.tick,"power",0,0,14,14);
    a.x=p.x+26*U; a.y=p.y; a.lock=12;
    s.items.push(a);
  }
}

export function collect(s) {
  const p=s.p;
  s.items=s.items.filter(a=>{
    if (a.lock) { a.lock--; return true; }
    if (contact(p,a)===Infinity) return a.x+a.w>=0;
    if (a.kind==="core") {
      s.secrets++; s.score+=1000;
      s.message="Meridian cores  "+s.secrets+" / 12"; s.notice=90;
    } else if (a.kind==="repair") p.hp=Math.min(p.hp+3,p.maxHp);
    else if (a.kind==="ammo") p.ammo=Math.min(12,p.ammo+5);
    else if (a.kind==="shield") p.inv=Math.max(p.inv,180);
    else p.power=Math.min(p.power+1,3);
    emit(s,"pickup",a,{target:p.id});
    return false;
  });
}
