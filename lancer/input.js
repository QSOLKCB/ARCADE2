import {Controls as Sources} from "../brawler/input.js";
import {padMenu as navigate} from "../tempest/input.js";
import {B} from "./levels.js";

export {labels} from "../brawler/input.js";
export const KEYS = Object.freeze({
  KeyW:"up", KeyA:"left", KeyS:"down", KeyD:"right",
  ArrowUp:"upAlt", ArrowLeft:"leftAlt", ArrowDown:"downAlt", ArrowRight:"rightAlt",
  KeyJ:"fire", KeyK:"charge", KeyL:"missile", KeyE:"module", KeyQ:"speed",
  ShiftLeft:"precision", Space:"swap", KeyN:"next"
});
export const NAMES = Object.freeze({
  up:"Up", left:"Left", down:"Down", right:"Right",
  upAlt:"Up alt.", leftAlt:"Left alt.", downAlt:"Down alt.", rightAlt:"Right alt.",
  fire:"Fire", charge:"Charge", missile:"Missile", module:"Pod", speed:"Speed",
  precision:"Focus", swap:"Cycle", next:"Next stage"
});

// Keep the brawler's eight-bit frame boundary and four upper direction
// flags. Its shared edge tracker arbitrates taps and source cancellation.
const dirs = {up:256, left:512, down:1024, right:2048};
const bits = {...B,...dirs,world:B.fire};
for (const [key,bit] of Object.entries(dirs)) bits[key+"Alt"] = bit;
const buttons = {
  RT:B.fire, SOUTH:B.fire, LT:B.charge, EAST:B.missile, NORTH:B.module,
  RB:B.speed, LB:B.precision, WEST:B.swap, SELECT:B.next
};

export class Controls extends Sources {
  constructor() {
    super();
    this.bindings = {...KEYS};
  }
  clear() {
    super.clear();
    this.charging = this.releasedCharge = false;
  }
  // Release is meaningful only after the previous sampled frame held a
  // charge. A cancelled last source (blur, lost capture, pad replacement)
  // cannot launch one when the next neutral frame reaches the simulation.
  update(id,held) {
    const previous = this.held;
    super.update(id,held);
    if (this.charging && (previous&B.charge) && !(this.held&B.charge))
      this.releasedCharge = !this.cancelling;
  }
  retire(id,cancel) {
    this.cancelling = cancel;
    super.retire(id,cancel);
    this.cancelling = false;
  }
  frame() {
    const sample = super.frame();
    this.charging = !!(sample.held&B.charge);
    if (this.releasedCharge && !this.charging) sample.pressed |= B.release;
    this.releasedCharge = false;
    return sample;
  }
  refreshKeys() {
    let mask = 0;
    for (const code of this.keys) if (!this.blocked.has(code)) mask |= bits[this.bindings[code]];
    this.update("keys",mask);
  }
  controller(pad,P) {
    if (!pad.armed || pad.linked) {
      if (this.sources.has("pad")) this.retire("pad",true);
      return;
    }
    const d = pad.direction(.35);
    let mask = 0;
    for (const [key,bit] of Object.entries(dirs)) if (d[key]) mask |= bit;
    for (const [key,bit] of Object.entries(buttons)) if (pad.held(P[key])) mask |= bit;
    this.update("pad",mask);
  }
  pointer(id,action,position,cancel=false) {
    if (!action || action==="move") {
      super.pointer(id,action && "stick",position,cancel);
      if (action) this.pointers.get(id).action = action;
      return;
    }
    this.pointers.set(id,{action,position});
    this.update(id,bits[action]);
  }
}

// Retain the neutral-rearmed Tempest navigation gesture. The horizontal
// selector now chooses a spacecraft. Shoulders consume one gesture too.
export function padMenu(pad,P,start,$) {
  const change = Number(pad.pressed(P.RB)) - Number(pad.pressed(P.LB));
  if (!change) return navigate(pad,P,start,id=>$(id==="presentation"?"ship":id));
  const menu = $("difficulty");
  menu.selectedIndex = (menu.selectedIndex + menu.length + change) % menu.length;
  pad.reset();
  menu.dispatchEvent(new Event("input"));
  menu.dispatchEvent(new Event("change"));
}
