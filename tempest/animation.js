// Local clip time is in nominal display ticks. Frames describe joint offsets
// from the foot anchor, never protection, hitboxes, action windows or damage.
// Each pose holds shoulder drop, horizontal lean, stride and the two foot lifts.
import {U} from "./levels.js";
const walk=[
  [0,1,5,1,0], [1,1,3,0,0], [0,0,0,0,2], [-1,1,-3,0,3],
  [0,1,-5,0,1], [1,1,-3,0,0], [0,0,0,2,0], [-1,1,3,3,0]
];
const run=[
  [1,3,7,2,0], [2,4,4,0,0], [1,3,1,0,5], [-1,3,-5,1,6],
  [1,3,-7,0,2], [2,4,-4,0,0], [1,3,-1,5,0], [-1,3,5,6,1]
];
const clip=(hold,poses,loop=true)=>({hold,poses,loop});
export const CLIPS={
  idle:clip(25,[[0,0,4,0,0],[1,0,4,0,0]]),
  walk:clip(4,walk),
  run:clip(2,run),
  jump:clip(4,[[2,2,5,0,3],[0,1,5,5,7],[0,0,4,7,3]],false),
  fall:clip(4,[[0,-1,5,5,2],[0,0,6,2,2],[0,1,5,0,1]],false),
  land:clip(2,[[6,3,7,0,0],[4,2,6,0,0],[1,1,5,0,0]],false),
  crouch:clip(22,[[11,3,6,0,0],[12,3,6,0,0]]),
  dash:clip(3,[[6,6,8,3,0],[7,7,8,4,0]]),
  recoil:clip(2,[[2,-3,6,0,0],[0,-1,6,0,0]],false),
  knockback:clip(3,[[1,-4,6,2,0],[3,-3,6,0,0]],false),
  death:clip(5,[[3,-5,6,0,0],[10,-4,7,0,0],[16,-6,8,0,1]],false)
};
// Emitter channel plays on top of the pose channel.
const recoil={pulse:[2,1,0],comet:[5,4,4,3,2,1,0],halo:[3,3,2,1,1,0]};
export function createAnimation() {
  return {name:"idle",time:0,elapsed:0,fire:99,land:99,hurt:99,phase:99,swap:99};
}
function choose(a,key) {
  if(a.name!==key) {
    a.name=key;
    a.elapsed=0;
  }
}
export function animate(a,s,{speed=1}) {
  const {p}=s;
  a.time+=speed;
  a.elapsed+=speed;
  for(const channel of ["fire","land","hurt","phase","swap"]) a[channel]+=speed;
  choose(a,s.ended==="lost"||a.name==="death"&&a.elapsed<15?"death":p.stun?"knockback":a.hurt<4?"recoil":
    p.dash?"dash":!p.grounded?p.vy<0?"jump":"fall":p.crouch?"crouch":
    a.land<6?"land":Math.abs(p.vx)>2*U?"run":p.vx?"walk":"idle");
  // Terminal playback has no future ticks. Hold the fallen pose immediately.
  if(s.ended==="lost") a.elapsed=CLIPS.death.hold*(CLIPS.death.poses.length-1);
}
export function react(a,e) {
  switch(e.type) {
    case "fire": case "phase": case "swap": a[e.type]=0; break;
    case "land": a.land=0; if(a.name!=="crouch") choose(a,"land"); break;
    case "hurt": a.hurt=0; choose(a,"recoil"); break;
    case "death": choose(a,"death"); break;
  }
}
export function sample(a,p,motion=1) {
  const {poses,hold,loop}=CLIPS[a.name];
  const i=Math.floor(a.elapsed/hold);
  const [dy,lean,stride,up,back]=poses[loop?i%poses.length:Math.min(i,poses.length-1)];
  const k=.35+.65*motion;
  return {dy:dy>8?dy:Math.round(dy*k),lean:Math.round(lean*k),stride,up,back,
    recoil:Math.round((recoil[p.weapon][Math.floor(a.fire)]||0)*k),
    swap:Math.max(0,5-a.swap)*motion};
}
