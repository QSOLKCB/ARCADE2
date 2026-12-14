import {Controls as MultiInput} from "../brawler/input.js";
import {B} from "./levels.js";

export const KEYS = Object.freeze({
  KeyA:"left", KeyD:"right", ShiftLeft:"run", Space:"jump",
  KeyE:"use", KeyQ:"drop", KeyR:"reset", KeyZ:"rewind", KeyN:"next"
});
export const NAMES = Object.freeze({
  left:"Move left", right:"Move right", run:"Run", jump:"Jump", use:"Use",
  drop:"Drop", reset:"Reset stage", rewind:"Rewind", next:"Next stage"
});
export {labels} from "../brawler/input.js";

// Direction bits belong to the device layer. The recording contains only
// a signed direction and KINETIC's seven command bits.
const bits = {...B, left:256, right:512};
const buttons = {SOUTH:B.jump, WEST:B.use, EAST:B.drop, NORTH:B.reset,
  LB:B.rewind, RB:B.run, SELECT:B.next};

export class Controls extends MultiInput {
  constructor() {
    super();
    this.bindings = {...KEYS};
  }
  refreshKeys() {
    let mask = 0;
    for (const key of this.keys) if (!this.blocked.has(key)) mask |= bits[this.bindings[key]];
    this.update("keys", mask);
  }
  controller(pad, P) {
    if (!pad.armed || pad.linked) {
      if (this.sources.has("pad")) this.retire("pad", true);
      return;
    }
    const d = pad.direction(.35);
    let mask = (d.left ? bits.left : 0) | (d.right ? bits.right : 0);
    for (const [name, flag] of Object.entries(buttons)) if (pad.held(P[name])) mask |= flag;
    this.update("pad", mask);
  }
  pointer(id, action, position, cancel = false) {
    if (!action) {
      if (this.pointers.delete(id)) this.retire(id, cancel);
    } else if (bits[action]) { // touching the playfield itself only restores focus
      this.pointers.set(id, {action});
      this.update(id, bits[action]);
    }
  }
  frame() {
    const {held, pressed} = this.sample();
    this.edges.clear();
    this.released = 0;
    const direction = (held & (bits.left | bits.right)) || pressed;
    const x = Number(!!(direction & bits.right)) - Number(!!(direction & bits.left));
    return {x, held:held & 127, pressed:pressed & 127};
  }
}
