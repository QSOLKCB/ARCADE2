import {test, expect} from "bun:test";
import {B, U, create, load, step} from "../breach/sim.js";

// Constructed positions isolate transactions. These tests make no claim about
// reaching a room. The independent book starts with the published endowment
// and two packets of each type per campaign deck. It never reads s.ledger.
const stock = () => ({ammo:12,cells:0,decks:0,spent:[0,0],retired:[0,0]});
const packet = {ammo:12,cell:1};
function newDeck(book) {
  if (book.decks) {
    book.retired[0]+=book.floor.ammo;
    book.retired[1]+=book.floor.cell;
  }
  book.decks++;
  book.floor={ammo:24,cell:2};
}
function deposit(book,kind) {
  book.floor[kind]-=packet[kind];
  book[kind==="cell"?"cells":"ammo"]+=packet[kind];
}
function spend(book,key) {
  book[key]--;
  book.spent[key==="ammo"?0:1]++;
}
function reconcile(s,book) {
  for (const [index,key,kind,cap] of [[0,"ammo","ammo",48],[1,"cells","cell",3]]) {
    const generated=key==="ammo" ? 12+24*book.decks : 2*book.decks;
    const spent=book.spent[index], discarded=book.retired[index];
    const floor=s.items.filter(a=>a.kind===kind && !a.taken).reduce((n,a)=>n+a.amount,0);
    expect({
      floor, wallet:s.p[key], ledger:s.ledger[key],
      bounded:Number.isSafeInteger(s.p[key]) && s.p[key]>=0 && s.p[key]<=cap,
      total:floor+s.p[key]+s.ledger[key].spent+s.ledger[key].discarded
    }).toEqual({
      floor:book.floor[kind], wallet:book[key], ledger:{generated,spent,discarded},
      bounded:true, total:generated
    });
  }
}
const tick=(s,pressed=0,held=pressed)=>step(s,{x:0,y:0,ax:0,ay:0,pressed,held});
function stand(s,kind,index=0) {
  const a=s.items.filter(i=>i.kind===kind)[index];
  s.p.x=a.x+(a.w-s.p.w)/2;
  s.p.y=a.y+(a.h-s.p.h)/2;
  return a;
}

test("deck retirement counts untouched packets once, including packets refused at capacity",()=>{
  const s=create(), book=stock(), ids=new Set();
  for (let deck=0;deck<6;deck++) {
    if (deck) load(s,deck);
    newDeck(book);
    for (const a of s.items) {
      expect(typeof a.id).toBe("string");
      expect(ids.has(a.id)).toBe(false);
      ids.add(a.id);
    }
    expect(s.p.card).toBe(false);
    reconcile(s,book);
    for (const kind of ["ammo","cell"]) {
      const a=stand(s,kind);
      tick(s);
      if (deck<3) deposit(book,kind);
      expect(a.taken).toBe(deck<3);
      tick(s);
      reconcile(s,book);
    }
    stand(s,"card");
    tick(s);
    expect(s.p.card).toBe(true);
  }
  expect([s.p.ammo,s.p.cells,book.retired]).toEqual([48,3,[84,7]]);
});

test("a refused packet stays whole until the entire quantity fits",()=>{
  const s=create(), book=stock();
  for (let deck=0;deck<2;deck++) {
    if (deck) load(s,deck);
    newDeck(book);
    for (let i=0;i<2-deck;i++) {
      stand(s,"ammo",i);
      tick(s);
      deposit(book,"ammo");
    }
  }
  reconcile(s,book);
  tick(s,B.swap);
  expect(s.p.weapon).toBe("prism");
  tick(s,B.fire);
  spend(book,"ammo");
  const a=stand(s,"ammo",1);
  tick(s);
  expect(a.taken).toBe(false);
  reconcile(s,book);
  // Interaction precedes combat. The last debit creates enough space on
  // tick 77, so collection is first eligible on the next observation.
  for (let i=2;i<=77;i++) {
    tick(s,i===2?B.fire:0,B.fire);
    if (i%7===0) spend(book,"ammo");
    reconcile(s,book);
  }
  expect([a.taken,s.p.ammo]).toEqual([false,36]);
  tick(s);
  deposit(book,"ammo");
  expect(a.taken).toBe(true);
  expect(s.p.ammo).toBe(48);
  reconcile(s,book);
});

test("Prism spends one unit per volley, defaults to Spark at zero, and never borrows stock",()=>{
  const s=create(), book=stock();
  newDeck(book);
  tick(s,B.swap);
  let shots=0, pulses=0;
  for (let i=0;i<480;i++) {
    tick(s,i===0?B.fire:0,B.fire);
    if (i%7===0) {
      shots++;
      pulses+=book.ammo?3:1;
      if (book.ammo) spend(book,"ammo");
    }
    expect([s.shots,s.serial]).toEqual([shots,pulses]);
    reconcile(s,book);
  }
  expect([s.p.weapon,s.p.ammo,book.spent[0]]).toEqual(["spark",0,12]);
  expect(s.shots).toBeGreaterThan(12);
  tick(s,B.swap);
  expect(s.p.weapon).toBe("spark");
});

test("purchases require an eligible edge and settle once per station",()=>{
  const s=create(), book=stock();
  newDeck(book);
  const bench=stand(s,"bench");
  tick(s,B.use);
  expect([bench.taken,s.p.upgrade]).toEqual([false,false]);
  for (let i=0;i<2;i++) {
    stand(s,"cell",i);
    tick(s);
    deposit(book,"cell");
  }
  stand(s,"bench");
  tick(s,0,B.use);
  expect(bench.taken).toBe(false);
  tick(s);
  tick(s,B.use);
  spend(book,"cells");
  expect([bench.taken,s.p.upgrade]).toEqual([true,true]);
  for (let i=0;i<4;i++) tick(s,i%2?B.use:0);
  reconcile(s,book);
  const repair=stand(s,"repair");
  tick(s,B.use);
  expect(repair.taken).toBe(false);
  reconcile(s,book);
  s.p.hp=28;
  tick(s,0,B.use);
  expect(s.p.hp).toBe(28);
  tick(s);
  tick(s,B.use);
  spend(book,"cells");
  expect([repair.taken,s.p.hp]).toEqual([true,73]);
  tick(s);
  tick(s,B.use);
  expect(s.p.hp).toBe(73);
  reconcile(s,book);
});

test("a same-tick credit and purchase leave no ghost cell on either endpoint",()=>{
  const s=create(), book=stock();
  newDeck(book);
  const cell=stand(s,"cell"), bench=stand(s,"bench");
  cell.room=bench.room;
  cell.x=s.p.x;
  cell.y=s.p.y;
  tick(s,B.use);
  deposit(book,"cell");
  spend(book,"cells");
  expect([cell.taken,bench.taken,s.p.upgrade]).toEqual([true,true,true]);
  expect(s.events.filter(v=>v==="pickup"||v==="use")).toEqual(["pickup","use"]);
  tick(s);
  tick(s,B.use);
  reconcile(s,book);
  load(s,1);
  newDeck(book);
  reconcile(s,book);
  stand(s,"cell");
  tick(s);
  deposit(book,"cell");
  const other=stand(s,"bench");
  tick(s,B.use);
  expect([other.taken,s.p.upgrade]).toEqual([false,true]);
  reconcile(s,book);
});

test("a full health refusal is retryable, successful care and discoveries are one-shot",()=>{
  const s=create();
  const med=stand(s,"med");
  tick(s);
  expect(med.taken).toBe(false);
  s.p.hp=83;
  tick(s);
  expect([s.p.hp,med.taken]).toEqual([100,true]);
  s.p.hp=63;
  tick(s);
  expect(s.p.hp).toBe(63);
  for (const kind of ["card","shield","log","log"]) {
    const a=stand(s,kind,kind==="log"?s.secrets:0);
    tick(s);
    expect(a.taken).toBe(true);
    const once=[s.p.card,s.p.shield,s.secrets,s.score];
    tick(s);
    expect([s.p.card,s.p.shield,s.secrets,s.score]).toEqual(once);
  }
  expect(s.p.card).toBe(true);
  expect(s.p.shield).toBeGreaterThan(0);
  expect(s.secrets).toBe(2);
});

test("holding Use through clearance never spends a stale denial on a newly eligible relay",()=>{
  const s=create(), relay=stand(s,"relay");
  const room=s.encounters.find(a=>a.room===relay.room);
  tick(s,B.use|B.fire);
  expect(s.events).toContain("deny");
  for (let t=0;t<1500 && !room.settled;t++) tick(s,0,B.use|B.fire);
  expect(room.settled).toBe(1);
  // Repeated edge reports while held and an ordinary held frame are inert.
  tick(s,B.use);
  tick(s,0,B.use);
  expect([s.relayCount,relay.taken]).toEqual([0,false]);
  const score=s.score;
  tick(s);
  tick(s,B.use);
  tick(s);
  tick(s,B.use);
  expect([s.relayCount,relay.taken,s.score-score]).toEqual([1,true,200]);
});

test("Practice wrap starts fresh mission identities without duplicating past log credit",()=>{
  const s=create("adaptive","practice"), book=stock(), ids=new Set();
  for (let visit=0;visit<13;visit++) {
    newDeck(book);
    expect(s.level).toBe(visit%6);
    expect(s.secrets).toBe(2*(visit%6));
    expect(s.score).toBe(500*s.secrets);
    for (const a of [...s.items,...s.encounters]) {
      if (ids.has(a.id)) throw Error("reused Practice identity "+a.id);
      ids.add(a.id);
    }
    for (const index of [0,1]) {
      stand(s,"log",index);
      tick(s);
    }
    expect(s.secrets).toBe(2*(visit%6+1));
    reconcile(s,book);
    if (visit<12) {
      tick(s,B.next);
      tick(s,0,B.next);
      tick(s);
    }
  }
  expect(s.assists).toBe(12);
});

// Hold the other vault prerequisites true to isolate each task's gate.
function field(deck) {
  const s=create();
  load(s,deck);
  s.p.card=true;
  s.relayCount=2;
  tick(s);
  return s;
}
function vault(s,open) {
  const gates=s.doors.filter(d=>d.vault);
  expect(gates.length>0 && gates.every(d=>d.open===open)).toBe(true);
}

test("purging requires 45 consecutive in-range ticks per vent and retires only its discharge",()=>{
  const s=field(1), vent=stand(s,"task");
  const arcs=()=>s.hazards.map(h=>h.room).sort().join("");
  for (let i=0;i<44;i++) tick(s,i===0?B.use:0,B.use);
  expect([vent.hold,vent.taken,arcs()]).toEqual([44,false,"BF"]);
  tick(s);
  expect(vent.hold).toBe(0);
  tick(s,B.use);
  const other=stand(s,"task",1);
  tick(s,0,B.use);
  expect([vent.hold,other.hold]).toEqual([0,1]);
  for (let i=0;i<44;i++) tick(s,0,B.use);
  expect([other.taken,arcs(),s.score]).toEqual([true,"B",150]);
  vault(s,false);
  stand(s,"task");
  for (let i=0;i<46;i++) tick(s,0,B.use);
  expect([vent.taken,arcs(),s.score]).toEqual([true,"",300]);
  vault(s,true);
});

test("the grid and archive transfer one permission in order and require a fresh edge",()=>{
  for (const [deck,order] of [[2,["FUSE","GRID"]],[4,["03","17","00"]]]) {
    const s=field(deck);
    const hazards=s.hazards.length;
    for (let i=0;i<order.length;i++) {
      vault(s,false);
      if (i+1<order.length) {
        const locked=stand(s,"task",i+1);
        tick(s,B.use);
        expect(s.events).toContain("deny");
        expect(locked.taken).toBe(false);
        tick(s);
      }
      const a=stand(s,"task",i);
      expect([a.label,a.enabled]).toEqual([order[i],true]);
      tick(s,B.use);
      expect([a.taken,s.score]).toEqual([true,150*(i+1)]);
      if (i+1<order.length) {
        const next=stand(s,"task",i+1);
        tick(s,B.use);
        expect([next.enabled,next.taken,s.hazards.length]).toEqual([true,false,hazards]);
      }
      tick(s);
    }
    vault(s,true);
    expect(s.hazards.length).toBe(deck===2?0:hazards);
  }
});

test("each nest absorbs 35 points, settles one reward and releases its gate claim",()=>{
  const s=field(3);
  s.p.upgrade=true; // Seven points per amplified Spark.
  for (const i of [0,1,2]) {
    vault(s,false);
    const a=stand(s,"task",i);
    s.p.x-=35*U;
    tick(s,B.use);
    expect([a.label,a.hp,a.taken]).toEqual(["NEST",35,false]);
    for (let t=0;t<26;t++) tick(s,t?0:B.fire,B.fire);
    expect([a.hp,a.taken]).toEqual([7,false]);
    for (let t=0;t<18;t++) tick(s,0,B.fire);
    expect([a.hp,a.taken,s.score]).toEqual([0,true,150*(i+1)]);
    for (let t=0;t<7;t++) tick(s);
  }
  vault(s,true);
});

test("Warden phase boundaries admit one hit, block the rest and require the matching coil",()=>{
  const s=field(5);
  vault(s,true);
  const dawn=stand(s,"task");
  tick(s,B.use);
  expect(s.events).toContain("deny");
  expect(dawn.taken).toBe(false);
  for (let t=0;t<300 && !s.enemies.some(a=>a.kind==="warden");t++) tick(s);
  const boss=s.enemies.find(a=>a.kind==="warden");
  expect(boss.hp).toBe(220);
  // Force multiple arrivals in one tick. The threshold must apply immediately,
  // before the next pulse in that batch, even when the first overshoots it.
  function batch() {
    s.bolts=[1,2,3].map(n=>({
      id:"fixture"+s.tick+"-"+n,x:boss.x+boss.w/2,y:boss.y+boss.h/2,w:4*U,h:4*U,
      kind:"spark",hostile:false,vx:0,vy:0,life:1,power:7
    }));
    tick(s);
  }
  for (const [i,threshold,label] of [[0,145,"DAWN"],[1,70,"DUSK"]]) {
    const hits=s.hits;
    boss.hp=threshold+(i?3:7);
    batch();
    expect([s.hits,boss.hp,boss.protected,boss.phase]).toEqual([hits+1,threshold,true,2+i]);
    expect(s.events.filter(e=>e==="warning")).toHaveLength(1);
    stand(s,"task",1-i);
    tick(s,B.use);
    batch();
    expect([s.hits,boss.hp,boss.protected]).toEqual([hits+1,threshold,true]);
    const coil=stand(s,"task",i);
    expect([coil.label,coil.enabled]).toEqual([label,true]);
    tick(s,B.use);
    expect([coil.taken,boss.protected,s.score]).toEqual([true,false,150*(i+1)]);
    tick(s);
    tick(s,B.use);
    expect(s.score).toBe(150*(i+1));
  }
  batch();
  expect(boss.hp).toBe(49);
});
