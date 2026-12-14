// Exercise the page over loopback HTTP or from an extracted offline archive.
// Supply device events and clock timestamps. No direct access to game state.
import assert from "node:assert/strict";
import {browserControls,checkBrowser,manualFrames} from "./browser.js";
import {KEYS} from "../breach/input.js";
import {B,LEVELS} from "../breach/levels.js";
import {
  CATEGORIES,PROFILES,verifyRun,verifyReplay,recordKey,formatTicks,browserStorage
} from "../breach/records.js";
import {route} from "./breach-route.js";

function schedule(inputs) {
  let previous = [];
  const runs = [];
  for (const {x,y,ax,ay,held,pressed} of inputs) {
    const keys = [], taps = [];
    if (x) keys.push(x>0 ? "KeyD" : "KeyA");
    if (y) keys.push(y>0 ? "KeyS" : "KeyW");
    if (ax) keys.push(ax>0 ? "ArrowRight" : "ArrowLeft");
    if (ay) keys.push(ay>0 ? "ArrowDown" : "ArrowUp");
    for (const [code,name] of Object.entries(KEYS)) {
      if (held & B[name]) keys.push(code);
      else if (pressed & B[name]) taps.push(code);
    }
    const up = previous.filter(code=>!keys.includes(code));
    const down = keys.filter(code=>!previous.includes(code));
    if (!up.length && !down.length && !taps.length && runs.length) runs.at(-1).ticks++;
    else runs.push({up,down,taps,ticks:1});
    previous = keys;
  }
  runs.push({up:previous,down:[],taps:[],ticks:0});
  return runs;
}

await checkBrowser(async (page,base,context)=>{
  const {status,click,advance,waitText,download,upload} = browserControls(page);
  const kb = page.keyboard;
  const idle = {x:0,y:0,ax:0,ay:0,held:0,pressed:0};
  await page.addInitScript(manualFrames);
  await page.addInitScript(()=>{
    window.fixture = [];
    Object.defineProperty(navigator,"getGamepads",{value:()=>window.fixture});
  });
  async function fresh(category="practice",profile="authored") {
    await page.goto(base+"breach/index.html");
    await page.selectOption("#runmode",category);
    await page.selectOption("#profile",profile);
    await advance(0);
    assert.equal(await page.inputValue("#runmode"),category);
    assert.equal(await page.inputValue("#profile"),profile);
    assert.match(await page.textContent("#stage"),category==="survival" ? /Survival/ : /First Contact/);
  }
  async function start(id="start") {
    await click(id);
    await advance(0);
    assert.equal(await status(),"Running");
  }
  const picture = async()=>Bun.SHA256.hash(await page.evaluate(()=>
    document.getElementById("world").toDataURL()),"hex");

  await fresh();
  await start();
  await click("sound");
  await waitText("sound","Sound on");
  await kb.down("d");
  await kb.press("ArrowUp");
  await kb.press("Space");
  await advance(1);
  await kb.down("e");
  await advance(2);
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  assert.equal(await status(),"Focus lost");
  await advance(20);
  await start();
  await advance(1);
  await kb.up("d");
  await kb.up("e");
  const world = await page.locator("#world").boundingBox();
  await page.mouse.click(world.x+world.width*.75,world.y+world.height*.5);
  await advance(1);
  await kb.press("Escape");
  await advance(20);
  assert.equal(await status(),"Paused");
  let file = await download();
  assert.deepEqual(file.inputs,[{...idle,x:1,ay:-1,pressed:B.fire},
    {...idle,x:1,held:B.use,pressed:B.use},{...idle,x:1,held:B.use},idle,{...idle,ax:1,pressed:B.fire}]);
  await verifyReplay(file);
  const original = await picture();
  await click("map");
  assert.notEqual(await picture(),original);
  await page.selectOption("#camera","fixed");
  await click("map");
  assert.notEqual(await picture(),original);
  assert.deepEqual(await download(),file);

  await page.locator("#settings summary").click();
  for (const id of ["music","sfx"]) {
    await page.locator("#"+id).press("End");
    assert.equal(await page.inputValue("#"+id),"100");
    await page.locator("#"+id).press("Home");
    assert.equal(await page.inputValue("#"+id),"0");
  }
  const rebind = page.locator('[data-bind="use"]');
  await rebind.click();
  await kb.press("Escape");
  assert.equal(await status(),"Mapping cancelled");
  await rebind.click();
  await kb.press("f");
  assert.equal(await status(),"Keys updated");
  await start("restart");
  await kb.press("f");
  await advance(1);
  await page.locator("#lab summary").press("Space");
  await advance(1);
  assert.match(await page.textContent("#metrics"),/breach.*schema 7/);
  assert.deepEqual((await download()).inputs,[{...idle,pressed:B.use},idle]);
  await click("defaults");
  await start("restart");
  await kb.press("n");
  await advance(1);
  assert.match(await page.textContent("#stage"),/Quarantine/);
  await page.evaluate(()=>{
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  await advance(30);
  assert.equal(await status(),"Tab hidden");
  const practice = await verifyReplay(await download());
  assert.deepEqual([practice.tick,practice.level,practice.assists],[1,1,1]);
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  console.log("BREACH keyboard, mouse, sound, pause, blur, map, remap, Practice and menu isolation passed");

  await page.setViewportSize({width:390,height:844});
  await fresh();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await start();
  await page.locator("#touch").scrollIntoViewIfNeeded();
  const client = await context.newCDPSession(page);
  async function contact(id,action,x=.5,y=.5) {
    const r = await page.locator('[data-action="'+action+'"]').boundingBox();
    return {id,x:r.x+r.width*x,y:r.y+r.height*y};
  }
  const points = [await contact(1,"move",.8),await contact(2,"aim",.5,.2),await contact(3,"dash")];
  await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:points});
  await advance(4);
  await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
  await advance(1);
  file = await download();
  const held = B.fire|B.dash;
  assert.deepEqual(file.inputs[0],{...idle,x:1,ay:-1,held,pressed:held});
  assert.deepEqual(file.inputs.at(-1),idle);
  await verifyReplay(file);

  await page.setViewportSize({width:1440,height:960});
  await fresh();
  async function pad(buttons=[],axes=[0,0,0,0]) {
    await page.evaluate(({buttons,axes})=>{
      const values = Array(16).fill(0);
      for (const i of buttons) values[i]=1;
      fixture[0] = {mapping:"standard",connected:true,id:"fixture",index:0,axes,buttons:values};
    },{buttons,axes});
    await advance(1);
  }
  await pad([0]);
  assert.equal(await status(),"Ready");
  await pad();
  await pad([15]);
  assert.equal(await page.inputValue("#profile"),"adaptive");
  await pad();
  await pad([0]);
  assert.equal(await status(),"Running");
  await advance(1);
  await pad();
  await pad([7],[1,0,0,-1]);
  await kb.press("Escape");
  await kb.press("Escape");
  await advance(0);
  await advance(1);
  await pad();
  await pad([2]);
  await page.evaluate(()=>{fixture.length=0;});
  await advance(1);
  assert.equal(await status(),"Controller disconnected");
  file = await download();
  assert.deepEqual(file.inputs,[idle,idle,{...idle,x:1,ay:-1,held:B.fire,pressed:B.fire},idle,idle,
    {...idle,held:B.use,pressed:B.use}]);
  await verifyReplay(file);
  await upload({schema:6,lab:"kinetic"});
  await waitText("status","Replay rejected");
  console.log("BREACH touch sticks, cancellation, pad selection, neutral and disconnect passed");

  // Survival brings the fight to an idle player. Drive identical action
  // histories through one cosmetic variation at a time and a second clock.
  let reference;
  for (const variant of ["baseline","resize","fixed","follow","shake","flashes","compare","batch"]) {
    await fresh("survival");
    if (variant==="resize") await page.setViewportSize({width:640,height:540});
    if (["fixed","follow"].includes(variant)) await page.selectOption("#camera",variant);
    if (["shake","flashes","compare"].includes(variant)) await click(variant);
    if (variant==="compare") await page.locator("#lab summary").click();
    await start("restart");
    await page.evaluate(n=>{
      for (let i=0;i<360;i+=n) advance(n);
    },variant==="batch" ? 6 : 1);
    const observed = await download();
    reference ??= observed;
    assert.deepEqual(observed,reference,variant);
    const run = await verifyReplay(observed);
    assert(run.director.wave>=1 && run.director.transitions.length);
    assert.equal(await page.evaluate(()=>localStorage.length),0);
    if (variant==="compare") {
      const info = await page.textContent("#metrics");
      assert.match(info,/COMPARISON · adaptive/);
      assert.match(info,/Budget .+reserved/s);
      assert.match(info,/VISIBILITY .+CAMERA/s);
    }
    if (variant==="resize") await page.setViewportSize({width:1440,height:960});
  }
  console.log("BREACH Survival, presentation and pacing noninterference",reference.digest);

  async function pilot(inputs) {
    const changes = schedule(inputs);
    let elapsed = 0;
    const physical = new Set();
    while (elapsed<240 && changes.length) {
      const {up,down,taps,ticks} = changes.shift();
      for (const code of up) { await kb.up(code); physical.delete(code); }
      for (const code of down) { await kb.down(code); physical.add(code); }
      for (const code of taps) await kb.press(code);
      await advance(ticks);
      elapsed += ticks;
    }
    // Batch the remaining DOM events and elapsed timestamps in the page.
    // Every tick still passes through the real input aggregator and clock.
    await page.evaluate(changes=>{
      const canvas = document.getElementById("world");
      const key = (type,code)=>canvas.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
      for (const {up,down,taps,ticks} of changes) {
        for (const code of up) key("keyup",code);
        for (const code of down) key("keydown",code);
        for (const code of taps) { key("keydown",code); key("keyup",code); }
        for (let n=ticks;n>0;n-=6) advance(Math.min(6,n));
      }
    },changes);
    for (const code of physical) await kb.up(code);
  }

  const races = [];
  for (const mode of ["assisted","campaign",...CATEGORIES]) for (const profile of PROFILES) {
    if (mode==="assisted" && profile==="adaptive") continue;
    const category = mode==="assisted" ? "any" : mode;
    await fresh(category,profile);
    if (profile==="adaptive") await click("compare");
    await start("restart");
    const inputs = route(category,profile);
    if (mode==="assisted") inputs[0].pressed |= B.next;
    await pilot(inputs);
    const outcome = await status();
    const exported = await download();
    assert.equal(exported.inputs.length,inputs.length);
    for (let n=0;n<inputs.length;n++) assert.deepEqual(exported.inputs[n],inputs[n],"tick "+(n+1));
    assert.equal(outcome,"Campaign clear");
    if (mode==="campaign" || mode==="assisted") {
      const state = await verifyReplay(exported);
      assert.equal(state.ended,"won");
      if (mode==="assisted") {
        assert.equal(state.assists,1);
        await waitText("note","ineligible");
        await assert.rejects(verifyRun(exported,category),/category not completed/);
      }
      assert.equal(await page.evaluate(()=>localStorage.length),0);
    } else {
      await waitText("note","New verified");
      const key = recordKey(profile,category);
      const packed = await page.evaluate(k=>localStorage.getItem(k),key);
      assert.deepEqual(JSON.parse(browserStorage({getItem:()=>packed}).getItem(key)),exported);
      const result = await verifyRun(exported,category);
      assert.equal(await page.textContent("#clock"),formatTicks(result.ticks));
      assert.equal(result.splits.length,LEVELS.length);
      assert.deepEqual(await page.locator("#stages li b").allTextContents(),result.splits.map(formatTicks));
      races.push({profile,category,key,exported});
    }
    console.log("BREACH",mode,profile,inputs.length,exported.digest);
  }

  const lengths = await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k).length),races.map(r=>r.key));
  console.log("BREACH PBs stored concurrently, characters",lengths.join(", "));
  for (const {profile,category,key,exported} of races) {
    await fresh(category,profile);
    await waitText("note","Verified local");
    await start();
    await advance(32);
    const before = await download();
    const plain = await picture();
    await click("ghost");
    await advance(0);
    assert.notEqual(await picture(),plain);
    assert.deepEqual(await download(),before);
    await page.evaluate(k=>localStorage.removeItem(k),key);
    await upload(exported);
    await waitText("status","Verified replay");
    await advance(0);
    await advance(exported.inputs.length);
    assert.equal(await status(),"Replay complete");
    assert.deepEqual(await download(),exported);
    await upload({...exported,digest:"0".repeat(64)});
    await waitText("status","Replay rejected");
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
  }
  console.log("BREACH campaigns, races, PB reload, visual ghost, playback and tamper rejection passed");
},process.argv[2]);
