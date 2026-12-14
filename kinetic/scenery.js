// Back to front, from horizon to gantries. Each layer pans independently.
// Decoration stays in the shadow palette so only the playable edges shine.
import {mod, gradient, clouds} from "../iron/art.js";

const {floor, round, sin, cos, PI} = Math;
const sky = [
  ["#36799a","#89d9b5","#ffdf93"],
  ["#432245","#bc5144","#ffb352"],
  ["#160f4a","#753781","#fc91a6"],
  ["#081e42","#15597b","#65d0d2"],
  ["#260938","#991d75","#ff9b87"],
  ["#110f2c","#4a2744","#fa8847"]
];

// Stable index across both camera directions. Include the previous tile for
// wide overhangs and suspended objects crossing a tile boundary.
function repeat(cam, spacing, draw) {
  for (let k=floor((cam-42)/spacing); k*spacing-cam<528; k++) {
    draw(round(k*spacing-cam),mod(k,60));
  }
}

export function wheel({rect:r,disc,line},x,y,R,a,body,rim,cut,teeth=12) {
  const size=round(R*.24);
  for(let k=0;k<teeth;k++) {
    const u=a+2*k*PI/teeth;
    r(x+R*cos(u)-size/2,y+R*sin(u)-size/2,size,size,body);
  }
  disc(x,y,R,body);
  disc(x,y,R-2,rim);
  disc(x,y,R-4,cut);
  for(let k=0;k<6;k++) {
    const u=a+k*PI/3;
    line(x-1,y-1,x-1+cos(u)*(R-2),y-1+sin(u)*(R-2),body,3);
  }
  disc(x,y,round(R*.32),body);
  disc(x,y,round(R*.16),rim);
}

// Layered sprays of leaves and small pink buds.
function ivy({rect:r},x,y,h,t) {
  for(let k=0;k<h;k+=3) {
    const X=x+round(1.8*sin(k/11+t/110)),d=k%2?1:-1;
    r(X,y+k,1,4,"#244442");
    r(X,y+k+1,d*5,2,"#25524a");
    r(X+2*d,y+k+2,d*5,2,"#3f8662");
    r(X+3*d,y+k+2,3*d,1,k%27?"#7aba6c":"#ff9978");
  }
}

function garden(b,cam,t) {
  const {rect:r,line,disc}=b;
  const sun=round(303-cam*.06);
  disc(sun,79,41,"#fff1aa29"); disc(sun,79,32,"#fff1aa6b"); disc(sun,79,26,"#fff8c8");
  clouds(b,cam,t,"#f5fbd3a8","#fff5c1");
  // Terraced islands with windmills and streams dropping into the mist.
  repeat(cam*.18,158,(x,i)=>{
    const y=110+i*19%34;
    for(let k=0;k<9;k++) {
      const X=x+k*19, h=8+k*i%16;
      r(X,y-h,21,h+101,"#69aca1");
      r(X+2,y-h-3,15,3,"#98cba1");
      r(X+2,y-h+2,3,12,"#84c4ac");
      r(X+9,y-h+7,2,22,"#5f9c99");
    }
    r(x+6,y,9,94,"#aeebe0");
    for(let k=0;k<5;k++) r(x+6+2*k,y+mod(t*.4+k*13,55),1,12,"#faffcf");
    r(x+42,y-49,16,45,"#548895"); r(x+42,y-43,5,37,"#84afb0");
    r(x+44,y-53,12,6,"#548895"); r(x+48,y-59,4,9,"#548895");
    for(let j=0;j<4;j++) {
      const a=t*.009+j*PI/2+i;
      line(x+49,y-48,x+49+cos(a)*29,y-48+sin(a)*29,"#477287");
      line(x+48+cos(a)*11,y-49+sin(a)*11,x+48+cos(a)*30,y-49+sin(a)*30,"#537f87",4);
    }
    disc(x+50,y-47,3,"#fbe5aa");
  });
  // Hollow glasshouse ribs. Shaded braces carry a wheel at every second joint.
  repeat(cam*.39,168,(x,i)=>{
    r(x,0,6,199,"#396572"); r(x+1,0,2,190,"#77a598");
    for(let k=0;k<12;k++) {
      const y=round(73-48*sin(PI*k/12)),Y=round(73-48*sin(PI*(k+1)/12));
      line(x+14*k,y,x+14*(k+1),Y,"#426e70",4);
      line(x+14*k,y,x+14*(k+1),Y,"#9bc598");
      if(!(k%3)) r(x+14*k,0,1,y,"#396572");
    }
    if(i%2===0) {
      wheel(b,x+3,112,23,-t/137,"#345e67","#609286","#477d7e");
      wheel(b,x+34,134,13,t/78,"#345e67","#609286","#477d7e",8);
    }
    for(let k=0;k<7;k++) {
      const X=x+k*24, y=144+(k*13+i*7)%22;
      r(X,y,28,95,"#317172"); r(X+5,y-7,19,9,"#488663"); r(X,y,27,3,"#7eb07a");
      disc(X+13,y-7,10,"#3f8366"); disc(X+10,y-9,7,"#65a86d");
      r(X+6,y-15,6,2,"#b6d878"); r(X+18,y-11,6,2,"#97ce71");
      r(X+5,y+2,16,3,"#246b65"); r(X+5,y+6,6,1,"#539674");
    }
  });
  repeat(cam*.7,214,(x,i)=>{
    r(x,0,214,7,"#173747"); r(x,7,214,2,"#538478");
    r(x+3,0,13,208,"#234958"); r(x+4,0,2,208,"#59957f"); r(x+12,0,3,208,"#183949");
    for(let j=0;j<6;j++) {
      const y=5+34*j;
      r(x,y,19,7,"#183949"); r(x,y+1,19,2,"#668478"); r(x+3,y+3,2,2,"#deb078");
    }
    for(const d of [-1,1]) line(x+7,57,x+7+d*50,6,"#214247",5);
    for(let j=0;j<5;j++) ivy(b,x+11+j*19+11*i%17,5,17+(j*17+i*7)%55,t);
    for(let j=0;j<10;j++) {
      const X=x+j*22, y=183+mod(j*31+i*11,24);
      r(X,y,27,90,"#183747"); r(X,y,25,7,"#317568"); r(X+4,y-4,14,6,"#469060");
      r(X+6,y-5,6,2,"#a0c156"); r(X+17,y-3,4,3,"#ff9c77");
      r(X+5,y+3,13,1,"#306159"); r(X+2,y+6,3,4,"#275b50");
      for(let k=0;k<4;k++) {
        const u=X+2+k*4, h=(i+j*7+k*3)%13;
        r(u,y-h,1,h,"#49945e");
        r(u-1,y-h,3,2,k===2?"#fbb16e":"#66ac5f");
      }
    }
  });
}

function works(b,cam,t) {
  const {rect:r,disc,line}=b;
  clouds(b,cam,t,"#ff8967","#ffb267");
  disc(116-cam*.06,84,37,"#ffda8a");
  repeat(cam*.13,52,(x,i)=>{
    const y=56+i*37%70;
    r(x,y+45,54,126,"#7d3e54"); r(x+7,y,13,65,"#834456"); r(x+8,y,3,65,"#ae5251");
    for(let k=0;k<4;k++) r(x+6,y+k*14,16,4,"#653253");
    for(let k=0;k<7;k++) {
      const age=mod(t*.13+k*9,63);
      r(x+5+age*.42+3*sin((age+i)/6),y-age-4,14+age*.4,10,"#71365659");
    }
  });
  repeat(cam*.42,221,(x,i)=>{
    r(x,32,221,9,"#492643"); r(x,32,221,1,"#dd7460"); r(x,36,221,1,"#985060");
    for(let k=0;k<8;k++) {
      line(x+28*k,32,x+28*k+14,19,"#562545",2);
      line(x+28*k+14,19,x+28*k+28,32,"#562545",2);
    }
    r(x,17,221,3,"#562545"); r(x+13,0,12,227,"#452546");
    const X=x+84+23*sin(t/110+i),y=87+21*sin(t/85+i);
    r(X-19,34,38,16,"#382038"); r(X-14,37,27,5,"#a35959"); r(X-9,38,16,3,"#ffb567");
    for(const d of [-1,1]) r(X+17*d,49,2,y-49,"#412039");
    r(X-31,y,62,38,"#381e37"); r(X-29,y+2,58,33,"#843f51");
    for(let j=0;j<7;j++) r(X-24+j*8,y+6,4,25,"#56243f");
  });
  r(0,159,480,111,"#271930");
  repeat(cam*.64,158,(x,i)=>{
    const y=133+i%3*13;
    r(x,y,158,85,"#2c1934"); r(x+4,y+5,142,16,"#9b4550"); r(x+5,y+8,140,11,"#fc8b49");
    for(let j=0;j<14;j++) r(x+6+j*10,y,4,32,"#22162d");
    wheel(b,x+99,183,28,t*.01,"#431f3e","#72364b","#28162f");
  });
}

function gravity(b,cam,t) {
  const {rect:r,disc,line}=b;
  const x=302-cam*.066;
  disc(x,83,62,"#c995ff23"); disc(x,83,53,"#935197"); disc(x-3,78,49,"#ef95bf");
  for (let j=-2;j<3;j++) line(x-44,78+j*7,x+46,60+j*7,j%2?"#d977b3":"#fac2be",4);
  for(let j=0;j<160;j++) {
    const a=j*PI/160;
    r(x+93*cos(a),83+15*sin(a)-21*cos(a),5,4,"#ffdcad");
  }
  repeat(cam*.28,172,(x,i)=>{
    const y=103+sin(t/96+i)*8+i%3*28;
    r(x,y,103,9,"#462666");
    for(let j=0;j<11;j++) {
      const X=x+6+j*8;
      r(X,y+9,9,10+(j*13+i*3)%34,"#39235f");
      r(X,y-(j*11)%32,9,34,"#472870");
      r(X,y-(j*11)%32,9,2,"#be66b1");
      r(X+1,y+10,2,8+(j*13+i*3)%34,"#573172");
      for(let u=y-(j*11)%32+5;u<y;u+=6) r(X+2,u,4,2,"#945097");
    }
    r(x+38,y-66,25,78,"#3e2463"); r(x+44,y-72,11,44,"#653691");
    r(x+48,y-87,3,49,"#3e2463"); r(x+47,y-89,5,3,"#ffb681");
    for(let k=0;k<5;k++) r(x+41,y-60+k*9,18,2,"#9a559c");
    r(x,y+2,103,5,"#301b52"); r(x,y+2,103,1,"#da70a9");
    for(let k=0;k<9;k++) r(x+7+k*11,y+4,6,1,"#ffae8c");
  });
  r(0,193,480,77,"#1b173d");
  repeat(cam*.68,238,(x,i)=>{
    r(x+16,0,10,270,"#251846");
    for(let j=0;j<10;j++) {
      r(x+11,j*28,20,21,"#281848"); r(x+14,j*28,2,21,"#734597"); r(x+11,j*28,20,3,"#88519d");
    }
    wheel(b,x+22,65,32,t/88+i,"#321953","#753e99","#492565");
    r(x+22,169,219,4,"#2a1c4e");
    for(let j=0;j<18;j++) r(x+31+j*12,170,5,24,"#2a1c4e");
  });
}

function archive(b,cam,t) {
  const {rect:r,disc,line}=b;
  repeat(cam*.17,145,(x,i)=>{
    disc(x+70,82,53,"#267fa1"); r(x+17,82,106,124,"#267fa1");
    disc(x+70,82,48,"#59c2cd"); r(x+22,82,96,112,"#59c2cd");
    for(let j=0;j<11;j++) {
      const y=39+j*14;
      const w=j===0?24:j===1?36:j===2?42:45;
      r(x+70-w,y,2*w,12,"#46aebe");
    }
    for(let j=0;j<6;j++) line(x+70,84,x+27+j*17,72-33*sin(j*PI/5),"#1b6287",2);
    disc(x+70,84,12,"#1b6287"); disc(x+70,84,9,"#72d9dc");
    for(let j=0;j<3;j++) r(x+44+j*26,92,3,103,"#1b6287");
    r(x+17,84,106,7,"#1b6287"); r(x+17,128,106,3,"#1b6287");
    for(let j=0;j<4;j++) {
      const X=x+mod(j*31+i+t/8,88)+20,y=99+j*11+3*sin(t/46+j);
      r(X,y,9,4,"#2d899e"); r(X-2,y-1,3,6,"#2d899e");
    }
  });
  repeat(cam*.61,193,(x,i)=>{
    const y=40+(i*33)%68;
    r(x+13,0,11,270,"#102848"); r(x+15,0,2,270,"#295781");
    r(x,y,54,180,"#102543"); r(x,y,54,2,"#4292a4");
    for(let k=0;k<6;k++) {
      r(x,y+22*k+21,52,2,"#245b76");
      for(let j=0;j<9;j++) {
        const h=11+(k*13+j*3+i)%8;
        r(x+5+j*5,y+22*k+21-h,4,h,["#264668","#39667a","#43617d","#154060"][(j+k+i)%4]);
        r(x+5+j*5,y+22*k+24-h,4,1,"#619197");
      }
    }
  });
  r(0,184,480,86,"#0e2140"); r(0,183,480,3,"#295070");
  repeat(cam*.65,35,(x,i)=>{
    r(x+2,188,32,51,"#152c4c"); r(x+3,190,29,41,"#102542");
    for(let j=0;j<3;j++) r(x+6+8*j,193,5,4+((i+j)*11)%16,"#163558");
  });
}

function induction(b,cam,t) {
  const {rect:r,disc,line}=b;
  r(0,161,480,109,"#461343");
  repeat(cam*.14,35,(x,i)=>{
    const y=130+i*11%33;
    r(x,y,37,43,"#601a51"); r(x+11,y-21,7,31,"#681c55");
    for(let j=0;j<5;j++) r(x+4,y+3+6*j,22,2,"#90305a");
  });
  repeat(cam*.22,149,(x,i)=>{
    const y=79+33*sin(i*1.8);
    r(x,y,31,137,"#53184a"); r(x+11,0,10,y,"#6c245c");
    for(let j=0;j<7;j++) {
      r(x-8,y+9*j,47,6,"#351342");
      r(x-6,y+9*j,43,2,"#d95886"); r(x+3,y+9*j,4,2,"#ffa17b");
    }
    const h=y+26;
    for(let j=0;j<12;j++) {
      const X=x+39+7*j,Y=h+sin(t/6+j*13)*7;
      line(X,Y,X+7,h+sin(t/6+(j+1)*13)*7,"#f698bd");
    }
  });
  repeat(cam*.54,251,(x,i)=>{
    r(x,0,23,270,"#2a123b"); r(x+2,0,3,270,"#773464");
    disc(x+12,88,35,"#2a123b"); disc(x+12,88,29,"#703063"); disc(x+12,88,23,"#431d55");
    wheel(b,x+12,88,17,t*.025+i,"#271039","#cb4c8e","#3f153f");
    for(let k=0;k<7;k++) r(x-5,176+7*k,261,4,"#251435");
  });
}

function core(b,cam,t) {
  const {rect:r,disc,line}=b;
  repeat(cam*.15,103,(x,i)=>{
    const y=92+(i*17)%40;
    r(x,y,108,180,"#662f49");
    for(let k=0;k<6;k++) {
      r(x+k*17,y-7*k,18,118,"#632945");
      for(let j=0;j<5;j++) r(x+4+k*17,y-7*k+j*7+4,9,2,j%3?"#d95b54":"#ffa154");
    }
    r(x+84,y-66,15,33,"#632945"); r(x+90,y-85,3,22,"#632945");
  });
  repeat(cam*.38,285,(x,i)=>{
    const X=x+96,y=96;
    wheel(b,X,y,74,t/240+i,"#441931","#a84f41","#27152e",24);
    disc(X,y,51,"#77303b"); disc(X,y,48,"#ff8552"); disc(X,y,45,"#522236");
    for(let k=0;k<12;k++) {
      const a=k*PI/6;
      line(X+35*sin(a),y+35*cos(a),X+42*sin(a),y+42*cos(a),"#ffcb78",2);
    }
    for(const a of [t/120,t/1440]) line(X-1,y-1,X-1+31*sin(a),y-1-31*cos(a),"#ffd886",3);
    disc(X,y,6,"#351735"); disc(X,y,3,"#ffc64c");
    wheel(b,X+96,130,22,-t/71,"#411b36","#965046","#33162e");
  });
  r(0,184,480,86,"#2a162f");
  repeat(cam*.6,67,(x,i)=>{
    const y=196+14*sin(i*1.7);
    r(x,y,69,84,"#1b1228"); r(x,y,67,3,"#57243b");
    for(let j=0;j<6;j++) r(x+4+j*10,y+6,6,7,j%3?"#372139":"#943449");
  });
  repeat(cam*.68,231,x=>{
    r(x,0,18,200,"#261228"); r(x,0,2,200,"#995142");
    for(let j=0;j<7;j++) {r(x-3,j*28,24,7,"#30152c"); r(x-3,j*28,24,1,"#b05d42");}
  });
}

export function scenery(b,n,cam,t) {
  gradient(b,...sky[n],186);
  if(n>=2) for(let j=0;j<103;j++) {
    const x=mod(j*37-cam*.09,480),y=mod(j*73-t*.04,163);
    b.rect(x,y,1+(j%17===0),1,j%2?"#ffffbb":"#ffca9344");
  }
  [garden,works,gravity,archive,induction,core][n](b,cam,t);
  for(let i=0;i<33;i++) {
    const x=mod(i*173-cam*.84+sin(i+t/43)*6,480),y=mod(i*47-t*.21,248);
    b.rect(x,y,i%3?1:2,i%3?2:1,n===3?"#71fffeb3":"#ffdda37a");
  }
}
