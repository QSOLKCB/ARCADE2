// Impact observers advance once per tick. Paint can be skipped or repeated
// freely, and no display option is used to calculate player aim.
import {brush} from "../iron/art.js";
import {text} from "../iron/render.js";
import {LEVELS,U} from "./levels.js";
import {createCamera,track,kick,shakeOffset} from "./camera.js";
import {createAnimation,animate,react} from "./animation.js";
import {makePool,evolve,burst,paintEffects,tones} from "./effects.js";
import {scenery,gate,platform,ice,gold,ink,white,alert} from "./scenery.js";
import {pilot,rival,cover,hazard,wiring,prize,bolt} from "./art.js";
export {playerCenter} from "./camera.js";

const {round,min,max}=Math;
export function createVisual(options={}) {
  return {camera:createCamera(),animation:createAnimation(),pool:makePool(options),tick:-1};
}
export function advance(v,s,options={}) {
  if(s.tick<=v.tick) return;
  if(v.camera.level!==s.level) {
    v.pool.count=0;
    v.animation=createAnimation();
  }
  v.tick=s.tick;
  evolve(v.pool,options);
  track(v.camera,s);
  animate(v.animation,s,options);
}
export function observe(v,e,options={},consumer) {
  if(e.level!==v.camera.level) return;
  switch(consumer) {
    case "visual": burst(v.pool,e,options); break;
    case "camera": kick(v.camera,e); break;
    case "animation": react(v.animation,e); break;
    default: throw Error("Unknown visual consumer");
  }
}
function panel({rect},x,y,w,h,c) {
  rect(x,y,w,h,ink+"ed");
  rect(x,y,2,h,c);
  rect(x+2,y,w-2,1,"#535570");
  rect(x+w-3,y+h-3,3,3,c);
}
function meter({rect},x,y,w,k,col) {
  rect(x,y,w,4,"#403555");
  const width=round(w*max(0,min(k,1)));
  rect(x,y,width,4,col);
  rect(x,y,width,1,white);
}
function hud(b,s) {
  const {rect}=b,p=s.p,hp=p.hp/p.maxHp;
  const life=hp>.45?ice:hp>.21?gold:alert;
  panel(b,6,5,122,26,life);
  rect(13,11,3,9,life); rect(10,14,9,3,life);
  for(let i=0;i<10;i++) {
    const x=22+i*7;
    rect(x,11,6,9,"#3e3355");
    const h=round(min(1,max(0,hp*10-i))*9);
    if(h) {
      rect(x,20-h,6,h,life);
      rect(x,20-h,6,1,white);
    }
  }
  text(b,96,12,p.hp,white);
  meter(b,11,23,64,p.boost?p.boost/300:p.fuel/100,p.boost?white:gold);
  meter(b,78,23,42,1-p.dashCD/60,"#ad99ff");
  const c=tones[p.weapon];
  panel(b,130,5,65,17,c);
  text(b,137,10,p.weapon,c);
  for(let i=0;i<3;i++) rect(173+i*5,10,3,7,p.cooldown>i*5?"#735672":c);
  const survival=s.category==="survival";
  panel(b,389,5,85,17,gold);
  text(b,396,10,survival?"WAVE "+s.wave:"CORES "+s.secrets+"/12",gold);
  const boss=s.enemies.find(e=>e.boss&&e.active&&e.hp>0);
  if(boss) {
    const lamp=boss.guard?ice:alert;
    panel(b,125,245,231,19,lamp);
    const label=boss.guard?"SHELL CLOSED":LEVELS.find(n=>n.boss===boss.kind).title;
    text(b,133,248,label,white);
    text(b,293,248,"PHASE "+boss.phase,lamp);
    meter(b,133,257,216,boss.hp/boss.maxHp,lamp);
  } else {
    panel(b,6,248,103,16,"#8495c7");
    text(b,12,253,String(s.score).padStart(7,"0"),white);
    text(b,67,253,s.category==="practice"?"DRILL":"X"+s.lives,gold);
    if(!survival) {
      const progress=min(1,(p.x+p.w/2)/s.width);
      panel(b,346,250,128,13,"#8291bb");
      meter(b,353,254,114,progress,ice);
      for(const a of s.items) if(a.kind==="core"&&!a.taken) rect(353+114*a.x/s.width,253,3,6,gold);
    }
  }
}
const px=v=>round(v/U);
export function render(ctx,s,ghost=null,options={}) {
  const b=brush(ctx),v=options.visual??createVisual(options);
  if(!options.visual) advance(v,s,options);
  const cam=v.camera.x,t=v.animation.time;
  const visible=a=>a.x+a.w>(cam-56)*U&&a.x<(cam+536)*U;
  const [dx,dy]=shakeOffset(v.camera,options);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(dx,dy);
  scenery(b,s.level,cam,t,options);
  if(s.arena) b.rect(-8,-8,496,286,"#0c072236");
  ctx.translate(-cam,0);
  if(s.category!=="survival"&&visible(s.gate)) {
    const a=s.gate;
    gate(b,px(a.x),px(a.y),px(a.w),px(a.h),s.level,a.open,t);
  }
  for(const surfaces of [s.solids,s.machines]) for(const a of surfaces) {
    if(!visible(a)) continue;
    const x=px(a.x),w=px(a.w),floor=a.kind==="floor";
    const left=floor?Math.floor(cam/32)*32-32:x;
    platform(b,a,left,px(a.y),floor?576:w,px(a.h),s.level,t*(options.motion??1));
  }
  for(const a of s.hazards) if(a.motor&&!a.disabled) {
    const source=s.objects.find(o=>o.id===a.motor&&!o.broken);
    if(source && (visible(a)||visible(source))) wiring(b,a,source,t,options.motion);
  }
  for(const a of s.hazards) if(visible(a)) hazard(b,a,t,options);
  for(const a of s.objects) if(visible(a)&&!a.broken) cover(b,a,t,options);
  for(const a of s.items) if(visible(a)&&!a.taken) prize(b,a,t,options);
  if(ghost) {
    ctx.save();
    ctx.globalAlpha=.42;
    pilot(b,{...s.p,x:ghost.x,y:ghost.y},v.animation,options,true);
    ctx.restore();
  }
  for(const a of s.enemies) if(a.hp>0&&visible(a)) rival(b,a,t,options,v.animation.phase);
  pilot(b,s.p,v.animation,options);
  for(const a of s.bolts) if(visible(a)) bolt(b,a,t,options);
  paintEffects(b,v.pool,cam,options);
  if(options.flashes && v.animation.hurt<4) b.rect(cam-8,-8,496,286,"#ff4b5d38");
  ctx.restore();
  const g=ctx.createRadialGradient(240,140,120,240,140,290);
  g.addColorStop(0,"#03071a00"); g.addColorStop(1,"#03071a77");
  b.rect(0,0,480,270,g);
  hud(b,s);
}
