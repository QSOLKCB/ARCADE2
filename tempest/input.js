import {Controls as Sources} from "../brawler/input.js";
import {aim} from "../iron/input.js";
import {B} from "./levels.js";

export const KEYS = Object.freeze({
  KeyA:"left", KeyD:"right", KeyS:"crouch", Space:"jump", KeyW:"leap",
  ArrowUp:"aimUp", ArrowRight:"aimRight", ArrowDown:"aimDown", ArrowLeft:"aimLeft",
  KeyJ:"fire", KeyK:"swap", KeyL:"boost", ShiftLeft:"dash", KeyN:"next"
});
export const NAMES = Object.freeze({
  left:"Move left", right:"Move right", crouch:"Crouch", jump:"Jump", leap:"Jump alt.",
  aimLeft:"Aim left", aimUp:"Aim up", aimDown:"Aim down", aimRight:"Aim right",
  fire:"Fire", swap:"Cycle", boost:"Overdrive", dash:"Dash", next:"Next stage"
});
export {labels} from "../brawler/input.js";

// Aggregate all devices through the brawler's source-local pending edges.
// Upper bits retain quick taps of directions until the next frame. Only
// signed axes and the lower seven action bits enter a recording.
const bits = {...B,leap:B.jump,left:128,right:256,aimLeft:512,aimRight:1024,aimUp:2048,aimDown:4096};
const buttons = {RT:B.fire, SOUTH:B.jump, EAST:B.dash, WEST:B.swap, NORTH:B.boost, SELECT:B.next};
function axis(sample,positive,negative) {
  const mask = (sample.held & (positive|negative)) || sample.pressed;
  return Number(!!(mask&positive)) - Number(!!(mask&negative));
}
const move = (x,y) => (x<0 ? bits.left : x>0 ? bits.right : 0) | (y>0 ? B.crouch : 0);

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
    for (const code of this.keys) if (!this.blocked.has(code)) mask |= bits[this.bindings[code]];
    this.update("keys",mask);
  }

  controller(pad,P) {
    if (!pad.armed || pad.linked) {
      if (this.sources.has("pad")) this.retire("pad",true);
      return;
    }
    const d = pad.direction(.35);
    const [x,y] = aim(pad.axis(2),pad.axis(3),.24);
    let mask = move(Number(d.right)-Number(d.left),Number(d.down)) |
      (x<0 ? bits.aimLeft : x>0 ? bits.aimRight : 0) |
      (y<0 ? bits.aimUp : y>0 ? bits.aimDown : 0);
    for (const [button,value] of Object.entries(buttons)) if (pad.held(P[button])) mask |= value;
    this.update("pad",mask);
  }

  pointer(id,action,position,cancel=false) {
    if (!action) {
      const current = this.pointers.get(id);
      if (!current) return;
      if (current.firing && !cancel && (this.edges.get(id)&B.fire)) this.tap = current;
      this.pointers.delete(id);
      this.retire(id,cancel);
      return;
    }
    const firing = action === "aim" || action === "world";
    this.pointers.set(id,{action,position,firing});
    const mask = action === "move" ? move(...aim(position.x,position.y,.2)) :
      firing ? B.fire : bits[action];
    this.update(id,mask);
  }

  frame(center) {
    const sample = this.sample();
    let ax = axis(sample,bits.aimRight,bits.aimLeft), ay = axis(sample,bits.aimDown,bits.aimUp);
    let pointer = this.tap;
    for (const p of this.pointers.values()) if (p.firing) pointer = p;
    if (pointer) {
      // Freeze the octant until the next pointer event. The reference point
      // excludes camera impulse, recoil and all cosmetic displacement.
      const p = pointer.position;
      pointer.direction ??= pointer.action === "world" ?
        aim(p.x-center.x,p.y-center.y,4) : aim(p.x,p.y,.18);
      [ax,ay] = pointer.direction;
    }
    this.tap = null;
    this.edges.clear();
    this.released = 0;
    return {x:axis(sample,bits.right,bits.left),ax,ay,held:sample.held&127,pressed:sample.pressed&127};
  }
}

// Start-menu navigation uses the same neutral-rearm policy as the session.
export function padMenu(pad,P,start,$) {
  const d = pad.direction(.5);
  const vertical = Number(d.down)-Number(d.up), horizontal = Number(d.right)-Number(d.left);
  if (vertical || horizontal) {
    const menu = $(vertical?"runmode":"presentation");
    menu.selectedIndex = (menu.selectedIndex+menu.length+(vertical||horizontal)) % menu.length;
    // Consume the navigation gesture. The shared reader requires all controls
    // to return to neutral, including after a presentation-only change.
    pad.reset();
    menu.dispatchEvent(new Event("input"));
    menu.dispatchEvent(new Event("change"));
  } else if (pad.pressed(P.SOUTH)) start();
}
