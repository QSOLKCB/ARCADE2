// The browser driver uses public controls, exported JSON and the visible
// observatory. Long routes supply DOM events and timestamps only.
import assert from "node:assert/strict";
import {browserControls,checkBrowser,manualFrames} from "./browser.js";
import {KEYS} from "../tempest/input.js";
import {B,LEVELS} from "../tempest/levels.js";
import {
  CATEGORIES,verifyRun,verifyReplay,recordKey,formatTicks,browserStorage
} from "../tempest/records.js";
import {route} from "./tempest-route.js";

function schedule(inputs) {
  let previous = [];
  const runs = [];
  for (const {x,ax,ay,held,pressed} of inputs) {
    const keys = [], taps = [];
    if (x) keys.push(x>0 ? "KeyD" : "KeyA");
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
  const idle = {x:0,ax:0,ay:0,held:0,pressed:0};
  await page.addInitScript(manualFrames);
  await page.addInitScript(()=>{
    window.fixture = [];
    Object.defineProperty(navigator,"getGamepads",{value:()=>window.fixture});
  });
  async function fresh(category="practice",profile="enhanced") {
    await page.goto(base+"tempest/index.html");
    await page.selectOption("#runmode",category);
    await page.selectOption("#presentation",profile);
    await advance(0);
    assert.equal(await page.inputValue("#runmode"),category);
    assert.equal(await page.inputValue("#presentation"),profile);
    assert.match(await page.textContent("#stage"),category==="survival" ? /Survival/ : /Scrap Frontier/);
  }
  async function start(id="start") {
    await click(id);
    await advance(0);
    assert.equal(await status(),"Running");
  }
  const picture = async()=>Bun.SHA256.hash(await page.evaluate(()=>
    document.getElementById("world").toDataURL()),"hex");
  const metrics = () => page.textContent("#metrics");
  const noBest = async()=>assert.equal(await page.evaluate(()=>localStorage.length),0);
  const progress = async()=>[...((await metrics()).matchAll(/^(visual|camera|animation|audio)\s+(\d+) \/ (\d+)/gm))]
    .map(m=>[m[1],Number(m[2]),Number(m[3])]);

  await fresh();
  await page.locator("#lab summary").click();
  await start();
  await click("sound");
  await waitText("sound","Sound on");
  await kb.down("d");
  await kb.press("ArrowUp");
  await kb.press("j");
  await advance(1);
  await kb.down("k");
  await advance(2);
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  assert.equal(await status(),"Focus lost");
  await advance(20);
  await start();
  await advance(1);
  await kb.up("d");
  await kb.up("k");
  const world = await page.locator("#world").boundingBox();
  await page.mouse.click(world.x+world.width*.8,world.y+world.height*.75);
  await advance(1);
  await kb.press("Escape");
  await advance(20);
  assert.equal(await status(),"Paused");
  let file = await download();
  assert.deepEqual(file.inputs,[{...idle,x:1,ay:-1,pressed:B.fire},
    {...idle,x:1,held:B.swap,pressed:B.swap},{...idle,x:1,held:B.swap},idle,{...idle,ax:1,pressed:B.fire}]);
  const first = await verifyReplay(file);
  const counts = await progress();
  assert.equal(counts.length,4);
  assert(first.eventCount>0);
  for (const [,accepted,suppressed] of counts) assert.deepEqual([accepted,suppressed],[first.eventCount,0]);
  const before = await picture();
  for (let i=0;i<3;i++) await click("repeat");
  await advance(0);
  assert.equal(await picture(),before);
  const batch = Number((await metrics()).match(/Probe batch (\d+) · new 0/)[1]);
  assert(batch>0);
  for (const [,accepted,suppressed] of await progress()) assert.deepEqual([accepted,suppressed],[first.eventCount,3*batch]);
  await page.selectOption("#presentation","classic");
  await page.selectOption("#presentation","spectacle");
  await advance(0);
  assert.deepEqual(await download(),file);
  await start("restart");
  assert.equal(await page.isDisabled("#repeat"),true);
  for (const [,accepted,suppressed] of await progress()) assert.deepEqual([accepted,suppressed],[0,0]);
  await kb.press("j");
  await advance(1);
  assert.match(await metrics(),/#1 @1 fire pulse/);
  const restarted = await verifyReplay(await download());
  assert.equal(restarted.events[0].id,1);
  for (const [,accepted,suppressed] of await progress())
    assert.deepEqual([accepted,suppressed],[restarted.eventCount,0]);
  await start();

  await page.locator("#settings summary").click();
  await waitText("status","Paused");
  for (const id of ["master","music","sfx","motion","speed"]) {
    await page.locator("#"+id).press("End");
    assert.equal(await page.inputValue("#"+id),id==="speed"?"200":"100");
    await page.locator("#"+id).press("Home");
    assert.equal(await page.inputValue("#"+id),id==="speed"?"50":"0");
  }
  const rebind = page.locator('[data-bind="swap"]');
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
  assert.deepEqual((await download()).inputs,[{...idle,pressed:B.swap},idle]);
  await click("defaults");
  await start("restart");
  await kb.press("n");
  await advance(1);
  assert.match(await page.textContent("#stage"),/Armoured Highway/);
  await page.evaluate(()=>{
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  await advance(30);
  assert.equal(await status(),"Tab hidden");
  const practice = await verifyReplay(await download());
  assert.deepEqual([practice.tick,practice.level,practice.assists],[1,1,1]);
  await noBest();
  console.log("Tempest keyboard, mouse, remap, blur, pause, event probes, reset and Practice passed");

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
  const points = [await contact(1,"move",.8),await contact(2,"aim",.5,.2),await contact(3,"jump")];
  await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:points});
  await advance(4);
  await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
  await advance(1);
  file = await download();
  const held = B.fire|B.jump;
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
  assert.equal(await page.inputValue("#presentation"),"spectacle");
  for (let n=0;n<5;n++) await pad([15]);
  assert.equal(await page.inputValue("#presentation"),"spectacle");
  await pad([15,0]);
  assert.equal(await status(),"Ready");
  await pad();
  for (let n=0;n<6;n++) await pad([],[-1,0,0,0]);
  assert.equal(await page.inputValue("#presentation"),"enhanced");
  await pad();
  for (let n=0;n<6;n++) await pad([],[1,0,0,0]);
  assert.equal(await page.inputValue("#presentation"),"spectacle");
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
    {...idle,held:B.swap,pressed:B.swap}]);
  await verifyReplay(file);
  await upload({schema:7,lab:"breach"});
  await waitText("status","Replay rejected");
  console.log("Tempest multitouch, cancellation, simulated pad selection, neutral and disconnect passed");

  // The same commands should survive one changed setting at a time. Drive
  // the actual unmuted transport, a suspended context and a missing device.
  let reference;
  for (const variant of ["baseline","viewport","animation","motion","shake","flashes",
    "live","muted","suspended","unavailable","batch"]) {
    await fresh("survival");
    await page.locator("#lab summary").click();
    if (variant==="viewport") await page.setViewportSize({width:690,height:540});
    if (["motion","animation"].includes(variant)) await page.evaluate(id=>{
      const range = document.getElementById(id);
      range.value = id==="motion"?"0":"200";
      range.dispatchEvent(new Event("input"));
    },variant==="animation"?"speed":"motion");
    if (["shake","flashes"].includes(variant)) await click(variant);
    if (variant==="unavailable") await page.evaluate(()=>{
      window.AudioContext = class { constructor() { throw Error("Output unavailable"); } };
    });
    if (variant==="suspended") await page.evaluate(()=>{
      window.AudioContext = class extends AudioContext {
        constructor() { super(); window.output = this; }
      };
    });
    if (["live","muted","suspended","unavailable"].includes(variant)) {
      await click("sound");
      await waitText("sound",variant==="unavailable"?"Sound off":"Sound on");
      if (variant==="muted") { await click("sound"); await waitText("sound","Sound off"); }
      if (variant==="suspended") await page.evaluate(()=>window.output.suspend());
    }
    await start("restart");
    await kb.down("j");
    await page.evaluate(n=>{
      for (let i=0;i<240;i+=n) advance(n);
    },variant==="batch"?6:1);
    await kb.up("j");
    const info = await metrics();
    if (variant==="unavailable") assert.match(info,/Audio unavailable/);
    if (variant==="suspended") assert.match(info,/Audio suspended/);
    if (variant==="live") assert.match(info,/Audio running\nVoices .+peak [1-9]/);
    if (variant==="muted") assert.match(info,/Audio running · muted/);
    if (variant==="animation") assert.match(info,/Pose .+2\.0×/);
    const observed = await download();
    reference ??= observed;
    assert.deepEqual(observed,reference,variant);
    const run = await verifyReplay(observed);
    assert(run.wave>=1 && run.shots>10);
    await noBest();
    if (variant==="viewport") await page.setViewportSize({width:1440,height:960});
  }
  console.log("Tempest Survival, styles, frame partitions and audio output states",reference.digest);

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
    // Batch the remaining DOM transitions in the page. Every input still
    // passes through the controls, fixed clock and confirmed-event consumers.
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
  const styles = ["classic","enhanced","spectacle"];
  for (const mode of ["assisted","campaign",...CATEGORIES]) {
    const category = mode==="assisted"?"any":mode;
    const inputs = route(category);
    if (mode==="assisted") inputs[0].pressed |= B.next;
    let comparison;
    for (const style of mode==="assisted"?["enhanced"]:styles) {
      await fresh(category,style);
      if (style==="spectacle") {
        await click("shake");
        await click("flashes");
      }
      await start("restart");
      await pilot(inputs);
      const outcome = await status();
      const exported = await download();
      assert.equal(exported.inputs.length,inputs.length);
      for (let n=0;n<inputs.length;n++) assert.deepEqual(exported.inputs[n],inputs[n],"tick "+(n+1));
      assert.equal(outcome,"Campaign clear");
      comparison ??= exported;
      assert.deepEqual(exported,comparison,"receipt mismatch for "+mode+" "+style);
      if (mode==="campaign" || mode==="assisted") {
        const state = await verifyReplay(exported);
        assert.equal(state.ended,"won");
        if (mode==="assisted") {
          assert.equal(state.assists,1);
          await waitText("note","ineligible");
          await assert.rejects(verifyRun(exported,category),/category not completed/);
        }
        await noBest();
      } else {
        await waitText("note",style==="classic"?"New verified":"Personal best retained");
        const key = recordKey("flow",category);
        const packed = await page.evaluate(k=>localStorage.getItem(k),key);
        assert.deepEqual(JSON.parse(browserStorage({getItem:()=>packed}).getItem(key)),exported);
        const result = await verifyRun(exported,category);
        assert.equal(await page.textContent("#clock"),formatTicks(result.ticks));
        assert.equal(result.splits.length,LEVELS.length);
        assert.deepEqual(await page.locator("#stages li b").allTextContents(),result.splits.map(formatTicks));
        if (style==="classic") races.push({category,key,exported});
      }
      console.log("Tempest",mode,style,inputs.length,exported.digest);
    }
  }
  assert.equal(await page.evaluate(()=>localStorage.length),2);
  const lengths = await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k).length),races.map(r=>r.key));
  console.log("Tempest two PBs shared across three styles, characters",lengths.join(", "));
  for (const {category,key,exported} of races) {
    await fresh(category,"spectacle");
    await waitText("note","Verified local");
    await start();
    await advance(32);
    const before = await download(), plain = await picture();
    await click("ghost");
    await advance(0);
    assert.notEqual(await picture(),plain);
    assert.deepEqual(await download(),before);
    await page.evaluate(k=>localStorage.removeItem(k),key);
    await upload(exported);
    await waitText("status","Verified replay");
    await advance(0);
    await advance(80);
    await page.selectOption("#presentation","classic");
    await advance(exported.inputs.length-80);
    assert.equal(await status(),"Replay complete");
    assert.deepEqual(await download(),exported);
    await upload({...exported,digest:"0".repeat(64)});
    await waitText("status","Replay rejected");
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
  }
  console.log("Tempest campaigns, races, visual ghost, PB reload, playback and tamper rejection passed");
},process.argv[2]);
