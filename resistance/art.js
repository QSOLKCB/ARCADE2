// The three original port, relay and foundry panoramas remain intact. Four
// additional landscapes share their brush, sky, water and palette primitives.
import {landscape, gradient, gradientWater, clouds, mod, gold, white, ice} from "../iron/art.js";

const {round, floor, sin, cos, abs, sqrt} = Math;
const skies = ["#994975","#216783","#1c204f","#682f7a","#1c153b","#123545","#100f39"];

function stars({rect},cam,t) {
  for (let i=0;i<120;i++) {
    const x=mod(i*53-cam*.026,480), y=(i*71)%136;
    rect(x,y,1,1,"#fffacbb0");
    if ((t+i*37)%150<15) {
      rect(x-1,y,3,1,white);
      rect(x,y-1,1,3,white);
    }
  }
}

function airship({rect,line},x,y,t) {
  rect(x+8,y+3,33,9,"#503452");
  rect(x+13,y+1,23,12,"#503452");
  rect(x+18,y,13,1,"#503452");
  rect(x+14,y+2,20,2,"#e28773");
  rect(x+9,y+7,32,2,"#9b515e");
  line(x+3,y+1,x+10,y+6,"#503452",3);
  line(x+3,y+12,x+10,y+7,"#503452",3);
  rect(x+18,y+13,15,4,"#503452");
  for(let j=0;j<4;j++) rect(x+20+3*j,y+14,2,1,gold);
  rect(x+5,y+5,2,5,"#8e4352");
  if (t%90<45) rect(x+40,y+6,2,1,white);
}

function turbine({rect,line,disc},x,y,r,t,shade) {
  rect(x-2,y,5,169-y,shade);
  rect(x-1,y,1,169-y,"#85c5c4");
  for(let j=0;j<3;j++) {
    const a=t/86+2*Math.PI*j/3, dx=cos(a)*r, dy=sin(a)*r;
    line(x,y,x+dx,y+dy,shade,2);
    line(x-dy*.08,y+dx*.08,x+dx*.7,y+dy*.7,shade,2);
    line(x+dx*.9,y+dy*.9,x+dx,y+dy,"#eac497",2);
  }
  disc(x,y,5,shade); disc(x,y,2,"#ffd893");
}

function breakwater(b,cam,t) {
  const {rect,disc,line}=b;
  gradient(b,skies[1],"#5bc5c1","#ffd79b",159);
  const sun=326-round(cam*.046);
  disc(sun,111,34,"#f5d797"); disc(sun,111,30,"#fffbba");
  clouds(b,cam,t,"#fdf8d14d","#edf5d9");
  for(let i=0;i<8;i++) {
    const x=mod(i*86-cam*.19,688)-77;
    turbine(b,x,111+i*19%26,17+i%7,t,"#499295");
  }
  // Suspension viaduct, with an express car on its upper span.
  rect(0,140,480,7,"#326e80");
  const train=mod(169+t*.7-cam*.25,800)-124;
  for(let j=0;j<4;j++) {
    const x=train+31*j;
    rect(x,132,30,8,"#30556f");
    rect(x,132,30,1,gold);
    for(let k=0;k<6;k++) rect(x+3+4*k,134,3,2,"#ffd68e");
  }
  for(let i=0;i<4;i++) {
    const x=mod(185+i*193-cam*.25,772)-193, color="#326077";
    rect(x-3,77,7,100,color);
    rect(x-5,77,11,3,color);
    if (t%85<40) rect(x-1,75,3,2,gold);
    for(let j=0;j<193;j++) {
      const y=81+j*(193-j)/201;
      rect(x+j,y,1,2,color);
      if(j%13===0) rect(x+j,y,1,140-y,color);
    }
    line(x,154,x-11,167,color,3); line(x,154,x+11,167,color,3);
  }
  for(let i=0;i<2;i++) {
    const x=mod(160+362*i-cam*.41,724)-64;
    turbine(b,x,77+12*i,42,t,"#18465d");
  }
  gradientWater(b,165,"#7cbbbb","#22617c",sun,t,"#fff1ac");
  for(let i=0;i<4;i++) {
    const x=mod(i*149-cam*.57+t/8,596)-61, y=176+(i*21)%27;
    rect(x+1,y,44,4,"#18344c"); rect(x+6,y+4,34,3,"#18344c");
    rect(x+12,y-9,11,9,"#244b60"); rect(x+15,y-14,2,5,"#244b60");
    rect(x+16,y-7,7,2,gold); rect(x-6,y+7,55,1,ice);
  }
}

function summit(b,cam,t) {
  const {rect,line,disc}=b;
  gradient(b,skies[3],"#f47fa3","#ffd79f",147);
  const moon=213-round(cam*.027);
  disc(moon,89,41,"#fcb4aa"); disc(moon,89,36,"#fff1c0");
  disc(moon+53,60,10,"#ffe8d1");
  clouds(b,cam,t,"#ffd0bb55","#ffded077");
  for(let layer=0;layer<3;layer++) {
    const left=["#f2a8bb","#b47db5","#664d99"][layer];
    const right=["#af6bb0","#765396","#343972"][layer];
    for(let i=0;i<10;i++) {
      const x=mod(i*76-cam*(.14+.14*layer)+layer*33,760)-108;
      const y=91+layer*20+(i*31+13*layer)%58;
      for(let j=-54;j<53;j++) {
        const height=abs(j)*1.2+sin(j*.44)*2;
        rect(x+j,y+height,1,146,j<0?left:right);
        const facet=28-abs(j)*.57+sin(j*.4)*6;
        if(facet>1) rect(x+j,y+height,1,facet,j<0?"#f5cff1":"#9fa6e6");
      }
    }
  }
  // Vertical glass spires and gondolas traversing the valley.
  for(let i=0;i<9;i++) {
    const x=mod(i*79-cam*.58,711)-72, y=156+i*11%55;
    for(let j=-10;j<10;j++) {
      const h=y+abs(j)*2;
      rect(x+j,h,1,110,j<0?"#365987":"#274574");
      rect(x+j,h,1,4,"#9af9ff");
    }
    rect(x-7,y+17,2,52,"#5e9abc");
  }
  for(let i=0;i<480;i+=2) rect(i,57+i*.139,2,1,"#4d315f");
  for(let i=0;i<3;i++) {
    const x=mod(150+i*208-cam*.29-t/6,624)-24, y=57+x*.139;
    line(x,y,x+3,y+10,"#52325f",2);
    rect(x-6,y+8,18,14,"#52325f"); rect(x-8,y+11,22,7,"#52325f");
    rect(x-5,y+10,16,6,gold); rect(x+2,y+10,2,6,"#52325f");
  }
}

function gear({disc,line},x,y,r,t) {
  const base="#18434e";
  disc(x,y,r,base); disc(x,y,r-5,"#397264");
  for(let i=0;i<16;i++) {
    const a=t+i*Math.PI/8, dx=cos(a),dy=sin(a);
    line(x-3+(r-1)*dx,y-3+(r-1)*dy,x-3+(r+4)*dx,y-3+(r+4)*dy,base,6);
    if(i%2===0) line(x-2,y-2,x-2+r*dx,y-2+r*dy,base,4);
  }
  disc(x,y,8,"#132e40"); disc(x,y,4,"#70aa8a");
}

function spine(b,cam,t) {
  const {rect,line}=b;
  gradient(b,skies[5],"#368275","#edec86",168);
  clouds(b,cam,t,"#88f9ad35","#74df9e41");
  for(let i=0;i<12;i++) {
    const x=mod(i*65-cam*.18,780)-80, y=88+i*19%51;
    rect(x,y,49,146,"#357265");
    for(let j=0;j<3;j++) {
      rect(x+5+j*14,y-16,9,20,"#357265");
      rect(x+6+j*14,y+7,6,15,"#beeb8f");
      for(let k=0;k<7;k++) {
        const h=(k*8+t/7)%56;
        rect(x+9+j*14+sin(k+h/6)*4-h/5,y-17-h,4+h/6,8,"#faffcc23");
      }
    }
  }
  gradientWater(b,174,"#d6f265","#236352",257,t,"#effe95");
  rect(0,119,480,8,"#173c46");
  for(let i=0;i<5;i++) {
    const x=mod(i*154-cam*.4+147,770)-100;
    gear(b,x,92+i%2*17,35,t/75);
    gear(b,x+58,133+i%2*17,27,-t/56);
    const y=142+23*sin(t/29+i*2);
    rect(x-25,0,12,83,"#224751");
    rect(x-22,34,6,y-30,"#779b7b");
    rect(x-27,y,16,31,"#173445");
    rect(x-27,y,16,4,gold);
    rect(x-29,y+26,20,7,"#112f42");
    for(let j=0;j<5;j++) line(x-28+j*4,y+28,x-26+j*4,y+30,gold);
  }
}

function crown(b,cam,t) {
  const {rect,disc,line}=b, cx=280-round(cam*.036);
  gradient(b,skies[6],"#623685","#ef6c9b",172);
  stars(b,cam,t);
  const ring=(side)=>{
    for(let x=-106;x<=106;x++) {
      const y=101-x*.28+side*sqrt(106*106-x*x)*.195;
      rect(cx+x,y,1,7,"#f51b7966");
      rect(cx+x,y,1,2,"#ffc98c"); rect(cx+x,y+4,1,1,"#ffa37e");
    }
  };
  ring(-1);
  disc(cx,100,54,"#e55c93");
  for(let y=-50;y<=50;y++) {
    const h=round(sqrt(2500-y*y));
    rect(cx-h,100+y,2*h+1,1,y<-11?"#ffc37e":y<8?"#ff896a":"#d54971");
    if(y%8===0) rect(cx-h,100+y,2*h,1,"#ffde8847");
  }
  ring(1);
  for(let i=0;i<23;i++) {
    const x=mod(i*28-cam*.21,644)-62, y=112+(i*17)%67;
    rect(x,y,30,132,"#472262");
    rect(x+6,y-8,19,8,"#472262");
    rect(x+14,y-33,2,28,"#472262");
    for(let j=0;j<4;j++) rect(x+5+j*6,y+5,2,24,"#e05985");
  }
  for(let i=0;i<5;i++) {
    const x=mod(i*172-cam*.48+143,860)-81, y=91+i*53%66;
    rect(x-16,y,32,151,"#241b49");
    for(const d of [-1,1]) {
      rect(x+13*d-5,y-16,10,163,"#181838");
      line(x+13*d,y+1,x+22*d,y-38,"#191934",3);
      rect(x+13*d-1,y-11,2,75,"#a54a97");
    }
    const top=y-13+round(5*sin(t/36+i));
    for(let j=-8;j<=8;j++) rect(x-8+abs(j),top+j,17-2*abs(j),1,j<0?gold:"#ff6599");
    rect(x-1,top+8,2,120,"#f889aaa0");
  }
  for(let j=0;j<61;j++) rect(mod(67*j-cam*.67+t/12,480),mod(153*j-t/5,270),2,1,"#ffecd0ad");
}

const panoramas=[null,breakwater,null,summit,null,spine,crown];

export function scenery(b,level,cam,climb,t) {
  const {ctx,rect}=b;
  ctx.save();
  // Let the horizon sink as the runner ascends to the high routes.
  if(climb>0) {
    rect(0,0,480,climb,skies[level]);
    stars(b,cam,t);
    ctx.translate(0,round(climb*.32));
  }
  const scene=panoramas[level];
  if(scene) scene(b,cam,t);
  else {
    landscape(b,level/2,cam,t);
    if(level===0) airship(b,mod(218-cam*.12+t/9,570)-48,42,t);
    if(level===4) {
      for(let i=0;i<44;i++) rect(mod(i*47-cam*.61,480),mod(i*73-t/3,220),2,2,"#ffbc7980");
    }
  }
  ctx.restore();
}
