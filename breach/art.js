// BREACH pixel figures. Centre points are display coordinates. A unit's
// movement, aim and weapon animation are three independent readouts.
import {text} from "../iron/render.js";
import {ink,white,aqua,gold,alert,amber,steel,box,middle,glow,corners,px} from "./scenery.js";

const {sin,cos,round,max,min,PI,hypot}=Math;
const rose="#ff80b2",rust="#a33f42",indigo="#45365d",blue="#2394b1",mint="#a3ffbf";
export const colors={
  ammo:rose,med:mint,card:gold,cell:aqua,log:"#aec2ff",relay:"#ce94ff",
  bench:amber,repair:mint,shield:"#57bcff",task:amber
};
function ring({rect},x,y,r,c,turn=0,count=32,size=1) {
  for(let i=0;i<count;i++) {
    const a=2*PI*i/count+turn;
    rect(x+r*cos(a),y+r*sin(a),size,size,c);
  }
}
function shadow({rect},x,y,r) {
  rect(x-r,y-1,r*2+1,4,"#050913b0");
  rect(x-r+2,y+3,r*2-3,2,"#06081188");
}

// Pearl EVA suit. The three lamps on the pack face away from the sight line.
export function operator(b,p,t,ghost=false) {
  const {rect,line,disc}=b,[x,y]=middle(p);
  const stride=(p.vx||p.vy)?round(2*sin(t/2.55)):0;
  const ax=p.ax,ay=p.ay,dx=ax*11/(hypot(ax,ay)||1),dy=ay*11/(hypot(ax,ay)||1);
  const hi=p.weapon==="prism"?rose:aqua;
  const Y=y-(stride===2?1:0);
  shadow(b,x,y+6,9);
  if(!ghost) {
    // Contrast veil keeps the suit legible on top of an active console.
    glow(b,x,y-2,24,"#030616","f4");
    glow(b,x+dx*3,y+dy*3,54,"#a0fcff","23");
    glow(b,x+dx*5,y+dy*5,39,"#a0fcff","22");
    if(p.dash) for(let i=-1;i<=1;i++) {
      line(x+i*4,y,x+i*4-p.dx*22,y-p.dy*22,aqua,2);
    }
    if(p.shield) ring(b,x,y,14,colors.shield,t/31,23);
    if(p.inv) corners(b,x-12,y-12,25,25,gold);
  }
  for(const k of [-1,1]) {
    const v=y+3+k*stride;
    rect(x+4*k-3,v,6,6,ink);
    rect(x+4*k-2,v+1,4,3,steel);
    rect(x+4*k-2,v+1,4,1,white);
  }
  rect(x-6,Y-6,13,12,ink);
  rect(x-5,Y-5,11,9,steel);
  rect(x-4,Y+2,9,3,indigo);
  rect(x-1,Y+3,3,2,amber);
  for(const k of [-1,1]) {
    const u=x+k*7;
    rect(u-3,Y-4,6,9,ink);
    rect(u-2,Y-3,4,5,rust);
    rect(u-2,Y-3,4,3,amber);
    rect(u-2,Y-3,3,1,white);
    rect(u-2,Y+2,4,1,steel);
  }
  const X=x-ax*5,V=Y-ay*5;
  rect(X-3,V-3,7,7,ink);
  for(let j=-1;j<=1;j++) rect(X-2+2*j,V-2,1,4,hi);
  function emitter() {
    line(x-2,Y-2,x+dx-2,Y+dy-2,ink,5);
    line(x-1,Y-1,x+dx-1,Y+dy-1,steel,3);
    line(x,Y-1,x+dx,Y+dy-1,white);
    disc(x+dx,Y+dy,2,ink);
    disc(x+dx,Y+dy,1,hi);
    if(!ghost && p.cooldown>4) {
      glow(b,x+dx,Y+dy,19,hi,"76");
      disc(x+dx,Y+dy,1,white);
    }
  }
  if(ay<=0) emitter();
  disc(x,Y-4,6,ink);
  disc(x,Y-5,5,steel);
  disc(x,Y-6,4,white);
  rect(x-1,Y-10,3,5,amber);
  rect(x-3,Y-11,6,1,white);
  rect(x-2,Y-10,1,3,white);
  if(ay>=0 || ax) {
    rect(x-4+ax,Y-6+ay,9,5,ink);
    rect(x-3+ax,Y-5+ay,7,3,blue);
    rect(x-3+ax,Y-5+ay,6,1,aqua);
    rect(x-2+ax,Y-5+ay,2,2,white);
    rect(x-2+ax,Y-2+ay,5,1,aqua);
  } else rect(x-3,Y-4,7,2,ink);
  if(ay>0) emitter();
  if(!ghost) {
    const a=x+2*dx,h=y+2*dy;
    for(const k of [-1,1]) {
      rect(a+k*4-1,h,3,1,hi);
      rect(a,h+k*4-1,1,3,hi);
    }
    if(p.upgrade) rect(x-1,Y+3,3,2,aqua);
  }
}

function warden(b,e,x,y,t,core) {
  const {line,disc,rect}=b;
  const lens=[null,amber,rose,alert][e.phase];
  // Four articulated struts and eight ring clamps surround the iris.
  for(const k of [-1,1]) for(const j of [-1,1]) {
    const x1=x+k*19,y1=y+j*10,x2=x+k*(18+sin(t/7+j)*3),y2=y+j*19;
    line(x+k*7-4,y+j*6-4,x1-4,y1-4,ink,9);
    line(x1-3,y1-3,x2-3,y2-3,ink,7);
    line(x1-2,y1-2,x2-2,y2-2,"#a5554a",4);
    disc(x1,y1,5,ink);
    disc(x1,y1,4,steel);
    disc(x1,y1,3,"#8d4258");
    disc(x1,y1,1,lens);
    rect(x2-2,y2-1,5,2,gold);
  }
  disc(x,y,18,ink);
  disc(x,y,16,"#963951");
  disc(x,y-2,15,steel);
  disc(x,y-1,14,indigo);
  for(let j=0;j<8;j++) {
    const a=t/51+PI*j/4,u=x+14*cos(a),v=y+14*sin(a);
    disc(u,v,4,ink);
    disc(u,v,3,"#ae6257");
    disc(u,v-1,2,lens);
    rect(u-1,v-2,2,1,white);
  }
  disc(x,y,11,ink);
  ring(b,x,y,9,lens,-t/11,15,2);
  disc(x,y,7,core);
  disc(x,y,5,lens);
  disc(x+2*e.ax,y+2*e.ay,3,ink);
  disc(x+2*e.ax,y+2*e.ay,1,white);
  glow(b,x,y,34,lens,"55");
  if(e.protected) {
    ring(b,x-1,y-1,27,aqua,t/33,48,2);
    ring(b,x,y,29,white,-t/45,24);
  }
}

function insect(b,e,x,y,t,core) {
  const {line,disc,rect}=b;
  const small=e.kind==="mite",r=small?4:7;
  for(const side of [-1,1]) for(let j=-1;j<=1;j++) {
    const u=x+side*r,v=y+j*(r-1),a=u+side*2,z=v+2*round(sin(t/3+j+side));
    line(u-side*3,v,a,z,ink,2);
    line(a,z,a-side,z+3,core);
  }
  disc(x,y,r,ink);
  disc(x,y-1,r-1,"#a02e61");
  disc(x,y-2,r-2,core);
  for(const k of [-1,1]) {
    line(x+2*k,y-2,x+k*(r-2),y-4,rose);
    if(!small) {
      line(x+3*k,y+2,x+4*k,y+7,ink,2);
      line(x+3*k,y+2,x+4*k,y+7,gold);
    }
  }
  rect(x-r+1,y-1,2*r-1,3,ink);
  rect(x-2,y,5,1,white);
  rect(x,y-1,1,3,gold);
}

function sentry(b,x,y,t,core) {
  const {rect,disc}=b;
  y+=round(sin(t/8)*2)-2;
  for(const k of [-1,1]) {
    const a=x+7*k;
    rect(a-3,y-7,7,14,ink);
    rect(a-2,y-6,5,11,"#735b88");
    rect(a-2,y-4,5,2,steel);
    rect(a-1,y+6,3,2+round(sin(t)*2),core);
    rect(a-2,y-6,5,1,white);
  }
  disc(x,y,8,ink);
  disc(x,y,7,steel);
  disc(x,y-1,6,"#dfcbce");
  disc(x,y,5,indigo);
  disc(x,y,3,core);
  disc(x+1,y-1,1,white);
}

function guard(b,x,y,t,core) {
  const {rect,line}=b;
  for(const k of [-1,1]) {
    const a=x+k*10;
    rect(a-4,y-10,8,23,ink);
    rect(a-3,y-9,6,20,"#83383d");
    for(let j=0;j<5;j++) rect(a-3,y-9+j*4+floorCycle(t,4),6,1,amber);
  }
  rect(x-10,y-11,21,20,ink);
  rect(x-9,y-10,19,16,"#b85a3d");
  rect(x-9,y-10,19,6,amber);
  rect(x-4,y-8,9,15,ink);
  for(const k of [-1,1]) {
    line(x+k*6,y-9,x+k*6,y+3,gold,2);
    rect(x+6*k-2,y+4,4,6,ink);
    rect(x+6*k-1,y+6,2,3,core);
  }
  rect(x-3,y-7,7,11,rust);
  rect(x-9,y-1,19,6,ink);
  rect(x-6,y,13,2,core);
  rect(x-2,y,5,2,white);
}
const floorCycle=(t,n)=>Math.floor(t/4)%n;

function spitter(b,x,y,t,core) {
  const {rect,disc,line}=b;
  for(let j=0;j<7;j++) {
    const a=t/19+2*PI*j/7;
    line(x,y,x+cos(a)*9,y+sin(a)*9,ink,3);
    line(x,y,x+cos(a)*9,y+sin(a)*9,"#bdd752");
  }
  disc(x,y,8,ink);
  disc(x,y,7,"#489a57");
  disc(x,y-1,6,"#afe644");
  disc(x,y-2,4,"#7c4774");
  rect(x-3,y-3,7,4,core);
  rect(x-2,y-3,4,1,white);
  rect(x-1,y+2,3,4,ink);
}

export function enemy(b,e,t,flashes) {
  const {rect,disc,line}=b,[x,y]=middle(e),r=px(e.w/2);
  const core=e.flash&&flashes?white:e.windup?gold:alert;
  shadow(b,x,y+r-1,r);
  if(e.windup) {
    glow(b,x,y,r*2+8,alert,"88");
    corners(b,x-r-3,y-r-3,2*r+7,2*r+7,gold);
    // Telegraph the locked ray, rather than the nearest visual octant.
    // Melee checks radial distance at impact, so it needs a full ring.
    if(["stalker","mite","guard"].includes(e.kind)) {
      ring(b,x,y,e.kind==="guard"?44:32,gold,0,42);
    } else {
      const ray=Math.atan2(e.ty,e.tx);
      function path(angle,c) {
        for(let j=r+6;j<r+65;j+=6) {
          const a=x+cos(angle)*j,v=y+sin(angle)*j;
          rect(a-1,v-1,3,3,ink);
          rect(a,v,2,2,c);
        }
      }
      if(e.kind==="warden" && e.phase>1) {
        for(let i=0;i<8;i+=e.phase===3?1:2) path(i*PI/4,alert);
      }
      path(ray,gold);
    }
    rect(x-4,y-r-11,9,9,ink);
    text(b,x-2,y-r-10,"!",gold);
  }
  switch(e.kind) {
    case "warden": warden(b,e,x,y,t,core); break;
    case "stalker": case "mite": insect(b,e,x,y,t,core); break;
    case "sentry": sentry(b,x,y,t,core); break;
    case "guard": guard(b,x,y,t,core); break;
    case "spitter": spitter(b,x,y,t,core); break;
  }
  if(e.hp<e.maxHp) {
    rect(x-r-1,y+r+2,2*r+2,4,ink);
    rect(x-r,y+r+3,max(1,round(2*r*e.hp/e.maxHp)),2,alert);
  }
  if(e.flash) {
    for(let j=0;j<5;j++) {
      const a=t/3+j*5,k=r+7-e.flash;
      line(x+cos(a)*k,y+sin(a)*k,x+cos(a)*(k+3),y+sin(a)*(k+3),gold);
    }
  }
}

// Warning rings contract until the director rechecks the reserved square.
export function warning(b,a,t) {
  const {rect,disc}=b,[x,y]=middle(a),r=px(a.w/2);
  const f=max(0,min(1,(a.due-t)/(a.due-a.reservedAt)));
  glow(b,x,y,r+28,alert,"99");
  disc(x,y,9,ink);
  disc(x,y,8,rust);
  corners(b,x-r,y-r,2*r+1,2*r+1,alert);
  ring(b,x-1,y-1,r+3+f*9,gold,t/38,18,2);
  text(b,x-2,y-4,"!",white);
  rect(x-5,y+5,round(10*f),1,white);
}
export function bolt(b,a) {
  const {line,disc}=b,[x,y]=middle(a);
  const c=a.hostile?alert:a.kind==="prism"?rose:aqua;
  const f=8/(hypot(a.vx,a.vy)||1);
  line(x,y,x-a.vx*f,y-a.vy*f,c+"99",2);
  glow(b,x,y,13,c,"76");
  disc(x,y,a.hostile?4:3,ink);
  disc(x,y,a.hostile?3:2,c);
  disc(x,y,1,a.hostile?gold:white);
}
export function hazard(b,a,t,flashes) {
  const {line,rect}=b,[x,y,w,h]=box(a);
  const c=a.active?alert:a.warning?gold:steel;
  rect(x,y,w,h,ink);
  for(let i=3;i<h-2;i+=6) rect(x+1,y+i,w-2,3,indigo);
  for(const k of [0,1]) {
    rect(x+k*(w-2),y,2,h,c);
    rect(x,y+k*(h-4),w,4,c);
  }
  if(a.active) {
    for(let j=0;j<2;j++) {
      let X=x+w/2;
      for(let i=0;i<h;i+=8) {
        const Y=x+w/2+sin((flashes?t/2:t/6)+i+j*13)*6;
        line(X,y+i,Y,y+i+8,j?white:alert,j?1:3);
        X=Y;
      }
    }
    glow(b,x+w/2,y+h/2,h*.66,alert);
  } else if(a.warning) for(let i=14;i<h-8;i+=17) text(b,x+7,y+i,"!",gold);
}

function station(b,a,t,x,y,c) {
  const {rect,disc,line}=b;
  shadow(b,x,y+11,14);
  rect(x-13,y-12,26,25,ink);
  rect(x-11,y-11,22,20,indigo);
  rect(x-8,y-10,16,16,ink);
  rect(x-9,y+8,18,3,steel);
  corners(b,x-12,y-11,24,24,c,6);
  for(let i=0;i<4;i++) rect(x-8+i*4,y+9,2,1,c);
  if(a.kind==="relay") {
    ring(b,x,y-2,7,c,t/27,12);
    disc(x,y-2,4,c);
    disc(x,y-2,2,white);
  } else if(a.kind==="bench") {
    for(let j=0;j<2;j++) for(const k of [-1,1]) line(x,y-8+j*5,x+k*4,y-4+j*5,c,2);
  } else {
    rect(x-2,y-8,4,12,c);
    rect(x-6,y-4,12,4,c);
  }
  const name=a.taken?"ON":a.kind==="relay"?"RELAY":a.kind==="repair"?"REPAIR":"AMP";
  rect(x-3*name.length-2,y-23,6*name.length+4,10,ink);
  text(b,x-3*name.length,y-21,name,c);
}
function consoleTask(b,a,t,x,y,c) {
  const {rect,disc,line}=b;
  shadow(b,x,y+9,12);
  if(a.label==="NEST") {
    for(let k=0;k<8;k++) {
      const d=k*PI/4;
      const u=x+8*cos(d),v=y+8*sin(d);
      line(u,v,u+5*cos(d+.7),v+5*sin(d+.7),rust,2);
      disc(u,v,4,ink);
      disc(u,v,3,"#c74866");
      disc(u-1,v-1,1,rose);
    }
    disc(x,y,8,"#792642");
    disc(x,y,6+round(sin(t/13)),c);
    disc(x-2,y-2,2,white);
  } else {
    rect(x-11,y-11,22,22,ink);
    rect(x-10,y-10,20,18,"#475266");
    rect(x-8,y-8,16,10,ink);
    for(let k=0;k<4;k++) {
      const h=a.enabled&&!a.taken?2+floorCycle(t+k*10,6):2;
      rect(x-7+k*4,y+1-h,2,h,c);
    }
    rect(x-7,y+4,6,2,c);
    rect(x+1,y+4,6,2,c);
    corners(b,x-11,y-11,22,22,c,4);
  }
  if(!a.taken) {
    rect(x-3*a.label.length-2,y-24,6*a.label.length+4,10,ink);
    text(b,x-3*a.label.length,y-22,a.label,c);
    if(a.hold>0 || a.label==="NEST") {
      const progress=a.label==="NEST"?a.hp/35:a.hold/45;
      rect(x-13,y+13,26,4,ink);
      rect(x-12,y+14,round(24*progress),2,a.label==="NEST"?alert:aqua);
    }
  }
}
export function object(b,a,t,target) {
  const task=a.kind==="task";
  if(a.taken && a.kind!=="relay" && (!task || a.label==="NEST")) return;
  const {rect,line,disc}=b,[x,y]=middle(a);
  const c=task&&(a.taken||a.enabled===false)?steel:a.taken?aqua:colors[a.kind];
  glow(b,x,y,27,c,"4a");
  if(a.id===target) corners(b,x-16,y-16,33,33,gold,6);
  if(task) return consoleTask(b,a,t,x,y,c);
  if(["relay","repair","bench"].includes(a.kind)) return station(b,a,t,x,y,c);
  const v=y-2+round(1.5*sin(t/14+x));
  shadow(b,x,y+5,7);
  rect(x-7,v-7,15,14,ink);
  rect(x-6,v-6,13,12,c);
  rect(x-5,v-5,11,10,ink);
  rect(x-4,v-6,6,1,white);
  switch(a.kind) {
    case "cell":
      line(x+1,v-4,x-2,v,c,2);
      line(x-2,v,x+1,v,c,2);
      line(x+1,v,x-2,v+3,c,2);
      break;
    case "ammo":
      for(let j=-1;j<=1;j++) rect(x+3*j-1,v-3,2,6,c);
      break;
    case "med":
      rect(x-1,v-4,3,8,c);
      rect(x-4,v-1,9,3,c);
      break;
    case "log":
      for(let j=-1;j<=1;j++) rect(x-3,v+j*3,7-2*Number(j===1),1,c);
      break;
    case "card":
      disc(x-2,v,2,c);
      rect(x-1,v,6,1,c);
      rect(x+3,v,1,3,c);
      break;
    case "shield":
      rect(x-3,v-4,7,5,c);
      disc(x,v+1,2,c);
      break;
  }
}
export function airlock(b,a,t) {
  const {rect,disc}=b,[x,y]=middle(a),c=a.open?aqua:"#65738b";
  rect(x-20,y-18,40,36,ink);
  corners(b,x-19,y-17,38,34,c,8);
  disc(x,y,16,indigo);
  disc(x,y,13,ink);
  ring(b,x-1,y-1,15,c,a.open?t/18:0,16,2);
  if(a.open) {
    glow(b,x,y,38,aqua);
    rect(x-15,y-27,30,11,ink);
    text(b,x-11,y-25,"EXIT",aqua);
    for(let i=0;i<3;i++) rect(x-6+i*3,y-1,13-6*i,1,aqua);
  } else {
    // The operator may be standing on the hatch during a fight.
    rect(x-11,y-3,23,6,"#25273f");
    rect(x-11,y-1,23,2,ink);
  }
}
