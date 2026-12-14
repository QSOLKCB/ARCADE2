import {test,expect} from "bun:test";
import {GamepadReader,BUTTON as P} from "../vendor/games/qsol-input.js";
import {Controls,KEYS,padMenu} from "../tempest/input.js";
import {B,box} from "../tempest/levels.js";
import {createCamera,playerCenter,kick,shakeOffset} from "../tempest/camera.js";

const idle = {x:0,ax:0,ay:0,held:0,pressed:0};
function tap(c,key) {
  c.key(key,true);
  c.key(key,false);
}

test("Tempest walk, aim and continuous action are independent even across sub-tick taps",()=>{
  const c = new Controls();
  c.key("KeyD",true);
  c.key("ArrowLeft",true);
  c.key("KeyJ",true);
  tap(c,"ArrowUp");
  tap(c,"KeyW");
  tap(c,"ShiftLeft");
  expect(c.frame()).toEqual({x:1,ax:-1,ay:-1,held:B.fire,pressed:B.fire|B.jump|B.dash});
  c.key("KeyJ",true,true);
  expect(c.frame()).toEqual({x:1,ax:-1,ay:0,held:B.fire,pressed:0});
  c.key("KeyA",true);
  c.key("ArrowRight",true);
  c.key("KeyJ",false);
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

test("releasing one jump binding does not discard the other, and both can be remapped",()=>{
  const c = new Controls();
  c.key("Space",true);
  c.key("KeyW",true);
  expect(c.frame()).toEqual({...idle,held:B.jump,pressed:B.jump});
  c.key("Space",false);
  expect(c.frame()).toEqual({...idle,held:B.jump});
  c.key("KeyW",false);
  expect(c.frame()).toEqual(idle);
  expect(c.rebind("leap","KeyS")).toBe(true);
  expect(c.bindings.KeyW).toBe("crouch");
  expect(c.rebind("jump","KeyR")).toBe(true);
  for (const key of ["KeyS","KeyR"]) {
    tap(c,key);
    expect(c.frame()).toEqual({...idle,pressed:B.jump});
  }
  tap(c,"KeyW");
  expect(c.frame()).toEqual({...idle,pressed:B.crouch});
});

test("menu input, focus loss, cancelled remaps and stale repeats cannot actuate a tool",()=>{
  const c = new Controls();
  c.key("KeyK",true,false,false);
  expect(c.frame()).toEqual(idle);
  c.key("KeyJ",true);
  c.pointer(7,"aim",{x:1,y:1});
  c.pointer(7,null);
  c.clear();
  c.key("KeyJ",true,true);
  c.key("KeyK",true,true);
  expect(c.frame()).toEqual(idle);
  expect(c.rebind("boost","KeyK")).toBe(true);
  expect(c.bindings.KeyL).toBe("swap");
  expect(c.rebind("dash","Escape")).toBe(false);
  expect(c.rebind("fire","Tab")).toBe(false);
  c.key("KeyK",false);
  tap(c,"KeyK");
  tap(c,"KeyL");
  expect(c.frame()).toEqual({...idle,pressed:B.swap|B.boost});
});

test("cursor aim latches at the first unshaken sample, including a click between frames",()=>{
  const c = new Controls();
  const center = {x:120,y:140};
  c.pointer(1,"world",{x:210,y:80});
  expect(c.frame(center)).toEqual({...idle,ax:1,ay:-1,held:B.fire,pressed:B.fire});
  expect(c.frame({x:250,y:20})).toEqual({...idle,ax:1,ay:-1,held:B.fire});
  c.pointer(1,"world",{x:100,y:140});
  expect(c.frame(center)).toEqual({...idle,ax:-1,held:B.fire});
  c.pointer(1,null);
  expect(c.frame(center)).toEqual(idle);
  c.pointer(1,"world",{x:120,y:250});
  c.pointer(1,null);
  c.pointer(1,null,null,true);
  expect(c.frame(center)).toEqual({...idle,ay:1,pressed:B.fire});
  expect(c.frame(center)).toEqual(idle);
});

test("camera impulse never changes the pointer octant, even at a direction boundary",()=>{
  const s = {p:box("pilot","pilot",180,140,18,32)};
  const camera = createCamera();
  camera.x = 40;
  camera.dx = 1;
  for (let n=0;n<2;n++) kick(camera,{type:"explosion"});
  const pointer = {x:159,y:160}; // (10,4) relative to the unshaken centre
  function aimAt(center) {
    const c = new Controls();
    c.pointer(1,"world",pointer);
    const {ax,ay} = c.frame(center);
    return [ax,ay];
  }
  for (const profile of ["classic","enhanced","spectacle"]) {
    const [dx,dy] = shakeOffset(camera,{profile,shake:true,motion:1});
    const base = playerCenter(s,{camera});
    expect(base).toEqual({x:149,y:156});
    expect(aimAt(base)).toEqual([1,0]);
    // A paint-space reference would incorrectly turn this into a diagonal.
    expect(aimAt({x:base.x+dx,y:base.y+dy})).toEqual([1,1]);
  }
});

test("two sticks and two fingers can cancel independently without losing completed taps",()=>{
  const c = new Controls();
  c.pointer(1,"move",{x:-.7,y:.65});
  c.pointer(2,"aim",{x:.9,y:-.05});
  c.pointer(3,"swap");
  c.pointer(4,"dash");
  c.pointer(3,null,null,true);
  const mask = B.fire|B.dash|B.crouch;
  expect(c.frame()).toEqual({x:-1,ax:1,ay:0,held:mask,pressed:mask});
  c.pointer(2,null,null,true);
  c.pointer(4,null);
  expect(c.frame()).toEqual({...idle,x:-1,held:B.crouch});
  c.pointer(1,null);
  c.pointer(2,"aim",{x:-1,y:0});
  c.pointer(3,"aim",{x:1,y:-1});
  c.pointer(2,null,null,true);
  c.pointer(3,null);
  c.pointer(3,"swap");
  c.pointer(3,null,null,true);
  expect(c.frame()).toEqual({...idle,ax:1,ay:-1,pressed:B.fire});
  c.pointer(1,"world",{x:0,y:0});
  tap(c,"KeyJ");
  c.pointer(1,null,null,true);
  expect(c.frame()).toEqual({...idle,pressed:B.fire});
  expect(c.pointers.size).toBe(0);
});

test("standard pad starts neutral, preserves quick taps and retires a replaced ID",()=>{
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
  device.axes = [1,1,-.85,.8];
  device.buttons[P.RT] = 1;
  poll();
  expect(c.frame()).toEqual({x:1,ax:-1,ay:1,held:B.fire|B.crouch,pressed:B.fire|B.crouch});
  pad.reset();
  c.clear();
  poll();
  expect(c.frame()).toEqual(idle);
  device.axes.fill(0);
  device.buttons.fill(0);
  poll();
  for (const [button,action] of Object.entries({RT:"fire",SOUTH:"jump",WEST:"swap",NORTH:"boost",EAST:"dash",SELECT:"next"})) {
    device.buttons[P[button]] = 1;
    poll();
    device.buttons[P[button]] = 0;
    poll();
    expect(c.frame()).toEqual({...idle,pressed:B[action]});
  }
  device.buttons[P.DOWN] = 1;
  poll();
  expect(c.frame()).toEqual({...idle,held:B.crouch,pressed:B.crouch});
  device.buttons[P.WEST] = 1;
  poll();
  tap(c,"KeyJ");
  device.id = "B";
  device.buttons.fill(0);
  poll();
  expect(pad.linked).toBe(true);
  expect(c.frame()).toEqual({...idle,pressed:B.fire});
  device.connected = false;
  poll();
  expect(pad.lost).toBe(true);
  expect(c.frame()).toEqual(idle);
});

test("Tempest menu advances once per neutral-rearmed D-pad or stick gesture",()=>{
  const device = {id:"A",index:0,connected:true,mapping:"standard",
    axes:[0,0,0,0],buttons:Array(16).fill(0)};
  const pad = new GamepadReader({source:()=>[device]});
  const events = [];
  const menu = (id,length,selectedIndex) => ({length,selectedIndex,
    dispatchEvent:e=>events.push(id+":"+e.type)});
  const menus = {runmode:menu("mode",5,0),presentation:menu("impact",3,1)};
  let starts = 0;
  const poll = () => {
    pad.poll();
    if (pad.armed) padMenu(pad,P,()=>starts++,id=>menus[id]);
  };
  const sample = (buttons=[],axes=[0,0,0,0],count=1) => {
    device.buttons.fill(0);
    for (const b of buttons) device.buttons[b]=1;
    device.axes=axes;
    for (let n=0;n<count;n++) poll();
  };
  sample([P.RIGHT],undefined,6); // held on connection
  expect(menus.presentation.selectedIndex).toBe(1);
  sample();
  sample([P.RIGHT],undefined,6);
  expect(menus.presentation.selectedIndex).toBe(2);
  expect(events).toEqual(["impact:input","impact:change"]);
  sample([P.RIGHT,P.SOUTH],undefined,4);
  expect(starts).toBe(0);
  sample([P.LEFT],undefined,4); // no neutral between opposite directions
  expect(menus.presentation.selectedIndex).toBe(2);
  sample();
  sample([],[-1,0,0,0],6);
  expect(menus.presentation.selectedIndex).toBe(1);
  sample();
  sample([],[1,0,0,0],6);
  expect(menus.presentation.selectedIndex).toBe(2);
  sample();
  sample([P.RIGHT],undefined,6);
  expect(menus.presentation.selectedIndex).toBe(0);
  sample();
  sample([P.DOWN,P.RIGHT],undefined,6); // preserve vertical priority
  expect(menus.runmode.selectedIndex).toBe(1);
  expect(menus.presentation.selectedIndex).toBe(0);
  sample();
  sample([P.UP],undefined,6);
  expect(menus.runmode.selectedIndex).toBe(0);
  device.connected=false;
  poll();
  device.connected=true;
  device.id="B";
  sample([P.RIGHT],undefined,6);
  expect(menus.presentation.selectedIndex).toBe(0);
  sample();
  sample([P.LEFT],undefined,6);
  expect(menus.presentation.selectedIndex).toBe(2);
  sample();
  sample([P.SOUTH],undefined,6);
  expect(starts).toBe(1);
  expect(events.length).toBe(14);
});
