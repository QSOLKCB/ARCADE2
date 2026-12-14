// DOM-only campaign driver. Feed key transitions through the normal input
// path and compare the resulting downloads against tick-zero reconstruction.
import assert from "node:assert/strict";
import {browserControls,checkBrowser,manualFrames} from "./browser.js";
import {B,LEVELS,PROFILES} from "../lancer/levels.js";
import {KEYS} from "../lancer/input.js";
import {verifyReplay,verifyRun,recordKey,formatTicks,browserStorage} from "../lancer/records.js";
import {route} from "./lancer-route.js";

const idle={x:0,y:0,held:0,pressed:0}, first=PROFILES[0];
function schedule(inputs) {
  const runs=[];
  let previous=[];
  for (const {x,y,held,pressed} of inputs) {
    const keys=[], taps=[];
    if (x) keys.push(x>0?"KeyD":"KeyA");
    if (y) keys.push(y>0?"KeyS":"KeyW");
    for (const [code,name] of Object.entries(KEYS)) {
      if (held&B[name]) keys.push(code);
      else if (pressed&B[name]) taps.push(code);
    }
    const up=previous.filter(code=>!keys.includes(code));
    const down=keys.filter(code=>!previous.includes(code));
    if (!up.length && !down.length && !taps.length && runs.length) runs.at(-1).ticks++;
    else runs.push({up,down,taps,ticks:1});
    previous=keys;
  }
  runs.push({up:previous,down:[],taps:[],ticks:0});
  return runs;
}

await checkBrowser(async(page,base,context)=>{
  const {status,click,advance,waitText,download,upload}=browserControls(page);
  await page.addInitScript(manualFrames);
  await page.addInitScript(()=>{
    window.fixture=[];
    Object.defineProperty(navigator,"getGamepads",{value:()=>window.fixture});
  });
  const kb=page.keyboard, text=id=>page.textContent("#"+id), value=id=>page.inputValue("#"+id);
  const picture=async()=>Bun.SHA256.hash(await page.evaluate(()=>
    document.getElementById("world").toDataURL()),"hex");
  const stored=()=>page.evaluate(()=>localStorage.length);
  async function fresh(category="practice",profile=first) {
    const [ship,difficulty]=profile.split("-");
    await page.goto(base+"lancer/index.html");
    await page.selectOption("#runmode",category);
    await page.selectOption("#ship",ship);
    await page.selectOption("#difficulty",difficulty);
    await advance(0);
    assert.equal(await value("runmode"),category);
    assert.equal(await value("profile"),profile);
    assert.equal(await status(),"Ready");
  }
  async function start(id="start") {
    await click(id);
    await advance(0);
    assert.equal(await status(),"Running");
  }

  await fresh();
  await page.locator("#lab summary").click();
  await click("path");
  assert.match(await text("reach"),/reachable states/);
  assert(await page.isVisible("#sample"));
  await page.selectOption("#difficulty","master");
  for (const reaction of [18,19]) {
    await page.evaluate(n=>{
      const slider=document.getElementById("reaction");
      slider.value=n;
      slider.dispatchEvent(new Event("change"));
    },reaction);
    assert.match(await text("reach"),reaction===18?/Yellow path/:/No escape/);
  }
  await page.selectOption("#difficulty","arcade");
  await start();
  await click("sound");
  await waitText("sound","Sound on");
  await kb.down("d");
  await kb.press("ArrowUp");
  await kb.press("j");
  await advance(1);
  await kb.up("d");
  await kb.down("k");
  await advance(20);
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  assert.equal(await status(),"Focus lost");
  await kb.up("k");
  await advance(10);
  await start();
  await advance(1);
  await kb.press("Escape");
  await advance(20);
  assert.equal(await status(),"Paused");
  const tap=await download();
  assert.deepEqual(tap.inputs[0],{...idle,x:1,y:-1,pressed:B.fire});
  assert.deepEqual(tap.inputs.at(-1),idle);
  assert.equal(tap.inputs.length,22);
  const paused=await verifyReplay(tap);
  assert.equal(paused.shots,1,"focus loss must not release a charged lance");
  const before=await picture();
  for (const id of ["hitboxes","formations","trajectories","exclusions"]) await click(id);
  assert.notEqual(await picture(),before);
  assert.deepEqual(await download(),tap);
  await start("restart");
  await kb.down("k");
  await advance(20);
  await kb.up("k");
  await advance(1);
  const released=await download();
  assert.equal(released.inputs.at(-1).pressed,B.release);
  assert.equal((await verifyReplay(released)).shots,1);
  await start();
  await page.locator("#settings summary").click();
  await waitText("status","Paused");
  const binding=page.locator('[data-bind="module"]');
  await binding.click();
  await kb.press("Escape");
  assert.equal(await status(),"Mapping cancelled");
  await binding.click();
  await kb.press("f");
  assert.equal(await status(),"Keys updated");
  await start("restart");
  await kb.press("f");
  await advance(1);
  await page.locator("#lab summary").press("Space");
  await advance(1);
  assert.deepEqual((await download()).inputs,[{...idle,pressed:B.module},idle]);
  await click("defaults");
  await start("restart");
  await kb.press("n");
  await advance(1);
  assert.match(await text("stage"),/02/);
  await page.evaluate(()=>{
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  await advance(30);
  assert.equal(await status(),"Tab hidden");
  const practice=await verifyReplay(await download());
  assert.deepEqual([practice.tick,practice.level,practice.assists],[1,1,1]);
  await page.selectOption("#runmode","any");
  await advance(0);
  assert.equal(await page.isVisible("#sample"),false);
  await page.locator("#lab summary").click();
  assert.equal(await page.isVisible("#hitboxes"),false);
  await advance(0);
  assert.doesNotMatch(await text("metrics"),/PRESSURE|CONTACTS|FORMATIONS/);
  assert.equal(await stored(),0);
  console.log("Lancer remap, pause, menu, focus, charge cancellation, Practice overlays and escape panel passed");

  await page.setViewportSize({width:390,height:844});
  await fresh();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const touchY=async()=>(await page.locator("#touch").boundingBox()).y;
  const atRest=await touchY();
  await start();
  await advance(165);
  assert.equal(await touchY(),atRest,"expired message must not displace touch controls");
  await start("restart");
  await page.locator("#touch").scrollIntoViewIfNeeded();
  const client=await context.newCDPSession(page);
  async function contact(id,action,x=.5,y=.5) {
    const r=await page.locator('[data-action="'+action+'"]').boundingBox();
    return {id,x:r.x+r.width*x,y:r.y+r.height*y};
  }
  const points=[await contact(1,"move",.8,.2),await contact(2,"fire"),await contact(3,"charge")];
  await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:points});
  await advance(20);
  await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
  await advance(1);
  const touch=await download(), held=B.fire|B.charge;
  assert.deepEqual(touch.inputs[0],{...idle,x:1,y:-1,held,pressed:held});
  assert.deepEqual(touch.inputs.at(-1),idle);
  assert.equal((await verifyReplay(touch)).shots,4);

  await page.setViewportSize({width:1440,height:960});
  await fresh("campaign");
  async function pad(buttons=[],x=0,y=0,count=1) {
    await page.evaluate(({buttons,x,y,count})=>{
      const values=Array(16).fill(0);
      for (const i of buttons) values[i]=1;
      fixture[0]={mapping:"standard",connected:true,id:"fixture",index:0,axes:[x,y,0,0],buttons:values};
      for (let i=0;i<count;i++) advance(1);
    },{buttons,x,y,count});
  }
  await pad([0,15],0,0,12);
  assert.equal(await status(),"Ready");
  assert.equal(await value("ship"),"lancer");
  await pad();
  await pad([15],0,0,18);
  await pad([15,0]);
  await pad([],-1,0,18); // no neutral
  assert.equal(await status(),"Ready");
  assert.equal(await value("ship"),"wraith");
  await pad();
  await pad([],-1,0,18);
  assert.equal(await value("ship"),"lancer");
  await pad();
  await pad([13],0,0,18);
  assert.equal(await value("runmode"),"practice");
  await pad();
  await pad([],0,-1,18);
  assert.equal(await value("runmode"),"campaign");
  await pad();
  await pad([5],0,0,18);
  assert.equal(await value("profile"),"lancer-expert-meridian");
  await pad();
  await pad([0]);
  assert.equal(await status(),"Running");
  await advance(1);
  await pad();
  await pad([7],1,-1);
  await kb.press("Escape");
  await kb.press("Escape");
  await advance(0);
  await advance(1);
  await pad();
  await pad([2]);
  await page.evaluate(()=>{fixture.length=0;});
  await advance(1);
  assert.equal(await status(),"Controller disconnected");
  const padRun=await download();
  assert.deepEqual(padRun.inputs,[idle,idle,{...idle,x:1,y:-1,held:B.fire,pressed:B.fire},idle,idle,
    {...idle,held:B.swap,pressed:B.swap}]);
  await verifyReplay(padRun);
  await upload({schema:8,lab:"tempest"});
  await waitText("status","Replay rejected");
  console.log("Lancer multitouch, cancellation, simulated pad, sustained D-pad / analogue menu, neutral and disconnect passed");

  let reference;
  for (const variant of ["default","spectacle","classic","live","batch","viewport"]) {
    await fresh("survival");
    await page.locator("#lab summary").click();
    if (variant==="viewport") await page.setViewportSize({width:690,height:540});
    if (variant==="classic" || variant==="spectacle") {
      await page.locator("#settings summary").click();
      await page.selectOption("#presentation",variant);
      if (variant==="spectacle") { await click("shake"); await click("flashes"); }
      else await page.evaluate(()=>{
        const input=document.getElementById("motion");
        input.value="0";
        input.dispatchEvent(new Event("input"));
      });
    }
    if (variant==="live") { await click("sound"); await waitText("sound","Sound on"); }
    await start("restart");
    await kb.down("j");
    await page.evaluate(n=>{
      for (let i=0;i<240;i+=n) advance(n);
    },variant==="batch"?6:1);
    await kb.up("j");
    const metrics=await text("metrics");
    assert.match(metrics,/PRESSURE/);
    assert(!metrics.includes("undefined"),metrics);
    if (variant==="live") assert.match(metrics,/Audio running/);
    const observed=await download();
    reference??=observed;
    assert.deepEqual(observed,reference,variant);
    assert((await verifyReplay(observed)).shots>10);
    assert.equal(await stored(),0);
  }
  await page.setViewportSize({width:1440,height:960});
  console.log("Lancer Survival, visual options, sound, viewport and frame partitions",reference.digest);

  async function pilot(inputs) {
    const transitions=schedule(inputs), physical=new Set();
    let elapsed=0;
    while (elapsed<240 && transitions.length) {
      const {up,down,taps,ticks}=transitions.shift();
      for (const code of up) { await kb.up(code); physical.delete(code); }
      for (const code of down) { await kb.down(code); physical.add(code); }
      for (const code of taps) await kb.press(code);
      await advance(ticks);
      elapsed+=ticks;
    }
    await page.evaluate(changes=>{
      const canvas=document.getElementById("world");
      const key=(type,code)=>canvas.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
      for (const {up,down,taps,ticks} of changes) {
        for (const code of up) key("keyup",code);
        for (const code of down) key("keydown",code);
        for (const code of taps) { key("keydown",code); key("keyup",code); }
        for (let n=ticks;n>0;n-=6) advance(Math.min(6,n));
      }
    },transitions);
    for (const code of physical) await kb.up(code);
  }

  const races=[];
  for (const [mode,profile] of [["campaign",first],["rush",PROFILES[7]],["assisted",first],
    ["any",PROFILES[4]],["100",PROFILES.at(-1)]]) {
    const category=mode==="assisted"?"any":mode;
    const inputs=route(category,profile);
    if (mode==="assisted") inputs[0]={...inputs[0],pressed:inputs[0].pressed|B.next};
    await fresh(category,profile);
    await start("restart");
    await pilot(inputs);
    assert.equal(await status(),"Campaign clear");
    const file=await download();
    assert.equal(file.inputs.length,inputs.length);
    for (let i=0;i<inputs.length;i++) assert.deepEqual(file.inputs[i],inputs[i],"tick "+(i+1));
    assert.equal(file.profile,profile);
    if (["campaign","rush","assisted"].includes(mode)) {
      const state=await verifyReplay(file);
      assert.equal(state.ended,"won");
      if (mode==="assisted") {
        assert.equal(state.assists,1);
        await waitText("note","ineligible");
        await assert.rejects(verifyRun(file,category),/category not completed/);
      }
      assert.equal(await stored(),0);
    } else {
      await waitText("note","New verified");
      const key=recordKey(profile,category);
      const packed=await page.evaluate(k=>localStorage.getItem(k),key);
      assert.deepEqual(JSON.parse(browserStorage({getItem:()=>packed}).getItem(key)),file);
      const result=await verifyRun(file,category);
      assert.equal(await text("clock"),formatTicks(result.ticks));
      assert.equal(result.splits.length,LEVELS.length);
      assert.deepEqual(await page.locator("#stages li b").allTextContents(),result.splits.map(formatTicks));
      races.push({category,profile,key,file});
    }
    console.log("Lancer",mode,profile,inputs.length,file.digest);
  }
  assert.equal(await stored(),2);
  for (const {category,profile,key,file} of races) {
    await fresh(category,profile);
    await waitText("note","Verified local");
    await start();
    await advance(36);
    const before=await download(), plain=await picture();
    await click("ghost");
    await advance(0);
    assert.notEqual(await picture(),plain);
    assert.deepEqual(await download(),before);
    await page.evaluate(k=>localStorage.removeItem(k),key);
    await fresh("campaign",first);
    await upload(file);
    await waitText("status","Verified replay");
    const [ship,difficulty]=profile.split("-");
    assert.equal(await value("ship"),ship);
    assert.equal(await value("difficulty"),difficulty);
    await advance(0);
    await advance(file.inputs.length);
    assert.equal(await status(),"Replay complete");
    assert.deepEqual(await download(),file);
    await upload({...file,digest:"0".repeat(64)});
    await waitText("status","Replay rejected");
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
  }
  console.log("Lancer profiles, records, splits, visual ghost, playback and tamper rejection passed");
},process.argv[2]);
