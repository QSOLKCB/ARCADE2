import {play} from "../iron/session.js";
import * as input from "./input.js";
import * as levels from "./levels.js";
import * as simulation from "./sim.js";
import * as records from "./records.js";
import {playerCenter,render} from "./render.js";
import {toggleSound,playing} from "./sound.js";
import {createObserver} from "./observer.js";

const $ = id => document.getElementById(id);
const {LEVELS} = levels;
const total = LEVELS.length*2;
const observer = createObserver();
let view, display, lastDraw, drawMs, interval, options, duplicates;

function write(id,text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}

function readOptions() {
  return {profile:$("presentation").value,shake:$("shake").checked,flashes:$("flashes").checked,
    motion:Number($("motion").value)/100,speed:Number($("speed").value)/100};
}

function metrics(s,dropped,pad) {
  const {pool,animation,camera} = observer.visual;
  const audio = observer.audio();
  const rows = Object.entries(observer.delivery.stats);
  const recent = observer.lastBatch.slice(-6).map(e=>
    "#"+e.id+" @"+e.tick+" "+e.type+" "+e.kind+(e.amount?" "+e.amount:""));
  return [
    "tempest · schema 8 · "+s.rules,
    s.profile+" / "+s.category,
    "Tick "+s.tick+" · stage "+s.localTick,
    "SHA-256 "+($("receipt").textContent || "available on export"),
    "",
    "AUTHORITY",
    "Events "+s.eventCount+" · omitted "+s.omitted,
    "Hits "+s.hits+" · destroyed "+s.destroyed,
    ...recent,
    "",
    "DELIVERY · accepted / suppressed",
    ...rows.map(([name,row])=>name.padEnd(10)+row.accepted+" / "+row.suppressed),
    "Probe batch "+observer.lastBatch.length+" · new "+duplicates,
    "",
    "IMPACT · "+options.profile,
    "Particles "+pool.count+" / "+pool.capacity,
    "Peak "+pool.peak+" · dropped "+pool.dropped,
    "Pose "+animation.name+" · "+options.speed.toFixed(1)+"×",
    "Camera impulse "+camera.impulse.toFixed(2)+" px",
    "Audio "+audio.state+(audio.muted?" · muted":""),
    "Voices "+audio.voices+" / "+audio.limit+" · peak "+audio.peak,
    "Refused "+audio.refused+" · stolen "+audio.stolen,
    "Skipped "+audio.skipped,
    "",
    "Draw submission "+drawMs.toFixed(2)+" ms",
    "Draw interval "+(interval===null?"—":interval.toFixed(2)+" ms"),
    "Clock dropped "+dropped.toFixed(3)+" s",
    "Pad "+(pad.armed?"armed":pad.connected?"neutral required":"none")
  ].join("\n");
}

function present(s) {
  const survival = s.category === "survival";
  write("stage",survival ? "Survival" : "0"+(s.level+1)+" / "+LEVELS[s.level].name);
  write("target",survival ? s.kills+" defeated" : "Boss / "+LEVELS[s.level].title);
  write("field",s.kills+" defeated · "+s.destroyed+" destroyed");
  const finish = s.ended==="won" ? "Tempest cleared · "+s.secrets+"/"+total+" cores recovered." :
    (survival?"Wave "+s.wave+" · ":"")+"Restart to try again.";
  write("objective",s.ended ? finish : s.objective);
  write("message",s.ended ? "" : s.message);
  $("repeat").disabled = !observer.lastBatch.length;
  if (s.assists && records.CATEGORIES.includes(s.category)) write("note","Assist requested · ineligible");
}

function paint(ctx,s,ghost) {
  display = [ctx,s,ghost];
  const start = performance.now();
  render(ctx,s,ghost,{visual:observer.visual,...options});
  drawMs = performance.now()-start;
  interval = lastDraw===null ? null : start-lastDraw;
  lastDraw = start;
}

function refocus() {
  if (["Running","Verified replay"].includes($("status").textContent)) $("world").focus({preventScroll:true});
}

if (matchMedia("(prefers-reduced-motion: reduce)").matches) $("motion").value = "0";
for (const id of ["presentation","flashes","shake","speed","motion"]) {
  $(id).addEventListener("input",()=>{
    options = readOptions();
    if (display) paint(...display);
  });
  $(id).addEventListener("change",refocus);
}
$("lab").addEventListener("toggle",refocus);
$("repeat").onclick = () => {
  duplicates = observer.repeat();
  refocus();
};
$("manual").addEventListener("toggle",()=>{
  if ($("manual").open && ["Running","Verified replay"].includes($("status").textContent)) $("start").click();
});

function padMenu(pad,P,start) {
  const d = pad.direction(.5);
  const vertical = Number(d.down)-Number(d.up), horizontal = Number(d.right)-Number(d.left);
  if (vertical || horizontal) {
    const menu = $(vertical?"runmode":"presentation");
    menu.selectedIndex = (menu.selectedIndex+menu.length+(vertical||horizontal)) % menu.length;
    menu.dispatchEvent(new Event("input"));
    menu.dispatchEvent(new Event("change"));
  } else if (pad.pressed(P.SOUTH)) start();
}

const extra = {
  padMenu,metrics,present,
  groups:{
    Move:["left","right"], Jump:["jump","leap"], Duck:["crouch"], Aim:["aimLeft","aimUp","aimDown","aimRight"],
    Fire:["fire"], Cycle:["swap"], Suit:["boost"], Dash:["dash"], Next:["next"], Pause:["pause"]
  },
  tips:{
    campaign:"Break through six stages with two spare lives. Hold Fire and aim with the arrows.",
    practice:"Try any stage with automatic repairs. Next advances the stage.",
    survival:"Hold the line against successive waves. One life, no personal bests.",
    any:"Clear all six stages in one life. Cores optional. A Practice command voids the record.",
    100:"Escape with all twelve cores in one life. A Practice command voids the record."
  },
  missed:s=>s.assists ? "Assist requested · ineligible" : "Missing cores · "+s.secrets+"/"+total,
  onReset(s) {
    document.body.dataset.mode = s.category;
    $("competitive").hidden = !records.CATEGORIES.includes(s.category);
    $("report").hidden = !["survival","practice"].includes(s.category);
    document.querySelector(".splits").hidden = !$("report").hidden;
    options = readOptions();
    lastDraw = display = null;
    duplicates = "—";
    view = simulation.snapshot(s);
    observer.reset(view,options);
  }
};

// The shared session may batch several ticks into one draw. Deliver each
// batch of confirmed events on its own tick, and retain only the most recent
// detached view. Verification uses the original simulation without observers.
function step(s,frame) {
  simulation.step(s,frame);
  view = simulation.snapshot(s);
  observer.tick(view,options);
}
play({
  simulation:{...simulation,step,snapshot:()=>view},input,levels,records,lab:"tempest",extra,
  presentation:{render:paint,playerCenter:()=>playerCenter(view,observer.visual)},
  sound:{toggleSound,effects:()=>{},playing(on) { lastDraw = null; playing(on); }}
});
