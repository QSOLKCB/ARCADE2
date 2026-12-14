// Orison's engineering drawings. Geometry comes from the snapshot. Tile wear,
// spinning machinery and emergency lighting depend only on coordinates and time.
import {text} from "../iron/render.js";
import {brush} from "../iron/art.js";
import {U} from "./levels.js";

const {floor,round,sin,cos,min,max,PI}=Math;
export const ink="#080f1c",aqua="#46ffe4",amber="#ff9a43",gold="#ffdc6b",
  alert="#ff4764",white="#fffde4",steel="#8fa6bc";
export const px=v=>round(v/U);
export const box=a=>[px(a.x),px(a.y),px(a.w),px(a.h)];
export const middle=a=>[px(a.x+a.w/2),px(a.y+a.h/2)];
// Seam, plate, worn plate, stencil, machine shadow, casing, bevel, lamp, signal.
const palettes=[
  ["#132134","#24374b","#2a4054","#426075","#162334","#475c77","#7792ac","#51ebff","#ef8b32"],
  ["#132735","#24444b","#284e55","#4d7a79","#152d38","#5b8488","#a5c3b8","#5dffd3","#fd6a69"],
  ["#231d2a","#3c3032","#483837","#745042","#271a26","#865044","#c69565","#ffc64f","#ff6a2a"],
  ["#141e24","#233232","#2b3c39","#3a6156","#171929","#3f5458","#708d6d","#ceff6a","#df559b"],
  ["#19132d","#282643","#342e53","#584973","#16152d","#524985","#8576af","#83b7ff","#cd83ff"],
  ["#200f1c","#3c2231","#492633","#743240","#240f20","#703246","#b5605d","#ff664b","#ffbb44"]
].map(([seam,tile,plate,paint,shadow,body,edge,lamp,signal])=>
  ({seam,tile,plate,paint,shadow,body,edge,lamp,signal}));

export function glow({ctx,rect},x,y,r,color,opacity="56") {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+opacity);
  g.addColorStop(1,color+"00");
  rect(x-r,y-r,r*2,r*2,g);
}
export function corners({rect},x,y,w,h,c,n=4) {
  for(const i of [0,1]) for(const j of [0,1]) {
    rect(x+(w-n)*i,y+(h-1)*j,n,1,c);
    rect(x+(w-1)*i,y+(h-n)*j,1,n,c);
  }
}
function chamfer({rect},x,y,w,h,c,n=5) {
  rect(x,y+n,w,h-2*n,c);
  for(let i=0;i<n;i++) {
    rect(x+n-i,y+i,w-2*(n-i),1,c);
    rect(x+n-i,y+h-1-i,w-2*(n-i),1,c);
  }
}
function fan(b,x,y,r,c,t) {
  const {disc,line}=b;
  disc(x,y,r,c.edge);
  disc(x,y,r-1,ink);
  for(let k=0;k<6;k++) {
    const a=k*PI/3+t/17;
    line(x+cos(a)*2-1,y+sin(a)*2-1,x+cos(a+.45)*(r-3)-1,y+sin(a+.45)*(r-3)-1,c.body,3);
    line(x+cos(a)*2,y+sin(a)*2,x+cos(a+.45)*(r-3),y+sin(a+.45)*(r-3),c.edge);
  }
  disc(x,y,3,c.shadow);
  disc(x,y,1,c.lamp);
}

function floorTiles(b,c,x,y,w,h,seed) {
  const {rect}=b;
  rect(x,y,w,h,c.seam);
  // Keep fasteners low contrast so warning marks read over the seams.
  for(let j=0;j<6;j++) for(let i=0;i<10;i++) {
    const k=(i*53+j*97+seed*19+i*j*13+i*i*7)%31;
    const X=x+i*40,Y=y+j*40;
    rect(X+1,Y+1,39,39,k%4?c.tile:c.plate);
    rect(X+1,Y+1,39,1,c.plate);
    rect(X+2,Y+2,2,2,c.seam);
    rect(X+37,Y+37,2,2,c.seam);
    if(k<3) {
      rect(X+10,Y+13,21,15,c.seam);
      for(let h=0;h<4;h++) rect(X+11,Y+14+h*3,19,2,c.plate);
      rect(X+10,Y+28,21,1,c.paint);
    } else if(k%4===0) {
      for(let m=0;m<4;m++) {
        rect(X+4+(k*m*3)%27,Y+4+(k*m*7)%30,3,1,c.paint);
        rect(X+6+(k*m*3)%27,Y+5+(k*m*7)%30,4,1,c.seam);
      }
    }
  }
}

// Features recessed under the gratings are walkable. The cover layer below
// is the only one which draws solid props.
function underfloor(b,c,n,X,Y,seed) {
  const {rect,line,disc}=b;
  for(const k of [-1,1]) for(const d of [-1,1]) {
    const x=X+k*102,y=Y+d*60;
    if(n===0) {
      // Black-and-copper landing zone corners and flush tie-downs.
      const a=X+k*66,v=Y+d*60;
      for(let j=0;j<5;j++) {
        line(a+k*j*5,v,a+k*(5*j+3),v-d*3,"#96623b",2);
      }
      for(let j=0;j<3;j++) {
        const u=X+k*(114+j*14);
        disc(u,y,4,c.seam);
        disc(u,y-1,3,c.body);
        rect(u-2,y-1,5,2,c.seam);
      }
      rect(X+k*156,Y+d*18,2,15,c.paint);
    } else if(n===1) {
      // Quarantine observation bays. A pair of nested cross outlines
      // separates the operating theatre from the instrument trellis.
      chamfer(b,x-41,y-20,82,40,c.paint,8);
      chamfer(b,x-40,y-19,80,38,c.seam,8);
      for(let j=0;j<5;j++) {
        const u=x-34+14*j;
        rect(u,y-15,12,30,c.plate);
        rect(u+1,y-14,10,27,"#355b5d");
        rect(u+2,y-14,1,26,c.paint);
        for(let i=0;i<6;i++) rect(u+4,y-12+4*i,5,1,c.tile);
      }
      rect(x-3,y-10,6,20,c.paint);
      rect(x-10,y-3,20,6,c.paint);
    } else if(n===2) {
      // Paired bus bars descend into capped switchgear.
      for(let j=-1;j<=1;j++) {
        const z=y+j*10;
        rect(x-48,z-4,96,9,c.seam);
        rect(x-44,z-3,88,6,"#744233");
        rect(x-44,z-2,88,1,"#b67a45");
        for(let i=-2;i<=2;i++) rect(x+i*17,z-4,4,9,c.tile);
      }
      disc(x,y,21,c.seam);
      disc(x,y,19,c.paint);
      disc(x,y,17,c.tile);
      for(let i=0;i<12;i++) {
        const a=i*PI/6;
        line(x,y,x+cos(a)*14,y+sin(a)*14,c.seam,2);
      }
      disc(x,y,7,c.paint);
      disc(x,y,5,c.tile);
    } else if(n===3) {
      // Tangled branches grow inward from the service rails.
      for(let j=0;j<12;j++) {
        let a=x+k*55,v=y+d*18;
        for(let l=0;l<14;l++) {
          const u=a-k*(5+4*cos(l+seed)),h=v-d*3+sin(j+l*.6+seed)*8+j*.38;
          line(a,v,u,h,"#171b26",3);
          line(a,v,u,h,l%3?"#583146":"#6a3c54");
          if((l*7+j*5)%19===0) {
            disc(a,v,4,"#292737");
            disc(a,v-1,3,"#873b59");
            disc(a-1,v-2,1,c.signal);
          }
          a=u;v=h;
        }
      }
    } else if(n===4) {
      // Exposed data traces and windowed memory banks.
      for(let i=0;i<6;i++) {
        const u=X+k*(47+7*i),v=Y+d*(32+6*i);
        line(u,v,x+k*(16-5*i),v,c.paint);
        line(x+k*(16-5*i),v,x+k*(46-5*i),v-d*30,c.paint);
        disc(x+k*(46-5*i),v-d*30,2,c.body);
      }
      rect(x-28,y-13,56,26,c.seam);
      for(let i=0;i<5;i++) {
        rect(x-26+11*i,y-11,8,22,c.body);
        rect(x-26+11*i,y-10,8,16,c.tile);
        rect(x-25+11*i,y-8,2,12,c.plate);
        rect(x-24+11*i,y+8,4,1,c.edge);
      }
    } else {
      // Radial exhaust grilles in the Warden's containment ring.
      for(let i=0;i<7;i++) {
        const a=(i+1)*PI/16;
        const u=X+k*50*cos(a),v=Y+d*50*sin(a);
        const z=X+k*92*cos(a),h=Y+d*92*sin(a);
        line(u-3,v-3,z-3,h-3,c.seam,6);
        line(u,v,z,h,"#933c34",2);
        disc(z,h,4,c.seam);
        disc(z,h,2,c.paint);
      }
    }
  }
}

function machinery(b,c,n,x,y,w,h,t) {
  const {rect,line,disc}=b;
  chamfer(b,x,y,w,h,ink,4);
  chamfer(b,x+1,y+1,w-2,h-2,c.body,3);
  rect(x+4,y+3,w-8,h-6,c.shadow);
  rect(x+4,y+1,w-8,1,c.edge);
  const X=x+w/2,Y=y+h/2;
  if(n===0) {
    // Docking clamps and staggered pressure pipes.
    for(let j=0;j<2;j++) {
      const v=y+5+j*7;
      rect(x+2,v,w-4,6,ink);
      rect(x+3,v,w-6,4,j?c.body:c.signal);
      rect(x+3,v+1,w-6,1,j?c.edge:"#ffbc61");
    }
    for(let j=7;j<w-6;j+=15) {
      rect(x+j,y+3,7,h-6,c.shadow);
      rect(x+j+1,y+3,4,h-8,c.body);
      rect(x+j+1,y+4,1,5,c.edge);
    }
    rect(X-5,y+h-4,10,2,c.lamp);
  } else if(n===1) {
    // Glass specimen canisters with a rising trail of bubbles.
    for(let j=6;j<=w-10;j+=11) {
      rect(x+j,y+4,8,h-8,"#157973");
      rect(x+j,y+5,7,h-11,"#1ecaa0");
      rect(x+j+1,y+5,1,h-11,"#94ffd2");
      rect(x+j+4,y+6+(floor(t/7+j)%max(1,h-14)),2,2,white);
      rect(x+j-1,y+h-5,10,2,c.edge);
    }
  } else if(n===2 || n===5) {
    for(let j=0;j<3;j++) {
      rect(x+3,y+5+j*4,w-6,2,c.body);
      rect(x+4,y+5+j*4,w-8,1,c.lamp);
    }
    fan(b,X,Y,min(11,h/2),c,t);
    if(n===5) {
      disc(X,Y,5,"#8c2026");
      disc(X,Y,3,c.lamp);
      glow(b,X,Y,19,c.lamp);
    }
  } else if(n===3) {
    for(let j=0;j<9;j++) {
      const a=X+(j*13%(w-8))-w/2+4,d=Y+j*31%(h-8)-h/2+4;
      line(a,d,a+cos(j+t/51)*10,d+sin(j+t/51)*10,"#623255",2);
      disc(a,d,4,"#3a223d");
      disc(a,d,3,"#944367");
      disc(a-1,d-1,1,c.signal);
    }
    disc(X,Y,4,c.shadow);
    disc(X,Y,2,c.lamp);
  } else {
    for(let j=0;j<h-7;j+=4) {
      rect(x+5,y+4+j,w-10,3,ink);
      for(let k=6;k<w-6;k+=4) {
        const lit=(k*9+j+floor(t/12))%11;
        rect(x+k,y+5+j,3,1,lit<3?c.lamp:lit===4?c.signal:c.body);
      }
    }
  }
}

function blueprint(b,n,r,c) {
  const {rect,line,disc,ctx}=b;
  const [x,y,w,h]=box(r),X=x+w/2,Y=y+h/2,seed=r.id.charCodeAt(0);
  floorTiles(b,c,x,y,w,h,seed);
  underfloor(b,c,n,X,Y,seed);
  // Walkway and service trenches. A compass ring marks the centre of every
  // chamber, even after the object originally mounted there is collected.
  for(const d of [-1,1]) {
    rect(X-39,Y+35*d,78,1,c.paint);
    for(const k of [-1,1]) {
      const dx=k<0?x+16:X+53,dy=d<0?y+16:Y+53;
      rect(dx,Y+d*34,w/2-69,2,c.paint);
      rect(X+k*34,dy,2,h/2-69,c.paint);
      for(let j=0;j<7;j++) rect(dx+7+j*20,Y+d*30,5,1,c.paint);
      line(X+k*34,Y+d*53,X+k*53,Y+d*34,c.paint,2);
      // Underfloor rails hook around a corner, with copper inlays at joints.
      const a=X+k*166,v=Y+d*89;
      rect(a,v+(d<0?0:-35),5,36,c.seam);
      rect(a+1,v+(d<0?0:-35),1,36,c.paint);
      rect(a+(k<0?0:-103),v,107,5,c.seam);
      rect(a+(k<0?0:-102),v+1,106,1,c.paint);
      for(let j=0;j<5;j++) rect(a-k*(39+j*4),v,2,5,c.body);
      const x0=a-k*7,y0=v-d*7;
      for(let j=0;j<5;j++) {
        const q=j*5;
        line(x0-k*(4+q),y0,x0-k*q,y0-d*4,c.paint,2);
      }
      glow(b,a-k*8,v,51,c.lamp,"2a");
    }
  }
  disc(X,Y,43,c.seam);
  disc(X,Y,41,c.paint);
  disc(X,Y,40,c.tile);
  disc(X,Y,35,c.seam);
  disc(X,Y,33,c.plate);
  for(let j=0;j<32;j++) {
    const a=j*PI/16;
    rect(X+38*cos(a)-1,Y+38*sin(a)-1,2,2,j%4===0?c.signal:c.seam);
  }
  // Stencilled deck insignia and room identification.
  ctx.save();
  ctx.translate(X-16,Y-10);
  ctx.scale(3,3);
  text(b,0,0,n+1+r.id,c.paint);
  ctx.restore();
  const label="0"+(n+1)+" / "+r.name;
  rect(x+71,y+23,label.length*6+4,12,c.tile);
  text(b,x+73,y+25,label,c.paint);
  // Fragmented paint chips and small debris trails. All positions are
  // invariant under camera, zoom and display cadence changes.
  for(let i=0;i<18;i++) {
    const a=x+23+((seed*71+i*113)%349),v=y+25+((seed*13+i*i*11)%183);
    for(let j=1;j<6;j++) {
      const u=a+(j*17+i*j)%13,h=v+(j*3+i*i)%11;
      rect(u,h,2,1,c.seam);
      rect(u,h-1,1,1,c.paint);
    }
  }
  glow(b,X,Y,179,c.lamp,"11");
}

// Nine floor plates at most per visible deck. These are local canvases
// containing static art, indexed without retaining any snapshot references.
const decks=new WeakMap();
function room(b,s,r,c) {
  const {ctx,rect}=b,[x,y,w,h]=box(r),n=s.level,t=s.tick,seed=r.id.charCodeAt(0);
  if(ctx.canvas?.ownerDocument) {
    if(decks.get(ctx)?.n!==n) decks.set(ctx,{n,plates:new Map()});
    const plates=decks.get(ctx).plates,key=r.id+r.name;
    if(!plates.has(key)) {
      const sheet=ctx.canvas.ownerDocument.createElement("canvas");
      sheet.width=w;sheet.height=h;
      const g=sheet.getContext("2d");
      g.translate(-x,-y);
      blueprint(brush(g),n,r,c);
      plates.set(key,sheet);
    }
    ctx.drawImage(plates.get(key),x,y);
  } else blueprint(b,n,r,c);
  for(const k of [-1,1]) for(const d of [-1,1]) {
    const a=x+w/2+k*158,v=y+h/2+d*89;
    machinery(b,c,n,a-25,v-10,50,20,t+seed+13*k+4*d);
    if(n===2 || n===5) {
      const X=x+w/2+k*102,Y=y+h/2+d*60;
      glow(b,X,Y,39+sin(t/13)*7,c.lamp,"24");
    }
  }
  if(n===3 || n===4 || n===5) for(let i=0;i<18;i++) {
    const X=x+24+(seed*71+i*113)%345+sin(i+t/34)*4;
    const Y=y+h-19-((seed*13+i*i*11+floor(t/5))%(h-38));
    rect(X,Y,1,2,c.lamp+"88");
  }
}

function wall(b,a,c) {
  const {rect}=b;
  const [x,y,w,h]=box(a),vertical=w<h;
  // Lay out in (distance along the wall, cross section) coordinates.
  const strip=(d,z,l,k,color)=>vertical?rect(x+z,y+d,k,l,color):rect(x+d,y+z,l,k,color);
  const length=vertical?h:w;
  rect(x+3,y+4,w+2,h+2,"#050d1a72");
  rect(x,y,w,h,ink);
  strip(0,1,length,9,c.shadow);
  strip(0,2,length,5,c.body);
  strip(0,1,length,1,c.edge);
  strip(0,8,length,1,c.body);
  for(let i=0;i<length-7;i+=28) {
    strip(i,0,7,11,ink);
    strip(i+1,0,5,9,c.body);
    strip(i+2,1,3,1,c.edge);
    strip(i+2,7,3,1,c.shadow);
    if(i+24>=length) continue;
    if(i%84===0) {
      strip(i+8,2,17,6,ink);
      strip(i+9,4,15,2,c.lamp);
      strip(i+10,4,12,1,white);
      glow(b,x+(vertical?6:i+16),y+(vertical?i+16:6),23,c.lamp,"55");
    } else if(i%84===28) {
      for(let j=10;j<24;j+=3) strip(i+j,3,2,4,c.shadow);
    } else strip(i+8,5,16,1,c.signal);
  }
}

function gate(b,d,t,c) {
  const {rect}=b;
  const [x,y,w,h]=box(d),v=w<h;
  const strip=(i,j,a,z,color)=>v?rect(x+j,y+i,z,a,color):rect(x+i,y+j,a,z,color);
  const cue=d.open?aqua:d.lock==="card"?gold:d.lock==="relay"?"#cf93ff":alert;
  const progress=d.changed===0?1:min(1,max(0,(t-d.changed)/13));
  const extent=round(34*(d.open?1-progress:progress));
  strip(0,0,72,24,c.tile);
  for(const k of [0,1]) {
    strip(0,k*19,72,5,c.seam);
    for(let i=0;i<9;i++) strip(i*8+1,k*19+2,5,2,c.body);
    const start=k?72-extent:0;
    if(extent>0) {
      strip(start,0,extent,24,ink);
      strip(start,1,extent,19,c.body);
      strip(start,1,extent,2,c.edge);
      strip(start,6,extent,9,c.shadow);
      for(let j=4;j<extent-2;j+=6) strip(start+j,8,3,5,c.signal);
      strip(k?start:extent-2,1,2,22,cue);
    }
    strip(k*68,-1,4,26,ink);
    strip(k*68+1,1,2,22,cue);
    glow(b,x+(v?12:68*k),y+(v?68*k:12),20,cue);
    if(d.open) {
      // Twin chevrons indicate the traversable gap even before the
      // animated shutters have finished withdrawing.
      for(let j=0;j<4;j++) {
        const z=k?18+j:5-j;
        strip(32+j,z,2,1,aqua);
        strip(39-j,z,2,1,aqua);
      }
    }
  }
  if(!d.open) {
    const label=({card:"CARD",relay:"RELAY",combat:"SEAL"})[d.lock]??"LOCK";
    const X=x+w/2,Y=y+h/2;
    rect(X-3*label.length-2,Y-5,6*label.length+4,11,ink);
    text(b,X-3*label.length,Y-3,label,cue);
  }
}

function obstacle(b,s,p,c) {
  const {rect,line}=b;
  const [x,y,w,h]=box(p);
  rect(x+2,y+4,w+2,h+1,"#06091694");
  rect(x,y,w,h,ink);
  if(p.kind==="pillar") {
    rect(x+1,y+2,w-2,h-4,c.shadow);
    rect(x+3,y+h-5,w-6,2,c.body);
    machinery(b,c,s.level,x,y-3,w,h-1,s.tick+x);
    corners(b,x,y-2,w,h,c.edge);
    return;
  }
  rect(x+1,y+1,w-2,h-3,"#573438");
  rect(x+2,y+1,w-4,h-6,"#a56336");
  rect(x+3,y+2,w-6,h-8,"#624234");
  for(let j=0;j<2;j++) {
    line(x+3,y+3+j*11,x+17,y+14-j*11,ink,2);
    line(x+3,y+2+j*11,x+17,y+13-j*11,"#e89443");
  }
  rect(x+1,y,w-2,1,gold);
  rect(x+1,y+16,w-2,2,"#de7e33");
  corners(b,x,y,w,18,amber,5);
  for(const k of [2,16]) rect(x+k,y+18,3,3,"#c58444");
  if(p.hp<10) line(x+8,y+3,x+13,y+15,ink,2);
}

// The view cull is presentation only. It has no role in spawn admission.
export function scenery(b,s,visible) {
  const c=palettes[s.level];
  for(const r of s.rooms) if(visible(r)) room(b,s,r,c);
  for(const w of s.walls) if(visible(w)) wall(b,w,c);
  for(const d of s.doors) if(visible(d)) gate(b,d,s.localTick,c);
  for(const p of s.props) if(visible(p)) obstacle(b,s,p,c);
}
