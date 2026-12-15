// One append-only JSONL log per transport. Each worker owns its browser, so
// starting another foreground page cannot steal focus in the previous trial.
import {openSync,writeSync,closeSync} from "node:fs";
import assert from "node:assert/strict";
import {checkBrowser} from "./browser.js";
import {tracePage,entries,visit} from "./startup-trace.js";

const [transport,output,n="100",jobs="4"]=process.argv.slice(2);
const count=Number(n),workers=Number(jobs);
if (!transport||!output||!Number.isInteger(count)||count<2||count>1000||
    !Number.isInteger(workers)||workers<1||workers>8||workers>count)
  throw Error("Use bun scripts/startup.js http|extracted-directory new.jsonl [sweeps] [workers]");
const offline=transport==="http"?undefined:transport;
const fd=openSync(output,"wx");
const emit=data=>writeSync(fd,JSON.stringify(data)+"\n");
const rounds=[];
async function worker(worker) {
  await checkBrowser(async(initial,base,outer)=>{
    const browser=outer.browser();
    await initial.close();
    const open=async()=>{
      const ctx=await browser.newContext({viewport:{width:1440,height:960},hasTouch:true});
      const page=await ctx.newPage();
      const issues=await tracePage(page);
      await ctx.route("**/*",route=>{
        if (route.request().url().startsWith(base)) return route.continue();
        issues.push(["external",route.request().url()]);
        return route.abort();
      });
      if (offline) await ctx.setOffline(true);
      return {ctx,page,issues};
    };
    let retained;
    for(let i=worker;i<count;i+=workers) {
      const fresh=i<Math.ceil(count/2);
      const {ctx,page,issues}=fresh?await open():(retained??=await open());
      const round={worker,sweep:i+1,context:fresh?"fresh":"retained"};
      let passed=0;
      for(const url of entries) {
        const row={...round,expected:base+url,phase:"load cabinet"};
        try {
          if (page.url()!==base+"labs/index.html") await page.goto(base+"labs/index.html");
          assert.equal(await page.locator("section a").count(),10);
          await visit(page,base,url,issues,row);
          passed++;
        } catch (e) {
          if (!row.error) Object.assign(row,{error:String(e.stack??e),issues:issues.splice(0)});
          await page.keyboard.up("d").catch(()=>{});
        }
        emit(row);
      }
      rounds.push(passed);
      if (fresh) await ctx.close();
    }
    await retained?.ctx.close();
  },offline);
}
try {
  const results=await Promise.allSettled(Array.from({length:workers},(_,i)=>worker(i)));
  for (const r of results) if (r.status==="rejected") {
    emit({infrastructure:String(r.reason)});
    throw r.reason;
  }
  console.log("Full sweeps",rounds.filter(n=>n===entries.length).length,"of",count);
  assert.equal(rounds.length,count);
  assert(rounds.every(n=>n===entries.length),"Startup failure retained in "+output);
} finally {closeSync(fd);}
