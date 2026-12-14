// IRON FRONT's axis sweeps and double-height platform motor, now with
// reversible ladders, vertical carriers and a second aiming policy.
import {MOTION2D_SCALE as U, stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {sweep} from "../platform/sim.js";
import {B} from "./actions.js";
import {GROUND,LEVELS} from "./levels.js";

export const box = (x,y,w,h) => ({x:x*U,y:y*U,w:w*U,h:h*U});
const terrain = LEVELS.map(l=>({
  floors:[box(0,GROUND,l.width,42), ...l.platforms.map(a=>box(...a))],
  hazards:l.hazards.map(a=>box(...a)),
  ladders:l.ladders.map(a=>box(...a))
}));
export const hazards = level => terrain[level].hazards;

const motor = {speed:512, acceleration:128, drag:160, jumpSpeed:512, gravity:16, fallSpeed:512};
const crawl = {...motor, speed:192};
const compass = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
function aim(p,i,profile) {
  if (i.ax || i.ay) {
    p.ax = i.ax;
    p.ay = i.ay;
  } else if (profile === "direct") {
    p.ax = p.facing;
    p.ay = 0;
  } else {
    const delta = Number(!!(i.pressed&B.cw))-Number(!!(i.pressed&B.ccw));
    const n = compass.findIndex(([x,y])=>x===p.ax && y===p.ay);
    [p.ax,p.ay] = compass[(n+delta+8)%8];
  }
}

export const triangle = (t,n) => n - Math.abs(t%(2*n)-n);
function carry(s,floors) {
  const p = s.p;
  for (const lift of s.lifts) {
    const old = lift.y;
    lift.y = lift.homeY-triangle(s.localTick*U,lift.travel);
    if (p.climbing || p.x+p.w<=lift.x || p.x>=lift.x+lift.w) continue;
    // A rising carrier can meet the soles from below. Never drag a runner
    // through a lower catwalk or grab one passing beneath the car.
    const bottom = p.y+p.h;
    if (bottom===old || (bottom<old && bottom>=lift.y)) {
      const dy = lift.y-bottom;
      p.y += dy>0 ? sweep(p,dy,"y",floors) : dy;
      p.vy = 0;
    }
  }
}

export function move(s,i) {
  const p = s.p;
  const crates = s.crates.filter(c=>c.hp);
  const level = terrain[s.level];
  const floors = level.floors.concat(crates);
  carry(s,floors);
  const surfaces = floors.concat(s.lifts);
  p.grounded = sweep(p,1,"y",surfaces) === 0;
  if (p.grounded) p.coyote = 6;
  if (i.pressed & B.jump) p.buffer = 6;
  const launch = p.buffer>0 && (p.coyote>0 || p.climbing);
  const drop = launch && (i.held&B.crouch) && p.grounded &&
    p.y+p.h < GROUND*U && sweep(p,1,"y",crates) !== 0;
  const jump = launch && !drop;
  if (launch) {
    if (drop) p.y += 2*U;
    else s.jumps++;
    p.buffer = p.coyote = 0;
  }
  const dir = Math.sign(i.x);
  if (dir) p.facing = dir;
  aim(p,i,s.profile);
  const climb = Number(!!(i.held&B.down)) - Number(!!(i.held&B.up));
  const feet = p.y+p.h;
  const ladder = level.ladders.find(a=>Math.abs(p.x+p.w/2-a.x-a.w/2)<=14*U &&
    feet>=a.y && feet<=a.y+a.h);
  // Latch until the runner exits, steps sideways, or jumps. An accepted
  // jump owns the launch tick even when a climb direction is still held.
  const onRung = ladder && !launch && (p.climbing || (climb && p.vy>=0)) &&
    (!dir || climb) && (climb>=0 || feet>ladder.y) && (climb<=0 || feet<ladder.y+ladder.h);
  p.crouch = !!(i.held&B.crouch) && p.grounded && !jump && !onRung;
  const h = (p.crouch ? 14 : 26)*U;
  p.y += p.h-h;
  p.h = h;
  p.climbing = !!onRung;
  if (onRung) {
    p.x = ladder.x+ladder.w/2-p.w/2;
    const end = ladder.y+ladder.h;
    const nextFeet = Math.max(ladder.y,Math.min(end,feet+climb*2*U));
    p.vx = p.vy = 0;
    p.y = nextFeet-p.h;
    p.climbing = nextFeet!==ladder.y && nextFeet!==end;
    p.grounded = !p.climbing;
    p.coyote = p.buffer = 0;
    return;
  }

  const vy = !(i.held & B.jump) ? Math.min(-p.vy/2,180) : -p.vy/2;
  const next = stepBody2D({x:0,y:10000,vx:p.vx,vy,grounded:jump || p.grounded},
    {x:dir,jump}, {profile:"platform", motor:p.crouch ? crawl : motor});
  const gate = s.enemies.find(e=>e.gate && e.hp);
  const right = (gate ? gate.x : LEVELS[s.level].width*U)-p.w;
  const dx = Math.max(-p.x,Math.min(right-p.x,sweep(p,next.vx,"x",crates)));
  p.x += dx;
  p.vx = dx === next.vx ? dx : 0;
  const want = -2*next.vy;
  const dy = want>0 ? sweep(p,want,"y",surfaces) : Math.max(want,2*U-p.y);
  p.y += dy;
  p.grounded = sweep(p,1,"y",surfaces) === 0;
  p.vy = p.grounded || dy!==want ? 0 : dy;
  if (p.buffer) p.buffer--;
  if (p.coyote) p.coyote--;
}
