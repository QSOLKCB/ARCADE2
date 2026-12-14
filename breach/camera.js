import {U} from "./levels.js";

// Presentation coordinates are world pixels. The logical canvas is always
// 480 × 270. Neither the CSS display size nor the authoritative visibility
// rectangle is an input to these tracking profiles.
const clip = (value,min,max) => Math.max(min,Math.min(max,value));
const approach = (value,target,by) => value + clip(target-value,-by,by);
const center = a => ({x:(a.x+a.w/2)/U, y:(a.y+a.h/2)/U});
export const MAX_SPEED = 8, MAX_ACCEL = 1, ZOOM_STEP = .004;

export function playerCenter(p,camera) {
  const point = center(p);
  return {x:(point.x-camera.x)*camera.zoom, y:(point.y-camera.y)*camera.zoom};
}

// Sample just the data needed on each simulation tick, including intermediate
// ticks when rendering is batched. The observer retains no simulation objects.
export function observeCamera(s) {
  const room = s.rooms.find(r => r.id === s.room);
  const active = s.encounters.find(e => e.id === s.director.active);
  const enemies = active ? s.enemies.filter(e => e.encounter === active.id) : [];
  const boss = enemies.find(e => e.kind === "warden");
  const crowd = boss ? [boss] : enemies;
  const focus = crowd.length ? {x:0,y:0} : null;
  for (const enemy of crowd) {
    const point = center(enemy);
    focus.x += point.x/crowd.length;
    focus.y += point.y/crowd.length;
  }
  const {p} = s;
  return {level:s.level, width:s.width/U, height:s.height/U, ...center(p),
    vx:p.vx/U, vy:p.vy/U, ax:p.ax, ay:p.ay, room:{...center(room),w:room.w/U,h:room.h/U},
    encounter:!!active, boss:!!active?.boss, arena:s.rooms.length===1, focus};
}

// Fixed holds the room centre. In the door approaches the neighbouring
// room contributes up to half the target so crossing the seam is continuous.
function roomAnchor(position,anchor,size) {
  const offset = position-anchor;
  const blend = clip((Math.abs(offset)/size-.30)/.20,0,1);
  return anchor + Math.sign(offset)*size*.5*blend;
}

function compose(o,profile) {
  const {x,y,room:r,focus} = o;
  if (profile === "fixed") return o.arena ? {x:r.x,y:r.y,zoom:1} :
    {x:roomAnchor(x,r.x,r.w), y:roomAnchor(y,r.y,r.h), zoom:1};
  if (profile === "follow") return {x,y,zoom:1};
  if (profile !== "director") throw Error("unknown tracking profile");
  if (o.encounter) {
    // Pull towards the room and the crowd (or Warden) but keep the operator
    // in the central band even when retreating through a doorway.
    const weight = o.boss ? .40 : .24;
    const lead = (player,room,foe,limit) =>
      clip((room-player)*.20 + ((foe ?? room)-player)*weight,-limit,limit);
    return {x:x+lead(x,r.x,focus?.x,64),y:y+lead(y,r.y,focus?.y,34),zoom:o.boss ? .96 : 1.02};
  }
  return {x:x+o.ax*32+clip(o.vx*5,-16,16), y:y+o.ay*18+clip(o.vy*4,-12,12),zoom:1.1};
}

function track(position,velocity,target) {
  const speed = clip((target-position)*.20,-MAX_SPEED,MAX_SPEED);
  return approach(velocity,speed,MAX_ACCEL);
}

export function updateCamera(snapshot,previous=null,profile="director") {
  return advanceCamera(observeCamera(snapshot),previous,profile);
}

export function advanceCamera(observation,previous,profile) {
  const o = observation, target = compose(o,profile);
  // A new map cuts. A lens switch within the same map retains velocity.
  const old = previous?.level === o.level ? previous : null;
  const zoom = old ? approach(old.zoom,target.zoom,ZOOM_STEP) : target.zoom;
  const w = 240/zoom, h = 135/zoom;
  const bounds = {left:w,right:o.width-w,top:h,bottom:o.height-h};
  if (o.arena) {
    // The single Survival room fits even at maximum zoom. Keep all four
    // walls visible rather than trailing the operator into empty scenery.
    const r = o.room, dx = w-r.w/2-1, dy = h-r.h/2-1;
    bounds.left = r.x-dx; bounds.right = r.x+dx;
    bounds.top = r.y-dy; bounds.bottom = r.y+dy;
  }
  const safeX = x => clip(x,bounds.left,bounds.right);
  const safeY = y => clip(y,bounds.top,bounds.bottom);
  const zone = old && profile === "director";
  const targetX = safeX(zone ? clip(old.targetX,target.x-12,target.x+12) : target.x);
  const targetY = safeY(zone ? clip(old.targetY,target.y-8,target.y+8) : target.y);
  const vx = old ? track(old.cx,old.vx,targetX) : 0;
  const vy = old ? track(old.cy,old.vy,targetY) : 0;
  // Project after tracking. At a world edge zooming out can push the centre
  // inward by the change in half-extent, independently of tracking velocity.
  const cx = safeX(old ? old.cx+vx : targetX);
  const cy = safeY(old ? old.cy+vy : targetY);
  return {profile,level:o.level,x:cx-w,y:cy-h,cx,cy,vx,vy,zoom,targetX,targetY,bounds};
}
