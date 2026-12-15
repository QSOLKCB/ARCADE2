// bun scripts/cabinet-browser.js [path/to/extracted/ARCADE2-1.0.0]
import assert from "node:assert/strict";
import {checkBrowser, manualFrames} from "./browser.js";
import {directory} from "../labs/cabinet.js";

await checkBrowser(async (page,base)=>{
  const url=base+"labs/index.html";
  const game=name=>base+(name==="flow"?"":name+"/")+"index.html";
  const selected=()=>page.getAttribute("#spotlight","data-selected");
  const press=key=>page.keyboard.press(key);
  const go=async(target,perform)=>{
    await Promise.all([page.waitForURL(target),perform()]);
    assert.equal(page.url(),target);
  };
  await page.goto(url);
  assert.match(await page.title(),/v1\.0\.0/);
  assert.equal(await page.locator("section a").count(),10);
  assert.equal(await page.locator("#topics button").count(),10);

  // Real pointer hit testing on every native link, including off-screen rows.
  for (const id of Object.keys(directory)) {
    await go(game(id),()=>page.click('[data-game="'+id+'"]'));
    await go(url,()=>page.locator('a[href$="labs/index.html"]:visible').first().click());
  }
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:840});
    const probes=await page.evaluate(()=>{
      const links=[...document.querySelectorAll("section a")];
      return links.map(a=>{
        a.focus({preventScroll:true});
        return [document.documentElement.scrollWidth,links[0].getBoundingClientRect().top+scrollY,
          document.querySelector("#spotlight").dataset.selected===a.dataset.game,
          a.querySelector("img").naturalWidth>0,
          document.querySelector("h1 path")!==null&&!document.querySelector('h1 path[d="undefined"]')];
      });
    });
    for(const values of probes) assert.deepEqual(values,[width,probes[0][1],true,true,true],String(width));
  }

  await page.mouse.move(0,0);
  await press("ArrowRight");
  assert.equal(await selected(),"lancer");
  await press("ArrowRight");
  await press("g");
  assert.match(await page.textContent("#panelTitle"),/Steel Tempest/);
  assert.match(await page.textContent("#modes"),/Spectacle/);
  await press("Escape");
  await press("o");
  await press("ArrowDown");
  await press("Enter");
  assert.match(await page.textContent("#panelTitle"),/Street Reckoning/);
  await go(game("brawler"),()=>page.click("#openGame"));
  await page.goto(url);
  await press("ArrowLeft");
  await go(game("foundry"),()=>press("Enter"));
  await page.setViewportSize({width:390,height:844});
  await page.goto(url);
  await page.tap('[data-game="kinetic"] + .details');
  assert.match(await page.textContent("#bindings"),/rewind/);
  await page.tap("#dismiss");
  await go(game("kinetic"),()=>page.tap('[data-game="kinetic"]'));

  // Sample exactly one controller frame at a time. A remains held in the
  // launched game so we can check that it requires a fresh neutral sample.
  await page.setViewportSize({width:1440,height:960});
  await page.addInitScript(manualFrames);
  await page.addInitScript(()=>{
    window.pad=(buttons=[],x=0,id="One")=>id?[{index:0,id,connected:true,mapping:"standard",
      axes:[x,0,0,0],buttons:Array.from({length:17},(_,i)=>Number(buttons.includes(i)))}]:[];
    window.pads=pad([0]);
    Object.defineProperty(navigator,"getGamepads",{value:()=>window.pads});
  });
  const sample=(keys=[],axis=0,frames=1,id)=>page.evaluate(([keys,axis,n,id])=>{
    window.pads=pad(keys,axis,id);
    for(let i=0;i<n;i++) advance(1);
  },[keys,axis,frames,id]);
  await page.goto(url);
  await sample([0],0,60);
  assert.equal(page.url(),url);
  await sample();
  await sample([15,0],0,120);
  assert.equal(await selected(),"tempest");
  await sample([],1,60);
  assert.equal(await selected(),"tempest");
  await sample();
  await sample([],1,120);
  assert.equal(await selected(),"brawler");
  await sample();
  await page.evaluate(()=>{dispatchEvent(new Event("blur"));dispatchEvent(new Event("focus"));});
  await sample([14],0,15);
  assert.equal(await selected(),"brawler");
  await sample();
  await sample([],0,1,"");
  await sample([0],0,10,"Replacement");
  assert.equal(page.url(),url);
  await sample();
  await sample([3]);
  await sample();
  await sample([12],0,45);
  await sample();
  await sample([0]);
  assert.match(await page.textContent("#panelTitle"),/Steel Tempest/);
  await sample();
  await sample([1]);
  assert.equal(await page.evaluate(()=>document.querySelector("#panel").open),false);
  assert.equal(await selected(),"tempest");
  await sample();
  await sample([2]);
  assert.equal(await page.evaluate(()=>document.querySelector("#panel").open),true);
  assert.match(await page.textContent("#panelTitle"),/Steel Tempest/);
  await sample();
  await go(game("tempest"),()=>sample([0]));
  await sample([0],0,4);
  assert.equal(await page.textContent("#status"),"Ready");
  await sample();
  await sample([0]);
  assert.equal(await page.textContent("#status"),"Running");
  console.log("Cabinet links, responsive selection, keyboard, guides, touch, controller and held launch passed");
},process.argv[2]);
