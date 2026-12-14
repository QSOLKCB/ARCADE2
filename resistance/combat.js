// Extends IRON FRONT's subunit shots and four-probe collision. WeaponTimer
// owns the two independent clocks. The campaign owns inventory and pickups.
import {direction2D, MOTION2D_SCALE as U} from "../vendor/vanillajs/motion2d.js";
import {WeaponTimer} from "../vendor/vanillajs/weapons.js";
import {overlap} from "../platform/sim.js";
import {B} from "./actions.js";
import {LEVELS, GROUND} from "./levels.js";

export const MAX_HP = 10, SHIELD_TICKS = 480, BOOST_TICKS = 720;
export const WEAPONS = Object.freeze({
  pulse:   {name:"Pulse",  interval:6,  capacity:0,  damage:1, size:4,  speed:6, ttl:48},
  prism:   {name:"Prism",  interval:9,  capacity:36, damage:1, size:4,  speed:6, ttl:48},
  arc:     {name:"Arc",    interval:11, capacity:22, damage:3, size:8,  speed:8, ttl:36, pierce:true},
  rapid:   {name:"Rivet",  interval:3,  capacity:90, damage:1, size:4,  speed:8, ttl:36},
  thermal: {name:"Cinder", interval:5,  capacity:54, damage:3, size:16, speed:4, ttl:21, pierce:true},
  burst:   {name:"Comet",  interval:16, capacity:18, damage:6, size:8,  speed:5, ttl:54, radius:42},
  nova:    {name:"Nova",   interval:30, capacity:6,  damage:8, size:10, speed:5, ttl:60, radius:64},
  echo:    {name:"Echo",   interval:30, capacity:6,  damage:7, size:20, speed:8, ttl:45, pierce:true}
});
Object.values(WEAPONS).forEach(Object.freeze);

function primary(id, description) {
  const {name,capacity} = WEAPONS[id];
  return {id, name, cost:2, primary:true, description:description + " · " + capacity + " volleys"};
}

export const LOCKERS = Object.freeze([
  {id:"core", name:"Pulse Core", cost:3, description:"Permanent +1 Pulse damage"},
  primary("prism","Three-way spread"),
  primary("arc","Piercing energy"),
  primary("rapid","Rapid fire"),
  primary("thermal","Short thermal wave"),
  primary("burst","Explosive impact"),
  {id:"ammo", name:"Resupply", cost:1, description:"+50% special ammo · +3 secondary"},
  {id:"shield", name:"Aegis", cost:1, description:"8 s of protection"},
  {id:"boost", name:"Surge", cost:1, description:"12 s of double damage"},
  {id:"health", name:"Repair", cost:1, description:"Restore 4 HP"},
  {id:"echo", name:"Echo", cost:2, description:"Piercing secondary · +3 charges"}
].map(Object.freeze));

const timer = id => new WeaponTimer({
  interval:WEAPONS[id].interval / 60, magazineSize:Number.MAX_SAFE_INTEGER, reserve:0
});

export function initCombat(s) {
  Object.assign(s, {
    keys:0, keysFound:0, keysSpent:0, armoury:false, stores:[], sold:[],
    gun:"pulse", special:null, ammo:0, upgrade:0, shots:0, lastShot:-100,
    secondary:"nova", charges:3, secondaryShots:0, lastSecondary:-100,
    shield:0, boost:0, hits:0, timer:timer("pulse"), secondaryTimer:timer("nova")
  });
  resetCombat(s);
}

// A transition removes live projectiles without refilling spent ammunition.
export function resetCombat(s) {
  s.bullets = [];
  s.blasts = [];
}

export function spendKey(s, cost = 1) {
  if (!Number.isSafeInteger(cost) || cost < 1 || !Number.isSafeInteger(s.keys) || s.keys < cost) return false;
  s.keys -= cost;
  s.keysSpent += cost;
  return true;
}

export function openArmoury(s, storeId) {
  if (s.ended || s.armoury || !Number.isInteger(storeId) || storeId < 0 || storeId >= LEVELS.length) return false;
  s.sold = s.stores[storeId] ??= LOCKERS.map(() => false);
  s.armoury = true;
  return true;
}

function ammoFull(s) {
  return s.charges === WEAPONS[s.secondary].capacity &&
    (!s.special || s.ammo === WEAPONS[s.special].capacity);
}

// One-based commands match recorded orders. Validation is shared with the UI.
export function unavailable(s, order) {
  if (!s.armoury || s.ended) return "Closed";
  if (!Number.isInteger(order) || order < 1 || order > LOCKERS.length) return "Invalid order";
  const item = LOCKERS[order - 1];
  if (s.sold[order - 1]) return "Sold";
  if (item.primary && LOCKERS.some((row,n) => row.primary && s.sold[n])) return "Primary chosen";
  if (item.id === "core" && s.upgrade) return "Installed";
  if (item.id === "echo" && s.secondary === "echo") return "Installed";
  if (item.id === "health" && s.hp >= MAX_HP) return "Full health";
  if (item.id === "ammo" && ammoFull(s)) return "Full ammo";
  if (item.id === "shield" && s.shield >= SHIELD_TICKS) return "Full shield";
  if (item.id === "boost" && s.boost >= BOOST_TICKS) return "Full boost";
  if (s.keys < item.cost) return "Need " + (item.cost - s.keys) + " more";
  return "";
}

function resupply(s) {
  s.charges = Math.min(WEAPONS[s.secondary].capacity, s.charges + 3);
  if (!s.special) return;
  const {capacity} = WEAPONS[s.special];
  s.ammo = Math.min(capacity, s.ammo + capacity / 2);
  // An empty special can return after Pulse fallback. Topping up a live
  // special keeps its original clock, even on the final shot's cooldown.
  if (s.gun === "pulse") {
    s.gun = s.special;
    s.timer = timer(s.gun);
  }
}

function supply(s, id) {
  if (id === "ammo") resupply(s);
  if (id === "shield") s.shield = SHIELD_TICKS;
  if (id === "boost") s.boost = BOOST_TICKS;
  if (id === "health") s.hp = Math.min(MAX_HP, s.hp + 4);
}

export function transaction(s, order) {
  if (!s.armoury || s.ended) return false;
  if (order === -1) {
    s.armoury = false;
    return true;
  }
  if (unavailable(s, order)) return false;
  const {id, cost, primary} = LOCKERS[order - 1];
  if (!spendKey(s, cost)) return false;
  s.sold[order - 1] = true;
  if (primary) {
    s.gun = s.special = id;
    s.ammo = WEAPONS[id].capacity;
    s.timer = timer(id);
  } else if (id === "core") {
    s.upgrade = 1;
  } else if (id === "echo") {
    s.secondary = id;
    s.charges = Math.min(WEAPONS[id].capacity,s.charges + 3);
    s.secondaryTimer = timer(id);
  } else supply(s,id);
  return true;
}

function collect(s) {
  s.pickups = s.pickups.filter(k => {
    if (!overlap(k,s.p)) return true;
    if (k.type === "key") { s.keys++; s.keysFound++; }
    else if (k.type === "secret") { s.secrets++; s.score += 500; }
    else {
      if (k.type === "ammo" && ammoFull(s) || k.type === "health" && s.hp === MAX_HP) return true;
      supply(s,k.type);
    }
    return false;
  });
}

const headings = [[10,12,14], [8,0,0], [6,4,2]];
function volley(s,type) {
  const spec = WEAPONS[type], size = spec.size*U, p = s.p;
  const heading = headings[p.ay+1][p.ax+1];
  const damage = (spec.damage + (type === "pulse" ? s.upgrade : 0)) * (s.boost ? 2 : 1);
  for (const offset of type === "prism" ? [-1,0,1] : [0]) {
    const [vx,vy] = direction2D((heading + offset + 16) % 16);
    s.bullets.push({
      type, damage, x:p.x+p.w/2-size/2, y:p.y+(p.crouch ? 6 : 10)*U-size/2, w:size, h:size,
      dx:Math.round(vx*spec.speed/16), dy:Math.round(vy*spec.speed/16), ttl:spec.ttl, struck:[]
    });
  }
}

function fire(s,i) {
  if (s.gun !== "pulse" && !s.ammo && s.timer.snapshot().phase === "ready") {
    s.gun = "pulse";
    s.timer = timer("pulse");
  }
  const actions = i.held | i.pressed;
  const shot = (clock, request) => clock.step(1/60, {fire:!!request}).some(e => e.type === "shot");
  if (shot(s.timer, actions & B.fire)) {
    volley(s,s.gun);
    if (s.gun !== "pulse") s.ammo--;
    s.shots++;
    s.lastShot = s.tick;
  }
  if (shot(s.secondaryTimer, s.charges && (actions & B.secondary))) {
    volley(s,s.secondary);
    s.charges--;
    s.secondaryShots++;
    s.lastSecondary = s.tick;
  }
}

function drop(s,t,type) {
  const center = t.x + t.w/2, feet = t.y + t.h;
  let floor = GROUND*U;
  for (const [x,y,w] of LEVELS[s.level].platforms) {
    if (x*U <= center && center < (x+w)*U && y*U >= feet) floor = Math.min(floor,y*U);
  }
  s.pickups.push({x:center-7*U, y:floor-14*U, w:14*U, h:14*U, type});
}

const protectedTarget = t => t.shielded || (t.gate && !t.active);
function hit(s,b,t) {
  t.hp = Math.max(0,t.hp-b.damage);
  t.flash = t.hp ? 4 : 18;
  s.hits++;
  if (t.hp) return;
  s.score += t.gate ? 1000 : t.type ? 100 : 25;
  if (t.key || t.drop) drop(s,t,t.key ? "key" : t.drop);
}

// One radial hit per target, including the first contact. Measure from
// the blast center to the nearest point on each target's box.
function explode(s,b,targets) {
  const x = b.x+b.w/2, y = b.y+b.h/2, r = WEAPONS[b.type].radius*U;
  s.blasts.push({x,y,r,ttl:12});
  for (const t of targets) {
    if (!t.hp || protectedTarget(t)) continue;
    const dx = Math.max(t.x-x,0,x-t.x-t.w), dy = Math.max(t.y-y,0,y-t.y-t.h);
    if (dx*dx+dy*dy <= r*r) hit(s,b,t);
  }
}

function advanceShots(s) {
  const targets = s.crates.concat(s.enemies);
  s.bullets = s.bullets.filter(b => {
    const spec = WEAPONS[b.type], x = b.x, y = b.y;
    for (let k=1; k<=4; k++) {
      b.x = x + Math.trunc(b.dx*k/4);
      b.y = y + Math.trunc(b.dy*k/4);
      if (b.y >= GROUND*U || b.y+b.h <= 0 || b.x+b.w <= 0 || b.x >= LEVELS[s.level].width*U) {
        if (spec.radius) explode(s,b,targets);
        return false;
      }
      for (let n=0; n<targets.length; n++) {
        const t = targets[n];
        if (!t.hp || !overlap(t,b) || b.struck.includes(n)) continue;
        if (protectedTarget(t)) return false;
        if (spec.radius) { explode(s,b,targets); return false; }
        hit(s,b,t);
        if (!spec.pierce) return false;
        b.struck.push(n);
      }
    }
    if (--b.ttl) return true;
    if (spec.radius) explode(s,b,targets);
    return false;
  });
}

export function combat(s,i) {
  if (s.armoury || s.ended) return;
  s.blasts = s.blasts.filter(b => --b.ttl > 0);
  collect(s);
  fire(s,i);
  advanceShots(s);
}

// Count only complete combat ticks. A pickup is active immediately, including
// against incoming attacks on the tick on which it is collected.
export function finishCombat(s) {
  if (s.shield) s.shield--;
  if (s.boost) s.boost--;
}
