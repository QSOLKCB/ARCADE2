// Exercise the public pages with browser events. No imported app state, save
// edits or injected frames. Scripted animation timestamps accelerate long runs.
import assert from "node:assert/strict";
import {browserControls, checkBrowser, manualFrames} from "./browser.js";
import {route} from "./resistance-route.js";
import {KEYS} from "../resistance/input.js";
import {B} from "../resistance/actions.js";
import {verifyRun, verifyReplay, recordKey, formatTicks, browserStorage} from "../resistance/records.js";

function sequences(inputs) {
  const result = [];
  for (const {x,ax,ay,held,order} of inputs) {
    const keys = [];
    if (x) keys.push(x > 0 ? "d" : "a");
    if (ax) keys.push(ax > 0 ? "ArrowRight" : "ArrowLeft");
    if (ay) keys.push(ay > 0 ? "ArrowDown" : "ArrowUp");
    for (const [code,name] of Object.entries(KEYS)) {
      if (held & B[name]) keys.push(code.startsWith("Key") ? code.slice(3).toLowerCase() : code);
    }
    const prior = result.at(-1);
    if (!order && prior && !prior.order && keys.join() === prior.keys.join()) prior.ticks++;
    else result.push({keys,order,ticks:1});
  }
  return result;
}

await checkBrowser(async (page, base, context) => {
  const {status, click, advance, waitText, download, upload} = browserControls(page);
  const kb = page.keyboard;
  await page.addInitScript(manualFrames);
  await page.addInitScript(() => {
    window.fixture = [];
    Object.defineProperty(navigator,"getGamepads",{value:()=>window.fixture});
  });
  const fresh = async (profile="rotary",category="practice") => {
    await page.goto(base+"resistance/index.html");
    await page.selectOption("#profile",profile);
    await page.selectOption("#runmode",category);
    await advance(0);
  };
  const start = async (id="start") => {
    await click(id);
    await advance(0);
  };
  async function play(inputs) {
    let held = [];
    for (const {keys,order,ticks} of sequences(inputs)) {
      for (const k of held) if (!keys.includes(k)) await kb.up(k);
      for (const k of keys) if (!held.includes(k)) await kb.down(k);
      if (order === -1) await kb.press("n");
      if (order > 0) {
        // Each scheduled visit starts on the first locker and buys one item.
        for (let n=1;n<order;n++) await kb.press("ArrowRight");
        await kb.press("Enter");
      }
      await advance(ticks);
      held = keys;
    }
    for (const k of held) await kb.up(k);
  }

  await fresh();
  await start();
  await click("sound");
  await waitText("sound","Sound on");
  for (const id of ["music","sfx"]) {
    await page.locator("#"+id).press("End");
    assert.equal(await page.inputValue("#"+id),"100");
    await page.locator("#"+id).press("Home");
    assert.equal(await page.inputValue("#"+id),"0");
    await advance(14);
    await page.locator("#"+id).press("End");
  }
  await page.locator("#music").click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),"world");
  await kb.down("d");
  await kb.down("f");
  await kb.press("q");
  await kb.press("g");
  await advance(13);
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  assert.equal(await status(),"Focus lost");
  await advance(30);
  await start();
  await advance(2);
  await kb.up("d");
  await kb.up("f");
  let file = await download(), state = await verifyReplay(file);
  assert.equal(file.inputs.length,43);
  assert.equal(file.inputs.at(-1).held,0);
  assert.deepEqual([state.p.ax,state.p.ay,state.shots,state.secondaryShots],[1,-1,3,1]);
  await page.locator("#settings summary").click();
  await page.locator("#mapping button").first().click();
  await page.locator("#settings summary").click();
  await waitText("status","Mapping cancelled");
  await page.locator("#settings summary").click();
  await page.locator("#mapping button").first().click();
  await kb.press("t");
  assert.equal(await status(),"Keys updated");
  await start("restart");
  await kb.press("t");
  await advance(1);
  assert.equal((await download()).inputs[0].pressed,B.ccw);
  await click("defaults");
  await start("restart");
  await page.locator("#lab summary").press("Space");
  assert(await page.evaluate(()=>document.querySelector("#lab").open));
  const r = await page.locator("#world").boundingBox();
  await page.mouse.click(r.x+r.width*.9,r.y+r.height*.8);
  await advance(1);
  file = await download();
  assert.equal(file.inputs[0].pressed,B.fire);
  assert.equal(file.inputs[0].ax,1);
  await upload({schema:3,lab:"iron-front"});
  await waitText("receipt","Classic");
  assert.equal(await status(),"Replay rejected");

  await page.setViewportSize({width:390,height:844});
  await start("restart");
  const client = await context.newCDPSession(page);
  const point = async (id,action,offset=0) => {
    const box = await page.locator('[data-action="'+action+'"]').boundingBox();
    return {id,x:box.x+box.width/2+offset,y:box.y+box.height/2-offset};
  };
  await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[
    await point(1,"left"),await point(2,"stick",18),await point(3,"secondary")
  ]});
  await advance(5);
  await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
  await advance(1);
  file = await download();
  const both = B.fire|B.secondary;
  assert.deepEqual(file.inputs[0],{x:-127,ax:1,ay:-1,held:both,pressed:both,order:0});
  assert.equal(file.inputs.at(-1).held,0);
  await verifyReplay(file);
  console.log("Resistance audio controls, focus, rebinding, mouse, touch, Classic redirect passed");

  await page.setViewportSize({width:1440,height:960});
  await fresh("direct");
  await start();
  const any = route();
  await play(any.slice(0,any.findIndex(i=>i.order)));
  assert.equal(await status(),"Armoury");
  const balance = async () => parseInt(await page.textContent("#balance"));
  assert.equal(await balance(),6);
  await page.locator("#start").press("Enter");
  assert.equal(await status(),"Paused");
  await start();
  await advance(1);
  assert.equal(await balance(),6);
  await page.locator('[data-order="3"]').focus();
  await kb.press("ArrowRight");
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.order),"4");
  await kb.press("Space");
  await advance(1);
  assert.match(await page.textContent("#transaction"),/Rivet.*Purchased/);
  // Restart from fresh inputs to test cancellation and pad/touch purchases.
  await start("restart");
  await play(any.slice(0,any.findIndex(i=>i.order)));
  await kb.press("Enter");
  await kb.press("Escape");
  await advance(4);
  assert.equal(await status(),"Paused");
  await start();
  await advance(1);
  assert.equal(await balance(),6); // Pausing cancelled a pending order.
  await kb.down("Enter");
  await advance(3);
  await kb.up("Enter");
  await kb.press("Enter");
  await advance(1);
  assert.equal(await balance(),3);
  assert.match(await page.textContent("#transaction"),/Sold/);
  const pad = (buttons=[],axes=[0,0,0,0]) => page.evaluate(({buttons,axes}) => {
    const values = Array(16).fill(0);
    for (const i of buttons) values[i]=1;
    fixture[0] = {mapping:"standard",connected:true,id:"fixture",index:0,axes,buttons:values};
  },{buttons,axes});
  await pad([15,0]); // Newly connected while held.
  await advance(2);
  assert.equal(await balance(),3);
  await pad();
  await advance(1);
  await pad([15,0]);
  await advance(3);
  assert.equal(await balance(),1);
  assert.match(await page.textContent("#transaction"),/Prism.*Purchased/);
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  await page.locator('[data-order="8"]').tap();
  await advance(1);
  assert.equal(await balance(),0);
  await kb.down("f");
  await page.locator('[data-order="-1"]').tap();
  await advance(3);
  await kb.up("f");
  assert.equal(await status(),"Running");
  await pad();
  await advance(1);
  await pad([7,6],[-1,0,1,-1]);
  await advance(1);
  await page.evaluate(()=>{fixture.length=0;});
  await advance(1);
  assert.equal(await status(),"Controller disconnected");
  file = await download();
  const after = file.inputs.slice(file.inputs.findIndex(i=>i.order===-1)+1);
  assert.equal(after[0].held,0);
  assert.equal(after[0].x,0);
  assert.deepEqual(after.at(-1),{x:-127,ax:1,ay:-1,held:both,pressed:both,order:0});
  state = await verifyReplay(file);
  assert.deepEqual([state.level,state.upgrade,state.gun,state.ammo,state.shield],[1,1,"prism",35,476]);
  console.log("Resistance keyboard, simulated pad, touch armoury, rearming, duplicate, cancel and deploy passed");

  await page.setViewportSize({width:1440,height:960});
  const runs = [];
  for (const category of ["any","rescue","100"]) for (const profile of ["direct","rotary"]) {
    await fresh(profile,category);
    await start();
    const inputs = route(category,profile);
    await play(inputs);
    assert.equal(await status(),"Campaign clear");
    assert.match(await page.textContent("#brief"),category==="any" ? /Dead air/ : /Open frequency/);
    await waitText("note","New verified");
    const key = recordKey(profile,category);
    const stored = await page.evaluate(k=>localStorage.getItem(k),key);
    const exported = await download();
    assert.equal(exported.inputs.length,inputs.length);
    for (let n=0;n<inputs.length;n++) assert.deepEqual(exported.inputs[n],inputs[n],"tick "+(n+1));
    assert(stored.length < JSON.stringify(exported).length);
    assert.deepEqual(JSON.parse(browserStorage({getItem:()=>stored}).getItem(key)),exported);
    const result = await verifyRun(exported,category);
    assert.equal(await page.textContent("#clock"),formatTicks(inputs.length));
    console.log("Resistance",category,profile,result.ticks,JSON.stringify(result.splits),exported.digest);
    runs.push({profile,category,key,exported});
  }
  const chars = await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k).length),runs.map(r=>r.key));
  console.log("Six Resistance PBs stored concurrently, characters",chars.join(", "));

  for (const {profile,category,key,exported} of runs) {
    await fresh(profile,category);
    await waitText("note","Verified local");
    const picture = () => page.evaluate(()=>document.getElementById("world").toDataURL());
    const plain = await picture();
    await click("ghost");
    await advance(0);
    assert.notEqual(await picture(),plain);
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
  console.log("Resistance keyboard completions, ghost, PB, export, import and playback passed");
},process.argv[2]);
