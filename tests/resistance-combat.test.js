import {test, expect} from "bun:test";
import {MOTION2D_SCALE as U} from "../vendor/vanillajs/motion2d.js";
import {B} from "../resistance/actions.js";
import {GROUND} from "../resistance/levels.js";
import {
  initCombat, resetCombat, combat, finishCombat, openArmoury, transaction,
  spendKey, unavailable, LOCKERS, WEAPONS, SHIELD_TICKS, BOOST_TICKS
} from "../resistance/combat.js";

// Isolate shot geometry and shop state. The separate campaign test uses
// unmodified stages and starts with an empty inventory.
const actor = (x,hp=10) => ({x:x*U, y:(GROUND-24)*U, w:14*U, h:24*U, hp});
function fixture() {
  const s = {tick:0,level:0,score:0,hp:10,secrets:0,p:{...actor(50),ax:1,ay:0},
    crates:[],enemies:[],pickups:[]};
  initCombat(s);
  return s;
}
function run(s,count,held=0) {
  for (let n=0; n<count; n++) {
    s.tick++;
    combat(s,{held,pressed:0});
    finishCombat(s);
  }
}
function give(s,type,count=1) {
  for (let i=0; i<count; i++) s.pickups.push({...actor(50),type});
  run(s,1);
}
const order = id => LOCKERS.findIndex(k => k.id === id) + 1;
function buy(s,id,store=0) {
  give(s,"key",LOCKERS[order(id)-1].cost);
  expect(openArmoury(s,store)).toBe(true);
  expect(transaction(s,order(id))).toBe(true);
  expect(transaction(s,-1)).toBe(true);
}

test("only marked enemies drop keys, collection and rescue spending each settle once", () => {
  const s = fixture();
  s.enemies = [{...actor(100,1),key:true},actor(144,1)];
  run(s,28,B.fire | B.secondary);
  expect(s.enemies.map(t=>t.hp)).toEqual([0,0]);
  expect(s.keys).toBe(0);
  expect(s.pickups.map(k=>k.type)).toEqual(["key"]);
  expect(s.pickups[0].y+s.pickups[0].h).toBe(GROUND*U);
  s.p.x = 100*U;
  run(s,5);
  expect([s.keys,s.keysFound,s.pickups.length]).toEqual([1,1,0]);
  for (const cost of [0,-1,0.5,NaN,"1",2]) expect(spendKey(s,cost)).toBe(false);
  expect(spendKey(s)).toBe(true);
  expect(spendKey(s)).toBe(false);
  expect([s.keys,s.keysSpent]).toEqual([0,1]);
});

test("all lockers reject insufficient funds, invalid orders and duplicate settlement", () => {
  for (const [index, item] of LOCKERS.entries()) {
    const s = fixture(), n = index+1;
    s.hp = 6;
    give(s,"key",item.cost-1);
    expect(transaction(s,n)).toBe(false);
    openArmoury(s,0);
    const before = JSON.stringify(s);
    for (const bad of [n,0,-2,"1",Infinity,NaN,0.25,LOCKERS.length+1]) {
      expect(transaction(s,bad)).toBe(false);
    }
    expect(JSON.stringify(s)).toBe(before);
    transaction(s,-1);
    give(s,"key",item.cost+1);
    openArmoury(s,0);
    expect(unavailable(s,n)).toBe("");
    expect(transaction(s,n)).toBe(true);
    const paid = JSON.stringify(s);
    expect(transaction(s,n)).toBe(false);
    expect(JSON.stringify(s)).toBe(paid);
    transaction(s,-1);
    openArmoury(s,0);
    expect(unavailable(s,n)).toBe("Sold");
    expect(transaction(s,n)).toBe(false);
    expect([s.keys,s.keysSpent]).toEqual([item.cost,item.cost]);
  }
});

test("one primary per store, persistent Core and full inventory refuse wasteful spending", () => {
  const s = fixture();
  give(s,"key",12);
  openArmoury(s,0);
  expect(transaction(s,order("health"))).toBe(false);
  expect(transaction(s,order("core"))).toBe(true);
  expect(transaction(s,order("arc"))).toBe(true);
  expect(transaction(s,order("prism"))).toBe(false);
  expect(transaction(s,order("ammo"))).toBe(true);
  transaction(s,-1);
  resetCombat(s);
  openArmoury(s,1);
  expect(transaction(s,order("ammo"))).toBe(false);
  expect(transaction(s,order("core"))).toBe(false);
  expect(transaction(s,order("prism"))).toBe(true);
  expect([s.gun,s.upgrade,s.keys,s.keysSpent]).toEqual(["prism",1,4,8]);
});

test("five special primaries consume one round per volley and finish cooldown before Pulse", () => {
  for (const id of ["prism","arc","rapid","thermal","burst"]) {
    const s = fixture();
    buy(s,id);
    const {interval,capacity} = WEAPONS[id];
    const ticks = [], start = s.tick;
    for (let n=0; n<=interval*capacity; n++) {
      s.p.crouch = n%2 === 0;
      s.p.ax = n%3 ? 1 : -1;
      run(s,1,B.fire);
      if (s.lastShot === s.tick) ticks.push(s.tick-start);
      if (n===0) expect(s.bullets.length).toBe(id==="prism" ? 3 : 1);
    }
    expect(ticks).toEqual(Array.from({length:capacity+1},(_,i)=>1+i*interval));
    expect([s.gun,s.ammo,s.special]).toEqual(["pulse",0,id]);
    give(s,"ammo");
    expect([s.gun,s.ammo]).toEqual([id,capacity/2]);
  }
});

test("held primary and secondary run independent clocks, bounded refills preserve cooldown", () => {
  const s = fixture();
  const both = B.fire | B.secondary;
  run(s,91,both);
  expect([s.shots,s.lastShot,s.secondaryShots,s.lastSecondary,s.charges]).toEqual([16,91,3,61,0]);
  give(s,"ammo");
  run(s,1,both);
  expect([s.shots,s.secondaryShots,s.lastSecondary,s.charges]).toEqual([16,4,93,2]);
  buy(s,"rapid");
  run(s,1,B.fire);
  give(s,"ammo");
  run(s,1,B.fire);
  expect(s.ammo).toBe(90);
  run(s,1,B.fire);
  expect(s.ammo).toBe(89);
  expect(s.charges).toBe(5);
});

test("Cinder stops at short range, whereas Arc and Echo pierce each target once", () => {
  for (const [id,action] of [["thermal",B.fire],["arc",B.fire],["echo",B.secondary]]) {
    const s = fixture();
    buy(s,id);
    s.enemies = [actor(90), actor(109), actor(180)];
    run(s,1,action);
    run(s,60);
    const hp = 10-WEAPONS[id].damage;
    expect(s.enemies.map(e=>e.hp)).toEqual([hp,hp,id==="thermal" ? 10 : hp]);
    expect(s.bullets.length).toBe(0);
  }
});

test("Comet applies a single area hit, respecting shielded and inactive encounters", () => {
  const s = fixture();
  buy(s,"burst");
  s.crates = [{...actor(90,2),drop:"ammo"}];
  s.enemies = [actor(100),actor(150),{...actor(110),gate:true,active:false},
    {...actor(112),shielded:true}];
  run(s,1,B.fire);
  run(s,7);
  expect(s.enemies.map(e=>e.hp)).toEqual([4,10,10,10]);
  expect([s.hits,s.blasts.length,s.pickups[0].type]).toEqual([2,1,"ammo"]);
  run(s,12);
  expect(s.blasts.length).toBe(0);
});

test("shop clock freezes protection, boost lasts exactly twelve seconds and doubles Core", () => {
  const s = fixture();
  give(s,"key",5);
  openArmoury(s,0);
  for (const id of ["core","shield","boost"]) transaction(s,order(id));
  combat(s,{held:B.fire,pressed:B.secondary});
  expect([s.shots,s.secondaryShots,s.shield,s.boost]).toEqual([0,0,480,720]);
  transaction(s,-1);
  run(s,SHIELD_TICKS-1);
  expect(s.shield).toBe(1);
  run(s,BOOST_TICKS-SHIELD_TICKS);
  expect([s.shield,s.boost]).toEqual([0,1]);
  run(s,1,B.fire);
  expect([s.boost,s.bullets[0].damage]).toEqual([0,4]);
  run(s,6,B.fire);
  expect(s.bullets.map(b=>b.damage)).toEqual([4,2]);
});
