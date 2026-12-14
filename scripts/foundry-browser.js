import assert from "node:assert/strict";
import {checkBrowser,browserControls} from "./browser.js";
import {examples} from "../foundry/examples.js";
import {compile,canonical,parseProject} from "../foundry/schema.js";
import {record,verify} from "../foundry/replay.js";
import {route} from "./foundry-routes.js";

// Real pointer interactions with native layout and animation first. Later
// control only rAF timestamps to compare exact keyboard histories with Bun.
function controlledClock() {
  let now=5000, next=0;
  const callbacks=new Map();
  window.requestAnimationFrame=fn=>{callbacks.set(++next,fn);return next;};
  window.cancelAnimationFrame=id=>callbacks.delete(id);
  window.advance=ticks=>{
    now+=ticks*1000/60;
    const pending=[...callbacks.values()];
    callbacks.clear();
    for (const cb of pending) cb(now);
  };
}

await checkBrowser(async(page,base)=>{
  page.setDefaultTimeout(7000);
  const {click,download,upload,advance,waitText,status}=browserControls(page);
  const ready=()=>waitText("fingerprint","SHA-256");
  const world=(x,y)=>page.locator("#scene").evaluate((c,[x,y])=>{
    const r=c.getBoundingClientRect(),m=JSON.parse(c.dataset.world);
    return [r.x+m.x+x*m.z,r.y+m.y+y*m.z];
  },[x,y]);
  const drag=async(from,to,cancel=false)=>{
    await page.mouse.move(...await world(...from));
    await page.mouse.down();
    await page.mouse.move(...await world(...to),{steps:5});
    if (cancel) await page.dispatchEvent("#scene","pointercancel",{pointerId:1});
    await page.mouse.up();
  };
  const field=async(selector,value)=>{
    await page.fill(selector,String(value));
    await page.keyboard.press("Enter");
  };
  const tape=async()=>{
    const event=page.waitForEvent("download");
    await click("replayExport");
    return Bun.file(await (await event).path()).json();
  };
  const importTape=r=>page.setInputFiles("#replayImport",{
    name:"clip.json",mimeType:"application/json",buffer:Buffer.from(canonical(r))
  });
  await page.goto(base+"labs/index.html");
  await page.click('a[href="../foundry/index.html"]');
  await ready();
  for (const [width,height] of [[1280,800],[390,844],[1440,960]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>{
      const c=document.getElementById("scene"),m=JSON.parse(c.dataset.world);
      return c.height===c.clientHeight && m.y+384*m.z<=c.height-38;
    },null,{polling:25});
  }
  assert.deepEqual(await download(),examples[0]);
  await click("tree");
  await page.click('[data-entity="scout"]');
  await click("copy");
  await page.click('[data-level="ferry"]');
  assert(await page.isDisabled("#paste"));
  await page.click('[data-level="skyline"]');
  await click("tools");
  await drag([92,223],[138,351]);
  await waitText("summary","1 selected");
  await page.keyboard.down("Shift");
  await page.mouse.click(...await world(218,260));
  await page.keyboard.up("Shift");
  await waitText("summary","2 selected");
  await drag([112,344],[136,344],true);
  await waitText("history","Undo 0");
  assert.deepEqual(await download(),examples[0]);
  await drag([112,344],[136,344]);
  await waitText("history","Undo 1");
  const edited=await download();
  for(const id of ["supplies","scout"]) {
    const locate=p=>p.levels[0].entities.find(e=>e.id===id);
    assert.equal(locate(edited).x,locate(examples[0]).x+24);
  }
  await page.keyboard.press("Control+z");
  assert.deepEqual(await download(),examples[0]);
  await page.mouse.click(...await world(230,280));
  await drag([344,288],[368,304]);
  const platform=(await download()).levels[0].entities.find(e=>e.id==="mezzanine");
  assert.deepEqual([platform.w,platform.h],[192,32]);
  await click("undo");
  await click("new");
  await page.fill("#name","Aerial Yard");
  await page.selectOption("#lab","sector");
  await page.click("#create");
  await ready();
  const initial=await download();
  assert.equal(initial.name,"Aerial Yard");
  await page.click('[data-kind="solid"]');
  await page.mouse.click(...await world(280,200));
  await waitText("history","Undo 1");
  await field('[data-field="x"]',240);
  await page.keyboard.press("Control+c");
  await page.keyboard.press("Control+v");
  await waitText("history","Undo 3");
  const saved=parseProject(canonical(await download()));
  assert.equal(saved.levels[0].entities.length,5);
  await page.keyboard.press("Delete");
  await click("undo");
  assert.deepEqual(await download(),saved);
  await click("redo");
  await click("addLevel");
  await waitText("levelCount","2");
  await click("undo");
  await click("undo");
  assert.deepEqual(await download(),saved);
  await page.reload();
  await ready();
  assert.deepEqual(await download(),saved);
  await click("duplicate");
  const duplicate=await download();
  assert.notEqual(duplicate.id,saved.id);
  await upload({...saved,schema:999});
  await waitText("notice","schema");
  assert.deepEqual(await download(),duplicate);
  await upload(saved);
  await waitText("status","Imported");
  await ready();
  assert.deepEqual(await download(),saved);
  await click("tune");
  await click("pin");
  await field('[data-param="speed"]',320);
  await ready();
  await click("compare");
  await waitText("panel","B · 180 ticks");
  assert.equal((await download()).params.speed,320);
  await click("play");
  await page.keyboard.down("d");
  await page.waitForFunction(()=>parseInt(document.querySelector("#tick").textContent.slice(5))>5);
  await page.keyboard.up("d");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Delete");
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  assert.equal(await status(),"Paused");
  const partial=await tape();
  assert(partial.inputs.some(i=>i.x===1));
  await click("restart");
  await click("observer");
  assert.equal(await status(),"Paused");
  await page.keyboard.press("Escape");
  assert.equal(await status(),"Paused");
  // Defer a File read until a subsequent import has been refused.
  // The stale successful read must not replace the active transport.
  await page.evaluate(()=>{
    const read=File.prototype.arrayBuffer;
    File.prototype.arrayBuffer=async function() {
      const data=await read.call(this);
      if (this.name==="deferred.json") await new Promise(resolve=>{window.releaseRead=resolve;});
      return data;
    };
  });
  await page.setInputFiles("#replayImport",{
    name:"deferred.json",mimeType:"application/json",buffer:Buffer.from(canonical(partial))
  });
  await page.waitForFunction(()=>!!window.releaseRead);
  await importTape({});
  await waitText("verify","Refused");
  await page.evaluate(()=>window.releaseRead());
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.equal(await page.textContent("#mode"),"PLAYTEST");
  assert.match(await page.textContent("#verify"),/Refused/);
  await click("overlay");
  await click("edit");
  const changed=await download();
  assert.equal(changed.params.speed,320);
  assert.equal(changed.levels[0].entities.length,5);
  await verify(await compile(changed),partial);
  await click("undo");
  await ready();
  await click("play");
  await importTape(partial);
  await waitText("verify","Refused");
  await click("edit");
  await click("open");
  await page.locator("#templates button").nth(1).click();
  await ready();
  await click("tree");
  await page.click('[data-entity="floodgate"]');
  await page.click('[data-link="valve"]');
  await ready();
  const linked=(await download()).levels[0].entities.find(e=>e.id==="floodgate");
  assert.deepEqual(linked.links,["scale"]);
  await click("undo");
  assert.deepEqual(await download(),examples[1]);
  await click("art");
  await page.click('#panel button:has-text("Sunset")');
  await page.click('#panel button:has-text("Glacier")');
  await page.evaluate(()=>{
    const slots=Object.keys(localStorage).filter(k=>k.startsWith("arcade2.foundry.1/relay/"));
    const newest=slots.sort((a,b)=>parseInt(localStorage[b])-parseInt(localStorage[a]))[0];
    localStorage[newest]="damaged";
  });
  await page.reload();
  await waitText("notice","Damaged");
  assert.equal((await download()).palette.terrain,"#bd5069");
  // Restore the exact built-in project after this deliberate corruption test.
  page.once("dialog",d=>d.accept());
  await upload(examples[1]);
  await waitText("status","Imported");
  await ready();
  console.log("Foundry canvas, groups, cancellation, resize, storage, import, A/B, focus, stale replay and wiring passed");

  await page.addInitScript(controlledClock);
  await page.reload();
  await ready();
  for(const project of examples) {
    await upload(project);
    await waitText("status","Imported");
    await ready();
    const c=await compile(project);
    for (const [index,level] of project.levels.entries()) {
      const frames=route(project.id,index);
      const expected=await record(c,index,frames);
      await page.evaluate(id=>document.querySelector('[data-level="'+id+'"]').click(),level.id);
      await click("play");
      await advance(0);
      const buttons=project.lab==="sector"?[[1,"Space"],[2,"j"],[16,"w"],[32,"s"]]:
        [[1,"Space"],[2,"Shift"],[4,"e"],[8,"q"]];
      let pressed=[];
      for (let t=0;t<frames.length;) {
        const {x,held}=frames[t];
        const keys=buttons.filter(([bit])=>bit&held).map(([,key])=>key);
        if (x) keys.push(x<0?"a":"d");
        for (const key of pressed) if (!keys.includes(key)) await page.keyboard.up(key);
        for (const key of keys) if (!pressed.includes(key)) await page.keyboard.down(key);
        pressed=keys;
        let end=t+1;
        while (end<frames.length && frames[end].x===x && frames[end].held===held) end++;
        await advance(end-t);
        t=end;
      }
      for (const key of pressed) await page.keyboard.up(key);
      assert.equal(await status(),"won",level.id);
      const captured=await tape();
      assert.deepEqual(captured,expected);
      await importTape(captured);
      await waitText("mode","REPLAY");
      await advance(0);
      await advance(frames.length);
      assert.equal(await status(),"won");
      assert.deepEqual(await tape(),expected);
      await click("edit");
      console.log("Foundry",project.id,level.id,expected.tick,expected.hash);
    }
  }
  assert(await page.evaluate(()=>Object.keys(localStorage).every(k=>k.startsWith("arcade2.foundry.1/"))));
  // Simulate denied browser storage, including access to the storage object.
  await page.addInitScript(()=>Object.defineProperty(window,"localStorage",{get(){throw Error("Storage denied");}}));
  await page.reload();
  await ready();
  await click("save");
  await waitText("saved","Unsaved");
  assert.deepEqual(await download(),examples[0]);
  console.log("Foundry isolated storage and export after denial passed");
},process.argv[2]);
