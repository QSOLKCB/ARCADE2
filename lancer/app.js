import {play} from "../iron/session.js";
import * as input from "./input.js";
import * as levels from "./levels.js";
import * as simulation from "./sim.js";
import * as records from "./records.js";
import {render} from "./render.js";
import {toggleSound,playing} from "./sound.js";
import {createObserver} from "./observer.js";
import {threat} from "./patterns.js";
import {experiment,drawExperiment} from "./reach.js";

const {SHIPS,DIFFICULTIES,PROFILES,LEVELS,U} = levels;
const total = LEVELS.length*2;
const $ = id=>document.getElementById(id);
const observer = createObserver();
const overlays = ["hitboxes","formations","trajectories","exclusions"];
let view,display,options,phases;
function write(id,text) {
  if ($(id).textContent!==text) $(id).textContent=text;
}

function readOptions() {
  const result = {profile:$("presentation").value,motion:Number($("motion").value)/100,
    shake:$("shake").checked,flashes:$("flashes").checked};
  for (const key of overlays) result[key]=view.category==="practice" && $(key).checked;
  return result;
}

function laboratory() {
  const enabled = view.category==="practice";
  const visible = enabled && $("path").checked;
  write("probeHint",enabled ?
    "Inspect this flight or test escape in a separate fixed encounter. Dots project the current velocity." :
    records.CATEGORIES.includes(view.category) ?
      "Race mode hides enemy plans, future paths and offscreen contacts. Switch to Practice to inspect them." :
      "Use Practice for geometry overlays and the escape experiment.");
  $("sample").hidden = !visible;
  $("delay").hidden = !visible;
  if (!visible) { write("reach",""); return; }
  const result = experiment(view.difficulty,Number($("reaction").value));
  write("ticks",result.reaction+" ticks");
  drawExperiment($("sample").getContext("2d"),result);
  write("reach","Artificial geometry only. The two locks cost 4, above Arcade’s budget of 3. "+
    "Focus, cardinal moves or idle. "+result.horizon+" ticks · "+result.count+" reachable states. "+
    (result.path?.length?"Yellow path, cyan finish.":"No escape under these rules."));
}

function metrics(s,dropped,pad) {
  const {p,boss,stats,bolts,enemies,reservations,formations} = s;
  const pressure = threat(s);
  const hostile = bolts.filter(b=>b.hostile).length;
  const audio = observer.audio(), pool = observer.visual.pool;
  // Even an enemy name or a cooldown could disclose an offscreen attack.
  // Keep detailed inspection and tactical overlays out of both races.
  const telemetry = records.CATEGORIES.includes(s.category) ? [] : [
    "PRESSURE "+pressure+" / "+s.budget+" · peak "+stats.peakThreat,
    "Bolts "+hostile+" hostile + "+(bolts.length-hostile)+" friendly · peak "+stats.peakBolts,
    "Reservations "+reservations.length+" · refused "+stats.refused,
    "Shortest warning "+(stats.minWarning?stats.minWarning+"t":"—"),
    "Spawn refusals "+stats.denied+" · cancelled "+stats.cancelled,
    ...reservations.map(r=>r.id+" ← "+r.owner+" "+r.kind+" ("+r.cost+") "+(r.left?"in "+r.left+"t":"active")),
    "",
    "BOSS "+(boss?boss.id+" · phase "+boss.phase+" · "+(boss.guard?"guard":"open"):"—"),
    "Phase changes "+stats.phases,
    ...phases,
    ...enemies.filter(a=>a.boss).map(a=>a.id+" "+a.kind+" "+a.hp+"/"+a.maxHp+" "+(a.guard?"guard":"open")),
    "",
    "CONTACTS "+enemies.length+" · spawns "+stats.spawns,
    ...enemies.map(a=>a.id+" · "+a.kind+" · "+a.state+" · rest "+a.rest+"t\n  "+a.reason),
    "",
    "FORMATIONS "+formations.length+" · offsets in 1/"+U+" px",
    ...formations.flatMap(f=>[f.id+" "+f.kind+" · "+f.state,
      ...enemies.filter(a=>a.formation===f.id).map(a=>"  "+a.id+" ("+a.ox+", "+a.oy+")")]),
    ""
  ];
  return [
    "lancer · schema 9 · "+s.rules,
    s.profile+" / "+s.category,
    "Tick "+s.tick+" · sector "+s.localTick,
    "Last SHA-256 "+($("receipt").textContent || "available on export"),
    "Hits "+s.hits+" · refused "+s.refused+" · damage "+stats.damage,
    "",
    ...telemetry,
    "PILOT "+p.hp+" / "+p.maxHp+" · ammo "+p.ammo,
    p.module.id+" · "+p.module.state+" · "+p.module.cd+"t",
    "Gravity "+s.gravity+" / "+U+" px per tick",
    "Pad "+(pad.armed?"armed":pad.connected?"neutral required":"none"),
    "Clock dropped "+dropped.toFixed(3)+" s",
    "Events "+s.eventCount+" · omitted "+s.omitted,
    "Particles "+pool.count+"/"+pool.capacity+" · dropped "+pool.dropped,
    "Audio "+audio.state+(audio.muted?" · muted":"")+" · voices "+audio.voices+"/"+audio.limit
  ].join("\n");
}

function present(s) {
  const survival = s.category==="survival";
  const stage = LEVELS[s.level];
  write("stage",survival ? "Survival · Wave "+s.wave : "0"+(s.level+1)+" / "+stage.name);
  write("target",survival ? SHIPS[s.ship].name : stage.title+(s.boss?" · Phase "+s.boss.phase:""));
  write("field",s.kills+" defeated · "+s.score+" points · "+s.stats.damage+" damage");
  const finish = s.ended==="won" ?
    (s.category==="rush"?"Boss Rush clear.":"Meridian clear · "+s.secrets+" / "+total+" cores.") :
    "Restart to try again.";
  write("objective",s.ended ? finish : s.objective);
  write("message",s.ended ? "" : s.message);
  if (s.assists && records.CATEGORIES.includes(s.category)) write("note","Assist requested · ineligible");
}

function paint(ctx,s,ghost) {
  display = [ctx,s,ghost];
  render(ctx,s,ghost,{...options,visual:observer.visual});
}
function refocus() {
  if (["Running","Verified replay"].includes($("status").textContent)) $("world").focus({preventScroll:true});
}
function padMenu(pad,P,start) { input.padMenu(pad,P,start,$); }

// The shared session selects a single replay profile. Translate the two
// visible selectors in both directions, including verified file imports.
for (const name of PROFILES) $("profile").add(new Option(name,name));
function showPlan(s) {
  $("ship").value=s.ship;
  $("difficulty").value=s.difficulty;
  const craft = SHIPS[s.ship], d = DIFFICULTIES[s.difficulty];
  write("spec",craft.hp+" HP · "+craft.power+" power · "+craft.speed/U+" px/tick");
  write("pressure","Budget "+d.budget+" · base "+d.speed/U+" px/tick · warning "+d.warning+"t · recovery "+d.recovery+"t");
  document.body.dataset.mode = s.category;
  $("competitive").hidden = !records.CATEGORIES.includes(s.category);
  $("report").hidden = !["practice","survival"].includes(s.category);
  document.querySelector(".splits").hidden = !$("report").hidden;
}

const extra = {
  padMenu,metrics,present,
  groups:{
    Fly:["up","left","down","right"], Fire:["fire"], Charge:["charge"], Missile:["missile"],
    Cycle:["swap"], Pod:["module"], Speed:["speed"], Focus:["precision"], Next:["next"], Pause:["pause"]
  },
  tips:{
    campaign:"Cross six sectors and defeat their guardians. Hold Fire as you fly.",
    practice:"Practice with automatic repairs. Next advances one sector. Inspect the flight in the observatory.",
    survival:"Survive the formations. Score as many points as possible.",
    rush:"Fight all six guardians in sequence. No personal bests.",
    any:"Finish in one life. Cores are optional. A Practice command voids the record.",
    100:"Collect all twelve cores in one life. A Practice command voids the record."
  },
  missed:s=>s.assists ? "Assist requested · ineligible" : "Missing cores · "+s.secrets+"/"+total,
  onReset(s) {
    view = simulation.snapshot(s);
    display = null;
    phases = [];
    showPlan(view);
    options = readOptions();
    observer.reset(view,options);
    laboratory();
  }
};
function step(s,frame) {
  simulation.step(s,frame);
  view = simulation.snapshot(s);
  observer.tick(view,options);
  for (const e of view.events) if (e.type==="phase") {
    phases.push("#"+e.id+" @"+e.tick+" · "+e.source+" → "+e.amount);
    if (phases.length>4) phases.shift();
  }
}

if (matchMedia("(prefers-reduced-motion: reduce)").matches) $("motion").value = "0";
play({
  simulation:{...simulation,step,snapshot:()=>view},input,levels,records,lab:"lancer",extra,
  presentation:{render:paint},sound:{toggleSound,effects:()=>{},playing}
});
for (const id of ["ship","difficulty"]) {
  $(id).onfocus = $("profile").onfocus;
  $(id).onchange = ()=>{
    $("profile").value = $("ship").value+"-"+$("difficulty").value+"-meridian";
    $("profile").dispatchEvent(new Event("change"));
  };
}
for (const id of ["presentation","flashes","shake","motion",...overlays]) {
  $(id).addEventListener("input",()=>{
    options = readOptions();
    if (display) paint(...display);
  });
  $(id).addEventListener("change",refocus);
}
$("reaction").oninput = ()=>write("ticks",$("reaction").value+" ticks");
$("reaction").onchange = laboratory;
$("path").onchange = ()=>{ laboratory(); refocus(); };
$("lab").addEventListener("toggle",refocus);
$("manual").addEventListener("toggle",()=>{
  if ($("manual").open && ["Running","Verified replay"].includes($("status").textContent)) $("start").click();
});
