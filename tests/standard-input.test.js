import {test,expect} from "bun:test";
import {B} from "../core/input.js";
import {SurfaceInput} from "../core/surface.js";
import {Controls as Classic} from "../iron/input.js";
import {Controls as Resistance} from "../resistance/input.js";

const idle = {x:0,held:0,pressed:0};
const devices = [SurfaceInput, Classic, Resistance];

test("FLOW and SECTOR retain the original horizontal clamp before device summation", () => {
  const input = new SurfaceInput();
  input.key("ArrowLeft", true);
  input.pointer(1, "right");
  input.pointer(2, "right");
  expect(input.sample()).toEqual(idle);
  input.pointer(3, "left");
  expect(input.sample()).toEqual(idle);
  input.pointer(1, null, true);
  expect(input.sample()).toEqual({...idle,x:-127});
  input.clear();
  input.key("ArrowLeft", true, true);
  expect(input.sample()).toEqual(idle);
  input.key("ArrowLeft", false);
  input.key("ArrowLeft", true);
  expect(input.sample()).toEqual({...idle,x:-127});
});

test("pending edges outlive the cancelled contact only if another contributor survives", () => {
  // Two contacts and an optional keyboard tap. Exercise all terminal states,
  // including lost capture after an already completed pointerup.
  for (const Controls of devices) for (const keyboard of [false,true]) {
    for (const first of ["cancel","up","held"]) for (const second of ["cancel","up","held"]) {
      const input = new Controls();
      const end = (id,cancel) => Controls === SurfaceInput ?
        input.pointer(id,null,cancel) : input.pointer(id,null,null,cancel);
      if (keyboard) {
        input.key("Space",true);
        input.key("Space",false);
      }
      input.pointer(1,"jump");
      input.pointer(2,"jump");
      for (const [id,state] of [[1,first],[2,second]]) {
        if (state === "held") continue;
        end(id,state === "cancel");
        end(id,true);
      }
      const held = first === "held" || second === "held" ? B.jump : 0;
      const pressed = keyboard || first !== "cancel" || second !== "cancel" ? B.jump : 0;
      expect(input.sample()).toEqual({x:0,held,pressed});
      expect(input.sample()).toEqual({x:0,held,pressed:0});
    }
  }
});

test("an unsampled predecessor cannot act through a neutral or held replacement", () => {
  for (const Controls of devices) for (const keyboard of [false,true]) {
    for (const replacement of [{armed:true,linked:true},{armed:false,linked:false}]) {
      const input = new Controls();
      input.source("pad",127,B.jump|B.fire);
      if (keyboard) {
        input.key("Space",true);
        input.key("Space",false);
      }
      expect(input.acceptsPad(replacement)).toBe(false);
      expect(input.sample()).toEqual({...idle,pressed:keyboard ? B.jump : 0});
      expect(input.acceptsPad({armed:true,linked:false})).toBe(true);
    }
  }
});

test("a finished shot retains its own aim after a second contact is cancelled", () => {
  for (const Controls of [Classic,Resistance]) {
    const input = new Controls();
    input.pointer(1,"world",{x:20,y:15});
    input.pointer(2,"stick",{x:0,y:-1});
    input.pointer(1,null);
    input.pointer(2,null,null,true);
    expect(input.frame({x:10,y:15})).toMatchObject({...idle,pressed:B.fire,ax:1,ay:0});
    expect(input.frame()).toMatchObject({...idle,ax:0,ay:0});
  }
});
