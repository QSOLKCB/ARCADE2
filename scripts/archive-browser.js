// Use the files extracted from the optional archive. Drive only browser UI,
// including cancellation while a real file read is pending.
import assert from "node:assert/strict";
import {checkBrowser,browserControls,manualFrames} from "./browser.js";
import {formatTicks} from "../core/speedrun.js";
import {entries} from "./startup-trace.js";
import {version} from "../package.json";
const [path="dist/ARCADE2-"+version+"-replays",offline]=process.argv.slice(2);
const {runs}=await Bun.file(path+"/index.json").json();
assert.equal(runs.length,72);
const checked=new Set();
await checkBrowser(async(page,base)=>{
  await page.addInitScript(manualFrames);
  const {advance,upload,waitText,download,status}=browserControls(page);
  for(const {file,schema,ticks,digest,splits} of runs) {
    const recording=await Bun.file(path+"/"+file).json();
    assert.equal(recording.digest,digest);
    assert.equal(recording.inputs.length,ticks);
    assert.equal(recording.schema,schema);
    await page.goto(base+entries[schema-1]);
    await advance(0);
    if(!checked.has(schema)) {
      const limit=schema<=2?schema===1?2000000:3000000:
        (await import("../"+entries[schema-1].split("/")[0]+"/records.js")).MAX_RECORD_BYTES;
      await page.setInputFiles("#import",{name:"large.json",mimeType:"application/json",buffer:Buffer.alloc(limit+1)});
      await waitText("status","Replay rejected");
      assert.match(await page.textContent("#receipt"),/too large/i);
      await upload({...recording,digest:"0".repeat(64)});
      await waitText("receipt","digest mismatch");
      await page.evaluate(()=>{
        const read=File.prototype.text;
        const input=document.getElementById("import"),onchange=input.onchange;
        input.onchange=e=>{input.onchange=onchange;window.readDone=onchange.call(input,e);};
        File.prototype.text=async function(){
          File.prototype.text=read;
          const text=read.call(this);
          await new Promise(resolve=>{window.releaseRead=resolve;});
          return text;
        };
      });
      await upload(recording);
      await waitText("status","Verifying replay");
      await page.evaluate(()=>{dispatchEvent(new Event("blur"));releaseRead();return window.readDone;});
      await advance(5);
      assert.equal(await status(),"Focus lost");
      checked.add(schema);
    }
    await upload(recording);
    await waitText("status","Verified replay");
    await advance(0);
    await advance(ticks);
    assert.equal(await status(),["","Street cleared","CAMPAIGN COMPLETE"][schema]??"Replay complete");
    if(schema>=3 && splits)
      assert.deepEqual(await page.locator("#stages li b").allTextContents(),splits.map(formatTicks));
    assert.deepEqual(await download(),recording);
    assert.equal(await page.evaluate(()=>localStorage.length),0);
    console.log(file,ticks,digest);
  }
  assert.equal(checked.size,9);
},offline);
