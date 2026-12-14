// The pilot can read positions and indicators. Its only write to the world is
// one keyboard-equivalent sample per tick. Replay checks need none of its logic.
import {create,step,snapshot,B,U} from "../kinetic/sim.js";
import {makeRecording,verifyReplay,newTiming,observe} from "../kinetic/records.js";

export function route(category="campaign") {
  const s=create("operator",category), inputs=[];
  const full=category==="100" || category==="challenge";
  let held=0, level=0;
  const x=()=>s.p.x/U, foot=()=>(s.p.y+s.p.h)/U;
  const part=id=>s.machines.find(m=>m.id===id);
  function check(ok,task) {
    if (!ok) throw Error([task,"stage",level+1,s.tick,x(),foot(),s.p.support,
      s.crates.map(b=>[b.x/U,b.y/U]),snapshot(s).objective,s.transitions].join(" "));
  }
  function send(dir=0,keys=0) {
    check(s.level===level && !s.ended && !s.deaths,"unexpected transition");
    const i={x:dir,held:keys,pressed:keys&~held};
    inputs.push(i); step(s,i); held=keys;
  }
  function wait(done,n=360) {
    while (!done() && n-->0) send();
    check(done(),"wait");
  }
  function seek(goal,jump=false,run=jump) {
    const start=s.tick;
    for (let n=0;n<330;n++) {
      const dx=goal-x(), v=s.p.vx/U;
      if ((!jump || s.tick>start+6) && Math.abs(dx)<4 && Math.abs(v)<1.2 && s.p.grounded) {
        send(); return;
      }
      const lead=v*Math.abs(v)*(s.p.grounded?0.72:1.4);
      const dir=Math.abs(dx-lead)<1?0:Math.sign(dx-lead);
      send(dir,(jump?B.jump:0)|(run?B.run:0));
    }
    check(false,"seek "+goal);
  }
  function use(goal,jump=false) {
    seek(goal,jump);
    check(snapshot(s).prompt,"operate "+goal);
    send(0,B.use); send();
  }
  function finish() {
    if (full) check(s.blueprint.taken,"blueprint");
    for (let n=0;n<200 && !s.ended && level===s.level;n++) send(1,B.run);
    check(s.ended==="won" || s.level===level+1,"exit");
    level++;
  }
  function dash(goal) {
    for (let n=0;n<200 && x()<goal;n++) send(1,B.run);
    check(x()>=goal,"dash "+goal);
  }
  function safe(id) {
    wait(()=>!part(id).on && !part(id).warning && s.localTick%180<110);
  }
  function launch(start,goal) {
    if (x()<start) seek(start);
    for (let n=0;n<60 && s.p.vy>=0 && x()<start+70;n++) send(1);
    check(s.p.vy<0,"coil");
    seek(goal,false,true);
  }
  function lift(start,id,goal) {
    if (x()<start) seek(start);
    wait(()=>foot()<142 && s.p.support===id);
    seek(goal,true,true);
  }

  if (category==="challenge") {
    use(77); use(170); lift(269,"hoist",395); use(425);
    seek(313,true); use(169); use(575); finish();
    use(82); wait(()=>part("first").on);
    for (let n=0;n<20;n++) send();
    use(82); wait(()=>part("second").on);
    seek(232,true); seek(243,true); seek(339,true); seek(301,true);
    seek(514,true); seek(728); seek(871,true); finish();
    check(s.ended==="won","finish challenge");
    return inputs;
  }

  // Garden: hold the plate, climb the terraces, then power the vine.
  seek(290); seek(371,true); seek(490,true); use(605,true);
  if (full) { seek(443,true,true); seek(617,false,true); }
  use(825); use(962,true); lift(1085,"vine",1200);
  seek(1323,true,true); finish();

  // Conveyor: reverse the feeder, float to dispatch, then follow the cargo.
  use(100); wait(()=>part("freight").on); seek(220,true);
  if (full) { seek(313); seek(387,true,true); seek(295,true,true); seek(194,true,true); }
  seek(382); seek(512,true,true); use(644); use(764);
  dash(809); wait(()=>foot()<127); seek(722,false,true); use(692);
  wait(()=>part("dock").on); seek(997,false,true); seek(1140,true,true);
  dash(1378); safe("live1442"); finish();

  // Gravity: drop the weight before boarding the counterbalanced scale.
  launch(118,281); use(282);
  if (full) { seek(350); seek(447,true,true); }
  wait(()=>part("weight").on);
  seek(550); seek(669,true,true); wait(()=>foot()<130);
  seek(810,true,true); seek(956); seek(1080,true,true);
  dash(1189); launch(1194,1330); seek(1443,true,true); finish();

  // Archive: drain from above and cross back over the sinking box.
  dash(190);
  wait(()=>foot()<147);
  if (full) { seek(188,true); dash(325); wait(()=>foot()<148); }
  else { dash(342); }
  use(437,true);
  dash(815); wait(()=>foot()<139); use(927,true);
  seek(833); seek(692,true); seek(929); seek(1009,true);
  use(1079); use(1153); lift(1160,"float",1261);
  use(1352,true); finish();

  // Labyrinth: reuse the magnetic cell to charge and release the gate.
  use(96); use(221); wait(()=>part("iron").on); use(221);
  seek(356,true,true); seek(467); seek(594,true,true); seek(674,true);
  use(814,true);
  if (full) seek(766,true);
  use(811); seek(1046); seek(1161,true,true); use(1213);
  use(1283); seek(1350,true); use(1237,true,true); use(1420);
  seek(1491); safe("live1542"); finish();

  // Core: take the cell across the shaft. Time the piston and final arc.
  use(112,true); wait(()=>part("brake").on); seek(294);
  use(466,true);
  seek(511); wait(()=>part("span").x/U<605 && part("span").dx>0);
  seek(623,true); wait(()=>x()>773);
  seek(939,true,true); use(955);
  seek(1091); wait(()=>part("ram").y/U>201);
  seek(1154,true); wait(()=>foot()<156);
  seek(1279,true,true);
  if (full) { seek(1195,true,true); seek(1284); }
  use(1291); seek(1438); seek(1548,true,true); dash(1614);
  launch(1610,1737); safe("live1788"); finish();
  check(s.ended==="won","finish");
  return inputs;
}

if (import.meta.main) {
  const s=create("operator",process.argv[2]), inputs=route(s.category), timing=newTiming();
  for (const i of inputs) {
    const {tick,level}=s;
    step(s,i);
    observe(timing,s,level,tick);
  }
  const file=await makeRecording(s,inputs);
  await verifyReplay(file);
  console.error(s.category,s.tick,JSON.stringify(timing.splits),s.secrets,s.deaths,s.transfers,file.digest);
  console.log(JSON.stringify(file));
}
