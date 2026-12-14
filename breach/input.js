import {Controls as Sources} from "../brawler/input.js";
import {aim} from "../iron/input.js";
import {B} from "./levels.js";

export const KEYS = Object.freeze({
  KeyW:"up", KeyA:"left", KeyS:"down", KeyD:"right",
  ArrowLeft:"aimLeft", ArrowUp:"aimUp", ArrowDown:"aimDown", ArrowRight:"aimRight",
  Space:"fire", KeyE:"use", KeyQ:"swap", ShiftLeft:"dash", KeyN:"next"
});
export const NAMES = Object.freeze({
  up:"Move up", left:"Move left", down:"Move down", right:"Move right",
  aimLeft:"Aim left", aimUp:"Aim up", aimDown:"Aim down", aimRight:"Aim right",
  fire:"Fire", use:"Operate", swap:"Swap", dash:"Dash", next:"Next deck"
});
export {labels} from "../brawler/input.js";

// Only the five action bits reach the replay. The other bits share the
// aggregate edge tracker so a walk or aim tap can start and end between ticks.
const bits = {...B, left:32, right:64, up:128, down:256,
  aimLeft:512, aimRight:1024, aimUp:2048, aimDown:4096};
const buttons = {RT:B.fire, WEST:B.use, NORTH:B.swap, SOUTH:B.dash, SELECT:B.next};
function axis({held,pressed}, plus, minus) {
  const source = (held & (plus | minus)) || pressed;
  return Number(!!(source & plus)) - Number(!!(source & minus));
}

export class Controls extends Sources {
  constructor() {
    super();
    this.bindings = {...KEYS};
  }

  clear() {
    super.clear();
    this.tap = null;
  }

  refreshKeys() {
    let mask = 0;
    for (const key of this.keys) if (!this.blocked.has(key)) mask |= bits[this.bindings[key]];
    this.update("keys",mask);
  }

  controller(pad, P) {
    if (!pad.armed || pad.linked) {
      if (this.sources.has("pad")) this.retire("pad",true);
      return;
    }
    const d = pad.direction(.35);
    const [x,y] = aim(pad.axis(2),pad.axis(3),.24);
    let mask = (d.left ? bits.left : 0) | (d.right ? bits.right : 0) |
      (d.up ? bits.up : 0) | (d.down ? bits.down : 0) |
      (x < 0 ? bits.aimLeft : x > 0 ? bits.aimRight : 0) |
      (y < 0 ? bits.aimUp : y > 0 ? bits.aimDown : 0);
    for (const [name,bit] of Object.entries(buttons)) if (pad.held(P[name])) mask |= bit;
    this.update("pad",mask);
  }

  pointer(id, action, position, cancel = false) {
    if (!action) {
      const pointer = this.pointers.get(id);
      if (!pointer) return;
      if (pointer.firing && !cancel && (this.edges.get(id) & B.fire)) this.tap = pointer;
      this.pointers.delete(id);
      this.retire(id,cancel);
      return;
    }
    const firing = action === "world" || action === "aim";
    this.pointers.set(id,{action,position,firing});
    if (action === "move") {
      const [x,y] = aim(position.x,position.y,.18);
      this.update(id,(x < 0 ? bits.left : x > 0 ? bits.right : 0) |
        (y < 0 ? bits.up : y > 0 ? bits.down : 0));
    } else this.update(id,firing ? B.fire : bits[action]);
  }

  frame(center) {
    const sample = this.sample();
    let ax = axis(sample,bits.aimRight,bits.aimLeft), ay = axis(sample,bits.aimDown,bits.aimUp);
    let pointer = this.tap;
    for (const p of this.pointers.values()) if (p.firing) pointer = p;
    if (pointer) {
      // Resolve each pointer event once against the last displayed operator.
      // A held, stationary cursor cannot be steered by camera motion or shake.
      const {position:p,action} = pointer;
      pointer.vector ??= action === "world" ? aim(p.x-center.x,p.y-center.y,4) : aim(p.x,p.y,.18);
      [ax,ay] = pointer.vector;
    }
    this.tap = null;
    this.edges.clear();
    this.released = 0;
    return {x:axis(sample,bits.right,bits.left), y:axis(sample,bits.down,bits.up),
      ax, ay, held:sample.held & 31, pressed:sample.pressed & 31};
  }
}
