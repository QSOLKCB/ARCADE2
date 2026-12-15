import {Stage,drawIcon} from "./canvas.js";
import {LABS,MAX_BYTES,blank,canonical,compile,parseProject,sources,validate} from "./schema.js";
import {freshId,History} from "./history.js";
import {Library} from "./storage.js";
import {Transport} from "./transport.js";
import {MAX_REPLAY_BYTES,parseReplay,verify,compare} from "./replay.js";
import {examples} from "./examples.js";
import {$,element,action,field,icon,text,download,readFile,shortcuts} from "./ui.js";

globalThis.performance?.mark?.("arcade:entry");
const library=new Library();
let observedLaunch=false;
let doc,index,tool,selection,clipboard,tab="inspect",list="tools",snap=true;
let compiled,duration,diagnostics,comparison,reference,lastRun,verified;
let run,overlay=false,frameId,noticeTimer,unsaved=false;
let fileGeneration=0,recordingGeneration=0;
const room=()=>doc.project.levels[index];
const spec=()=>LABS[doc.project.lab];
const selected=()=>room().entities.filter(e=>selection.includes(e.id));
const pressed=(id,value)=>$(id).setAttribute("aria-pressed",String(value));
const title=s=>s[0].toUpperCase()+s.slice(1).replace(/[A-Z]/g,ch=>" "+ch.toLowerCase());

const stage=new Stage($("scene"),{
  select:ids=>select(ids),
  change:patches=>patch(patches),
  place:(type,x,y)=>commit("Placed "+type,()=>{
    selection=[doc.place(index,type,x,y)];
    tab="inspect";
    tool="select";
  }),
  status:value=>text("cursor",value),
  zoom:value=>text("zoom",value+"%")
});
function notify(message,error=false) {
  const modal=document.querySelector("dialog[open]");
  if (modal) {
    modal.querySelector(".error")?.remove();
    modal.append(element("p",message,"error"));
    return;
  }
  text("status",message);
  text("notice",message);
  $("notice").classList.toggle("error",error);
  $("notice").hidden=false;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{ $("notice").hidden=true; },error?5200:2300);
}
const fail=e=>notify(e.message,true);
function show(id) {
  if (run && !run.paused) pause();
  $(id).querySelector(".error")?.remove();
  $(id).showModal();
}
function saved(status,error=false) {
  text("saved",status);
  $("saved").classList.toggle("error",error);
}
function save(manual=false) {
  try {
    library.save(doc.project);
    saved("Saved locally");
    unsaved=false;
    if (manual) notify("Saved "+doc.project.name);
  } catch {
    unsaved=true;
    saved("Unsaved · export a copy",true);
    notify("Local save unavailable. Export your project before leaving.",true);
  }
}
const canLeave=()=>!unsaved || confirm("Local save failed. Leave this project without saving?");
window.addEventListener("beforeunload",e=>{
  if (unsaved) { e.preventDefault(); e.returnValue=true; }
});
function openProject(project,status,write=false) {
  const replacement=new History(project);
  if (!canLeave()) return;
  ++fileGeneration;
  stage.cancel();
  document.querySelector("dialog[open]")?.close();
  doc=replacement;
  unsaved=false;
  reference=clipboard=lastRun=null;
  index=0;
  tab="inspect";
  list="tools";
  selection=[];
  tool="select";
  saved(write?"Saving":status);
  refresh(status,write);
}

// Project results belong to one revision, even when an undo restores old bytes.
async function refresh(message,write=true) {
  const owner=doc,revision=owner.revision;
  const current=()=>owner===doc && owner.revision===revision;
  compiled=duration=verified=comparison=null;
  diagnostics=validate(owner.project);
  text("status",message);
  text("fingerprint","Compiling…");
  $("notice").hidden=true;
  index=Math.min(index,doc.project.levels.length-1);
  selection=selected().map(e=>e.id);
  renderEditor();
  if (write) save();
  const begin=performance.now();
  try {
    const result=await compile(owner.project);
    if (!current()) return;
    duration=performance.now()-begin;
    compiled=result;
    text("fingerprint","SHA-256 "+compiled.hash.slice(0,12));
    checks();
    locks();
    if (tab==="tune") renderPanel();
    if ($("research").open) observe();
  } catch (error) {
    if (!current()) return;
    text("fingerprint","Compile failed");
    fail(error);
  }
}
function commit(label,operation) {
  if (run) return;
  const revision=doc.revision,id=room().id;
  try {
    operation();
    if (doc.revision!==revision) {
      if (id!==doc.project.levels[index]?.id) { selection=[]; clipboard=null; }
      refresh(label);
    }
  } catch (error) {
    // Repaint from the last admitted state, including rejected field and drag previews.
    renderEditor();
    fail(error);
    $("checks").prepend(element("p","Rejected edit · "+error.message,"error"));
    $("checks").scrollTop=0;
  }
}
const edit=(label,change)=>commit(label,()=>doc.edit(label,change));
function patch(patches) {
  edit("Updated selection",p=>{
    for (const {id,...changes} of patches) {
      const e=p.levels[index].entities.find(e=>e.id===id);
      Object.assign(e,changes);
    }
  });
}
function copy() {
  clipboard=selected();
  locks();
  text("status","Copied "+clipboard.length+" objects");
}
function paste(items) {
  const distance=items.some(e=>e.type==="crate")?24:16;
  const dx=items.some(e=>e.x+e.w+distance+(e.type==="elevator"?0:e.range??0)>room().width)?-distance:distance;
  commit("Pasted selection",()=>{ selection=doc.paste(index,items,dx,0); tab="inspect"; tool="select"; });
}
function renderEditor() {
  const {name,levels}=doc.project;
  $("project").value=name;
  text("engine",spec().name);
  text("levelCount",levels.length);
  $("levels").replaceChildren(...levels.map((level,i)=>{
    const button=action("",()=>switchRoom(i));
    button.setAttribute("aria-pressed",i===index);
    button.title=level.name;
    button.dataset.level=level.id;
    button.append(element("small",String(i+1).padStart(2,"0")),element("strong",level.name));
    return button;
  }));
  text("mode","EDIT");
  text("sceneName",room().name);
  text("dimensions",room().width+" × "+room().height+" px");
  text("history","Undo "+doc.undoDepth+" · Redo "+doc.redoDepth);
  renderList();
  renderPanel();
  redraw();
  checks();
}
function locks() {
  $("play").disabled=!compiled;
  $("undo").disabled=!doc.undoDepth;
  $("redo").disabled=!doc.redoDepth;
  $("removeLevel").disabled=doc.project.levels.length===1;
  $("copyLevel").disabled=$("addLevel").disabled=doc.project.levels.length>=8;
  $("delete").disabled=$("copy").disabled=!selection.length;
  $("paste").disabled=!clipboard?.length;
}
function checks() {
  text("reportTitle","Validation");
  const results=$("checks");
  results.replaceChildren();
  const status=element("p");
  status.append(element("b",compiled?"✓ Compiled":"Checked"),spec().name+" · "+doc.project.levels.length+
    " levels · "+(diagnostics.length?diagnostics.length+" warnings":"No structural issues"));
  results.append(status);
  for (const d of diagnostics) {
    const label=[d.level,d.id,d.message].filter(Boolean).join(" · ");
    const button=action(label,()=>{
      switchRoom(doc.project.levels.findIndex(l=>l.id===d.level));
      if (d.id) { select([d.id]); stage.focus(d.id); }
    },"error");
    results.append(button);
  }
}
function switchRoom(i) {
  if (!doc.project.levels[i]) return;
  stage.cancel();
  if (i!==index) clipboard=null;
  index=i;
  verified=comparison=null;
  tool="select";
  tab="inspect";
  selection=[];
  renderEditor();
}
function redraw() {
  const level=room();
  locks();
  for (const key of ["select","pan"]) pressed(key,tool===key);
  pressed("snap",snap);
  text("summary",selection.length+" selected · "+level.entities.length+" objects");
  text("tip",tool==="select"?"Shift-click to select more. Drag a handle to resize.":tool==="pan"?
    "Drag to pan. Scroll to zoom. Press V to select.":"Click to place "+tool+". Hold Alt to bypass snapping.");
  stage.edit({project:doc.project,level,selection,tool,grid:+$("grid").value,snap});
}
function select(ids) {
  selection=ids;
  tab="inspect";
  renderPanel();
  renderList();
  redraw();
}
function setTool(value) {
  stage.cancel();
  tool=value;
  if (value!=="select" && value!=="pan") selection=[];
  select(selection);
}
function symbol(type) {
  const canvas=element("canvas");
  canvas.width=canvas.height=36;
  drawIcon(canvas,type,doc.project);
  return canvas;
}
function renderList() {
  const container=$("list"),palette=list==="tools";
  pressed("tools",palette);
  pressed("tree",!palette);
  container.classList.toggle("tiles",palette);
  const buttons=[];
  if (palette) {
    for (const type of Object.keys(spec().types)) {
      const unique=["spawn","exit","lift"].includes(type) && room().entities.find(e=>e.type===type);
      const button=action("",()=>{
        if (unique) { tool="select"; select([unique.id]); stage.focus(unique.id); }
        else setTool(tool===type?"select":type);
      },"tile");
      button.dataset.kind=type;
      button.title=unique?"Locate the existing "+type:"Place "+type;
      button.setAttribute("aria-pressed",type===tool);
      button.append(symbol(type),element("span",title(type)));
      buttons.push(button);
    }
  } else for (const e of room().entities) {
    const button=action("",event=>{
      tool="select";
      const ids=selection.includes(e.id)?selection.filter(id=>id!==e.id):[...selection,e.id];
      select(event.shiftKey?ids:[e.id]);
      if (!event.shiftKey) stage.focus(e.id);
    },"object");
    button.dataset.entity=e.id;
    button.title=title(e.type)+" · "+e.id;
    button.setAttribute("aria-pressed",selection.includes(e.id));
    button.append(symbol(e.type),element("span",e.id));
    buttons.push(button);
  }
  container.replaceChildren(...buttons);
}
const goals={
  sector:"Gather every key to unlock the exit. Secrets are optional.",
  kinetic:"Reach the exit. Power devices with switches, loaded plates and filled sockets."
};
const hints={
  spawn:"The player's starting hitbox. Move this marker to change the spawn.",
  solid:"Blocks movement on all sides. Drag the amber handles to resize.",
  secret:"Optional discovery. Pick it up before reaching the exit.",
  key:"Collect every key in the level to unlock the exit.",
  ladder:"Hold up or down to climb when touching the ladder.",
  robot:"Walks right and back along the marked path.",
  turret:"Fires at the player in range.",
  bridge:"A one-way platform that travels right and back.",
  elevator:"A one-way platform that travels up and back.",
  lift:"A one-way platform that travels right and back.",
  ledge:"Jump through the underside to land on top.",
  switch:"Press E nearby to toggle the output.",
  socket:"Press E with a cell to power connected devices. Press again to retrieve it.",
  plate:"Total supported weight must reach the load threshold.",
  cell:"Carry one cell with E. Drop with Q or install in a socket with E.",
  barrier:"Run into the barrier with enough speed to break through.",
  rotor:"Touching this rotating hazard ends the run."
};
const panel=$("panel");
const heading=value=>element("h2",value);
const note=value=>element("p",value);
const rule=()=>element("div","","rule");
function renderPanel() {
  const y=panel.scrollTop;
  panel.replaceChildren();
  for (const id of ["inspect","tune","art"]) pressed(id,tab===id);
  if (tab==="inspect") inspect();
  if (tab==="tune") tuning();
  if (tab==="art") art();
  panel.scrollTop=y;
}
function inspect() {
  const level=room(),lab=doc.project.lab;
  if (!selection.length) {
    const badges=element("div","","fields");
    badges.append(field("Width · px",level.width,width=>edit("Resized level",p=>{p.levels[index].width=width;}),{min:480,max:3072,id:"width"}),
      field("Height · px",level.height,null,{disabled:true}));
    panel.append(heading("Level properties"),
      field("Name",level.name,name=>edit("Renamed level",p=>{p.levels[index].name=name;}),{maxLength:48,id:"levelName"}),
      badges,rule(),heading("Objective"),note(goals[lab]),rule(),heading("Shortcuts"));
    const legend=element("div");
    shortcuts(legend,[["V / H","Select / Pan"],["Wheel","Zoom"],["0","Fit level"],["G","Snap"],["F5","Playtest"]]);
    panel.append(legend,action("All shortcuts",()=>show("shortcuts")));
    return;
  }
  const rows=selected();
  if (rows.length===1) {
    const e=rows[0],badge=element("div","","badge"),label=element("div");
    label.append(element("h3",title(e.type)),note(e.id));
    badge.append(symbol(e.type),label);
    const size=spec().types[e.type], fields=element("div","","fields");
    for (const [key,name] of Object.entries({x:"X",y:"Y",w:"Width",h:"Height",range:"Travel",load:"Load"})) {
      if (!(key in e)) continue;
      const disabled="wh".includes(key) && !size.resize.includes(key);
      const f=field(name+(key==="load"?"":" · px"),e[key],n=>patch([{id:e.id,[key]:n}]),{disabled});
      f.lastChild.dataset.field=key;
      fields.append(f);
    }
    panel.append(badge,rule(),heading("Transform"),fields);
    const hint=e.type==="exit"?goals[lab]:hints[e.type];
    if (hint) panel.append(note(hint));
    if (e.links) {
      const controls=level.entities.filter(m=>sources.includes(m.type));
      const links=element("div");
      for (const source of controls) {
        const line=element("label","","link"), checkbox=element("input");
        checkbox.type="checkbox";
        checkbox.checked=e.links.includes(source.id);
        checkbox.dataset.link=source.id;
        checkbox.onchange=()=>patch([{id:e.id,links:checkbox.checked?
          [...e.links,source.id]:e.links.filter(id=>id!==source.id)}]);
        line.append(checkbox,source.id+" · "+source.type);
        links.append(line);
      }
      panel.append(rule(),heading("Power inputs"),note("All linked sources must be on. "+
        (e.type==="door"?"A door needs at least one.":"Unlinked devices stay powered.")),links);
    }
    if (sources.includes(e.type)) {
      panel.append(rule(),heading("Connected devices"));
      const dependents=level.entities.filter(m=>m.links?.includes(e.id));
      if (!dependents.length) panel.append(note("Select a device to connect this source."));
      for (const d of dependents) panel.append(action(d.id,()=>{select([d.id]);stage.focus(d.id);}));
    }
  } else {
    panel.append(heading(selection.length+" selected"),note("Drag the group or use arrow keys. Each move is one undo step."));
  }
  const operations=element("div","","row");
  operations.append(action("Duplicate",()=>paste(rows)),action("Delete",()=>$("delete").click()));
  panel.append(rule(),operations,action("Level properties",()=>setTool("select")));
}
const presets={
  sector:{speed:400,acceleration:72,gravity:6,jumpSpeed:464,buffer:10},
  kinetic:{motorSpeed:72,playerMass:3,crateMass:6}
};
function differences() {
  return Object.entries(doc.project.params).flatMap(([k,value])=>{
    const baseline=reference?.project.params[k]??spec().params[k].value;
    return baseline===value?[]:[title(k)+" "+baseline+" → "+value];
  });
}
function comparisonInputs() {
  return lastRun?.level===room().id && lastRun.inputs.length ? lastRun.inputs : null;
}
function tuning() {
  panel.append(heading("Gameplay · all levels"),note("Each change compiles a new project. Start another playtest to try it."));
  for (const [key,{min,max,unit}] of Object.entries(spec().params)) {
    const row=field("",doc.project.params[key],value=>edit("Tuned "+key,p=>{p.params[key]=value;}),{min,max});
    row.lastChild.dataset.param=key;
    const label=element("span",title(key));
    label.append(element("small",min+"–"+max+" "+unit));
    row.className="param";
    row.prepend(label);
    panel.append(row);
  }
  const buttons=element("div","","row");
  const preset=(name,params)=>action(name,()=>edit("Applied "+name,p=>{p.params={...params};}));
  buttons.append(preset("Defaults",Object.fromEntries(Object.entries(spec().params).map(([key,p])=>[key,p.value]))),
    preset(doc.project.lab==="sector"?"Float":"Heavy",presets[doc.project.lab]));
  const pin=action("Pin current as A",()=>{reference=compiled;comparison=null;renderPanel();});
  pin.disabled=!compiled;
  pin.id="pin";
  panel.append(buttons,rule(),heading("A/B experiment"),pin);
  if (!reference) {
    panel.append(note("Pin a baseline. Adjust gameplay parameters and compare the same input commands."));
    return;
  }
  const replay=comparisonInputs();
  const trial=action(replay?"Compare last input":"Compare 180 ticks",experiment);
  trial.id="compare";
  trial.disabled=!compiled;
  panel.append(note("A · "+reference.hash.slice(0,12)),note(differences().join(" · ")||"No tuning changes"),
    preset("Restore A parameters",reference.project.params),trial,
    note(replay?"Uses your last playtest inputs on this level.":"Probe holds right and starts with a jump."));
  if (comparison) panel.append(element("pre",comparison));
}
async function experiment() {
  const a=reference,b=compiled,i=index;
  const same=()=>a===reference && b===compiled && i===index && !run;
  const geometry=({params,...rest})=>canonical(rest);
  if (geometry(a.project)!==geometry(b.project)) {
    notify("Only tuning may differ. Pin a new baseline for this project.",true);
    return;
  }
  const probe=Array.from({length:180},(_,t)=>({x:1,held:t<48?1:0,pressed:t===0?1:0}));
  const inputs=comparisonInputs()??probe;
  try {
    const result=await compare(a,b,i,inputs);
    if (!same()) return;
    comparison=result.map(({tick,ended,x,y},n)=>
      (n?"B":"A")+" · "+tick+" ticks · "+(ended||"live")+"\nx "+x.toFixed(2)+"  y "+y.toFixed(2)).join("\n");
    renderPanel();
    panel.scrollTop=panel.scrollHeight;
  } catch (error) { if (same()) fail(error); }
}
function art() {
  panel.append(heading("Palette · all levels"),note("These colours travel with your project. Geometry and gameplay timing stay fixed."));
  const strip=element("canvas");
  strip.id="preview";
  strip.width=150; strip.height=42;
  const ctx=strip.getContext("2d");
  ctx.fillStyle=doc.project.palette.sky;
  ctx.fillRect(0,0,150,42);
  const tools=doc.project.lab==="sector"?["spawn","solid","robot","key","exit"]:["spawn","plate","cell","socket","exit"];
  tools.forEach((type,i)=>ctx.drawImage(symbol(type),i*30,6));
  panel.append(strip);
  for (const [key,value] of Object.entries(doc.project.palette)) {
    const swatch=field(title(key),value,colour=>edit("Changed "+key,p=>{p.palette[key]=colour;}),{type:"color"});
    swatch.className="swatch";
    swatch.lastChild.dataset.colour=key;
    swatch.append(value);
    panel.append(swatch);
  }
  panel.append(rule(),heading("Colour sets"));
  for (const [name,palette] of Object.entries({
    Original:spec().palette,Sunset:{sky:"#512450",terrain:"#bd5069",accent:"#ffdd86"},
    Glacier:{sky:"#142f49",terrain:"#4683a2",accent:"#affff4"}
  })) panel.append(action(name,()=>edit("Applied "+name,p=>{p.palette={...palette};})));
}
function observe() {
  const p=doc.project;
  const receipt=run?.replay??verified;
  text("data",[
    p.name+"  /  "+p.id+"  /  schema "+p.schema,
    spec().name+"  /  "+p.rules+"  /  "+p.compiler,
    "Level "+room().id+" · "+room().entities.length+" objects",
    "Revision "+doc.revision+" · "+$("history").textContent,
    "Validation · "+diagnostics.length+" warnings",
    ...diagnostics.map(d=>[d.level,d.id,d.message].join(" · ")),
    "Tuning vs "+(reference?"pinned A":"defaults")+" · "+(differences().join(", ")||"unchanged"),
    comparison||"",
    compiled?"Compile · "+duration.toFixed(2)+" ms":"Compilation pending",
    "Canonical SHA-256\n"+(compiled?.projectHash??"—"),
    "Compiled SHA-256\n"+(compiled?.hash??"—"),
    "Playtest SHA-256\n"+(run?.compiled.hash??"Inactive"),
    receipt?"Verified "+receipt.level+" · "+receipt.tick+" ticks\n"+receipt.hash:"No verified recording selected",
    receipt?.ended==="won"?"Input-only witness · reached exit under this exact recording":"Reachability unknown"
  ].join("\n"));
}

// The editor remains suspended for the entire life of a transport, including
// pauses. Rendering reads a detached view of the active compiled revision.
let cost=0;
function renderRun() {
  const view=run.view();
  const {project}=run.compiled;
  const p=view.entities.find(e=>e.type==="player");
  stage.play({project,level:project.levels[run.index],view,overlay});
  const result=run.ended || (run.complete?"Replay complete":run.paused?"Paused":run.replay?"Replay":"Running");
  text("mode",run.replay?"REPLAY":"PLAYTEST");
  if ($("status").textContent!==result) text("status",result);
  text("tick","Tick "+run.tick);
  text("cursor","x "+p.x.toFixed(1)+" · y "+p.y.toFixed(1));
  text("summary",project.lab==="sector"?
    "HP "+view.hp+" · Ammo "+view.ammo+" · Keys left "+view.keysLeft:
    (p.carrying?"Cell in hand · ":"")+"Transfers "+view.transfers);
  text("metrics",[
    result+" · "+run.tick+" ticks",
    "Velocity "+p.vx.toFixed(2)+", "+p.vy.toFixed(2),
    p.grounded?"Grounded "+(p.support??""):"Airborne",
    "Score "+view.score+" · Secrets "+view.secrets,
    "Last update "+cost.toFixed(2)+" ms",...view.transitions.slice(-4)
  ].join("\n"));
  text("reportTitle",result);
  text("checks",view.prompt?"E · "+view.prompt:goals[project.lab]);
  $("clock").max=run.replay?.tick || 54000;
  $("clock").value=run.tick;
  $("pause").disabled=run.complete;
  if ($("pause").textContent!==(run.paused?"Resume":"Pause"))
    icon($("pause"),run.paused?"play":"pause",run.paused?"Resume":"Pause");
}
function animate(now) {
  if (!run || run.paused) return;
  const begin=performance.now();
  run.frame(now);
  renderRun();
  cost=performance.now()-begin;
  if (!run.paused) frameId=requestAnimationFrame(animate);
}
function pause() {
  cancelAnimationFrame(frameId);
  run.pause();
  renderRun();
}
function togglePause() {
  if (!run.paused) pause();
  else if (!run.complete) {
    ++recordingGeneration;
    text("verify",run.replay?"Verified · "+run.replay.tick+" ticks":"Recording local inputs");
    run.resume();
    $("scene").focus({preventScroll:true});
    renderRun();
    frameId=requestAnimationFrame(animate);
  }
}
function play(replay=null) {
  const next=new Transport(compiled,replay?.index??index,replay);
  if (!observedLaunch) globalThis.performance?.mark?.("arcade:state");
  stage.cancel();
  cancelAnimationFrame(frameId);
  run=next;
  ++recordingGeneration;
  ++fileGeneration;
  if (index!==run.index) clipboard=null;
  index=run.index;
  verified=replay;
  comparison=null;
  cost=0;
  const kinetic=compiled.project.lab==="kinetic";
  document.body.classList.add("playing");
  $("notice").hidden=$("play").hidden=$("project").disabled=true;
  $("edit").hidden=$("deck").hidden=$("transport").hidden=false;
  pressed("overlay",overlay);
  text("sceneName",room().name);
  text("dimensions",room().width+" × "+room().height+" px");
  text("session",spec().name+" · 60 Hz");
  text("verify",replay?"Verified · "+replay.tick+" ticks":"Recording local inputs");
  shortcuts($("instructions"),[
    ["A / D","Move"],["Space","Jump"],
    ...kinetic?[["Shift","Run"],["E","Use"],["Q","Drop"]]:[["W / S","Climb"],["J","Fire"]],
    ["Escape","Pause"]
  ]);
  $("scene").focus({preventScroll:true});
  renderRun();
  if (!observedLaunch) {
    globalThis.performance?.mark?.("arcade:render");
    observedLaunch=true;
  }
  if (!run.paused) frameId=requestAnimationFrame(animate);
}
function leaveRun() {
  pause();
  lastRun={level:room().id,inputs:run.inputs};
  run=null;
  document.body.classList.remove("playing");
  $("play").hidden=$("project").disabled=false;
  $("edit").hidden=$("deck").hidden=$("transport").hidden=true;
  text("cursor","");
  text("status","Editing");
  selection=[];
  tool="select";
  renderEditor();
}
$("pause").onclick=togglePause;
$("play").onclick=()=>play();
$("edit").onclick=leaveRun;
$("restart").onclick=()=>play(run.replay);
$("overlay").onclick=()=>{
  overlay=!overlay;
  pressed("overlay",overlay);
  renderRun();
};
$("replayExport").onclick=async()=>{
  pause();
  const session=run,request=++recordingGeneration;
  text("verify","Checking recorded inputs…");
  try {
    const result=await session.finish();
    if (run!==session || request!==recordingGeneration) return;
    verified=result;
    text("verify","Verified recording · "+result.tick+" ticks");
    download(doc.project.id+"-"+result.level+"-replay",canonical(result));
  } catch (error) {
    if (run!==session || request!==recordingGeneration) return;
    text("verify","Export failed");
    fail(error);
  }
};
$("replayLoad").onclick=()=>{pause();$("replayImport").click();};
let readingReplay=null;
$("replayImport").onchange=async event=>{
  const [file]=event.target.files;
  event.target.value="";
  if (!file || !run) return;
  pause();
  const session=run,request=++recordingGeneration;
  readingReplay=request;
  const pending=()=>run===session && request===recordingGeneration;
  text("verify","Verifying recording…");
  try {
    const parsed=parseReplay(await readFile(file,MAX_REPLAY_BYTES));
    if (!pending()) return;
    const replay=await verify(session.compiled,parsed);
    if (pending() && run.paused) {
      if (document.hidden || !document.hasFocus() || document.querySelector("dialog[open]"))
        text("verify","Import cancelled · return to the playtest and try again");
      else play(replay);
    }
  } catch (error) {
    if (!pending()) return;
    text("verify","Refused · "+error.message);
    fail(error);
  } finally {
    if (readingReplay===request) readingReplay=null;
  }
};
function loseFocus() {
  // A pending import must stay revoked even after focus returns.
  if (readingReplay===recordingGeneration) {
    ++recordingGeneration;
    text("verify","Import cancelled · focus lost");
  }
  if (run) pause();
  else stage.cancel();
}
window.addEventListener("blur",loseFocus);
window.addEventListener("pagehide",loseFocus);
document.addEventListener("visibilitychange",()=>{ if (document.hidden) loseFocus(); });
$("observer").onclick=()=>{show("research");observe();};
$("help").onclick=()=>show("shortcuts");
shortcuts($("gestures"),[
  ["V / H","Select or pan"],["Middle drag","Pan temporarily"],["Wheel / 0","Zoom or fit level"],
  ["Shift-click","Add or remove one object"],["Drag empty","Box-select objects"],
  ["G / Alt","Toggle snapping or bypass once"],["Arrow keys","Nudge 1 px or Shift for grid step"],
  ["Ctrl C / V / D","Copy, paste or duplicate"],["Del","Delete selection"],
  ["Ctrl Z / Y","Undo or redo"],["Ctrl S","Save locally"],["F5","Playtest"]
]);
function showLibrary() {
  const entries=$("local");
  const item=(project,open)=>{
    const button=action(project.name,open,"open");
    button.append(element("small",LABS[project.lab].name+" · "+project.id));
    return button;
  };
  $("templates").replaceChildren(...examples.map(p=>item(p,()=>{
    // Template IDs are replayable identities. Never overwrite an edited local
    // namesake when restoring an original template.
    const conflict=wouldReplace(p);
    openProject(conflict?{...p,id:freshId()}:p,conflict?"Template copy":"Template");
  })));
  entries.replaceChildren();
  try {
    const records=library.list();
    if (!records.length) entries.append(note("No local saves yet."));
    if (library.warning) entries.append(note(library.warning));
    for (const p of records) {
      const row=element("div","","row");
      const remove=action("",()=>{
        if (!confirm("Delete both local saves of "+p.name+"?")) return;
        try {
          library.remove(p.id);
          if (doc.project.id===p.id) saved("Local save removed",true);
          showLibrary();
        } catch (error) { fail(error); }
      });
      remove.title="Delete local copy of "+p.name;
      icon(remove,"delete");
      row.append(item(p,()=>{
        try { openProject(library.load(p.id),"Opened locally"); }
        catch (error) { fail(error); }
      }),remove);
      entries.append(row);
    }
  } catch { entries.append(note("Storage unavailable. Use Import and Export to keep your projects.")); }
  if (!$("library").open) show("library");
}
$("open").onclick=showLibrary;
for (const [value,{name}] of Object.entries(LABS)) $("lab").add(new Option(name,value));
$("new").onclick=()=>{
  $("lab").value=doc.project.lab;
  $("name").value="New project";
  show("newProject");
  $("name").select();
};
$("createForm").onsubmit=e=>{
  e.preventDefault();
  try { openProject(blank($("lab").value,freshId(),$("name").value),"Created",true); }
  catch (error) { fail(error); }
};
$("duplicate").onclick=()=>{
  const {project:p}=doc;
  openProject({...p,id:freshId(),name:p.name.slice(0,43)+" copy"},"Duplicated",true);
};
$("project").onchange=e=>edit("Renamed project",p=>{p.name=e.target.value;});
$("project").onkeydown=e=>{
  if (e.key==="Enter") e.target.blur();
  if (e.key==="Escape") {e.target.value=doc.project.name;e.target.blur();}
};
$("save").onclick=()=>save(true);
$("export").onclick=()=>download(doc.project.id,canonical(doc.project));
$("load").onclick=()=>$("import").click();
function wouldReplace(p) {
  if (doc.project.id===p.id && canonical(doc.project)!==canonical(p)) return true;
  try { return library.list().some(x=>x.id===p.id) && canonical(library.load(p.id))!==canonical(p); }
  catch { return false; } // save() reports storage refusal separately
}
$("import").onchange=async event=>{
  const [file]=event.target.files;
  event.target.value="";
  if (!file || run) return;
  const owner=doc,revision=doc.revision,request=++fileGeneration;
  const pending=()=>!run && doc===owner && doc.revision===revision && request===fileGeneration;
  try {
    const p=parseProject(await readFile(file,MAX_BYTES));
    if (!pending()) return;
    if (wouldReplace(p) && !confirm("Replace the project with ID "+p.id+" with this import?")) return;
    openProject(p,"Imported",true);
  } catch (error) {
    if (pending()) fail(error);
  }
};
$("undo").onclick=()=>commit("Undone",()=>doc.undo());
$("redo").onclick=()=>commit("Redone",()=>doc.redo());
$("copy").onclick=copy;
$("paste").onclick=()=>paste(clipboard);
$("delete").onclick=()=>commit("Deleted selection",()=>doc.remove(index,selection));
$("addLevel").onclick=()=>commit("Inserted level",()=>{index=doc.addLevel();tab="inspect";tool="select";});
$("copyLevel").onclick=()=>commit("Copied level",()=>{index=doc.addLevel(index);tab="inspect";tool="select";});
$("removeLevel").onclick=()=>commit("Removed level",()=>doc.removeLevel(index));
for (const id of ["tools","tree"]) $(id).onclick=()=>{
  list=id;
  $("list").scrollTop=0;
  renderList();
};
for (const id of ["inspect","tune","art"]) $(id).onclick=()=>{
  tab=id;
  panel.scrollTop=0;
  renderPanel();
};
for (const id of ["select","pan"]) $(id).onclick=()=>setTool(id);
$("more").onclick=()=>stage.zoom(1.25);
$("less").onclick=()=>stage.zoom(.8);
$("fit").onclick=()=>stage.fit();
$("grid").onchange=()=>{snap=true;redraw();};
$("snap").onclick=()=>{snap=!snap;redraw();};
window.addEventListener("keyup",e=>{ if (run) run.key(e); });
window.addEventListener("keydown",e=>{
  if (document.querySelector("dialog[open]")) return;
  const ctrl=e.ctrlKey || e.metaKey;
  if (run) {
    if (e.code==="Escape") {
      e.preventDefault();
      if (!e.repeat) togglePause();
    } else if (e.code==="F5" || ctrl && ["KeyZ","KeyS","KeyD","KeyY"].includes(e.code)) e.preventDefault();
    // Preserve native button activation. Space on Pause must never jump.
    else if (!(e.code==="Space" && e.target.closest?.("button"))) run.key(e);
    return;
  }
  if (e.target.closest("input,select,textarea")) return;
  if (e.altKey) return;
  const keys=ctrl?{KeyZ:e.shiftKey?"redo":"undo",KeyY:"redo",KeyC:"copy",KeyV:"paste",KeyS:"save"}:
    {KeyV:"select",KeyH:"pan",KeyG:"snap",Digit0:"fit",Minus:"less",Equal:"more",Delete:"delete",F5:"play",Slash:"help"};
  if (keys[e.code]) {
    e.preventDefault();
    if (!e.repeat) $(keys[e.code]).click();
  } else if (e.code==="Escape") setTool("select");
  else if (ctrl && e.code==="KeyD") {
    e.preventDefault();
    if (selection.length && !e.repeat) paste(selected());
  } else if (selection.length && e.code.startsWith("Arrow")) {
    e.preventDefault();
    const step=e.shiftKey?+$("grid").value:1;
    const dx=step*((e.code==="ArrowRight")-(e.code==="ArrowLeft"));
    const dy=step*((e.code==="ArrowDown")-(e.code==="ArrowUp"));
    patch(selected().map(({id,x,y})=>({id,x:x+dx,y:y+dy})));
  }
});

let restored,warning;
try { restored=library.last(); warning=library.warning; }
catch { warning="Local storage unavailable. Export a copy to keep edits."; }
openProject(restored??examples[0],restored?"Restored":"Template");
globalThis.performance?.mark?.("arcade:editor");
if (warning) notify(warning,true);
