// VOID LANCER · six skies. The three raster planes are disposable per
// canvas. Star motion, drifting wreckage and atmosphere follow local time.
import {brush,mod} from "../iron/art.js";
import {glow} from "../breach/scenery.js";

const {floor,round,abs,sqrt,sin,cos,PI}=Math;
const tau=2*PI;
const bank=new WeakMap();
const skies=[
  ["#060b27","#354985","#52dbea","#183356","#244b7c","#4c92ae","#081835"],
  ["#1b1025","#973845","#ffbe75","#48273c","#774053","#d47d63","#21152c"],
  ["#14102c","#722965","#f89feb","#371947","#592564","#a84486","#200f37"],
  ["#101629","#486069","#f5a35f","#233551","#394d61","#83998f","#101f36"],
  ["#090824","#3c2f80","#8dd7ff","#24204d","#3c347a","#6b6bc2","#160f34"],
  ["#170721","#952147","#ff714c","#3a1736","#642040","#9f3451","#200e28"]
].map(([sky,nebula,light,shade,body,edge,near])=>({sky,nebula,light,shade,body,edge,near}));

function stars(b,c,n) {
  const {ctx,rect}=b;
  rect(-8,-8,496,286,c.sky);
  glow(b,214,100,300,c.nebula,"a1");
  glow(b,n%2?100:355,184,202,c.nebula,"ef");
  // The luminous band wraps around a dark dust lane.
  for(let i=0;i<238;i++) {
    const x=i*57%503-8;
    const y=211-.35*x+sin(x/53+n)*18+sin(i*i*.33)*36;
    glow(b,x,y,25+i%18,i%4?c.nebula:c.light,"16");
    rect(x-5,y+i%16,1+i*7%19,1,c.light+"18");
  }
  for(let i=0;i<840;i++) {
    const x=round(241+249*sin(i*63.137));
    const y=(i*47+i*i*6)%286-8;
    rect(x,y,1,1,i%7?c.light+"7a":"#f3e9ffa0");
    if(i%53===0) {
      glow(b,x,y,9,c.light);
      rect(x-2,y,5,1,c.light+"aa");
      rect(x,y-3,1,7,"#faf1ff99");
    }
  }
  const g=ctx.createLinearGradient(0,0,0,270);
  g.addColorStop(0,"#00001370"); g.addColorStop(.35,"#00001300");
  g.addColorStop(.86,"#00001300"); g.addColorStop(1,"#000013ba");
  rect(-8,-8,496,286,g);
}

function orbit({rect},x,y,r,k,top,slope,c) {
  for(let i=-r;i<=r;i++) {
    const dy=sqrt(r*r-i*i);
    rect(x+i,y+i*slope+top*dy*k,1,1,c);
  }
}

function planet(b,c,x,y,r,body,rim) {
  const {rect,disc}=b;
  glow(b,x,y,r*1.45,rim,"d9");
  disc(x,y,r+2,rim+"4f");
  disc(x,y,r+1,rim+"93");
  disc(x,y,r,rim);
  disc(x+1,y+1,r-1,body);
  for(let i=1-r;i<r;i++) {
    const w=floor(sqrt(r*r-i*i));
    const edge=i<0?-i/r:0, x0=x-w+1;
    // Bands and storms break into short scanline fragments.
    const a=sin(i*.19)+cos(i*.065)+.5*cos(i*.68);
    const k=sin(i*.32)>0?2:0;
    rect(x0,y+i,w*2-1,1,rim+(a<-.8?"49":a<.2?"32":a<1?"20":"13"));
    rect(x0,y+i,round(w*(.8+.22*a)),1,rim+(k?"12":"22"));
    for(let j=0;j<4;j++) {
      const u=(i+2*r)*(j+1);
      rect(x0+w*mod(sin(u*.71)+i/r,.96),y+i,floor(w*.07)*(j+1),1,rim+"23");
    }
    const dark=floor(w*(1.48-.92*edge));
    rect(x+w-dark,y+i,dark,1,c.sky+"61");
    rect(x+w-dark*.75,y+i,dark*.75,1,c.sky+"95");
    rect(x0,y+i,1+floor(4*edge),1,rim+"6d");
  }
}

function lens(b,c) {
  const {rect,disc}=b,x=235,y=128;
  glow(b,x,y,155,c.light,"b0");
  for(let i=0;i<30;i++) orbit(b,x,y,195+i*2,.12,-1,-.19,i%6?c.edge+"80":c.light+"84");
  for(let j=0;j<14;j++) {
    const r=65+j;
    orbit(b,x,y,r,1,-1,0,j===0?"#e6d0ff":j<5?"#b7a8f8":c.edge+"74");
  }
  disc(x,y,64,"#080725");
  disc(x,y,59,"#030315");
  for(let i=0;i<28;i++) {
    orbit(b,x,y-23,183+3*i,.12,1,-.19,i===7?"#ded7ff":i<11?c.light+"e0":i%3?c.edge+"60":c.light+"61");
  }
  for(let i=0;i<13;i++) orbit(b,x,y,64+i,1,1,0,c.light+(i%3?"22":"62"));
  for(let i=0;i<38;i++) {
    const r=82+i*3,a=i*2.34;
    rect(x+r*sin(a),y+r*cos(a),2,1,c.light);
  }
}

function horizon(b,n,c) {
  const {disc,rect}=b;
  stars(b,c,n);
  if(n===0) {
    planet(b,c,365,37,19,"#27345f","#e7c6ff");
    for(let i=0;i<17;i++) orbit(b,216,138,152+2*i,.15,-1,-.34,i%5?c.light+"4d":"#99eaff80");
    planet(b,c,216,138,85,"#155396","#97efff");
    for(let i=0;i<17;i++) orbit(b,216,138,152+2*i,.15,1,-.34,i%5?c.light+"80":"#bde3ffb0");
    planet(b,c,109,75,10,c.body,c.light);
  } else if(n===1) {
    glow(b,310,87,141,"#ff694e","fa");
    disc(310,87,46,"#ff9e52");
    disc(310,87,42,"#ffe8a1");
    disc(299,94,42,c.sky);
    glow(b,348,74,50,c.light,"c3");
    rect(268,75,162,1,c.light+"ac");
  } else if(n===2) {
    planet(b,c,284,272,145,"#55145a","#ff74ce");
    for(let i=0;i<48;i++) {
      const x=i*29%499,y=i*137%277;
      const r=3+i*13%9;
      glow(b,x,y,2*r,c.light);
      disc(x,y,r,c.nebula);
      disc(x,y,r-2,c.shade);
      disc(x-2,y,1,c.edge);
    }
  } else if(n===3) {
    planet(b,c,154,386,284,"#264f6d","#ffd693");
    glow(b,152,96,98,"#ffd8ac","c0");
    disc(152,96,19,"#ffcd93");
    disc(152,96,16,"#fffad0");
    rect(31,96,231,1,c.light+"a0");
  } else if(n===4) lens(b,c);
  else {
    glow(b,240,135,188,c.light,"99");
    for(let i=0;i<22;i++) {
      disc(240,135,114-5*i,i%2?"#5a133b":"#822041");
    }
    disc(240,135,94,c.near);
    disc(240,135,73,c.sky);
    glow(b,240,135,117,c.light,"c1");
    for(let i=0;i<88;i++) {
      const a=i*tau/88;
      rect(239+98*cos(a),133+98*sin(a),2,4,c.light);
      rect(238+91*cos(a),134+91*sin(a),3,2,c.light+"99");
    }
    disc(240,135,33,"#ff8940"); disc(240,135,26,"#ffd870");
    rect(240,12,1,240,c.light); rect(237,37,7,202,c.light+"5e");
    rect(58,135,364,1,c.light+"99");
  }
  rect(-8,-8,496,286,"#04082144");
}

function corvette({line,rect},x,y,c) {
  rect(x-58,y-6,116,12,c.shade);
  rect(x-73,y-3,124,6,c.shade);
  rect(x-66,y-1,117,1,c.near);
  rect(x-31,y-13,59,24,c.shade);
  rect(x-27,y-11,54,19,c.near);
  line(x-37,y-5,x-27,y-13,c.shade);
  line(x-19,y-11,x+16,y-23,c.shade,3);
  rect(x+6,y-19,24,24,c.shade);
  rect(x+19,y-26,2,10,c.body);
  rect(x+17,y-20,9,1,c.light);
  rect(x+3,y-14,19,1,c.light+"88");
  for(let i=0;i<25;i++) rect(x-52+i*4,y-4+i%3,2,1,i%3?c.edge:c.light);
  for(let i=0;i<4;i++) {
    rect(x+47,y-9+i*5,13,4,c.near);
    rect(x+60,y-8+i*5,8,2,c.light+"9b");
    rect(x+68,y-8+i*5,14+i*9%17,1,c.light+"56");
  }
}

function reef({line,disc,rect},x,y,r,c) {
  for(let i=0;i<6;i++) {
    const dx=cos(i*tau/6)*r*.6,dy=sin(i*tau/6)*r*.5;
    disc(x+dx,y+dy,round(r*(i%2?.4:.6)),c.edge);
    disc(x+dx-1,y+dy+2,round(r*(i%2?.4:.6)),c.shade);
  }
  disc(x,y,round(r*.8),c.shade);
  for(let i=0;i<14;i++) {
    const X=x+sin(i*i)*r*.67,Y=y+cos(i*3)*r*.57;
    line(X,Y,X+r*.2,Y-r*.13,i%3?c.body:c.edge,1+floor(r/13));
    rect(X-4,Y+3,4,2,c.near);
  }
}

function organism(b,x,y,r,c) {
  const {line,disc,rect}=b;
  for(let i=-3;i<=3;i++) {
    let u=x+i*4,v=y;
    for(let j=0;j<12;j++) {
      const X=x+i*5+cos(i+j*.53)*7,Y=y+j*7+cos(j*.2+i)*6;
      line(u,v,X,Y,i%3?c.body:c.edge,i%2?1:3);
      u=X; v=Y;
    }
    disc(u,v,2,c.edge);
  }
  for(let i=-r;i<r;i++) {
    const h=floor(sqrt(r*r-i*i)*.85);
    rect(x+i,y-h,1,h,c.shade);
    rect(x+i,y-h,1,2,c.edge);
    rect(x+i,y+h*.28,1,3,c.body);
    rect(x+i,y-h*.76,1,2,c.body);
  }
  disc(x,y-r*.23,round(r*.38),c.body);
  glow(b,x,y-r*.29,r,c.light,"a4");
  for(let i=-2;i<=2;i++) disc(x+i*5,y-r*.22,1,c.light);
}

function gantry({rect,line},x,y,c) {
  rect(x,y,33,109,c.near);
  rect(x+3,y,23,106,c.shade);
  for(let i=0;i<6;i++) {
    rect(x-8,y+i*16,54,4,c.near);
    rect(x-6,y+i*16,52,1,c.body);
    rect(x+4,y+i*16+6,13,4,c.body);
    rect(x+7,y+i*16+8,6,1,c.light);
  }
  rect(x+6,y+107,8,28,c.near);
  rect(x+24,y+107,4,14,c.near);
  rect(x-84,y+44,119,23,c.near);
  rect(x-82,y+49,94,12,c.shade);
  for(let i=0;i<6;i++) {
    line(x-82+i*14,y+48,x-68+i*14,y+62,c.near,3);
    rect(x-81+i*14,y+65,4,1,c.light);
  }
  line(x-84,y+44,x,y,c.near,3);
}

function cathedral({line,rect},x,y,c) {
  const light=c.light+"8a";
  for(let i=0;i<4;i++) {
    rect(x-29+7*i,y+19*i,58-14*i,21,c.near);
    rect(x-27+7*i,y+19*i+1,53-14*i,16,c.shade);
    rect(x-19+7*i,y+19*i+1,2,15,c.body);
    rect(x+16-7*i,y+19*i+1,1,8,c.edge);
    rect(x-15+4*i,y+19*i+17,30-8*i,1,light);
  }
  rect(x-2,y+67,4,37,c.near);
  rect(x,y+78,1,19,light);
  for(const d of [-1,1]) {
    line(x+34*d,y+43,x+62*d,y+5,c.near,5);
    rect(x+31*d,y,4,58,c.near);
    rect(x+32*d,y+22,1,21,light);
    line(x+3*d,y+85,x+32*d,y+39,c.near,3);
  }
}

const width=960;
function sceneryPlane(b,n,k) {
  const c=skies[n],{rect,line,ctx}=b;
  if(!k) return horizon(b,n,c);
  if(k===1) {
    for(let i=0;i<8;i++) {
      const x=64+120*i,y=i*113%214+31;
      if(n===0 || n===3) {
        if(i%2) corvette(b,x,y,c);
        else {
          rect(x-2,y-22,5,44,c.shade);
          for(const d of [-1,1]) {
            rect(x-24,y+d*16-5,48,10,c.shade);
            for(let h=0;h<6;h++) rect(x-21+h*7,y+d*16-4,6,7,c.body);
          }
          rect(x-8,y-5,16,10,c.shade);
          rect(x+2,y-4,1,2,c.light);
        }
      } else if(n===1) {
        reef(b,x,y,19+11*i%22,c);
        reef(b,x-44,y+16,6+i,c);
      } else if(n===2) {
        organism(b,x,y-45,13+19*i%17,c);
      } else if(n===4) {
        for(let j=0;j<7;j++) {
          const a=x-37+(j*37+i*9)%76,h=y+sin(j*2.2)*29;
          line(a-8,h+5,a+12,h-7,c.shade,4);
          line(a-6,h+2,a+10,h-7,c.edge);
          rect(a-16,h+9,7,1,c.light+"70");
        }
      } else {
        const Y=204+32*sin(i);
        rect(x-28,Y,56,80,c.shade);
        for(let j=0;j<7;j++) {
          const h=Y-22*sin(j*.52);
          rect(x-27+j*8,h,6,70,c.shade);
          rect(x-26+j*8,h-11,1,12,c.edge);
          rect(x-24+j*8,h+4,1,32,c.edge);
        }
      }
    }
    return;
  }
  // Rotate the lower silhouette plane about the horizontal centreline.
  for(const lower of [false,true]) {
    ctx.save();
    if(lower) { ctx.translate(0,270); ctx.scale(1,-1); }
    for(let i=0;i<6;i++) {
      const x=i*160+80,y=-12-23*(i%2)-44*Number(!lower);
      if(n===0) {
        if((i+Number(lower))%3===0) {
          gantry(b,x,y-45,c);
        }
        for(let j=0;j<4;j++) {
          const a=x-78+j*40;
          rect(a,0,39,16+(j+i)%4*3,c.near);
          rect(a+3,17,21,1,c.body);
          if(!j) rect(a+2,14,2,3,c.edge);
        }
      } else if(n===1) reef(b,x,1,17+(i*9+21*Number(lower))%34,c);
      else if(n===2) {
        for(let j=-36;j<=36;j++) {
          const y=13+9*sin(j*.15)+6*sin(j*.71);
          rect(x+2*j,0,2,y,c.near);
          rect(x+2*j,y,2,2,c.body);
        }
        if(i%2===Number(lower)) organism(b,x+26,8,19,c);
      } else if(n===3) {
        gantry(b,x,y-24,c);
        rect(x-80,0,160,19,c.near);
        rect(x-80,17,160,1,c.body);
      } else if(n===4) {
        for(let j=0;j<28;j++) {
          const h=(i*23+j*17)%45;
          line(x+j*5-76,5,x+j*5-74-h*.4,h,c.near,4);
          rect(x+j*5-74-h*.4,h,3,1,c.body);
        }
      } else {
        cathedral(b,x,y,c);
        rect(x-80,0,160,15,c.near);
      }
    }
    ctx.restore();
  }
}

function plane(b,level,k,scroll=0) {
  const {ctx}=b,doc=ctx.canvas?.ownerDocument;
  const x=-round(mod(scroll,width));
  if(!doc) {
    ctx.save(); ctx.translate(x,0); sceneryPlane(b,level,k); ctx.restore();
    if(k&&x+width<488) {
      ctx.save(); ctx.translate(x+width,0); sceneryPlane(b,level,k); ctx.restore();
    }
    return;
  }
  let cached=bank.get(ctx);
  if(cached?.level!==level) {
    cached={level,planes:[]};
    bank.set(ctx,cached);
  }
  if(!cached.planes[k]) {
    const canvas=doc.createElement("canvas");
    canvas.width=k?width:496; canvas.height=286;
    const sheet=brush(canvas.getContext("2d"));
    sheet.ctx.translate(k?0:8,8);
    sceneryPlane(sheet,level,k);
    cached.planes[k]=canvas;
  }
  const image=cached.planes[k];
  if(!k) { ctx.drawImage(image,-8,-8); return; }
  if(x>-8) ctx.drawImage(image,x-width,-8);
  ctx.drawImage(image,x,-8);
  if(x+width<488) ctx.drawImage(image,x+width,-8);
}

export function sky(b,n,t,motion=1) {
  const c=skies[n],{rect}=b;
  plane(b,n,0);
  plane(b,n,1,t*motion*.26);
  plane(b,n,2,t*motion*.77);
  rect(-8,-8,496,286,"#03081c2d");
  for(let i=0;i<89;i++) {
    const x=mod(i*107-t*(.5+i%8*.23)*motion,498)-9;
    const y=(i*83+13)%273;
    rect(x,y,1+(i%3),1,i%9?c.light+"80":"#ffffffaa");
  }
}
