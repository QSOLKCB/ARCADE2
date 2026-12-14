// Optional local Chrome gate. Use the actual page and its event handlers.
// Manual timestamps accelerate long campaigns. No app state is injected.
import assert from "node:assert/strict";
import {browserControls, checkBrowser, manualFrames} from "./browser.js";
import {route} from "./brawler-route.js";
import {B,PROFILES} from "../brawler/actions.js";
import {KEYS} from "../brawler/input.js";
import {
  CATEGORIES, verifyRun, verifyReplay, recordKey, formatTicks, browserStorage
} from "../brawler/records.js";

function sequences(inputs) {
  const runs = [];
  for (const {x,y,held} of inputs) {
    const keys = [];
    if (x) keys.push(x > 0 ? "KeyD" : "KeyA");
    if (y) keys.push(y > 0 ? "KeyS" : "KeyW");
    for (const [code,name] of Object.entries(KEYS)) if (B[name] & held) keys.push(code);
    if (keys.join() === runs.at(-1)?.keys.join()) runs.at(-1).ticks++;
    else runs.push({keys,ticks:1});
  }
  return runs;
}

await checkBrowser(async (page,base,context) => {
  const {status,click,advance,waitText,download,upload} = browserControls(page);
  const kb = page.keyboard;
  await page.addInitScript(manualFrames);
  await page.addInitScript(() => {
    window.fixture = [];
    Object.defineProperty(navigator,"getGamepads",{value:() => window.fixture});
  });
  async function fresh(profile="juno",category="practice") {
    await page.goto(base+"brawler/index.html");
    await page.locator('[data-profile="'+profile+'"]').click();
    await page.selectOption("#runmode",category);
    await advance(0);
    assert.equal(await page.inputValue("#profile"),profile);
    assert.equal(await page.inputValue("#runmode"),category);
  }
  async function start(id="start") {
    await click(id);
    await advance(0);
    assert.equal(await status(),"Running");
  }

  await fresh();
  await start();
  await click("sound");
  await waitText("sound","Sound on");
  await kb.down("d");
  await kb.press("j"); // a complete tap between two animation frames
  await advance(1);
  await kb.down("l");
  await advance(2);
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  assert.equal(await status(),"Focus lost");
  await advance(10);
  await start();
  await advance(2);
  await kb.up("d");
  await kb.up("l");
  await kb.press("Escape");
  await advance(30);
  assert.equal(await status(),"Paused");
  let file = await download();
  assert.equal(file.inputs.length,5);
  assert.deepEqual(file.inputs[0],{x:1,y:0,held:0,pressed:B.light});
  assert.deepEqual(file.inputs[2],{x:1,y:0,held:B.kick,pressed:0});
  const idle = {x:0,y:0,held:0,pressed:0};
  assert.deepEqual(file.inputs[3],idle);
  await verifyReplay(file);

  await page.locator("#settings summary").click();
  for (const id of ["music","sfx"]) {
    await page.locator("#"+id).press("End");
    assert.equal(await page.inputValue("#"+id),"100");
    await page.locator("#"+id).press("Home");
    assert.equal(await page.inputValue("#"+id),"0");
  }
  for (const id of ["shake","flashes"]) {
    await page.locator("#"+id).uncheck();
    assert.equal(await page.locator("#"+id).isChecked(),false);
  }
  const rebind = page.locator('[data-bind="light"]');
  await rebind.click();
  await kb.press("Escape");
  assert.equal(await status(),"Mapping cancelled");
  await rebind.click();
  await kb.press("q");
  assert.equal(await status(),"Keys updated");
  await start("restart");
  await kb.press("q");
  await advance(1);
  await page.locator("#lab summary").press("Space");
  await advance(1);
  assert.match(await page.textContent("#metrics"),/street-reckoning.*schema 5/);
  assert.deepEqual((await download()).inputs,[{...idle,pressed:B.light},idle]);
  await click("defaults");
  await start("restart");
  await advance(3);
  await page.evaluate(() => {
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  await advance(30);
  assert.equal(await status(),"Tab hidden");
  assert.equal((await download()).inputs.length,3);
  console.log("Street sound, settings, quick tap, menu isolation, remap, pause, blur and visibility passed");

  await page.setViewportSize({width:390,height:844});
  await fresh("raven","survival");
  assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  await start();
  await page.locator("#touch").scrollIntoViewIfNeeded();
  const client = await context.newCDPSession(page);
  async function contact(id,action) {
    const r = await page.locator('[data-action="'+action+'"]').boundingBox();
    const dx = action === "stick" ? 0.24 : 0;
    return {id,x:r.x+r.width*(.5+dx),y:r.y+r.height*(.5-dx)};
  }
  const points = [await contact(1,"stick"),await contact(2,"guard"),await contact(3,"kick")];
  await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:points});
  await advance(4);
  await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
  await advance(1);
  file = await download();
  const held = B.guard | B.kick;
  assert.deepEqual(file.inputs[0],{x:1,y:-1,held,pressed:held});
  assert.deepEqual(file.inputs.at(-1),idle);
  assert.equal((await verifyReplay(file)).category,"survival");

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
  await pad([2],[1,-1,0,0]);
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
  assert.deepEqual(file.inputs,[idle,idle,{x:1,y:-1,held:B.light,pressed:B.light},idle,idle,
    {...idle,held:B.kick,pressed:B.kick}]);
  await verifyReplay(file);
  await upload({schema:4,lab:"iron-front-resistance"});
  await waitText("status","Replay rejected");
  console.log("Street mobile width, simultaneous touch, cancel, simulated pad, neutral and disconnect passed");

  const runs = [];
  for (const category of CATEGORIES) for (const profile of PROFILES) {
    await fresh(profile,category);
    await start();
    const inputs = route(category,profile);
    const schedule = sequences(inputs);
    // Drive the opening through Chrome, then dispatch the same transitions
    // within the page to avoid a driver round trip per input change.
    let held = [], elapsed = 0;
    while (elapsed < 240 && schedule.length) {
      const {keys,ticks} = schedule.shift();
      for (const code of held) if (!keys.includes(code)) await kb.up(code);
      for (const code of keys) if (!held.includes(code)) await kb.down(code);
      await advance(ticks);
      held = keys;
      elapsed += ticks;
    }
    await page.evaluate(({held,schedule}) => {
      const canvas = document.getElementById("world");
      const key = (type,code) => canvas.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
      for (const {keys,ticks} of schedule) {
        for (const code of held) if (!keys.includes(code)) key("keyup",code);
        for (const code of keys) if (!held.includes(code)) key("keydown",code);
        for (let n=ticks;n>0;n-=5) advance(Math.min(5,n));
        held = keys;
      }
      for (const code of held) key("keyup",code);
    },{held,schedule});
    for (const code of held) await kb.up(code);
    assert.equal(await status(),"Campaign clear");
    assert.equal(await page.textContent("#channel"),category === "100" ? "Live wire" : "Static");
    await waitText("note","New verified");
    const key = recordKey(profile,category);
    const packed = await page.evaluate(k=>localStorage.getItem(k),key);
    const exported = await download();
    assert.equal(exported.inputs.length,inputs.length);
    for (let n=0;n<inputs.length;n++) assert.deepEqual(exported.inputs[n],inputs[n],"tick "+(n+1));
    assert.deepEqual(JSON.parse(browserStorage({getItem:()=>packed}).getItem(key)),exported);
    const result = await verifyRun(exported,category);
    assert.equal(await page.textContent("#clock"),formatTicks(result.ticks));
    console.log("Street",profile,category,result.ticks,result.secrets,JSON.stringify(result.splits),exported.digest);
    runs.push({profile,category,key,exported});
  }
  const lengths = await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k).length),runs.map(r=>r.key));
  console.log("Six Street PBs stored concurrently, characters",lengths.join(", "));

  for (const {profile,category,key,exported} of runs) {
    await fresh(profile,category);
    await waitText("note","Verified local");
    // At spawn the live fighter covers the ghost. Remain still as the
    // recorded fighter advances, then toggle it at the same frozen tick.
    await start();
    await advance(32);
    const before = await download();
    const picture = async () => Bun.SHA256.hash(await page.evaluate(()=>
      document.getElementById("world").toDataURL()),"hex");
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
    assert.equal((await download()).digest,exported.digest);
    await upload({...exported,digest:"0".repeat(64)});
    await waitText("status","Replay rejected");
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
  }
  console.log("Street completions, ghost, PB reload, export, import, playback and tamper detection passed");
}, process.argv[2]);
