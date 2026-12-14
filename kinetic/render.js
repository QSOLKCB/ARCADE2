// All animation follows the stage clock. Project disposable view records to
// whole pixels, including both edges of a moving support at the same offset.
import {brush,mod} from "../iron/art.js";
import {scenery} from "./scenery.js";
import {alarm,arch,battery,brass,cargo,ink,ivory,machine,mint,operator,pickup,px,tile} from "./sprites.js";

const {round,min,max,sin,abs,sign}=Math;
const pixels=a=>({...a,x:px(a.x),y:px(a.y),w:px(a.w),h:px(a.h)});
const steel="#536888";
const camera=s=>max(0,min(px(s.width)-480,px(s.p.x)-201));

function rail({rect:r},m) {
  const {x,y,w,h,on,kind}=m;
  const X=px(m.x0),Y=px(m.y0),d=px(m.range);
  if(kind==="bridge") {
    r(X,Y+3,w+d,5,ink);
    r(X,Y+4,w+d,1,steel);
    for(let k=0;k<w+d;k+=12) r(X+k,Y+5,3,2,on?mint:steel);
    return;
  }
  if(kind==="piston") {
    r(x+10,y+h,w-20,Y-y,ink);
    r(x+13,y+h,w-26,Y-y,steel);
    r(x+16,y+h,5,Y-y,"#a0bcdb");
    r(X+5,Y,w-10,5,ink);
    r(X+10,Y+1,w-20,2,brass);
  }
  for(const u of [X+6,X+w-12]) {
    r(u,Y-d,6,d+h,ink); r(u+1,Y-d,2,d+h,steel);
    for(let k=2;k<d;k+=12) r(u+3,Y-k+4,2,4,on?mint:steel);
  }
}

function field({rect:r,line,disc},m,t) {
  const {x,y,w,h,on,kind}=m;
  if(kind==="water") {
    if(m.invert) {
      const X=x+w/2;
      r(X-11,y+h-10,22,10,ink);
      for(let j=-8;j<10;j+=4) r(X+j,y+h-8,2,6,on?steel:mint);
    }
    if(!on) return;
    r(x,y,w,h,"#1ea3f364");
    r(x,y+3,w,4,"#17d6de8c");
    for(const u of [x,x+w-2]) r(u,y+2,2,h-2,"#69e5ff9c");
    for(let j=0;j<w;j+=4) r(x+j,y+sin(t/11+j/12),4,2,"#b5fffc");
    for(let j=0;j<w/9;j++) {
      const X=x+mod(j*83,w-5),Y=y+mod(j*47-t*.48,h);
      r(X,Y,2,2,"#ddffffa8"); r(X+2,Y-2,1,1,"#ddffffa8");
    }
    return;
  }
  if(kind==="magnet") {
    r(x+w-31,y+3,30,h-6,ink);
    r(x+w-29,y+5,24,h-10,alarm);
    r(x+w-31,y+16,20,h-32,ink);
    for(const v of [y+5,y+h-16]) r(x+w-29,v,10,11,ivory);
    if(on) {
      r(x,y,w,h,"#c747ed25");
      for(let j=0;j<20;j++) {
        const u=x+mod(j*43+t*2,w-40),v=y+mod(j*23,h-5);
        r(u,v,13,1,"#ff97e3"); r(u+13,v-1,2,3,ivory);
      }
    }
  }
  if(kind==="fan") {
    r(x,y+h-7,w,9,ink);
    for(let j=0;j<3;j++) {
      const X=x+round(w*(j+.5)/3),Y=y+h-4;
      disc(X,Y,8,steel); disc(X,Y,7,ink);
      const a=on?t*.31:0;
      for(let k=0;k<3;k++) line(X,Y,X+6*sin(a+k*2.1),Y+6*Math.cos(a+k*2.1),on?mint:brass,2);
    }
    if(on) {
      r(x,y,w,h,"#3df5cf1c");
      for(let j=0;j<16;j++) {
        const u=x+mod(j*17,w-7),v=y+mod(j*37-t*2,h-24);
        r(u+2,v,1,12,"#a3fff586"); line(u,v+2,u+2,v,mint); line(u+2,v,u+4,v+2,mint);
      }
    }
  }
}

// Lay each input wire on a different bus height. The travelling highlight
// shows the source state even while a second input keeps the output closed.
function wire({rect:r},src,dst,track,t) {
  const x=src.x+round(src.w/2),y=src.y+round(src.h/2);
  const X=dst.x+round(dst.w/2),Y=dst.y+dst.h-3;
  const route=max(12,min(y,Y)-32-10*track);
  function path(width,color) {
    const l=(width-1)/2;
    r(x-l,route,width,y-route,color); r(min(x,X)-l,route-l,abs(x-X)+width,width,color);
    r(X-l,route,width,Y-route,color);
  }
  path(3,ink); path(1,src.on?mint:"#ba7845");
  for(let k=mod(src.on?t:0,24);k<abs(x-X);k+=24) {
    r(x+sign(X-x)*k,route-1,3,3,src.on?ivory:brass);
  }
}

function map({rect:r},s,timed) {
  const x=v=>8+round(180*v/s.width),y=v=>6+round(px(v)*.12);
  r(5,4,186,38,"#070c1bea");
  for(const a of s.solids) if(!a.broken) r(x(a.x),y(a.y),max(1,x(a.w)-8),2,steel);
  for(const m of s.machines) {
    if(timed && m.kind==="station") continue;
    const hazard=["arc","rotor"].includes(m.kind);
    r(x(m.x),y(m.y),max(2,x(m.w)-8),max(2,y(m.h)-6),hazard?alarm:m.on?mint:brass);
  }
  const mark=(a,color)=>r(x(a.x)-1,y(a.y)-1,4,4,color);
  if(!s.blueprint.taken) mark(s.blueprint,"#4fdfff");
  mark(s.exit,mint); mark(s.p,ivory);
}

export function render(ctx,s,ghost=null,{map:showMap=false}={}) {
  const b=brush(ctx),t=s.localTick,left=camera(s);
  const visible=a=>a.x+a.w>=left-24 && a.x<=left+504;
  const timed=s.category==="any" || s.category==="100";
  const machines=s.machines.filter(m=>!timed || m.kind!=="station").map(pixels);
  scenery(b,s.level,left,t);
  ctx.save();
  ctx.translate(-left,0);
  for(const m of machines) {
    if(m.range) rail(b,m);
    if(visible(m)) field(b,m,t);
  }
  for(const a of s.solids.map(pixels)) if(visible(a)) tile(b,a,s.level,left);
  arch(b,px(s.exit.x),px(s.exit.y),t);
  for(const m of machines) {
    for(const [index,id] of m.links.entries()) {
      const input=machines.find(a=>a.id===id);
      wire(b,m.inhibit===id ? {...input,on:!input.on} : input,m,index,t);
    }
  }
  for(const m of machines) if(visible(m)) machine(b,m,t);
  for(const a of s.crates) cargo(b,px(a.x),px(a.y),a.metal);
  for(const a of s.cells) if(a.owner==="world") battery(b,px(a.x),px(a.y)-round(1+sin(t/18)));
  if(!s.blueprint.taken) pickup(b,px(s.blueprint.x),px(s.blueprint.y),t);
  if(ghost) operator(b,{...ghost,grounded:true,facing:1},t,false,false,true);
  operator(b,s.p,t,s.cells.some(a=>a.owner==="hand"),s.pushing);
  ctx.restore();
  if(showMap) map(b,s,timed);
}
