// Optional browser gate. Run with bun run browser [path/to/extracted/ARCADE2-0.3.0].
import assert from "node:assert/strict";
import {checkBrowser, manualFrames} from "./browser.js";
import {route} from "./iron-route.js";
import {recordKey, verifyRun, verifyReplay, formatTicks} from "../iron/records.js";
import {B} from "../core/input.js";

function sequences(inputs) {
  const runs = [];
  for (const {x,ax,ay,held} of inputs) {
    const keys = [];
    if (x) keys.push(x > 0 ? "d" : "a");
    if (ax) keys.push(ax > 0 ? "ArrowRight" : "ArrowLeft");
    if (ay) keys.push(ay > 0 ? "ArrowDown" : "ArrowUp");
    if (held & B.fire) keys.push("f");
    if (held & B.jump) keys.push("Space");
    if (held & B.crouch) keys.push("s");
    if (keys.join() === runs.at(-1)?.keys.join()) runs.at(-1).ticks++;
    else runs.push({keys, ticks:1});
  }
  return runs;
}

await checkBrowser(async (page, base, context) => {
  const status = () => page.textContent("#status");
  const click = id => page.evaluate(id => document.getElementById(id).click(), id);
  const advance = ticks => page.evaluate(n => {
    do { advance(Math.min(n, 5)); n -= 5; } while (n>0);
  }, ticks);
  const waitText = (id,text) => page.waitForFunction(([id,text]) =>
    document.getElementById(id).textContent.includes(text), [id,text], {polling:25,timeout:10000});
  const download = async () => {
    const promise = page.waitForEvent("download", {timeout:5000});
    await click("export");
    const file = await promise;
    return Bun.file(await file.path()).json();
  };
  const upload = r => page.setInputFiles("#import", {
    name:"recording.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(r))
  });

  // First exercise the real animation loop, actual rendered links and historical URLs.
  await page.goto(base + "labs/index.html");
  assert.equal(await page.locator("section a").count(), 3);
  for (const url of ["index.html","platform/index.html","iron/index.html"]) {
    const link = page.locator('a[href="../' + url + '"]');
    await link.click();
    assert.equal(page.url(), base+url);
    await page.click("#start");
    await page.keyboard.down("d");
    await page.waitForFunction(() => {
      const clock = document.getElementById("clock");
      const started = clock ? clock.textContent !== "00:00.000" :
        /Tick\s+[1-9]/.test(document.getElementById("metrics").textContent);
      return document.getElementById("status").textContent === "Running" && started;
    });
    await page.keyboard.press("Escape");
    await page.keyboard.up("d");
    assert.equal(await status(), "Paused");
    await page.locator('a[href$="labs/index.html"]').first().click();
  }
  if (base.startsWith("http")) {
    await page.goto(base);
    assert.match(await page.title(), /Flow/);
    assert.equal((await context.request.get(base + "DONORS.json")).status(), 404);
  }
  console.log("Selector, historical navigation, real animation loop, pause passed");

  await page.addInitScript(manualFrames);
  await page.addInitScript(() => {
    window.fixture = [];
    Object.defineProperty(navigator,"getGamepads",{value:() => window.fixture});
  });
  const fresh = async () => {
    await page.goto(base + "iron/index.html");
    await advance(0);
    await page.evaluate(() => { document.getElementById("lab").open = true; });
  };
  await fresh();
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await click("start");
  await advance(0);
  const client = await context.newCDPSession(page);
  const point = async (id,action,dx=0,dy=0) => {
    const r = await page.locator('[data-action="' + action + '"]').boundingBox();
    return {id,x:r.x+r.width/2+dx,y:r.y+r.height/2+dy};
  };
  const left = await point(1,"left");
  const up = await point(2,"stick",24,-24);
  const jump = await point(3,"jump");
  const touch = (type,touchPoints) => client.send("Input.dispatchTouchEvent",{type,touchPoints});
  await touch("touchStart",[left,up,jump]);
  await advance(8);
  await touch("touchCancel",[]);
  await advance(2);
  let file = await download();
  assert.deepEqual(file.inputs[0],{x:-127,ax:1,ay:-1,held:B.fire|B.jump,pressed:B.fire|B.jump});
  assert.equal(file.inputs.at(-1).held,0);
  await verifyReplay(file);

  await page.setViewportSize({width:1440,height:960});
  await click("restart");
  await advance(0);
  const rect = await page.locator("#world").boundingBox();
  await page.mouse.move(rect.x+rect.width*.9,rect.y+rect.height*.8);
  await page.mouse.down();
  await advance(4);
  await page.mouse.up();
  await advance(2);
  file = await download();
  assert.equal(file.inputs[0].held,B.fire);
  assert.equal(file.inputs[0].ax,1);
  assert.equal(file.inputs.at(-1).held,0);
  console.log("Mobile layout, simultaneous touch, diagonal aim, cancellation, mouse fire passed");

  await page.evaluate(() => {document.getElementById("settings").open = true;});
  await page.locator("#mapping button").nth(4).click();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  assert.equal(await page.locator("#mapping button").nth(4).textContent(),"Fire · F");
  await click("restart");
  await advance(0);
  await page.locator("#showtouch").click();
  await page.keyboard.down("f");
  await advance(2);
  await page.keyboard.up("f");
  await page.evaluate(() => {
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  assert.equal(await status(),"Tab hidden");
  await advance(5);
  file = await download();
  assert.equal(file.inputs.length,2);
  assert.equal(file.inputs[0].held,B.fire);
  await click("sound");
  await waitText("sound","Sound on");
  await page.evaluate(() => document.querySelectorAll("#mapping button")[4].click());
  await page.keyboard.press("q");
  assert.equal(await status(),"Keys updated");
  await click("restart");
  await advance(0);
  await page.keyboard.down("q");
  await page.keyboard.down("d");
  await advance(12);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  assert.equal(await status(),"Focus lost");
  await advance(20);
  await click("start");
  await advance(0);
  await advance(3);
  await page.keyboard.up("d");
  await page.keyboard.up("q");
  file = await download();
  assert.equal(file.inputs.length,15);
  assert.equal(file.inputs[11].held, B.fire);
  assert.equal(file.inputs[12].held, 0);
  assert.equal(file.inputs[12].x, 0);
  await click("defaults");
  await click("restart");
  await advance(0);
  await page.evaluate(() => {
    fixture.push({mapping:"standard",connected:true,id:"test",index:0,axes:[1,0,0,-1],buttons:Array(16).fill(0)});
    fixture[0].buttons[7] = 1;
  });
  await advance(4);
  const neutral = () => page.evaluate(() => {fixture[0].axes.fill(0); fixture[0].buttons.fill(0);});
  await neutral();
  await advance(1);
  await page.evaluate(() => {fixture[0].axes=[-1,0,1,-1]; fixture[0].buttons[7]=1;});
  await advance(3);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await advance(0);
  await advance(2);
  await neutral();
  await advance(1);
  await page.evaluate(() => {fixture[0].buttons[0]=1;});
  await advance(1);
  await page.evaluate(() => {fixture.length=0;});
  await advance(1);
  assert.equal(await status(),"Controller disconnected");
  file = await download();
  assert.equal(file.inputs[0].held,0);
  assert.deepEqual(file.inputs[5],{x:-127,ax:1,ay:-1,held:B.fire,pressed:B.fire});
  assert.equal(file.inputs[8].held,0);
  assert.equal(file.inputs[11].pressed,B.jump);
  await verifyReplay(file);
  console.log("Sound toggle, remap, blur, restart, simulated pad neutral, resume and disconnect passed");

  for (const delay of ["read","digest"]) {
    await fresh();
    await page.evaluate(stage => {
      const input = document.getElementById("import"), onChange = input.onchange;
      input.onchange = event => { window.uploadFinished = onChange(event); };
      const [target, method] = stage === "read" ? [File.prototype,"text"] : [crypto.subtle,"digest"];
      const original = target[method];
      target[method] = async function (...args) {
        target[method] = original;
        await new Promise(resolve => { window.unblock = resolve; });
        return original.apply(this,args);
      };
    },delay);
    await upload(file);
    await page.waitForFunction(() => !!window.unblock, null, {polling:20});
    await click("restart");
    await page.evaluate(async () => { window.unblock(); await window.uploadFinished; });
    await advance(0);
    await advance(4);
    assert.equal(await status(),"Running");
    assert.equal(await page.textContent("#receipt"),"");
    assert.equal((await download()).inputs.length,4);
  }
  console.log("Visibility, menu focus, interrupted binding and stale import checks passed");

  for (const category of ["any","100"]) {
    await fresh();
    await page.selectOption("#runmode",category);
    await click("start");
    await advance(0);
    const inputs = route(category);
    let held = [];
    for (const run of sequences(inputs)) {
      for (const k of held) if (!run.keys.includes(k)) await page.keyboard.up(k);
      for (const k of run.keys) if (!held.includes(k)) await page.keyboard.down(k);
      await advance(run.ticks);
      held = run.keys;
    }
    for (const k of held) await page.keyboard.up(k);
    assert.equal(await status(),"Campaign clear");
    await waitText("note","New verified");
    const key = recordKey("flow",category);
    const stored = await page.evaluate(k => localStorage.getItem(k), key);
    const exported = await download();
    assert.deepEqual(JSON.parse(stored), exported);
    assert.deepEqual(exported.inputs, inputs);
    const result = await verifyRun(exported, category);
    assert.equal(await page.textContent("#clock"), formatTicks(result.ticks));
    console.log(category, result.ticks, result.splits, "SHA-256", exported.digest);

    // Load the saved PB in a new document, render it, then remove only this
    // harness's test record so that a playback write would be observable.
    await fresh();
    await page.selectOption("#runmode",category);
    await waitText("note","Verified local");
    const picture = () => page.evaluate(() => document.getElementById("world").toDataURL());
    await advance(0);
    const plain = await picture();
    await click("ghost");
    await advance(0);
    assert.notEqual(await picture(),plain);
    await page.evaluate(k => localStorage.removeItem(k),key);
    await upload(exported);
    await waitText("status","Verified replay");
    await advance(0);
    await advance(inputs.length);
    assert.equal(await status(),"Replay complete");
    const played = await download();
    assert.equal(played.digest,exported.digest);
    await upload({...exported,digest:"0".repeat(64)});
    await waitText("status","Replay rejected");
    assert.equal(await page.evaluate(k => localStorage.getItem(k),key), null);
  }
  console.log("Keyboard campaigns, PB reload, ghost, export, import, playback and tampering passed");
}, process.argv[2]);
