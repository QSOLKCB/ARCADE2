import {test, expect} from "bun:test";
import {GamepadReader, BUTTON as P} from "../vendor/games/qsol-input.js";
import {Controls, KEYS} from "../brawler/input.js";
import {B} from "../brawler/actions.js";

const neutral = {x:0, y:0, held:0, pressed:0};
const tap = (c, code) => { c.key(code,true); c.key(code,false); };

test("Brawler movement, guard and quick strikes sample together without repeating edges", () => {
  const c = new Controls();
  for (const x of [-1,0,1]) for (const y of [-1,0,1]) {
    const horizontal = x < 0 ? "KeyA" : "KeyD", vertical = y < 0 ? "KeyW" : "KeyS";
    if (x) c.key(horizontal,true);
    if (y) c.key(vertical,true);
    c.key("ShiftLeft",true);
    tap(c,"KeyL");
    expect(c.frame()).toEqual({x,y,held:B.guard,pressed:B.guard|B.kick});
    c.key("ShiftLeft",true,true);
    expect(c.frame()).toEqual({x,y,held:B.guard,pressed:0});
    for (const code of [horizontal,vertical,"ShiftLeft"]) c.key(code,false);
  }
  c.key("KeyA",true);
  tap(c,"KeyW");
  tap(c,"ControlLeft");
  expect(c.frame()).toEqual({x:-1,y:-1,held:0,pressed:B.dodge});
  expect(c.frame()).toEqual({...neutral,x:-1});
  for (const [code,action] of Object.entries(KEYS)) if (B[action]) c.key(code,true);
  expect(c.frame()).toEqual({x:-1,y:0,held:255,pressed:255});
  expect(c.frame()).toEqual({x:-1,y:0,held:255,pressed:0});
});

test("Brawler menu inputs, blur, remap and restart disarm keys and pending taps", () => {
  const c = new Controls();
  c.key("KeyJ",true,false,false);
  c.key("Space",true,false,false);
  c.key("KeyD",true,false,false);
  expect(c.frame()).toEqual(neutral);
  c.pointer(7,"special");
  tap(c,"KeyE");
  c.clear();
  c.key("KeyD",true,true);
  expect(c.frame()).toEqual(neutral);
  expect(c.rebind("grab","KeyJ")).toBe(true);
  expect(c.bindings.KeyE).toBe("light");
  expect(c.rebind("light","Escape")).toBe(false);
  expect(c.rebind("light","Tab")).toBe(false);
  c.key("KeyJ",true,true);
  expect(c.frame()).toEqual(neutral);
  c.key("KeyJ",false);
  tap(c,"KeyJ");
  c.key("KeyE",true);
  expect(c.frame()).toEqual({...neutral,held:B.light,pressed:B.light|B.grab});
  expect(c.frame()).toEqual({...neutral,held:B.light});
});

test("Brawler independent pointers preserve overlapping taps across cancellation and ID reuse", () => {
  const c = new Controls();
  c.pointer(7,"stick",{x:.9,y:-.7});
  c.pointer(3,"special");
  c.pointer(1,"jump");
  c.pointer(3,null,null,true);
  expect(c.frame()).toEqual({x:1,y:-1,held:B.jump,pressed:B.jump});
  c.pointer(1,null,null,true);
  c.pointer(7,"stick",{x:-.85,y:.04});
  c.pointer(3,"heavy");
  tap(c,"KeyK");
  c.pointer(3,null,null,true);
  expect(c.frame()).toEqual({...neutral,x:-1,pressed:B.heavy});
  c.pointer(7,null,null,true);
  c.pointer(4,"world",{x:1,y:2});
  c.pointer(5,"light");
  c.pointer(4,null);
  c.pointer(4,null,null,true);
  c.pointer(4,"grab");
  c.pointer(5,null,null,true);
  c.pointer(4,null,null,true);
  expect(c.frame()).toEqual({...neutral,pressed:B.light});
  c.pointer(4,"jump");
  c.pointer(5,"jump");
  c.pointer(4,null,null,true);
  c.pointer(5,null,null,true);
  expect(c.frame()).toEqual(neutral);
  expect(c.pointers.size).toBe(0);
  expect(c.sources.has(4)).toBe(false);
});

test("Brawler standard pad, neutral arming, replacement, independent stick and keyboard", () => {
  const c = new Controls(), device = {id:"A", mapping:"standard", index:1, connected:true,
    axes:[1,-1,0,0], buttons:Array(16).fill(0)};
  const pad = new GamepadReader({source:()=>[device]});
  const sample = () => c.controller(pad.poll(), P);
  const release = () => {
    device.axes.fill(0);
    device.buttons.fill(0);
    sample();
    expect(c.frame()).toEqual(neutral);
  };
  device.buttons[P.RT] = 1;
  sample();
  expect(c.frame()).toEqual(neutral);
  expect(pad.armed).toBe(false);
  release();
  expect(pad.armed).toBe(true);
  device.axes = [1,-1,0,0];
  device.buttons[P.WEST] = 1;
  sample();
  expect(c.frame()).toEqual({x:1,y:-1,held:B.light,pressed:B.light});
  c.key("KeyA",true);
  c.pointer(1,"grab");
  sample();
  expect(c.frame()).toEqual({x:0,y:-1,held:B.light|B.grab,pressed:B.grab});
  c.clear();
  pad.reset();
  sample();
  expect(c.frame()).toEqual(neutral);
  release();
  for (const [button,action] of Object.entries({WEST:"light",NORTH:"heavy",EAST:"kick",SOUTH:"jump",
    LB:"guard",LT:"dodge",RB:"grab",RT:"special"})) {
    device.buttons[P[button]] = 1;
    sample();
    device.buttons[P[button]] = 0;
    sample();
    expect(c.frame()).toEqual({...neutral,pressed:B[action]});
  }
  device.buttons[P.RIGHT] = device.buttons[P.DOWN] = 1;
  sample();
  expect(c.frame()).toEqual({...neutral,x:1,y:1});
  device.id = "B";
  sample();
  expect(c.frame()).toEqual(neutral);
  expect(pad.armed).toBe(false);
  release();
  // A replacement pad arms at neutral before the next simulation sample.
  device.buttons[P.RT] = 1;
  sample();
  tap(c,"KeyE");
  device.id = "C";
  device.buttons.fill(0);
  sample();
  expect(pad.linked).toBe(true);
  expect(c.frame()).toEqual({...neutral,pressed:B.grab});
  device.connected = false;
  sample();
  expect(pad.lost).toBe(true);
  expect(c.frame()).toEqual(neutral);
});
