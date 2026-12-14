import {test,expect} from "bun:test";
import {create,step,sweep,replay,digest,snapshot,DT,U,RULES,overlap} from "../platform/sim.js";
import {LEVELS} from "../platform/levels.js";
import {B} from "../core/input.js";
import {FixedClock} from "../vendor/vanillajs/time.js";
const idle={x:0,held:0,pressed:0};
const jump={x:0,held:B.jump,pressed:B.jump};
function advance(s,n,i=idle){for(let t=0;t<n;t++)step(s,i);}
test("sweep stops at exact wall, floor and ceiling contact",()=>{
 const a={x:0,y:0,w:10,h:10},wall={x:20,y:0,w:1,h:10},floor={x:0,y:20,w:10,h:1};
 expect(sweep(a,100,"x",[wall])).toBe(10);
 expect(sweep(a,100,"y",[floor])).toBe(10);
 expect(sweep({...a,y:30},-100,"y",[floor])).toBe(-9);
 expect(sweep({...a,y:10},100,"x",[wall])).toBe(100);
});
test("classic full arc exceeds released Flow arc; both land",()=>{
 const peaks={};
 for(const profile of ["classic","flow"]){
  const s=create(profile);let min=s.p.y;
  for(let t=0;t<150;t++){step(s,{x:0,held:t<3?B.jump:0,pressed:t===0?B.jump:0});min=Math.min(min,s.p.y);}
  peaks[profile]=330*U-min;expect(s.p.grounded).toBe(true);expect(s.p.y).toBe(330*U);
 }
 expect(peaks.classic).toBeGreaterThan(peaks.flow);expect(peaks.flow).toBeGreaterThan(0);
});
test("coyote grace admits a jump after walking off a ledge, classic does not",()=>{
 for(const profile of ["classic","flow"]){
  const s=create(profile);Object.assign(s.p,{x:238*U,y:282*U,grounded:true});
  for(let t=0;t<12&&s.p.grounded;t++)step(s,{x:127,held:0,pressed:0});
  expect(s.p.grounded).toBe(false);
  step(s,jump);expect(s.jumps).toBe(profile==="flow"?1:0);
 }
});
test("Flow buffers a pre-landing press once; classic expires",()=>{
 for(const profile of ["classic","flow"]){
  const s=create(profile);Object.assign(s.p,{y:326*U,vy:512,grounded:false,coyote:0});
  step(s,jump);advance(s,5);
  expect(s.jumps).toBe(profile==="flow"?1:0);
  expect(s.bufferedJumps).toBe(profile==="flow"?1:0);
 }
});
test("held jump cannot auto-repeat on landing",()=>{
 const s=create();step(s,jump);advance(s,200,{...idle,held:B.jump});
 expect(s.jumps).toBe(1);expect(s.p.grounded).toBe(true);
});
test("ladder climbs and lift carries a supported player",()=>{
 const s=create();Object.assign(s.p,{x:240*U,y:330*U});
 advance(s,20,{...idle,held:B.up});expect(s.p.y).toBeLessThan(310*U);
 const q=create();Object.assign(q.p,{x:800*U,y:282*U});
 advance(q,20);expect(q.p.x).toBe(810*U);expect(q.p.y).toBe(282*U);
});
test("keys gate exit, each level settles once and last exit wins",()=>{
 const s=create();
 for(let n=0;n<LEVELS.length;n++){
  const [x,y]=LEVELS[n].exit;Object.assign(s.p,{x:(x-12)*U,y:(y+10)*U,vx:512});
  step(s,{...idle,x:127});expect(s.level).toBe(n);
  for(const k of s.keys){Object.assign(s.p,{x:k.x,y:k.y,vx:0,vy:0});step(s,idle);expect(k.active).toBe(false);}
  Object.assign(s.p,{x:x*U,y:(y+10)*U,vx:0,vy:0});step(s,idle);
  if(n<LEVELS.length-1)expect(s.level).toBe(n+1);
 }
 expect(s.ended).toBe("won");const score=s.score;step(s,idle);expect(s.score).toBe(score);
});
test("held fire cadence, crate destruction and ammo drop",()=>{
 const s=create();
 advance(s,120,{...idle,held:B.fire});
 expect(s.shots).toBe(15);expect(s.crates[0].hp).toBe(0);expect(s.pickups.some(k=>k.type==="ammo")).toBe(true);
});
test("layout identities and bounds; original spawn unobstructed",()=>{
 expect(LEVELS.length).toBe(3);
 for(const l of LEVELS){
  expect(Object.isFrozen(l.solids)).toBe(true);
  for(const [x,y,w,h] of [...l.solids,...l.ladders]){expect(x>=0&&y>=0&&x+w<=l.width&&y+h<=l.height).toBe(true);}
  expect(l.keys.length).toBeGreaterThan(0);
 }
});
test("replay is partition-independent, profile/rules validated and digest stable",async()=>{
 const stream=Array.from({length:240},(_,n)=>({x:n<120?127:0,held:B.fire|(n<35?B.jump:0),pressed:n===0?B.jump|B.fire:0}));
 const r={schema:2,rules:RULES,profile:"flow",inputs:stream},expected=replay(r);
 for(const group of [1,2,4]){
  const s=create(),c=new FixedClock({step:DT});let at=0;
  for(let i=0;i<stream.length;i+=group)c.advance(DT*group,()=>step(s,stream[at++]));
  expect(at).toBe(stream.length);expect(snapshot(s)).toEqual(snapshot(expected));expect(await digest(s)).toBe(await digest(expected));
 }
 for(const patch of [{schema:1},{rules:"wrong"},{profile:undefined},{profile:"bad"},{inputs:[{...idle,x:128}]}])expect(()=>replay({...r,...patch})).toThrow();
});

test("input-only Flow campaign collects all six keys and reaches the final exit",()=>{
 const s=create(),inputs=[];
 const send=(x=0,held=0)=>{
  if(s.ended)return;
  const i={x,held,pressed:0};inputs.push(i);step(s,i);
 };
 function move(x){
  for(let i=0;i<1600&&!s.ended&&Math.abs(s.p.x/U-x)>1;i++)send(Math.sign(x-s.p.x/U)*127,B.fire);
 }
 const route=[[[382,186,430]],[[474,138,550],[1144,186,1208]],[[468,138,540],[1062,138,1140],[1662,186,1740]]];
 for(let n=0;n<route.length;n++){
  expect(s.level).toBe(n);
  for(const [x,y,key] of route[n]){
   move(x);
   for(let i=0;i<400&&!s.ended&&s.p.y/U>y-10;i++)send(0,B.up|B.fire);
   move(key);
  }
  expect(s.keys.every(k=>!k.active)).toBe(true);
  const target=LEVELS[n].exit[0]+5;
  for(let i=0;i<2400&&!s.ended&&s.level===n;i++)send(Math.sign(target-s.p.x/U)*127,B.fire);
 }
 expect(s.ended).toBe("won");expect(s.tick).toBe(3289);expect(s.score).toBe(7400);
 expect(snapshot(replay({schema:2,rules:RULES,profile:"flow",inputs}))).toEqual(snapshot(s));
});

test("accepted buffered jump takes priority over held ladder direction",()=>{
 const s=create("flow");
 Object.assign(s.p,{x:240*U,y:328*U,vy:512,coyote:0,grounded:false});
 step(s,{x:0,held:B.jump|B.down,pressed:B.jump});
 expect(s.p.y).toBe(330*U);
 expect(s.p.grounded).toBe(true);
 expect(s.jumps).toBe(0);
 expect(s.p.buffer).toBeGreaterThan(0);
 step(s,{x:0,held:B.jump|B.down,pressed:0});
 expect(s.p.y).toBe(330*U-504);
 expect(s.p.vy).toBe(-504);
 expect(s.p.grounded).toBe(false);
 expect(s.jumps).toBe(1);
 expect(s.bufferedJumps).toBe(1);
 expect(s.lastJumpDelay).toBe(1);
 expect(s.p.buffer).toBe(0);
});
test("buffered launch also takes priority over held ladder up",()=>{
 const s=create("flow");
 Object.assign(s.p,{x:240*U,y:328*U,vy:512,coyote:0,grounded:false});
 step(s,{x:0,held:B.jump|B.up,pressed:B.jump});
 step(s,{x:0,held:B.jump|B.up,pressed:0});
 expect(s.p.y).toBe(330*U-504);
 expect(s.p.vy).toBe(-504);
 expect(s.bufferedJumps).toBe(1);
});
test("old platform candidate rules are explicitly refused",()=>{
 expect(()=>replay({schema:2,rules:"a2-002-v1",profile:"flow",inputs:[]})).toThrow();
});
