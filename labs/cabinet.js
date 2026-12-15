// A directory only. Each game owns its own clocks, input, observer and records.
const races = "Any% · 100% Objectives";
const campaigns = "Campaign · Practice · Survival · ";
const cabinetButtons = "Release controls to arm the standard pad. Use the left stick or D-pad to move and Start to pause or resume.";
export const directory = {
  lancer:{
    code:"A2-008", length:"6 sectors", title:["Void","Lancer"], accent:"#62e9ff",
    story:"Fly through the carrier screen, recover twelve lost cores and break the Meridian guardians.",
    modes:campaigns+"Boss Rush · "+races+" · 3 ships and 3 difficulties",
    keys:"WASD or arrows to fly. J fires, hold K to charge and release to launch. L sends a missile, E moves the pod, Space cycles, Q changes speed and Shift focuses.",
    pad:"RT or A fires, LT charges, B launches, X cycles, Y moves the pod. Hold LB to focus and tap RB to change speed.",
    topic:"Adversary · Formation geometry",
    experiment:"Select Practice and open the Adversary observatory. Trace a formation, inspect reserved attacks or test escape paths as the available reaction time shrinks."
  },
  tempest:{
    code:"A2-007", length:"6 stages", title:["Steel","Tempest"], accent:"#ffad5f",
    story:"Take the high road through a city of machines. Break the storm motors and bring down the weather engine.",
    modes:campaigns+races+" · Classic, Enhanced and Spectacle effects",
    keys:"A/D to move, S to duck, W or Space to jump. J fires, arrows aim, K cycles, L activates Overdrive and Shift dashes. You can also drag on the scene to aim and fire.",
    pad:"Aim with the right stick. RT fires, A jumps, B dashes, X cycles and Y activates Overdrive.",
    topic:"Impact · One event, many effects",
    experiment:"Open the Impact observatory and compare the same recording across visual profiles. Watch confirmed hits, particle capacity and suppressed duplicate events."
  },
  brawler:{
    code:"A2-004", length:"6 districts", title:["Street","Reckoning"], accent:"#ff88c2",
    story:"Take back the airwaves. Pick a fighter, make room in the crowd and recover twelve missing tapes.",
    modes:campaigns+races+" · 3 fighters",
    keys:"Move with WASD. J hits light, K hits heavy, L kicks. Space jumps, Shift guards, Ctrl dodges, E grabs or throws and I uses full power.",
    pad:"X hits light, Y hits heavy, B kicks, A jumps. LB guards, LT dodges, RB grabs and RT uses Special.",
    topic:"Brawler · Attack settlement",
    experiment:"Open the Combat observatory. Hold a strike through a crowd to inspect the attack window, admitted hits and opponent pressure."
  },
  kinetic:{
    code:"A2-005", length:"6 stages + 2 rooms", title:["Kinetic"], accent:"#93ffbf",
    story:"Restart a city of machines. Move cargo, restore power and hunt for six hidden blueprints.",
    modes:"Campaign · Practice · Challenge · "+races,
    keys:"A/D to move, Shift to run and Space to jump. E operates or picks up, Q drops. R resets the room. Hold Z in Practice to rewind. Assists void race eligibility.",
    pad:"A jumps, RB runs, X operates and B drops. Y resets. LB rewinds in Practice.",
    topic:"Kinetic World · Motion & custody",
    experiment:"Open the Physics observatory. Push cargo and watch support contacts, wiring and momentum residuals. Compare holding a pressure plate with operating a switch."
  },
  breach:{
    code:"A2-006", length:"6 decks", title:["Breach"], accent:"#ffc567",
    story:"Orison has sealed its crew inside. Restore the grid, recover twelve logs and confront the Warden.",
    modes:campaigns+races+" · Authored and Adaptive directors",
    keys:"WASD to move, arrows to aim, Space to fire. E operates, Q swaps and Shift dashes. Drag on the scene to aim and fire.",
    pad:"Aim with the right stick. RT fires, X operates, Y swaps and A dashes.",
    topic:"Director · Encounter pacing",
    experiment:"Open the Director observatory and compare Authored and Adaptive schedules. Track warnings, spawn refusals, threat budgets and recovery."
  },
  resistance:{
    code:"A2-003A", length:"7 stages", title:["Iron Front","The Resistance"], accent:"#ff9966",
    story:"Turn the tide at Copper Quay. Choose your equipment, free the crew and bring every rescue home.",
    modes:"Practice · Any% · All Rescues · 100% Objectives · Rotary and Direct aim",
    keys:"A/D to move, W/X to climb, S to duck, Space to jump. Q/E turn, arrows aim, F fires, G uses secondary, R rescues. In the armoury, arrows select, Enter buys and N deploys.",
    pad:"Aim with the right stick, turn with LB/RB. A jumps, B ducks, X or RT fires, LT uses secondary and Y rescues. A buys and B deploys in the armoury.",
    topic:"Resistance · Equipment choices",
    experiment:"Open Observatory and track equipment and rescues. Compare the same passage under Direct and Rotary aim. Time advances while you shop."
  },
  iron:{
    code:"A2-003", length:"3 stages", title:["Iron Front","Classic"], accent:"#ffcc7a",
    story:"Fight through the original three fronts. Aim across the skyline and search each stage for a hidden cache.",
    modes:"Practice · "+races,
    keys:"A/D to move, S to crouch and Space to jump. F fires, arrows aim. Drag on the scene or the touch Fire pad to aim and fire.",
    pad:"Right stick aims, A jumps, B crouches, X or RT fires.",
    topic:"Run and Gun · Directional aim",
    experiment:"Open Observatory. Change aim while moving and firing to follow the directional combat state. Compare stage timings with a verified ghost."
  },
  platform:{
    code:"A2-002", length:"3 stages", title:["Sector","Zero"], accent:"#fbd667",
    story:"Ride the lifts and climb above the patrols. Collect six gold keycards to unlock the exits.",
    modes:"Practice · "+races+" · Classic and Flow movement",
    keys:"A/D or arrows to move. W/S or up/down to climb, Space to jump and J or Z to fire. Hold Space in Flow for a longer jump.",
    pad:"A jumps, X or RT fires.",
    topic:"Platform · Jump timing",
    experiment:"Find Observatory below the controls. Compare Classic and Flow at a platform edge, then try a jump just before landing. Inspect coyote and buffer counts."
  },
  flow:{
    code:"A2-001", length:"1 street", title:["The Flow","Invariant"], accent:"#73ebd6",
    story:"Clear seven drones and reach the exit. Tune movement and compare two control profiles on the same street.",
    modes:"Legacy · Flow · Custom tuning",
    keys:"A/D or arrows to move. W/S or up/down to change lane, Space to jump, J or Z to fire, Shift or L to dash and C to crouch. Hold the pointer on the scene to fire.",
    pad:"A jumps, X fires, B dashes and Y crouches.",
    topic:"Flow · Continuous controls",
    experiment:"Use Live tuning and inspect Observatory below the bindings. Hold movement and fire together, then change the shot interval and repeat."
  },
  foundry:{
    code:"A2-009", length:"6 example rooms", title:["Arcade","Foundry"], accent:"#6ef1cf",
    story:"Build a skyline course or wire a mechanical puzzle. Play your own room and verify the recording.",
    modes:"Edit · Playtest · A/B tuning · SECTOR ZERO and KINETIC adapters",
    keys:"Click a palette item, then place it on the canvas. Shift-click to group objects. V selects, H pans, G snaps, 0 fits and Ctrl+Z undoes. F5 playtests, Esc pauses. Export the project with the recording.",
    topic:"Creator · Reversible editing",
    experiment:"Open Apex Limit, pin the current tuning and change gravity from 8 to 16. Compare an identical input history. Use Observatory to check the compiled identities."
  }
};

// Mirror the admitted STEEL TEMPEST rule. A direction consumes the entire
// gesture, including a concurrent confirm, until the reader observes neutral.
export function padAction(pad,P) {
  if (!pad.armed || pad.linked) return "";
  const {left,right,up,down}=pad.direction(.5);
  let action="";
  if (up!==down) action=up?"up":"down";
  else if (left!==right) action=left?"left":"right";
  else if (!left && !up) {
    if (pad.pressed(P.EAST)) action="back";
    else if (pad.pressed(P.NORTH)) action="research";
    else if (pad.pressed(P.WEST)) action="guide";
    else if (pad.pressed(P.SOUTH)) action="launch";
  }
  if (action || up || left) pad.reset();
  return action;
}

export function nextIndex(index,direction,count,columns) {
  if (direction==="right") return (index+1)%count;
  if (direction==="left") return (index+count-1)%count;
  const column=index%columns;
  if (direction==="up") return index<columns ?
    column+Math.floor((count-1-column)/columns)*columns : index-columns;
  if (direction==="down") return index+columns>=count ? column : index+columns;
  return index;
}
// Original display lettering on a 10 × 12 grid. The accessible name and all
// links remain normal text. No font requests or foreign artwork.
const glyph={
  A:"M0 12V3L3 0H10V12H7V8H3V12ZM3 5H7V3H4L3 4Z",
  B:"M0 0H8L10 2V5L9 6L10 7V10L8 12H0ZM3 2.5V5H7V2.5ZM3 7V9.5H7V7Z",
  C:"M10 0V3H4L3 4V8L4 9H10V12H2L0 10V2L2 0Z",
  D:"M0 0H7L10 3V10L8 12H0ZM3 3V9H7V4L6 3Z",
  E:"M0 0H10V3H3V4.5H8V7.5H3V9H10V12H0Z",
  F:"M0 0H10V3H3V5H8V8H3V12H0Z",
  G:"M10 0V3H4L3 4V9H7V7.5H5V5H10V12H2L0 10V2L2 0Z",
  H:"M0 0H3V4.5H7V0H10V12H7V7.5H3V12H0Z",
  I:"M0 0H4V12H0Z",
  K:"M0 0H3V5L7 0H11L6 6L11 12H7L3 7V12H0Z",
  L:"M0 0H3V9H9V12H0Z",
  M:"M0 0H3.5L6 4.5L8.5 0H12V12H9V5L6 10L3 5V12H0Z",
  N:"M0 0H3L7 6V0H10V12H7L3 6V12H0Z",
  O:"M2 0H8L10 2V10L8 12H2L0 10V2ZM3 3V9H7V3Z",
  P:"M0 0H8L10 2V6L8 8H3V12H0ZM3 2.5V5.5H7V2.5Z",
  R:"M0 0H8L10 2V6L8 8L11 12H7L4 8H3V12H0ZM3 2.5V5.5H7V2.5Z",
  S:"M10 0V3H3V4.5H8L10 6.5V10L8 12H0V9H7V7.5H2L0 5.5V2L2 0Z",
  T:"M0 0H11V3H7V12H4V3H0Z",
  U:"M0 0H3V9H7V0H10V10L8 12H2L0 10Z",
  V:"M0 0H3.4L5.5 8L7.6 0H11L7.5 12H3.5Z",
  W:"M0 0H3V7L5 3H7L9 7V0H12V12H8.5L6 8L3.5 12H0Z",
  Y:"M0 0H3.5L5.5 4L7.5 0H11L7 7V12H4V7Z",
  Z:"M0 0H10V3L4 9H10V12H0V9L6 3H0Z"
};
function lettering(words) {
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  const title=words.join(" ");
  svg.setAttribute("role","img");
  svg.setAttribute("aria-label",title);
  svg.setAttribute("preserveAspectRatio","xMinYMid meet");
  let x=0;
  for(const [i,word] of words.entries()) {
    for(const char of word.toUpperCase()) {
      if (char===" ") {x+=5;continue;}
      const path=document.createElementNS(svg.namespaceURI,"path");
      path.setAttribute("d",glyph[char]);
      path.setAttribute("fill-rule","evenodd");
      path.setAttribute("transform","translate("+x+")");
      path.setAttribute("fill",i%2?"var(--accent)":"#fff");
      svg.append(path);
      x+=({I:4,K:11,L:9,M:12,R:11,T:11,V:11,W:12,Y:11}[char]??10)+1.6;
    }
    x+=4;
  }
  svg.setAttribute("viewBox","0 0 "+(x-5)+" 12");
  return svg;
}

export function mount() {
  const $=id=>document.getElementById(id);
  const links=[...document.querySelectorAll(".shelf a")];
  const name=link=>link.querySelector("strong").textContent;
  const {BUTTON:P,GamepadReader}=globalThis.QsolInput;
  const reader=new GamepadReader();
  const panel=$("panel");
  const texts=(id,str)=>{$(id).textContent=str;};
  const on=(id,fn)=>$(id).addEventListener("click",fn);
  const topicButtons=[];
  const shelf=document.querySelector(".shelf");
  const showIndex=()=>links.findIndex(a=>a.getAttribute("aria-current")==="true");
  const icon=id=>{
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    const use=document.createElementNS(svg.namespaceURI,"use");
    use.setAttribute("href","#"+id);
    svg.setAttribute("aria-hidden","true");
    svg.append(use);
    return svg;
  };

  // Reserve the tallest summary for this viewport so a change of focus
  // cannot shift a tile between pointerdown and click.
  const story=document.createElement("span");
  $("story").append(story,...Object.values(directory).map(({story})=>{
    const copy=document.createElement("span");
    copy.textContent=story;
    copy.setAttribute("aria-hidden","true");
    return copy;
  }));
  // Native links are the canonical URLs, even when script or pad access is disabled.
  let selected=-1, hovered, retiring=false, closing=false, active=!document.hidden;
  function pick(n) {
    clearTimeout(hovered);
    if (selected===n) return;
    links[selected]?.removeAttribute("aria-current");
    selected=n;
    const link=links[n], id=link.dataset.game, info=directory[id], editing=id==="foundry";
    link.setAttribute("aria-current","true");
    $("spotlight").dataset.selected=id;
    $("spotlight").style.setProperty("--accent",info.accent);
    $("art").src=link.querySelector("img").src;
    texts("genre",link.querySelector("small").textContent);
    texts("length",info.length);
    document.querySelector("h1").replaceChildren(lettering(info.title));
    story.textContent=info.story;
    const choices=editing?[["keyboard","Keyboard"],["mouse","Pointer"]]:
      [["keyboard","Keyboard"],["pad","Controller"],["touch","Touch"]];
    $("devices").replaceChildren(...choices.map(([id,label])=>{
      const span=document.createElement("span");
      span.append(icon(id),label);
      return span;
    }));
    for (const btn of document.querySelectorAll(".launch")) {
      btn.querySelector("span").textContent=editing?"Open editor":"Play game";
      btn.setAttribute("aria-label",(editing?"Open ":"Play ")+name(link));
    }
    $("guide").lastChild.textContent=editing?"Editor guide":"Game guide";
    $("spotlight").hidden=false;
  }

  const current=()=>links[selected];
  function launch() {
    if (!retiring) current().click();
  }
  function show(mode) {
    clearTimeout(hovered);
    $("directory").hidden=mode!=="directory";
    $("manual").hidden=mode!=="manual";
    if (!panel.open) panel.showModal();
    panel.querySelector(".scroll").scrollTop=0;
  }
  function openManual() {
    const id=current().dataset.game, info=directory[id];
    const game=id!=="foundry";
    texts("panelTitle",name(current()));
    texts("identity",[info.code,info.length].join(" · "));
    texts("mission",info.story);
    texts("modes",info.modes);
    texts("topic",info.topic);
    texts("experiment",info.experiment);
    const help=game?[
      ["keyboard",info.keys+" Esc pauses."],
      ["pad",cabinetButtons+" "+info.pad],
      ["touch","Use the on-screen controls for movement and actions."]
    ]:[["mouse",info.keys]];
    $("bindings").replaceChildren(...help.map(([iconName,text])=>{
      const line=document.createElement("p");
      line.append(icon(iconName),text);
      return line;
    }));
    show("manual");
    $("openGame").focus({preventScroll:true});
  }
  function openDirectory() {
    texts("panelTitle","Observatory directory");
    show("directory");
    topicButtons[selected].focus();
  }
  function closePanel() {
    if (!panel.open) return;
    // The browser restores focus to the tile that opened a modal. A new
    // selection made inside it must survive that synthetic focus event.
    closing=true;
    panel.close();
    closing=false;
    if (shelf.contains(document.activeElement)) current().focus({preventScroll:true});
    reader.reset();
  }
  for (const [n,a] of links.entries()) {
    const info=directory[a.dataset.game];
    a.setAttribute("aria-label",(info.pad?"Play ":"Open ")+name(a));
    const tile=document.createElement("div");
    tile.className="tile";
    a.before(tile);
    const guide=document.createElement("button");
    guide.setAttribute("aria-label",name(a)+" guide");
    guide.setAttribute("aria-haspopup","dialog");
    guide.className="details";
    guide.append(icon("book"));
    guide.onclick=()=>{pick(n);openManual();};
    tile.append(a,guide);
    tile.onpointermove=e=>{
      if (e.pointerType==="mouse" && !panel.open && (e.movementX||e.movementY)) {
        clearTimeout(hovered);
        hovered=setTimeout(()=>pick(n),140);
      }
    };
    tile.onpointerleave=()=>clearTimeout(hovered);
    tile.addEventListener("focusin",()=>{if (!closing) pick(n);});
    a.addEventListener("click",e=>{
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (retiring) {e.preventDefault();return;}
      pick(n);
      retiring=true;
      reader.reset();
    });
    const topic=document.createElement("button");
    const small=document.createElement("small");
    small.textContent=name(a);
    const text=document.createElement("span");
    text.append(small,info.topic);
    topic.append(text,icon("next"));
    topic.addEventListener("click",()=>{pick(n);openManual();});
    topicButtons.push(topic);
  }
  $("topics").append(...topicButtons);
  on("observatory",openDirectory);
  on("workshop",()=>links.at(-1).click());
  on("startGame",launch);
  on("openGame",launch);
  on("guide",openManual);
  on("showDirectory",openDirectory);
  on("dismiss",closePanel);
  panel.addEventListener("cancel",e=>{e.preventDefault();closePanel();});
  panel.addEventListener("click",e=>{
    if (e.target!==panel) return;
    const box=panel.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom) closePanel();
  });
  pick(showIndex());

  function action(move) {
    if (!move || retiring || !active) return;
    if (move==="back") {closePanel();return;}
    if (move==="research") {openDirectory();return;}
    if (move==="guide") {openManual();return;}
    const list=panel.open && !$("directory").hidden;
    if (move==="launch") {
      if (list) topicButtons.includes(document.activeElement) ? document.activeElement.click() : openManual();
      else launch();
      return;
    }
    const vertical=move==="up"||move==="down";
    if (list) {
      const i=Math.max(0,topicButtons.indexOf(document.activeElement));
      topicButtons[nextIndex(i,move,links.length,1)].focus();
    } else if (panel.open && vertical) {
      panel.querySelector(".scroll").scrollBy(0,move==="up"?-125:125);
    } else {
      const columns=getComputedStyle(shelf).gridTemplateColumns.split(" ").length;
      pick(nextIndex(selected,move,links.length,columns));
      if (panel.open) openManual();
      else {
        current().focus({preventScroll:true});
        current().scrollIntoView({block:"nearest",inline:"nearest"});
      }
    }
  }

  const keyMap={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",KeyO:"research",KeyG:"guide"};
  window.addEventListener("keydown",e=>{
    if (e.ctrlKey||e.metaKey||e.altKey||e.shiftKey) return;
    let move=keyMap[e.code];
    // Preserve native Tab and Enter activation on focused links and buttons.
    if (e.code==="Enter" || e.code==="Space") {
      if (e.repeat) {e.preventDefault();return;}
      if (e.target===document.body && !panel.open) move="launch";
    }
    if (move) {
      e.preventDefault();
      if (!e.repeat) action(move);
    }
  });
  const reset=()=>{clearTimeout(hovered);reader.reset();};
  for(const event of ["gamepadconnected","gamepaddisconnected"]) window.addEventListener(event,reset);
  for(const event of ["blur","pagehide"]) window.addEventListener(event,()=>{active=false;reset();});
  for(const event of ["focus","pageshow"]) window.addEventListener(event,()=>{
    active=!document.hidden;retiring=false;reset();
  });
  document.addEventListener("visibilitychange",()=>{
    active=!document.hidden && document.hasFocus();
    reset();
  });

  const keys=$("hint").cloneNode(true);
  const padHelp=document.createElement("span");
  padHelp.textContent="D-pad / stick  Browse    A  Play    X  Guide    Y  Research    B  Back";
  let connected=false;
  function poll() {
    if (active && !retiring) {
      reader.poll();
      if (connected!==reader.connected) {
        connected=reader.connected;
        $("hint").replaceChildren(...(connected?[padHelp]:[...keys.cloneNode(true).childNodes]));
      }
      action(padAction(reader,P));
    }
    requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);
}

if (typeof document!=="undefined") mount();
