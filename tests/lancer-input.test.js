import {expect,test} from "bun:test";
import {GamepadReader,BUTTON as P} from "../vendor/games/qsol-input.js";
import {B} from "../lancer/levels.js";
import {Controls,KEYS,padMenu} from "../lancer/input.js";

const idle={x:0,y:0,held:0,pressed:0};
function tap(c,key) {
  c.key(key,true);
  c.key(key,false);
}
function rig() {
  const device={id:"first",index:0,mapping:"standard",connected:true,axes:[],buttons:[]};
  const pad=new GamepadReader({source:()=>[device]});
  function sample(buttons=[],x=0,y=0) {
    device.buttons=Array(16).fill(0);
    for (const b of buttons) device.buttons[b]=1;
    device.axes=[x,y,0,0];
    return pad.poll();
  }
  return {pad,device,sample};
}

test("two flight bindings per direction, overlapping actions and between-tick taps",()=>{
  const c=new Controls();
  c.key("KeyA",true);
  c.key("ArrowLeft",true);
  c.key("KeyA",false);
  c.key("KeyJ",true);
  tap(c,"KeyW");
  tap(c,"KeyK");
  tap(c,"KeyL");
  expect(c.frame()).toEqual({x:-1,y:-1,held:B.fire,pressed:B.fire|B.charge|B.missile});
  c.key("KeyJ",true,true);
  c.key("ArrowRight",true);
  expect(c.frame()).toEqual({...idle,held:B.fire});
  c.key("ArrowLeft",false);
  expect(c.frame()).toEqual({...idle,x:1,held:B.fire});
  c.clear();
  for (const [code,key] of Object.entries(KEYS)) {
    if (!B[key]) continue;
    c.key(code,false);
    tap(c,code);
    expect(c.frame()).toEqual({...idle,pressed:B[key]});
    expect(c.frame()).toEqual(idle);
  }
});

test("remapping swaps occupied keys and menu, pause and focus clears require release",()=>{
  const c=new Controls();
  c.key("KeyW",true,false,false);
  c.key("KeyJ",true,false,false);
  c.key("ArrowUp",true);
  expect(c.frame()).toEqual({...idle,y:-1});
  tap(c,"KeyK");
  c.clear();
  c.key("KeyJ",true,true);
  c.key("ArrowUp",true,true);
  expect(c.frame()).toEqual(idle);
  expect(c.rebind("module","ArrowLeft")).toBe(true);
  expect(c.bindings.KeyE).toBe("leftAlt");
  expect(c.rebind("swap","Escape")).toBe(false);
  expect(c.rebind("precision","Tab")).toBe(false);
  tap(c,"ArrowLeft");
  tap(c,"KeyE");
  expect(c.frame()).toEqual({...idle,x:-1,pressed:B.module});
  c.key("KeyJ",false);
  tap(c,"KeyJ");
  expect(c.frame()).toEqual({...idle,pressed:B.fire});
});

test("touch cancellation removes only its own pending action including lost capture",()=>{
  const c=new Controls();
  c.pointer(1,"move",{x:-1,y:.9});
  c.pointer(2,"charge");
  c.pointer(3,"fire");
  c.pointer(4,"missile");
  c.pointer(4,null);
  c.pointer(4,null,null,true);
  c.pointer(2,null,null,true);
  expect(c.frame()).toEqual({x:-1,y:1,held:B.fire,pressed:B.fire|B.missile});
  c.pointer(1,null,null,true);
  c.pointer(3,null);
  c.pointer(2,"fire");
  tap(c,"KeyJ");
  c.pointer(2,null,null,true);
  expect(c.frame()).toEqual({...idle,pressed:B.fire});
  c.pointer(1,"world",{x:88,y:32});
  c.pointer(2,"precision");
  c.pointer(3,"move",{x:.1,y:0});
  c.clear();
  expect(c.frame()).toEqual(idle);
  expect(c.pointers.size).toBe(0);
});

test("controller arming, replacement, simultaneous thrust and independent fire actions",()=>{
  const c=new Controls(), {device,pad,sample}=rig();
  const poll=(...args)=>c.controller(sample(...args),P);
  poll([P.SOUTH,P.RT],1,-1);
  expect(c.frame()).toEqual(idle);
  poll();
  expect(pad.armed).toBe(true);
  poll([P.RT,P.LT,P.EAST,P.LB],-1,-.7);
  const mask=B.fire|B.missile|B.precision|B.charge;
  expect(c.frame()).toEqual({x:-1,y:-1,held:mask,pressed:mask});
  pad.reset();
  c.clear();
  poll([P.RT,P.LT],-1,-.7);
  expect(c.frame()).toEqual(idle);
  poll();
  for (const [button,action] of Object.entries({
    RT:"fire",SOUTH:"fire",LT:"charge",EAST:"missile",WEST:"swap",NORTH:"module",
    LB:"precision",RB:"speed",SELECT:"next"
  })) {
    poll([P[button]]);
    poll();
    expect(c.frame()).toEqual({...idle,pressed:B[action]});
  }
  poll([P.NORTH,P.LEFT]);
  device.id="second";
  tap(c,"KeyL");
  poll();
  expect(pad.linked).toBe(true);
  expect(c.frame()).toEqual({...idle,pressed:B.missile});
  poll([P.SOUTH]);
  device.connected=false;
  poll();
  expect(pad.lost).toBe(true);
  expect(c.frame()).toEqual(idle);
});

test("sustained D-pad and analogue gestures select exactly once until all controls rearm",()=>{
  const {device,pad,sample}=rig();
  const events=[];
  const menu=(name,length)=>({length,selectedIndex:0,dispatchEvent:e=>events.push(name+" "+e.type)});
  const menus={runmode:menu("mode",6),ship:menu("ship",3),difficulty:menu("difficulty",3)};
  let launches=0;
  function hold(...args) {
    for (let n=0;n<60;n++) {
      if (sample(...args).armed) padMenu(pad,P,()=>launches++,id=>menus[id]);
    }
  }
  const state=()=>[menus.runmode.selectedIndex,menus.ship.selectedIndex,menus.difficulty.selectedIndex,launches,events.length];
  hold([P.RIGHT]); // held on connection
  expect(state()).toEqual([0,0,0,0,0]);
  hold();
  hold([P.RIGHT]);
  hold([P.RIGHT,P.SOUTH]);
  hold([],0,-1); // direct gesture change cannot rearm
  expect(state()).toEqual([0,1,0,0,2]);
  expect(pad.armed).toBe(false);
  hold();
  hold([],-.98);
  hold([P.LB]);
  expect(state()).toEqual([0,0,0,0,4]);
  hold();
  hold([P.UP,P.RIGHT]); // vertical priority
  expect(state()).toEqual([5,0,0,0,6]);
  hold();
  hold([],0,.89);
  expect(state()).toEqual([0,0,0,0,8]);
  hold();
  hold([P.LB]);
  expect(state()).toEqual([0,0,2,0,10]);
  hold();
  hold([P.RB]);
  expect(state()).toEqual([0,0,0,0,12]);
  device.connected=false;
  hold();
  device.connected=true;
  device.id="second";
  hold([],1);
  expect(state()).toEqual([0,0,0,0,12]);
  hold();
  hold([],1);
  hold();
  hold([P.SOUTH]);
  expect(state()).toEqual([0,1,0,1,14]);
  expect(events).toEqual(["ship","ship","mode","mode","difficulty","difficulty","ship"]
    .flatMap(n=>[n+" input",n+" change"]));
});

test("only a deliberate release from the last charging device can launch a lance",()=>{
  const c=new Controls(),{device,sample}=rig();
  c.key("KeyK",true);
  c.pointer(4,"charge");
  c.frame();
  c.key("KeyK",false);
  expect(c.frame()).toEqual({...idle,held:B.charge});
  c.pointer(4,null);
  expect(c.frame()).toEqual({...idle,pressed:B.release});
  expect(c.frame()).toEqual(idle);
  c.pointer(5,"charge");
  c.frame();
  c.pointer(5,null,null,true);
  expect(c.frame()).toEqual(idle);
  c.key("KeyK",true);
  c.frame();
  c.clear();
  c.key("KeyK",false);
  expect(c.frame()).toEqual(idle);
  c.controller(sample(),P);
  c.controller(sample([P.LT]),P);
  c.frame();
  c.controller(sample(),P);
  expect(c.frame()).toEqual({...idle,pressed:B.release});
  c.controller(sample([P.LT]),P);
  c.frame();
  device.id="replacement";
  c.controller(sample(),P);
  expect(c.frame()).toEqual(idle);
});
