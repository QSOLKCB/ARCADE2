# Games2 transfer assessment · read only

Reviewed [QSOLKCB/Games2 at 4e9eeb52](https://github.com/QSOLKCB/Games2/tree/4e9eeb52578bd471190a739ebfe794703b26b610) against ARCADE2 `bd545efc6db37642b1de78dd56b045de4e705915`. Games2 main at inspection was `4e9eeb52578bd471190a739ebfe794703b26b610`. No cartridge, worker, registry, build, deployment or external repository was changed. Recheck both tips before any separately authorised proposal.

## What is already there

* The Node monorepo's `cartridges.json` schema 1 has nine entries. `cabinet/registry.js` validates bounded data and safe slugs. Only playable or released rows with matching directories launch. `cabinet/app.js` loads with no-cache, handles selection and native controls, checks for a matching installed worker before navigation and guards pending launches with selection and launch tokens. A cartridge owns a full document and explicit return, with no shared game loop. The campaign widget reads a separate `games2.<slug>.cleared.v1` counter with ten slots for known campaigns. Leave this alone.
* `scripts/site-lib.mjs` verifies a closed root inventory including planned documentation-only directories. `scripts/build-site.mjs` builds every approved package. The site manifest records the registry digest, game manifest digests, game versions, package hashes and exact file rows. The site version hashes sorted file rows. A new slug requires its own real directory, tests and reviewed cartridge metadata. Artwork, if supplied, is a validated local vector SVG under cabinet/assets. Gallery PNGs cannot be declared as that art.
* Controls differ between games. For example `urban-vigilante/src/app.js` polls a standard pad in input and steps its clock, while `cyber-ninja/src/app.js` aggregates sources and taps before stepping. Neither supplies a cabinet-wide input service. Preserve ARCADE2's single pad reader per game, mappings, pointer capture, cancellation, timing and neutral gate. Treat launch, page restoration and focus changes as device boundaries.
* The existing `scripts/cartridge-package.mjs` checks a specific VANILLAJS v3.1.0 receipt and a precise module/vendor layout. ARCADE2 has a different provenance record and an additional GAMES donor. Do not forge an ENGINE_PIN or relax the existing verifier. Preserve all applicable licences, file bytes and original notices. Validate the admitted closure against `vendor/PROVENANCE.json`, `DONORS.json` and the six verified hashes. The two donor pins are VANILLAJS `a44fba969df9af058d778e92fea87824ffb574f8` and GAMES `7e0a9019d07b491cffc9b698fa51acdb843c49cc`.

## Proposed manifest

No whole entry qualifies for direct deployment. Existing simulation and replay code can travel unchanged inside a bounded packaging adapter. Numbers count reachable JS source files starting at the entry's app.js before tree shaking. Add each page's HTML, CSS, local classic scripts, documentation and licence inventory separately. The qualified source is the single truth for that closure.

| Entry URL in ARCADE2 | JS | Proposed slug | Disposition and admission boundary |
|---|---:|---|---|
| index.html | 7 | none | Keep Flow as a research control. Legacy/Flow tuning and schema 1 remain available at the original URL. |
| platform/index.html | 10 | a2-sector-zero | Pilot adapter. Both movement profiles, two race categories, schema 2. Preserve the existing Games2 platformer. |
| iron/index.html | 18 | a2-iron-front | Adapter. Keep Classic on schema 3 with its own direct entry, controls and three stages. |
| resistance/index.html | 28 | a2-resistance | Adapter. Schema 4 only, both aim profiles, armoury and All Rescues. Keep the explicit Classic-file explanation. |
| brawler/index.html | 29 | a2-street-reckoning | Adapter. Keep all fighter keys, buffered edges and schema 5 separate from urban-vigilante. |
| kinetic/index.html | 29 | a2-kinetic | Adapter. Preserve challenge, reset and Practice exclusions under schema 6. |
| breach/index.html | 31 | a2-breach | Adapter. Preserve both director identities and schema 7. Cameras remain cosmetic. |
| tempest/index.html | 40 | a2-steel-tempest | Adapter. Keep schema 8, shared presentation records and the menu correction. |
| lancer/index.html | 44 | a2-void-lancer | Adapter. Schema 9 requires release bits, ship, difficulty and Meridian route. Keep it distinct from starward-signal. |
| foundry/index.html | 32 | none | Optional creative workspace only. Keep the two adapters, six rooms, project storage and custom replay namespace outside campaign admission and the existing scenario-foundry scaffold. |

I checked the proposed slugs against the pinned registry, root names and planned directories. A memory-only validation with the unmodified registry module returned the same first nine paths, then eight new paths. A deliberate duplicate of platformer was rejected. These were synthetic registry records only. No candidate art, stage build or installation was tested in Games2. Reproduce on a read-only copy at the pin with `bun -` and this input.

```js
import {validateRegistry,launchPath} from "./cabinet/registry.js";
import assert from "node:assert/strict";
const source=await Bun.file("cartridges.json").json(), previous=validateRegistry(source);
const slots=["sector-zero","iron-front","resistance","street-reckoning","kinetic","breach","steel-tempest","void-lancer"];
const proposed=slots.map((name,i)=>({slug:"a2-"+name,directory:"a2-"+name,title:name.replaceAll("-"," "),subtitle:"Generation I",description:"ARCADE2 preview",genre:"Arcade",order:100+i,status:"playable"}));
const candidate=validateRegistry({...source,cartridges:[...source.cartridges,...proposed]});
const routes=rows=>rows.cartridges.map(row=>launchPath(row));
assert.deepEqual(routes(candidate).slice(0,previous.cartridges.length),routes(previous));
assert.deepEqual(routes(candidate).slice(previous.cartridges.length),proposed.map(p=>"./"+p.slug+"/"));
assert.throws(()=>validateRegistry({...source,cartridges:[...source.cartridges,{...proposed[0],slug:"platformer",directory:"platformer"}]}));
console.log(routes(candidate).join(" "));
```

Run the following with `bun -` from ARCADE2 to reproduce the source census. The observation bundle includes the full path lists. The static graph can include unused exports and transitive dependencies of imported modules.

```js
import {resolve,relative,dirname} from "node:path";
import {entries} from "./scripts/startup-trace.js";
for (const entry of entries) {
 const deps=new Set();
 async function visit(path) {
   const name=relative(process.cwd(),path);
   if (deps.has(name)) return;
   deps.add(name);
   const text=await Bun.file(path).text();
   const {imports}=new Bun.Transpiler({loader:"js"}).scan(text);
   for(const row of imports) {
     if(!row.path.startsWith("."))throw Error(row.path);
     await visit(resolve(dirname(path),row.path));
   }
 }
 await visit(resolve(dirname(entry),"app.js"));
 console.log(entry,deps.size,[...deps].sort().join(" "));
}
```

## Separate transfer proposal

1. Request owner authorisation for one **Games2 implementation PR** for Sector Zero. Preserve all other slugs and paths, including strikepixel, narc, cyber-ninja, neon-apex, starward-signal, pinball, platformer, shadow-raiders and urban-vigilante. Do not replace the host cabinet. Add a playable preview only after verification. Track the separate polish PR and owner release review in the game's ROADMAP.md and link it from AGENTS.md, per the pinned Games2 policy.
2. Preserve the ARCADE2 source pin and patch manifest. Stage only the transitive source and local assets required by that game. Factor shared build-time checks at the source level when subsequent proposals need them. Keep each worker package independently complete. Do not import a sibling's cache, host CSS, remote dependencies or a second copy of the same clock. Rebase relative paths and the return link for `/Games2/a2-sector-zero/`. Leave the ARCADE2 source URLs unchanged. Qualify the receiver's worker as a separate integration mechanism.
3. Include source index, README, ROADMAP, AGENTS, LICENSE, NOTICE and fixed game-local `scripts/build.mjs` and `scripts/verify.mjs`. Implement the native package contract in the receiver's Node tooling. Stage dist/manifest.json schema 1 with game slug, 64-hex version, optional accurate engine commit and exact byte count and SHA-256 for every member except the manifest. Use the target version derivation over slug, template digest and sorted assets. Include generated service-worker.js in file verification. Reject unknown or missing files, traversal, links, stale digests and external imports. Keep dev tooling and recordings outside the runtime.
4. Follow `scripts/cartridge-worker.template.js`. Scope only to the new directory. Cache keys include `qsol.<slug>:`, the complete registration scope and version. A verified installation checks every static member and aliases the directory to index. Refuse a bad update, prune only old caches under that scope, and reload only at a safe idle point. Test previous and current packages, a held-open run, failed installation, corrupted cached data and offline repair failure. Ensure an upgrade leaves sibling caches intact. Never cache user files or introduce a root worker. ARCADE2 file-open continues to have no worker dependency.
5. Preserve recording headers and key construction. Local storage belongs to the origin, including other paths on that origin. Audit collisions before admitting each slug and verify existing values with their original engines. Do not auto-import, rename or overwrite a historical best. Export/import handles recordings across origins. Keep custom work and the ten-slot progress counter out of PB admission.
6. Add the matching `tests/cartridges/<slug>.mjs` fixture, game tests and browser coverage. Run the receiver's game verifier with --source, root and game Node test suites, scripts/verify-site.mjs --source, verify-workflows.mjs, build-site.mjs twice in clean trees and verify-site.mjs. Compare the actual manifests and untouched game hashes. Use site-server.mjs and the browser checks in docs/ADDING_A_CARTRIDGE.md and docs/CABINET_VERIFICATION.md. Verify every old URL, direct launch and back, keyboard, focus transfer, held pad, touchscreen, storage denial, audio unlock, installed offline reload, update and rollback. Reconstruct the four original Sector runs with all splits and compare the reference receipts on the receiver. Confirm the site can be removed without affecting the standalone archive.
7. Return the PR and evidence for owner review. Repeat separately for later titles if authorised. This assessment grants no right to merge, publish, deploy or begin those transfers.
