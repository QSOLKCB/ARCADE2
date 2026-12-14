import {test,expect} from "bun:test";
import {Controls,aim} from "../iron/input.js";
import {B} from "../core/input.js";

test("eight sectors include drift suppression and diagonals", () => {
  for (const x of [-1,0,1]) for (const y of [-1,0,1]) expect(aim(x,y)).toEqual([x,y]);
  expect(aim(.1,-.1,.2)).toEqual([0,0]);
  expect(aim(-10,4)).toEqual([-1,0]);
  expect(aim(5,-10)).toEqual([1,-1]);
});

test("backwards fire, quick jump, independent pointer release and clear", () => {
  const c=new Controls();
  for(const k of ["KeyD","ArrowLeft","ArrowUp","KeyF","Space"]) c.key(k,true);
  c.key("Space",false);
  expect(c.frame()).toEqual({x:127,held:B.fire,pressed:B.jump|B.fire,ax:-1,ay:-1});
  c.pointer(1,"crouch");
  c.pointer(2,"stick",{x:0,y:1});
  expect(c.frame()).toEqual({x:127,held:B.fire|B.crouch,pressed:B.crouch,ax:0,ay:1});
  c.pointer(2,null);
  expect(c.frame().held).toBe(B.fire|B.crouch);
  c.clear();
  c.key("KeyD",true,true);
  expect(c.frame()).toEqual({x:0,ax:0,ay:0,held:0,pressed:0});
  c.pointer(3,"world",{x:16,y:20});
  expect(c.frame({x:30,y:20})).toMatchObject({ax:-1,ay:0,pressed:B.fire});
  expect(c.frame({x:16,y:40})).toMatchObject({ax:0,ay:-1,pressed:0});
});

test("rebinding swaps occupied keys and preserves neutral rearming", () => {
  const c=new Controls();
  c.key("KeyD",true);
  expect(c.rebind("fire","KeyD")).toBe(true);
  expect(c.bindings.KeyF).toBe("right");
  expect(c.frame().held).toBe(0);
  c.key("KeyD",false);
  c.key("KeyD",true);
  expect(c.frame().pressed).toBe(B.fire);
  expect(c.rebind("fire","Escape")).toBe(false);
  expect(c.rebind("fire","Tab")).toBe(false);
});

test("sub-tick pointer taps retain their aim once, but canceled contacts do not fire", () => {
  const c = new Controls();
  c.pointer(5,"world",{x:10,y:10});
  c.pointer(5,null);
  // Browsers also emit lostpointercapture after a regular pointerup.
  c.pointer(5,null,null,true);
  expect(c.frame({x:20,y:20})).toMatchObject({pressed:B.fire,held:0,ax:-1,ay:-1});
  expect(c.frame()).toMatchObject({pressed:0,ax:0,ay:0});
  c.pointer(6,"stick",{x:-1,y:1});
  c.pointer(6,null,null,true);
  expect(c.frame()).toMatchObject({pressed:0,held:0,ax:0,ay:0});
  c.key("KeyF",true);
  c.pointer(7,"world",{x:10,y:10});
  c.pointer(7,null,null,true);
  expect(c.frame()).toMatchObject({pressed:B.fire,held:B.fire,ax:0,ay:0});
});
