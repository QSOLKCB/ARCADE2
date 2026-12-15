import {Controls as Original, KEYS as ORIGINAL_KEYS, aim} from "../iron/input.js";
import {B} from "./actions.js";

export const KEYS = Object.freeze({
  ...ORIGINAL_KEYS, KeyQ:"ccw", KeyE:"cw", KeyW:"up", KeyX:"down", KeyR:"use", KeyG:"secondary"
});

const mask = actions => Object.entries(B).reduce((bits,[name,bit]) =>
  actions.has(name) ? bits | bit : bits, 0);

export class Controls extends Original {
  constructor() {
    super();
    this.bindings = {...KEYS};
  }

  refreshKeys() {
    const held = new Set([...this.keys].filter(k => !this.blocked.has(k)).map(k => this.bindings[k]));
    this.source("keys",127*(Number(held.has("right"))-Number(held.has("left"))),mask(held));
  }

  touchMask(held) {
    return super.touchMask(held) | mask(held);
  }

  controller(pad,P) {
    if (!this.acceptsPad(pad)) { this.stick = [0, 0]; return; }
    const d = pad.direction(.35);
    this.stick = aim(pad.axis(2),pad.axis(3),.24);
    this.source("pad",127*(Number(d.right)-Number(d.left)),
      (pad.held(P.SOUTH) ? B.jump : 0) | (pad.any(P.WEST,P.RT) ? B.fire : 0) |
      (pad.held(P.EAST) ? B.crouch : 0) | (pad.held(P.NORTH) ? B.use : 0) |
      (pad.held(P.LT) ? B.secondary : 0) | (pad.held(P.LB) ? B.ccw : 0) |
      (pad.held(P.RB) ? B.cw : 0) | (d.up ? B.up : 0) | (d.down ? B.down : 0));
  }

  frame(center) {
    return {...super.frame(center),order:0};
  }
}
