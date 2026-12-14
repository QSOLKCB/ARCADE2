import {direction2D, MOTION2D_SCALE, stepBody2D} from "../vendor/vanillajs/motion2d.js";
import {WeaponTimer} from "../vendor/vanillajs/weapons.js";
import {B} from "../core/input.js";
import {overlap, sweep} from "../platform/sim.js";
import {GROUND, LEVELS} from "./levels.js";

export const DT = 1/60, U = MOTION2D_SCALE, LIMIT = 54000, RULES = "a2-003-v1";
export const MAX_HP = 8;
const CADENCE = {pulse: 6, prism: 9, arc: 11};
const ACT = B.jump | B.fire | B.crouch;
const mask = m => Number.isInteger(m) && m >= 0 && m <= ACT && (m & ~ACT) === 0;
const axis = (n, limit) => Number.isInteger(n) && Math.abs(n) <= limit;
export function validInput(i) {
  return !!i && axis(i.x, 127) && axis(i.ax, 1) && axis(i.ay, 1) && mask(i.held) && mask(i.pressed);
}

const box = (x,y,w,h) => ({x:x*U, y:y*U, w:w*U, h:h*U});
const pickup = (x,y,type) => ({...box(x,y,14,14), type});
const terrain = LEVELS.map(l => ({
  floors: [box(0,GROUND,l.width,42), ...l.platforms.map(a => box(...a))],
  hazards: l.hazards.map(a => box(...a))
}));
function equip(s, gun) {
  s.gun = gun;
  s.ammo = gun === "pulse" ? 0 : gun === "prism" ? 36 : 22;
  s.timer = new WeaponTimer({interval: CADENCE[gun] * DT, magazineSize: LIMIT, reserve: 0});
}

const types = {
  walker: [18,23,2], sentry: [22,24,4], drone: [22,16,2],
  warden: [44,54,34], boss: [70,78,100]
};
function opponent([type,x,feet,travel=0], level) {
  const [w,h,base] = types[type];
  const hp = type === "warden" ? base + level*5 : base;
  return {
    ...box(x,feet-h,w,h), type, hp, maxHp: hp, phase: 1, active: false,
    gate: type === "warden" || type === "boss", hover: type === "warden" && feet < GROUND,
    flash: 0, dir: -1,
    cooldown: 42 + x % 22, age: 0, volleys: 0,
    homeX: x*U, homeY: (feet-h)*U, travel: travel*U
  };
}
function spawn(s, respawning=false) {
  const x = s.checkpoint ? LEVELS[s.level].checkpoint : 68;
  s.p = {
    ...box(x,GROUND-26,14,26), vx: 0, vy: 0, facing: 1, ax: 1, ay: 0,
    grounded: true, crouch: false, inv: respawning ? 90 : 0, coyote: 0, buffer: 0
  };
  s.bullets = [];
  s.incoming = [];
  equip(s, "pulse");
}
function load(s, level) {
  const l = LEVELS[level];
  s.level = level;
  s.localTick = 0;
  s.checkpoint = false;
  s.crates = l.crates.map(([x,drop]) => ({...box(x,GROUND-20,20,20), drop, hp: 2, flash: 0}));
  s.enemies = l.enemies.map(a => opponent(a,level));
  s.pickups = [pickup(...l.secret,"secret")];
  spawn(s);
}
export function create(profile="flow", category="practice") {
  if (profile !== "flow" || !["practice","any","100"].includes(category)) throw Error("invalid IRON FRONT settings");
  const s = {
    rules: RULES, profile, category, tick: 0, ended: null, hp: MAX_HP,
    shots: 0, hits: 0, jumps: 0, score: 0, secrets: 0, deaths: 0, lastShot: -100
  };
  load(s,0);
  return s;
}

// The pinned platform motor is Y-up. Double its vertical displacement for
// a 62 px full jump in 63 ticks, keeping all contacts in integer subunits.
const motor = {speed:512, acceleration:128, drag:160, jumpSpeed:512, gravity:16, fallSpeed:512};
const crawl = {...motor, speed:192};
function move(s, i) {
  const p = s.p;
  const crates = s.crates.filter(c => c.hp);
  const surfaces = terrain[s.level].floors.concat(crates);
  p.grounded = sweep(p,1,"y",surfaces) === 0;
  if (p.grounded) p.coyote = 6;
  if (i.pressed & B.jump) p.buffer = 6;
  const launch = p.buffer > 0 && p.coyote > 0;
  const drop = launch && (i.held & B.crouch) && p.grounded &&
    p.y+p.h < GROUND*U && sweep(p,1,"y",crates) !== 0;
  const jump = launch && !drop;
  if (launch) {
    // Enter the one-way support so subsequent downward sweeps ignore it.
    if (drop) p.y += U;
    else s.jumps++;
    p.buffer = p.coyote = 0;
  }
  p.crouch = !!(i.held & B.crouch) && p.grounded && !jump;
  const h = (p.crouch ? 14 : 26)*U;
  p.y += p.h - h;
  p.h = h;
  const x = Math.sign(i.x);
  if (x) p.facing = x;
  p.ax = i.ax || (i.ay ? 0 : p.facing);
  p.ay = i.ay;
  const vy = !(i.held & B.jump) ? Math.min(-p.vy/2,180) : -p.vy/2;
  const next = stepBody2D({x:0,y:10000,vx:p.vx,vy,grounded:jump || p.grounded},
    {x,jump}, {profile:"platform", motor:p.crouch ? crawl : motor});

  // A live gate holds the entire lane, even if the runner is airborne.
  const gate = s.enemies.find(e => e.gate && e.hp);
  const right = (gate ? gate.x : LEVELS[s.level].width*U) - p.w;
  const dx = Math.max(-p.x, Math.min(right-p.x, sweep(p,next.vx,"x",crates)));
  p.x += dx;
  p.vx = dx === next.vx ? dx : 0;
  const want = -2*next.vy;
  const dy = want > 0 ? sweep(p,want,"y",surfaces) : Math.max(want,2*U-p.y);
  p.y += dy;
  p.grounded = sweep(p,1,"y",surfaces) === 0;
  p.vy = p.grounded || dy !== want ? 0 : dy;
  if (p.buffer) p.buffer--;
  if (p.coyote) p.coyote--;
}

function collect(s) {
  s.pickups = s.pickups.filter(k => {
    if (!overlap(k,s.p)) return true;
    if (k.type === "secret") { s.secrets++; s.score += 500; }
    else if (k.type === "health") s.hp = Math.min(MAX_HP,s.hp+3);
    else equip(s,k.type);
    return false;
  });
}

// Discrete headings on the existing Q12 compass. A prism volley fans out
// one additional compass step on each side of the selected direction.
const headings = [[10,12,14], [8,0,0], [6,4,2]];
function fire(s, i) {
  // Finish the last special shot's cooldown before returning to pulse.
  if (s.gun !== "pulse" && !s.ammo && s.timer.snapshot().phase === "ready") equip(s,"pulse");
  const request = !!((i.held | i.pressed) & B.fire);
  if (!s.timer.step(DT,{fire:request}).some(e => e.type === "shot")) return;
  s.shots++;
  s.lastShot = s.tick;
  const p = s.p, type = s.gun;
  const size = (type === "arc" ? 8 : 4)*U;
  const heading = headings[p.ay+1][p.ax+1];
  for (const offset of type === "prism" ? [-1,0,1] : [0]) {
    const [vx,vy] = direction2D((heading+offset+16)%16);
    const speed = type === "arc" ? 8 : 6;
    s.bullets.push({
      type, x:p.x+p.w/2-size/2, y:p.y+(p.crouch ? 6 : 10)*U-size/2, w:size, h:size,
      dx:Math.round(vx*speed/16), dy:Math.round(vy*speed/16), ttl:288/speed, struck:[]
    });
  }
  if (type !== "pulse") s.ammo--;
}

function hit(s, b, target) {
  target.hp = Math.max(0, target.hp - (b.type === "arc" ? 3 : 1));
  target.flash = target.hp ? 4 : 18;
  s.hits++;
  if (target.hp) return;
  s.score += target.gate ? 1000 : target.type ? 100 : 25;
  if (target.drop) s.pickups.push(pickup(target.x/U+3, GROUND-14, target.drop));
}

function advanceShots(s) {
  // Stable indices prevent an arc from damaging the same target twice.
  const targets = s.crates.concat(s.enemies);
  s.bullets = s.bullets.filter(b => {
    // Four probes cap per-axis displacement at two pixels even for arc shots.
    const x = b.x, y = b.y;
    for (let k=1; k<=4; k++) {
      b.x = x + Math.trunc(b.dx*k/4);
      b.y = y + Math.trunc(b.dy*k/4);
      if (b.y >= GROUND*U || b.y+b.h <= 0 || b.x+b.w <= 0 || b.x >= LEVELS[s.level].width*U) return false;
      for (let n=0; n<targets.length; n++) {
        const t = targets[n];
        if (!t.hp || !overlap(t,b) || b.struck.includes(n)) continue;
        if (t.gate && !t.active) return false;
        hit(s,b,t);
        if (b.type !== "arc") return false;
        b.struck.push(n);
      }
    }
    return --b.ttl > 0;
  });
}

function hurt(s) {
  if (s.p.inv) return;
  s.hp--;
  s.p.inv = 84;
}

function volley(s,e) {
  const cx = e.x + e.w/2, cy = e.y + e.h/2;
  const orb = (dx,dy,y=cy) => {
    s.incoming.push({x:cx-3*U, y:y-3*U, w:6*U, h:6*U, dx, dy, ttl:156});
  };
  const track = () => {
    const x = s.p.x+s.p.w/2-cx, y = s.p.y+s.p.h/2-cy;
    const scale = 2*U / Math.max(U, Math.abs(x), Math.abs(y));
    orb(Math.trunc(x*scale), Math.trunc(y*scale));
  };
  e.volleys++;
  if (e.type === "boss") {
    // The Umbra Engine switches from lanes to fans, then climbs above
    // floor fire. During the climb, jump shots and diagonal aim stay live.
    if (e.phase === 1) {
      orb(-3*U,0,(e.volleys%2 ? 208 : 221)*U);
      orb(-3*U,0,168*U);
    } else {
      for (const dy of [-256,-112,32,176]) orb(-640,dy);
      if (e.phase === 3) track();
    }
    e.cooldown = [0,48,57,42][e.phase];
  } else if (e.hover) {
    // Aimed pulses catch a stationary runner at the barrier. The alternating
    // fan punishes a predictable retreat, leaving a gap for a close jump.
    if (e.volleys%2) track();
    else for (const dy of [96,224,384]) orb(-2*U,dy);
    e.cooldown = 46 - 4*s.level;
  } else if (e.type === "warden") {
    if (e.volleys%3 === 0) track();
    else orb(-3*U,0,(e.volleys%3 === 1 ? 208 : 221)*U);
    e.cooldown = 46 - 4*s.level;
  } else if (e.type === "sentry") {
    orb(e.dir*3*U,0,e.y+5*U); // High lane clears a crouched runner.
    e.cooldown = e.volleys%2 ? 18 : 108;
  } else {
    track();
    e.cooldown = e.type === "drone" ? 86 : 124;
  }
}

const triangle = (t,n) => n - Math.abs(t%(2*n)-n);
function updateEnemies(s) {
  const p = s.p;
  for (const e of s.enemies) {
    if (!e.hp) continue;
    const distance = e.x-p.x;
    e.active = distance <= 270*U && distance >= -148*U;
    if (!e.active) continue;
    e.age++;
    e.dir = distance > 0 ? -1 : 1;
    // Feet at 172..188 clear flat shots. Up-right from the gate intersects
    // the far side at every height, even after both upgrades run out.
    if (e.hover) e.y = e.homeY - triangle(e.age,32)*U/2;
    if (e.travel) {
      const speed = e.type === "drone" ? 256 : 144;
      e.x = e.homeX + triangle(e.age*speed, e.travel);
      if (e.type === "drone") e.y = e.homeY + (triangle(e.age,36)-18)*U;
    }
    if (e.type === "boss") {
      e.phase = e.hp > 66 ? 1 : e.hp > 33 ? 2 : 3;
      if (e.phase === 3) e.y = e.homeY - triangle(e.age,76)*U/2;
    }
    if (overlap(p,e)) hurt(s);
    if (--e.cooldown === 0) volley(s,e);
  }
}

function advanceOrbs(s) {
  s.incoming = s.incoming.filter(b => {
    b.x += b.dx;
    b.y += b.dy;
    if (overlap(s.p,b)) { hurt(s); return false; }
    return --b.ttl > 0 && b.y < GROUND*U && b.y+b.h > 0 &&
      b.x+b.w > 0 && b.x < LEVELS[s.level].width*U;
  });
}

export function step(s,i) {
  if (!validInput(i)) throw Error("invalid IRON FRONT input");
  if (s.ended) return;
  s.tick++;
  s.localTick++;
  if (s.p.inv) s.p.inv--;
  for (const c of s.crates) if (c.flash) c.flash--;
  for (const e of s.enemies) if (e.flash) e.flash--;
  move(s,i);
  collect(s);
  fire(s,i);
  updateEnemies(s);
  advanceShots(s);
  advanceOrbs(s);
  if (terrain[s.level].hazards.some(a => overlap(s.p,a))) hurt(s);

  const l = LEVELS[s.level];
  if (s.hp === 0) {
    s.deaths++;
    if (s.category === "practice") {
      // Preserve cleared encounters, broken supplies, score and secrets.
      s.hp = MAX_HP;
      spawn(s,true);
    } else s.ended = "lost";
  } else if (s.p.x >= l.exit*U) {
    s.score += 1000;
    if (s.level === LEVELS.length-1) s.ended = "won";
    else {
      s.hp = Math.min(MAX_HP,s.hp+3);
      load(s,s.level+1);
    }
  } else if (s.category === "practice" && s.p.x >= l.checkpoint*U) {
    s.checkpoint = true;
  }
  if (!s.ended && s.tick >= LIMIT) s.ended = "limit";
}

// Render and receipt readers get detached data, including cooldown state.
export function snapshot(s) {
  const {timer,...state} = s;
  return {...structuredClone(state), timer:timer.snapshot()};
}
export async function digest(s) {
  const data = new TextEncoder().encode(JSON.stringify(snapshot(s)));
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256",data));
  return Array.from(bytes,n => n.toString(16).padStart(2,"0")).join("");
}
