// STREET RECKONING • articulated pixel figures, facing right in local coordinates.
// The same head and shoulders appear in the roster, the life bar and the street.
import {brush} from "../iron/art.js";

const {sin,cos,round,min,max,abs,floor}=Math;
const ink="#100f22", white="#fff4d6", gold="#ffd46e", ice="#62ffde", red="#ff6138";
const denim="#34365c", steel="#95abd0", dark="#21233e";
const skin=[
  ["#9f4245","#ec8f5c","#ffd39a"],
  ["#673242","#b15b41","#fba866"],
  ["#ac5562","#f6aa80","#ffdebd"],
  ["#481f36","#8e453f","#d88861"]
];

// Clothing shadow, cloth, edge, trim, hair, skin tone, silhouette.
function suit(shadow,cloth,edge,trim,hair,tone,build=0) {
  return {shadow,cloth,edge,trim,hair,skin:skin[tone],build};
}
const styles={
  juno:suit("#ac2d38",red,"#ffae46",white,"#391f43",1),
  raven:suit("#502e97","#935be8","#d49dff",ice,"#464596",2,-1),
  titan:suit("#7b3b28","#ce702a",gold,"#a2f4e5","#693542",3,4),
  punk:suit("#442155","#944483","#ee739f","#ff8397","#de3c70",0),
  runner:suit("#15597a","#129698","#92e08a",gold,"#293966",3,-1),
  brute:suit("#712741","#b93841","#ff8c6a",steel,"#4a2735",0,3),
  grappler:suit("#204355","#3d6989","#86bbbd","#ffc655","#452544",1,1),
  guard:suit("#2e3354","#526590","#b8d5ed","#fa824a","#636a9c",0,2),
  carrier:suit("#80532a","#b29546","#fcd679",white,"#673558",1),
  acrobat:suit("#802652","#d24188","#ff99aa",white,"#622769",2,-1),
  elite:suit("#585380","#a2aacb",white,red,"#34335e",3),
  SIREN:suit("#8d164a","#f22c65","#ff91a6","#ffc871","#bf2b5b",2),
  SWITCH:suit("#1c4a61","#2780a6","#73e8ed",gold,"#b5bcd3",1,1),
  KEEL:suit("#803124","#bc573d","#ff9661",white,"#d2d0cc",3,4),
  SILK:suit("#762767","#b03fa0","#ff93ac",gold,"#44275f",2,-1),
  CASTER:suit("#473749","#805057","#e49243","#ffde6c","#d16f39",1,5),
  REGENT:suit("#60432b","#bd873c","#ffe08d",white,"#d6cdd1",3,2)
};

function head({rect:r,line,disc},kind,c,t,compact=false) {
  const [shade,mid,light]=c.skin;
  const {shadow,cloth,edge,trim,hair}=c;
  const pony=["raven","SIREN","SILK"].includes(kind);
  if(pony) {
    const wave=round(2*sin(t/6));
    for(let j=compact?2:8;j>=0;j--) {
      const x=-6-j*2,y=-5+round(j*j*.22+wave*sin(j*.44));
      r(x-4,y-3,7,8,ink); r(x-3,y-3,6,6,hair);
      r(x-3,y-3,5,2,j%3?edge:trim);
    }
    r(-9,-7,3,6,trim);
  }
  if(kind==="acrobat"||kind==="SILK") {
    for(const i of [-5,4]) {
      disc(i,-6,5,ink); disc(i,-6,4,hair); r(i-3,-8,6,1,trim);
    }
  }
  // Brow and cheek in three planes. Keep the eyes visible above the guard.
  r(-7,-6,14,12,ink); r(-5,-8,10,16,ink); r(1,-3,7,10,ink);
  r(-5,-5,11,10,shade); r(-1,-5,7,11,mid); r(1,4,6,3,mid);
  r(0,-4,5,3,light); r(5,-4,1,4,light);
  r(-5,0,3,3,mid); r(-4,0,2,1,light);
  r(1,-2,4,1,ink); r(3,-1,3,1,ink); r(3,0,3,2,white); r(5,0,1,2,ink);
  r(6,2,2,1,light); r(1,2,2,2,light); r(3,4,4,1,shade);
  r(3,5,3,1,light); r(-4,3,1,2,trim);
  // Profiles use very different top lines, even in silhouette.
  if(kind==="titan"||kind==="brute"||kind==="KEEL") {
    r(-6,-5,4,5,shade); r(-4,-7,8,3,mid); r(-1,-7,4,1,light);
    r(-4,3,4,3,ink); r(-1,5,8,4,ink); r(-3,3,2,2,hair); r(-1,6,7,2,hair);
    r(1,4,6,1,hair);
    if(kind!=="brute") {
      r(-8,-6,15,4,shadow); r(-8,-6,15,2,trim);
      r(-9,-5,4,4,cloth); r(-12,-3,5,2,trim);
      r(-11,-1,3,2,shadow);
    }
    if(kind==="KEEL") {
      r(-5,-10,10,5,ink); r(-5,-9,10,4,cloth); r(-7,-7,14,2,edge);
      r(1,-9,2,2,trim); r(0,8,4,2,hair);
    }
  } else if(kind==="guard"||kind==="CASTER"||kind==="grappler") {
    r(-8,-6,16,11,ink); r(-5,-9,10,4,ink); r(-7,-6,14,5,cloth);
    r(-5,-8,10,4,cloth); r(-4,-8,8,1,edge); r(-6,-6,3,2,edge);
    r(0,-1,8,3,shadow); r(1,-1,7,2,trim); r(4,-1,4,1,white);
    r(-3,3,11,4,shadow); r(-3,3,10,1,cloth); r(-6,-1,3,4,edge);
    for(let i=0;i<3;i++) r(i*2+2,4,1,3,ink);
    if(kind==="CASTER") {
      r(-7,-9,3,11,shadow); r(-6,-9,1,10,edge);
      r(1,-8,3,5,trim); r(2,-8,1,3,white);
    }
  } else {
    r(-6,-5,4,6,hair); r(-5,-7,9,4,hair); r(-3,-6,3,4,hair);
    r(-7,-5,2,2,edge); r(-5,-7,6,1,edge);
    if(kind==="juno"||kind==="elite"||kind==="REGENT") {
      r(-7,-9,14,5,ink); r(-3,-11,12,6,ink); r(6,-10,4,2,ink);
      r(-6,-8,14,3,hair); r(-2,-10,10,3,hair); r(-6,-8,5,1,edge);
      r(4,-8,5,1,cloth); r(-7,-4,5,1,trim);
      if(kind==="REGENT") {
        for(let j=-1;j<=1;j++) {
          line(j*4,-6,j*6,-14+abs(j)*3,edge,2);
          r(j*6,-14+abs(j)*3,2,2,white);
        }
        r(-5,-6,12,2,cloth);
      }
      if(kind!=="juno") {
        r(-2,-1,10,3,ink); r(3,-1,5,1,trim);
      }
    } else if(kind==="punk") {
      line(-7,-7,0,-14,ink,4); line(-6,-7,0,-13,hair,3);
      r(-1,-11,7,8,ink); r(0,-10,5,6,hair); r(2,-10,2,4,edge);
      r(-8,-3,5,1,shade);
    } else if(kind==="runner"||kind==="carrier"||kind==="SWITCH") {
      r(-6,-8,12,5,ink); r(-5,-9,10,6,shadow); r(-5,-8,10,4,cloth);
      r(-3,-9,7,1,edge); r(-7,-5,14,2,edge);
      if(kind!=="carrier") r(3,-4,8,2,ink);
      else r(-7,-7,14,2,cloth);
      r(-2,-1,10,3,ink); r(3,-1,5,1,trim);
      if(kind==="SWITCH") r(2,-8,3,3,trim);
    } else {
      r(-3,-8,10,4,hair); r(2,-7,6,3,hair);
      line(-3,-7,1,-4,edge); r(-3,-2,1,4,trim);
      r(4,-6,2,2,trim); r(-1,-4,2,5,hair);
      if(kind!=="SIREN") {
        r(0,3,8,4,shadow); r(2,3,5,1,trim);
      }
    }
  }
}

function torso({rect:r,line},kind,c) {
  const {build:w,shadow,cloth,edge,trim}=c;
  const jacket=kind==="juno"||kind==="SWITCH"||kind==="elite"||kind==="REGENT";
  r(-8-w,1,16+2*w,12,ink); r(-6-w,0,12+2*w,19,ink);
  r(-7-w,2,14+2*w,10,shadow); r(-5-w,4,10+2*w,12,shadow);
  r(-4-w,2,11+2*w,6,cloth); r(-3-w,6,8+2*w,7,cloth);
  r(-4-w,1,10+2*w,2,edge);
  r(-2,-3,6,5,c.skin[0]); r(1,0,3,2,c.skin[1]);
  if(jacket) {
    r(0,3,5,12,kind==="juno"?trim:ink); r(-1,7,6,1,steel);
    line(-4,1,0,6,edge,2); line(6,1,4,7,edge);
    r(-5-w,11,4,2,trim); r(-5-w,14,5,1,edge);
  } else if(w>=2) {
    r(-7-w,3,14+2*w,6,cloth);
    for(const j of [-1,1]) {
      line(j*(6+w),2,j*2,12,ink,3);
      line(j*(6+w),2,j*2,11,trim);
    }
    r(-1,5,4,3,trim); r(0,6,2,1,ink);
    r(-4,10,8,1,edge);
  } else {
    line(-5-w,1,1,7,trim,2); line(6+w,1,1,7,trim,2);
    r(-4-w,11,8+2*w,1,shadow); r(-3,13,7,2,w<0?c.skin[1]:edge);
  }
  r(-6-w,16,12+2*w,3,ink); r(-5-w,16,10+2*w,1,denim);
  r(1,16,4,2,trim); r(-5-w,16,2,3,edge);
}

function bust(b,kind,compact=false) {
  const {rect:r}=b,c=styles[kind];
  r(-15,-13,30,26,c.shadow);
  for(let i=0;i<4;i++) r(-15,2+i*3,30,1,c.cloth);
  r(-12,8,24,5,ink); r(-9,7,18,6,ink);
  r(-10,9,20,4,c.cloth); r(-8,8,17,3,c.edge);
  r(-4,7,9,3,c.skin[0]); r(-1,10,6,3,c.trim);
  head(b,kind,c,0,compact);
}

export function portrait(ctx,profile) {
  ctx.save();
  ctx.translate(20,22); ctx.scale(2,2);
  bust(brush(ctx),profile);
  ctx.restore();
}

export function badge(b,x,y,profile) {
  const {ctx}=b;
  ctx.save(); ctx.translate(x+15,y+13);
  bust(b,profile,true);
  ctx.restore();
}

// Centred limb strokes with hard shadows, midtones and a narrow rim.
function segment({line},x,y,xx,yy,width,shadow,tone,rim) {
  const n=floor(width/2);
  line(x-n-1,y-n-1,xx-n-1,yy-n-1,ink,width+2);
  line(x-n,y-n,xx-n,yy-n,shadow,width);
  line(x-n+1,y-n,xx-n+1,yy-n,tone,width-2);
  if(rim) line(x-n+1,y-n,xx-n+1,yy-n,rim);
}

function leg(b,c,hipX,hipY,d,footX,footY,kicking) {
  const {rect:r}=b;
  const w=c.build, near=d<0;
  const kneeX=(hipX+footX)*.5+(kicking?4:3+w*.3);
  const kneeY=(hipY+footY)*.5-(kicking?5:0);
  const shade=w<0?"#35274e":dark,light=near?(w<0?"#654881":"#48527c"):denim;
  segment(b,hipX,hipY,kneeX,kneeY,8+w,shade,light,near&&steel);
  segment(b,kneeX,kneeY,footX,footY,6+w,shade,light);
  r(kneeX-2,kneeY-2,5+w,4,near?c.shadow:shade); r(kneeX,kneeY-2,3,1,c.edge);
  r(footX-4,footY-4,8+w,8,ink);
  r(footX-3,footY-4,6+w,3,c.shadow);
  r(footX-3,footY-4,6+w,1,c.trim);
  r(footX-4,footY,13+w,5,ink);
  r(footX-2,footY,9+w,3,near?c.cloth:denim);
  r(footX+4,footY,3+w,1,c.edge);
  r(footX-3,footY+3,11+w,1,white);
}

function arm(b,c,sx,sy,x,y,near,extension) {
  const {rect:r,disc}=b, {build:w,shadow,cloth,edge,skin,trim}=c;
  const midX=(sx+x)/2+(near?-4:3)*(1-extension);
  const midY=(sy+y)/2+round((1-extension)*9);
  segment(b,sx,sy,midX,midY,7+w,shadow,near?cloth:shadow,near&&edge);
  if(near) {
    disc(sx,sy,4+floor(w/2),cloth);
    r(sx-3,sy-4,6+w,2,edge);
    r(sx-3,sy-2,2,3,trim);
    r(sx,sy,4,1,shadow);
  }
  segment(b,midX,midY,x,y,5+w,skin[0],near?skin[1]:skin[0],near&&skin[2]);
  r(x-5-w/2,y-4,10+w,9,ink); r(x-4-w/2,y-5,8+w,11,ink);
  r(x-4-w/2,y-3,8+w,7,shadow); r(x-3-w/2,y-4,6+w,5,cloth);
  r(x-2-w/2,y-4,5+w,2,near?trim:edge);
  r(x+2,y-2,2,3,edge); r(x-4-w/2,y+2,4,1,trim);
}

function gear({line,rect:r},kind,x,y,angle) {
  const length=kind==="bottle"?13:kind==="pipe"?29:22;
  const X=x+round(cos(angle)*length),Y=y+round(sin(angle)*length);
  const wood=kind==="club", glass=kind==="bottle";
  const color=wood?"#c47842":glass?"#209866":"#7894b5";
  const rim=wood?"#ffcb79":glass?"#a7ffab":"#caf4ff";
  line(x-2,y-2,X-2,Y-2,ink,5); line(x-1,y-1,X-1,Y-1,color,3);
  line(x-1,y-1,X-1,Y-1,rim);
  if(wood||glass) {
    const a=(x+X)/2,d=(y+Y)/2;
    line(a-3,d-3,X-3,Y-3,ink,7); line(a-2,d-2,X-2,Y-2,color,5);
    line(a-2,d-2,X-2,Y-2,rim);
    if(glass) r(a-2,d-2,5,4,white);
  } else {
    r(X-2,Y-2,5,5,steel); r(X-1,Y-1,3,3,ink); r(X-2,Y-2,4,1,white);
  }
}

const kicks=new Set(["kick","air","sweep","vault","spin","dive","rear","rush"]);
const fullBody=new Set(["special","quake","spin","slam","heavy","charge","throw"]);

// Lean, anticipation and recoil interpolate between authored poses. Active
// frames stay extended while the simulation's action clock is stopped.
export function fighter(b,a,t,weapon,ghost=false) {
  const {ctx,rect:r,line}=b,kind=a.boss?a.name:a.kind,c=styles[kind];
  const {build:w}=c,attack=a.attack,key=attack?.key;
  const striking=attack&&attack.age>=attack.startup;
  const age=striking?attack.age-attack.startup:0;
  const recovery=striking?max(0,age-attack.active):0;
  // Multi-hit attacks draw back between pulses on their actual cadence.
  const pulse=attack?.cadence?floor(age/attack.cadence):0;
  const pull=attack?.cadence&&!recovery?max(0,age%attack.cadence-1)*.13:0;
  const extend=striking?max(0,1-pull-recovery*1.6/attack.recovery):0;
  const wind=attack&&!striking?(attack.age+1)/attack.startup:0;
  const power=fullBody.has(key),kick=kicks.has(key),knee=key==="knee";
  const run=a.run>=16,air=!a.grounded;
  const move=a.vx||a.vy,cycle=sin(floor(t/3)*.8);
  const walk=move&&!a.stun&&!a.down&&!air&&!attack&&!a.grab;
  const breath=walk?abs(cycle)*2:sin(floor(t/7)*.57)*.9;
  const recoil=a.stun&&!a.heldBy?1:0,duck=a.dodge?1:0;
  ctx.save();
  ctx.scale(attack&&age<attack.active?attack.face:a.face,1);
  if(ghost) ctx.globalAlpha=.35;
  if(a.down||a.hp<=0) {
    // Tumble into a prone silhouette, holding the feet above the ground.
    const high=a.down>17?-7:0;
    line(-10,-8,15,-6+high,ink,9); line(-9,-7,14,-5+high,denim,6);
    r(15,-7+high,10,5,ink); r(16,-8+high,7,3,c.trim);
    r(-14,-14,18,12,ink); r(-12,-13,16,9,c.shadow);
    r(-12,-13,16,6,c.cloth); r(-12,-13,16,1,c.edge);
    r(1,-13,2,9,c.trim);
    ctx.translate(-19,-9); head(b,kind,c,t);
    ctx.restore();
    return;
  }
  const drive=key==="run"||key==="charge";
  const lunge=extend*(drive?15:power?12:kick?1:6)-wind*4;
  const rise=(key==="launcher"||key==="juggle")*extend;
  const hipY=round(-26-w+breath+duck*9+wind*3+recoil*4-rise*6+(air?2:0)+(drive?extend*6:0));
  const hipX=round(lunge*.47);
  const y=hipY-16, x=round(lunge+2+(run?4:0)+duck*8-6*recoil+4*Number(!!a.heldBy));
  const stride=walk?cycle*(run?14:10)*Math.sign(a.vx*a.face||1):10+w+wind*3+(drive?4:0);
  const lift=walk?(run?8:5)*cos(floor(t/3)*.8):0;
  const reach=min(39,attack?.reach||34);
  const farKick=(kick||knee)?extend:0;
  const legX=knee?9:reach-5;
  const legY=knee?-20:key==="sweep"?-6:key==="air"||key==="dive"?-14-pulse*8:-29;
  const transfer=(legY+5)*farKick;
  leg(b,c,hipX+3,hipY,1,stride+(legX-stride)*farKick,-5+min(0,lift)-(air?7:0)+transfer,!!farKick);
  leg(b,c,hipX-3,hipY,-1,-stride-lunge*.32,-5-max(0,lift)-(air?11:0),false);

  const jab=key==="light"||key==="jab"||key==="flurry"&&pulse%2===0;
  const holding=a.grab||key==="clinch"||key==="throw"||key==="knee";
  const fx=x+(a.guard?12:holding?17:15)+(jab?extend*16:0);
  const fy=y+(holding?5:a.guard?-4:2)-(jab?extend*3:0);
  arm(b,c,x+5,y+3,fx,fy,false,jab?extend:0);
  if(a.boss) {
    // Split tails of the long boss coat.
    for(let j=0;j<12;j++) {
      const drift=round(sin(j*.35-t*.14)*j*.23-j*.85);
      r(x-10+drift,y+j*2,14,3,ink); r(x-9+drift,y+j*2,11,2,c.shadow);
      r(x-9+drift,y+j*2,2,2,c.trim);
    }
  }
  ctx.save(); ctx.translate(x,y); torso(b,kind,c); ctx.restore();
  ctx.save(); ctx.translate(x+2-4*recoil,y-6+round(duck*4)); head(b,kind,c,t); ctx.restore();

  const tool=weapon&&["pipe","club","bottle"].includes(weapon);
  const sign=key==="special"&&pulse%2===0||key==="spin"?-1:1;
  const swing=kick||jab||knee?0:extend;
  const baseX=x+(a.guard?8:holding?10:-1)-wind*10+(walk?round(3*cycle):0);
  const baseY=y+(a.guard?-2:holding?8:6)+(power?-8:3)*wind;
  const gloveX=baseX+(sign*(tool?22:reach-3)-baseX)*swing;
  const gloveY=baseY+(y+(rise?-9:key==="slam"?14:key==="special"?pulse*4:3)-baseY)*swing;
  if(tool) gear(b,weapon,gloveX,gloveY,-1.68-wind*.9+swing*1.57);
  arm(b,c,x-6-w,y+4,gloveX,gloveY,true,swing);
  if(weapon==="crate") prop(b,"crate",8,-56,t);
  if(a.guard) {
    for(let i=-2;i<=2;i++) r(23-abs(i),y+i*4,2,4,ice);
  }
  ctx.restore();
}

export function prop(b,kind,x,y,t,flying=false) {
  const {ctx,rect:r,line,disc}=b;
  ctx.save(); ctx.translate(x,y);
  const bob=round(sin(t*.14)*2);
  if(kind==="barrel") {
    r(-12,-25,24,25,ink); r(-11,-26,22,27,ink);
    r(-10,-25,20,24,"#742642"); r(-8,-24,12,22,"#bd3941"); r(-7,-24,3,22,"#f67441");
    for(const j of [-25,-20,-8,-3]) {
      r(-12,j,24,3,ink); r(-11,j,22,1,steel);
    }
    r(-2,-16,3,5,gold); r(-2,-10,3,1,gold);
  } else if(kind==="bench") {
    for(const x of [-22,19]) {
      r(x,-21,4,21,ink); r(x,-21,1,21,steel);
    }
    for(const j of [-22,-17,-10,-7]) {
      r(-27,j,54,5,ink); r(-26,j,52,3,"#90534a"); r(-26,j,52,1,"#e09b68");
    }
  } else if(kind==="stall") {
    for(const i of [-25,21]) {
      r(i,-41,5,41,ink); r(i+1,-41,2,41,"#98614b");
    }
    r(-29,-20,58,18,ink); r(-28,-17,56,14,"#973c50");
    for(let i=-24;i<26;i+=6) {
      r(i,-16,2,12,"#cd5261"); disc(i,-21,3,i%4?gold:"#b9df65");
    }
    for(let j=0;j<10;j++) {
      r(j*6-30,-44,6,11,ink); r(j*6-30,-43,6,8,j%2?red:white);
    }
    r(-30,-44,60,2,gold);
  } else if(kind==="sign") {
    r(-3,-38,6,38,ink); r(-1,-36,1,36,steel); r(-8,-3,16,3,ink);
    disc(0,-34,11,ink); disc(0,-34,9,white); disc(0,-34,8,"#df4052");
    r(-6,-36,12,4,white);
  } else if(kind==="crate") {
    r(-12,-23,24,23,ink); r(-11,-22,22,21,"#81452d");
    for(let i=-10;i<10;i+=5) r(i,-21,4,18,"#c07739");
    for(let j of [-22,-4]) {
      r(-11,j,22,3,"#e59758"); r(-11,j,22,1,gold);
    }
    line(-10,-6,7,-20,"#653845",4); line(-10,-6,7,-20,"#f6b459",2);
    r(-10,-20,2,2,ink); r(8,-4,2,2,ink);
  } else {
    if(kind==="tape"||kind==="food"||kind==="shield") ctx.translate(0,bob-3);
    if(kind==="tape") {
      r(-11,-14,22,15,ink); r(-10,-13,20,13,gold); r(-9,-12,18,7,"#fcdba1");
      r(-8,-11,16,6,ink); r(-6,-9,3,2,white); r(3,-9,3,2,white);
      r(-6,-3,12,3,"#a95440"); r(-3,-3,6,2,ink);
      line(-4,-22,0,-18,gold,2); line(0,-18,4,-22,gold,2);
    } else if(kind==="food") {
      r(-8,-12,16,13,ink); r(-6,-14,12,13,ink); r(-7,-11,14,10,red); r(-5,-13,10,5,red);
      r(-6,-7,12,3,white); r(-1,-12,3,11,white); r(0,-17,2,4,ink); r(1,-17,5,2,"#85e67b");
    } else if(kind==="shield") {
      for(let j=0;j<8;j++) {r(-9+j,-15+j*2,18-j*2,4,ink); r(-8+j,-14+j*2,16-j*2,2,ice);}
      r(-3,-11,6,5,denim); r(-1,-11,2,8,denim);
    } else {
      const angle=flying?t*.55:-.17;
      const length=kind==="bottle"?13:kind==="pipe"?29:22;
      gear(b,kind,-round(length*cos(angle)/2),-4-round(length*sin(angle)/2),angle);
    }
    if(!flying) {
      const size=1+abs(bob); r(8-size,-14,size*2+1,1,white); r(8,-14-size,1,size*2+1,white);
    }
  }
  ctx.restore();
}
