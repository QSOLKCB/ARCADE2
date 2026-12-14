// Read-only presentation. Motion, animation and sparks follow replay ticks.
import {brush, landscape, deck, ink, ice, gold, white} from "./art.js";
import {LEVELS, GROUND} from "./levels.js";
import {U, MAX_HP} from "./sim.js";

const {floor,round,abs,min,max,sin,cos} = Math;
const px=v=>round(v/U);
const steel="#6280a2", dark="#324360", snow="#e3f7ff", amber="#ff8c3e";
const scarlet="#ff5150", rust="#af3046", wine="#652441", blue="#1b859b";
const violet="#e89cff";
const colors={pulse:ice,prism:"#ff9dfe",arc:gold,secret:gold,health:"#75ff99"};

function camera(s) {
  return min(LEVELS[s.level].width-480,max(0,px(s.p.x)-138));
}
export function playerCenter(s) {
  return {x:px(s.p.x+s.p.w/2)-camera(s), y:px(s.p.y+s.p.h/2)};
}

// Original compact 5x7 display alphabet. Each row is a hexadecimal bit mask.
const glyph={
  A:"0e11111f111111", B:"1e11111e11111e", C:"0f10101010100f", D:"1e11111111111e",
  E:"1f10101e10101f", F:"1f10101e101010", G:"0f10101311110f", H:"1111111f111111",
  I:"0e04040404040e", J:"0702020212120c", K:"11121418141211", L:"1010101010101f",
  M:"111b1515111111", N:"11191915131311", O:"0e11111111110e", P:"1e11111e101010",
  Q:"0e11111115120d", R:"1e11111e141211", S:"0f10100e01011e", T:"1f040404040404",
  U:"1111111111110e", V:"11111111110a04", W:"1111111515150a", X:"11110a040a1111",
  Y:"11110a04040404", Z:"1f01020408101f",
  0:"0e11111111110e", 1:"040c040404040e", 2:"1e01010e10101f", 3:"1e01010e01011e",
  4:"02060a121f0202", 5:"1f10101e01011e", 6:"0e10101e11110e", 7:"1f010204080808",
  8:"0e11110e11110e", 9:"0e11110f01010e", "/":"01010204081010", "!":"04040404040004"
};
const alphabet=Object.fromEntries(Object.entries(glyph).map(([key,rows])=>
  [key,rows.match(/../g).map(row=>parseInt(row,16))]));
function text({rect},x,y,label,color=white) {
  for(const c of String(label).toUpperCase()) {
    alphabet[c]?.forEach((row,i)=>{
      for(let k=0;k<5;k++) if(row&(16>>k)) rect(x+k,y+i,1,1,color);
    });
    x+=6;
  }
}

function helmet({rect},x,y) {
  rect(x+2,y,8,10,ink);
  rect(x,y+2,12,6,ink);
  rect(x+1,y+1,10,8,ink);
  rect(x+2,y+2,8,6,blue);
  rect(x+2,y+1,8,3,ice);
  rect(x+3,y+1,4,1,snow);
  rect(x+1,y+3,10,2,snow);
  rect(x+4,y+4,8,4,ink);
  rect(x+5,y+5,6,2,amber);
  rect(x+7,y+5,4,1,white);
  rect(x+3,y+7,3,2,ice);
  rect(x+6,y+8,4,1,blue);
  rect(x+1,y+5,2,3,ice);
  rect(x+2,y+5,1,2,steel);
}

// Local x grows in the aim direction. Feet follow actual ground contact and
// travel independently, including backwards movement during sustained fire.
function runner(b,p,x,y,t,gun,flash) {
  const {ctx,rect,line,disc}=b;
  const dir=p.ax||p.facing, moving=abs(p.vx)>0;
  const stride=p.grounded&&moving?round(5*sin(t/3))*dir*Math.sign(p.vx):4;
  const low=p.crouch?1:0, bob=moving&&p.grounded&&!low?floor(t/5)%2:0;
  ctx.save();
  ctx.translate(x+7,y+px(p.h));
  ctx.scale(dir,1);
  if(p.inv&&t%8>3) ctx.globalAlpha=.54;
  if(p.grounded) rect(-9,-1,18,1,"#111932aa");
  // Boots and separate knee pads.
  for(const d of [-1,1]) {
    const dx=low?d*5:stride*d;
    const dy=p.grounded?0:d<0?-4:-1;
    const knee=low?-5:-9;
    line(d*2-2,knee,dx-3,dy-5,ink,5);
    rect(dx-3,dy-5,6,5,ink);
    rect(dx-2,dy-5,4,3,d<0?steel:ice);
    rect(dx+2,dy-3,3,3,ink);
    rect(dx-1,dy-2,5,1,snow);
    rect(dx-3,knee,5,3,d<0?dark:blue);
  }
  ctx.translate(0,-px(p.h)+bob);
  rect(-6,8,12,low?4:11,ink);
  rect(-8,8,4,low?4:8,ink);
  rect(-7,9,2,low?3:5,steel);
  if(!low) {
    rect(-3,10,7,8,blue); rect(1,11,3,5,ice);
    rect(-5,16,10,2,dark); rect(-1,16,3,2,gold);
  }
  // Scarf, with two ribbons trailing behind the helmet.
  for(let j=0;j<9;j++) {
    const v=round(1.7*sin(j*.7-t/6));
    rect(-5-j*2,7+v,2,j>6?2:3,j%3?scarlet:rust);
    rect(-5-j*2,7+v,2,1,amber);
    if(j<6) rect(-4-j*2,10+v+j/2,2,2,rust);
  }
  const head=low?-2:0;
  helmet(b,-5,head);
  rect(-5,head+9,11,2,scarlet); rect(-3,head+9,6,1,amber);
  rect(-4,head+11,6,1,rust);
  const ax=abs(p.ax), ay=p.ay, h=low?8:12;
  const X=ax?ay?13:17:7, Y=h+(ax?11:15)*ay, grip=ax?0:5;
  line(grip,h-2,X-2,Y-2,ink,5);
  line(grip+1,h-1,X-2,Y-1,steel,3);
  line(grip+2,h-1,X-1,Y-1,snow);
  rect(X-2,Y-2,5,5,ink); rect(X-1,Y-1,3,3,colors[gun]);
  line(grip+2,h,ax?round(X*.67):X,h+round((Y-h)*.67),colors[gun],2);
  rect(-5,h-2,7,6,ink); rect(-4,h-1,5,3,blue);
  rect(-4,h-2,4,2,snow); rect(-2,h,3,2,ice);
  rect(-5,head+9,8,1,scarlet);
  if(flash) {
    const a=X+4*ax, c=Y+4*ay;
    disc(a,c,3,colors[gun]); line(a-5,c,a+5,c,colors[gun]);
    line(a,c-5,a,c+5,colors[gun]); disc(a,c,2,white);
  }
  ctx.restore();
}

// The shared trace records top-left coordinates, without pose or aim.
function rival(b,ghost) {
  const {ctx,rect}=b;
  const x=px(ghost.x),y=px(ghost.y);
  ctx.save();
  ctx.globalAlpha=.7;
  helmet(b,x+1,y);
  rect(x+2,y+10,10,1,ice);
  rect(x+4,y+12,6,1,ice);
  const tagY=y<14?y+14:y-13;
  rect(x-1,tagY,16,11,ink);
  text(b,x+1,tagY+2,"PB",ice);
  ctx.restore();
}

function burst({rect,disc},x,y,time,size) {
  const a=18-time, r=3+size*a/18;
  if(a<11) {
    disc(x,y,round(r),scarlet);
    disc(x,y,round(r*.75),gold);
    disc(x,y,round(r*.45),white);
  }
  for(let i=0;i<17;i++) {
    const d=r*(1+i%5*.3);
    rect(x+cos(i*7)*d,y+sin(i*7)*d+a*a/29,1+i%3,2,i%2?amber:white);
  }
}

function walker({rect,line},t) {
  const stride=round(sin(t/4)*2);
  for(const d of [-1,1]) {
    const x=8+d*(5+stride);
    line(7,13,x-2,19,ink,4);
    rect(x-2,18,4,3,steel); rect(x-3,20,7,3,ink);
    rect(x-2,21,4,1,rust);
  }
  rect(4,6,12,12,ink); rect(1,2,16,10,ink);
  rect(3,0,11,14,ink); rect(3,2,12,9,rust);
  rect(4,1,9,4,scarlet); rect(5,1,7,1,"#ffb38a");
  rect(7,3,6,2,wine); rect(6,5,11,5,ink);
  rect(9,6,7,2,amber); rect(12,6,4,1,white);
  rect(6,12,10,5,steel); rect(12,11,8,5,ink);
  rect(17,12,3,3,scarlet);
  rect(1,11,9,7,ink); rect(2,12,7,4,wine); rect(2,12,6,2,scarlet);
}

function sentry({rect,line}) {
  rect(4,4,14,18,ink); rect(7,0,8,9,ink);
  rect(1,12,20,8,ink); rect(0,19,22,5,ink);
  rect(2,14,18,4,steel); rect(3,20,16,2,dark);
  for(let i=0;i<4;i++) line(3+i*4,14,5+i*4,17,ink);
  rect(3,2,14,10,ink); rect(4,3,12,8,wine); rect(5,3,10,3,scarlet);
  rect(7,2,7,2,amber); rect(7,6,16,5,ink); rect(10,7,11,2,steel);
  rect(19,5,5,7,ink); rect(20,7,4,3,scarlet); rect(5,6,3,3,gold);
}

function drone({rect,line},t) {
  for(const x of [0,16]) {
    rect(x,1,6,11,ink);
    rect(x+1,3,4,7,rust);
    rect(x+1,1,4,3,scarlet);
    rect(x+1,12,4,1,amber);
    rect(x+2,13,2,1+floor(t/3)%4,gold);
    line(x-3,0,x+8,0,dark,1);
    rect(x-3+floor(t/3)%4,0,8,1,snow);
  }
  rect(4,3,14,9,ink); rect(7,2,8,12,ink);
  rect(6,4,10,6,rust); rect(7,3,8,2,scarlet);
  rect(7,6,8,4,ink); rect(8,7,6,2,amber); rect(10,7,3,1,white);
  rect(9,11,4,2,steel);
}

function heavy({rect,line,disc},e,t,w,h) {
  const boss=e.type==="boss", cx=w/2, cy=round(h*.45);
  const trim=boss?[null,scarlet,"#cd72fa",amber][e.phase]:e.hover?violet:scarlet;
  // Piston legs, plated shoulders and exposed turbine.
  for(const d of [-1,1]) {
    const x=cx+round(w*.3)*d;
    line(cx-5,cy,x-5,h-12,ink,10);
    rect(x-7,h-17,14,14,ink); rect(x-6,h-16,12,8,steel);
    for(let i=0;i<3;i++) rect(x-4,h-14+2*i,8,1,ink);
    rect(x-8,h-6,17,6,ink); rect(x-6,h-5,13,2,trim);
    rect(x-7,5,14,cy,ink);
    rect(x-5,7,10,cy-2,dark);
    rect(x-4,9,8,2,trim);
    rect(x-3,0,6,9,ink); rect(x-2,1,4,3,trim);
    const rise=round(sin(t/8)*3);
    if(e.hover) {
      // Twin lift nacelles and flashing rotor tips distinguish a Sky Warden.
      rect(x-8,2,17,4,ink); rect(x-7,3,15,1,trim);
      rect(x-8+(t*3)%12,3,5,1,snow);
      rect(x-7,12,14,18,ink);
      for(let j=0;j<4;j++) rect(x-5,14+j*4,10,2,j===floor(t/4)%4?white:trim);
    }
    if(e.hover||(boss&&e.phase===3)) {
      rect(x-5,h,10,3,trim); rect(x-3,h,6,5+rise,gold);
      rect(x-1,h,2,8+rise,white);
    }
    if(boss) {
      line(x,19,x+d*10,4+rise,ink,3);
      rect(x+d*10-1,4+rise,5,3,trim);
      for(let i=0;i<3;i++) {
        const a=cy-14+i*13;
        rect(x-12,a,24,10,ink); rect(x-11,a+2,21,6,wine);
        rect(x-11,a+1,19,2,trim); rect(x-10,a+4,7,2,gold);
      }
    }
  }
  const radius=boss?22:15;
  disc(cx,cy,radius,ink);
  disc(cx,cy,radius-2,steel);
  disc(cx,cy,radius-4,dark);
  for(let j=0;j<10;j++) {
    const angle=t/26+j*Math.PI/5, r=radius-6;
    rect(cx+cos(angle)*r-1,cy+sin(angle)*r-1,3,3,trim);
  }
  disc(cx,cy,radius-7,ink);
  disc(cx,cy,radius-9,e.flash?white:trim);
  disc(cx,cy,radius-12,gold);
  rect(cx-5,cy-1,10,2,white);
  if(boss) {
    rect(cx-9,0,18,14,ink); rect(cx-8,2,16,6,trim);
    rect(cx-6,9,12,2,gold); rect(cx-3,9,6,1,white);
  }
}

function enemy(b,e,t) {
  const {ctx,rect,line}=b;
  const x=px(e.x),y=px(e.y),w=px(e.w),h=px(e.h);
  if(e.hp<=0) {
    if(e.flash) burst(b,x+w/2,y+h/2,e.flash,w*.72);
    return;
  }
  // A live gate still blocks passage below an airborne opponent.
  if(e.gate&&y+h<GROUND) {
    rect(x,y+h,3,GROUND-y-h,"#cb68f37a");
    for(let i=y+h+t%8;i<GROUND-2;i+=8) rect(x+1,i,1,3,violet);
    rect(x,GROUND-3,w,3,ink);
    rect(x+1,GROUND-2,w-2,1,violet);
  }
  ctx.save();
  ctx.translate(x+(e.dir<0?w:0),y);
  if(e.dir<0) ctx.scale(-1,1);
  if(e.type==="walker") walker(b,t);
  else if(e.type==="sentry") sentry(b);
  else if(e.type==="drone") drone(b,t);
  else heavy(b,e,t,w,h);
  if(e.flash) {
    const a=3+(4-e.flash)*2;
    for(const j of [-1,1]) {
      line(w,h/2+j*2,w+a,h/2+j*a,gold,2);
      line(w-2,h/2+j*2,w+a-2,h/2+j*a,white);
    }
    rect(w-1,h/2,2*a,2,white);
  }
  ctx.restore();
  if(e.cooldown<=16&&e.active) {
    rect(x+w/2-4,y-13,9,11,ink);
    text(b,x+w/2-2,y-11,"!",t%6<3?gold:scarlet);
  }
}

function power(b,x,y,type) {
  const {rect,disc}=b;
  const color=colors[type];
  disc(x,y,8,ink);
  disc(x,y,7,color);
  disc(x,y,6,ink);
  if(type==="health") {
    rect(x-4,y-1,9,3,color); rect(x-1,y-4,3,9,color);
  } else if(type==="secret") {
    for(let i=-4;i<=4;i++) rect(x-4+abs(i),y+i,9-abs(i)*2,1,color);
    rect(x-1,y-1,3,3,white);
  } else text(b,x-2,y-3,type[0],color);
}

function crate(b,c) {
  const {rect,line}=b;
  const x=px(c.x),y=px(c.y);
  if(c.hp<=0) {
    if(c.flash) burst(b,x+10,y+10,c.flash,11);
    return;
  }
  rect(x,y,20,20,ink);
  rect(x+1,y+1,18,18,c.flash?white:amber);
  rect(x+1,y+1,18,2,gold);
  rect(x+3,y+3,14,14,"#8c4952");
  line(x+3,y+3,x+15,y+15,gold,2);
  line(x+3,y+15,x+15,y+3,gold,2);
  if(c.drop) power(b,x+10,y+10,c.drop);
}

function catwalk({rect,line},x,y,w,h) {
  rect(x,y,w,h,ink);
  rect(x,y,w,2,"#ffe4a7");
  rect(x+2,y+2,w-4,2,amber);
  rect(x+2,y+5,w-4,2,steel);
  for(let a=x+8;a<x+w-7;a+=13) {
    line(a,y+9,a+4,y+5,ink,2);
    rect(a-2,y+5,2,2,white);
  }
  for(const a of [x+1,x+w-9]) {
    rect(a,y+2,8,h-2,ink);
    rect(a+1,y+4,6,3,gold);
  }
}

function hazard({rect},x,y,w,h,t) {
  rect(x,y+1,w,h+5,wine);
  rect(x,y+2,w,h,scarlet);
  rect(x,y+4,w,3,amber);
  for(let a=x;a<x+w-2;a+=3) {
    const h=round(sin(a+t/6)*1.5);
    rect(a,y+h,3,2,amber);
    rect(a,y+2+h,3,2,white);
    if((a+t)%7<2) rect(a,y-3-(a+t)%11,1,2,gold);
  }
}

function beacon(b,x,label,color) {
  const {rect,line}=b;
  rect(x,GROUND-45,5,45,ink);
  rect(x+1,GROUND-44,1,44,steel);
  rect(x-2,GROUND-47,9,5,ink);
  rect(x-1,GROUND-46,7,3,color);
  rect(x-14,GROUND-37,label.length*6+19,13,ink);
  text(b,x-11,GROUND-34,label,color);
  const a=x+label.length*6-4;
  line(a,GROUND-34,a+3,GROUND-31,color,2);
  line(a+3,GROUND-31,a,GROUND-28,color,2);
}

function shots(b,s) {
  const {disc,line}=b;
  for(const shot of s.bullets) {
    const x=px(shot.x+shot.w/2),y=px(shot.y+shot.h/2);
    const r=px(shot.w/2),color=colors[shot.type];
    line(x-1,y-1,x-px(shot.dx*1.6)-1,y-px(shot.dy*1.6)-1,color,2);
    disc(x,y,r+1,ink); disc(x,y,r,color); disc(x,y,r-1,white);
  }
  for(const shot of s.incoming) {
    const x=px(shot.x)+3,y=px(shot.y)+3;
    line(x-1,y-1,x-px(shot.dx*2)-1,y-px(shot.dy*2)-1,scarlet,3);
    disc(x,y,5,"#ff333355"); disc(x,y,4,wine);
    disc(x,y,3,scarlet); disc(x,y,2,white);
  }
}

function panel({rect},x,y,w,h,trim) {
  rect(x+2,y,w-4,h,ink);
  rect(x,y+2,w,h-4,ink);
  rect(x+4,y+h-1,w-8,1,dark);
  rect(x+4,y+h-1,12,1,trim);
}

function hud(b,s,l) {
  const {ctx,rect}=b;
  // Give a high jump precedence over HUD chrome.
  ctx.save();
  if(s.p.y<34*U) ctx.globalAlpha=.18;
  panel(b,7,7,111,25,ice);
  ctx.save();
  ctx.translate(10,9); ctx.scale(2,2);
  helmet(b,0,0);
  rect(1,9,8,1,scarlet);
  ctx.restore();
  for(let i=0;i<MAX_HP;i++) {
    const x=38+i*9;
    rect(x,12,8,6,i<s.hp?(s.hp<=2?scarlet:"#38d9bb"):dark);
    if(i<s.hp) rect(x,12,8,2,s.hp<=2?amber:ice);
  }
  text(b,38,21,s.gun,colors[s.gun]);
  if(s.gun!=="pulse") text(b,97,21,s.ammo.toString().padStart(2,"0"));
  else {
    for(const x of [97,102]) {
      rect(x,22,6,5,white); rect(x+1,23,4,3,ink);
    }
    rect(102,22,1,1,ink); rect(102,26,1,1,ink);
  }
  panel(b,175,7,130,21,gold);
  const label="0"+(s.level+1)+" / "+l.name;
  text(b,240-label.length*3,11,label);
  rect(183,22,114,2,dark);
  rect(183,22,max(2,round(s.p.x/(l.exit*U)*114)),2,gold);
  panel(b,380,7,93,21,amber);
  text(b,386,14,String(s.score).padStart(6,"0"));
  power(b,441,17,"secret");
  text(b,452,14,s.secrets+"/3",gold);
  ctx.restore();
  const gate=s.enemies.find(e=>e.gate&&e.hp&&e.active);
  if(gate) {
    const boss=gate.type==="boss";
    const lifted=gate.hover||(boss&&gate.phase===3);
    const left=lifted?54:101, color=gate.hover?violet:scarlet;
    const label=boss?"UMBRA ENGINE "+gate.phase:gate.hover?"SKY WARDEN":"WARDEN";
    panel(b,left,242,480-2*left,20,color);
    text(b,left+7,248,label,boss?gold:color);
    rect(left+98,248,172,7,dark);
    rect(left+98,248,round(172*gate.hp/gate.maxHp),7,color);
    if(boss) for(const x of [155,212]) rect(left+x,248,1,7,ink);
    if(lifted) {
      text(b,336,248,"JUMP OR AIM",white);
      b.line(407,255,414,248,gold,2);
      rect(408,248,8,2,gold); rect(414,248,2,8,gold);
    }
  }
}

export function render(ctx,s,ghost=null) {
  const b=brush(ctx), l=LEVELS[s.level], cam=camera(s), t=s.tick;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  landscape(b,s.level,cam,t);
  deck(b,cam,s.level);
  ctx.save();
  ctx.translate(-cam,0);
  const visible=(x,w)=>x+w>=cam-30&&x<cam+510;
  for(const a of l.platforms) if(visible(a[0],a[2])) catwalk(b,...a);
  for(const a of l.hazards) if(visible(a[0],a[2])) hazard(b,...a,t);
  if(s.category==="practice") beacon(b,l.checkpoint,s.checkpoint?"SAVED":"CHECK",s.checkpoint?ice:gold);
  beacon(b,l.exit,"EXIT",ice);
  for(const c of s.crates) if(visible(px(c.x),20)) crate(b,c);
  for(const e of s.enemies) if(visible(px(e.x),px(e.w))) enemy(b,e,t);
  for(const k of s.pickups) power(b,px(k.x)+7,px(k.y)+7+round(1.5*sin(t/9)),k.type);
  if(ghost) rival(b,ghost);
  runner(b,s.p,px(s.p.x),px(s.p.y),t,s.gun,t-s.lastShot<=2);
  shots(b,s);
  ctx.restore();
  hud(b,s,l);
  ctx.restore();
}

// Original sprites and lettering shared with THE RESISTANCE.
export {text, helmet, rival, burst, walker, sentry, drone, heavy, power, crate,
  catwalk, hazard, beacon, panel};
