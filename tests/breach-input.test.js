import {test,expect} from "bun:test";
import {GamepadReader,BUTTON as P} from "../vendor/games/qsol-input.js";
import {Controls,KEYS} from "../breach/input.js";
import {B} from "../breach/levels.js";

const idle = {x:0,y:0,ax:0,ay:0,held:0,pressed:0};
function tap(c,key) {
  c.key(key,true);
  c.key(key,false);
}

test("BREACH motion, aim and commands preserve independent held and quick taps", () => {
  const c = new Controls();
  c.key("KeyW",true);
  c.key("ArrowLeft",true);
  c.key("Space",true);
  tap(c,"KeyD");
  tap(c,"ArrowDown");
  tap(c,"ShiftLeft");
  expect(c.frame()).toEqual({x:1,y:-1,ax:-1,ay:1,held:B.fire,pressed:B.fire|B.dash});
  c.key("ArrowLeft",true,true);
  c.key("Space",true,true);
  expect(c.frame()).toEqual({...idle,y:-1,ax:-1,held:B.fire});
  c.key("KeyS",true);
  c.key("ArrowRight",true);
  c.key("Space",false);
  expect(c.frame()).toEqual(idle);
  c.clear();
  for (const [code,action] of Object.entries(KEYS)) {
    c.key(code,false);
    if (!B[action]) continue;
    tap(c,code);
    expect(c.frame()).toEqual({...idle,pressed:B[action]});
    expect(c.frame()).toEqual(idle);
  }
});

test("BREACH menu, focus and remap transitions cannot generate commands", () => {
  const c = new Controls();
  c.key("KeyE",true,false,false);
  expect(c.frame()).toEqual(idle);
  c.key("Space",true);
  c.pointer(1,"aim",{x:1,y:1});
  c.pointer(1,null);
  c.clear();
  c.key("Space",true,true);
  c.key("KeyE",true,true);
  expect(c.frame()).toEqual(idle);
  expect(c.rebind("use","KeyQ")).toBe(true);
  expect(c.bindings.KeyE).toBe("swap");
  expect(c.rebind("swap","Escape")).toBe(false);
  expect(c.rebind("dash","Tab")).toBe(false);
  c.key("KeyE",false);
  tap(c,"KeyE");
  tap(c,"KeyQ");
  expect(c.frame()).toEqual({...idle,pressed:B.swap|B.use});
});

test("cursor aim latches on events, independent of subsequent camera movement", () => {
  const c = new Controls();
  const center = {x:120,y:140};
  c.pointer(3,"world",{x:210,y:80});
  expect(c.frame(center)).toEqual({...idle,ax:1,ay:-1,held:B.fire,pressed:B.fire});
  expect(c.frame({x:250,y:20})).toEqual({...idle,ax:1,ay:-1,held:B.fire});
  c.pointer(3,"world",{x:100,y:140});
  expect(c.frame(center)).toEqual({...idle,ax:-1,held:B.fire});
  c.pointer(3,null);
  expect(c.frame(center)).toEqual(idle);
  c.pointer(3,"world",{x:120,y:250});
  c.pointer(3,null);
  c.pointer(3,null,null,true);
  expect(c.frame(center)).toEqual({...idle,ay:1,pressed:B.fire});
  expect(c.frame(center)).toEqual(idle);
});

test("twin sticks cancel independently even with overlapping IDs and sources", () => {
  const c = new Controls();
  c.pointer(1,"move",{x:-.7,y:.65});
  c.pointer(2,"aim",{x:.9,y:-.05});
  c.pointer(3,"use");
  c.pointer(4,"dash");
  c.pointer(3,null,null,true);
  expect(c.frame()).toEqual({x:-1,y:1,ax:1,ay:0,held:B.fire|B.dash,pressed:B.fire|B.dash});
  c.pointer(2,null,null,true);
  c.pointer(4,null);
  expect(c.frame()).toEqual({...idle,x:-1,y:1});
  c.pointer(1,null);
  c.pointer(2,"aim",{x:-1,y:0});
  c.pointer(3,"aim",{x:1,y:-1});
  c.pointer(2,null,null,true);
  c.pointer(3,null);
  c.pointer(3,"use");
  c.pointer(3,null,null,true);
  expect(c.frame()).toEqual({...idle,ax:1,ay:-1,pressed:B.fire});
  c.pointer(1,"world",{x:0,y:0});
  tap(c,"Space");
  c.pointer(1,null,null,true);
  expect(c.frame()).toEqual({...idle,pressed:B.fire});
  expect(c.pointers.size).toBe(0);
});

test("standard controller rearms only at neutral on connect, resume and replacement", () => {
  const c = new Controls();
  const device = {id:"A",index:0,connected:true,mapping:"standard",
    axes:[1,0,0,-1],buttons:Array(16).fill(0)};
  const pad = new GamepadReader({source:()=>[device]});
  const poll = () => c.controller(pad.poll(),P);
  device.buttons[P.RT] = 1;
  poll();
  expect(c.frame()).toEqual(idle);
  device.buttons.fill(0);
  device.axes.fill(0);
  poll();
  expect(pad.armed).toBe(true);
  device.axes = [1,-1,-.85,.8];
  device.buttons[P.RT] = 1;
  poll();
  expect(c.frame()).toEqual({x:1,y:-1,ax:-1,ay:1,held:B.fire,pressed:B.fire});
  pad.reset();
  c.clear();
  poll();
  expect(c.frame()).toEqual(idle);
  device.axes.fill(0);
  device.buttons.fill(0);
  poll();
  for (const [button,action] of Object.entries({RT:"fire",WEST:"use",NORTH:"swap",SOUTH:"dash",SELECT:"next"})) {
    device.buttons[P[button]] = 1;
    poll();
    device.buttons[P[button]] = 0;
    poll();
    expect(c.frame()).toEqual({...idle,pressed:B[action]});
  }
  device.buttons[P.UP] = 1;
  poll();
  expect(c.frame()).toEqual({...idle,y:-1});
  device.buttons[P.WEST] = 1;
  poll();
  tap(c,"KeyQ");
  device.id = "B";
  device.buttons.fill(0);
  poll();
  expect(pad.linked).toBe(true);
  expect(c.frame()).toEqual({...idle,pressed:B.swap});
  device.connected = false;
  poll();
  expect(pad.lost).toBe(true);
  expect(c.frame()).toEqual(idle);
});
