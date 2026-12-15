// A file-open copy of all campaigns. Keep global pad reader, notices and
// unmodified donor bytes alongside the classic bundles, even when tree-shaken.
import {chmodSync, utimesSync} from "node:fs";
import {join, resolve} from "node:path";
import {version} from "../package.json";
import provenance from "../vendor/PROVENANCE.json";

const name = "ARCADE2-" + version;
const output = resolve(import.meta.dir, "../dist");
const paths = [];

async function put(path, bytes) {
  const file = join(output, name, path);
  await Bun.write(file, bytes);
  chmodSync(file, 0o644);
  utimesSync(file, 946684800, 946684800);
  paths.push(name + "/" + path);
}

for (const path of ["LICENSE","NOTICE","vendor/PROVENANCE.json","labs/armada.png","labs/foundry.png", ...provenance.files.map(f => f.destination),
  "labs/base.css","labs/gallery.css","labs/iron.png","labs/flow.png","labs/platform.png","labs/resistance.png","labs/brawler.png","labs/kinetic.png","labs/breach.png","labs/tempest.png","labs/lancer.png"]) {
  await put(path, Bun.file(path));
}

for (const prefix of ["labs/","","platform/","iron/","resistance/","brawler/","kinetic/","breach/","tempest/","lancer/","foundry/"]) {
  const page = await Bun.file(prefix + "index.html").text();
  const cabinet = prefix==="labs/";
  const entry = cabinet ? "cabinet.js" : "app.js";
  const compiled = await Bun.build({entrypoints:[prefix + entry], target:"browser", format:"iife"});
  if (!compiled.success || compiled.outputs.length !== 1) throw Error(compiled.logs.join("\n"));
  const script = '<script type="module" src="'+entry+'"></script>';
  if (!page.includes(script)) throw Error("Missing entry point for " + prefix);
  await put(prefix + "index.html", page.replace(script, '<script'+(cabinet?" defer":"")+' src="'+entry+'"></script>'));
  if (!cabinet) await put(prefix + "style.css", Bun.file(prefix + "style.css"));
  await put(prefix + entry, compiled.outputs[0]);
}
await put("CONTROLS.txt", Bun.file("docs/GENERATION-I.md"));
await put("START.txt", "ARCADE2 "+version+" / Generation I release candidate\nExtract the entire folder. Open labs/index.html in a browser.\n" +
  "See CONTROLS.txt or each game's Guide in the cabinet. Internet access is unnecessary.\n" +
  "Storage on file URLs depends on browser settings. Export projects and replays for backup.\n");
console.log("Open", join(output, name, "labs/index.html"));
// Optional Info-ZIP. A fixed member list, timestamp and permissions make its
// output repeatable without sweeping unrelated or stale files into the archive.
const zip = Bun.which("zip");
if (zip) {
  const result = Bun.spawnSync([zip, "-q", "-X", "-", ...paths.sort()],
    {cwd:output, env:{...process.env, TZ:"UTC", ZIPOPT:""}});
  if (result.exitCode) throw Error(result.stderr.toString());
  const path = join(output,name+".zip");
  await Bun.write(path, result.stdout);
  console.log(Bun.SHA256.hash(result.stdout,"hex"), path);
}
