// Supply keyboard events and clock timestamps only. The page owns all game state.
import assert from "node:assert/strict";
import {browserControls, checkBrowser, manualFrames} from "./browser.js";
import {KEYS} from "../kinetic/input.js";
import {B, LEVELS} from "../kinetic/levels.js";
import {
  CATEGORIES, verifyRun, verifyReplay, recordKey, formatTicks, browserStorage
} from "../kinetic/records.js";
import {route} from "./kinetic-route.js";

// Group idle spans between key changes. A press without a hold becomes a
// complete down/up before the next tick, as on a fast physical tap.
function schedule(inputs) {
  let previous = [];
  const runs = [];
  for (const {x,held,pressed} of inputs) {
    const keys = x ? [x>0 ? "KeyD" : "KeyA"] : [];
    const taps = [];
    for (const [code,name] of Object.entries(KEYS)) {
      if (held & B[name]) keys.push(code);
      else if (pressed & B[name]) taps.push(code);
    }
    const up = previous.filter(code => !keys.includes(code));
    const down = keys.filter(code => !previous.includes(code));
    if (!up.length && !down.length && !taps.length && runs.length) runs.at(-1).ticks++;
    else runs.push({up,down,taps,ticks:1});
    previous = keys;
  }
  runs.push({up:previous,down:[],taps:[],ticks:0});
  return runs;
}

await checkBrowser(async (page,base,context) => {
  const {status, click, advance, waitText, download, upload} = browserControls(page);
  const kb = page.keyboard;
  const idle = {x:0, held:0, pressed:0};
  await page.addInitScript(manualFrames);
  await page.addInitScript(() => {
    window.fixture = [];
    Object.defineProperty(navigator,"getGamepads",{value:()=>window.fixture});
  });
  async function fresh(category="practice") {
    await page.goto(base+"kinetic/index.html");
    await page.selectOption("#runmode",category);
    await advance(0);
    assert.equal(await page.inputValue("#runmode"),category);
    assert.match(await page.textContent("#stage"),category === "challenge" ? /Split Current/ : /Mechanical Garden/);
  }
  async function start(id="start") {
    await click(id);
    await advance(0);
    assert.equal(await status(),"Running");
  }
  const picture = async () => Bun.SHA256.hash(await page.evaluate(()=>
    document.getElementById("world").toDataURL()),"hex");

  await fresh();
  await start();
  await click("sound");
  await waitText("sound","Sound on");
  await kb.down("d");
  await kb.press("Space");
  await advance(1);
  await kb.down("e");
  await advance(2);
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  assert.equal(await status(),"Focus lost");
  await advance(10);
  await start();
  await advance(1);
  await kb.up("d");
  await kb.up("e");
  await kb.press("Escape");
  await advance(10);
  assert.equal(await status(),"Paused");
  let file = await download();
  assert.deepEqual(file.inputs,[
    {...idle,x:1,pressed:B.jump}, {x:1,held:B.use,pressed:B.use}, {...idle,x:1,held:B.use}, idle
  ]);
  await verifyReplay(file);
  const original = await picture();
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
  assert.match(await page.textContent("#metrics"),/kinetic.*schema 6/);
  assert.deepEqual((await download()).inputs,[{...idle,pressed:B.use},idle]);
  await click("defaults");
  await start("restart");
  await advance(15);
  await kb.down("z");
  await advance(4);
  await kb.up("z");
  await kb.press("n");
  await advance(1);
  assert.match(await page.textContent("#stage"),/Conveyor Complex/);
  await page.evaluate(() => {
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  await advance(30);
  assert.equal(await status(),"Tab hidden");
  file = await download();
  assert.equal(file.inputs.length,20);
  const practice = await verifyReplay(file);
  assert.equal(practice.level,1);
  assert.equal(practice.rewinds,4);
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  console.log("KINETIC sound, tap, menu isolation, remap, blur, map, pause, practice rewind and visibility passed");

  await page.setViewportSize({width:390,height:844});
  await fresh();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await start();
  await page.locator("#touch").scrollIntoViewIfNeeded();
  const client = await context.newCDPSession(page);
  async function contact(id,action) {
    const r = await page.locator('[data-action="'+action+'"]').boundingBox();
    return {id,x:r.x+r.width/2,y:r.y+r.height/2};
  }
  const points = [await contact(1,"right"),await contact(2,"run"),await contact(3,"jump")];
  await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:points});
  await advance(4);
  await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
  await advance(1);
  file = await download();
  const held = B.run | B.jump;
  assert.deepEqual(file.inputs[0],{x:1,held,pressed:held});
  assert.deepEqual(file.inputs.at(-1),idle);
  await verifyReplay(file);

  await page.setViewportSize({width:1440,height:960});
  await fresh();
  async function pad(buttons=[],axes=[0,0,0,0]) {
    await page.evaluate(({buttons,axes}) => {
      const values = Array(16).fill(0);
      for (const i of buttons) values[i]=1;
      fixture[0] = {mapping:"standard",connected:true,id:"fixture",index:0,axes,buttons:values};
    },{buttons,axes});
    await advance(1);
  }
  await pad([0]);
  assert.equal(await status(),"Ready");
  await pad();
  await pad([0]);
  assert.equal(await status(),"Running");
  await advance(1);
  await pad();
  await pad([2],[1,0,0,0]);
  await kb.press("Escape");
  await kb.press("Escape");
  await advance(0);
  await advance(1);
  await pad();
  await pad([1]);
  await page.evaluate(()=>{fixture.length=0;});
  await advance(1);
  assert.equal(await status(),"Controller disconnected");
  file = await download();
  assert.deepEqual(file.inputs,[idle,idle,{x:1,held:B.use,pressed:B.use},idle,idle,
    {...idle,held:B.drop,pressed:B.drop}]);
  await verifyReplay(file);
  await upload({schema:5,lab:"street-reckoning"});
  await waitText("status","Replay rejected");
  console.log("KINETIC mobile width, simultaneous touch, cancellation, simulated pad, neutral and disconnect passed");

  await fresh("challenge");
  assert.equal(await page.isVisible(".splits"),false);
  assert.equal(await page.isVisible("#workshop"),true);
  assert.equal(await page.isVisible("#competitive"),false);
  assert.equal(await page.isVisible('[data-action="rewind"]'),false);
  assert.equal(await page.isVisible('[data-action="next"]'),false);
  await start();
  await advance(6);
  await kb.press("r");
  await advance(1);
  const reset = await verifyReplay(await download());
  assert.deepEqual([reset.category,reset.level,reset.resets],["challenge",0,1]);

  const races = [];
  for (const mode of ["campaign","challenge","assisted",...CATEGORIES]) {
    const category = mode === "assisted" ? "any" : mode;
    await fresh(category);
    await start();
    const inputs = route(category);
    // A single reset command is inert in a race. Complete the same course
    // anyway and check that even a valid receipt cannot earn a record.
    if (mode === "assisted") {
      inputs[0].held |= B.reset;
      inputs[0].pressed |= B.reset;
    }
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
    await page.evaluate(changes => {
      const canvas = document.getElementById("world");
      const key = (type,code) => canvas.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
      for (const {up,down,taps,ticks} of changes) {
        for (const code of up) key("keyup",code);
        for (const code of down) key("keydown",code);
        for (const code of taps) { key("keydown",code); key("keyup",code); }
        for (let n=ticks;n>0;n-=5) advance(Math.min(5,n));
      }
    },changes);
    for (const code of physical) await kb.up(code);
    const outcome = await status();
    const exported = await download();
    assert.equal(exported.inputs.length,inputs.length);
    for (let n=0;n<inputs.length;n++) assert.deepEqual(exported.inputs[n],inputs[n],"tick "+(n+1));
    assert.equal(outcome,mode === "challenge" ? "Challenge clear" : "Campaign clear");
    if (mode === "campaign" || mode === "challenge" || mode === "assisted") {
      const state = await verifyReplay(exported);
      assert.equal(state.ended,"won");
      if (mode === "challenge") {
        assert.deepEqual([state.level,state.secrets],[1,2]);
        assert.match(await page.textContent("#stage"),/Double Freight/);
        assert.match(await page.textContent("#plans"),/2\/2/);
        await upload(exported);
        await waitText("status","Verified replay");
        await advance(0);
        await advance(inputs.length);
        assert.equal(await status(),"Replay complete");
        assert.deepEqual(await download(),exported);
      }
      if (mode === "assisted") {
        assert.equal(state.assists,1);
        await waitText("note","ineligible");
        await assert.rejects(verifyRun(exported,category),/category not completed/);
      }
      assert.equal(await page.evaluate(()=>localStorage.length),0);
    } else {
      await waitText("note","New verified");
      const key = recordKey("operator",category);
      const packed = await page.evaluate(k=>localStorage.getItem(k),key);
      assert.deepEqual(JSON.parse(browserStorage({getItem:()=>packed}).getItem(key)),exported);
      const result = await verifyRun(exported,category);
      assert.equal(await page.textContent("#clock"),formatTicks(result.ticks));
      assert.equal(result.splits.length,LEVELS.length);
      assert.deepEqual(await page.locator("#stages li b").allTextContents(),result.splits.map(formatTicks));
      races.push({category,key,exported});
    }
    console.log("KINETIC",mode,inputs.length,exported.digest);
  }

  const lengths = await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k).length),races.map(r=>r.key));
  console.log("KINETIC PBs stored concurrently, characters",lengths.join(", "));
  for (const {category,key,exported} of races) {
    await fresh(category);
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
  console.log("KINETIC Campaign, Challenge, both races, PB reload, ghost, playback, isolation and tamper rejection passed");
},process.argv[2]);
