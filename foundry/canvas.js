import {LABS} from "./schema.js";
import {scene,icon,visible,backdrop,preview} from "./scene.js";

const {min,max,round,abs,floor}=Math;
const clamp=(x,lo,hi)=>max(lo,min(hi,x));
const aqua="#4cf1ce",amber="#ffaf54",paper="#f2fbff",slate="#0c131f";
const gridRound=(v,g)=>round(v/g)*g||0;
const project=(p,{x,y,z})=>({x:x+p.x*z,y:y+p.y*z,w:p.w*z,h:p.h*z});
const world=(p,{x,y,z})=>({x:(p.x-x)/z,y:(p.y-y)/z});
const match=(p,a,r=0)=>p.x>=a.x-r&&p.x<a.x+a.w+r&&p.y>=a.y-r&&p.y<a.y+a.h+r;
const bounds=(a,b)=>({x:min(a.x,b.x),y:min(a.y,b.y),w:abs(a.x-b.x),h:abs(a.y-b.y)});
const overlaps=(a,b)=>a.x+a.w>b.x&&a.y+a.h>b.y&&a.x<b.x+b.w&&a.y<b.y+b.h;
const supports=["solid","ice","ledge","elevator","bridge","lift","crate"];
const spec=(p,type)=>LABS[p.lab].types[type];

export function drawIcon(canvas,type,project) {
  const size=spec(project,type);
  canvas.width=canvas.height=30;
  if(!size)return;
  const entity={type,x:0,y:0,w:min(size.w,32),h:min(size.h,32),...size.extra,on:true};
  icon(canvas.getContext("2d"),project,entity);
}

// Snap the lower edge to nearby support tops. Horizontal overlap is required,
// and the closest support wins with authored order breaking equal distances.
function snapFeet(a,level,step) {
  if(["solid","ice","ledge","bridge","elevator","lift"].includes(a.type)) return a.y;
  let best=max(5,step)+1,y=a.y;
  for(const e of level.entities) {
    if(e.id===a.id||!supports.includes(e.type)||e.x+e.w<=a.x||a.x+a.w<=e.x) continue;
    const d=abs(a.y+a.h-e.y);
    if(d<best) {best=d;y=e.y-a.h;}
  }
  return y;
}

export function placement(level,size,p,step) {
  const g=step||1;
  const a={...size,x:gridRound(p.x-size.w/2,g),y:gridRound(p.y-size.h/2,g)};
  if(step) a.y=snapFeet(a,level,step);
  return a;
}

// A drag produces preview patches until pointerup. Commit them as one
// transaction. Snapping one member of a group must not deform the group.
export function transform(level,objects,handle,delta,step) {
  const dx=gridRound(delta.x,step||1)||0,dy=gridRound(delta.y,step||1)||0;
  if(handle) {
    const {id,w,h}=objects[0];
    return [{id,w:handle.includes("w")?max(1,w+dx):w,h:handle.includes("h")?max(1,h+dy):h}];
  }
  return objects.map(a=>{
    const x=a.x+dx,y=a.y+dy;
    return {id:a.id,x,y:step&&(dx||dy)&&objects.length===1?snapFeet({...a,x,y},level,step):y};
  });
}

function handles(entities,model,cam) {
  if(model.selection.length!==1 || model.tool!=="select")return [];
  const a=entities.find(e=>e.id===model.selection[0]);
  if(!a)return [];
  const {resize}=spec(model.project,a.type);
  const {x,y,w,h}=project(a,cam);
  const list=[];
  if(resize==="wh")list.push({x:x+w,y:y+h,axis:"wh"});
  if(resize.includes("w")&&(resize==="w"||h>=24))list.push({x:x+w,y:y+h/2,axis:"w"});
  if(resize.includes("h")&&(resize==="h"||w>=24))list.push({x:x+w/2,y:y+h,axis:"h"});
  return list;
}

function outline(g,{x,y,w,h},color,size=1) {
  g.strokeStyle=color;g.lineWidth=size;
  g.strokeRect(round(x)+size%2*.5,round(y)+size%2*.5,max(1,round(w)),max(1,round(h)));
}

function tag(g,point,label,color) {
  g.font="bold 11px monospace";
  const w=g.measureText(label).width+12;
  const x=round(clamp(point.x,4,g.canvas.clientWidth-w-4)),y=round(max(3,point.y-23));
  g.fillStyle=color;g.fillRect(x,y,w,19);g.fillStyle=slate;g.fillText(label,x+6,y+13);
}

function gridLines(g,cam,area,grid) {
  if(!grid)return;
  const cell=max(grid,Math.ceil(9/(grid*cam.z))*grid);
  g.fillStyle="#dbebff23";
  for(let x=0;x<area.w;x+=cell*cam.z)g.fillRect(round(area.x+x),area.y,1,area.h);
  for(let y=0;y<area.h;y+=cell*cam.z)g.fillRect(area.x,round(area.y+y),area.w,1);
}

function overview(g,level,cam,map,viewport,selection) {
  const {x,y,w,h}=map,sx=w/level.width,sy=h/level.height;
  g.fillStyle="#0c131ff2";g.fillRect(x-4,y-4,w+8,h+8);
  for(const e of level.entities){
    g.fillStyle=selection.includes(e.id)?amber:e.type==="spawn"?aqua:e.type==="exit"?paper:"#768da9";
    g.fillRect(x+floor(e.x*sx),y+floor(e.y*sy),max(2,e.w*sx),max(2,e.h*sy));
  }
  const left=clamp(-cam.x/cam.z*sx,0,w),right=clamp((viewport.w-cam.x)/cam.z*sx,0,w);
  const top=clamp(-cam.y/cam.z*sy,0,h),bottom=clamp((viewport.h-cam.y)/cam.z*sy,0,h);
  g.fillStyle="#4cf1ce1c";g.fillRect(x+left,y+top,right-left,bottom-top);
  outline(g,{x:x+left,y:y+top,w:right-left,h:bottom-top},aqua);
}

export class Stage {
  constructor(canvas,events) {
    this.canvas=canvas;
    this.events=events;
    this.ctx=canvas.getContext("2d");
    this.sky=document.createElement("canvas");
    this.layer=document.createElement("canvas");
    this.cam={x:0,y:0,z:1};
    this.resize=new ResizeObserver(()=>this.size());
    this.resize.observe(canvas);
    this.size();
    canvas.addEventListener("pointerdown",e=>this.down(e));
    canvas.addEventListener("pointermove",e=>this.move(e));
    canvas.addEventListener("pointerup",e=>this.up(e));
    for(const key of ["pointercancel","lostpointercapture"])canvas.addEventListener(key,e=>{
      if(e.pointerId===this.drag?.pointer)this.cancel();
    });
    canvas.addEventListener("pointerleave",()=>{
      if(!this.drag&&!this.session){this.hover=null;this.events.status("");this.paint();}
    });
    canvas.addEventListener("wheel",e=>{
      if(this.session||!e.deltaY)return;
      e.preventDefault();
      this.zoom(e.deltaY>0?.85:1/.85,this.at(e));
    },{passive:false});
  }

  size() {
    this.ratio=min(2,window.devicePixelRatio||1);
    this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;
    this.canvas.width=round(this.w*this.ratio);
    this.canvas.height=round(this.h*this.ratio);
    if(this.model) {
      this.cancel();
      this.frame();
      this.paint();
    }
  }
  get viewport(){return {w:this.w,h:max(1,this.h-38)};}
  get map(){return {x:14,y:this.h-32,w:max(1,this.w-28),h:21};}
  get middle(){return {x:this.w/2,y:this.viewport.h/2};}

  edit(options) {
    const {project,level}=options;
    const start=this.model?.project.id!==project.id||this.model?.level.id!==level.id;
    if(start||this.model.level!==level||this.model.tool!==options.tool) {
      this.cancel();
      this.hover=null;
    }
    this.model={selection:[],tool:"select",grid:8,snap:true,...options};
    this.session=null;
    if(start)this.framing="spawn";
    this.frame();
    this.paint();
  }
  play(session) {
    if(!this.session){this.cancel();this.hover=null;this.canvas.style.cursor="default";}
    this.session=session;
    this.paint();
  }
  fit() {
    if(!this.model||this.session)return;
    this.cancel();
    this.framing="fit";
    this.frame();
    this.paint();
  }
  // ResizeObserver can run after the first edit, or after a playtest
  // changes panel widths. Preserve explicit pan/zoom, otherwise reframe.
  frame() {
    if(!this.framing)return;
    const {width,height,entities}=this.model.level;
    const fit=this.framing==="fit";
    const z=max(.05,min(fit?(this.w-36)/width:2,(this.viewport.h-32)/height));
    const spawn=entities.find(a=>a.type==="spawn");
    const x=fit||width*z<this.w?this.middle.x-width*z/2:min(18,this.middle.x-spawn.x*z);
    this.cam={x,y:this.middle.y-height*z/2,z};
  }
  zoom(factor,point=this.middle) {
    if(!this.model||this.session||this.drag)return;
    this.framing=null;
    const p=world(point,this.cam),z=clamp(this.cam.z*factor,.05,8);
    this.cam={x:point.x-p.x*z,y:point.y-p.y*z,z};
    this.paint();
  }
  focus(id) {
    if(!this.model||this.session)return;
    const a=this.model.level.entities.find(e=>e.id===id);
    if(!a)return;
    this.cancel();
    this.framing=null;
    const z=max(this.cam.z,1.5);
    this.cam={x:this.middle.x-(a.x+a.w/2)*z,y:this.middle.y-(a.y+a.h/2)*z,z};
    this.paint();
  }
  cancel() {
    const d=this.drag;
    if(!d)return;
    this.drag=null;this.hover=null;
    if(this.canvas.hasPointerCapture(d.pointer))this.canvas.releasePointerCapture(d.pointer);
    this.canvas.style.cursor="";
    this.paint();
  }
  at(e) {
    const rect=this.canvas.getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  }

  inspect(e) {
    const q=this.at(e),p=world(q,this.cam);
    const {project,level,tool,snap,grid}=this.model;
    const step=snap&&!e.altKey?grid||8:0;
    const map=match(q,this.map,4);
    const inside=p.x>=0&&p.x<level.width&&p.y>=0&&p.y<level.height&&
      q.x>=0&&q.x<this.w&&q.y>=0&&q.y<this.viewport.h;
    const handle=handles(level.entities,this.model,this.cam).find(h=>abs(h.x-q.x)<7&&abs(h.y-q.y)<7);
    const hit=visible(level.entities).reverse().find(a=>match(p,a));
    const shape=spec(project,tool);
    const ghost=shape&&inside?placement(level,{type:tool,w:shape.w,h:shape.h,...shape.extra},p,step):null;
    return {q,p,step,map,inside,handle,hit,ghost};
  }
  down(e) {
    if(this.session||!this.model||this.drag||e.button>1)return;
    e.preventDefault();
    this.canvas.focus({preventScroll:true});
    const {tool,selection,level}=this.model;
    const {q,map,handle,hit,ghost}=this.inspect(e);
    let kind="move",objects=[];
    if(map)kind="map";
    else if(e.button===1||tool==="pan")kind="pan";
    else if(tool!=="select"){
      if(!ghost)return;
      kind="place";
    } else if(handle) {
      kind="resize";objects=level.entities.filter(a=>selection.includes(a.id));
    } else if(hit){
      if(e.shiftKey) {
        this.events.select(selection.includes(hit.id)?selection.filter(id=>id!==hit.id):[...selection,hit.id]);
        return;
      }
      const ids=selection.includes(hit.id)?selection:[hit.id];
      if(ids!==selection)this.events.select(ids);
      objects=level.entities.filter(a=>ids.includes(a.id));
    } else kind="box";
    this.canvas.setPointerCapture(e.pointerId);
    this.drag={kind,pointer:e.pointerId,q,objects,cam:{...this.cam},handle:handle?.axis,keep:e.shiftKey?selection:[]};
    this.move(e);
  }
  move(e) {
    const d=this.drag;
    if(this.session||!this.model||(d&&d.pointer!==e.pointerId))return;
    const point=this.inspect(e);
    this.hover=point;
    const {q,p,step,handle,hit,ghost,map}=point;
    const {tool,level}=this.model;
    const position=ghost||p;
    this.events.status("x "+round(position.x)+" · y "+round(position.y));
    const axis=d?.handle||handle?.axis;
    this.canvas.style.cursor=map?"pointer":d?.kind==="pan"?"grabbing":tool==="pan"?"grab":
      axis?{w:"ew-resize",h:"ns-resize",wh:"nwse-resize"}[axis]:tool==="select"&&hit?"move":"crosshair";
    if(d) {
      const dx=q.x-d.q.x,dy=q.y-d.q.y,z=this.cam.z;
      if(d.kind==="map") {
        this.framing=null;
        this.cam.x=this.middle.x-(q.x-this.map.x)/this.map.w*level.width*z;
        this.cam.y=this.middle.y-(q.y-this.map.y)/this.map.h*level.height*z;
      } else if(d.kind==="pan"){
        this.framing=null;
        this.cam.x=d.cam.x+dx;this.cam.y=d.cam.y+dy;
      } else if(d.kind==="box"){
        d.box=bounds(d.q,q);
      } else if(d.objects.length&&(abs(dx)>2||abs(dy)>2||d.patches)) {
        d.patches=transform(level,d.objects,d.handle,{x:dx/z,y:dy/z},step);
      }
    }
    this.paint();
  }
  up(e) {
    const d=this.drag;
    if(!d||d.pointer!==e.pointerId)return;
    this.move(e);
    this.drag=null;
    this.canvas.releasePointerCapture(e.pointerId);
    const {ghost}=this.hover;
    this.hover=null;
    if(d.kind==="place"&&ghost)this.events.place(ghost.type,ghost.x,ghost.y);
    else if(d.patches)this.events.change(d.patches);
    else if(d.box){
      const hits=d.box.w+d.box.h>4?this.model.level.entities
        .filter(a=>overlaps(d.box,project(a,this.cam))).map(a=>a.id):[];
      this.events.select([...new Set([...d.keep,...hits])]);
    }
    this.paint();
  }

  // Exactly two reusable buffers, at most 3072 × 384 each. Rasterise in
  // world pixels first so non-integral viewport zoom never splits a sprite.
  draw(p,level,entities,cam,t) {
    const key=JSON.stringify([p.lab,p.palette,level.width,level.height]);
    if(this.lastSky!==key) {
      this.sky.width=this.layer.width=level.width;
      this.sky.height=this.layer.height=level.height;
      backdrop(this.sky.getContext("2d"),p,level);
      this.lastSky=key;
    }
    scene(this.layer.getContext("2d"),p,level,entities,t,this.sky);
    this.ctx.imageSmoothingEnabled=cam.z*this.ratio<1;
    this.ctx.drawImage(this.layer,cam.x,cam.y,level.width*cam.z,level.height*cam.z);
  }
  paint() {
    if(!this.model||!this.w||!this.h)return;
    const g=this.ctx;
    g.setTransform(this.ratio,0,0,this.ratio,0,0);
    g.fillStyle="#090f1a";g.fillRect(0,0,this.w,this.h);
    if(this.session) {
      const {project:p,level,view,overlay}=this.session;
      const player=view.entities.find(a=>a.type==="player");
      const z=min(this.h/level.height,this.w/min(480,level.width));
      const x=clamp(this.w*.4-player.x*z,min(0,this.w-level.width*z),0);
      const cam={x:level.width*z<this.w?(this.w-level.width*z)/2:x,y:(this.h-level.height*z)/2,z};
      this.draw(p,level,view.entities,cam,view.tick);
      if(overlay)for(const e of visible(view.entities))outline(g,project(e,cam),e.type==="player"?amber:paper);
      if(view.ended)tag(g,{x:22,y:45},view.ended==="won"?"LEVEL CLEAR":"RUN ENDED",view.ended==="won"?aqua:amber);
      return;
    }
    const {level,project:p,grid,selection,tool}=this.model;
    const {cam,drag:d,hover,viewport}=this;
    const w=level.width*cam.z,h=level.height*cam.z;
    cam.x=clamp(cam.x,min(18,viewport.w-w-18),max(18,viewport.w-w-18));
    cam.y=clamp(cam.y,min(12,viewport.h-h-12),max(12,viewport.h-h-12));
    this.canvas.dataset.world=JSON.stringify(cam);
    this.events.zoom(round(cam.z*100));
    g.save();g.beginPath();g.rect(0,0,viewport.w,viewport.h);g.clip();
    g.fillStyle="#233143";
    for(let y=8;y<viewport.h;y+=16)for(let x=8;x<viewport.w;x+=16)g.fillRect(x,y,1,1);
    const patches=new Map((d?.patches||[]).map(a=>[a.id,a]));
    // The preview is disposable. Invalid drag bounds still go to validation
    // on release, but never use them as unbounded drawing-loop counts.
    const objects=patches.size?level.entities.map(a=>{
      const patch=patches.get(a.id);
      if(!patch)return a;
      const next={...a,...patch};
      return next.w<=level.width&&next.h<=level.height&&abs(next.x)<=level.width&&abs(next.y)<=level.height?next:a;
    }):level.entities;
    this.draw(p,{...level,entities:objects},objects,cam,0);
    const area={...cam,w,h};
    gridLines(g,cam,area,grid);outline(g,area,"#7491ad");
    if(!d&&hover?.hit&&tool==="select"&&!hover.map)outline(g,project(hover.hit,cam),paper);
    for(const a of objects)if(selection.includes(a.id)) {
      const box=project(a,cam);
      outline(g,box,aqua,2);
      if(selection.length===1&&overlaps(box,{x:0,y:0,w:this.w,h:this.h})) {
        const label=a.id+(patches.size?" · "+a.w+" × "+a.h+" @ "+a.x+", "+a.y:"");
        const below=box.h<32&&box.w>=64&&box.y+box.h<viewport.h-36;
        tag(g,below?{x:box.x,y:box.y+box.h+29}:box,label,aqua);
      }
    }
    for(const {x,y} of handles(objects,this.model,cam)) {
      g.fillStyle=slate;g.fillRect(x-5,y-5,10,10);g.fillStyle=amber;g.fillRect(x-4,y-4,8,8);
    }
    if(d?.box) {
      const {x,y,w,h}=d.box;
      g.fillStyle="#4cf1ce24";g.fillRect(x,y,w,h);outline(g,d.box,aqua);
    }
    if(hover?.ghost&&(!d||d.kind==="place")) {
      const box=project(hover.ghost,cam);
      g.save();g.translate(cam.x,cam.y);g.scale(cam.z,cam.z);g.globalAlpha=.8;
      preview(g,p,hover.ghost);g.restore();
      g.fillStyle="#ffa95047";g.fillRect(box.x,box.y,box.w,box.h);outline(g,box,amber,2);
      tag(g,box,tool+" · "+hover.ghost.x+", "+hover.ghost.y,amber);
    }
    g.restore();
    overview(g,level,cam,this.map,viewport,selection);
  }
}
