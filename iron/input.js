import { B, Input } from "../core/input.js";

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

export class Controls extends Input {
  constructor() {
    super(KEYS);
    this.clear();
  }

  clear() {
    super.clear();
    this.pointers = new Map();
    this.edges = new Map();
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
    const previous = this.pointers.get(id);
    const pending = this.pending;
    if (action) this.pointers.set(id, {action, position});
    else this.pointers.delete(id);
    const held = new Set([...this.pointers.values()].map(p => p.action));
    this.source("touch", 127*(Number(held.has("right"))-Number(held.has("left"))), this.touchMask(held));
    // The aggregator latches short presses until the next tick. Keep the
    // corresponding aim too, even when pointerup arrived before that tick.
    // Two pointers can share one unsampled edge (e.g. pad and scene).
    // Cancelling one must leave the other's action and aim intact.
    if (action && !previous) {
      let bits = this.pending & ~pending;
      const mask = this.touchMask(new Set([action]));
      for (const edge of this.edges.values()) bits |= edge.bits & mask;
      if (bits) this.edges.set(id, {bits, action, position});
    } else if (action && this.edges.has(id)) this.edges.get(id).position = position;
    if (cancel && previous && this.edges.has(id)) {
      let removed = this.edges.get(id).bits & ~this.held;
      this.edges.delete(id);
      for (const edge of this.edges.values()) removed &= ~edge.bits;
      this.pending &= ~removed;
    }
  }

  frame(center) {
    const key = action => Number([...this.keys].some(k => !this.blocked.has(k) && this.bindings[k] === action));
    let ax = key("aimRight") - key("aimLeft"), ay = key("aimDown") - key("aimUp");
    if (!ax && !ay) [ax, ay] = this.stick;
    for (const {action, position} of [...this.edges.values(), ...this.pointers.values()]) {
      if (action === "world") [ax, ay] = aim(position.x-center.x, position.y-center.y, 4);
      if (action === "stick") [ax, ay] = aim(position.x, position.y, .18);
    }
    this.edges.clear();
    return {...super.sample(), ax, ay};
  }
}
