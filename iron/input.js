import {SampledInput} from "../core/surface.js";
import { B } from "../core/input.js";

export const KEYS = Object.freeze({
  KeyA:"left", KeyD:"right", KeyS:"crouch", Space:"jump", KeyF:"fire",
  ArrowUp:"aimUp", ArrowLeft:"aimLeft", ArrowDown:"aimDown", ArrowRight:"aimRight"
});

// Select the nearest octant. A neutral device leaves aim to another device or facing.
export function aim(x, y, dead = 0) {
  if (x*x + y*y <= dead*dead) return [0, 0];
  const slope = Math.SQRT2 - 1;
  return [Math.abs(x) < Math.abs(y)*slope ? 0 : Math.sign(x),
          Math.abs(y) < Math.abs(x)*slope ? 0 : Math.sign(y)];
}

export class Controls extends SampledInput {
  constructor() {
    super(KEYS);
    this.clear();
  }

  clear() {
    super.clear();
    this.pointers = new Map();
    this.tap = null;
    this.stick = [0, 0];
  }

  rebind(action, code) {
    const old = Object.keys(this.bindings).find(k => this.bindings[k] === action);
    if (!old || !code || ["Tab", "Escape", "Unidentified"].includes(code)) return false;
    const other = this.bindings[code];
    delete this.bindings[old];
    if (other) this.bindings[old] = other;
    this.bindings[code] = action;
    this.clear();
    return true;
  }

  controller(pad, P) {
    if (!this.acceptsPad(pad)) { this.stick = [0, 0]; return; }
    const d = pad.direction(.35);
    this.stick = aim(pad.axis(2), pad.axis(3), .24);
    this.source("pad", 127*(Number(d.right)-Number(d.left)),
      (pad.held(P.SOUTH) ? B.jump : 0) | (pad.any(P.WEST, P.RT) ? B.fire : 0) |
      (d.down || pad.held(P.EAST) ? B.crouch : 0));
  }

  touchMask(held) {
    return (held.has("jump") ? B.jump : 0) | (held.has("crouch") ? B.crouch : 0) |
      (held.has("stick") || held.has("world") ? B.fire : 0);
  }

  pointer(id, action, position, cancel = false) {
    if (action) {
      this.pointers.set(id, {action, position});
      this.update(id, this.touchMask(new Set([action])));
    } else {
      const previous = this.pointers.get(id);
      if (!previous) return;
      // Preserve the aim of a completed sub-tick shot through the next sample.
      if (!cancel && (this.edges.get(id) & B.fire) &&
          (previous.action === "world" || previous.action === "stick")) this.tap = previous;
      this.pointers.delete(id);
      this.retire(id, cancel);
    }
    const held = new Set([...this.pointers.values()].map(p => p.action));
    this.source("touch", 127*(Number(held.has("right"))-Number(held.has("left"))), 0);
  }

  frame(center) {
    const key = action => Number([...this.keys].some(k => !this.blocked.has(k) && this.bindings[k] === action));
    let ax = key("aimRight") - key("aimLeft"), ay = key("aimDown") - key("aimUp");
    if (!ax && !ay) [ax, ay] = this.stick;
    for (const {action, position} of [...(this.tap ? [this.tap] : []), ...this.pointers.values()]) {
      if (action === "world") [ax, ay] = aim(position.x-center.x, position.y-center.y, 4);
      if (action === "stick") [ax, ay] = aim(position.x, position.y, .18);
    }
    this.tap = null;
    return {...super.sample(), ax, ay};
  }
}
