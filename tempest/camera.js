// The unshaken horizontal track is the only coordinate frame used by the
// pointer. Cosmetic impulses move the painting after projection.
import {MAX_ACCEL,MAX_SPEED} from "../breach/camera.js";
import {U} from "./levels.js";

const {min,max,round,cos,sin}=Math;
const clip=(x,a,b)=>max(a,min(x,b));
export function createCamera() {
  return {level:-1,x:0,target:0,speed:0,impulse:0,dx:0,dy:0};
}
export function playerCenter(s,v) {
  const {p}=s;
  return {x:(p.x+p.w/2)/U-v.camera.x,y:(p.y+p.h/2)/U};
}

export function track(c,s) {
  const {p}=s;
  const limit=max(0,s.width/U-480), centre=(p.x+p.w/2)/U;
  const lead=(p.ax||p.face)*56+clip(p.vx*6/U,-22,22);
  const target=s.arena?clip(limit,centre-350,centre-114):centre-240+lead;
  c.target=clip(target,0,limit);
  if(c.level!==s.level) {
    c.level=s.level;
    c.x=round(c.target);
    c.speed=c.impulse=0;
  } else {
    // A binary fraction keeps a strict one-pixel acceleration bound after
    // a direction change, including at a floating-point exponent boundary.
    const want=clip(round((c.target-c.x)*.17*256)/256,-MAX_SPEED,MAX_SPEED);
    c.speed+=clip(want-c.speed,-MAX_ACCEL,MAX_ACCEL);
    c.x=round(clip(c.x+c.speed,0,limit));
    c.impulse=max(0,c.impulse*.80-.08);
  }
  c.dx=cos(2.4*s.tick);
  c.dy=sin(1.6*s.tick+.76);
}
const strength={explosion:4,phase:3,hurt:3,destroy:1.2,land:1.5,boost:2};
export function kick(c,e) {
  const heavy=e.type==="fire" && e.kind==="comet";
  c.impulse=min(6,c.impulse+(heavy?2:strength[e.type]||0));
}
export function shakeOffset(c,{shake=false,motion=1,profile="enhanced"}) {
  const amount=shake?motion*c.impulse*({classic:.4,enhanced:.75,spectacle:1})[profile]:0;
  return [round(c.dx*amount),round(c.dy*amount*.65)];
}
