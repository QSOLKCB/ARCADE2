// Detached Canvas presentation. Ticks advance the cosmetic bank. Repainting,
// resizing or rebuilding a canvas never consumes a second copy of an event.
import {brush} from "../iron/art.js";
import {text} from "../iron/render.js";
import {makePool,burst,evolve,paintEffects} from "../tempest/effects.js";
import {LEVELS,U} from "./levels.js";
import {ink,ice,hot,snow,gold,armament,px,box,center,pilot,prize,bolt,
  warning,frame,socket,obstacle,rival} from "./art.js";
import {sky} from "./scenery.js";

const {max,min,round,cos,sin}=Math;
export function createVisual(options={}) {
  return {pool:makePool(options),tick:-1,level:-1,impulse:0,hurt:0};
}
export function advance(v,s,options={}) {
  if(v.tick>=s.tick) return;
  if(v.level!==s.level) {
    v.pool.count=0; v.hurt=0; v.impulse=0;
  }
  v.level=s.level;
  v.tick=s.tick;
  v.impulse=max(0,v.impulse*.76-.07);
  if(v.hurt) v.hurt--;
  evolve(v.pool,options);
}
export function observe(v,e,options={}) {
  if(v.level!==e.level) return;
  burst(v.pool,e,options);
  if(e.type==="hurt") v.hurt=5;
  const strength={hurt:3,phase:3,death:6,destroy:1,explosion:2,clear:3};
  v.impulse=min(6,v.impulse+(strength[e.type]||0));
}

function meter(b,x,y,w,h,k,c) {
  b.rect(x,y,w,h,"#2a3454");
  const size=round(w*min(1,max(0,k)));
  if(size) {
    b.rect(x,y,size,h,c); b.rect(x,y,size,1,snow);
  }
}

function hud(b,s) {
  const {rect}=b,p=s.p,n=LEVELS[s.level],a=s.boss,active=p.module.state!=="broken";
  rect(0,0,480,16,ink); rect(0,254,480,16,ink);
  rect(0,15,480,1,"#303d5b"); rect(0,254,480,1,"#303d5b");
  const c=p.hp>3?ice:hot;
  rect(7,4,3,8,c); rect(4,7,9,2,c);
  for(let i=0;i<p.maxHp;i++) {
    rect(16+i*6,4,5,8,i<p.hp?c:"#354461");
    if(i<p.hp) rect(16+i*6,4,5,1,snow);
  }
  text(b,98,4,p.hp,snow);
  const color=armament[p.weapon];
  text(b,120,4,p.weapon,color);
  for(let i=0;i<3;i++) rect(164+i*6,4,4,8,i<p.power?gold:"#354461");
  text(b,193,4,"CHG",p.charge>=60?gold:snow);
  meter(b,215,5,60,6,p.charge/60,p.charge>=60?gold:ice);
  text(b,286,4,"MSL",gold); text(b,309,4,String(p.ammo).padStart(2,"0"),snow);
  text(b,332,4,"POD",active?ice:hot);
  text(b,354,4,active?p.module.state:"DOWN",active?snow:hot);
  text(b,399,4,"SPD",ice);
  text(b,423,4,p.precision?"FOCUS":["SLOW","CRUISE","FAST"][p.speed],snow);
  for(let i=0;i<=p.speed;i++) rect(464+4*i,5,2,6,ice);
  const survival=s.category==="survival",rush=s.category==="rush";
  text(b,5,259,String(s.score).padStart(7,"0"),snow);
  text(b,61,259,"X"+s.lives,gold);
  if(a) {
    const core=s.enemies.find(o=>o.boss&&o.kind==="core");
    const relay=s.enemies.some(o=>o.boss&&o.kind==="relay");
    const c=relay?gold:a.guard?ice:hot;
    text(b,92,259,n.title,snow);
    meter(b,183,259,126,7,core?core.hp/core.maxHp:0,c);
    text(b,317,259,"PH "+a.phase,snow);
    text(b,351,259,relay?"RELAY":a.guard?"GUARD":"OPEN",c);
  } else {
    text(b,92,259,"0"+(s.level+1),ice);
    text(b,111,259,n.name,snow);
    meter(b,239,260,107,5,s.scroll/(n.length*U),ice);
    if(s.gravity) text(b,353,259,s.gravity>0?"DOWN":"UP","#dbb4ff");
  }
  const label=survival?"WAVE "+s.wave:rush?"BOSS "+(s.level+1)+"/6":"CORES "+s.secrets+"/12";
  text(b,475-label.length*6,259,label,gold);
}

function outline({rect},o,c) {
  const [x,y,w,h]=box(o);
  rect(x,y,w,1,c); rect(x,y+h-1,w,1,c);
  rect(x,y,1,h,c); rect(x+w-1,y,1,h,c);
}

// Practice projections are deliberately restricted to current geometry.
// A dotted tangent is an instantaneous velocity sample, not a prediction
// of future turns, homing, collisions or retirement.
function overlays(b,s,options) {
  const {line,rect}=b;
  if(options.exclusions) {
    const [x,y]=center(s.p);
    for(let n=0;n<176;n++) {
      const a=n*Math.PI/88;
      rect(x+80*cos(a),y+80*sin(a),2,1,"#bbff7b");
    }
  }
  if(options.formations) for(const f of s.formations) {
    const x=px(f.x),y=px(f.y);
    text(b,x-11,y-11,f.kind,gold);
    rect(x-2,y-2,5,5,gold);
    for(const a of s.enemies) if(a.formation===f.id) {
      line(x,y,...center(a),gold);
      rect(px(a.x),px(a.y),2,2,snow);
    }
  }
  if(options.trajectories) for(const z of s.bolts) {
    const [x,y]=center(z);
    for(let i=1;i<=min(22,z.life);i+=2) rect(x+z.vx*i/U,y+z.vy*i/U,2,2,z.hostile?hot:ice);
  }
  if(options.hitboxes) {
    for(const a of s.terrain) outline(b,a,gold);
    for(const a of s.enemies) outline(b,a,hot);
    for(const a of s.bolts) outline(b,a,a.hostile?hot:ice);
    for(const a of s.items) outline(b,a,"#a6ff55");
    if(s.p.module.state!=="broken") outline(b,s.p.module,ice);
    outline(b,s.p,snow);
  }
}

export function render(ctx,s,ghost=null,options={}) {
  const b=brush(ctx),v=options.visual??createVisual(options);
  if(!options.visual) advance(v,s,options);
  const {motion=1,flashes=false,shake=false}=options;
  const t=s.localTick*motion;
  const k=shake?v.impulse*motion:0;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(round(k*cos(2.16*s.tick)),round(k*.7*sin(s.tick*1.67)));
  sky(b,s.level,s.localTick,motion);
  const visible=a=>a.x+a.w>=-24*U&&a.x<504*U;
  for(const z of s.terrain) if(visible(z)&&z.hp>0) obstacle(b,z,t,flashes);
  if(s.boss) frame(b,s,t);
  for(const a of s.enemies) if(a.hp>0&&visible(a)) {
    if(a.boss) socket(b,a,s.boss,t,flashes);
    else rival(b,a,t,flashes);
  }
  for(const a of s.items) if(visible(a)) prize(b,a,t);
  for(const a of s.bolts) if(!a.hostile&&visible(a)) bolt(b,a,t);
  paintEffects(b,v.pool,0,options);
  // Preserve telegraph and hostile shot readability at every particle budget.
  for(const r of s.reservations) if(r.left>0) warning(b,r,s);
  // A sustained area can outlive pilot contact. Keep the cockpit readable
  // while escaping the column, even during temporary invulnerability.
  const area=a=>a.kind==="beam"||a.kind==="field";
  for(const a of s.bolts) if(a.hostile&&area(a)) bolt(b,a,t);
  if(ghost) pilot(b,s,t,ghost);
  pilot(b,s,t);
  for(const a of s.bolts) if(a.hostile&&!area(a)&&visible(a)) bolt(b,a,t);
  if(flashes&&v.hurt) b.rect(-8,-8,496,286,"#fc587339");
  if(s.category==="practice") overlays(b,s,options);
  ctx.restore();
  hud(b,s);
}
