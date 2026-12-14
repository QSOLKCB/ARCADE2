import {test, expect} from "bun:test";
import {GamepadReader, BUTTON as P} from "../vendor/games/qsol-input.js";
import {Controls, KEYS} from "../kinetic/input.js";
import {B} from "../kinetic/levels.js";

const idle = {x:0, held:0, pressed:0};
const tap = (c, code) => { c.key(code,true); c.key(code,false); };

test("operator commands preserve short taps, simultaneous keys and rising edges", () => {
  const c = new Controls();
  tap(c,"KeyD");
  tap(c,"Space");
  c.key("ShiftLeft",true);
  c.key("KeyE",true);
  expect(c.frame()).toEqual({x:1,held:B.run|B.use,pressed:B.run|B.jump|B.use});
  c.key("KeyE",true,true);
  expect(c.frame()).toEqual({...idle,held:B.run|B.use});
  c.key("KeyE",false);
  c.key("ShiftLeft",false);
  for (const [code,action] of Object.entries(KEYS)) if (B[action]) {
    tap(c,code);
    expect(c.frame()).toEqual({...idle,pressed:B[action]});
    expect(c.frame()).toEqual(idle);
  }
});

test("menu keys and held inputs before blur or remapping cannot operate a machine", () => {
  const c = new Controls();
  c.key("KeyE",true,false,false);
  c.key("KeyR",true,false,false);
  expect(c.frame()).toEqual(idle);
  c.pointer(1,"drop");
  tap(c,"Space");
  c.clear();
  c.key("KeyE",true,true);
  expect(c.frame()).toEqual(idle);
  expect(c.rebind("use","KeyQ")).toBe(true);
  expect(c.bindings.KeyE).toBe("drop");
  expect(c.rebind("use","Escape")).toBe(false);
  expect(c.rebind("use","Tab")).toBe(false);
  c.key("KeyE",false);
  tap(c,"KeyQ");
  expect(c.frame()).toEqual({...idle,pressed:B.use});
});

test("cancel only the contributing pointer, including shared taps and reused IDs", () => {
  const c = new Controls();
  c.pointer(1,"world");
  c.pointer(2,"use");
  c.pointer(3,"use");
  c.pointer(4,"left");
  c.pointer(5,"jump");
  c.pointer(2,null,null,true);
  c.pointer(3,null);
  c.pointer(3,null,null,true);
  c.pointer(3,"reset");
  c.pointer(3,null,null,true);
  expect(c.frame()).toEqual({x:-1,held:B.jump,pressed:B.jump|B.use});
  c.pointer(5,null,null,true);
  c.pointer(4,null,null,true);
  expect(c.frame()).toEqual(idle);
  c.pointer(5,"drop");
  tap(c,"KeyQ");
  c.pointer(5,null,null,true);
  expect(c.frame()).toEqual({...idle,pressed:B.drop});
  expect(c.pointers.size).toBe(0);
});

test("standard pad requires neutral through connect, resume and hot swap", () => {
  const c = new Controls(), device = {id:"A", mapping:"standard", index:1, connected:true,
    axes:[1,0,0,0], buttons:Array(16).fill(0)};
  const pad = new GamepadReader({source:()=>[device]});
  const poll = () => c.controller(pad.poll(), P);
  device.buttons[P.WEST] = 1;
  poll();
  expect(c.frame()).toEqual(idle);
  device.axes.fill(0);
  device.buttons.fill(0);
  poll();
  expect(pad.armed).toBe(true);
  device.axes[0]=1;
  device.buttons[P.WEST] = 1;
  poll();
  c.pointer(3,"jump");
  c.key("KeyA",true);
  expect(c.frame()).toEqual({...idle,held:B.jump|B.use,pressed:B.jump|B.use});
  c.clear();
  pad.reset();
  poll();
  expect(c.frame()).toEqual(idle);
  device.axes.fill(0);
  device.buttons.fill(0);
  poll();
  for (const [name,action] of Object.entries({SOUTH:"jump", WEST:"use", EAST:"drop",
    NORTH:"reset", RB:"run", LB:"rewind", SELECT:"next"})) {
    device.buttons[P[name]] = 1;
    poll();
    device.buttons[P[name]] = 0;
    poll();
    expect(c.frame()).toEqual({...idle,pressed:B[action]});
  }
  device.buttons[P.RIGHT] = 1;
  poll();
  expect(c.frame()).toEqual({...idle,x:1});
  device.buttons[P.WEST] = 1;
  poll();
  tap(c,"Space");
  device.id = "B";
  device.buttons.fill(0);
  poll();
  expect(pad.linked).toBe(true);
  expect(c.frame()).toEqual({...idle,pressed:B.jump});
  device.connected=false;
  poll();
  expect(pad.lost).toBe(true);
  expect(c.frame()).toEqual(idle);
});
