// Read-only presentation of an IRON FRONT expansion snapshot.
import {brush, deck, ink, ice, gold, white} from "../iron/art.js";
import {text, helmet, rival, burst, walker, sentry, drone, heavy, power, crate,
  catwalk, hazard, beacon, panel} from "../iron/render.js";
import {GROUND as originalFloor} from "../iron/levels.js";
import {overlap} from "../platform/sim.js";
import {GROUND, LEVELS} from "./levels.js";
import {U, previewVolley} from "./sim.js";
import {WEAPONS, MAX_HP, SHIELD_TICKS, BOOST_TICKS} from "./combat.js";
import {scenery} from "./art.js";

const {abs, sin, cos, floor, round, min, max, sign} = Math;
const px = v=>round(v/U);
const red="#ff5551", violet="#e399ff", rose="#fd73ad", green="#75ff99";
const steel="#6280a2", slate="#354b6e", amber="#ff903d", teal="#248ea2";
const colors={pulse:ice, prism:violet, arc:gold, rapid:green, thermal:amber, burst:rose,
  nova:"#ffdf8f", echo:"#68ceff", boost:rose, shield:ice, ammo:green};

function camera(s) {
  const l=LEVELS[s.level];
  // Follow the feet so a change of stance never moves the horizon.
  return {
    x:min(l.width-480,max(0,px(s.p.x)-138)),
    y:min(l.height-270,max(0,px(s.p.y+s.p.h)-166))
  };
}

export function playerCenter(s) {
  const cam=camera(s);
  return {x:px(s.p.x+s.p.w/2)-cam.x, y:px(s.p.y+s.p.h/2)-cam.y};
}

function ring({rect},x,y,r,color,offset=0) {
  for(let i=0;i<48;i++) {
    const angle=offset+i*Math.PI/24;
    rect(x+cos(angle)*r,y+sin(angle)*r,2,2,color);
  }
}

function star({rect,line},x,y,r,color) {
  line(x-r,y,x+r,y,color);
  line(x,y-r,x,y+r,color);
  rect(x-1,y-1,3,3,white);
}

// All weapon parts use the same local aim basis, with a separate shoulder
// offset to keep the visor readable when pointing straight up.
function emitter(b,s,t,y) {
  const {line,rect,disc}=b, {p,gun}=s;
  const d=p.ax&&p.ay?Math.SQRT1_2:1;
  const ax=abs(p.ax)*d,ay=p.ay*d;
  const color=colors[gun], flash=t-s.lastShot<3;
  const length={pulse:17,prism:16,arc:19,rapid:20,thermal:14,burst:18}[gun]-(flash?2:0);
  const X=(a,h=0)=>(ax?1:6)+ax*a-ay*h;
  const Y=(a,h=0)=>y+ay*a+ax*h;
  function barrel(from,to,offset,width,c) {
    const r=floor(width/2);
    line(X(from,offset)-r,Y(from,offset)-r,X(to,offset)-r,Y(to,offset)-r,c,width);
  }
  barrel(0,length,0,5,ink);
  barrel(1,length-2,0,3,steel);
  barrel(2,length-3,-1,1,white);
  barrel(4,length-1,0,1,color);
  if(gun==="prism"||gun==="burst") {
    for(const n of [-2,2]) {
      barrel(9,length,n,3,ink);
      barrel(10,length,n,1,color);
    }
  } else if(gun==="arc"||gun==="thermal") {
    barrel(8,length-4,0,7,ink);
    for(let i=7;i<length-2;i+=3) barrel(i,i+1,0,5,color);
  } else if(gun==="rapid") {
    barrel(4,7,3,4,ink); barrel(4,6,3,2,green);
    barrel(9,15,-2,2,green);
  }
  disc(X(length),Y(length),2,ink);
  disc(X(length),Y(length),1,color);
  if (flash) star(b,X(length+4),Y(length+4),5,color);
  // The two points bracket the selected rotary direction even between shots.
  if(s.profile==="rotary") for(const n of [-2,2]) rect(X(27,n),Y(27,n),2,2,white);
}

function runner(b,s) {
  const {ctx,rect,line}=b, p=s.p, t=s.tick;
  const x=px(p.x)+7, y=px(p.y), h=px(p.h), facing=p.ax||p.facing;
  const ladder=p.climbing, low=p.crouch, air=!ladder&&!p.grounded;
  const walk=sin(px(p.x)*.17)*facing, climb=sin(y*.38);
  const stride=ladder?3:low?5:air?5:p.vx?round(walk*5):4;
  const bob=low?-2:ladder?0:air?sign(p.vy):p.vx?round(abs(walk)):Number(t%105>86);
  ctx.save();
  ctx.translate(x,y); ctx.scale(facing,1);
  if(p.inv&&t%8>3) ctx.globalAlpha=.56;
  if(p.grounded) rect(-10,h-1,20,1,"#15182e88");
  for(const j of [-1,1]) {
    const knee=low?9:17, dx=j*stride-(low?2:0);
    const dy=h-(ladder?3+round(3*j*climb):air&&j<0?6:0);
    line(j*2-2,knee-1,dx-2,dy-4,ink,5);
    rect(dx-3,dy-4,7,4,ink); rect(dx-2,dy-2,5,1,white);
    rect(dx-2,dy-6,4,3,j<0?steel:ice);
    if(ladder) {
      const grip=5-round(j*climb*4);
      line(j*3-1,13,j*7-1,grip,ink,4);
      rect(j*7-1,grip,3,3,ice);
    }
  }
  ctx.translate(0,bob);
  rect(-6,8,12,low?5:11,ink);
  rect(-5,10,10,low?3:7,teal);
  if(!low) {
    rect(-5,16,10,2,slate); rect(0,16,3,2,gold);
    rect(-8,8,4,9,ink); rect(-7,9,2,6,steel);
  }
  for(let j=0;j<9;j++) {
    const wave=round(1.6*sin(j*.72-t/6));
    const edge=7+wave-(air?sign(p.vy)*round(j*.55):0);
    rect(-5-j*2,edge,2,3,j%3?red:"#a5364a");
    rect(-5-j*2,edge,2,1,amber);
  }
  helmet(b,low?0:-5,0);
  rect(-5,9,12,2,red); rect(-3,9,5,1,amber);
  const elbow=low?10:12;
  emitter(b,s,t,elbow);
  rect(-5,elbow-1,8,5,ink); rect(-4,elbow,6,2,ice);
  if(s.upgrade) rect(-4,elbow,2,2,gold);
  if(s.boost) for(let i=0;i<3;i++) rect(-10-(t+i*5)%15,elbow+i*3,5,1,rose);
  ctx.restore();
  if(s.shield) ring(b,x,y+h/2,17,"#81f6ffff",t/37);
}

function key({rect},x,y) {
  rect(x-5,y-3,6,6,gold); rect(x-3,y-1,2,2,ink);
  rect(x,y-1,6,2,gold); rect(x+2,y,1,3,gold); rect(x+5,y,1,2,gold);
  rect(x-4,y-3,4,1,white);
}

function pickup(b,x,y,type) {
  const {disc,rect}=b;
  if(type==="secret"||type==="health") {
    power(b,x,y,type);
    return;
  }
  const c=type==="key"?gold:colors[type];
  disc(x,y,8,ink); disc(x,y,7,c); disc(x,y,6,ink);
  if(type==="key") key(b,x,y);
  if(type==="ammo") for(let i=-3;i<=3;i+=3) rect(x+i-1,y-3,2,7,c);
  if(type==="boost") star(b,x,y,5,c);
  if(type==="shield") {
    rect(x-3,y-3,7,5,c); rect(x-2,y+2,5,1,c); rect(x-1,y+3,3,1,c);
  }
}

function ladder({line,rect},x,y,w,h) {
  for(const a of [x,x+w-4]) {
    rect(a,y,4,h,ink); rect(a+1,y,2,h,steel);
    for(let j=y;j<y+h;j+=32) rect(a,j,4,4,gold);
  }
  for(let j=y+4;j<y+h-2;j+=8) {
    rect(x+3,j,w-6,4,ink);
    rect(x+3,j+1,w-6,1,"#fdb864");
    rect(x+3,j+2,w-6,1,"#b96945");
  }
  // Chevron plates sit on the ladder itself, separate from the catwalk lip.
  for(const a of [y+12,y+h-16]) {
    line(x+5,a+5,x+10,a,ice,2);
    line(x+10,a,x+15,a+5,ice,2);
  }
}

function lift(b,l) {
  const {rect,line}=b;
  const x=px(l.x),y=px(l.y),w=px(l.w),h=px(l.h),bottom=px(l.homeY),travel=px(l.travel);
  for(const a of [x+6,x+w-8]) {
    rect(a,bottom-travel,3,travel,"#111d36aa");
    for(let j=bottom-travel;j<bottom;j+=9) rect(a,j,2,3,steel);
    rect(a-3,bottom-travel,9,4,teal);
  }
  rect(x,y,w,h,ink); rect(x,y,w,2,ice); rect(x+1,y+2,w-2,2,teal);
  for(let j=x+8;j<x+w-6;j+=12) {
    line(j-3,y+8,j,y+5,ice);
    line(j,y+5,j+3,y+8,ice);
  }
}

function prisoner(b,s) {
  const {rect,line}=b, k=s.prisoner;
  const x=px(k.x),y=px(k.y), t=s.tick;
  rect(x,y,28,32,ink); rect(x+2,y+2,24,28,slate);
  rect(x+4,y+3,20,26,"#142137");
  if(!k.freed) {
    // The captive waves through the bars in a bright rescue suit.
    const arm=12+round(2*sin(t/9));
    line(x+16,y+18,x+22,y+arm,gold,2);
    rect(x+9,y+16,10,9,gold); rect(x+10,y+11,8,6,"#e49a73");
    rect(x+9,y+8,10,4,amber); rect(x+8,y+11,12,1,white);
    rect(x+12,y+13,5,1,ink);
    rect(x+9,y+25,3,4,steel); rect(x+16,y+25,3,4,steel);
    for(let i=0;i<4;i++) rect(x+4+i*6,y+4,2,25,steel);
  }
  rect(x+3,y+1,22,2,k.freed?green:amber);
  const label=k.freed?"FREE":s.inReach?s.keys?"RESCUE / 1 KEY":"NEED 1 KEY":"CELL";
  const w=label.length*6+8;
  panel(b,x+14-w/2,y-17,w,14,k.freed?green:gold);
  text(b,x+18-w/2,y-14,label,k.freed?green:gold);
}

function hopper({line,rect,disc},e) {
  for(const d of [-1,1]) {
    const foot=e.y<e.homeY?4:7;
    line(8,7,7+d*6,10,ink,4);
    line(8+d*6,11,8+d*foot,16,amber,2);
    rect(7+d*foot,15,5,3,ink);
  }
  disc(9,7,7,ink); disc(9,7,5,"#a73f54");
  rect(7,3,8,2,red); rect(9,6,6,3,ink); rect(11,7,4,1,gold);
  rect(3,0,3,8,ink); rect(4,0,1,6,amber);
}

function kite({line,rect},t) {
  const wing=2+round(2*sin(t/7));
  for(const d of [-1,1]) {
    line(10,9,10+d*10,wing,ink,5);
    line(11,10,11+d*10,wing+1,rose,2);
    line(11,12,11+7*d,11,ink,3);
    rect(11+d*9,wing+1,2,4,violet);
  }
  rect(9,1,6,15,ink); rect(10,3,4,10,"#be384e"); rect(11,13,2,2,amber);
  rect(8,6,9,4,ink); rect(10,7,5,2,white);
}

function hauler({rect,line,disc},e,t) {
  const trim=e.phase===1?gold:e.phase===2?amber:red;
  // Rolling treads beneath two banks of shutters.
  rect(0,37,50,15,ink); rect(4,50,42,4,ink);
  rect(2,39,46,11,slate);
  for(let j=0;j<5;j++) {
    const x=7+j*9;
    disc(x,44,4,ink); disc(x,44,2,steel);
    rect(x,43+round(sin(t/8+j)),1,1,white);
    rect(x-3,51,6,2,steel);
  }
  rect(4,15,41,23,ink); rect(8,9,32,7,ink);
  rect(1,18,19,16,slate); rect(3,15,15,4,trim);
  rect(8,3,9,12,ink); rect(10,4,5,7,steel);
  rect(21,0,14,14,ink); rect(22,3,12,6,slate);
  for(let j=0;j<3;j++) {
    rect(5,22+j*4,10,2,ink);
    rect(35,12+j*9,15,8,ink);
    rect(36,14+j*9,14,4,steel);
    rect(43,14+j*9,6,2,trim);
    line(23+j*4,4,21+j*4,7,trim);
  }
  disc(27,24,11,ink); disc(27,24,9,trim); disc(27,24,7,slate);
  if(!e.shielded) {
    disc(27,24,5,green); disc(27,24,3,white);
  } else {
    for(let i=0;i<3;i++) rect(21,19+4*i,12,2,steel);
  }
}

function oracle({rect,line,disc},e,t) {
  const trim=e.phase===1?violet:e.phase===2?rose:amber;
  // Faceted wings enclosing a single aperture.
  for(let i=-25;i<=25;i++) {
    const h=35-abs(i);
    rect(32+i,36-h,1,2*h,ink);
    rect(32+i,38-h,1,2*h-4,i<0?slate:"#5a316f");
    rect(32+i,38-h,1,1,trim);
  }
  for(const d of [-1,1]) {
    const edge=32+27*d, dy=round(4*sin(t/10));
    line(edge-3,14+dy,edge-3,52-dy,ink,7);
    for(let j=0;j<5;j++) {
      const y=18+j*9+dy;
      line(edge,y,edge-6*d,y-5,trim,2);
    }
    rect(30+d*12,52,5,12,ink); rect(31+d*12,60,3,6,trim);
  }
  disc(32,35,19,ink); disc(32,35,17,trim); disc(32,35,15,"#35214e");
  const h=e.shielded?1:8;
  for(let i=-12;i<=12;i++) {
    const a=h*(1-abs(i)/14);
    rect(32+i,35-a,1,2*a,white);
  }
  if(!e.shielded) {
    disc(32,35,7,teal); disc(32,35,5,green); disc(32,35,3,ink); rect(33,32,2,2,white);
  }
}

function explosion(b,x,y,size,ttl) {
  const {line,disc}=b, age=18-ttl;
  burst(b,x,y,ttl,size*.66);
  for(let i=0;i<6;i++) {
    const a=i*5, d=(age+i)*size*.054;
    const X=x+cos(a)*d, Y=y+sin(a)*d-age*.7;
    line(X,Y,X+cos(a)*ttl*.65,Y+sin(a)*ttl*.65,i%2?gold:white);
    if(ttl>5) disc(X,Y,round(ttl*size/164),i%2?red:amber);
  }
  if(ttl>10) star(b,x,y,size*.66,white);
}

function barricade(b,c) {
  const {rect,line}=b;
  const x=px(c.x),y=px(c.y),w=px(c.w),h=px(c.h);
  if(!c.hp) {
    if(c.flash) explosion(b,x+w/2,y+h/2,w,c.flash);
    return;
  }
  rect(x,y,w,h,ink);
  rect(x+2,y+2,w-4,h-4,slate);
  for(const a of [x+1,x+w-5]) {
    rect(a,y+1,4,h-1,steel);
    rect(a,y+1,1,h-1,white);
  }
  for(const j of [0,1,2]) {
    const top=y+9+j*9;
    rect(x+5,top,w-10,8,ink);
    rect(x+6,top+1,w-12,5,c.hp>j*3?steel:slate);
    for(let k=0;k<3;k++) rect(x+8+k*5,top+2,3,2,c.hp>j*3+k?red:ink);
  }
  rect(x,y,w,8,ink);
  for(let j=0;j<3;j++) line(x+2+j*8,y+5,x+6+j*8,y+1,gold,2);
  if(c.hp<=6) {
    line(x+12,y+8,x+17,y+17,ink,2);
    line(x+17,y+17,x+9,y+25,ink,2);
  }
  if(c.hp<=3) line(x+9,y+25,x+18,y+h-2,ink,2);
  if(c.flash) star(b,x,y+h*.65,4+c.flash,amber);
}

// Project from this tick's positions only. A tracking volley can still turn
// during its wind-up, so the paths update on every frame until release.
function warning({rect},s,e) {
  const cover=s.crates.filter(c=>c.barricade&&c.hp);
  for(const orb of previewVolley(s,e)) {
    for(let i=1;i<=80;i++) {
      const probe={x:orb.x+orb.dx*i,y:orb.y+orb.dy*i,w:orb.w,h:orb.h};
      if(probe.y>=GROUND*U || cover.some(c=>overlap(probe,c))) break;
      if(i%5!==s.tick%5) continue;
      const X=px(probe.x+orb.w/2),Y=px(probe.y+orb.h/2);
      rect(X-2,Y-1,5,3,"#74284099");
      rect(X-1,Y,3,1,e.cooldown<7?white:gold);
    }
  }
}

function machine(b,e,t) {
  const {ctx,rect,line}=b;
  const x=px(e.x),y=px(e.y),w=px(e.w),h=px(e.h);
  if(!e.hp) {
    if(e.flash) explosion(b,x+w/2,y+h/2,w,e.flash);
    return;
  }
  if(e.gate) {
    // Project the blocked lane down to the floor, even for a hovering gate.
    rect(x,y+h,3,GROUND-y-h,"#cb68f37a");
    for(let i=y+h+t%8;i<GROUND-2;i+=8) rect(x+1,i,1,3,violet);
    rect(x,GROUND-3,w,3,ink);
    rect(x+1,GROUND-2,w-2,1,violet);
  }
  ctx.save();
  ctx.translate(x+(e.dir<0?w:0),y);
  if(e.dir<0) ctx.scale(-1,1);
  switch(e.type) {
    case "walker": walker(b,t); break;
    case "sentry": sentry(b); break;
    case "drone": drone(b,t); break;
    case "hopper": hopper(b,e); break;
    case "kite": kite(b,t); break;
    case "crusher": hauler(b,e,t); break;
    case "oracle": oracle(b,e,t); break;
    default: heavy(b,e,t,w,h);
  }
  if(e.flash) {
    const r=3+(4-e.flash)*3;
    for(let i=-2;i<=2;i++) line(w-2,h/2,w+r,h/2+i*r*.65,i%2?amber:white);
    star(b,w,h/2,5,gold);
  }
  ctx.restore();
  if(e.key) {
    rect(x-9,y-15,14,9,ink); key(b,x-2,y-10);
  }
  if(e.active&&e.cooldown<=18) {
    const color=t%8<4?gold:red;
    const span=round(w*e.cooldown/18);
    rect(x+w/2-5,y-17,10,11,ink);
    text(b,x+w/2-2,y-15,"!",color);
    rect(x,y-5,w,3,ink);
    rect(x+(w-span)/2,y-4,span,1,color);
  }
  if(e.shielded) {
    for(let i=0;i<8;i++) {
      const a=y+(i*h/8+t)%h;
      line(x-4,a,x-2,a+3,ice,2);
      line(x+w+2,a,x+w,a+3,ice,2);
    }
    rect(x,y,w,h,"#55e1ff44");
  }
}

function shots(b,s) {
  const {disc,line}=b;
  for(const shot of s.bullets) {
    const x=px(shot.x+shot.w/2), y=px(shot.y+shot.h/2), type=shot.type;
    const r=px(shot.w/2), color=colors[type], dx=px(shot.dx),dy=px(shot.dy);
    line(x-1,y-1,x-dx*2-1,y-dy*2-1,color,2);
    if(type==="echo"||type==="thermal") {
      ring(b,x,y,r,color,s.tick*.09);
      if(type==="echo") ring(b,x-dx,y-dy,r-3,white);
      else disc(x,y,r-2,"#ff5e376e");
    } else {
      disc(x,y,r+1,ink); disc(x,y,r,color); disc(x,y,r-1,white);
    }
    if(WEAPONS[type].radius) star(b,x,y,r+2,color);
  }
  for(const blast of s.blasts) {
    const r=px(blast.r),x=px(blast.x),y=px(blast.y);
    const wave=r*(13-blast.ttl)/12;
    ring(b,x,y,wave,gold,s.tick*.02);
    ring(b,x,y,wave*.84,amber,s.tick*.03);
    explosion(b,x,y,r*.51,blast.ttl+4);
  }
  for(const orb of s.incoming) {
    const x=px(orb.x+orb.w/2), y=px(orb.y+orb.h/2), r=px(orb.w/2);
    line(x-1,y-1,x-px(orb.dx*2)-1,y-px(orb.dy*2)-1,red,3);
    disc(x,y,r+2,"#651034"); disc(x,y,r+1,red); disc(x,y,r-1,white);
  }
}

function objective(b,cam,x,y,label,color) {
  // A room can extend a full viewport above the road. Indicate when a
  // visible ladder, lift or service bay leads to an offscreen objective.
  x-=cam.x;
  y-=cam.y;
  if(x<0||x>480||(y>39&&y<251)) return;
  const up=y<=39, top=up?43:234;
  x=min(453,max(27,x));
  panel(b,x-23,top,46,14,color);
  text(b,x-19,top+3,label,color);
  const {line}=b, tip=top+(up?3:10);
  line(x+13,top+3,x+13,top+10,color,2);
  for(const d of [-4,4]) line(x+13+d,top+7,x+13,tip,color,2);
}

function inventory(b,s,l) {
  const {rect,ctx}=b;
  panel(b,6,6,138,31,ice);
  ctx.save();
  ctx.translate(10,11); ctx.scale(2,2); helmet(b,0,0); rect(1,9,8,1,red);
  ctx.restore();
  for(let i=0;i<MAX_HP;i++) {
    rect(39+i*10,11,9,6,i<s.hp?s.hp<=2?red:"#38d9bb":slate);
    if(i<s.hp) rect(39+i*10,11,9,2,s.hp<=2?amber:ice);
  }
  text(b,39,22,WEAPONS[s.gun].name,colors[s.gun]);
  if(s.gun==="pulse") {
    for(const x of [77,82]) {rect(x,23,6,5,white); rect(x+1,24,4,3,ink);}
    if(s.upgrade) rect(39,30,29,1,gold);
  } else text(b,77,22,String(s.ammo).padStart(2,"0"));
  rect(93,20,1,11,steel);
  text(b,99,22,WEAPONS[s.secondary].name,colors[s.secondary]);
  text(b,130,22,s.charges);
  if(s.shield) rect(39,32,round(49*s.shield/SHIELD_TICKS),2,ice);
  if(s.boost) rect(90,32,round(49*s.boost/BOOST_TICKS),2,rose);

  panel(b,172,6,136,22,gold);
  const label="0"+(s.level+1)+" / "+l.name;
  text(b,240-label.length*3,11,label);
  rect(180,22,120,2,slate);
  rect(180,22,min(120,max(2,round(s.p.x/(l.exit*U)*120))),2,gold);

  panel(b,336,6,138,31,gold);
  key(b,349,15);
  text(b,360,12,"KEYS "+s.keys,gold);
  text(b,429,12,String(s.score).padStart(6,"0"));
  text(b,344,24,"RESCUED "+s.rescues+"/"+LEVELS.length,s.prisoner.freed?green:white);
  power(b,432,26,"secret");
  text(b,445,23,s.secrets+"/"+LEVELS.length,gold);
}

function encounter(b,e) {
  const {rect,line}=b;
  const title={crusher:"RAM HAULER",oracle:"GLASS ORACLE",boss:"UMBRA ENGINE",
    warden:e.hover?"SKY WARDEN":"WARDEN"}[e.type];
  const high=px(e.y+e.h)<GROUND-16;
  const alert=e.cooldown<=18;
  const cue=!e.active?"DROP DOWN":e.shielded?"SHIELD / DODGE":
    alert?"INCOMING":high?"AIM":"OPEN / FIRE";
  const trim=!e.active?gold:e.shielded?ice:alert?amber:green;
  panel(b,46,242,388,20,trim);
  text(b,54,248,title+(e.type==="warden"?"":" "+e.phase));
  rect(151,248,171,7,slate);
  rect(151,248,round(171*e.hp/e.maxHp),7,e.shielded?ice:red);
  text(b,334,248,cue,trim);
  if(cue==="AIM") {
    line(356,255,363,248,trim,2);
    rect(357,248,8,2,trim); rect(363,248,2,8,trim);
    text(b,373,248,"OR JUMP",trim);
  }
}

export function render(ctx,s,ghost=null) {
  const b=brush(ctx), cam=camera(s), l=LEVELS[s.level], t=s.tick;
  const visible=(x,w)=>x+w>=cam.x-42&&x<cam.x+522;
  const gate=s.enemies.find(e=>e.gate&&e.hp&&(e.active||e.x-s.p.x<100*U));
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  scenery(b,s.level,cam.x,l.height-270-cam.y,t);
  ctx.save();
  ctx.translate(0,GROUND-originalFloor-cam.y);
  deck(b,cam.x,l.theme);
  ctx.translate(-cam.x,0);
  if(s.category==="practice") beacon(b,l.checkpoint,s.checkpoint?"SAVED":"CHECK",s.checkpoint?ice:gold);
  ctx.translate(0,l.exitY-GROUND);
  beacon(b,l.exit,"EXIT",ice);
  ctx.restore();

  ctx.save();
  ctx.translate(-cam.x,-cam.y);
  for(const a of l.ladders) if(visible(a[0],a[2])) ladder(b,...a);
  for(const a of l.platforms) if(visible(a[0],a[2])) catwalk(b,...a);
  for(const a of l.hazards) if(visible(a[0],a[2])) hazard(b,...a,t);
  for(const k of s.lifts) if(visible(px(k.x),px(k.w))) lift(b,k);
  if(visible(px(s.prisoner.x),28)&&px(s.prisoner.y)+32>cam.y+30) prisoner(b,s);
  for(const c of s.crates) if(visible(px(c.x),px(c.w))) {
    if(c.barricade) {
      barricade(b,c);
      continue;
    }
    // The Resistance marks each breakable supply box with its contents.
    crate(b,{...c,drop:null});
    if(c.hp&&c.drop) pickup(b,px(c.x)+10,px(c.y)+10,c.drop);
  }
  if(gate?.active&&gate.cooldown<=18) warning(b,s,gate);
  for(const e of s.enemies) if(visible(px(e.x),px(e.w))) machine(b,e,t);
  for(const k of s.pickups) if(visible(px(k.x),14)) {
    pickup(b,px(k.x)+7,px(k.y)+7+round(1.5*sin(t/9)),k.type);
  }
  if(ghost) rival(b,ghost);
  runner(b,s);
  shots(b,s);
  ctx.restore();
  if(!s.prisoner.freed) objective(b,cam,px(s.prisoner.x)+14,px(s.prisoner.y)+12,"CELL",gold);
  const diamond=s.pickups.find(k=>k.type==="secret");
  if(diamond) objective(b,cam,px(diamond.x)+7,px(diamond.y)+7,"GEM",gold);
  objective(b,cam,l.exit,l.exitY-32,"EXIT",ice);
  ctx.save();
  if(px(s.p.y)-cam.y<39) ctx.globalAlpha=.22;
  inventory(b,s,l);
  ctx.restore();
  if(gate) encounter(b,gate);
  ctx.restore();
}
