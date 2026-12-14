import {test,expect} from "bun:test";
import {Input,B} from "../core/input.js";
import {create,step,snapshot,replay,DT} from "../core/sim.js";
import {FixedClock} from "../vendor/vanillajs/time.js";
const idle={x:0,held:0,pressed:0};
test("held fire has exact tick cadence; legacy fires once",()=>{
 for(const p of ["flow","legacy"]){const s=create(p);const ticks=[];for(let n=0;n<80;n++){const before=s.shots;step(s,{x:0,held:B.fire,pressed:n===0?B.fire:0});if(s.shots>before)ticks.push(s.tick);}
 expect(ticks).toEqual(p==="flow"?[1,9,17,25,33,41,49,57,65,73]:[1]);}
});
test("repeat and aliases do not generate extra edges; quick tap survives",()=>{const i=new Input();i.key("KeyJ",true);i.key("KeyJ",true,true);i.key("KeyZ",true);i.key("KeyJ",false);expect(i.sample()).toEqual({x:0,held:B.fire,pressed:B.fire});expect(i.sample().pressed).toBe(0);i.key("KeyZ",false);i.key("Space",true);i.key("Space",false);expect(i.sample().pressed).toBe(B.jump);});
test("clear requires key release and fresh press; menu press blocked",()=>{const i=new Input();i.key("KeyJ",true);i.clear();i.key("KeyJ",true,true);expect(i.sample()).toEqual(idle);i.key("KeyJ",false);i.key("KeyJ",true);expect(i.sample().pressed).toBe(B.fire);i.clear();i.key("Space",true,false,false);expect(i.sample()).toEqual(idle);});
test("independent sources compose without false edges",()=>{const i=new Input();i.source("pad",90,B.fire);i.key("KeyJ",true);i.source("pad",0,0);expect(i.sample()).toEqual({x:0,held:B.fire,pressed:B.fire});i.key("KeyJ",false);expect(i.sample()).toEqual(idle);});
test("move and shoot together",()=>{const s=create();for(let n=0;n<60;n++)step(s,{x:127,held:B.fire,pressed:n===0?B.fire:0});expect(s.body.x).toBeGreaterThan(80*256);expect(s.shots).toBe(8);});
test("variable jump and buffered second jump",()=>{const a=create(),b=create();for(let n=0;n<35;n++){step(a,{x:0,held:B.jump,pressed:n===0?B.jump:0});step(b,{x:0,held:n<3?B.jump:0,pressed:n===0?B.jump:0});}expect(a.body.y).toBeGreaterThan(b.body.y);while(!b.body.grounded)step(b,idle);step(b,{x:0,held:B.jump,pressed:B.jump});while(b.body.y>1000||b.body.vy>0)step(b,idle);if(!b.body.grounded){step(b,{x:0,held:B.jump,pressed:B.jump});for(let n=0;n<6;n++)step(b,idle);expect(b.jumps).toBe(3);}});
test("replay and frame partition independence",()=>{const inputs=Array.from({length:120},(_,n)=>({x:n<80?127:0,held:B.fire,pressed:n===0?B.fire:0}));const expected=snapshot(replay({schema:1,profile:"flow",inputs}));for(const group of [1,2,3]){const c=new FixedClock({step:DT}),s=create();let at=0;for(let n=0;n<120;n+=group)c.advance(DT*group,()=>step(s,inputs[at++]));expect(at).toBe(120);expect(snapshot(s)).toEqual(expected);}});
test("invalid replay and input are refused",()=>{expect(()=>replay({schema:1,profile:"bad",inputs:[]})).toThrow();expect(()=>step(create(),{x:128,held:0,pressed:0})).toThrow();expect(()=>create("flow",{cadence:0})).toThrow();});
