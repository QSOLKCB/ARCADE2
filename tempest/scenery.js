// Each environment is made of three independent pixel panoramas, with live
// atmosphere between planes. Geometry entering the playfield is drawn later.
import {brush,mod} from "../iron/art.js";
import {text} from "../iron/render.js";
import {wheel} from "../kinetic/scenery.js";
import {glow} from "../breach/scenery.js";
import {arc} from "./effects.js";

const {round,floor,abs,cos,sin,PI}=Math;
export const ink="#090e21",ice="#7ffaff",gold="#ffcf52",white="#fff9d6",alert="#ff4564";
// Sky zenith, haze, horizon, distant silhouette, shadow, midtone, rim, light
const skies=[
  ["#483668","#f67a69","#ffd473","#ae4c61","#312744","#65405a","#fd9070","#ffda79"],
  ["#1552a3","#65c6ea","#fff7cc","#4f90bd","#172e5a","#315885","#86d6ee","#fff3c0"],
  ["#341837","#b33330","#ff8c20","#7f313f","#2b1b30","#583045","#a94842","#ffb533"],
  ["#091242","#443f99","#63c1db","#393e83","#171e44","#29316c","#7d93f7","#81fff6"],
  ["#06162e","#10717d","#91eca8","#205566","#0e233b","#234156","#257481","#9cf982"],
  ["#180737","#95195b","#fe6660","#632554","#220e34","#532047","#bb4379","#ff9286"]
].map(([zenith,haze,base,far,dark,body,rim,lamp])=>({zenith,haze,base,far,dark,body,rim,lamp}));
const WIDTH=960;
const cache=new WeakMap();

function horizon(b,c,n) {
  const {ctx,rect,disc}=b;
  const g=ctx.createLinearGradient(0,-8,0,182);
  g.addColorStop(0,c.zenith); g.addColorStop(.62,c.haze); g.addColorStop(1,c.base);
  rect(-8,-8,496,286,g);
  if(n===1||n===2||n===4) return;
  for(let i=0;i<86;i++) rect(i*101%486,(i*53+i*i)%116,1,1,"#fff6d599");
  if(n===0) {
    // Low double sun in the dust of a broken orbital lift.
    glow(b,303,91,123,c.lamp,"be");
    disc(303,91,51,"#ffcb6f");
    disc(303,91,48,"#fff3ad");
    disc(238,61,9,"#ffdfa3");
    for(let i=0;i<8;i++) rect(250,95+i*6,110,1+floor(i/3),c.haze+"cd");
  }
  if(n===5) {
    // A limb rising beyond the outer hull.
    disc(238,324,240,"#ff8180");
    disc(238,325,238,"#ffc6ab");
    disc(238,327,237,"#e2476d");
    disc(238,333,237,"#7e2855");
    for(let i=0;i<29;i++) rect((i*79)%480,124+i*7%60,7+17*i%57,2,"#ffac7c42");
  }
}

function clouds(b,n,c) {
  const {rect,disc}=b;
  for(let i=0;i<22;i++) {
    const x=i*43+7,y=18+(i*37)%115;
    if(n===1||n===3) {
      const body=n===1?"#cbeaf2":"#2b2664";
      for(let j=0;j<5;j++) {
        const r=round(sin((j+1)*.5)*(6+(i*11)%12));
        disc(x+j*9,y,r,n===1?white:"#544994");
        disc(x+j*9,y+3,r,body);
      }
      rect(x-19,y+7,92,3,body);
      rect(x+9,y+13,72,2,body);
    } else if(n===0||n===5) {
      for(let j=0;j<5;j++) {
        const w=22+(i*17+j*13)%42;
        rect(x-j*8,y+j*3,w,3,c.far+"6b");
        rect(x-j*8+w,y+j*3,13,1,c.lamp+"77");
      }
    }
  }
}
function yoke(b,x,y,c) {
  const {rect,line}=b;
  // Remnant of a colossal broken ring. Segments have interrupted rims.
  for(let i=0;i<123;i++) {
    if(i%21===0||i>=67&&i<82) continue;
    const a=i*.022-2.97, C=cos(a), S=sin(a);
    line(x+109*C,y+109*S,x+139*C,y+139*S,c.body,4);
    line(x+117*C,y+117*S,x+135*C,y+135*S,c.dark,4);
    rect(x+110*C,y+110*S,4,3,c.rim);
    if(i%4===0) rect(x+130*C,y+130*S,3,3,c.lamp);
  }
  for(const d of [-1,1]) {
    line(x+117*d,y-39,x+85*d,y+44,c.dark,14);
    rect(x+101*d,y-53,21,20,c.dark);
    rect(x+101*d,y-50,9,3,c.lamp);
  }
}
function city(b,c,n) {
  const {rect,line}=b;
  if(n===0||n===1||n===3) {
    // Three ridgelines. Thin scree on the illuminated edge of each peak.
    for(let i=0;i<70;i++) {
      const x=i*14,y=146+round(12*sin(i*.83)+15*sin(i*.43));
      for(let j=0;j<12;j++) rect(x+j*2,y+j,22,121,c.far);
      line(x-5,y+7,x+4,y,c.rim,2);
    }
  }
  for(let i=0;i<60;i++) {
    const x=i*16,h=(i*7)%37+5, y=(n===1?160:183)-h;
    rect(x,y,19,118,c.far);
    rect(x+3,y-5,10,10,c.far);
    if(i%3===1) rect(x+4,y-19,2,18,c.far);
    for(let j=0;j<4;j++) rect(x+2+4*j,y+5,2,3,c.lamp+"88");
  }
  if(n===1) {
    for(let i=0;i<10;i++) {
      const x=i*96,y=47+(i*19)%59;
      rect(x,y,11,169,c.body);
      rect(x+2,y-12,5,15,c.body);
      rect(x+10,y,2,120,c.rim);
      for(let k=0;k<26;k++) rect(x+1,y+k*5,5,1,c.far);
      rect(x-4,y+19,24,6,c.body);
      line(x-2,y+24,x+28,157,c.body,4);
    }
  }
}

// The silhouettes on each plane are periodic. Draw a spare motif across
// either boundary before clipping the panorama so no detail pops at a seam.
function layer(b,n,k) {
  const {rect,line,disc}=b,c=skies[n];
  if(k===0) {
    clouds(b,n,c);
    if(n===2||n===4) {
      for(let i=0;i<12;i++) {
        const x=i*80;
        rect(x,-8,30,243,c.far);
        rect(x+27,-8,4,241,c.rim);
        for(let j=0;j<18;j++) rect(x+2,j*14,9,9,c.zenith+"66");
        if(i%2===0) {
          rect(x+39,-8,25,241,c.haze);
          rect(x+42,-8,7,240,c.base+"8f");
        }
      }
    }
    city(b,c,n);
    return;
  }
  if(k===1) {
    for(let i=-1;i<=2;i++) {
      const x=i*480+119;
      switch(n) {
        case 0: yoke(b,x,183,c); break;
        case 1:
          // A high suspension span catches the morning light.
          for(const d of [-1,1]) {
            line(x,46,x+210*d,154,c.body,4);
            line(x,48,x+196*d,154,c.rim,2);
            for(let j=1;j<9;j++) rect(x+d*j*22,48+j*11,2,112-j*11,c.body);
            rect(x+d*14,39,8,192,c.body);
            rect(x+d*14,39,2,160,c.rim);
          }
          rect(x-24,45,52,8,c.body);
          rect(x-10,53,30,3,c.rim);
          rect(x-252,147,491,13,c.body);
          rect(x-252,146,491,2,white);
          for(let j=0;j<28;j++) rect(x-242+j*18,152,9,4,c.lamp);
          break;
        case 2:
          for(let j=0;j<2;j++) {
            const u=x+j*240;
            // Hanging furnace with an incandescent throat.
            rect(u-44,-8,88,57,c.dark);
            for(let m=0;m<14;m++) rect(u-41+m*6,-8,2,49,c.body);
            rect(u-49,36,98,11,c.body);
            rect(u-44,43,88,12,c.dark);
            for(let m=0;m<8;m++) rect(u-44+m*4,52+m*3,88-m*8,4,c.dark);
            rect(u-21,72,42,6,c.body);
            rect(u-16,78,32,3,c.lamp);
            for(const d of [-1,1]) {
              rect(u+d*77,-8,13,178,c.body);
              line(u+35*d,43,u+77*d,74,c.dark,7);
              rect(u+d*77,32,3,111,c.rim);
            }
          }
          break;
        case 3:
          // Floating spires with conducting rings.
          for(let j=0;j<3;j++) {
            const u=x+j*160,y=54+49*(j%2);
            for(const d of [-1,1]) {
              line(u,y+11,u+37*d,201,c.body,9);
              line(u+5,y+34,u+50*d,193,c.dark,4);
            }
            rect(u-6,y-18,14,145,c.dark);
            rect(u,y-31,2,24,c.lamp);
            for(let m=0;m<4;m++) {
              rect(u-16+m*2,y+m*6,34-m*4,4,c.rim);
              rect(u-16+m*2,y+m*6+2,34-m*4,1,c.lamp);
            }
            disc(u,y-11,7,c.dark);
            disc(u,y-11,3,c.lamp);
            glow(b,u,y-11,22,c.lamp);
          }
          break;
        case 4:
          // Suspended, unpowered exoskeletons in the assembly line.
          for(let j=0;j<3;j++) {
            const u=x+j*160,y=66+(j%2)*23;
            rect(u-5,-8,10,y,c.dark);
            for(let m=0;m<3;m++) rect(u-10,y-29+m*7,20,3,c.body);
            rect(u-19,y-11,38,34,c.dark);
            rect(u-10,y-24,20,20,c.body);
            rect(u-8,y-19,17,5,c.dark);
            rect(u-5,y-18,10,1,c.lamp);
            for(const d of [-1,1]) {
              rect(u+d*24-10,y-15,22,19,c.body);
              rect(u+d*24-9,y-11,18,5,c.dark);
              rect(u+d*24-7,y+1,14,32,c.dark);
              rect(u+d*12-6,y+22,12,27,c.body);
              rect(u+d*12-8,y+47,16,15,c.dark);
            }
          }
          break;
        case 5:
          for(let j=0;j<2;j++) {
            const u=x+j*240;
            const y=j?69:127;
            // Orbiting fragments of the broken weather engine.
            for(let m=0;m<46;m++) {
              const a=m*PI/23;
              if(m%11===0) continue;
              const dx=cos(a),dy=sin(a);
              line(u+dx*41,y+dy*41,u+dx*64,y+dy*64,c.body,9);
              line(u+dx*45,y+dy*45,u+dx*61,y+dy*61,c.dark,7);
              rect(u+dx*43,y+dy*43,3,3,c.rim);
              if(m%3===0) rect(u+dx*52,y+dy*52,2,3,c.lamp);
            }
            glow(b,u,y,61,c.rim);
          }
          break;
      }
    }
    return;
  }
  // Foreground silhouettes below the playable walkways.
  rect(0,185,WIDTH,95,c.dark);
  for(let i=0;i<20;i++) {
    const x=i*48,y=176-(31*i)%23;
    rect(x,y,52,47,c.dark);
    rect(x,y,45,3,c.body);
    for(let j=0;j<6;j++) rect(x+5+j*6,y+10,3,4,j%3?c.body:c.lamp);
    for(let j=0;j<4;j++) rect(x+4+j*10,y+22,8,3,c.body);
    if(i%4===2) {
      rect(x+4,y-65,8,65,c.dark);
      rect(x+5,y-62,2,60,c.body);
      rect(x+4,y-66,8,2,c.lamp);
      rect(x+1,y-39,14,4,c.body);
      line(x+11,y-61,x+38,y,c.dark,2);
    }
    if(i%2===0) rect(x+8,197,39,8,c.body);
  }
}

function panorama(b,n,k,scroll) {
  const {ctx}=b,x=-round(mod(scroll,WIDTH));
  const doc=ctx.canvas?.ownerDocument;
  if(!doc) {
    for(const dx of [x-WIDTH,x,x+WIDTH]) if(dx+WIDTH>=-8 && dx<488) {
      ctx.save(); ctx.translate(dx,0); layer(b,n,k); ctx.restore();
    }
    return;
  }
  // Only the current three layers stay resident on this display surface.
  let bank=cache.get(ctx);
  if(bank?.level!==n) {
    bank={level:n,surfaces:[]};
    cache.set(ctx,bank);
  }
  if(!bank.surfaces[k]) {
    const canvas=doc.createElement("canvas");
    canvas.width=WIDTH; canvas.height=286;
    const sheet=brush(canvas.getContext("2d"));
    sheet.ctx.translate(0,8);
    layer(sheet,n,k);
    bank.surfaces[k]=canvas;
  }
  if(x> -8) ctx.drawImage(bank.surfaces[k],x-WIDTH,-8);
  ctx.drawImage(bank.surfaces[k],x,-8);
  if(x+WIDTH<488) ctx.drawImage(bank.surfaces[k],x+WIDTH,-8);
}

function live(b,c,n,t,scroll,flashes) {
  const {rect,disc,line}=b;
  for(let i=0;i<3;i++) {
    const x=mod(119+480*i-scroll+240,1440)-240;
    switch(n) {
      case 0:
        for(let j=0;j<3;j++) {
          const u=x+172+j*11,y=61+sin(t/51+j)*4;
          const flap=round(sin(t/4+j));
          rect(u-3,y-flap,2,1,c.dark); rect(u-1,y,3,1,c.dark); rect(u+2,y-flap,2,1,c.dark);
        }
        break;
      case 1: {
        const u=mod(319+i*290-scroll-t*.72,870)-125,y=67+17*i;
        rect(u,y,73,6,c.body);
        rect(u+7,y-3,43,3,c.body);
        rect(u+11,y+2,29,2,c.lamp);
        rect(u+40,y-10,7,8,c.body);
        rect(u+72,y+2,19,1,white);
        break;
      }
      case 2:
        for(const dx of [0,240]) {
          const u=x+dx;
          glow(b,u,129,86,c.lamp);
          for(let j=0;j<12;j++) {
            const y=81+(t*(1.4+j*.17)+j*81)%99;
            rect(u-14+(19*j)%28,y,2,7+j%9,c.lamp);
          }
        }
        break;
      case 3:
        for(let j=0;j<3;j++) {
          const u=x+j*160,y=43+49*(j%2);
          arc(b,u,y,u+160,43+49*((j+1)%3%2),t*.07,flashes?ice:"#6b92cf");
        }
        break;
      case 4:
        for(let j=0;j<3;j++) {
          const u=x+j*160,y=66+(j%2)*23;
          rect(u-27,y-18+mod(t*.44,81),57,1,c.lamp);
          line(u-28,y-27,u-28,y+61,c.rim);
          line(u+30,y-27,u+30,y+61,c.rim);
        }
        break;
      case 5:
        for(let j=0;j<2;j++) {
          const u=x+j*240,y=j?69:127;
          wheel(b,u,y,31,t/97,c.body,c.rim,c.dark);
          disc(u,y,8,c.lamp); disc(u,y,5,c.rim);
          glow(b,u,y,23,c.lamp);
        }
        break;
    }
  }
}

export function scenery(b,n,cam,time,{motion=1,flashes=false,profile="enhanced"}) {
  const c=skies[n],t=time*motion;
  const {rect}=b;
  horizon(b,c,n);
  const pan=cam*(.4+.6*motion);
  panorama(b,n,0,pan*.13);
  const middle=pan*.34;
  panorama(b,n,1,middle);
  live(b,c,n,t,middle,flashes);
  panorama(b,n,2,pan*.67+(n===1?t*1.2:0));
  const g=b.ctx.createLinearGradient(0,98,0,217);
  g.addColorStop(0,"#0d0b2300"); g.addColorStop(1,"#0c09293d");
  rect(-8,96,496,182,g);
  // Distant motes, rain and embers are periodic atmosphere, never pooled hits.
  const count=profile==="spectacle"?64:profile==="classic"?10:31;
  for(let i=0;i<count;i++) {
    const rain=n===3||n===5;
    const x=mod(i*127-pan*.85-t*(.44+i%4*.14),523)-15;
    const y=mod(i*79+(rain?5:-.5)*t,253)-10;
    if(rain) {
      rect(x,y,1,5,"#92c8ff6e");
      rect(x-1,y+5,1,4,"#92c8ff6e");
    } else rect(x,y,2,1,c.lamp+"be");
  }
}

export function platform(b,a,x,y,w,h,n,t) {
  const {rect,line}=b;
  const c=skies[n],isFloor=a.kind==="floor",lift=a.kind==="lift"||a.kind==="shuttle";
  // Tile against the visible span even on a multi-thousand pixel solid.
  const rim=lift?ice:isFloor?"#b3abc0":gold,base=lift?"#116186":"#535870";
  rect(x,y,w,h,ink);
  rect(x,y+2,w,2,base);
  rect(x,y,w,2,rim);
  for(let i=0;i<w;i+=32) {
    const u=x+i,length=Math.min(32,w-i);
    rect(u+1,y+4,length-2,3,"#34354e");
    rect(u+2,y+4,4,2,rim);
    if(length>13) rect(u+8,y+4,5,1,base);
    if(!isFloor && length>=26) {
      for(let j=0;j<3;j++) line(u+13+j*5,y+2,u+10+j*5,y+6,rim,2);
    }
    if(!isFloor||length<30) continue;
    rect(u+1,y+8,30,36,"#181c36");
    rect(u+1,y+8,29,2,"#44445c");
    rect(u+4,y+14,23,24,"#070c1c");
    rect(u+6,y+16,19,20,c.body);
    if(n%3===0) {
      for(let j=0;j<5;j++) rect(u+8,y+17+j*4,15,2,"#090c20");
    } else if(n%3===1) {
      for(const d of [-1,1]) {
        line(u+6,y+24+d*8,u+14,y+24,ink,3);
        line(u+13,y+24+d*8,u+21,y+24,c.rim,3);
      }
    } else {
      for(let j=0;j<4;j++) {
        rect(u+7+j*5,y+17,3,18,c.lamp);
        rect(u+7+j*5,y+20,3,12,c.rim);
      }
    }
    for(const side of [1,26]) {
      rect(u+side,y+8,4,40,"#222540");
      rect(u+side,y+8,2,22,base);
      rect(u+side+1,y+14,2,3,c.lamp);
    }
  }
  if(lift) {
    for(const side of [6,w-15]) {
      rect(x+side,y+7,10,4,ink);
      rect(x+side+2,y+9,6,3,ice);
      const flame=round(3+2*sin(t*.43));
      rect(x+side+3,y+12,4,flame+2,"#2eb2f3");
      rect(x+side+4,y+12,2,flame,white);
    }
  }
}

export function gate(b,x,y,w,h,n,open,t) {
  const {rect}=b, lamp=open?ice:alert;
  rect(x,y,w,h,"#08102acc");
  for(const dx of [-3,w-3]) {
    rect(x+dx,y,6,h,ink);
    rect(x+dx+1,y+4,4,h-7,"#47516a");
    rect(x+dx+2,y+6,2,14,lamp);
    rect(x+dx+2,y+h-16,2,12,lamp);
  }
  const closed=open?0:h;
  if(closed) for(let i=0;i<h;i+=6) rect(x+3,y+i,w-6,4,"#353654");
  if(open) {
    glow(b,x+w/2,y+h/2,44,ice);
    for(let j=0;j<4;j++) rect(x+3,y+h-mod(t+j*12,h),w-6,1,ice+"66");
  }
  rect(x-4,y-13,w+8,13,ink);
  text(b,x+w/2-11,y-10,open?"EXIT":"0"+(n+1),lamp);
}
