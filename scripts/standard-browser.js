// Optional local Chromium matrix. Run against HTTP and again with a path to
// the extracted portable directory. All inputs enter via the actual pages.
import assert from "node:assert/strict";
import {checkBrowser,manualFrames,browserControls} from "./browser.js";

const games = ["","platform","iron","resistance","brawler","kinetic","breach","tempest","lancer"];
const sizes = [[320,568],[390,844],[568,320],[844,390],[1024,720],[1440,960]];

await checkBrowser(async(page,base,context) => {
  page.setDefaultTimeout(8000);
  await page.emulateMedia({reducedMotion:"reduce"});
  const size = (width,height) => page.setViewportSize({width,height});
  const open = lab => page.goto(base+(lab ? lab+"/" : "")+"index.html");
  // Real frames first. A control must be on screen and receive the pointer
  // at its centre. Do not count hidden practice-only controls as visible.
  const obscured = () => page.evaluate(() => {
    const failed = [];
    for (const el of document.querySelectorAll("#world,#start,#restart,#expand,[data-action]")) {
      if (!el.getClientRects().length) continue;
      const {x,y,width,height,right,bottom} = el.getBoundingClientRect();
      if (x<-.1 || y<-.1 || right>innerWidth+.1 || bottom>innerHeight+.1 ||
          !el.contains(document.elementFromPoint(x+width/2,y+height/2))) failed.push(el.id||el.dataset.action);
    }
    return failed;
  });
  for (const lab of [...games,"foundry"]) {
    await open(lab);
    const label = lab || "flow";
    const link = page.getByRole("link",{name:"← Arcade cabinet",exact:true});
    assert.equal(await link.evaluate(el=>el.href),base+"labs/index.html",label);
    assert.equal(await page.locator("#shake:checked,#flashes:checked").count(),0);
    if (["tempest","lancer"].includes(lab)) assert.equal(await page.inputValue("#motion"),"0");
    for (const [w,h] of sizes) {
      await size(w,h);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+" overflow "+w);
      if ((!lab || lab==="platform") && w<=390) assert.deepEqual(await obscured(),[],label+" "+w);
    }
    if (lab==="foundry") continue;
    await page.click("#expand");
    await page.waitForFunction(()=>!!document.fullscreenElement);
    for (const [w,h] of sizes) {
      await size(w,h);
      assert.deepEqual(await obscured(),[],label+" fullscreen "+w);
    }
    await page.evaluate(()=>document.exitFullscreen());
    await page.waitForFunction(()=>!document.fullscreenElement);
  }
  console.log("Ten cabinet returns, six viewport sizes, nine fullscreen transitions and reduced-motion defaults passed");

  // Hold rAF while two different devices arrive between simulation ticks.
  await page.addInitScript(manualFrames);
  await page.addInitScript(()=>{
    window.pad={mapping:"standard",id:"A",index:0,axes:[0,0,0,0],buttons:Array(16).fill(0)};
    Object.defineProperty(navigator,"getGamepads",{value:()=>[pad]});
  });
  const {click,status,advance,waitText,download} = browserControls(page);
  const client = await context.newCDPSession(page);
  const touch = (type,touchPoints) => client.send("Input.dispatchTouchEvent",{type,touchPoints});
  const buttons = async (held=[],y=0,n=1) => page.evaluate(([held,y,n])=>{
    pad.buttons=pad.buttons.map((_,i)=>Number(held.includes(i)));
    pad.axes[1]=y;
    for(let i=0;i<n;i++) advance(0);
  },[held,y,n]);
  const key = page.keyboard;
  for (const lab of games) {
    const label = lab || "flow";
    await size(390,844);
    await open(lab);
    await buttons([0,13],0,10); // Launch gesture is already held on connect.
    assert.equal(await status(),"Ready",label);
    await buttons();
    if (["brawler","kinetic","breach","tempest","lancer"].includes(lab)) {
      const menu = () => page.locator("#runmode").evaluate(m=>[m.selectedIndex,m.length]);
      const [initial,count] = await menu();
      await buttons([0,13],0,24); // Direction and South in the same sample.
      assert.equal((await menu())[0],(initial+1)%count,label);
      assert.equal(await status(),"Ready",label);
      await buttons([], -1, 24); // No neutral sample yet.
      assert.equal((await menu())[0],(initial+1)%count,label);
      await buttons();
      await buttons([], -1, 24);
      assert.equal((await menu())[0],initial,label);
      await buttons();
    }
    await buttons([9,0,15],0,3);
    assert.equal(await status(),"Running",label);
    await advance(1);
    await buttons([], .08);
    await buttons([0]); // Unsampled edge from the outgoing controller.
    await page.evaluate(()=>{pad.id="B";});
    await advance(1);
    await buttons();
    const action = lab==="breach" ? "swap" : lab==="lancer" ? "fire" : "jump";
    const el = page.locator('[data-action="'+action+'"]');
    await el.evaluate(e=>e.scrollIntoView({block:"center"}));
    const r = await el.boundingBox(), x=r.x+r.width/2, y=r.y+r.height/2;
    await touch("touchStart",[{x,y,id:3}]);
    await touch("touchCancel",[]);
    await advance(1);
    await el.evaluate(e=>{
      e.addEventListener("pointerdown",ev=>{window.mouseId=ev.pointerId;},{once:true});
      e.addEventListener("lostpointercapture",()=>{window.captureLost=true;},{once:true});
    });
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+2,y);
    await el.evaluate(e=>e.releasePointerCapture(window.mouseId));
    await page.mouse.move(x+4,y);
    assert(await page.evaluate(()=>window.captureLost),label);
    await page.mouse.up();
    await advance(1);
    await touch("touchStart",[{x,y,id:4}]);
    await touch("touchEnd",[]);
    await advance(1);
    await advance(1);
    await key.down("d");
    const combat = ["iron","resistance"].includes(lab) ? "f" : ["breach","kinetic"].includes(lab) ? "Space" : "j";
    await key.down(combat);
    await advance(1);
    await key.press("Escape");
    assert.equal(await status(),"Paused",label);
    await advance(5);
    await key.press("Escape");
    await advance(0);
    await advance(1);
    await key.up("d");
    await key.up(combat);
    await page.evaluate(()=>{pad.connected=false;});
    await advance(1);
    assert.equal(await status(),"Controller disconnected",label);
    const {inputs} = await download();
    assert.equal(inputs.length,8,label);
    for (const i of [0,1,2,3,5,7]) {
      assert.deepEqual([inputs[i].x,inputs[i].held,inputs[i].pressed],[0,0,0],label+" neutral frame "+i);
    }
    assert(inputs[4].pressed && !inputs[4].held,label+" touch tap");
    assert(inputs[6].x>0 && inputs[6].held && inputs[6].pressed,label+" rollover");

    for (const [event,expected] of [["blur","Focus lost"],["pagehide","Page hidden"]]) {
      await click("restart");
      await page.evaluate(event=>window.dispatchEvent(new Event(event)),event);
      assert.equal(await status(),expected,label);
    }
    await click("restart");
    await page.evaluate(()=>{
      Object.defineProperty(document,"hidden",{configurable:true,value:true});
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert.equal(await status(),"Tab hidden",label);
    await page.evaluate(()=>{delete document.hidden;});
    // Compare same ordered input words under two presentation schedules.
    const observation = async step => {
      await click("restart");
      await advance(0);
      await key.down("d");
      await key.down(combat);
      for(let i=0;i<120;i+=step) await advance(step);
      await key.up(combat);
      await key.up("d");
      return download();
    };
    const first = await observation(5);
    await size(1440,960);
    await page.evaluate(()=>{
      for (const el of document.querySelectorAll("#map,#shake,#flashes")) el.click();
      for (const el of document.querySelectorAll("#camera,#presentation,#motion")) {
        if (el.type==="range") el.value=el.max;
        else el.selectedIndex=(el.selectedIndex+1)%el.length;
        el.dispatchEvent(new Event("input"));
        el.dispatchEvent(new Event("change"));
      }
    });
    const second = await observation(1);
    assert.equal(first.inputs.length,120,label);
    assert.deepEqual(first.inputs,second.inputs,label);
    assert.equal(first.digest,second.digest,label);
    console.log(label,"input lifecycle and two presentation schedules passed",second.digest);
  }
  await client.detach();
  await open("foundry");
  await waitText("fingerprint","SHA-256");
  await click("play");
  await advance(0);
  await page.focus("#pause");
  await key.press("Space");
  await advance(1);
  assert.equal(await status(),"Paused");
  assert.equal(await page.textContent("#tick"),"Tick 0");
  await key.press("Space");
  assert.equal(await status(),"Running");
  assert.equal(await page.evaluate(()=>document.activeElement.id),"scene");
  await page.evaluate(()=>window.dispatchEvent(new Event("pagehide")));
  assert.equal(await status(),"Paused");
  await click("restart");
  await advance(0);
  await advance(6);
  const saved = page.waitForEvent("download");
  await click("replayExport");
  const buffer = Buffer.from(await Bun.file(await (await saved).path()).arrayBuffer());
  await page.evaluate(()=>{
    const target = document.getElementById("replayImport"), onChange = target.onchange;
    target.onchange = e => { window.importComplete = onChange(e); };
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function() {
      const data = await read.call(this);
      if (this.name==="held.json") await new Promise(resolve=>{window.releaseFile=resolve;});
      return data;
    };
  });
  const upload = name => page.setInputFiles("#replayImport",{name,mimeType:"application/json",buffer});
  await upload("held.json");
  await page.waitForFunction(()=>!!window.releaseFile,null,{polling:25});
  await page.evaluate(()=>{
    window.dispatchEvent(new Event("blur"));
    window.releaseFile();
    return window.importComplete;
  });
  assert.equal(await page.textContent("#mode"),"PLAYTEST");
  assert.equal(await status(),"Paused");
  assert.match(await page.textContent("#verify"),/cancelled/);
  await upload("fresh.json");
  await page.evaluate(()=>window.importComplete);
  assert.equal(await page.textContent("#mode"),"REPLAY");
  console.log("Foundry native button keyboard activation, pagehide and deferred replay cancellation passed");
},process.argv[2]);
