// Tempest pilot, mobile industry and breakable scenery. All articulated
// parts attach to snapshot rectangles. Decorations never create hitboxes.
import {text} from "../iron/render.js";
import {wheel} from "../kinetic/scenery.js";
import {glow,corners} from "../breach/scenery.js";
import {GROUND,U} from "./levels.js";
import {sample} from "./animation.js";
import {arc,tones} from "./effects.js";
import {gold,ice,ink,white,alert} from "./scenery.js";

const {round,floor,max,min,cos,sin,PI}=Math;
const dark="#24253f",steel="#697697",silver="#a2bdd0",rust="#aa4352",red="#ea4246";
const bone="#eef6f5",orange="#f88d34",marine="#217797";
const box=a=>[round(a.x/U),round(a.y/U),round(a.w/U),round(a.h/U)];
function shell({rect},x,y,w,h,body,rim,n=2) {
  rect(x,y+n,w,h-n*2,ink);
  rect(x+n,y,w-2*n,h,ink);
  rect(x+1,y+n,w-2,h-n*2,body);
  rect(x+n,y+1,w-2*n,h-2,body);
  rect(x+n,y+1,w-2*n,2,rim);
  rect(x+1,y+n,1,h-n*2,rim);
  rect(x+n,y+h-3,w-2*n,2,"#05092770");
}

function emitter(b,p,a) {
  const {rect,line,disc}=b,c=tones[p.weapon];
  const u=round(a.recoil),d=p.ax&&p.ay?Math.SQRT1_2:1;
  const dx=Math.abs(p.ax)*d,dy=p.ay*d;
  const x=(l,h)=>round((dx?0:7)+(l-u)*dx-h*dy);
  const y=(l,h)=>round((l-u)*dy+h*dx+a.swap);
  function beam(start,finish,side,width,color) {
    const offset=floor(width/2);
    line(x(start,side)-offset,y(start,side)-offset,x(finish,side)-offset,y(finish,side)-offset,color,width);
  }
  const heavy=p.weapon==="comet",energy=p.weapon==="halo";
  beam(4,18,0,heavy?9:7,ink);
  beam(4,16,0,5,steel);
  if(energy) {
    disc(x(13,0),y(13,0),6,ink);
    disc(x(13,0),y(13,0),4,c);
    disc(x(13,0),y(13,0),3,dark);
    for(const i of [-1,1]) beam(13,19,i*4,2,c);
  } else if(heavy) {
    beam(11,15,0,7,orange);
    beam(14,17,0,5,dark);
    beam(8,17,-3,1,white);
  } else {
    beam(4,10,0,5,marine);
    beam(5,12,-2,1,ice);
    beam(15,15,0,5,dark);
  }
  beam(8,18,0,1,c);
  // A cycling status strip is cosmetic. Readiness comes from cooldown.
  if(p.cooldown) beam(6,8,2,2,alert);
  else beam(6,8,2,2,c);
  disc(x(19,0),y(19,0),2,c);
  rect(x(19,0),y(19,0),1,1,white);
  for(const r of [25,29]) rect(x(r,0),y(r,0),1,1,c);
  beam(-1,8,3,5,ink);
  beam(-1,7,3,3,silver);
  beam(6,7,2,3,orange);
}

export function pilot(b,p,a,opts,ghost=false) {
  const {ctx,rect,line,disc}=b, [x,y,w,h]=box(p),{motion=1,flashes=false}=opts;
  const pose=sample(a,p,motion), flip=p.ax||p.face;
  const t=a.time*motion,boost=p.boost>0;
  if(p.grounded) rect(x-4,y+h-2,w+8,3,"#060c21aa");
  ctx.save();
  ctx.translate(round(x+w/2),y+h);
  ctx.scale(flip,1);
  if(a.name==="death"&&pose.dy>=16) {
    rect(-18,-2,41,2,ink);
    shell(b,-13,-8,20,8,steel,dark);
    shell(b,-20,-10,11,10,bone,silver);
    shell(b,-11,-13,12,12,orange,gold);
    rect(-18,-6,3,4,marine);
    rect(-16,-6,1,3,ice);
    rect(7,-6,9,4,steel);
    rect(11,-10,6,8,ink);
    rect(12,-8,4,5,orange);
    ctx.restore();
    return;
  }
  const body=boost?marine:orange,rim=boost?ice:gold;
  const step=Math.sign(p.vx)*flip||1;
  for(const d of [-1,1]) {
    const footX=d*step*pose.stride, footY=-(d<0?pose.up:pose.back);
    const kneeX=round(footX*.7)+3,kneeY=footY-6;
    line(-3,-15+pose.dy,kneeX-3,kneeY-2,ink,6);
    line(-2,-14+pose.dy,kneeX-2,kneeY-1,d<0?dark:steel,4);
    line(kneeX-2,kneeY-1,footX-2,footY-5,ink,5);
    rect(kneeX-1,kneeY,4,2,d<0?steel:rim);
    rect(footX-3,footY-5,7,5,ink);
    rect(footX-2,footY-4,4,3,d<0?steel:silver);
    rect(footX+1,footY-3,4,3,ink);
    rect(footX,footY-3,4,2,d<0?dark:body);
  }
  ctx.translate(pose.lean,-19+pose.dy);
  if(boost||p.dash) {
    for(let j=0;j<3;j++) {
      const n=round((10+j*3+4*sin(t+j))*motion);
      rect(-10-n,j*3-2,n,2,marine);
      rect(-9-n/2,j*3-2,n/2,1,ice);
    }
    glow(b,-10,1,20,ice);
  }
  // Trailing vermilion pennant on a split, white ceramic helmet.
  for(let j=0;j<8;j++) {
    const y=-5+round(sin(t/6+j*.66)*1.5)+floor(j/4);
    rect(-6-j*2,y,3,3,j<4?red:rust);
    rect(-6-j*2,y,3,1,orange);
  }
  shell(b,-10,-3,6,11,steel,silver);
  rect(-9,1,3,4,boost?ice:alert);
  shell(b,-7,-5,14,13,body,rim);
  rect(-5,3,10,3,ink);
  rect(0,4,3,1,white);
  rect(-3,-4,7,3,red);
  if(!ghost) emitter(b,p,pose);
  disc(-3,0,5,ink); disc(-3,0,4,body);
  rect(-5,-3,5,3,rim); rect(-4,-2,3,1,white);
  rect(-5,1,4,2,dark);
  if(boost) shell(b,-10,-6,9,9,marine,ice);
  shell(b,-6,-14,14,12,bone,white,3);
  rect(-5,-10,14,6,ink);
  rect(-4,-10,2,5,steel);
  rect(0,-9,8,3,marine);
  rect(1,-9,7,1,ice);
  rect(5,-9,2,2,white);
  rect(-4,-5,5,2,silver);
  rect(-6,-8,3,4,body);
  rect(0,-13,3,3,body);
  rect(-6,-12,2,2,bone);
  rect(-4,-14,6,1,white);
  rect(0,-7,6,1,ice);
  if(p.inv&&!ghost) {
    if(flashes&&a.hurt<6) glow(b,0,-3,24,alert,"be");
    corners(b,-12,-17,24,35,ice,4);
  }
  ctx.restore();
}

function lens(b,x,y,r,c) {
  const {disc,rect}=b;
  disc(x,y,r+2,ink); disc(x,y,r,c);
  rect(x-1,y-2,3,3,white);
  glow(b,x,y,r*3,c);
}

function scout(b,a,w,h,t) {
  const {rect,line,disc}=b;
  const c=a.windup?gold:alert;
  if(a.kind==="drone") {
    const spread=round(sin(t/6)*2);
    for(const d of [-1,1]) {
      shell(b,d*12-5,3+spread,10,11,steel,silver);
      rect(d*12-3,11+spread,6,5,orange);
      rect(d*12-1,12+spread,2,7,white);
      line(d*7,8,d*12,9+spread,dark,3);
    }
    shell(b,-10,3,20,15,rust,red);
    rect(-7,7,14,6,ink);
    lens(b,-2,10,3,c);
    rect(-6,15,12,3,dark);
  } else if(a.kind==="roller") {
    wheel(b,0,h-11,10,-t/12,ink,rust,dark,9);
    disc(0,h-11,7,dark);
    shell(b,-12,2,22,11,rust,red);
    rect(-9,6,11,5,ink);
    rect(-8,7,8,2,c);
    lens(b,0,h-10,3,c);
  } else if(a.kind==="sentry") {
    shell(b,-12,h-9,25,9,dark,steel);
    rect(-7,8,14,h-15,ink); rect(-4,9,8,h-17,steel);
    for(let i=0;i<3;i++) rect(-6,22+i*3,14,2,dark);
    shell(b,-10,3,21,18,rust,red);
    rect(-8,6,12,3,orange);
    rect(-7,10,13,7,ink);
    lens(b,-2,13,3,c);
    rect(7,0,2,6,ink); rect(7,0,2,2,c);
  } else {
    for(const d of [-1,1]) {
      const shift=round(sin(t/6)*3)*d;
      line(7*d-4,33,11*d+shift-5,h-10,ink,10);
      rect(11*d+shift-7,h-9,16,9,ink);
      rect(11*d+shift-6,h-8,13,5,steel);
      shell(b,11*d+shift-6,h-20,13,13,steel,silver);
    }
    shell(b,-18,9,36,31,dark,steel);
    for(const d of [-1,1]) {
      shell(b,d*16-6,10,13,24,rust,red);
      rect(d*16-4,16,9,4,orange);
    }
    shell(b,-12,1,24,17,steel,silver);
    rect(-9,6,18,7,ink);
    rect(-8,8,14,2,c);
    lens(b,-1,26,6,c);
    for(let i=0;i<3;i++) rect(-6+i*5,35,3,3,c);
  }
}

const shells={
  crusher:["#934332","#f49036",gold],convoy:["#35528d","#7c9bce","#ffa64a"],
  kiln:["#89223a","#ec533e","#fff093"],dynamo:["#493d87","#976bdb",ice],
  forge:["#347368","#85cd71","#e4ff82"],tempest:["#842550","#f33c68","#ffec8a"]
};
function tracks(b,w,h,c,t) {
  const {rect,disc,line}=b;
  shell(b,-w/2,h-31,w,30,steel,silver,5);
  shell(b,-w/2+3,h-25,w-6,23,dark,ink,6);
  for(let k=0;k<5;k++) {
    const x=round(-w/2+13+k*(w-26)/4);
    disc(x,h-13,9,ink);
    disc(x,h-13,7,steel);
    disc(x,h-13,5,dark);
    line(x-1,h-14,x-1+round(cos(t/11)*5),h-14+round(sin(t/11)*5),c,2);
  }
  for(let x=0;x<w-7;x+=9) rect(-w/2+x+4,h-29,6,2,c);
}
function engine(b,a,w,h,t,phaseAge,motion) {
  const {rect,line,disc}=b,[base,rim,c]=shells[a.kind];
  const rising=phaseAge<22?round(7*sin(phaseAge*PI/22)*motion):0;
  const open=(a.phase-1)*3+rising;
  const mid=round(h*.48);
  // Individually articulated supports establish six distinct silhouettes.
  switch(a.kind) {
    case "convoy": case "crusher":
      tracks(b,w,h,c,t);
      if(a.kind==="convoy") {
        for(let i=0;i<2;i++) {
          const u=8+i*22;
          rect(u,4,17,43,ink); rect(u+2,6,13,32,dark);
          for(let j=0;j<3;j++) rect(u+1,8+j*8,15,3,steel);
          rect(u+3,2,11,3,c);
        }
        shell(b,-59,21,109,50,base,rim,7);
        rect(-55,28,29,21,ink);
        for(let j=0;j<3;j++) rect(-52+9*j,31,7,13,marine);
        for(let i=0;i<8;i++) rect(-61-i,49+3*i,15+i,3,base);
        shell(b,25,38,32,21,steel,silver);
        for(let k=0;k<4;k++) rect(29+k*6,43,4,12,dark);
      } else {
        for(const d of [-1,1]) {
          const u=d*30;
          shell(b,u-14,8-open/2,28,59,base,rim,5);
          rect(u-9,14,19,21,dark);
          for(let j=0;j<4;j++) rect(u-7,18+j*4,15,2,c);
          wheel(b,u,55,17,t*d*.071,ink,steel,base);
          disc(u,55,7,c);
          disc(u,55,4,ink);
        }
        shell(b,-20,5,40,66,steel,silver,6);
        rect(-12,13,24,11,ink);
        rect(-10,16,21,4,c);
      }
      break;
    case "forge":
      for(const d of [-1,1]) {
        const shift=round(sin(t/11)*6)*d;
        shell(b,d*24-14,48,26,46,steel,silver,6);
        shell(b,d*21-17,h-17,35,17,base,rim,4);
        for(let j=0;j<3;j++) rect(d*24-9,67+j*4,18,2,dark);
        shell(b,d*37-13,17+shift,25,48,base,rim,6);
        shell(b,d*37-10,26+shift,20,14,dark,steel);
        rect(d*37-8,31+shift,16,3,c);
      }
      shell(b,-16,0,32,27,steel,silver);
      rect(-13,8,26,11,ink);
      rect(-9,11,18,4,c);
      shell(b,-34,21,68,44,dark,steel,5);
      break;
    case "kiln":
      shell(b,-46,h-19,92,18,dark,steel,6);
      for(const d of [-1,1]) {
        const u=d*25;
        shell(b,u-17,4,34,80,base,rim,4);
        rect(u-12,19,24,54,ink);
        for(let j=0;j<6;j++) {
          const y=23+j*8;
          rect(u-10,y,20,5,orange);
          rect(u-10,y,round(10+9*sin(t*.16+j)),5,c);
        }
        shell(b,u-21,7,42,10,steel,silver);
        shell(b,u-21,69,42,10,steel,silver);
      }
      break;
    case "dynamo": case "tempest": {
      const ultimate=a.kind==="tempest";
      for(let j=0;j<8;j++) {
        const r=j*PI/4+t/65;
        const x=round(cos(r)*(34+open/2)),y=round(mid+sin(r)*(h*.35+open/2));
        line(-2,mid-2,x-2,y-2,ink,6);
        line(-1,mid-1,x-1,y-1,rim,3);
        shell(b,x-11,y-11,23,23,base,rim,5);
        lens(b,x,y,4,c);
        if(ultimate) arc(b,x,y,0,mid,t/5,c);
      }
      if(ultimate) {
        for(const d of [-1,1]) {
          shell(b,-12,mid+d*55-9,24,19,dark,silver);
          rect(-7,mid+d*55-3,14,4,alert);
        }
        glow(b,0,mid,70,alert);
      }
      break;
    }
  }
  wheel(b,0,mid,24,-t*.026,ink,rim,dark,15);
  for(const d of [-1,1]) {
    shell(b,d*(22+open)-7,mid-15,14,31,base,rim,4);
    for(let j=0;j<4;j++) rect(d*(22+open)-4,mid-9+j*5,8,2,silver);
  }
  const hot=a.windup?white:a.guard?ice:c;
  lens(b,0,mid,16,base);
  disc(0,mid,13,ink);
  lens(b,0,mid,7+a.phase,hot);
  for(let j=0;j<a.phase;j++) rect(-7+5*j,mid+14,4,3,hot);
}

// Windup shows the committed centre line. Shorter spokes distinguish
// spreading attacks, high arcs and ground lanes from a single pulse.
function cue(b,a,u,v) {
  const {rect,line}=b;
  const ray=(dx,dy,length,start=v,color=gold)=>{
    const d=Math.hypot(dx,dy)||1;
    for(let j=10;j<=length;j+=9) {
      const x=u+dx*j/d,y=start+dy*j/d;
      line(x,y,x+dx*4/d,y+dy*4/d,ink,2);
      line(x,y,x+dx*4/d,y+dy*4/d,j%2?color:alert);
    }
  };
  ray(a.tx,a.ty,197);
  if(!a.boss) return;
  const {kind,tx,ty,face,phase}=a;
  if(["crusher","convoy","tempest"].includes(kind)) ray(face,0,202,GROUND-6);
  if(["convoy","forge","tempest"].includes(kind) || phase===3) {
    for(const k of [-1,1]) ray(tx*5-ty*k,ty*5+tx*k,102);
  }
  if(kind==="kiln"||kind==="tempest") {
    for(let i=0;i<=phase;i++) {
      const f=face*(2+i);
      for(let j=3;j<=30;j+=3) {
        const d=62/Math.hypot(f,5);
        rect(u+j*f*d/U,v+(j*(j+1)-j*5*d)/U,2,2,gold);
      }
    }
  }
  if(kind==="dynamo"||kind==="tempest"&&phase===3)
    for(const y of [-2,-1,1,2]) ray(face*3,y,80);
}
export function rival(b,a,t,{flashes=false,motion=1},phaseAge) {
  const {ctx,rect}=b,[x,y,w,h]=box(a);
  const u=x+round(w/2),v=y+round(h/2);
  ctx.save();
  ctx.translate(u,y);
  if(a.face>0) ctx.scale(-1,1);
  if(a.boss) engine(b,a,w,h,t*motion,phaseAge,motion);
  else scout(b,a,w,h,t*motion);
  ctx.restore();
  if(a.guard) {
    corners(b,x-3,y-3,w+6,h+6,ice,8);
    for(let j=4;j<h-4;j+=6) rect(x-3,y+j,2,4,ice);
  }
  if(a.flash>0) {
    corners(b,x-2,y-2,w+4,h+4,white,5);
    if(flashes) glow(b,u,v,w,white,"bd");
  }
  if(!a.active) return;
  if(a.windup) {
    cue(b,a,u,v);
    rect(u-6,y-15,13,12,ink); text(b,u-2,y-13,"!",gold);
    corners(b,x-2,y-2,w+4,h+4,alert,6);
  }
  if(!a.boss&&a.hp<a.maxHp) {
    rect(x,y-4,w,3,ink);
    rect(x+1,y-3,round((w-2)*a.hp/a.maxHp),1,alert);
  }
}

export function cover(b,a,t,{motion=1,flashes=false}) {
  const {rect,line,disc}=b,[x,y,w,h]=box(a);
  const mid=x+round(w/2);
  if(a.kind==="glass") {
    rect(x,y,w,h,ink);
    rect(x+1,y+1,w-2,h-2,marine);
    rect(x+3,y+1,w-6,h-2,"#41b7dc");
    for(let i=0;i<3;i++) line(x+1,y+18+i*6,x+w-3,y+4+i*6,ice,2);
    rect(x+2,y+2,1,h-5,ice);
    rect(x-1,y,w+2,3,silver);
    rect(x-1,y+h-4,w+2,4,dark);
  } else if(a.kind==="bridge") {
    rect(x,y,w,h,ink);
    rect(x,y,w,2,orange);
    for(let i=1;i<w-6;i+=8) {
      rect(x+i,y+2,7,5,"#905149");
      rect(x+i,y+2,6,2,gold);
      line(x+i+5,y+4,x+i+2,y+7,ink,2);
    }
  } else {
    shell(b,x,y,w,h,dark,steel);
    if(a.kind==="barrel") {
      rect(x+3,y+3,w-6,h-5,red);
      rect(x+5,y+3,3,h-6,orange);
      rect(x+w-6,y+3,3,h-6,rust);
      for(const j of [6,h-8]) rect(x+1,y+j,w-2,3,ink);
      rect(mid-5,y+10,11,12,ink);
      text(b,mid-2,y+12,"!",gold);
    } else if(a.kind==="crate") {
      rect(x+2,y+3,w-4,h-6,"#905335");
      rect(x+4,y+6,w-8,h-12,"#503047");
      for(const i of [0,1]) {
        const v=y+(i?h-6:4),end=y+(i?4:h-6);
        line(x+4,v,x+w-7,end,ink,4);
        line(x+4,v,x+w-7,end,orange,2);
      }
      rect(x+1,y+1,w-2,3,gold);
    } else if(a.kind==="motor") {
      glow(b,mid,y+h/2,34,ice,"84");
      rect(x-3,y-14,w+6,12,ink);
      text(b,mid-14,y-12,"MOTOR",ice);
      corners(b,x-2,y-2,w+4,h+4,ice,5);
      rect(x+4,y+5,w-8,h-9,marine);
      for(const i of [0,1,2]) rect(x+7+i*7,y+7,4,5,ice);
      wheel(b,mid,y+25,12,t*.1*motion,ink,steel,dark,9);
      disc(mid,y+25,4,ice);
      rect(x+6,y+h-8,w-12,4,ink);
      rect(x+9,y+h-7,w-18,2,ice);
    } else {
      rect(x+3,y+3,w-6,h-6,steel);
      rect(x+6,y+6,w-12,h-12,dark);
      const bulky=a.kind==="barricade";
      for(let j=0;j<h-21;j+=5) rect(x+8,y+8+j,w-16,2,bulky?rust:steel);
      for(const v of [4,h-12]) {
        rect(x+2,y+v,w-4,8,ink);
        for(let j=0;j<w-8;j+=7) line(x+4+j,y+v+5,x+7+j,y+v+1,gold,2);
      }
    }
  }
  if(a.hp<a.maxHp) {
    for(let j=0;j<ceilDamage(a);j++) {
      const v=y+round(h/2)+j*2;
      line(mid,v,mid+(j%2?-6:6),v-(j%3)*4,ink,2);
    }
    rect(x,y-4,w,3,ink); rect(x+1,y-3,(w-2)*a.hp/a.maxHp,1,gold);
  }
  if(a.flash) {
    corners(b,x-2,y-2,w+4,h+4,white);
    if(flashes) rect(x,y,w,h,"#fff7aa50");
  }
}
function ceilDamage(a) { return Math.ceil(4*(1-a.hp/a.maxHp)); }

export function wiring({rect},hazard,motor,t,motion=1) {
  const from=round((motor.x+motor.w/2)/U);
  const to=round((hazard.x+hazard.w/2)/U);
  const y=round((motor.y+motor.h)/U);
  const start=min(from,to),distance=Math.abs(to-from);
  rect(from-1,y,3,GROUND+10-y,ink);
  rect(from,y,1,GROUND+9-y,ice);
  rect(start,GROUND+8,distance,3,ink);
  rect(start,GROUND+9,distance,1,marine);
  for(let u=round(t*.65*motion)%28;u<distance;u+=28)
    rect(from+(from<to?u:-u),GROUND+9,4,1,ice);
  rect(to-1,GROUND,3,10,ink);
  rect(to,GROUND,1,10,ice);
}

export function hazard(b,a,t,{motion=1,flashes=false}) {
  const {rect,line}=b,[x,y,w,h]=box(a);
  const c=a.disabled?steel:a.warning?gold:a.active?alert:rust;
  rect(x,y+h-4,w,4,ink);
  for(let i=0;i<w-6;i+=7) rect(x+3+i,y+h-3,5,2,c);
  if(a.disabled) {
    rect(x+w/2-11,y+h-12,22,11,ink);
    text(b,x+w/2-8,y+h-10,"OFF",silver);
    return;
  }
  if(a.warning) {
    corners(b,x,y,w,h,gold,4);
    rect(x+w/2-6,y-12,12,13,ink);
    text(b,x+w/2-2,y-9,"!",gold);
  }
  if(a.kind==="press") {
    const v=a.active?y+h-13:y;
    for(const d of [-1,1]) {
      rect(x+w/2+d*8-3,y-6,7,v-y+9,ink);
      rect(x+w/2+d*8-2,y-5,4,v-y+7,steel);
      if(a.warning) {
        for(let j=17;j<h-4;j+=16) {
          const u=x+w/2+d*w*.23;
          line(u-4,y+j,u,y+j+3,gold,2);
          line(u,y+j+3,u+4,y+j,gold,2);
        }
      }
    }
    shell(b,x-1,v-3,w+2,13,dark,steel);
    for(let j=3;j<w-6;j+=7) line(x+j,v+6,x+j+4,v,c,2);
    if(a.active) rect(x,y,w,h,"#f638474c");
  } else if(a.active) {
    if(a.kind==="arc") {
      rect(x,y,w,h,"#a52cff50");
      for(let j=0;j<4;j++) arc(b,x,y+j*8,x+w,y+6+j*8,t*motion+j,ice);
    } else {
      rect(x,y+1,w,h,red);
      for(let j=0;j<w-3;j+=4) rect(x+j,y+1,5,4+sin(t*.14*motion+j)*3,gold);
      if(flashes) glow(b,x+w/2,y+6,w/2,orange);
    }
  }
}
export function prize(b,a,t,{motion=1}) {
  const {rect,disc}=b,[x,y,w,h]=box(a);
  const c=a.kind==="core"?gold:a.kind==="fuel"?ice:"#63fc91";
  const u=x+w/2,v=y+h/2+round(sin(t*.1)*2*motion);
  glow(b,u,v,18,c);
  if(a.kind==="core") {
    for(let j=-9;j<=9;j++) {
      const span=9-Math.abs(j);
      rect(u-span,v+j,span*2+1,1,ink);
      if(span>1) rect(u-span+1,v+j,span*2-1,1,c);
    }
    disc(u,v,4,ink); disc(u,v,2,white);
    corners(b,u-12,v-12,25,25,white);
  } else {
    shell(b,u-8,v-8,17,17,dark,c);
    if(a.kind==="med") { rect(u-1,v-5,3,10,c); rect(u-5,v-1,11,3,c); }
    else for(let i=-4;i<=4;i+=4) rect(u+i-1,v-4,3,9,c);
  }
}
export function bolt(b,a,t,{profile="enhanced",motion=1}) {
  const {rect,disc,line}=b,[x,y,w,h]=box(a);
  const u=x+w/2,v=y+h/2,c=tones[a.kind]||alert;
  const length=Math.hypot(a.vx,a.vy)||1,dx=a.vx/length,dy=a.vy/length;
  const radius=max(2,round(w/2));
  const tail=round(motion*(profile==="classic"?5:profile==="enhanced"?14:22));
  line(u,v,u-dx*tail,v-dy*tail,c+"89",3);
  line(u,v,u-dx*tail*.72,v-dy*tail*.72,white);
  if(a.kind==="halo") {
    for(let j=0;j<3;j++) {
      const phase=j*2*PI/3+t*.13*motion;
      arc(b,u,v,u+cos(phase)*radius*2,v+sin(phase)*radius*2,t*motion,c);
    }
  }
  if(profile!=="classic") glow(b,u,v,radius*3,c);
  disc(u,v,radius+2,ink); disc(u,v,radius,c);
  if(a.hostile) corners(b,u-radius-3,v-radius-3,2*radius+7,2*radius+7,alert,3);
  rect(u-1,v-1,3,3,white);
}
