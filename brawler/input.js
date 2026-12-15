import {Controls as ArcadeControls, aim} from "../iron/input.js";
import {B} from "./actions.js";

export const KEYS = Object.freeze({
  KeyW:"up", KeyA:"left", KeyS:"down", KeyD:"right",
  KeyJ:"light", KeyK:"heavy", KeyL:"kick", Space:"jump",
  ShiftLeft:"guard", ControlLeft:"dodge", KeyE:"grab", KeyI:"special"
});
export const NAMES = Object.freeze({
  up:"Move up", left:"Move left", down:"Move down", right:"Move right",
  light:"Light", heavy:"Heavy", kick:"Kick", jump:"Jump",
  guard:"Guard", dodge:"Dodge", grab:"Grab / use", special:"Special"
});
export const labels = {ShiftLeft:"Shift", ControlLeft:"Ctrl", ShiftRight:"R Shift", ControlRight:"R Ctrl"};

// The high four bits are device-local. Preserve even a short diagonal dodge,
// but serialize only signed octants and the eight gameplay action bits.
const UP = 256, LEFT = 512, DOWN = 1024, RIGHT = 2048;
const bits = {...B, up:UP, left:LEFT, down:DOWN, right:RIGHT, world:B.light};
const buttons = {WEST:B.light, NORTH:B.heavy, EAST:B.kick, SOUTH:B.jump,
  LB:B.guard, LT:B.dodge, RB:B.grab, RT:B.special};
const axis = (held, positive, negative) => Number(!!(held & positive)) - Number(!!(held & negative));

export class Controls extends ArcadeControls {
  constructor() {
    super();
    this.bindings = {...KEYS};
  }

  refreshKeys() {
    let held = 0;
    for (const key of this.keys) if (!this.blocked.has(key)) held |= bits[this.bindings[key]];
    this.update("keys", held);
  }

  controller(pad, P) {
    if (!this.acceptsPad(pad)) return;
    const d = pad.direction(.35);
    let held = (d.left ? LEFT : 0) | (d.right ? RIGHT : 0) | (d.up ? UP : 0) | (d.down ? DOWN : 0);
    for (const [name, bit] of Object.entries(buttons)) if (pad.held(P[name])) held |= bit;
    this.update("pad", held);
  }

  pointer(id, action, position, cancel = false) {
    if (!action) {
      if (!this.pointers.delete(id)) return; // lostpointercapture after pointerup
      this.retire(id, cancel);
      return;
    }
    this.pointers.set(id, {action, position});
    if (action === "stick") {
      const [x,y] = aim(position.x, position.y, .18);
      this.update(id, (x < 0 ? LEFT : x > 0 ? RIGHT : 0) | (y < 0 ? UP : y > 0 ? DOWN : 0));
    } else this.update(id, bits[action]);
  }

  frame() {
    const {held, pressed} = super.sample();
    return {x:axis((held & (LEFT | RIGHT)) || pressed, RIGHT, LEFT),
      y:axis((held & (UP | DOWN)) || pressed, DOWN, UP),
      held:held & 255, pressed:pressed & 255};
  }
}
