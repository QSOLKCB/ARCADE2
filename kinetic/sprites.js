import {mod} from "../iron/art.js";
import {text} from "../iron/render.js";
import {U} from "./levels.js";
import {wheel} from "./scenery.js";

const {sin,cos,round,floor,abs,min,max} = Math;
export const ink="#0c1122",mint="#44ffd2",brass="#ffbb45",alarm="#ff464d",ivory="#fffbcf";
const shade="#28324a",steel="#647494",chrome="#b0d2d9",rust="#9a492f",amber="#f8752e",cyan="#62eaff";
export const px=v=>round(v/U);

function frame({rect:r},x,y,w,h,color,edge=ink) {
  r(x,y,w,h,edge); r(x+1,y+1,w-2,h-2,color);
}

export function battery(b,x,y) {
  const {rect:r}=b;
  frame(b,x+1,y+1,12,13,chrome); r(x+5,y,4,2,ink);
  r(x+2,y+4,10,7,"#126598"); r(x+3,y+4,8,6,cyan);
  r(x+7,y+3,2,3,ivory); r(x+5,y+6,4,2,ivory); r(x+5,y+8,2,3,ivory);
}

// A short boiler suit with a loose red scarf, enamel boots and a brass
// riveted helmet. Hands follow the cargo, push and free-running poses.
export function operator(b,p,t,carry,push,ghost=false) {
  const {ctx,rect:r}=b;
  const phase=t*(abs(p.vx)>90 ? .49 : .32);
  const stride=p.grounded && p.vx ? sin(phase) : 0;
  const bob=abs(stride)>.74?1:0;
  ctx.save();
  ctx.translate(px(p.x)+7,px(p.y)+24);
  ctx.scale(p.facing,1);
  if(ghost) ctx.globalAlpha=.4;
  if(p.grounded && p.vx && !ghost) {
    for(let j=0;j<4;j++) {
      const k=mod(t+7*j,19);
      r(-5-k,-2-k*.19,4-k/6,1,"#fcecb9a1");
    }
  }
  for(const d of [-1,1]) {
    const x=p.grounded?round((2+stride*4)*d):d*4;
    const y=p.grounded?min(0,p.vx ? d*round(cos(phase)*3) : 0):d>0?-1:-4;
    frame(b,x-2,-8,5,7+y,steel); frame(b,x-2,-4+y,6,4,amber);
    r(x-1,y-3,2,1,brass);
  }
  ctx.translate(0,bob);
  frame(b,-5,-14,10,9,"#207794"); r(-2,-13,4,5,cyan); r(-4,-8,8,2,ink); r(-1,-8,3,2,brass);
  frame(b,-7,-13,5,7,rust); r(-6,-12,2,3,chrome);
  for(let j=0;j<10;j++) r(-6-j,-14+sin(t*.16-j/3)*2,1,3,j%5?"#fa302d":"#fe794a");
  r(-5,-14,10,3,alarm); r(-4,-14,8,1,"#ff9963");
  r(-5,-24,10,12,ink); r(-7,-21,14,7,ink); r(-6,-22,12,9,ink);
  r(-5,-21,11,5,amber); r(-4,-23,8,6,brass); r(-6,-20,4,4,brass);
  r(-3,-23,4,1,ivory); r(-5,-22,3,2,ivory); r(3,-22,2,4,amber);
  r(-4,-19,12,6,ink); r(-2,-18,8,4,"#195575"); r(-2,-18,7,1,chrome);
  if(ghost || t%161>=6) {
    r(0,-17,2,3,mint); r(4,-17,1,3,mint); r(0,-17,2,1,ivory); r(4,-17,1,1,ivory);
  }
  frame(b,-7,-18,5,6,rust); r(-6,-17,3,2,brass); r(-5,-16,1,2,ivory);
  if(carry) battery(b,0,-36);
  for(const d of [1,-1]) {
    const x=carry?7+d*6:push?6:round(d*(5-stride*2));
    const y=carry?-23:push?-10+d*2:p.grounded?-9+round(stride*2*d):-13+d*2;
    b.line(d*3-1,-12,x-1,y,ink,4);
    b.line(d*3,-11,x,y+1,"#4593bc",2);
    frame(b,x-2,y,5,5,amber); r(x-1,y+1,3,2,brass);
  }
  ctx.restore();
}

export function cargo(b,x,y,metal) {
  const {rect:r,line}=b;
  const [mid,light,low]=metal?[steel,chrome,shade]:["#c16a31","#ffd376","#743229"];
  frame(b,x,y,22,22,mid);
  r(x+1,y+1,19,1,light); r(x+1,y+2,1,18,light);
  frame(b,x+3,y+3,16,16,low);
  for(let j=0;j<4;j++) r(x+4+4*j,y+4,2,14,mid);
  if(metal) {
    r(x+6,y+6,10,10,ink);
    r(x+7,y+8,8,7,cyan); r(x+9,y+7,4,6,ink);
    r(x+7,y+7,2,3,ivory); r(x+13,y+7,2,3,ivory);
  } else {
    for(let j=0;j<2;j++) {
      line(x+3,y+2+15*j,x+17,y+17-15*j,mid,3);
      line(x+3,y+2+15*j,x+17,y+17-15*j,light);
    }
  }
  for(const u of [2,18]) for(const v of [2,18]) {
    r(x+u,y+v,2,2,ink); r(x+u,y+v,1,1,ivory);
  }
}

const materials=[
  ["#174253","#266465","#8ad660"],
  ["#462838","#88504a","#e4844c"],
  ["#2c224c","#684792","#e796ff"],
  ["#123255","#215681","#5ddeeb"],
  ["#411b46","#893662","#ff77b5"],
  ["#432139","#953d3f","#ff974e"]
];

export function tile(b,{x,y,w,h,kind,broken},n,left) {
  if(broken) return;
  const {rect:r,line}=b;
  const [mid,light,cap]=materials[n];
  if(kind==="barrier") {
    frame(b,x,y,w,h,"#b35438");
    for(let j=0;j<h;j+=16) {
      r(x+1,y+j+1,w-2,3,brass); r(x+1,y+j+14,w-2,2,rust);
      line(x+5,y+j,x+11,y+j+9,ink,2); line(x+11,y+j+9,x+5,y+j+16,ink,2);
      line(x+11,y+j+9,x+14,y+j+6,ink);
    }
    r(x,y+65,w,13,ink);
    for(const X of [x+2,x+8]) {
      line(X,y+67,X+4,y+71,brass,2); line(X,y+75,X+4,y+71,brass,2);
    }
    return;
  }
  if(kind==="ledge") {
    frame(b,x,y,w,h,shade); r(x+1,y+1,w-2,2,chrome);
    for(let j=3;j<w-6;j+=9) r(x+j,y+5,5,2,brass);
    return;
  }
  if(kind==="ice") {
    frame(b,x,y,w,h,"#4f8eb6");
    for(let j=3;j<w-h;j+=14) line(x+j,y+h-2,x+j+h-4,y+2,"#72dcf0",3);
    r(x,y,w,4,ivory); r(x+1,y+4,w-2,3,cyan);
    return;
  }
  frame(b,x,y,w,h,mid);
  r(x+1,y+1,w-2,3,cap); r(x+1,y+1,w-2,1,ivory); r(x+1,y+4,w-2,3,light);
  for(let j=max(0,floor((left-x)/32));j*32<min(w,left+480-x);j++) {
    const X=x+j*32,W=min(32,w-32*j);
    for(let k=8;k<h-4;k+=26) {
      const Y=y+k, H=min(24,h-k-1);
      frame(b,X+1,Y,W-2,H,shade);
      r(X+2,Y+1,W-4,2,light); r(X+3,Y+2,2,2,chrome); r(X+W-6,Y+2,2,2,chrome);
      if(H>14 && W>=20 && (j+floor(k/26))%4===2) {
        r(X+4,Y+5,W-8,H-8,mid);
        line(X+5,Y+6,X+W-8,Y+H-6,light,2);
        line(X+W-8,Y+6,X+5,Y+H-6,light,2);
        frame(b,X+W/2-3,Y+H/2-2,6,6,steel);
      } else if(H>14) {
        for(let i=7;i<W-6;i+=4) r(X+i,Y+5,2,H-9,ink);
        r(X+5,Y+H-3,W-10,1,light);
      }
    }
    if(n===0) {
      for(let k=1;k<W-3;k+=4) r(X+k,y+3,4,(j*3+k)%7,"#47924f");
      if(j%3 && W>12) {
        r(X+6,y,1,-5,"#519a55"); r(X+4,y-6,5,3,"#fb9076"); r(X+6,y-6,2,2,ivory);
      }
    }
  }
}

export function pickup(b,x,y,t) {
  const {rect:r}=b;
  y+=round(2*sin(t/20));
  r(x-3,y-3,24,24,"#69f4ff50"); frame(b,x,y,18,18,"#1964c1",ivory);
  for(let k=4;k<18;k+=5) { r(x+1,y+k,16,1,"#42a1c6"); r(x+k,y+1,1,16,"#42a1c6"); }
  r(x+3,y+4,4,10,cyan); r(x+10,y+4,4,10,cyan); r(x+7,y+8,4,3,ivory);
  r(x+3,y+1,12,2,chrome); r(x+3,y+15,12,2,chrome);
  const X=x+mod(t/3,30)-6,Y=y-5+3*cos(t*.32);
  r(X-2,Y,5,1,ivory); r(X,Y-2,1,5,ivory);
}

export function arch(b,x,y,t) {
  const {rect:r,disc,line}=b;
  disc(x+16,y+14,16,ink); r(x,y+14,32,28,ink);
  disc(x+16,y+14,13,mint); r(x+3,y+14,26,28,mint);
  disc(x+16,y+14,11,"#16516b"); r(x+5,y+14,22,28,"#16516b");
  for(let j=0;j<6;j++) r(x+6,y+7+mod(j*6-t/6,34),20,1,"#42faba7a");
  for(let j=0;j<2;j++) {
    line(x+9+j*7,y+17,x+15+j*7,y+23,ivory,2);
    line(x+9+j*7,y+29,x+15+j*7,y+23,ivory,2);
  }
  text(b,x+5,y+5,"EXIT",ivory);
}

export function machine(b,m,t) {
  const {rect:r,disc,line}=b;
  const {x,y,w,h,on,kind}=m;
  const X=x+w/2,Y=y+h,c=on?mint:brass;
  switch(kind) {
    case "plate":
      frame(b,x,y+1,w,6,rust);
      for(let k=3;k<w-5;k+=7) r(x+k,y+3,4,2,c);
      r(x+3,y+(on?1:-2),w-6,3,c); r(x+4,y+(on?1:-2),w-8,1,ivory);
      for(let k=0;k<m.load;k++) r(X-3*m.load+k*6,Y+3,4,2,k<m.weight?mint:brass);
      break;
    case "switch":
      frame(b,x,Y-11,w,11,steel); frame(b,x+3,Y-8,w-6,6,c);
      line(X-2,Y-10,X+(on?5:-7),Y-21,ink,5);
      line(X-1,Y-10,X+(on?6:-6),Y-20,chrome,2);
      disc(X+(on?6:-6),Y-21,5,ink); disc(X+(on?6:-6),Y-21,4,c);
      r(X+(on?4:-8),Y-24,3,2,ivory);
      break;
    case "socket":
      frame(b,x,y,w,h,chrome); frame(b,x+2,y+3,16,15,on?cyan:shade);
      if(on) battery(b,x+3,y+2);
      else { r(X-4,y+9,8,2,cyan); r(X-1,y+6,2,8,cyan); }
      r(x+2,Y-5,w-4,4,ink); r(x+4,Y-4,w-8,2,c);
      break;
    case "station":
      frame(b,x+3,y+9,w-6,h-9,steel); frame(b,x+1,Y-6,w-2,6,shade);
      disc(X,y+10,11,ink); disc(X,y+10,9,c); disc(X,y+10,7,ink);
      r(X-4,y+5,2,11,ivory); r(X-2,y+5,6,5,c); r(X+3,y+6,2,5,c);
      r(X-4,Y-7,8,2,c);
      break;
    case "gate": case "door":
      if(!on) {
        frame(b,x,y,w,h,steel);
        for(let j=y+1;j<Y-13;j+=14) {
          frame(b,x+1,j,w-2,14,shade);
          r(x+2,j+1,w-4,2,chrome); r(x+6,j+6,6,2,steel);
        }
        r(x+2,Y-9,14,8,ink);
        for(let j=1;j<13;j+=5) line(x+2+j,Y-8,x+j-1,Y-4,brass,2);
      } else {
        r(x+4,y,10,h,"#1a232777");
        for(let j=y;j<Y;j+=18) r(X-1,j,2,7,"#40ffc755");
      }
      for(const u of [y+3,Y-51]) {
        frame(b,x-3,u,w+6,16,shade); frame(b,x-1,u+2,w+2,12,c);
        if(!on) r(X-5,u+7,10,2,ink);
        else { line(X-5,u+7,X-1,u+10,ink,2); line(X-1,u+10,X+4,u+4,ink,2); }
      }
      if(m.duration) {
        frame(b,x-10,Y-70,w+20,19,shade);
        text(b,x-5,Y-67,m.remaining?"T "+Math.ceil(m.remaining/60):m.blocked?"HOLD":"TIMER",c);
        r(x-7,Y-57,32,3,ink); r(x-7,Y-57,32*m.remaining/m.duration,3,c);
      }
      break;
    case "spring":
      frame(b,x,y+2,w,10,shade);
      for(let j=0;j<6;j++) line(x+1+j*7,y+(j%2?9:3),x+8+j*7,y+(j%2?3:9),c,2);
      frame(b,x-1,y-1,w+2,5,c);
      for(let j=0;j<2;j++) {
        const v=y-8-6*j-round(2*sin(t/12));
        line(X-5,v,X,v-4,c,2); line(X,v-4,X+5,v,c,2);
      }
      break;
    case "belt":
      frame(b,x,y,w,h+5,shade); r(x+2,y+1,w-4,1,chrome);
      for(let j=0;j<w-12;j+=14) {
        const u=x+mod(j+floor(t*m.speed/U),w-10)+3,d=Math.sign(m.speed);
        if(d) { line(u,y+2,u+3*d,y+5,c,2); line(u+3*d,y+5,u,y+8,c,2); }
        else r(u,y+4,4,2,steel);
      }
      break;
    case "piston": case "bridge": case "lift": case "scale":
      frame(b,x,y,w,h,steel);
      r(x+1,y+1,w-2,3,chrome); r(x+1,y+1,w-2,1,ivory);
      for(let k=3;k<w-7;k+=8) line(x+k,y+9,x+k+3,y+5,ink,3);
      frame(b,X-12,y+4,24,8,m.blocked?alarm:c);
      if(kind==="scale") text(b,X-5,y+4,"KG",ink);
      break;
    case "rotor":
      frame(b,x,y,w,h,"#951d4355","#ff464d80");
      wheel(b,X,y+h/2,12,t/13,alarm,ivory,ink,10);
      break;
    case "arc":
      frame(b,x,Y-6,w,6,shade); frame(b,x,y,w,6,shade);
      for(const u of [y+2,Y-4]) r(x+3,u,w-6,2,on?alarm:m.warning?brass:mint);
      r(x,y+5,w,h-10,on?"#fa113b80":m.warning?"#ffa81250":"#44ffcd22");
      if(on) for(let j=0;j<9;j++) {
        const pos=k=>X+round(sin(k*9.7+floor(t/3))*8);
        line(pos(j),y+4+8*j,pos(j+1),y+12+8*j,ivory,2);
      }
      if(m.warning || on) {
        frame(b,X-6,y-15,13,14,on?alarm:brass); text(b,X-2,y-12,"!",ink);
      }
      break;
  }
}
