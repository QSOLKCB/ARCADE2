import {test, expect} from "bun:test";
import {GamepadReader, BUTTON as P} from "../vendor/games/qsol-input.js";
import {Controls, KEYS} from "../resistance/input.js";
import {B} from "../resistance/actions.js";
import {create, step, validInput} from "../resistance/sim.js";

const idle = {x:0, ax:0, ay:0, held:0, pressed:0, order:0};
const tap = (c, code) => { c.key(code,true); c.key(code,false); };

test("Resistance bindings encode nine actions and never issue a locker order", () => {
  const c = new Controls();
  expect(B).toEqual({jump:1,fire:2,secondary:4,crouch:8,up:16,down:32,ccw:64,cw:128,use:256});
  for (const [code,action] of Object.entries(KEYS)) {
    if (B[action]) c.key(code,true);
  }
  const first = c.frame();
  expect(first).toEqual({...idle, held:511, pressed:511});
  expect(validInput(first)).toBe(true);
  c.key("KeyR",true,true);
  expect(c.frame()).toEqual({...idle, held:511});
});

test("tapped turns rotate once and held firing keeps cadence through movement and aim changes", () => {
  const c = new Controls(), s = create("rotary"), shots = [];
  for (const code of ["KeyA","KeyF","KeyG"]) c.key(code,true);
  for (let t=1; t<=31; t++) {
    if (t === 2) tap(c,"KeyQ");
    if (t === 5) c.key("KeyE",true);
    if (t === 6) c.key("KeyE",true,true);
    if (t === 9) { c.key("ArrowUp",true); c.key("ArrowRight",true); }
    if (t === 12) { c.key("ArrowUp",false); c.key("ArrowRight",false); }
    step(s,c.frame());
    if (s.lastShot === t) shots.push(t);
    if (t === 4 || t === 12) expect([s.p.ax,s.p.ay]).toEqual([1,-1]);
    if (t === 8) expect([s.p.ax,s.p.ay]).toEqual([1,0]);
  }
  expect(s.p.vx).toBeLessThan(0);
  expect(s.secondaryShots).toBe(2);
  expect(shots).toEqual([1,7,13,19,25,31]);
});

test("menu events and held keys stay blocked across clear and remapping until released", () => {
  const c = new Controls();
  c.key("KeyR",true,false,false);
  c.key("ArrowUp",true,false,false);
  expect(c.frame()).toEqual(idle);
  c.key("KeyG",true);
  c.pointer(1,"ccw");
  c.clear();
  c.key("KeyG",true,true);
  expect(c.frame()).toEqual(idle);
  expect(c.rebind("use","KeyG")).toBe(true);
  expect(c.bindings.KeyR).toBe("secondary");
  expect(c.frame()).toEqual(idle);
  for (const key of ["KeyG","KeyR","ArrowUp"]) c.key(key,false);
  tap(c,"KeyG");
  c.key("KeyR",true);
  expect(c.frame()).toEqual({...idle, held:B.secondary, pressed:B.use|B.secondary});
  expect(c.rebind("cw","KeyT")).toBe(true);
  expect(c.rebind("cw","Escape")).toBe(false);
  expect(c.rebind("ccw","Tab")).toBe(false);
  tap(c,"KeyE");
  expect(c.frame()).toEqual(idle);
  tap(c,"KeyT");
  expect(c.frame().pressed).toBe(B.cw);
  expect(new Controls().bindings).toEqual(KEYS);
});

test("touch combines ladder, aim and secondary, then releases each independently", () => {
  const c = new Controls();
  c.pointer(1,"up");
  c.pointer(2,"stick",{x:-1,y:1});
  c.pointer(3,"secondary");
  c.pointer(4,"use");
  c.pointer(4,null);
  c.pointer(4,null,null,true); // lostpointercapture after pointerup
  const held = B.up | B.fire | B.secondary;
  expect(c.frame()).toEqual({...idle,ax:-1,ay:1,held,pressed:held|B.use});
  c.pointer(1,null);
  c.pointer(2,"stick",{x:0,y:-1});
  c.pointer(3,null,null,true);
  c.pointer(5,"down");
  expect(c.frame()).toEqual({...idle,ay:-1,held:B.fire|B.down,pressed:B.down});
  c.clear();
  expect(c.frame()).toEqual(idle);
  c.pointer(6,"world",{x:10,y:120});
  c.pointer(6,null);
  expect(c.frame({x:70,y:120})).toEqual({...idle,ax:-1,pressed:B.fire});
  expect(c.frame()).toEqual(idle);
});

test("cancel before sampling removes only canceled actions, including overlapping contacts", () => {
  const c = new Controls();
  c.key("KeyG",true);
  c.pointer(1,"secondary");
  c.pointer(2,"cw");
  c.pointer(2,null,null,true);
  c.pointer(1,null,null,true);
  expect(c.frame()).toEqual({...idle,held:B.secondary,pressed:B.secondary});
  c.key("KeyG",false);
  for (const [a,b] of [["secondary","secondary"],["use","use"],["stick","world"]]) {
    c.pointer(1,a,{x:-1,y:1});
    c.pointer(2,b,{x:1,y:0});
    c.pointer(1,null,null,true);
    c.pointer(2,null,null,true);
    expect(c.frame({x:20,y:10})).toEqual(idle);
  }
  // The first finger was canceled but the other completed a real tap.
  c.pointer(1,"stick",{x:1,y:0});
  c.pointer(2,"world",{x:5,y:10});
  c.pointer(1,null,null,true);
  c.pointer(2,null);
  expect(c.frame({x:20,y:10})).toEqual({...idle,ax:-1,pressed:B.fire});
});

test("a simulated standard pad needs neutral on connect, reset and device change", () => {
  const c = new Controls();
  const device = {mapping:"standard", index:0, id:"one", connected:true,
    axes:[-1,-1,1,1], buttons:Array(16).fill(0)};
  const pad = new GamepadReader({source:()=>[device]});
  const poll = () => { c.controller(pad.poll(),P); return c.frame(); };
  const neutral = () => { device.axes.fill(0); device.buttons.fill(0); return poll(); };
  device.buttons[P.LT] = 1;
  expect(poll()).toEqual(idle);
  expect(pad.armed).toBe(false);
  expect(neutral()).toEqual(idle);
  expect(pad.armed).toBe(true);
  device.axes = [-1,-1,1,1];
  for (const b of [P.LT,P.RT,P.NORTH,P.LB]) device.buttons[b] = 1;
  const held = B.up | B.secondary | B.fire | B.use | B.ccw;
  expect(poll()).toEqual({...idle,x:-127,ax:1,ay:1,held,pressed:held});
  expect(poll().pressed).toBe(0);
  c.key("ArrowLeft",true);
  expect(poll().ax).toBe(-1);
  c.pointer(1,"stick",{x:0,y:-1});
  expect(poll()).toEqual({...idle,x:-127,ay:-1,held});
  c.clear();
  pad.reset();
  expect(poll()).toEqual(idle);
  neutral();
  for (const b of [P.RIGHT,P.DOWN,P.WEST,P.RB,P.SOUTH,P.EAST]) device.buttons[b] = 1;
  const next = B.down | B.jump | B.fire | B.cw | B.crouch;
  expect(poll()).toEqual({...idle,x:127,held:next,pressed:next});
  device.id = "two";
  expect(poll()).toEqual(idle);
  neutral();
  device.axes = [.1,-.1,.2,-.2];
  expect(poll()).toEqual(idle);
  device.connected = false;
  expect(poll()).toEqual(idle);
  expect(pad.lost).toBe(true);
});
