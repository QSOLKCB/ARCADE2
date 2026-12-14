// IRON FRONT • original pixel scenery. All positions are display pixels.
// Round here so a fractional scroll can never soften a one-pixel highlight.
const {round, floor, abs, max, sin, sqrt} = Math;
export const ink = "#10182e";
export const ice = "#8effed";
export const gold = "#ffce65";
export const white = "#fff6d5";

export function brush(ctx) {
  function rect(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,X,Y,color,size=1) {
    const n=max(1,abs(X-x),abs(Y-y));
    for(let i=0;i<=n;i++) rect(x+(X-x)*i/n,y+(Y-y)*i/n,size,size,color);
  }
  function disc(x,y,r,color) {
    for(let i=-r;i<=r;i++) {
      const w=round(sqrt(r*r-i*i));
      rect(x-w,y+i,2*w+1,1,color);
    }
  }
  return {ctx,rect,line,disc};
}

const mod=(x,n)=>((x%n)+n)%n;
function gradient({ctx,rect},top,mid,bottom,horizon) {
  const g=ctx.createLinearGradient(0,0,0,horizon);
  g.addColorStop(0,top);
  g.addColorStop(.64,mid);
  g.addColorStop(1,bottom);
  rect(0,0,480,270,g);
}

// Two staggered banks of clouds. A narrow rim catches the horizon light.
function clouds({rect},cam,t,color,light) {
  for(let i=0;i<16;i++) {
    const x=mod(i*163-cam*.08-t/15,640)-126, y=13+i*53%96;
    const w=i*17%48+16;
    rect(x,y,w+41,2,color);
    rect(x+18,y-2,w+10,2,color);
    rect(x+w/2+7,y-i%5-3,w/2+1,i%5+2,color);
    rect(x+w+34,y+1,27,1,color);
    rect(x+12,y+2,w+7,1,light);
    rect(x+w+22,y+6,14,1,color);
  }
}

function crane({rect,line},cx,y,dir,body,edge,light,t) {
  const X=n=>cx+n*dir;
  function beam(x1,y1,x2,y2,w=1,c=body) {line(X(x1),y+y1,X(x2),y+y2,c,w);}
  function metal(x,dy,w,h,c=body) {rect(X(dir<0?x+w:x),y+dy,w,h,c);}
  // Gantry legs, catwalk and wheelhouse.
  const h=166-y;
  for(const d of [-1,1]) {
    beam(6*d,6,27*d,h,7);
    beam(4*d,10,22*d,h,2,edge);
    beam(-12*d,24,19*d,h-16,2);
  }
  metal(-19,20,42,4);
  metal(-22,1,49,5);
  metal(-20,-12,17,14);
  metal(-19,-14,15,3,edge);
  metal(-23,-3,4,5);
  metal(3,-9,15,11);
  metal(6,-7,10,4,light);
  metal(9,-8,2,6);
  metal(-13,-40,6,40);
  metal(-15,-37,10,2);
  beam(-24,1,-12,-37,2);
  beam(-10,-37,18,0,2);
  beam(-11,-38,84,-26);
  beam(-11,-36,56,-17);
  beam(-11,-35,74,-23);
  // Lattice boom, sheaves and suspended load.
  beam(8,-7,98,-33,3);
  beam(10,1,98,-28,2);
  for(let i=0;i<8;i++) {
    const x=i*11+10, y=-6-3.4*i;
    beam(x,y,x+5,y+5,2);
    beam(x+5,y+5,x+11,y-3,2);
  }
  beam(8,-7,98,-33,1,edge);
  metal(96,-33,5,7);
  const bottom=(dir===1?16:-17)+round(2*sin(t/92+dir));
  for(const x of [95,99]) metal(x,-27,1,bottom+27);
  metal(94,bottom,8,4);
  beam(96,bottom+4,82,bottom+14);
  beam(98,bottom+4,112,bottom+14);
  metal(80,bottom+14,35,13);
  metal(80,bottom+14,35,1,edge);
  for(let i=0;i<7;i++) metal(82+i*5,bottom+16,1,10,edge);
  if(t%90<56) metal(-12,-43,3,3,"#ff7657");
}

function harbor(b,cam,t) {
  const {rect,disc}=b;
  gradient(b,"#994975","#ff885b","#ffe19b",154);
  const sun=259-round(cam*.035);
  disc(sun,92,50,"#ffc16e");
  disc(sun,92,46,"#fff5aa");
  for(const y of [94,102,109,117,125,134])
    rect(sun-48,y,97,1+floor((y-94)/11),"#ffac63");
  clouds(b,cam,t,"#b942665e","#ffcb8188");
  // Gulls glide through the lighter gaps in the cloud bank.
  for(let i=0;i<6;i++) {
    const x=mod(184+i*17+t/10-cam/7,510)-8, y=58+(i*13)%29;
    const flap=round(sin(t/16+i));
    rect(x,y,3,1,"#794261");
    rect(x-2,y-flap,2,1,"#794261");
    rect(x+3,y-flap,2,1,"#794261");
  }
  for(let i=0;i<54;i++) {
    const x=mod(i*10-cam*.14,540)-29,h=(i*23%29)+10;
    rect(x,158-h,9+i%9,h,"#cc716a");
    if(i%4===0) {
      rect(x,141-h,5,20,"#cc716a");
      rect(x,144-h,5,3,"#f19774");
    }
  }
  // Distant loading bays with lit windows.
  for(let i=0;i<22;i++) {
    const x=mod(i*27-cam*.21,594)-60,h=(i*17%21)+13;
    rect(x,162-h,29,h,"#795369");
    rect(x+8,156-h,14,6,"#795369");
    if(i%3===0) rect(x+11,132-h,1,27,"#795369");
    for(let j=0;j<5;j++) rect(x+3+j*5,165-h,3,2,i%2?"#ffb777":"#ad676e");
  }
  for(let i=0;i<2;i++) {
    const x=mod(55+i*381-cam*.32+215,810)-215;
    crane(b,x,i===0?78:94,i===0?1:-1,"#264155","#426077","#ffb674",t);
  }
  rect(0,157,480,5,"#343850");
  gradientWater(b,158,"#9e6772","#1d505e",sun,t,"#ffbe71");
}

function gradientWater({ctx,rect},y,top,bottom,sun,t,reflection) {
  const g=ctx.createLinearGradient(0,y,0,216);
  g.addColorStop(0,top); g.addColorStop(1,bottom);
  rect(0,y,480,110,g);
  for(let i=0;i<158;i++) {
    const x=(i*97+round(sin(i+t/27)*4))%520-23;
    rect(x,y+i*43%65,3+i*7%27,1,i%3?"#f5ebd129":"#18183352");
  }
  for(let i=0;i<46;i++) {
    const x=sun+sin(t/20+i)*7+(i*29%47)-29;
    rect(x,y+i*7%61,i*17%26+4,1,i%2?reflection:"#ffad7480");
  }
}

function relay({line,rect,disc},x,y,t) {
  for(const d of [-1,1]) {
    line(x+3*d,y,x+21*d,208,"#204567",4);
    line(x+7*d,y+21,x-d*13,y+62,"#204567",2);
  }
  rect(x-11,y-3,25,7,"#18344e");
  rect(x-16,y+40,34,4,"#18344e");
  for(let i=-28;i<28;i++) {
    const d=i*i/42;
    rect(x+i,y-i*.52-d,2,3+d*.18,"#256188");
    rect(x+i,y-i*.52-d,2,1,"#9ee9ed");
  }
  line(x-27,y-4,x-14,y-34,"#265077",2);
  line(x+26,y-30,x-14,y-34,"#265077",2);
  line(x,y,x-14,y-34,"#265077",2);
  disc(x-14,y-34,3,"#142b4a");
  if(t%70<35) disc(x-14,y-34,2,"#fffbd2");
}

function frost(b,cam,t) {
  const {rect,disc,line}=b;
  gradient(b,"#1c204f","#3667a5","#b6f8f0",167);
  const moon=343-round(cam*.05);
  disc(moon,74,27,"#8acbe0");
  disc(moon,74,25,"#d4f8f4");
  for(let i=0;i<60;i++) rect(i*73%480,i*47%100,i%3?1:2,1,"#defbff");
  // Layered ribbons of aurora.
  for(let i=0;i<480;i+=2) {
    const y=37+21*sin(i/78+t/110)+8*sin(i/27);
    rect(i,y-24,2,37+4*sin(i),"#49f0c82a");
    rect(i,y-3,2,18,"#7affc92d");
    rect(i,y+9,2,7,"#55fdf438");
  }
  for(let i=0;i<7;i++) {
    const x=mod(i*122-cam*.18,854)-159,h=99+(i*37)%50;
    for(let j=-100;j<100;j++) {
      const y=h+abs(j)*.9+sin(j/4)*2;
      const snow=20+sin(j/4)*5-abs(j)*.5;
      rect(x+j,y,1,100,j<0?"#7cb2d5":"#4276ae");
      if(snow>0) rect(x+j,y,1,snow,j<0?"#c7fcff":"#8bd8ed");
    }
  }
  for(let i=0;i<33;i++) {
    const x=mod(i*19-cam*.32,627)-34, y=156-i*17%31;
    line(x,y,x,196,"#1b5079",2);
    for(let j=0;j<7;j++) {
      rect(x-j*2,y+5*j,2+j*4,6,"#265c80");
      rect(x-j*2,y+5*j,2+j*3,1,"#81c7db");
    }
  }
  gradientWater(b,173,"#6bafc9","#1a4063",moon,t,"#affeeb");
  for(let i=0;i<2;i++) relay(b,mod(i*347-cam*.43+185,694)-67,102+i*26,t);
  for(let i=0;i<75;i++) rect(mod(i*67+t/5-cam*.5,480),mod(i*83+t/3,228),i%3?1:2,1,"#e5fffe");
}

function foundry(b,cam,t) {
  const {rect,disc,line}=b;
  gradient(b,"#1c153b","#9f2251","#ff6e37",170);
  const sun=247-round(cam*.025);
  disc(sun,85,51,"#fd593f");
  disc(sun,85,47,"#ffd36e");
  disc(sun,85,43,"#321435");
  clouds(b,cam,t,"#48183e77","#ff6c6266");
  for(let i=0;i<19;i++) {
    const x=mod(i*34-cam*.21,646)-65,y=144-i*31%53;
    rect(x,y,26,129,"#712349");
    rect(x+4,y-7,18,10,"#712349");
    rect(x+8,y-28,6,22,"#712349");
    for(let j=0;j<3;j++) rect(x+4+j*6,y+3,3,12,"#ff8255");
  }
  gradientWater(b,174,"#ffb136","#b4284c",sun,t,"#ffed83");
  rect(0,125,480,6,"#342145");
  for(let i=0;i<20;i++) {
    const x=mod(i*30-cam*.36,600)-60;
    line(x,131,x+14,145,"#342145",3);
    line(x+14,145,x+30,131,"#342145",3);
  }
  rect(0,146,480,4,"#342145");
  for(let i=0;i<3;i++) {
    const x=mod(i*213-cam*.38+177,639)-87,y=70+(i*47)%39;
    rect(x,y-35,24,176,"#281b38");
    rect(x+5,y-33,7,129,"#533155");
    for(let j=0;j<6;j++) rect(x-5,y+j*23-31,34,5,"#251a34");
    rect(x+20,y+21,39,16,"#271e3d");
    rect(x+20,y+23,38,3,"#713250");
    rect(x+40,y+36,22,6,"#351c3e");
    rect(x+43,y+42,16,155-y,"#ff6c32");
    for(let j=0;j<5;j++) rect(x+45+j*2,y+42,2,146-y+sin(j+t/8)*4,"#ffde67");
  }
  for(let i=0;i<62;i++) rect(mod(i*63-cam*.6-t/7,480),mod(i*47-t/3,228),1,2,"#ffae55");
}

export function landscape(b,n,cam,t) {
  [harbor,frost,foundry][n](b,cam,t);
  const {rect}=b;
  const [back,edge,signal]=[
    ["#1d3549","#508487","#ffb464"],["#132446","#659ac2","#86faff"],["#2b1b39","#7c4962","#ff8156"]
  ][n];
  // Near silhouettes: mooring posts, conduit and recessed cargo.
  for(let i=0;i<7;i++) {
    const x=mod(i*112-cam*.72+142,784)-114;
    const y=i%3===0?187:198;
    rect(x,196,5,33,back);
    rect(x-2,194,9,5,back);
    rect(x-1,194,7,1,signal);
    if(i%3!==2) {
      for(let k=0;k<112;k+=2) rect(x+k,199+sin(k/112*Math.PI)*12,2,2,back);
    } else {
      rect(x+12,y-7,70,42,back);
      rect(x+12,y-7,70,2,edge);
      for(let k=0;k<9;k++) rect(x+17+k*7,y-3,2,34,edge);
      rect(x+12,y,70,3,back);
    }
  }
}

export function deck({rect,line},cam,n) {
  const edge=["#639394","#82b1db","#a36473"][n];
  const light=["#acd6c2","#ddfeff","#ffba7d"][n];
  rect(0,228,480,42,ink);
  for(let x=-cam%80;x<480;x+=80) {
    rect(x,228,79,2,light);
    rect(x,230,79,5,edge);
    rect(x+5,232,53,3,"#354961");
    rect(x+60,232,14,3,"#354961");
    rect(x+2,237,76,5,"#34465b");
    rect(x+2,237,76,1,edge);
    rect(x+6,239,2,2,ink); rect(x+72,239,2,2,ink);
    rect(x+23,238,33,3,ink); rect(x+26,239,27,1,ice);
    for(const d of [-1,1]) {
      line(x+35+d*28,243,x+35+d*5,266,"#27384f",6);
      line(x+35+d*28,243,x+35+d*5,266,"#45596c");
    }
    rect(x+66,242,12,28,"#2e4155"); rect(x+68,242,2,27,"#526477");
    rect(x+62,247,19,4,ink);
    rect(x+64,249,15,1,edge);
    rect(x+26,253,21,6,ink);
    for(let i=0;i<3;i++) line(x+28+i*6,257,x+31+i*6,253,gold,2);
  }
}

// Shared pixel primitives for THE RESISTANCE.
export {mod, gradient, clouds, gradientWater};
