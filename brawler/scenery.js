// STREET RECKONING • six districts. Ground contact is at y=146..245.
// Parallax and animated lights depend on the action clock and camera alone.
import {text} from "../iron/render.js";
import {U} from "./actions.js";
import {LEVELS} from "./levels.js";
const {sin,cos,abs,floor,round}=Math;
const mod=(x,n)=>(x%n+n)%n;
const shadow="#14132d",lit="#ffde8d",cream="#fff4cc";

function gradient(b,top,bottom,from=0,to=143) {
  const g=b.ctx.createLinearGradient(0,from,0,to);
  g.addColorStop(0,top); g.addColorStop(1,bottom);
  b.rect(0,from,480,to-from,g);
}

function title(b,x,y,label,color,scale=1) {
  b.ctx.save(); b.ctx.translate(round(x),round(y)); b.ctx.scale(scale,scale);
  text(b,0,0,label,color);
  b.ctx.restore();
}

function strip(camera,spacing,offset,draw) {
  const start=floor((camera-offset)/spacing);
  for(let j=start;j*spacing-camera+offset<480;j++) draw(round(j*spacing-camera+offset),mod(j,12));
}

function skyline({rect:r},cam,horizon,body,edge,accent) {
  strip(cam,22,0,(x,i)=>{
    const y=horizon-19-(i*47)%56;
    r(x,y,23,horizon-y,body);
    r(x,y,4,horizon-y,edge);
    r(x+4,y-5,14,6,body);
    if(i%3) {
      r(x+7,y-18,1,17,edge); r(x+6,y-18,3,2,accent);
    }
    for(let j=y+3;j<horizon-2;j+=6) {
      r(x+8,j,8,2,edge);
      if((i+j)%5<2) r(x+13,j,5,1,accent);
    }
  });
}

// A slice of sky between record shops. Tube signs cast broken reflections
// on the street below, in the same coordinate system as their windows.
function neon(b,cam,t) {
  const {rect:r,disc}=b;
  gradient(b,"#261a58","#fb458c");
  disc(159-round(cam*.04),54,25,"#fa83a4");
  disc(159-round(cam*.04),54,22,"#ffd5ad");
  skyline(b,cam*.16,136,"#563371","#a65490","#ff947f");
  skyline(b,cam*.29,145,"#282553","#3e397b","#6be0ee");
  const cyan="#51ffed",pink="#ff507e";
  strip(cam*.75,425,-46,(x,i)=>{
    // Upper floors, fire escape, ventilation and storefront lintels.
    r(x,0,162,145,"#201938"); r(x+242,0,183,145,"#161a39");
    for(let j of [0,242]) {
      const X=x+j;
      for(let k=0;k<5;k++) {
        const u=X+k*31+5;
        r(u,9,26,37,"#302858"); r(u+2,13,21,28,shadow);
        r(u+4,14,17,24,k%3===1?"#714076":"#413362");
        r(u+7,20,11,18,k%3===1?"#d66989":"#584c8a");
        r(u+13,13,2,26,shadow); r(u,33,26,3,shadow);
      }
      r(X,42,163,5,"#10152d"); r(X,43,163,1,"#664079");
      r(X+5,38,154,2,"#171427");
      for(let k=0;k<20;k++) r(X+4+k*8,35,2,10,"#171427");
      r(X+6,80,150,64,"#100f29"); r(X+10,86,142,54,"#332856");
      for(let k=0;k<11;k++) r(X+11,87+k*5,140,2,"#493261");
      r(X+14,87,3,51,"#84507e"); r(X+125,86,16,49,"#251b41");
      r(X+5,81,150,3,"#9d3570"); r(X+5,83,150,1,pink);
      r(X+4,135,153,9,"#1b1536"); r(X+6,136,153,1,"#65396a");
    }
    // Corner diner, vending cabinet and an open alley.
    r(x+72,84,82,50,"#1b1439"); r(x+75,86,76,44,"#903765");
    r(x+75,87,74,31,"#e46171"); r(x+75,90,74,25,"#ff987d");
    r(x+75,96,74,16,"#ffd28a");
    for(let j=0;j<8;j++) r(x+78+j*9,108-j%3*4,6,12+j%3*4,"#a04a6d");
    for(let j=0;j<4;j++) r(x+74+j*24,85,3,46,"#502151");
    r(x+72,117,82,3,"#672147"); r(x+72,120,82,1,pink);
    r(x+114,85,2,13,"#65264d"); disc(x+115,97,5,"#ffce7f");
    r(x+69,48,89,31,"#311545"); r(x+70,51,88,25,"#9b215e");
    r(x+71,52,86,23,"#391744"); r(x+73,54,82,19,"#5a2352");
    const venue=["VINYL","NOIR","RAMEN","BUMPER"][i%4];
    title(b,x+113-venue.length*6,58,venue,pink,2);
    title(b,x+114-venue.length*6,57,venue,cream,2);
    r(x+71,52,86,1,pink); r(x+71,74,86,1,pink);
    r(x+159,35,22,58,"#871957"); r(x+161,37,18,54,"#ff376f");
    r(x+162,38,16,52,"#44154a");
    for(let j=0;j<3;j++) title(b,x+164,41+j*16,"HOT"[j],cream,2);
    r(x+166,88,8,1,lit);
    r(x+250,50,144,31,"#173962"); r(x+253,52,138,27,"#20628a");
    r(x+256,54,132,23,"#1e3051"); r(x+257,55,130,1,cyan);
    const marquee=["FREQUENCY","LATE SHOW","STEREO","LIVE NOW"][i%4];
    title(b,x+324-marquee.length*6,60,marquee,cyan,2);
    r(x+256,76,132,2,cyan);
    r(x+242,83,69,50,"#234771");
    for(let j=0;j<3;j++) {
      r(x+244+j*22,86,18,34,"#287493"); r(x+246+j*22,88,13,30,"#51b7bc");
      r(x+246+j*22,89,2,24,cyan); r(x+244+j*22,103,18,2,"#3888a2");
    }
    r(x+250,122,56,2,cyan);
    r(x+380,96,31,48,"#141832"); r(x+382,98,27,45,"#833467");
    r(x+384,99,23,21,"#ff7897");
    for(let j=0;j<3;j++) {
      r(x+385,100+j*6,21,4,"#ffccb1");
      for(let k=0;k<5;k++) r(x+386+k*4,101+j*6,2,3,j===1?pink:"#c35179");
    }
    r(x+386,125,9,2,lit); r(x+397,124,7,6,shadow); r(x+388,136,13,3,shadow);
    for(let j=0;j<80;j+=2) {
      r(x+162+j,round(16+sin(j/25.5)*13+j*.14),2,2,shadow);
      r(x+162+j,round(28+sin(j/25.5)*17-j*.11),2,1,shadow);
    }
    r(x+235,18,4,126,shadow); r(x+220,24,29,3,shadow);
    r(x+221,27,12,2,cyan); r(x+244,84,3,56,cyan);
    for(let j=0;j<12;j++) {
      const X=x+164+j*6;
      r(X,141-j*2,6,3,"#2b2356"); r(X,141-j*2,6,1,"#61509c");
    }
    for(let j=0;j<4;j++) {
      const h=4+j*4;
      r(x+67-h,46-h,95+2*h,37+2*h,"#ff37750e");
      r(x+248-h,48-h,148+2*h,33+2*h,"#0effeb0c");
    }
  });
  for(let j=0;j<95;j++) {
    const x=mod(j*79-cam*.92-t*2,490),y=mod(j*43+t*(5+j%4),270);
    r(x,y,1,4,"#aec7f34a"); r(x-1,y+4,1,3,"#aec7f330");
  }
}

function subway(b,cam,t) {
  const {rect:r,line}=b;
  gradient(b,"#1a1a3b","#378484");
  for(let j=0;j<4;j++) r(0,14+j*6,480,4,"#10182c");
  strip(cam*.38,94,0,x=>{
    r(x,40,92,91,"#335973");
    for(let j=0;j<8;j++) r(x,43+j*10,94,2,"#3d7381");
    r(x+2,45,88,2,"#b3fff1"); r(x,78,90,8,"#224865");
  });
  // Passing express, with door pairs and silhouettes behind the lit glass.
  const elapsed=mod(t,340);
  if(elapsed<225) strip(cam*.68+elapsed*6,164,-11,x=>{
    r(x,61,159,69,"#161d3b"); r(x+2,58,155,61,"#668594");
    r(x+4,57,151,4,"#8ab2b9"); r(x+2,65,155,6,"#145571");
    r(x+2,97,155,12,"#186086"); r(x+2,109,155,2,"#fa9e63");
    for(let j=0;j<5;j++) {
      const X=x+7+j*29;
      r(X,73,24,22,shadow); r(X+2,75,20,18,"#7acbc3"); r(X+2,75,20,4,"#c1f3cd");
      r(X+5,83,5,9,"#376680"); r(X+4,88,9,5,"#376680"); r(X+13,77,2,15,"#599d9f");
    }
    r(x+61,68,35,51,shadow);
    for(let j=0;j<2;j++) {
      const X=x+62+j*17;
      r(X,69,16,49,"#4f738e"); r(X+3,74,10,20,"#7fc7c2"); r(X+3,75,10,2,"#e2ffdb");
    }
  });
  strip(cam,214,-32,(x,i)=>{
    r(x,0,25,140,shadow); r(x+3,18,18,121,"#2a4360"); r(x+6,47,5,88,"#426781");
    for(let j of [49,100,128]) {r(x-2,j,29,6,shadow); r(x-1,j,27,2,"#658595");}
    r(x+3,78,18,18,"#df6442"); title(b,x+6,80,"3",cream,2);
    r(x+46,0,3,50,shadow); r(x+179,0,3,50,shadow);
    r(x+38,46,151,26,shadow); r(x+41,48,145,1,"#ffb458");
    title(b,x+46,52,["EAST LOOP","NIGHT LINE","DEPOT","JUNCTION","LINE 3","LAST STOP"][i%6],lit,2);
    line(x+171,53,x+177,59,lit,2); line(x+177,59,x+171,65,lit,2);
    r(x+66,36,105,3,"#96ffed"); r(x+63,39,111,2,"#70c8c7");
  });
  r(0,129,480,13,"#122033"); r(0,136,480,5,"#d59a4e");
  for(let i=0;i<480;i+=10) r(i,137,6,2,"#f9c864");
}

function docks(b,cam,t) {
  const {rect:r,disc,line}=b;
  gradient(b,"#984b80","#ffae59");
  const sun=186-cam*.06;
  disc(sun,86,46,"#ffbd65"); disc(sun,86,38,"#ffedac");
  for(let i=0;i<6;i++) r(sun-56,81+i*6,112,1+i/2,"#ff995f");
  for(let i=0;i<20;i++) r(mod(i*47-cam*.1+t*.19,580)-70,24+i*13%57,20+i*13%64,2,"#ffc08288");
  skyline(b,cam*.2,128,"#aa5265","#b9666a","#ffb76e");
  r(0,117,480,30,"#633f6a");
  for(let i=0;i<80;i++) r(mod(i*26+t*.4-cam*.4,510)-17,118+i*7%25,8+i*7%22,1,i%3?"#ac5d73":"#eb9b6e");
  strip(cam*.52,240,-37,(x,i)=>{
    const y=51+i%2*10;
    for(let j of [-1,1]) {
      line(x+34+j*3,y,x+34+j*21,118,"#3b3155",5);
      line(x+34+j*4,y,x+34+j*21,118,"#68385d",2);
    }
    r(x+12,y,48,6,"#3b3155"); r(x+19,y-14,22,15,"#3b3155"); r(x+20,y-12,10,6,"#c27070");
    r(x+34,y-36,3,36,"#3b3155"); line(x+34,y-36,x+138,y-20,"#3b3155");
    line(x,y-12,x+163,y-17,"#3b3155",4); line(x,y-21,x+163,y-26,"#3b3155",2);
    for(let j=0;j<16;j++) line(x+10*j,y-20-j*.3,x+7+10*j,y-12-j*.3,"#573457",2);
    const lift=round(10*sin(t*.04+i));
    r(x+121,y-16,2,51+lift,"#3b3155"); r(x+109,y+32+lift,27,17,"#3b3155");
    for(let j=0;j<5;j++) r(x+111+j*5,y+34+lift,3,13,"#833c56");
  });
  strip(cam*.91,340,-46,(x,i)=>{
    for(let j=0;j<3;j++) {
      const X=x+(j%2)*82, Y=105-floor(j/2)*40;
      r(X,Y,82,40,"#272440"); r(X+2,Y+2,78,35,j===1?"#32607d":"#954351");
      for(let k=0;k<10;k++) r(X+5+k*8,Y+4,4,31,j===1?"#244861":"#693650");
      r(X+2,Y+2,77,2,j===1?"#65a2ac":"#da6a54");
      text(b,X+9,Y+11,"BAY 0"+(i+1),lit);
    }
  });
}

function market(b,cam,t) {
  const {rect:r,disc,line}=b;
  gradient(b,"#242353","#c0446a");
  skyline(b,cam*.12,128,"#663266","#873963","#db6876");
  strip(cam*.48,120,0,(x,i)=>{
    const base=74+i%3*10;
    for(let j=0;j<3;j++) {
      const y=base+j*18;
      r(x+19,y,86,41,"#512340"); r(x+24,y+2,76,26,"#b53c43");
      for(let k=0;k<7;k++) r(x+28+k*10,y+5,6,11,"#ffb467");
      for(let k=0;k<10;k++) r(x+k*4,y-k-1,122-k*8,3,"#292344");
      r(x,y,119,2,"#e46952"); r(x+12,y-5,94,2,"#824055");
    }
  });
  strip(cam*.78,176,-12,(x,i)=>{
    const y=i%2?90:81;
    r(x,y,172,60,"#371a38"); r(x+5,y+10,162,43,"#d46b42");
    r(x+6,y+11,160,24,"#f9b95f");
    for(let k=0;k<14;k++) {
      r(x+12*k,y+1,12,14,k%2?"#ba3f4e":"#f4a55c"); r(x+12*k,y+13,12,3,"#7b2a48");
    }
    r(x+12,y-4,145,10,"#67213b"); text(b,x+24,y-3,i%2?"SPICE    AND    STEAM":"NIGHT    BLOOM    TEA",cream);
    for(let j=0;j<8;j++) {
      const X=x+11+j*19;
      const Y=118+(j*7+i*4)%10+round(sin(t*.09+j*27));
      disc(X,Y,5,"#623145"); r(X-6,Y+5,13,16,"#623145"); r(X-3,Y+6,7,12,"#74314b");
    }
    r(x,134,174,11,"#412040");
    for(let j=0;j<16;j++) r(x+11*j,135,7,3,"#a73d4f");
  });
  strip(cam*.89,44,-12,(x,i)=>{
    const y=42+round(14*sin(i*Math.PI/3));
    line(x,y,x+44,42+round(14*sin((i+1)*Math.PI/3)),shadow);
    r(x,y,1,11,shadow); r(x-1,y+24,3,11,"#fe9552");
    disc(x,y+17,12,"#ff4d4233"); disc(x,y+17,9,"#e13738");
    r(x-5,y+9,11,17,"#fb783d"); r(x-2,y+9,5,17,"#ffbe5a");
    r(x-5,y+7,10,3,"#632540"); r(x-5,y+25,10,3,"#632540");
  });
}

function forge(b,cam,t) {
  const {rect:r,line,disc}=b;
  gradient(b,"#341c39","#ff7b35");
  strip(cam*.45,138,0,(x,i)=>{
    r(x,0,84,103,"#431e37"); r(x+9,0,15,99,"#5e2a3a"); r(x+13,0,3,99,"#8b343d");
    r(x,88,85,22,"#2b1e35"); r(x+35,105,31,41,"#ff8b38");
    for(let j=0;j<6;j++) r(x+37+j*4,105,4,19+mod(j*13+t,26),"#ffdc69");
    const ax=x+73,ay=60+i%2*18;
    for(let j=0;j<10;j++) {
      const a=j*Math.PI/5+t*.04;
      line(ax+cos(a)*19,ay+sin(a)*19,ax+cos(a)*28,ay+sin(a)*28,"#331e36",8);
    }
    disc(ax+4,ay+4,23,"#331e36"); disc(ax+4,ay+4,17,"#7e343a");
    disc(ax+4,ay+4,14,"#52203a"); disc(ax+4,ay+4,6,"#2b1e35");
  });
  strip(cam*.9,240,-32,x=>{
    r(x,0,27,145,"#261936"); r(x+3,0,6,143,"#633041"); r(x+3,0,2,143,"#a5423a");
    line(x+19,84,x+78,26,"#291d35",8);
    r(x+39,0,12,81,"#292039"); r(x+41,0,3,81,"#70424b");
    for(let j=1;j<6;j++) r(x+36,j*13,19,6,"#392538");
    r(x+30,81,32,20,"#292039"); r(x+31,100,28,1,lit);
    for(let j=0;j<4;j++) line(x+31+j*7,96,x+34+j*7,88,"#e77137",3);
    r(x,100,240,3,"#371933");
    for(let j=0;j<10;j++) r(x+j*24,102,3,40,"#371933");
    r(x,122,240,2,"#371933"); r(x,135,240,14,"#291a31");
    for(let j=0;j<9;j++) r(x+j*24,136,12,4,"#ce5432");
  });
  for(let i=0;i<50;i++) r(mod(i*191-cam*.35+sin(t*.1+i)*7,480),mod(i*29-t*2,144),1,3,lit);
}

function citadel(b,cam,t) {
  const {rect:r,line,disc}=b;
  gradient(b,"#0f1e4b","#8e75cd");
  const moon=308-round(cam*.04);
  disc(moon,68,32,"#8889d2"); disc(moon,68,30,"#b9deff"); disc(moon,68,27,"#e8f6ff");
  skyline(b,cam*.13,133,"#374689","#665e9e","#ccb9ff");
  skyline(b,cam*.3,165,"#20285c","#3a4a83","#78cfee");
  strip(cam*.83,167,-22,(x,i)=>{
    r(x,0,31,145,"#101734"); r(x+4,0,23,142,"#332753"); r(x+7,0,3,134,"#a07252");
    r(x+11,0,1,132,lit); r(x+23,0,2,133,"#674253");
    for(let j of [32,125,134]) {r(x-2,j,35,5,"#16102a"); r(x-1,j,33,2,"#ffc879");}
    r(x+95,0,3,135,"#2e2a59"); r(x+27,94,140,3,"#2e2a59");
    for(let j=0;j<2;j++) line(x+31+j*73,124,x+84+j*73,37,"#fffaff22",8);
    if(i%2) {
      r(x+60,0,74,100,"#311c3f"); r(x+64,0,66,96,"#8e2f4e");
      r(x+67,0,60,93,"#571d40");
      for(let j of [-1,1]) {
        line(x+95,84,x+95+23*j,56,lit,3);
        line(x+95,70,x+95+23*j,56,lit,3);
        line(x+95,70,x+95+10*j,43,lit,3);
      }
      disc(x+96,75,4,lit);
    } else {
      for(let j=-2;j<=2;j++) {
        r(x+95+j*12,0,2,42-abs(j)*6,"#bf886d");
        disc(x+95+j*12,48-abs(j)*6,3,"#ffbd6e");
        r(x+94+j*12,43-abs(j)*6,3,11,cream);
      }
    }
  });
  r(0,139,480,8,shadow); r(0,139,480,2,lit);
}

const palettes=[
  ["#363165","#221f47","#605080","#15162f"],
  ["#536b7a","#283853","#798d92","#212838"],
  ["#7d545f","#412f4b","#c37c64","#31223b"],
  ["#77415c","#342139","#b35652","#351936"],
  ["#573043","#2a192d","#8c4a41","#161127"],
  ["#38385e","#1e1635","#79618b","#12132a"]
];

function floorTiles(b,cam,t,level) {
  const {rect:r,line}=b;
  const [top,bottom,edge,seam]=palettes[level];
  gradient(b,top,bottom,142,270);
  const tile=level===2?24:level===3?39:76;
  for(let j=0;j<5;j++) {
    const y=143+19*j+2*j*j,h=20+j*4;
    r(0,y,480,1,seam); r(0,y+1,480,1,edge+"85");
    strip(cam,tile,level===3&&j%2?19:0,(x,i)=>{
      r(x,y,1,h,seam); r(x+1,y+1,1,h-1,edge+"66");
      r(x+6,y+5,tile*.26,1,edge+"55"); r(x+11,y+7,tile*.18,1,edge+"33");
      if(level===4||level===2) {
        r(x+4,y+4,2,2,seam); r(x+4,y+h-5,2,2,seam);
      }
      if(level===5) {
        r(x+3,y+3,tile-5,h-5,(i+j)%2?"#363669":"#222549");
        r(x+2,y+2,tile-4,1,"#e8bf8a99");
      }
    });
  }
  if(level===0||level===3) {
    const rain=level===0;
    strip(cam*.75,rain?425:176,rain?-46:0,x=>{
      for(let j=0;j<65;j++) {
        const W=j*19%51,Y=mod(j*53+sin(t*.15+j)*2,98);
        const X=mod(j*j*17,51)-W/2;
        r(x+93+X,144+Y,W,1+j%2,rain?"#f54a8c56":"#f07d4856");
        if(rain) r(x+261+X,144+Y,W,1,"#67ebe450");
      }
    });
  }
  if(level===5) {
    r(0,181,480,34,"#6d2445");
    for(let j of [181,211]) {
      r(0,j,480,1,lit); r(0,j+3,480,1,"#cc8756");
    }
    strip(cam,36,0,x=>{line(x,194,x+5,198,"#c66455"); line(x+5,198,x,202,"#c66455");});
  }
  if(level!==5) strip(cam,84,0,x=>r(x,249,58,3,level===0?"#e6936a":"#e2974a"));
  r(0,254,480,16,seam); r(0,255,480,1,edge);
  strip(cam,66,0,x=>{r(x+3,257,58,4,bottom); r(x+3,258,17,1,edge);});
}

const streets=[neon,subway,docks,market,forge,citadel];

// One-off structures sit in front of repeating distant architecture and
// behind the pavement. Their foundations share the encounter coordinates.
function landmark(b,X,level,t,final) {
  const {ctx,rect:r,line,disc}=b;
  if(X < -160 || X > 640) return;
  ctx.save(); ctx.translate(X,0);
  switch(level) {
    case 0:
      if(!final) {
        // Blackout shutters with a pirate radio mural.
        r(-79,65,158,77,shadow); r(-76,68,152,71,"#2e2451");
        for(let i=0;i<12;i++) r(-74,70+i*5,148,2,"#432458");
        for(const j of [-1,1]) for(let i=0;i<4;i++)
          line(j*19,96+i*6,j*(57-i*9),77+i*10,"#cf5086",4);
        disc(0,100,20,shadow); disc(0,100,16,"#7dd1bf"); disc(0,100,14,shadow);
        line(-6,104,3,88,lit,3); r(-5,103,15,3,lit); line(8,103,0,113,lit,3);
        text(b,-29,125,"NO SILENCE","#65ccb9");
        break;
      }
      r(-115,45,230,97,shadow); r(-108,51,216,84,"#3a164f");
      for(let j=-10;j<=10;j++) {
        const h=round(22+9*sin(t*.13+j)+9*cos(t*.11-j*.7));
        for(let k=0;k<h;k+=5) r(j*10-4,131-k,7,3,k>25?"#ef4775":"#853582");
      }
      for(const j of [-1,1]) {
        for(let i=0;i<3;i++) {
          line(j*(57+i*11),51,j*(68+i*11),67,"#ff5890",3);
          line(j*(57+i*11),83,j*(68+i*11),67,"#ff5890",3);
        }
      }
      title(b,-44,56,"SIREN","#ff538e",3); title(b,-45,55,"SIREN",cream,3);
      r(-103,85,206,2,"#63edff");
      break;
    case 1:
      r(-108,28,216,114,"#162033"); r(-105,32,210,100,"#43506b");
      r(-99,35,198,95,"#21364a");
      if(!final) {
        title(b,-88,43,"NIGHT SERVICE","#98ded6",2);
        for(let i=0;i<3;i++) {
          const y=74+i*18;
          line(-88,y,84,y,["#e08e61","#67b5c5",lit][i],3);
          for(let j=0;j<5;j++) disc(j*38-76,y,4,cream);
        }
        line(-55,110,-16,74,cream,3);
        break;
      }
      r(-92,42,184,80,shadow);
      title(b,-53,48,"SWITCH",lit,3);
      text(b,-35,81,"OUT OF ORDER","#ff7659");
      for(let i=0;i<17;i++) {
        line(-88+i*10,99,-80+i*10,91,lit,4);
        r(-83+i*10,111,4,3,"#a83243");
      }
      break;
    case 2:
      r(-88,42,176,99,"#282033"); r(-86,45,172,97,"#5c3853");
      for(let j=-82;j<85;j+=8) r(j,45,3,96,"#754458");
      r(-64,67,128,75,shadow); r(-60,69,120,72,"#47324e");
      for(let j=0;j<8;j++) r(-60,72+j*9,120,4,"#382b45");
      title(b,-55,49,final?"KEEL / 09":"DRY CARGO",lit,2);
      for(const j of [-1,1]) {
        disc(j*75,87,10,cream); disc(j*75,87,6,"#833f51");
        r(j*75-2,76,4,6,"#e65d43"); r(j*75-2,92,4,6,"#e65d43");
      }
      break;
    case 3:
      // A gate of lacquered wood and a giant folding fan.
      r(-89,41,178,101,"#331b37"); r(-80,44,160,96,"#71243a");
      r(-76,47,152,93,"#431738");
      for(let i=-14;i<=14;i++) {
        const angle=i*.09;
        const x=round(sin(angle)*70),y=round(134-cos(angle)*70);
        line(0,134,x,y,i%2?"#ff9f55":"#cf455c",4);
        r(x,y,4,2,lit);
      }
      r(-102,40,204,7,shadow); r(-105,38,210,3,lit);
      for(const j of [-1,1]) {
        r(j*78-5,47,10,94,"#a32947"); r(j*78-4,47,2,94,"#ef6b54");
        r(j*78-7,49,14,5,lit);
      }
      r(-40,45,80,25,shadow);
      title(b,-28,51,final?"SILK":"BLOOM",lit,2);
      break;
    case 4:
      r(-83,0,166,142,"#2c1c35");
      for(const j of [-1,1]) {
        r(j*62-11,0,22,142,"#82353d"); r(j*62-9,0,6,142,"#c96144");
        for(let i=0;i<5;i++) r(j*62-13,30+i*26,26,6,shadow);
      }
      if(!final) {
        const piston=round(33+25*sin(t*.09));
        r(-17,0,34,piston+20,"#6b5971"); r(-12,0,8,piston+20,"#cf9780");
        r(-44,piston+20,88,26,"#6d4249");
        for(let i=0;i<8;i++) line(i*10-43,piston+39,i*10-36,piston+26,lit,4);
        r(-41,118,82,10,"#ff743c"); r(-39,119,78,3,lit);
        break;
      }
      disc(0,88,44,"#6b3747"); disc(0,88,38,"#af3e34"); disc(0,88,32,"#f06d3c");
      disc(0,88,round(21+sin(t*.24)*3),"#ffda72");
      for(let j=-2;j<=2;j++) r(j*12-2,55,5,66,shadow);
      title(b,-36,30,"CASTER",lit,2);
      break;
    case 5:
      r(-82,0,164,142,"#17152f"); r(-74,0,148,142,"#4a1d45");
      for(let j=-7;j<=7;j++) r(j*10-2,0,4,119,"#6c2145");
      for(const j of [-1,1]) {
        r(j*78-3,0,6,142,lit);
        line(j*64,35,j*82,102,"#c1915e",4);
        line(j*57,35,j*71,106,"#ffdda4",2);
      }
      if(!final) {
        disc(0,82,32,"#ae6751"); disc(0,82,28,shadow);
        title(b,-10,68,"R",lit,4);
      } else {
        r(-48,90,96,35,shadow); r(-38,96,76,28,"#73324d");
        for(let j=-2;j<=2;j++) {
          line(j*10,77,j*18,36+abs(j)*5,lit,5);
          disc(j*18,36+abs(j)*5,4,cream);
        }
        r(-28,77,59,5,lit); title(b,-35,100,"REGENT",lit,2);
      }
      for(let i=0;i<3;i++) {
        r(-55-i*12,122+i*7,110+i*24,7,shadow);
        r(-55-i*12,122+i*7,110+i*24,1,lit);
      }
      break;
  }
  ctx.restore();
}

export function scenery(b,cam,level,t,campaign) {
  streets[level](b,cam,t);
  if(campaign) {
    const {exit,waves}=LEVELS[level];
    landmark(b,waves[2][0]-cam,level,t,false);
    landmark(b,exit-174-cam,level,t,true);
  }
  floorTiles(b,cam,t,level);
}

export function hazard(b,z,t,flashes) {
  const {rect:r,line}=b;
  const X=round(z.x/U), Y=round(z.y/U),w=round(z.w/U),h=round(z.h/U);
  const l=X-floor(w/2),top=Y-floor(h/2);
  if(z.kind==="belt") {
    r(l,top,w,h,shadow); r(l+1,top+3,w-2,h-6,"#42304c");
    for(let i=mod(t*z.dir,14);i<w-3;i+=14) r(l+i,top+3,3,h-6,"#715067");
    for(let i=26;i<w-16;i+=48) {
      line(l+i,Y-6,l+i+7*z.dir,Y,lit,2); line(l+i,Y+6,l+i+7*z.dir,Y,lit,2);
    }
    return;
  }
  const alert=z.active||z.warning;
  const color=z.active?"#ff6450":z.warning?lit:"#898398";
  r(l,top,w,h,shadow); r(l+2,top+2,w-4,h-4,z.active?"#8c2c44":z.warning?"#813e35":"#3c2e47");
  r(l,top,w,2,color); r(l,top+h-2,w,2,color);
  if(z.kind==="rail") {
    for(let j=4;j<w-5;j+=15) r(l+j,top+2,6,h-4,"#b8896c");
    r(l,Y-2,w,4,shadow); r(l,Y-2,w,1,color);
  } else {
    for(let j=5;j<w-4;j+=7) r(l+j,top+4,2,h-8,shadow);
  }
  if(z.kind==="hook") {
    const base=z.active?Y-12:z.warning?Y-84:44;
    r(X-2,0,4,base,shadow); r(X,0,1,base,"#c38d73");
    r(X-13,base,26,12,shadow);
    for(let j=-10;j<10;j+=6) line(X+j,base+2,X+j-3,base+8,lit,3);
    line(X,base+12,X-3,base+18,shadow,3); line(X-3,base+18,X+4,base+19,shadow,3);
  }
  if(!alert) return;
  if(z.warning) {
    for(let j=mod(flashes?t:0,12);j<w-6;j+=12) {
      r(l+j,top+2,6,2,lit); r(l+j,top+h-4,6,2,lit);
    }
    r(X-6,Y-6,13,13,shadow); text(b,X-2,Y-4,"!",lit);
    return;
  }
  for(let j=0;j<w-10;j+=9) {
    const u=l+j+4,k=flashes?t:0;
    const height=round(20+12*sin(j+.42*k));
    if(z.kind==="fire"||z.kind==="steam") {
      r(u,Y-height,7,height,z.kind==="fire"?"#fc592e":"#b1e9eeaa");
      r(u+2,Y-height*.7,4,height*.7,z.kind==="fire"?lit:cream);
    } else if(z.kind==="laser") {
      r(u,top-38,2,h+38,color); r(u+1,top-38,1,h+38,cream);
    } else if(z.kind!=="hook") {
      line(u,Y,u+7,Y-height,lit); line(u+7,Y-height,u+2,Y-height/2,cream,2);
    }
  }
}
