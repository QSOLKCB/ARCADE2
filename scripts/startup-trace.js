import assert from "node:assert/strict";

export const entries=["index.html","platform/index.html","iron/index.html","resistance/index.html",
  "brawler/index.html","kinetic/index.html","breach/index.html","tempest/index.html","lancer/index.html",
  "foundry/index.html"];

// Installed before navigation. No clock, input or rendering API is replaced.
export async function tracePage(page) {
  const issues=[];
  page.on("console",m=>{if (m.type()==="error") issues.push(["console",m.text(),m.location()]);});
  page.on("pageerror",e=>issues.push(["exception",e.stack||String(e)]));
  page.on("requestfailed",r=>issues.push(["failed",r.url(),r.failure()?.errorText]));
  page.on("response",r=>{if (r.status()>=400) issues.push(["response",r.url(),r.status()]);});
  await page.addInitScript(()=>{
    const samples=[];
    const sample=(event,detail)=>samples.push({event,ms:performance.now(),focus:document.hasFocus(),
      active:document.activeElement?.id,visibility:document.visibilityState,detail});
    window.arcadeStartup=samples;
    for (const event of ["blur","focus","pageshow","load","DOMContentLoaded","visibilitychange"])
      window.addEventListener(event,()=>sample(event));
    addEventListener("unhandledrejection",e=>sample("unhandledrejection",String(e.reason)));
    addEventListener("click",e=>{
      if (e.target.closest?.("#start,#play")) {
        sample("click");
        window.addEventListener("click",()=>sample("afterClick",document.getElementById("status")?.textContent),{once:true});
      }
    },true);
  });
  return issues;
}

async function inspect(page) {
  return page.evaluate(()=>{
    const nav=performance.getEntriesByType("navigation")[0];
    const marks=Object.fromEntries(performance.getEntriesByType("mark")
      .filter(m=>m.name.startsWith("arcade:")).map(m=>[m.name.slice(7),m.startTime]));
    const text=id=>document.getElementById(id)?.textContent;
    return {url:location.href,timeOrigin:performance.timeOrigin,navigationStart:nav?.startTime,
      interactive:nav?.domInteractive,domReady:nav?.domContentLoadedEventEnd,load:nav?.loadEventEnd,
      marks,observed:performance.now(),trace:window.arcadeStartup,ready:document.readyState,
      focus:document.hasFocus(),visibility:document.visibilityState,active:document.activeElement?.id,
      status:text("status"),clock:text("clock")||text("runclock")||text("tick")||text("metrics")?.split("\n")[0]};
  });
}

export async function visit(page,base,url,issues,row={}) {
  const foundry=url==="foundry/index.html";
  Object.assign(row,{expected:base+url,transport:base.startsWith("file:")?"file":"http",
    started:Date.now(),phase:"cabinet"});
  try {
    const link=page.locator('a[href="../'+url+'"]');
    await link.click();
    await page.waitForURL(base+url);
    assert.equal(page.url(),base+url);
    row.phase="start";
    await page.click(foundry?"#play":"#start");
    await page.keyboard.down("d");
    row.phase="first advancement";
    // Retain the A2-009 real-clock assertion and 30 s timeout. Do not retry
    // a refused press or wait for a performance mark before pressing Start.
    await page.waitForFunction(editor=>{
      const clock=document.getElementById("clock");
      const started=editor?/Tick\s+[1-9]/.test(document.getElementById("tick").textContent):
        clock?clock.textContent!=="00:00.000":/Tick\s+[1-9]/.test(document.getElementById("metrics").textContent);
      return document.getElementById("status").textContent==="Running" && started;
    },foundry,{timeout:30000});
    row.observation=await inspect(page);
    const {marks,trace}=row.observation;
    assert(marks.entry>=0 && marks.state>=marks.entry && marks.render>=marks.state,"Missing launch marks");
    assert(!trace.some(t=>t.event==="unhandledrejection"));
    row.phase="pause";
    await page.keyboard.press("Escape");
    await page.keyboard.up("d");
    assert.equal(await page.textContent("#status"),"Paused");
    row.phase="return";
    await page.locator('a[href$="labs/index.html"]').first().click();
    await page.waitForURL(base+"labs/index.html");
    row.issues=issues.splice(0);
    assert.deepEqual(row.issues,[]);
    row.phase="complete";
  } catch (e) {
    row.issues??=issues.splice(0);
    row.error=String(e.stack??e);
    row.failure=await inspect(page).catch(err=>({url:page.url(),unavailable:String(err)}));
    throw e;
  } finally {
    row.duration=Date.now()-row.started;
    if (row.error) console.error("STARTUP FAILURE",JSON.stringify(row));
  }
  return row;
}
