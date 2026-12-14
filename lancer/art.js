// Silhouettes, plates and nacelles are local drawings. The bright flight
// core, breakable surfaces, attack marks and projectile edges follow the
// actual rectangles. No function in this module performs collision tests.
import {text} from "../iron/render.js";
import {corners,glow} from "../breach/scenery.js";
import {U} from "./levels.js";

export const ink="#060b1c",ice="#64ffff",gold="#ffcf45",hot="#ff3c67",snow="#f4fff7";
const blue="#245fa7",teal="#1594ae",orange="#ff7a29",rust="#ae3433",steel="#66779b",gray="#aac5db";
const dark="#22253c",rose="#ff9382",red="#ed3543",wine="#8e2040",plum="#542241";
const {floor,round,sin,cos,max,min,PI}=Math,tau=PI*2;
export const px=u=>round(u/U);
export const box=a=>[px(a.x),px(a.y),px(a.x+a.w)-px(a.x),px(a.y+a.h)-px(a.y)];
export const center=a=>[px(a.x+a.w/2),px(a.y+a.h/2)];
export const armament={pulse:ice,fan:"#a2ff72",rail:"#70c1ff",seeker:"#d8a0ff",prism:"#fce973",
  lance:"#65ffd3",missile:gold,module:ice};

function pod({rect},x,y,w,h,c,l) {
  rect(x+2,y,w-4,h,ink); rect(x,y+2,w,h-4,ink);
  rect(x+1,y+2,w-2,h-4,c); rect(x+2,y+1,w-4,h-2,c);
  rect(x+2,y+1,w-4,2,l); rect(x+1,y+2,1,h-4,l);
  rect(x+2,y+h-3,w-4,2,ink+"77");
}

function ring(b,x,y,r,c,step=1,a=0) {
  const n=round(tau*r/step);
  for(let i=0;i<n;i++) {
    const u=a+i*tau/n;
    b.rect(x+r*cos(u),y+r*sin(u),1,1,c);
  }
}

function drive(b,x,y,t,c,length) {
  const {rect}=b,l=round(length*(.93+.14*sin(t*.72)));
  rect(x-l-1,y,l,1,c+"77"); rect(x-l*.69,y-1,l*.69,3,c);
  rect(x-l*.34,y-1,l*.34,2,snow);
  rect(x,y-2,2,5,c); rect(x,y-1,2,3,snow);
}

function hull(b,model,t,bank,level) {
  const {rect,line}=b;
  const fast=model==="wraith",heavy=model==="bastion";
  const c=fast?"#b490ff":heavy?orange:ice;
  const paint=fast?"#7946cd":heavy?"#e45531":teal;
  const width=heavy?14:fast?13:12;
  glow(b,-13,0,19,c,"64");
  // Pair of independently banked fins. The faster ship's wings sweep
  // forward and the hauler has separate armoured engine blocks.
  for(const d of [-1,1]) {
    const h=d*(width+bank*d),tip=fast?15:heavy?-6:-15;
    const motor=heavy?-15:fast?-9:-12;
    line(3,0,tip,h,ink,3);
    for(let j=0;j<=6;j++) {
      const q=j/6;
      const x=round(-7+q*(tip+7));
      const y=round(h*q);
      const w=round(14-11*q);
      rect(x-1,y-1,w+2,4,ink);
      rect(x,y,w,2,paint);
      rect(x+2,y,w-2,1,c);
    }
    rect(tip,h,3,2,snow);
    const Y=d*(heavy?7:5)+bank;
    if(heavy) {
      pod(b,-16,Y-5,24,10,paint,gold);
      rect(-11,Y-2,9,2,dark);
      rect(4,Y-3,8,4,ink); rect(4,Y-2,7,2,gray);
      rect(-9,Y+2*d,8,2,steel); rect(-11,Y+2*d,3,1,gold);
    } else {
      pod(b,motor,Y-3,11,7,fast?paint:blue,c);
      rect(motor+3,Y-1,4,1,snow);
      if(fast) {
        line(1,Y,tip+1,h,paint,2);
        line(4,Y,tip+1,h,c);
        rect(tip-5,h,10,1,snow);
      } else {
        line(tip,h,1,Y,c);
        rect(tip,h,7,2,orange);
        rect(tip+1,h,3,1,gold);
      }
    }
    drive(b,motor-1,Y,t+2*d,c,level?16:10);
    if(level>=2) rect(motor-18,Y+2*d,18,1,c+"aa");
  }
  drive(b,fast?-16:-12,0,t,c,fast?24:16);
  const front=heavy?15:fast?20:22;
  for(let h=-4;h<=4;h++) {
    const w=front-3*Math.abs(h);
    rect(-11,h,w+11,1,ink);
    if(Math.abs(h)<4)rect(-9,h,w+7,1,h<0?snow:h<2?gray:steel);
  }
  rect(-8,-3,7,6,paint);
  rect(-9,-1,5,2,c);
  rect(4,-2,9,3,dark); rect(4,-2,7,2,blue); rect(5,-2,4,1,ice);
  rect(front-6,0,6,1,snow);
  rect(-6,-4,3,1,snow);
}

function shield(b,x,y,t,p) {
  const {rect,line,disc}=b;
  const m=p.module;
  if(!m||m.state==="broken") return;
  const [X,Y]=center(m);
  for(let i=0;i<8;i+=2) line(x+(X-x)*i/8,y+(Y-y)*i/8,x+(X-x)*(i+1)/8,y+(Y-y)*(i+1)/8,ice+"93");
  const d=m.state==="front"?1:-1;
  glow(b,X,Y,12,ice);
  for(let i=-7;i<=7;i++) {
    const u=X+d*round(5-i*i*.1);
    rect(u,Y+i,1,1,snow); rect(u-d,Y+i,1,1,ice);
  }
  disc(X,Y,5,ink); disc(X,Y,4,teal); disc(X,Y,3,ice); disc(X,Y,2,blue);
  rect(X-1,Y-1,3,3,gold);
  for(let i=0;i<3;i++) {
    const a=t/11+i*tau/3;
    rect(X+cos(a)*5-1,Y+sin(a)*5-1,2,2,snow);
  }
}

export function pilot(b,s,t,ghost=null) {
  const {ctx,rect}=b,p=s.p;
  const [x,y]=center(ghost?{...p,...ghost}:p);
  ctx.save();
  if(!ghost) shield(b,x,y,t,p);
  if(ghost) ctx.globalAlpha=.36;
  ctx.translate(x,y);
  if(p.hp<=0) {
    ring(b,0,0,19,orange,3); ring(b,0,0,11,gold,2); glow(b,0,0,23,red);
    ctx.restore(); return;
  }
  if(!ghost&&p.inv) {
    glow(b,0,0,26,ice);
    ring(b,0,0,18,ice,2,t*.02);
    ring(b,0,0,19,snow,6,-t*.012);
  }
  hull(b,s.ship,t,Math.sign(p.vy??0)*2,p.power);
  if(!ghost&&p.charge>0) {
    const r=4+round(p.charge*.12),c=p.charge>=60?gold:ice;
    glow(b,19,0,r+6,c);
    ring(b,19,0,r,c,2,t*.09);
    for(let i=0;i<4;i++) {
      const a=i*PI/2+t*.11;
      rect(18+cos(a)*r,sin(a)*r-1,3,3,snow);
    }
  }
  // The cockpit is the complete vulnerable rectangle, six by six pixels.
  rect(-4,-4,8,8,ink);
  rect(-3,-3,6,6,p.inv?ice:gold);
  rect(-2,-2,4,4,p.inv?blue:orange);
  rect(-1,-1,2,2,snow);
  if(p.precision) corners(b,-6,-6,12,12,snow,3);
  ctx.restore();
}

function eye(b,x,y,r,lamp,paint) {
  const {disc,rect}=b;
  disc(x,y,r+1,ink); disc(x,y,r,paint);
  disc(x,y,r-1,ink); disc(x-1,y,max(1,r-2),lamp);
  rect(x-1,y-1,2,2,snow);
}

export function rival(b,a,t,flashes) {
  const {rect,line,disc,ctx}=b;
  const [x,y]=center(a);
  const w=floor(a.w/U/2),h=floor(a.h/U/2);
  const lamp=a.flash&&flashes?snow:a.guard?"#92bbff":hot;
  ctx.save();
  ctx.translate(x,y);
  switch(a.kind) {
    case "fighter":
    case "interceptor":
    case "ambush": {
      const blade=a.kind==="interceptor",fork=a.kind==="ambush";
      const c=blade?"#ff8840":fork?"#ec67fe":red;
      for(const d of [-1,1]) {
        const u=blade?w+3:fork?-w-3:w-1;
        const v=d*(h+(fork?2:0));
        line(-w+3,0,u,v,ink,3);
        line(-w+4,1,u+1,v+1,c,2);
        line(-1,d*2,u,v,c);
        rect(0,d*h-1,w+2,3,ink);
        rect(2,d*h,w,1,rose);
        rect(w,d*h,round(4+sin(t*.7)),1,orange);
      }
      pod(b,-w,-4,2*w,9,blade?rust:fork?plum:wine,c);
      rect(-w-2,0,5,2,gray);
      rect(3,-2,4,1,snow);
      eye(b,-2,0,3,gold,c);
      break;
    }
    case "swarm":
    case "drone": {
      const insect=a.kind==="swarm";
      disc(0,0,w,ink); disc(0,0,w-1,insect?plum:steel);
      if(insect) {
        for(const d of [-1,1]) {
          const Y=d*(h+round(3*sin(t*.4+x)));
          line(-2,1,7,Y,wine,3);
          line(-2,0,7,Y,rose);
          line(2,d*2,11,Y*.5,hot);
        }
      } else {
        for(let i=0;i<3;i++) {
          const u=i*tau/3+t*.08;
          const X=cos(u)*w,Y=sin(u)*h;
          disc(X,Y,3,ink); disc(X,Y,2,rose);
        }
      }
      eye(b,0,0,4,lamp,orange);
      break;
    }
    case "turret":
    case "shield":
      pod(b,-w,-h,w*2,h*2,steel,gray);
      pod(b,-w+2,-h+2,2*w-4,2*h-4,wine,rose);
      for(const d of [-1,1]) {
        rect(-w-2,d*h*.6-2,12,4,ink);
        rect(-w-1,d*h*.6-1,10,2,steel);
        rect(w-3,d*h*.7,4,2,gold);
      }
      eye(b,0,0,6,lamp,steel);
      if(a.kind==="shield") {
        rect(-w-2,-h,3,h*2,a.guard?"#71b4ff":wine);
        for(const d of [-1,1]) line(-w,d*h,-w+6,d*h*1.2,gray,2);
      }
      break;
    case "guardian":
    case "gunship":
    case "carrier": {
      const tall=a.kind==="guardian",long=a.kind==="carrier";
      const paint=tall?"#776bdd":long?"#d08042":red;
      rect(-w+5,-h+3,2*w-7,2*h-6,ink);
      for(const d of [-1,1]) {
        const X=tall?-w-2:-w+4,Y=d*(h-4);
        pod(b,X,Y-5,2*w-2,10,dark,paint);
        rect(X+3,Y-2,w-1,4,paint);
        rect(X+5,Y-1,6,1,snow);
        rect(X-4,Y,8,2,gray);
        rect(w-2,Y-2,5,4,orange);
        rect(w+3,Y-1,6+round(2*sin(t*.8)),2,gold);
        if(tall) {
          line(X+4,Y,X-4,Y+d*6,paint,4);
          line(X+3,Y,X-4,Y+d*6,snow);
        }
      }
      pod(b,-w,-7,w*2+1,15,steel,gray);
      rect(2-w,-3,w*2-4,7,ink);
      for(let j=0;j<w-2;j+=4) rect(j+1,-2,2,5,paint);
      if(long) {
        for(let j=-w+13;j<w-6;j+=8) {
          rect(j,-2,5,6,steel); rect(j,-1,5,1,gold);
        }
      }
      eye(b,-w+7,0,5,lamp,paint);
      break;
    }
  }
  if(a.flash&&flashes) rect(-w,-h,2*w,2*h,"#ffffff66");
  if(a.guard) ring(b,0,0,max(w,h)+2,"#8fbaff",2,t*.03);
  ctx.restore();
}

// Decorative boss assemblies use different kinematics. Only the enemy
// rectangles drawn later by socket() can receive damage or launch attacks.
const alloys={
  iris:["#3c4770","#687fa3","#a9cffa","#67f6ff"],
  cairn:["#573045","#a25641","#d89c66","#ffbc50"],
  orchid:["#56154e","#972675","#f0769d","#ffadce"],
  anvil:["#2c3649","#476781","#a3bcc5","#ff9a27"],
  gyre:["#262272","#5844b2","#998bfc","#a7f5ff"],
  spire:["#49162b","#a42543","#e2594c","#ffd457"]
};

function rotors(b,r,t,p,n) {
  const {disc,rect,line}=b;
  const [deep,plate,rim,lamp]=p;
  disc(0,0,r,ink); disc(0,0,r-2,plate); disc(0,0,r-4,deep);
  disc(0,0,r-14,ink);
  for(let i=0;i<n;i++) {
    const a=i*tau/n+t,d=cos(a),e=sin(a);
    const x=(r-1)*d,y=(r-1)*e;
    line(x-1,y-1,d*(r-11)-1,e*(r-11)-1,ink,3);
    line(x,y,d*(r-6),e*(r-6),rim);
    rect(d*(r-7)-1,e*(r-7)-1,3,3,i%3?plate:lamp);
  }
}

function blades(b,p,t,phase) {
  const {line,disc,rect}=b;
  const [deep,plate,rim,lamp]=p;
  for(let j=0;j<6;j++) {
    const a=t*.008+j*PI/3,r=49+5*sin(.028*t+phase);
    const X=r*cos(a),Y=r*sin(a);
    const u=cos(a-.33)*33,v=sin(a-.33)*33;
    line(u-6,v-6,X-6,Y-6,ink,13);
    line(u-4,v-4,X-4,Y-4,plate,9);
    line(u-3,v-4,X-3,Y-4,rim,3);
    disc(X,Y,7,ink); disc(X,Y,6,rim); disc(X,Y,4,deep);
    rect(X-1,Y-1,3,3,lamp);
  }
}

export function frame(b,s,t) {
  const {ctx,rect,line,disc}=b,a=s.boss;
  const p=alloys[a.kind], [deep,plate,rim,lamp]=p;
  const [x,y]=center(a);
  ctx.save(); ctx.translate(x,y);
  const z=t*(1+.23*a.phase);
  glow(b,0,0,95,lamp,"50");
  switch(a.kind) {
    case "iris":
      // Observatory rotor carried between two crescent outriggers.
      rotors(b,46,z*.01,p,34);
      blades(b,p,z,a.phase);
      for(const d of [-1,1]) {
        line(26,-45*d,47,-29*d,ink,11);
        line(24,-45*d,44,-29*d,plate,7);
        rect(39,-32,16,65,ink);
        rect(42,-29,10,59,plate);
        for(let j=-4;j<=4;j++) rect(42,j*6,11,3,deep);
        rect(50,-23,2,46,lamp);
      }
      break;
    case "cairn":
      for(const d of [-1,1]) {
        for(let j=0;j<6;j++) {
          const X=-44+j*16,Y=d*(27+14*sin(j*3.62)+round(3*sin(t*.06+j)));
          line(X-5,0,X-8,Y-8,ink,17);
          line(X-7,Y-2,X-24,Y+d*23,deep,15);
          line(X-5,Y-2,X-22,Y+d*24,plate,9);
          line(X-5,Y-2,X-22,Y+d*21,rim,2);
          disc(X,Y,14,ink); disc(X,Y,12,plate);
          disc(X,Y+3,9,deep); rect(X-7,Y-6,11,2,rim);
          rect(X-3,Y+1,7,1,lamp);
        }
        line(23,0,51,d*23,ink,11);
        line(22,0,49,d*23,plate,5);
      }
      rotors(b,35,z*.013,p,16);
      break;
    case "orchid":
      for(let i=0;i<9;i++) {
        const a=i*tau/9+sin(z*.022)*.22, r=42+7*sin(z*.04+i);
        const X=r*cos(a),Y=r*sin(a)*1.26;
        line(-7,-7,X-7,Y-7,ink,16); line(-5,-5,X-5,Y-5,deep,12);
        disc(X,Y,14,ink); disc(X,Y,12,plate); disc(X,Y+3,9,deep);
        disc(X-3,Y-5,5,rim); disc(X-4,Y-6,2,lamp);
        let u=X,v=Y;
        for(let j=0;j<8;j++) {
          const U=X+5*j,V=Y+sin(t*.07+j*.7+i)*7;
          line(u,v,U,V,deep,4); line(u+1,v,U+1,V,rim);
          u=U; v=V;
        }
      }
      disc(0,0,32,ink); disc(0,0,29,deep); disc(0,0,26,plate);
      ring(b,0,0,24,lamp,3,t*.08);
      break;
    case "anvil":
      pod(b,-34,-60,75,120,deep,plate);
      for(let j=-2;j<=2;j++) {
        const Y=j*22,X=-53+5*Math.abs(j);
        pod(b,X,Y-12,103,24,plate,rim);
        pod(b,36,Y-8,22,17,deep,steel);
        drive(b,53,Y,t+j,lamp,14);
        rect(0,Y-6,32,12,ink);
        for(let i=0;i<7;i++) rect(2+i*4,Y-4,2,8,(floor(z*.1)+j+i)%5?plate:lamp);
        rect(X-5,Y+4,28,3,deep); rect(X-3,Y+4,13,1,lamp);
      }
      for(const d of [-1,1]) {
        pod(b,-5,d*55-12,38,23,plate,rim);
        rect(5,d*55,24,2,ink); rect(8,d*55,13,1,lamp);
      }
      break;
    case "gyre":
      rotors(b,61,z*.006,p,36);
      rotors(b,42,-z*.012,p,28);
      for(let i=0;i<8;i++) {
        const a=i*tau/8+z*.012;
        const X=52*cos(a),Y=52*sin(a);
        const u=36*cos(a+.42),v=36*sin(a+.42);
        line(X,Y,u,v,ink,5); line(X,Y,u,v,rim);
        disc(X,Y,6,ink); disc(X,Y,4,plate); disc(X,Y,2,lamp);
      }
      ring(b,0,0,67,lamp,4,-t*.013);
      break;
    case "spire":
      // The cathedral opens its two bell towers wider at each phase.
      for(const d of [-1,1]) {
        const gap=9+a.phase*4;
        for(let j=0;j<5;j++) {
          const X=10*j-11,Y=d*(gap+16+j*6+round(sin(t*.045+j)*2));
          pod(b,X,Y-13,17,26,plate,rim);
          rect(X+4,Y-9,8,21,ink);
          rect(X+6,Y-7,4,14,lamp);
          rect(X+7,Y-5,2,10,snow);
          line(X+8,Y,X+8,Y+d*17,plate,2);
        }
        for(let i=0;i<5;i++) {
          const X=-35-i*5,Y=(30+7*i)*d;
          line(32,Y*.46,X,Y,ink,6);
          line(30,Y*.46,X,Y,plate,3);
          line(30,Y*.46,X,Y,rim);
          rect(X,Y,14,2,lamp);
        }
      }
      pod(b,-32,-29,98,59,deep,plate);
      for(let j=0;j<13;j++) {
        const v=24+j*3;
        rect(v,-22,2,43,plate); rect(v,-16,1,26,lamp);
      }
      rotors(b,33,-z*.018,p,19);
      break;
  }
  for(const part of s.enemies) if(part.boss) {
    const [u,v]=center(part),X=u-x,Y=v-y;
    line(-3,-3,X-3,Y-3,ink,7);
    line(-1,-1,X-1,Y-1,plate,3);
    line(0,0,X,Y,part.kind==="relay"?gold:rim);
  }
  ctx.restore();
}

export function socket(b,a,boss,t,flashes) {
  const {rect,line,disc}=b,[x,y]=center(a),[X,Y,w,h]=box(a);
  const [,plate,rim,lamp]=alloys[boss.kind];
  const f=flashes&&a.flash?snow:lamp;
  if(a.kind==="wing") {
    pod(b,X,Y,w,h,plate,rim);
    for(let j=0;j<2;j++) {
      rect(X+2,Y+2+j*(h-6),w-4,2,ink);
      rect(X+3,Y+2+j*(h-6),w*.46,1,lamp);
    }
    eye(b,x,y,7,f,ink);
    rect(X-4,y-2,10,5,ink); rect(X-3,y-1,10,2,rose);
  } else if(a.kind==="relay") {
    glow(b,x,y,25,gold,"c8");
    pod(b,X,Y,w,h,orange,gold);
    eye(b,x,y,6,gold,ink);
    corners(b,X-2,Y-2,w+4,h+4,gold);
    for(const d of [-1,1]) {
      const u=x+d*(w/2+10+round(2*sin(t*.11)));
      line(u,y-3,u-d*3,y,gold); line(u,y+3,u-d*3,y,gold);
    }
    rect(X-42,y-5,34,11,ink); text(b,X-40,y-3,"RELAY",gold);
  } else {
    const r=floor(min(w,h)/2);
    const color=a.guard?"#87a8fc":hot;
    glow(b,x,y,34,color,"b9");
    eye(b,x,y,r,flashes&&a.flash?snow:color,rim);
    if(a.guard) {
      for(let i=-2;i<=2;i++) {
        const u=x+i*4;
        rect(u,y-r+2,3,2*r-4,blue);
        rect(u,y-r+2,1,2*r-4,ice);
      }
      ring(b,x,y,r+3,ice,2,t*.01);
    } else {
      corners(b,X-1,Y-1,w+2,h+2,snow);
      ring(b,x,y,r-4,rose,2,t*.04);
      disc(x,y,r-6,wine);
      disc(x-2,y-1,r-8,orange);
      disc(x-3,y-1,r-10,gold);
      rect(x-5,y-6,4,12,ink);
      rect(x-4,y-5,2,9,snow);
      rect(x-9,y-7,4,2,snow);
    }
  }
  rect(X,Y+h+1,w,2,ink); rect(X,Y+h+1,w*a.hp/a.maxHp,1,a.kind==="relay"?gold:hot);
}

export function obstacle(b,a,t,flashes) {
  const {rect,line,disc}=b,[x,y,w,h]=box(a);
  const cx=x+floor(w/2);
  rect(x,y,w,h,ink);
  switch(a.kind) {
    case "rock":
      rect(x+1,y+1,w-2,h-2,"#683743");
      for(let i=0;i<h-12;i+=8) {
        const Y=y+i+7;
        for(let j=0;j<3;j++) {
          const X=x+j*11+8+round(2*sin(i+j));
          disc(X,Y,6,"#e99057");
          disc(X+1,Y+1,5,(i+j)%3?"#b36146":"#874950");
          rect(X-4,Y-3,4,2,(i+j)%2?"#ffca77":"#c58871");
          line(X+3,Y-3,X-2,Y+4,"#683743");
          rect(X-2,Y+3,6,1,"#492944");
        }
        const dx=4+(i*7+5)%(w-18);
        disc(x+dx+6,Y,5,"#c48765"); disc(x+dx+6,Y+1,4,"#422742");
        rect(x+dx+4,Y,4,2,ink);
      }
      break;
    case "spore":
      rect(x+1,y+1,w-2,h-2,plum);
      for(let i=0;i<h-12;i+=10) {
        const X=cx+round(sin(i+t*.04)*(w-13)*.51),Y=y+i+6;
        disc(X,Y,6,wine); disc(X,Y,4,"#e654aa"); disc(X-1,Y-1,2,rose);
        line(X,Y,x+w-4,Y+4,rose);
      }
      for(const d of [x+1,x+w-2]) rect(d,y+1,1,h-2,"#ff8ada");
      break;
    case "crystal":
      rect(x+1,y+1,w-2,h-2,"#323373");
      for(let i=0;i<h-17;i+=13) {
        const Y=y+2+i;
        line(x+2,Y,cx,Y+13,blue,3); line(cx,Y+13,x+w-4,Y,"#8f95fd",2);
        line(x+2,Y,x+w-2,Y+15,"#cec9ff");
        rect(x+4,Y+2,3,5,teal);
      }
      break;
    default:
      pod(b,x,y,w,h,dark,steel);
      rect(x+3,y+4,2,h-8,gray);
      rect(x+w-5,y+4,2,h-8,steel);
      for(let j=0;j<=h-12;j+=11) {
        const Y=y+j+3;
        rect(x+5,Y,w-10,9,ink);
        if(a.kind==="gate") {
          rect(x+7,Y+1,w-14,7,teal);
          rect(x+7,Y+3,w-14,2,ice);
        } else {
          rect(x+6,Y+2,w-12,5,steel);
          rect(x+7,Y+2,4,1,gray);
          line(x+w-10,Y+3,x+w-13,Y+6,dark);
        }
      }
      if(a.kind==="press") for(let i=3;i<w-6;i+=7) {
        line(x+i,y+6,x+i+3,y+2,orange,2);
        line(x+i,y+h-3,x+i+3,y+h-7,orange,2);
      }
  }
  // Every contact-bearing obstacle has a continuous amber contour. The
  // darker parallax silhouettes never use this border.
  const border="#ffa34f";
  rect(x,y,w,1,border); rect(x,y+h-1,w,1,border);
  rect(x,y,1,h,border); rect(x+w-1,y,1,h,border);
  corners(b,x,y,w,h,gold,4);
  if(a.hp<a.maxHp) {
    for(let j=0;j<(1-a.hp/a.maxHp)*7;j++) {
      const Y=y+3+(j*17)%(h-12),X=x+3+(j*13)%(w-11);
      line(X,Y,X+5,Y+6,ink,2); line(X+2,Y+3,X+7,Y+1,ink);
    }
    rect(x+2,y+h-4,w-4,2,ink); rect(x+2,y+h-4,(w-4)*a.hp/a.maxHp,1,orange);
  }
  if(a.flash&&flashes) rect(x,y,w,h,"#fff09998");
}

const icons={power:["P",ice],repair:["H","#6bff97"],ammo:["M",gold],shield:["S","#ae96ff"]};
export function prize(b,a,t) {
  const {rect,line,disc}=b,[x,y]=center(a);
  if(a.kind==="core") {
    const r=10+round(sin(t*.09));
    glow(b,x,y,21,gold,"a4");
    disc(x,y,8,ink);
    for(const d of [-1,1]) {
      line(x-r,y,x,y+d*r,gold); line(x,y+d*r,x+r,y,gold);
    }
    for(let i=-6;i<=6;i++) {
      const w=6-Math.abs(i);
      rect(x-w,y+i,w*2+1,1,i<0?gold:orange);
    }
    rect(x-1,y-4,2,8,snow); rect(x-3,y,6,1,snow);
    return;
  }
  const [label,c]=icons[a.kind];
  glow(b,x,y,14,c);
  pod(b,x-7,y-7,15,15,ink,c);
  corners(b,x-7,y-7,15,15,c,4);
  text(b,x-2,y-3,label,a.lock?steel:snow);
}

function barrier(b,z,t,warning) {
  const {rect,line}=b,[x,y,w,h]=box(z),n=warning?8:12;
  if(w>h) {
    // The sweep arrow and faint stripe show which side of the line the
    // beam will occupy. Only the opaque live 7px band can inflict damage.
    if(warning) {
      const d=Math.sign(z.vy);
      rect(x,y+(d<0?-24:h),w,24,hot+"1c");
      rect(x,y,w,h,hot+"57");
      for(let i=0;i<w;i+=24) {
        rect(x+i,y,n*2,1,rose); rect(x+i,y+h-1,n*2,1,hot);
        const u=x+i+8,v=y+(d>0?h+4:-4);
        line(u-3,v,u,v+3*d,rose); line(u,v+3*d,u+3,v,rose);
      }
    } else {
      rect(x,y,w,h,hot); rect(x,y+2,w,h-4,snow);
      for(let i=0;i<w;i+=32) rect(x+i+t%13,y+2,10,2,rose);
    }
  } else {
    rect(x,y,w,h,warning?hot+"34":wine);
    for(const u of [x,x+w-2]) rect(u,y,2,h,warning?hot:rose);
    for(let i=0;i<h-8;i+=10) {
      const Y=y+i;
      if(warning) {
        rect(x+1,Y,4,3,hot); rect(x+w-5,Y,4,3,hot);
      } else {
        line(x+2,Y,x+w-4,Y+7,hot,3);
        line(x+w-4,Y,x+2,Y+7,rose);
      }
    }
    text(b,x+floor(w/2)-2,y+6,"!",snow);
    text(b,x+floor(w/2)-2,y+h-14,"!",snow);
  }
}

export function warning(b,r,s) {
  const {rect,line}=b;
  const actor=s.enemies.find(a=>a.id===r.owner);
  const x=px(r.x),y=px(r.y),c=r.left<=10?"#ffae65":hot;
  if(actor) {
    const [X,Y]=center(actor);
    line(x,y,X,Y,c+"a1");
    corners(b,...box(actor),c,3);
  }
  for(const area of r.areas) barrier(b,area,s.tick,true);
  // Aim is latched when a reservation is admitted. Draw vectors at the
  // frozen release point rather than translating them with the hull.
  for(const [vx,vy] of r.vectors) {
    const k=r.vectors.length>3?4:6;
    // The first wave segment spans exactly these first eighteen ticks.
    const dy=vy+(r.kind==="wave"?14:0);
    for(let i=1;i<=k;i++) {
      rect(px(r.x+i*vx*3),px(r.y+i*dy*3),2,1,i===k?rose:c);
    }
  }
  ring(b,x,y,4+round(r.left*.18),c,2);
  rect(x-1,y-1,3,3,rose);
}

export function bolt(b,a,t) {
  const {rect,line}=b,[x,y,w,h]=box(a);
  const [X,Y]=center(a);
  if(a.hostile) {
    if(a.kind==="beam"||a.kind==="field") return barrier(b,a,t,false);
    const ring=a.kind==="ring"||a.kind==="spiral", fiery=a.kind==="wave"||a.kind==="lane";
    const c=ring?"#ff49cb":fiery?"#ff7145":hot;
    const endX=X-a.vx*3/U,endY=Y-a.vy*3/U;
    if(a.kind==="wave") {
      for(let i=1;i<6;i++) rect(X-a.vx*i/U,Y-a.vy*i/U+2*sin(i+t*.13),2,2,c+"ac");
    } else if(a.kind==="fan") {
      for(const d of [-1,1]) line(X,Y,endX+d*a.vy/U,endY-d*a.vx/U,c+"bf");
    } else if(a.kind==="spiral") {
      line(X,Y,endX,endY,c+"97",2);
      line(endX,endY,endX-a.vx/U,endY+2,c+"6e");
    } else if(a.kind!=="ring") line(X,Y,endX,endY,c+"87",2);
    rect(x-1,y-1,w+2,h+2,ink);
    rect(x,y,w,h,c);
    if(ring) {
      rect(x+1,y+1,w-2,h-2,snow); rect(x+2,y+2,w-4,h-4,wine);
    } else if(fiery) {
      rect(x,y+2,w,2,snow); rect(x+2,y,2,h,snow);
    } else {
      rect(x+1,y+1,w-2,h-2,rose); rect(x+2,y+2,w-4,h-4,snow);
    }
    return;
  }
  const c=armament[a.kind];
  if(a.kind==="missile"||a.kind==="seeker") {
    line(X,Y,X-a.vx*3/U,Y-a.vy*3/U,c+"84",2);
    rect(x,y,w,h,dark); rect(x+1,y+1,w-2,h-2,c);
    rect(X,Y,w/2,1,snow);
  } else {
    rect(x-w*.4,y,w*.4,h,c+"83");
    rect(x,y,w,h,c); rect(x+1,Y-1,max(1,w-2),2,snow);
    if(a.kind==="lance") {
      corners(b,x,y,w,h,snow,3);
      rect(x+1,y+2,w-2,h-4,teal);
      rect(x+1,Y-1,w-2,2,snow);
    }
  }
}
