// The camera, wind-up guides, sprite poses and effects read one detached frame.
import {brush} from "../iron/art.js";
import {text} from "../iron/render.js";
import {U} from "./actions.js";
import {LEVELS} from "./levels.js";
import {active} from "./moves.js";
import {badge,fighter,prop} from "./sprites.js";
import {scenery,hazard} from "./scenery.js";
export {portrait} from "./sprites.js";

const {min,max,abs,sin,cos,round}=Math;
const ink="#100f22", white="#fff4d6", gold="#ffd46e", ice="#62ffde", red="#ff6138";
const px=x=>round(x/U);
const camera=s=>max(0,min(px(s.exit)+40-480,px(s.p.x)-208));
export const playerCenter=s=>({x:px(s.p.x)-camera(s),y:px(s.p.y-s.p.z)-30});
const armour=e=>e.attack && (!e.attack.interruptible||e.boss&&e.phase===2);
const startup=e=>e.attack && e.attack.age<e.attack.startup;

function tag(b,x,y,label,color) {
  const w=label.length*6;
  b.rect(x-w/2-3,y-2,w+5,11,ink);
  text(b,x-w/2,y,label,color);
}

function ring({rect},x,y,w,h,color,n=52) {
  for(let j=0;j<n;j++) {
    const a=j*Math.PI*2/n;
    rect(x+cos(a)*w,y+sin(a)*h,2,1,color);
  }
}

// Show the horizontal and depth limits on the floor. The projected movement
// of a charging attacker is separate from the active contact area.
function lane(b,e) {
  const {rect:r,line}=b,m=e.attack;
  const x=px(e.x),y=px(e.y),h=m.depth;
  const left=x-(m.radial||m.face<0?m.reach:0),width=m.radial?2*m.reach:m.reach;
  const color=armour(e)?gold:"#ff8361";
  r(left,y-h,width,2*h,"#ff431933");
  for(let i=0;i<width-4;i+=7) {
    r(left+i,y-h,4,1,color); r(left+i,y+h,4,1,color);
  }
  for(const X of [left,left+width]) r(X,y-h,1,2*h,color);
  if(m.drive) for(let j=0;j<3;j++) {
    const u=x+(m.reach+j*7)*m.face;
    line(u,y-4,u+4*m.face,y,color); line(u,y+4,u+4*m.face,y,color);
  }
}

function cue(b,e) {
  const {rect:r}=b, m=e.attack;
  const x=px(e.x),y=px(e.y-e.z)-(e.down?26:68);
  if(!e.boss) {
    r(x-14,y,28,4,ink); r(x-13,y+1,round(26*e.hp/e.maxHp),2,e.guard?ice:"#ff765e");
  }
  if(startup(e)) {
    const color=armour(e)?gold:red;
    const label=m.key==="clinch"?"GRAB !":m.key==="sweep"||m.key==="quake"?"LOW !":
      m.key==="vault"||m.key==="dive"?"AIR !":armour(e)?"ARMOR !":"!";
    tag(b,x,y-15,label,color);
    r(x-14,y-6,28,4,ink); r(x-13,y-5,round(26*m.age/m.startup),2,color);
  } else if(e.guard) tag(b,x,y-10,"GUARD",ice);
}

function actor(b,s,a,ghost) {
  const {ctx,rect:r,line}=b;
  const x=px(a.x),y=px(a.y-a.z),m=a.attack;
  const special=m?.key==="special"&&active(m), armored=armour(a)&&(startup(a)||active(m));
  ctx.save(); ctx.translate(x,y);
  if(a.inv&&!special&&!ghost) ctx.globalAlpha=.72;
  const equipment=s.items.find(o=>o.id===a.weapon);
  fighter(b,a,s.time,equipment?.kind,ghost);
  if(a.shield||armored) ring(b,0,-31,24,34,a.shield?ice:gold);
  if(a.dodge||a.run>=16) {
    for(let i=0;i<4;i++) r(-a.face*(20+i*4),-8-i*5,-a.face*(6+s.time%7),1,a.dodge?ice:gold);
  }
  if(active(m)) {
    const color=a.id===1?ice:gold,k=m.age-m.startup;
    if(m.radial) {
      const reach=m.reach*(.68+.06*(k%6));
      for(let j=0;j<3;j++) ring(b,0,m.key==="quake"?-6:-25+j*4,reach-j*5,11+j*4,j===1?white:color,122);
    } else {
      const high=m.key==="launcher"||m.key==="juggle";
      const end=m.key==="sweep"?-8:high?-56:a.z?-20:-34;
      const aim=m.face*m.reach;
      for(let j=0;j<3;j++) {
        line(aim*.54,end+4*j+(high?22:6),aim-4*m.face,end+j,j===2?white:color);
      }
    }
  }
  ctx.restore();
}

function effect(b,f,flashes) {
  const {rect:r,line,disc}=b;
  const x=px(f.x),y=px(f.y-f.z),age=f.age,face=f.face;
  const yHit=y-32;
  switch(f.kind) {
    case "jump": case "dodge":
      for(let j=-2;j<=2;j++) r(x+j*age,y-abs(j)*age*.4,4,2,"#efefde99");
      break;
    case "hit": case "block": case "ko": case "break": case "grab": {
      const color=f.kind==="block"||f.kind==="grab"?ice:f.heavy?red:gold;
      const debris=f.kind==="break",Y=debris?y-13:yHit;
      const size=f.heavy?24:16;
      if(flashes&&age<3) {
        disc(x,Y,size/2-age*2,color);
        disc(x,Y,size/2-age*2-2,white);
      }
      for(let j=0;j<(f.heavy?14:8);j++) {
        const a=j*2.4,d=(age+2)*(1+(j*31%7)*.34);
        const u=x+cos(a)*d+face*age,v=Y+sin(a)*d;
        if(debris) {
          r(u,v+(age-10)*age*.18,3+j%4,2+j%3,j%2?gold:"#d77855");
        } else {
          const radius=d+size*(17-age)/17;
          line(u,v,x+face*age+cos(a)*radius,Y+sin(a)*radius,j%2?color:white,j%3?1:2);
        }
      }
      break;
    }
    case "pickup":
      tag(b,x,y-28-age,f.move.toUpperCase(),gold);
      break;
    case "phase":
      ring(b,x,yHit,age*4,age*3,gold);
      tag(b,x,y-58-age,"PHASE 2",gold);
      break;
  }
}

function arrow({line},x,y,dir,color) {
  for(const i of [-1,1]) for(let j=0;j<2;j++) {
    const u=x+j*dir*6;
    line(u,y+i*5,u+dir*5,y,color,2);
  }
}

// The outline is against the floor while the arrow follows the fighter's
// head, including during jumps. Keep it clear of the nearest wind-up cue.
function track(b,p,bodies) {
  if(!bodies.some(e=>e!==p&&abs(e.x-p.x)<53*U&&abs(e.y-p.y)<48*U)) return;
  const x=px(p.x),y=px(p.y-p.z);
  const near=bodies.some(e=>e!==p&&abs(e.x-p.x)<26*U&&abs(e.y-e.z-p.y+p.z)<29*U);
  const top=max(41,y-(p.down?31:73)-(near?23:0));
  for(let j=0;j<7;j++) {
    b.rect(x+j-7,top+j,15-2*j,2,ink);
    if(j>0) b.rect(x+j-6,top+j,13-2*j,1,ice);
  }
}

function hud(b,s,cam) {
  const {rect:r,ctx}=b,p=s.p;
  const name=LEVELS[s.level].name.toUpperCase(),survival=s.category==="survival";
  const boss=s.enemies.find(e=>e.boss);
  const stage=survival?"SURVIVAL  /  "+s.wave:"0"+(s.level+1)+" / "+name;
  const gear=s.items.find(o=>o.id===p.weapon);
  const status=p.counter?"COUNTER":p.grab?"THROW":gear?gear.kind+" "+gear.uses:
    p.meter===100?"SPECIAL":"POWER";

  // Fixed silhouette and a short second meter leave the skyline visible.
  r(7,7,145,31,ink); r(7,7,2,31,ice);
  badge(b,11,9,s.profile);
  text(b,45,10,p.name,white);
  if(s.category==="campaign") text(b,123,10,"X "+max(0,2-s.deaths),gold);
  const hp=round(101*p.hp/p.maxHp),critical=p.hp*4<=p.maxHp;
  r(45,20,102,6,"#643249"); r(45,20,hp,6,critical?red:"#28d5aa");
  r(45,20,hp,2,critical?gold:"#baffc4");
  for(let i=1;i<5;i++) r(45+i*20,20,1,6,ink);
  text(b,45,29,status,p.meter===100?gold:white);
  r(101,30,46,4,"#553450"); r(101,30,round(p.meter*.46),4,gold);
  if(p.shield) r(45,37,round(101*p.shield/540),2,ice);

  r(240-stage.length*3-8,7,stage.length*6+16,17,ink);
  text(b,240-stage.length*3,11,stage,gold);
  if(!survival) r(240-stage.length*3,21,round(stage.length*6*p.x/s.exit),1,ice);
  r(357,7,116,29,ink); r(471,7,2,29,gold);
  text(b,364,11,"SCORE",gold); text(b,421,11,String(s.score).padStart(7,"0"));
  text(b,364,23,survival?"DOWN":"TAPES",ice);
  text(b,433,23,survival?String(s.stats.kills):String(s.secrets).padStart(2,"0")+"/12");
  if(s.stats.combo>1) {
    const n=String(s.stats.combo);
    r(437-n.length*12,39,36+n.length*12,21,ink);
    r(437-n.length*12,39,2,21,red);
    ctx.save(); ctx.translate(442-n.length*12,42); ctx.scale(2,2);
    text(b,1,1,n,ink); text(b,0,0,n,gold);
    ctx.restore();
    text(b,444,47,"HITS");
  }
  if(boss) {
    const label=boss.name+" / "+boss.phase;
    const state=boss.guard?"GUARD":startup(boss)||active(boss.attack)?armour(boss)?"ARMOR":"DANGER":
      boss.down||boss.inv?"DOWN":boss.attack||boss.stun||boss.wait?"OPEN":"READY";
    r(71,251,338,16,ink); text(b,78,255,label,gold);
    r(149,256,202,5,"#61354c"); r(149,256,round(202*boss.hp/boss.maxHp),5,"#f94c5f");
    r(149,256,round(202*boss.hp/boss.maxHp),1,"#ffcfab");
    text(b,360,255,state,state==="OPEN"?ice:gold);
  }
  for(const o of [...s.enemies,...s.items.filter(o=>o.kind==="tape")]) {
    const x=px(o.x)-cam;
    if(x>=0&&x<480) continue;
    const left=x<0,y=px(o.y)-13,tape=o.kind==="tape";
    if(tape&&s.category!=="100") continue;
    const color=tape?gold:red;
    r(left?0:459,y-9,21,19,ink); arrow(b,left?15:464,y,left?-1:1,color);
    if(tape) tag(b,left?19:460,y-18,"TAPE",color);
  }
  if(!survival&&!s.enemies.length&&!s.ended) {
    const x=408+round(3*sin(s.time*.22));
    r(x,84,58,19,ink); text(b,x+6,90,px(s.exit)-cam<480?"EXIT":"GO",ice);
    arrow(b,x+36,92,1,ice);
  }
}

export function render(ctx,s,ghost=null,{shake=true,flashes=true}={}) {
  const b=brush(ctx),{rect:r}=b,cam=camera(s),t=s.time;
  const visible=(o,margin=54)=>px(o.x)>=cam-margin&&px(o.x)<=cam+480+margin;
  const bodies=[...s.enemies,s.p].filter(a=>visible(a,120));
  const things=s.items.filter(o=>!o.owner&&visible(o));
  const impact=shake&&s.hitstop?s.fx.find(f=>f.heavy&&["hit","break","ko"].includes(f.kind)&&f.age<5):null;
  ctx.save(); ctx.imageSmoothingEnabled=false;
  if(impact) {
    r(0,0,480,270,ink);
    ctx.translate((s.tick%2?1:-1)*round(s.hitstop*.65),s.tick%3-1);
  }
  scenery(b,cam,s.level,t,s.category!=="survival");
  ctx.translate(-cam,0);
  for(const z of s.zones) if(visible(z,px(z.w)/2)) hazard(b,z,t,flashes);
  for(const e of bodies) if(e!==s.p&&startup(e)) lane(b,e);
  if(s.gate!==s.exit&&s.gate-s.p.x<60*U) {
    for(let i=146;i<246;i+=8) r(px(s.gate)+8,i,2,4,red);
  }
  // The shared speedrun trace contains only the past ground track. Avoid
  // borrowing the live fighter's jumps, attacks, guard or damage state.
  if(ghost) actor(b,s,{kind:s.profile,x:ghost.x,y:ghost.y,z:0,face:1,grounded:true,hp:1},true);
  // Stable foot depth, including jumps and throws. Sorting never touches a
  // simulation collection. The player wins ties with a grabbed opponent.
  for(const o of [...things,...bodies].sort((a,b)=>a.y-b.y)) {
    const x=px(o.x),y=px(o.y);
    if(o.owner!==undefined) {
      r(x-11,y-2,22,4,"#100e2780"); prop(b,o.kind,x,y-px(o.z),t,o.flying);
    } else {
      r(x-18,y-2,36,5,"#100e27b0"); r(x-13,y-4,26,9,"#100e27a0");
      if(o===s.p) ring(b,x,y,19,5,ice,42);
      actor(b,s,o,false);
    }
  }
  for(const e of bodies) if(e!==s.p) cue(b,e);
  track(b,s.p,bodies);
  for(const f of s.fx) if(visible(f,92)) effect(b,f,flashes);
  ctx.restore();
  ctx.save(); hud(b,s,cam); ctx.restore();
}
