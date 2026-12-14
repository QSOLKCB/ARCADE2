// Original pixel scenery, shared editor/playtest projections. Only the
// disposable display records below are rounded to whole pixels.
import {brush,mod} from "../iron/art.js";
import {battery,cargo,operator,machine,pickup,ink,ivory,brass,mint,alarm} from "../kinetic/sprites.js";
import {U} from "../kinetic/levels.js";
import {wheel} from "../kinetic/scenery.js";

const {round,floor,max,min,abs,sin,cos}=Math;
const chrome="#b5cbea",pink="#ee84f7",blue="#4ad7ff";
function mix(a,b,f) {
  const bytes=s=>parseInt(s.slice(1),16);
  const channel=i=>((bytes(a)>>i&255)*(1-f)+(bytes(b)>>i&255)*f);
  return "#"+[16,8,0].map(i=>round(channel(i)).toString(16).padStart(2,"0")).join("");
}

// Repeated depth layers use absolute level coordinates, so panning, selection
// and zooming leave the placement of every landmark unchanged.
export function backdrop(ctx,{lab,palette},{width:w,height:h}) {
  const {rect:r,line,disc}=brush(ctx);
  const kinetic=lab==="kinetic", {sky,accent}=palette;
  const horizon=kinetic?"#ffb682":"#f67f9c";
  const twilight=mix(sky,kinetic?"#38aeca":"#7478d8",.64);
  const gradient=ctx.createLinearGradient(0,0,0,h*.86);
  gradient.addColorStop(0,sky);
  gradient.addColorStop(.51,twilight);
  gradient.addColorStop(.84,horizon);
  gradient.addColorStop(1,"#ffdd95");
  r(0,0,w,h,gradient);
  for(let i=0;i<w/6;i++) {
    const x=mod(i*317,997)+floor(i/160)*997,y=i*i*13%round(h*.52);
    r(x,y,1,1,i%5?"#deffff8a":ivory);
    if(i%9===3) {r(x-2,y,5,1,"#d5ffff7f");r(x,y-2,1,5,"#d5ffff7f");}
  }
  for(let x=232;x<w+60;x+=632) {
    const y=round(h*.38),R=kinetic?36:48;
    disc(x,y,R+17,"#ffe9c40e");disc(x,y,R+7,"#ffe5c41b");
    disc(x,y,R,"#ffe4be");
    if(!kinetic) {
      disc(x-7,y-5,R-2,twilight);
      disc(x+87,y-60,8,"#ffeacf");
      // Dust rings.
      for(let i=-81;i<81;i++) {
        const f=1-i*i/6600;
        const Y=y-i*.42,dy=12*Math.sqrt(f);
        if(abs(i)>R) r(x+i,Y-dy,1,f*5+2,"#efa7c6");
        r(x+i,Y+dy,1,f*6+1,"#ffd3ae");
        r(x+i,Y+dy+f*7+3,1,1,"#ffc2b1");
      }
    }
  }
  for(let i=0;i<w/52;i++){
    const x=mod(i*193,w+144)-130,y=round(h*(.3+i*131%36/100)),c=i%3?"#ffe7bd35":"#fff0df58";
    r(x,y,128,2,c);r(x+32,y-4,71,4,c);r(x+59,y-7,25,3,c);r(x+101,y+4,44,1,c);
  }
  for(let k=0;k<3;k++){
    const color=mix(sky,ink,.22+k*.28),span=14+8*k;
    ctx.globalAlpha=[.28,.58,1][k];
    for(let i=0;i<w/span;i++){
      const x=i*span,a=(i*119+i*i*7+k*19)%47;
      const y=round(h*(.72+.071*k))-a;
      r(x,y,span+1,h-y,color);
      if(kinetic) {
        disc(x+span/2,y,span/2+2,color);
        if(k===1) {r(x,y-20,2,22,color);r(x-2,y-14,6,14,color);}
      } else {
        r(x+4,y-6,span-9,6,color);r(x+8,y-18,2,17,color);
        for(let j=4;j<span-3;j+=6) for(let b=5;b<34;b+=9) {
          if((a+j+b)%5===1)r(x+j,y+b,3,4,j%4?"#f1a384":"#6490b1");
        }
      }
    }
  }
  for(let i=0;i<w/312;i++){
    const x=i*312+87,y=round(h*.51+(i%2)*42),metal=mix(sky,ink,.38);
    r(x-6,y,13,h-y,metal);
    r(x-13,y+21,26,4,metal);
    r(x-16,y+26,32,1,metal);
    if(kinetic) {
      const a=.3+i;
      for(let j=0;j<3;j++) {
        const d=a+j*Math.PI*2/3;
        line(x,y,x+46*cos(d),y+46*sin(d),metal,2);
        line(x+12*cos(d),y+12*sin(d),x+39*cos(d),y+39*sin(d),metal,5);
      }
      disc(x+1,y,5,metal);disc(x+1,y,2,accent);
    } else {
      r(x-10,y-8,21,32,metal); r(x-3,y-32,7,28,metal);r(x,y-71,1,64,metal);
      for(let j=0;j<3;j++) r(x-6,y-4+j*8,12,3,"#f9ad7e");
      r(x-1,y-71,3,3,ivory);
      for(let j=-7;j<=7;j+=7) {
        for(let k=0;k<312;k++) {
          const dy=sin(k/312*Math.PI)*79,offset=(i%2?-1:1)*42*k/312;
          r(x+k,y+8+j+dy+offset,1,1,metal);
        }
      }
    }
  }
}

function deck({ctx,rect:r,line},a,palette) {
  const {x,y,w,h,type}=a;
  const accent=type==="ice"?blue:palette.accent;
  const face=type==="ice"?"#2682ab":palette.terrain;
  const light=mix(face,ivory,.35),shadow=mix(face,ink,.62);
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,shadow);
  for(let j=0;j<h-6;j+=20) for(let i=1;i<w-1;i+=24) {
    const X=x+i,Y=y+j+6;
    r(X,Y,23,19,face);r(X+1,Y+2,21,16,shadow);
    r(X+4,Y+4,15,1,ink);r(X+3,Y+10,16,6,ink);
    r(X+2,Y+1,2,2,light);r(X+19,Y+1,2,2,light);
    if(type==="ice")line(X,Y+17,X+16,Y,blue,3);
    else for(let k=5;k<=18;k+=4) r(X+k,Y+11,2,4,face);
  }
  r(x,y,w,3,accent);r(x,y,w,1,mix(accent,ivory,.58));
  for(let i=8;i<w-8;i+=24)r(x+i,y+3,7,1,face);
  if(type==="ledge") for(let i=2;i<w-4;i+=7)r(x+i,y+5,3,2,brass);
  ctx.restore();
}

function pilot({ctx,rect:r},a,t) {
  ctx.save();ctx.translate(a.x+6,a.y+22);ctx.scale(a.facing||1,1);
  const stride=a.vx?round(2*sin(t*.42)):0;
  for(const j of [-1,1]) {
    const foot=j*(3+stride);
    r(foot-2,-7,5,7,ink);r(foot-1,-5,3,4,chrome);r(foot-1,-2,4,2,mint);
  }
  r(-6,-14,12,9,ink);r(-4,-13,8,6,"#1b9baa");r(-3,-12,6,3,mint);
  r(-5,-21,10,9,ink);r(-4,-22,8,9,ink);r(-6,-19,12,5,ink);
  r(-4,-20,8,6,brass);r(-3,-21,5,2,ivory);
  r(-2,-18,8,4,"#244167");r(-1,-17,6,2,mint);
  r(1,-12,11,5,ink);r(2,-11,9,2,chrome);r(1,-10,3,3,brass);
  ctx.restore();
}

function sentry({rect:r,disc},a,t) {
  const {x,y}=a;
  if(a.type==="robot") {
    const step=round(1.5*sin(t*.24));
    for(const j of [-1,1]) {
      const X=x+5+j*(5+step);
      r(X,y+14,6,8,ink);r(X+1,y+16,4,4,chrome);
    }
  } else {
    r(x,y+12,16,10,ink);r(x+2,y+16,12,3,brass);
    r(x-4,y+7,25,5,ink);r(x-3,y+8,23,2,chrome);
  }
  disc(x+8,y+8,8,ink);disc(x+8,y+8,6,"#d14766");
  r(x+5,y+2,6,2,"#f7b57d");r(x+1,y+6,14,6,ink);
  r(x+3,y+7,10,3,alarm);r(x+6,y+7,4,2,ivory);
}

function exits({ctx,rect:r,line},a,t) {
  const {x,y,w,h}=a,on=a.on!==false;
  const c=on?mint:alarm;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  r(x,y,w,h,ink);r(x+2,y+2,w-4,h-2,c);r(x+5,y+5,w-10,h-5,"#143856");
  const X=x+w/2,Y=y+h/2;
  if(on){
    for(let k=0;k<h;k+=5)r(x+5,y+mod(k-t/6,h),w-10,2,"#52efd955");
    for(const i of [-3,2]) {
      line(X+i-2,Y-4,X+i+2,Y,ivory,2);line(X+i-2,Y+4,X+i+2,Y,ivory,2);
    }
  } else {
    r(X-5,Y-3,10,7,brass);r(X-3,Y-7,6,4,brass);r(X-1,Y-5,2,2,ink);
  }
  ctx.restore();
}

function fixture(b,entity,{lab,palette},t) {
  const {ctx,rect:r,line,disc}=b;
  const a={...entity,x:round(entity.x),y:round(entity.y)};
  const {x,y,w,h,type,on}=a,X=x+w/2,Y=y+h/2;
  const kinetic=lab==="kinetic";
  if(type!=="bullet"&&(w<6||h<4)) {
    r(x,y,w,h,palette.accent);
    return;
  }
  switch(type) {
    case "spawn":case "player":
      ctx.save();
      if(a.inv && t%8<4) ctx.globalAlpha*=.48;
      if(kinetic) operator(b,{...a,x:x*U,y:y*U,vx:(a.vx||0)*U,grounded:a.grounded??true,facing:a.facing||1},t,a.carrying);
      else pilot(b,a,t);
      ctx.restore();
      break;
    case "exit":exits(b,a,t);break;
    case "crate":
      if(kinetic) cargo(b,x,y,false);
      else {
        r(x,y,16,16,ink);r(x+1,y+1,14,14,"#9f4e38");
        for(let i=0;i<2;i++) {
          r(x+1,y+1+i*12,14,2,brass);
          line(x+2,y+3+i*8,x+12,y+11-i*8,"#ed9e55",2);
        }
      }
      break;
    case "solid":case "ice":case "ledge":deck(b,a,palette);break;
    case "robot":case "turret":sentry(b,a,t);break;
    case "secret":
      if(kinetic) pickup(b,x,y,t);
      else {
        disc(X,Y,6,ink);disc(X,Y,5,pink);r(x+5,y+2,2,8,ivory);r(x+2,y+5,8,2,ivory);
      }
      break;
    case "ammo":case "key":
      r(x-1,y+1,14,10,ink);r(x,y+2,12,8,type==="key"?brass:blue);
      r(x,y+2,12,1,ivory);r(x+2,y+5,3,3,ink);r(x+6,y+5,5,1,ink);
      break;
    case "ladder":
      for(const u of [x,x+w-4]) {
        r(u,y,4,h,ink);r(u+1,y,2,h,"#e7ab80");
      }
      for(let v=y+1;v<y+h-2;v+=8){r(x+2,v,w-4,3,ink);r(x+2,v,w-4,2,brass);}
      break;
    case "cell":battery(b,x,y);break;
    case "belt":case "plate":case "socket":case "rotor":case "switch":
      machine(b,{...a,kind:type,speed:on?40:0,weight:on?a.load:0},t);
      break;
    case "water":case "fan": {
      const water=type==="water";
      r(x,y,w,h,on===false?"#84dfff11":water?"#27b3ff7d":"#4dfbe02d");
      r(x,y,w,2,on===false?chrome:water?blue:mint);
      if(on!==false) for(let i=0;i<w/8;i++) {
        const u=x+mod(i*23,w),v=y+mod(i*17-t/(water?3:1),h);
        r(u,v,1,water?2:5,ivory);
      }
      if(!water) {
        r(x,y+h-6,w,6,ink);
        for(let i=8;i<w-6;i+=15)wheel(b,x+i,y+h-6,5,on===false?0:t/9,chrome,mint,ink,6);
      }
      break;
    }
    case "spring":
      r(x,y+2,w,h-2,ink);
      for(let i=1;i<w-6;i+=5)line(x+i,y+(i%2?7:2),x+i+5,y+(i%2?2:7),brass);
      r(x,y,w,3,on===false?chrome:mint);
      line(X-4,y-4,X,y-8,ivory);line(X,y-8,X+4,y-4,ivory);
      break;
    case "lift":case "bridge":case "elevator":
      r(x,y,w,h,ink);r(x+1,y+1,w-2,3,on===false?chrome:brass);
      for(let i=3;i<w-6;i+=8)line(x+i,y+h-3,x+i+3,y+4,"#859cc4",2);
      break;
    case "barrier":case "door":
      if(on) {
        r(x,y,w,h,"#62f8e52e");r(x,y,w,5,mint);r(x,y+h-5,w,5,mint);
      } else {
        const broken=type==="barrier";
        r(x,y,w,h,ink);r(x+2,y+1,w-4,h-2,broken?"#b95345":"#354675");
        for(let i=2;i<h-9;i+=12) {
          r(x+3,y+i,w-6,3,broken?brass:chrome);
          if(broken)line(X-3,y+i,X+2,y+i+7,ink,2);
        }
        if(!broken) {r(x,Y-6,w,12,ink);r(x+3,Y-2,w-6,4,alarm);}
      }
      break;
    case "bullet":r(x-2,y-1,w+4,h+2,a.hostile?alarm:blue);r(x,y,w,h,ivory);break;
  }
}

function wire({rect:r},src,dst,index,t) {
  const x=src.x+round(src.w/2),y=src.y+round(src.h/2);
  const X=dst.x+round(dst.w/2),Y=dst.y+dst.h-4;
  const route=max(6,min(y,Y)-32-index*9);
  const color=src.on?mint:brass;
  for(const d of [1,0]) {
    const c=d?ink:color;
    r(x-d,route-d,1+2*d,y-route+2*d,c);
    r(min(x,X)-d,route-d,abs(x-X)+2*d+1,1+d*2,c);
    r(X-d,route-d,1+2*d,Y-route+2*d,c);
  }
  for(let i=mod(src.on?t:0,16);i<abs(x-X);i+=16)r(x+i*Math.sign(X-x),route-1,2,3,ivory);
}

function path({rect:r},a) {
  const vertical=a.type==="elevator";
  const X=a.x+a.w/2,Y=a.y+a.h/2;
  if(vertical)r(X-2,Y-a.range,4,a.range,ink);
  else if(a.type!=="robot")r(X,Y-2,a.range,4,ink);
  for(let i=0;i<a.range;i+=8)r(X+(vertical?0:i),Y-(vertical?i:0),2,2,chrome);
}

const depth={fan:-3,water:-3,solid:-2,ledge:-2,ice:-2,player:1,spawn:1,bullet:2};
export function visible(entities) {
  return entities.filter(a=>a.type!=="cell"||!a.owner||a.owner==="world")
    .sort((a,b)=>(depth[a.type]||0)-(depth[b.type]||0));
}

export function scene(ctx,project,level,entities,t=0,sky) {
  const b=brush(ctx);
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,level.width,level.height);ctx.clip();
  if(sky)ctx.drawImage(sky,0,0);
  else backdrop(ctx,project,level);
  const byId=new Map(entities.map(a=>[a.id,a]));
  for(const a of level.entities)if(a.range)path(b,a);
  for(const a of visible(entities)){
    for(const [i,id] of (a.links||[]).entries()) {
      const source=byId.get(id);
      if(source)wire(b,source,a,i,t);
    }
    fixture(b,a,project,t);
  }
  ctx.restore();
}

export function icon(ctx,project,entity) {
  const {w,h}=entity;
  const scale=min(1.4,26/max(w,h));
  ctx.save();ctx.translate(15,15);
  ctx.scale(scale,scale);ctx.translate(-w/2,-h/2);
  fixture(brush(ctx),entity,project,12);
  ctx.restore();
}

export function preview(ctx,project,entity) {
  fixture(brush(ctx),entity,project,0);
}
