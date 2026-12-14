import {test,expect} from "bun:test";
import {Input,B} from "../core/input.js";
import {create,step,snapshot,replay,DT} from "../core/sim.js";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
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
test("variable jump height and buffered landing jump",()=>{
 const a=create(),b=create();for(let n=0;n<35;n++){step(a,{x:0,held:B.jump,pressed:n===0?B.jump:0});step(b,{x:0,held:n<3?B.jump:0,pressed:n===0?B.jump:0});}expect(a.body.y).toBeGreaterThan(b.body.y);
 const s=create();step(s,{x:0,held:B.jump,pressed:B.jump});
 for(let n=0;n<160&&!(s.body.y>0&&s.body.vy<0&&s.body.y<=-s.body.vy+9);n++)step(s,idle);
 expect(s.body.grounded).toBe(false);expect(s.body.vy).toBeLessThan(0);
 step(s,{x:0,held:B.jump,pressed:B.jump});expect(s.body.grounded).toBe(true);step(s,idle);
 expect(s.jumps).toBe(2);expect(s.lastJumpDelay).toBe(1);
});
test("replay and frame partition independence",()=>{const inputs=Array.from({length:120},(_,n)=>({x:n<80?127:0,held:B.fire,pressed:n===0?B.fire:0}));const expected=snapshot(replay({schema:1,profile:"flow",inputs}));for(const group of [1,2,3]){const c=new FixedClock({step:DT}),s=create();let at=0;for(let n=0;n<120;n+=group)c.advance(DT*group,()=>step(s,inputs[at++]));expect(at).toBe(120);expect(snapshot(s)).toEqual(expected);}});
test("invalid replay and input are refused",()=>{expect(()=>replay({schema:1,profile:"bad",inputs:[]})).toThrow();expect(()=>step(create(),{x:128,held:0,pressed:0})).toThrow();expect(()=>create("flow",{cadence:0})).toThrow();});

test("replays require an explicit string profile",()=>{
 const recording={schema:1,inputs:[idle]};
 expect(()=>replay(recording)).toThrow();
 expect(()=>replay({...recording,profile:["flow"]})).toThrow();
 for(const profile of ["flow","legacy"])expect(replay({...recording,profile}).profile).toBe(profile);
});

test("pinned pad requires neutral after reset and reports disconnect",()=>{
 const source=readFileSync(new URL("../vendor/games/qsol-input.js",import.meta.url),"utf8");
 const {GamepadReader,BUTTON}=runInNewContext(source+"\n;globalThis.QsolInput");
 const buttons=Array.from({length:16},()=>({value:0}));
 const device={index:0,id:"fixture",mapping:"standard",connected:true,buttons,axes:[0,0,0,0]};
 let devices=[device];
 const p=new GamepadReader({source:()=>devices});
 buttons[BUTTON.WEST].value=1;p.poll();expect(p.armed).toBe(false);
 buttons[BUTTON.WEST].value=0;p.poll();expect(p.armed).toBe(true);
 buttons[BUTTON.WEST].value=1;p.poll();expect(p.pressed(BUTTON.WEST)).toBe(true);
 p.reset();p.poll();expect(p.held(BUTTON.WEST)).toBe(false);
 buttons[BUTTON.WEST].value=0;p.poll();
 devices=[];p.poll();expect(p.lost).toBe(true);
});
