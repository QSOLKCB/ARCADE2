// Read-only compositor. The camera, logical view and optional cosmetic
// settings never supply positions to the world or to the encounter director.
import {brush} from "../iron/art.js";
import {text} from "../iron/render.js";
import {U} from "./levels.js";
import {updateCamera} from "./camera.js";
import {ink,white,aqua,gold,alert,amber,steel,box,middle,glow,corners,scenery} from "./scenery.js";
import {operator,enemy,warning,bolt,hazard,object,airlock,colors} from "./art.js";

const {round,ceil,min,max,sin}=Math;
const shade="#07101bef",dim="#6e8195";
function panel(b,x,y,w,h,color) {
  const {rect}=b;
  rect(x,y,w,h,shade);
  rect(x,y,2,h,color);
  rect(x+2,y,w-2,1,"#43536b");
  rect(x+w-2,y+h-2,2,2,color);
}
function map(b,s,x,y) {
  const {rect}=b;
  panel(b,x-4,y-3,80,48,steel);
  const point=a=>{
    const [u,v]=middle(a);
    return [x+u/s.width*U*72,y+v/s.height*U*42];
  };
  for(const r of s.rooms) {
    const [u,v]=point(r);
    rect(u-11,v-6,22,12,r.id===s.room?"#387283":r.visited?"#3a5368":"#26344b");
    text(b,u-9,v-3,r.id,r.visited?"#a1b4c8":"#667895");
  }
  for(const d of s.doors) {
    const [u,v]=point(d);
    rect(u-2,v-2,4,4,d.open?"#507381":alert);
  }
  for(const a of [...s.items,s.exit]) {
    if(a.taken || a.enabled===false || !["card","relay","task","log",undefined].includes(a.kind)) continue;
    const [u,v]=point(a);
    const color=colors[a.kind]??(s.exit.open?aqua:steel);
    rect(u-2,v-2,5,5,ink);
    rect(u-1,v-1,3,3,color);
    if(s.target===a.id) corners(b,u-4,v-4,9,9,gold,3);
  }
  for(const a of s.enemies) {
    const [u,v]=point(a);
    rect(u-1,v-1,3,3,alert);
  }
  const [u,v]=point(s.p);
  rect(u-2,v-2,5,5,ink);
  rect(u-1,v-1,3,3,white);
  rect(u-1+s.p.ax*2,v-1+s.p.ay*2,2,2,aqua);
}
function instruments(b,s,camera,showMap) {
  const {rect}=b,p=s.p,boss=s.enemies.find(e=>e.kind==="warden");
  const hp=p.hp<=30?alert:aqua;
  const [x,y]=middle(p);
  const X=(x-camera.x)*camera.zoom,Y=(y-camera.y)*camera.zoom;
  const row=Y<44 && X<130?222:5;
  panel(b,5,row,103,23,hp);
  rect(13,row+4,3,9,hp);
  rect(10,row+7,9,3,hp);
  for(let i=0;i<10;i++) {
    const u=23+i*6;
    rect(u,row+5,5,7,"#2a3c4c");
    rect(u,row+5,ceil(max(0,min(10,p.hp-i*10))/2),7,hp);
    rect(u,row+5,ceil(max(0,min(10,p.hp-i*10))/2),1,white);
  }
  text(b,85,row+5,String(p.hp),white);
  rect(11,row+16,60,3,"#283a50");
  rect(11,row+16,round(60*(90-p.dashCD)/90),3,p.dashCD?amber:"#7ea7ff");
  rect(75,row+16,26,3,"#283a50");
  rect(75,row+16,round(26*p.shield/30),3,colors.shield);
  const y0=Y>229 && X<257?31:249,prism=p.weapon==="prism";
  panel(b,5,y0,112,16,prism?colors.ammo:aqua);
  text(b,12,y0+5,"SPARK",prism?dim:aqua);
  if(p.upgrade) {
    rect(44,y0+5,1,5,gold);
    rect(42,y0+7,5,1,gold);
  }
  text(b,54,y0+5,"PRISM",prism?colors.ammo:dim);
  text(b,91,y0+5,p.ammo,colors.ammo);
  rect(prism?54:12,y0+13,29,1,prism?colors.ammo:aqua);
  if(s.category!=="survival") {
    panel(b,119,y0,125,16,gold);
    text(b,125,y0+5,"CELL "+p.cells,aqua);
    text(b,169,y0+5,"CARD",p.card?gold:dim);
    text(b,201,y0+5,"R "+s.relayCount+"/2",colors.relay);
    if(showMap) map(b,s,399,X>377&&Y<71?220:8);
  }
  const state=s.director.state;
  const label=boss?(boss.protected?"SHIELDED":"WARDEN / "+boss.phase):state==="anticipation"?"! INCOMING !":
    state==="resolution"?"ALL CLEAR":state==="engagement"||state==="escalation"?"LOCKDOWN":
      s.category==="survival"?"WAVE "+s.director.wave:"";
  if(label) {
    const color=state==="resolution"||boss?.protected?aqua:gold;
    const y1=Y<41 && X>267 && X<388?245:5;
    panel(b,285,y1,88,boss?20:16,color);
    text(b,329-label.length*3,y1+5,label,color);
    if(boss) {
      rect(292,y1+14,74,3,"#493445");
      rect(292,y1+14,ceil(boss.hp/boss.maxHp*74),3,alert);
    }
  }
}

function world(b,s,ghost,camera,shake,flashes) {
  const {ctx,rect}=b,t=s.tick;
  const {x,y,zoom}=camera;
  const visible=a=>a.x+a.w>=(x-25)*U && a.x<(x+480/zoom+25)*U &&
    a.y+a.h>=(y-25)*U && a.y<(y+270/zoom+25)*U;
  const knock=shake && (s.events.includes("hurt")||s.events.includes("boss")||s.p.inv>42&&s.p.inv<=50);
  ctx.save();
  ctx.translate(round(-x)+(knock?t%3*2-2:0),round(-y)+(knock?t%2*4-2:0));
  scenery(b,s,visible);
  if(s.category!=="survival" && visible(s.exit)) airlock(b,s.exit,t);
  for(const a of s.hazards) if(visible(a)) hazard(b,a,t,flashes);
  for(const a of s.items) if(visible(a)) object(b,a,t,s.target);
  for(const e of s.encounters) {
    if(e.status!=="warning" && e.status!=="active") continue;
    const r=s.rooms.find(r=>r.id===e.room);
    const [u,v,w,h]=box(r);
    for(let k=0;k<4;k++) {
      const X=u+(k%2?.76:.24)*w,Y=v+(k<2?8:h-8);
      rect(X-6,Y-2,12,4,ink);
      rect(X-5,Y-1,10,2,alert);
      glow(b,X,Y,75+sin(t/10)*8,alert,flashes?"83":"56");
    }
    for(const a of e.reserved) if(visible(a)) warning(b,a,s.localTick);
  }
  if(ghost) {
    ctx.save();
    ctx.globalAlpha=.42;
    operator(b,{...s.p,x:ghost.x,y:ghost.y},t,true);
    ctx.restore();
  }
  for(const e of s.enemies) if(visible(e)) enemy(b,e,t,flashes);
  operator(b,s.p,t);
  for(const a of s.bolts) if(visible(a)) bolt(b,a);
  if(flashes && s.events.includes("hurt")) rect(x-5,y-5,480/zoom+10,270/zoom+10,"#ff465b44");
  ctx.restore();
}

// Paint at native pixel size before zoom. Reuse only the blank scratch
// surface, never a simulation object or an animation counter.
const surfaces=new WeakMap();
export function render(ctx,s,ghost=null,{camera=updateCamera(s),map=true,shake=false,flashes=false}={}) {
  ctx.save();
  const b=brush(ctx);
  if(ctx.canvas?.ownerDocument) {
    if(!surfaces.has(ctx)) {
      const layer=ctx.canvas.ownerDocument.createElement("canvas");
      layer.width=520; layer.height=300;
      surfaces.set(ctx,brush(layer.getContext("2d")));
    }
    const layer=surfaces.get(ctx);
    layer.rect(0,0,520,300,ink);
    world(layer,s,ghost,camera,shake,flashes);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(layer.ctx.canvas,0,0,round(520*camera.zoom),round(300*camera.zoom));
  } else {
    // Detached Canvas contexts and the headless command probe.
    b.rect(0,0,480,270,ink);
    ctx.save();
    ctx.scale(camera.zoom,camera.zoom);
    world(b,s,ghost,camera,shake,flashes);
    ctx.restore();
  }
  const shade=ctx.createRadialGradient(240,135,85,240,135,283);
  shade.addColorStop(0,"#04091a00");
  shade.addColorStop(1,"#04091a9c");
  b.rect(0,0,480,270,shade);
  instruments(b,s,camera,map);
  ctx.restore();
}
