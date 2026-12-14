# A2-009 qualification · ARCADE FOUNDRY

Executed 15 December 2026 in Adelaide. A clean Git archive of the implementation supplied the qualification source. The documentation-only head adds the guide, schema, notebook, machine-readable receipts and this record. The pull request records the final head, tree and final source SHA-256 separately. A file inside the tree cannot contain its own eventual commit ID.

## Identities

| Item | Value |
|---|---|
| Branch | `feat/a2-009-the-creator` targeting `main` |
| Accepted VOID LANCER head | `b74542e8d9f0f3f7ee43ce15f0e68d5073ccec67` |
| Owner-qualified uncompressed source archive, SHA-256 | `0679fc386ae82a5bd27276cd47a386a25b1618b6fddf9faa8a4a6ed2afd1b90b` |
| Merged A2-008, [PR #11](https://github.com/QSOLKCB/ARCADE2/pull/11) | `b09345fe9a75fd0c220e59d86e43a9e3ebe41836` |
| Shared owner and merge tree | `24b1bb721891b4a4a880e5c33c11beab90d8f900` |
| Merge tar, 6,604,800 bytes | `b3d716208733f6cc7d42ff0eb7b4f0ef9a03ad1041f77cda83eb62f0e48b43c7` |
| v0.8.0 ZIP, 1,173,834 bytes | `b70a91e07db124fd885ce3354b219f3123fb80062aad66036d9ee516c5d395a5` |
| Implementation and qualification commit | `72ad71806ac1c279a3f6c512b2d6e2edd515a8fe` |
| Implementation tree | `8c5106ee9796234da42a2c1729ee957e0fbd6e8e` |
| Implementation tar, 7,147,520 bytes | `0e612c38380fa45b7aecc2f5443062848ae34828648b3d9b8599f952ccc51d6c` |
| v0.9.0 ZIP, 1,408,220 bytes | `1e8c26ad1315606a9280e3fd151c0d43cf18eda92a429c5901a8452a8d7f1ac5` |
| Separate room bundle, 7,226 bytes | `640c6fdbe5d3246eac048efbb2b0ae7e45d0496ca7abc16ff49f77ee64b6dc6b` |
| [Foundry ledger](A2-009-rooms.json), 2,193 bytes | `0c2ea39b9f62287bbb41fff2b885e4b968f45ae9f0a3b9d08228a0d612d40a1a` |

All artifact checksums above are SHA-256. The source convention is `git archive --format=tar COMMIT` with no prefix. Different commits can share a tree while producing different tar checksums because Git records commit metadata. Use the precise commit in each row.

Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, AMD Ryzen 9 5950X, Bun 1.4.5+a7733435c, Git 2.53.0 and Info-ZIP 3.0. Browser tests used sandboxed headless Google Chrome 158.0.8127.107 and a separately installed Playwright Core 1.64.0. No browser tooling ships in the runtime.

## Results

* **Merged baseline** — 324 tests, 11,531 assertions in 47 files, zero failures in 64.68 s. All six donor files matched. An ancestry check and an empty diff confirmed the owner head and merge share a tree. Both independent portable builds matched the supplied ZIP. The optional historical recording bundle reproduced `f3d4e9590c32b262b3b7ca7b5628191f51f5731bc52119d37e771d9e41c9cc3f`.
* **Candidate** — 372 tests, 12,208 assertions in 52 files, zero failures in 74.11 s. The five new suites add 48 tests and 677 Bun expectations. Additional Node-compatible assertions compare every oracle transition. The six verified files, [original licence and provenance](../vendor/PROVENANCE.json), official level tables, historical campaigns and prior record identities are retained. Portable builds matched byte for byte and passed archive and extraction comparison.
* **History** — [two-stack differential oracle](../tests/foundry-history.test.js), 1,024 reproducible seeds, 41,984 transitions including 7,240 refusals. Over-depth and alternate branch cases, connected paste and deletion, room duplication and removal, failed changes after undo and storage refusal also passed.
* **Admission and identity** — [schema tests](../tests/foundry-schema.test.js) exercise 131,072-byte acceptance and overflow, malformed input, duplicate decoded keys, unsupported schemas, unknown fields, nesting, number spelling, references, geometry, tuning, independent canonical hashing, immutable capture and reordered input. [Replay tests](../tests/foundry-replay.test.js) check partial, corrupted, cross-project and stale receipts, post-terminal commands, custom PB ineligibility, focus, quick taps and 1/5/13-tick groups.
* **Engines** — [room tests](../tests/foundry-adapters.test.js) include six genuine completions, detached snapshots, campaign coexistence, typed interactions, signal sequencing, motor changes and retained failures. The only historical code changes are the per-instance SECTOR ZERO room path and its record eligibility guard. The merged and candidate SECTOR ZERO simulations matched on the initial state of 32 sessions and after 19,200 ordered random steps. [Canvas checks](../tests/foundry-canvas.test.js) cover transformations, snapping, ordering and visibility.
* **Historical continuity** — The 66 generated CLI recordings comprise 2 Classic, 6 Resistance, 9 Street, 4 KINETIC, 6 BREACH, 3 STEEL TEMPEST and 36 VOID LANCER files. Every candidate file matched the regenerated merge and historical receipt lists. FLOW and SECTOR ZERO replay and timing tests also passed. The [flight ledger](A2-008-flights.json) remained byte-identical at `239902ee808c0a645ad068256954b2474a34b9dc3818b51dd057459e6662b95c`. KINETIC observations matched `e0d55c3c18ccc03ecfcc0e04425696c78825220293721f9a9ce1019a1858b012` and the BREACH director report matched `b4326e4b98e860b3f7fa569dea5a67fcce9580a42099fa16c4345a967170007a`. The [notebook](A2-009-research.md) retains the cardinal/diagonal escape result and quantisation residuals.

## Example evidence

| Project | Canonical SHA-256 | Compiled SHA-256 |
|---|---|---|
| afterlight | `b2dfa524f47a5dc27e7747a15b76fec7519e0a86ac508d3cdeda13c985c5f627` | `2271b0a4a8f59cdf04e0a7b5a9fa7e7ac68a368dfc986f9de68104c00fa0dbba` |
| relay | `a76dcd6767b8f80ff4c399cb38e5e2f5699f0f5eacacf37bc1ca7acb3c1701bc` | `a8071279230dd7f0a8c7962229866851c06fe5303da7821c12ba01645e94a2e2` |

| Recording · room | Win tick | Recording receipt SHA-256 |
|---|---:|---|
| afterlight-1 · skyline | 841 | `3ff97264da5e27b09fa9c48b1c8e5b2e854d86d096b81a53b331480135ba1ae5` |
| afterlight-2 · ferry | 610 | `e4ef4a31ef380bc0650eecd03ac160991c944748f362a0b5926c475d62753b32` |
| afterlight-3 · apex | 188 | `927c6e2a0effce33531d7256d9179e2cdd2b76597e3a88d83dcfc0358ae621f2` |
| relay-1 · port | 759 | `55001ada891801aa88662ce987d564fe92e24958a554a1adcf6c8237aac186c9` |
| relay-2 · span | 362 | `61896079f11a8494bdde614866a72a6d81c28a5d89a3ba5e3b4119c5d5a4c090` |
| relay-3 · current | 280 | `18f2c893e8c6aa97048655aae5f4b0f3af59bdf51670f339879921aebed59c44` |

All 3,040 ticks came from [open-loop input commands](../scripts/foundry-routes.js) starting at the authored spawn. There is no state injection or preloaded completion. The [ledger](A2-009-rooms.json) also reports the final CPU result hash. The recording receipt hashes the binding, history and result before adding the hash field. The downloadable JSON bytes include the hash itself. Their separate file checksums are in the room ZIP's SHA256SUMS. No constructed local fixture counts toward these completions.

### Timing samples

One Bun process ran five warmups followed by 100 timed iterations per row in the archived tree while other checks were running. Milliseconds use nearest ranks. Compilation includes admission, normalisation, lowering and two SHA-256 operations. Verification begins with an in-memory recording and includes reconstruction and hashing. Each sample checked its returned hash.

| Operation | p50 | p95 | p99 | max |
|---|---:|---:|---:|---:|
| Afterlight compilation | 0.393 | 0.734 | 1.337 | 1.958 |
| Skyline Courier verification | 19.110 | 23.928 | 25.737 | 27.888 |
| Relay compilation | 0.501 | 0.800 | 1.178 | 2.936 |
| The Salt Exchange verification | 9.076 | 13.607 | 16.773 | 17.552 |

These measurements exclude author interaction, file reads and rasterisation. They do not predict latency on other machines, worst-case projects or sustained usability.

## Browser evidence and investigation

**Passed on local HTTP and disconnected file URLs.** The successful independent candidate runs produced identical 80-line result streams after omitting the Chrome URL and Bun command headers. Each filtered stream hashed to `84a46143c0b5537e334dc14388812f46a67a529d70b81588f5507333685534c2`. The historical section also matched the corresponding merged-baseline run on each transport.

[The shared harness](../scripts/browser.js) checks failed responses and page errors, restricts resource loads to local sources and sets the browser context offline for extracted file URLs. The integrated [selector test](../scripts/qualify.js) still exercises real clocks and historical start, pause and return controls. The tenth card has a separate [editor driver](../scripts/foundry-browser.js). The driver uses real pointer gestures and layout before supplying controlled animation timestamps for keyboard and replay trials. It never sets gameplay state.

The initial candidate HTTP invocation reached a 30 s timeout waiting for Running and the first advancing clock at scripts/qualify.js line 36. The loop did not report the affected historical URL. The paired shell exited before the first offline run completed. Neither initial invocation counts as a pass. I retained the original wait and assertions. Five instrumented repetitions of that same nine-link loop measured 45 successful start-to-running intervals between 61.0 and 143.9 ms on loopback, including click and driver overhead. I could not reproduce the timeout or isolate its cause. The full HTTP and offline suites were rerun separately.

The editor checks include 1,280×800, 390×844 and 1,440×960 layouts, clipboard retirement across rooms, marquee and Shift selection, pointer cancellation, a compound move, resize, new project, name and target selection, palette placement, field editing, copy and paste, delete, undo and redo, level insertion, autosave on reload, duplication, JSON export and reimport, invalid import preservation, A/B tuning, blur, pause, modal isolation, restart, overlapping replay reads, stale receipt refusal, wire removal and undo, corrupt latest slot recovery and denied storage with project export. Every template room runs from spawn via keyboard, exports a recording equal to Bun's, then verifies, plays and exports it again. The editor origin contains only Foundry save keys.

Separate disconnected passes imported and checked all 36 VOID LANCER recordings under both package versions, including splits and export equality. Replay rows agreed between versions. Live-clock samples at both candidate URLs reached tick 719, six kills, one destruction and 187 events with digest `6697d3a692e52aaaaa3aeb2077bc9ca0649d8f0248a9356db2e9dcd42f3aabbb`. The reported p50, p95, p99 and maximum animation intervals were 16.70, 16.80, 16.80 and 16.80 ms for each sample. Live timestamps can vary.

All five existing 48 kHz audio checks ran. The candidate produced 21, 19, 27, 35 and 45 distinct excerpts for Street, KINETIC, BREACH, STEEL TEMPEST and VOID LANCER respectively. The STEEL TEMPEST stress runs reached particle capacities of 64, 208, 512 and 0. The VOID LANCER 15,733-tick stress run returned `e05472039aaea948b133af06f165a3668faf8ea404ecbc4527e53d2d8874f710` with both 512 and zero cosmetic slots. These are regression checks of existing games. The workbench has no audio authoring or external asset loader.

## Reproduction

Use Bash from a checkout containing the documentation head, implementation commit and merge history. Keep the same shell for these blocks. The commands build outside the checkout. No package installation is required. Set `PLAYWRIGHT_CORE` to a local playwright-core/index.mjs path before browser checks and optionally set `CHROME` to the Chrome executable.

### Source, donor bytes and portable packaging

```bash
set -euo pipefail
root=$PWD
work=$(mktemp -d)
base=b09345fe9a75fd0c220e59d86e43a9e3ebe41836
previous=b74542e8d9f0f3f7ee43ce15f0e68d5073ccec67
candidate=72ad71806ac1c279a3f6c512b2d6e2edd515a8fe
git merge-base --is-ancestor "$previous" "$base"
git diff --exit-code "$previous" "$base"
git archive --format=tar "$previous" | sha256sum
git diff --exit-code "$base" "$candidate" -- vendor DONORS.json LICENSE NOTICE core \
  platform/levels.js platform/app.js platform/style.css platform/index.html \
  iron resistance brawler kinetic breach tempest lancer index.html app.js style.css
for sha in "$base" "$candidate"; do
  git show -s --format='%H %T %P' "$sha"
  dir="$work"
  ver=0.8.0
  if [ "$sha" = "$candidate" ]; then dir="$work/candidate"; ver=0.9.0; fi
  mkdir -p "$dir/src"
  git archive --format=tar "$sha" > "$dir/source.tar"
  tar -xf "$dir/source.tar" -C "$dir/src"
  (
    cd "$dir/src"
    bun run verify
    bun run offline
    cp "dist/ARCADE2-$ver.zip" ../first.zip
    bun run offline
    cmp ../first.zip "dist/ARCADE2-$ver.zip"
    unzip -tq ../first.zip
    unzip -q ../first.zip -d ../portable
    diff -qr "dist/ARCADE2-$ver" "../portable/ARCADE2-$ver"
    sha256sum ../source.tar ../first.zip
    wc -c ../source.tar ../first.zip
  )
done
echo 'b70a91e07db124fd885ce3354b219f3123fb80062aad66036d9ee516c5d395a5  '"$work/first.zip" | sha256sum -c -
echo '1e8c26ad1315606a9280e3fd151c0d43cf18eda92a429c5901a8452a8d7f1ac5  '"$work/candidate/first.zip" | sha256sum -c -
echo "$work"
```

### Complete regression and historical CLI evidence

```bash
for dir in "$work" "$work/candidate"; do
(
cd "$dir/src"
bun test
bun scripts/kinetic-experiments.js > ../experiments.txt
bun scripts/kinetic-experiments.js | cmp - ../experiments.txt
sha256sum ../experiments.txt
for category in any 100; do
  bun scripts/iron-route.js "$category" > "../classic-$category.json"
done
for category in any rescue 100; do
  for profile in direct rotary; do
    bun scripts/resistance-route.js "$category" "$profile" > "../resistance-$category-$profile.json"
  done
done
for category in campaign any 100; do
  for fighter in juno raven titan; do
    bun scripts/brawler-route.js "$category" "$fighter" > "../street-$category-$fighter.json"
  done
done
sed -n '/^bb854f/,/^1dfd465/p' docs/A2-004-qualification.md > ../historical.sha256
(cd .. && sha256sum -c historical.sha256)
for category in campaign challenge any 100; do
  bun scripts/kinetic-route.js "$category" > "../kinetic-$category.json"
done
sha256sum ../kinetic-*.json
sed -n '/^5d861bb6/,/^e0e4f54d/p' docs/A2-005-qualification.md > ../kinetic.sha256
(cd .. && sha256sum -c kinetic.sha256)
BREACH_STATS=1 bun test tests/breach-adversarial.test.js
bun scripts/breach-experiments.js > ../director.txt
bun scripts/breach-experiments.js | cmp - ../director.txt
sha256sum ../director.txt
for category in campaign any 100; do
  for profile in authored adaptive; do
    bun scripts/breach-route.js "$category" "$profile" > "../breach-$category-$profile.json"
  done
done
(cd .. && sha256sum breach-*.json)
sed -n '/^f13b30eed/,/^175ca5ae/p' docs/A2-006-qualification.md > ../breach.sha256
(cd .. && sha256sum -c breach.sha256)
TEMPEST_STATS=1 bun test tests/tempest-adversarial.test.js
for category in campaign any 100; do
  bun scripts/tempest-route.js "$category" > "../tempest-$category.json"
done
(cd .. && sha256sum tempest-*.json)
sed -n '/^f0021c542/,/^f1d58a840/p' docs/A2-007-qualification.md > ../tempest.sha256
(cd .. && sha256sum -c tempest.sha256)
LANCER_STATS=1 bun test tests/lancer-adversarial.test.js
bun scripts/lancer-experiments.js > ../lancer-experiments.json
bun scripts/lancer-experiments.js | cmp - ../lancer-experiments.json
sha256sum ../lancer-experiments.json
for craft in lancer wraith bastion; do
  for difficulty in arcade expert master; do
    profile="$craft-$difficulty-meridian"
    for mode in campaign rush any 100; do
      bun scripts/lancer-route.js "$mode" "$profile" > "../lancer-$mode-$profile.json"
    done
  done
done
(cd .. && bun -e 'for (const r of require("./lancer-experiments.json").flights) console.log(r.file+"  lancer-"+r.category+"-"+r.profile+".json")' > lancer.sha256 && sha256sum -c lancer.sha256)
cmp docs/A2-008-flights.json ../lancer-experiments.json
)
done
cd "$work/candidate/src"
for file in ../../*.json ../../{experiments,director}.txt; do
  cmp "$file" "../$(basename "$file")"
done
```

The older ledger rows are the receipt lists in [A2-004](A2-004-qualification.md), [A2-005](A2-005-qualification.md), [A2-006](A2-006-qualification.md), [A2-007](A2-007-qualification.md) and the [A2-008 flight ledger](A2-008-flights.json). Recreate the historical replay ZIP using the example-bundle block of [A2-008 qualification](A2-008-qualification.md#disconnected-replay-matrix) in `$work/src`.

### Foundry export, standalone verification and rejection

The afterlight project with the relay recording must fail. The following shell explicitly tests that negative case. Info-ZIP output for the room bundle must go to a regular file on both passes.

```bash
cd "$work/candidate/src"
bun scripts/foundry-routes.js ../rooms > ../rooms.txt
bun scripts/foundry-routes.js ../check > ../repeat.txt
cmp ../rooms.txt ../repeat.txt
diff -qr ../rooms ../check
for p in afterlight relay; do
  bun scripts/foundry-check.js "../rooms/$p.json" ../rooms/"$p"-*-replay.json > "../rooms/$p-receipts.json"
done
if bun scripts/foundry-check.js ../rooms/afterlight.json ../rooms/relay-1-replay.json > ../invalid.log 2>&1; then exit 1; fi
grep 'exact original' ../invalid.log
(
  cd ../rooms
  export TZ=UTC LC_ALL=C ZIPOPT=""
  sha256sum *.json > SHA256SUMS
  chmod 644 *.json SHA256SUMS
  touch -d @946684800 *.json SHA256SUMS
  zip -q -X - *.json SHA256SUMS > ../ARCADE2-0.9.0-rooms.zip
  zip -q -X - *.json SHA256SUMS > ../rooms-repeat.zip
  cmp ../rooms-repeat.zip ../ARCADE2-0.9.0-rooms.zip
  unzip -tq ../ARCADE2-0.9.0-rooms.zip
  unzip -q ../ARCADE2-0.9.0-rooms.zip -d ../room-check
  (cd ../room-check && sha256sum -c SHA256SUMS)
  sha256sum ../ARCADE2-0.9.0-rooms.zip
)
bun -e 'console.log(JSON.stringify(["afterlight","relay"].map(p=>require("../rooms/"+p+"-receipts.json")),null,2))' > ../ledger.json
cmp ../ledger.json "$root/docs/A2-009-rooms.json"
```

### SECTOR ZERO differential and time samples

```bash
cd "$work/candidate/src"
bun - <<'BUN'
import assert from "node:assert/strict";
import * as a from "../../src/platform/sim.js";
import * as b from "./platform/sim.js";
let n=42023;
const rand=()=>n=(Math.imul(n,1664525)+1013904223)>>>0;
for (const profile of ["classic","flow"]) for(let i=0;i<16;i++) {
  const l=a.create(profile), r=b.create(profile);
  assert.deepEqual(a.snapshot(l),b.snapshot(r));
  for (let j=0;j<600;j++) {
    const frame={x:(rand()%3-1)*127,held:rand()>>>26,pressed:rand()>>>26};
    a.step(l,frame); b.step(r,frame);
    assert.deepEqual(a.snapshot(l),b.snapshot(r));
  }
}
console.log("19200 platform steps matched");
BUN
bun - <<'BUN'
import {compile} from "./foundry/schema.js";
import {examples} from "./foundry/examples.js";
import {route} from "./scripts/foundry-routes.js";
import {record,verify} from "./foundry/replay.js";
for (const p of examples) {
  const c=await compile(p), replay=await record(c,0,route(p.id));
  for (const [name,op] of [["compile",()=>compile(p)],["verify",()=>verify(c,replay)]]) {
    const times=[];
    for(let i=-5;i<100;i++){
      const start=performance.now();
      const result=await op();
      if(i>=0) times.push(performance.now()-start);
      if(result.hash!==(name==="compile"?c:replay).hash) throw Error("different result");
    }
    times.sort((a,b)=>a-b);
    console.log(p.id,name,[49,94,98,99].map(i=>times[i].toFixed(3)).join("/"));
  }
}
BUN
```

### Boundary probes

The following additional cases compiled all eight rooms with 128 objects each (57,889 canonical bytes, compiled SHA-256 `4a709af097d26f7de401f37524d26bf2f973cf565d9e3ca10a853811d6b28f62`) and verified a 54,000-tick idle recording to the time limit (1,566,473 bytes, receipt `1c8269fe4a82554a800cfd7eef51ea117d1aba093570dcf9d06ca8fee662246e`). They test different limits separately. The minimal JSON example in the schema also won with 428 right-only commands.

```bash
cd "$work/candidate/src"
bun - <<'BUN'
import {blank,compile,parseProject,canonical} from "./foundry/schema.js";
import {record,parseReplay,verify} from "./foundry/replay.js";
import assert from "node:assert/strict";
const p=blank("sector","limits","Limit");
for(let n=0;n<125;n++) p.levels[0].entities.push({
  id:"s"+n,type:"solid",x:24*(n%25),y:24*Math.floor(n/25),w:16,h:8
});
p.levels=Array.from({length:8},(_,n)=>({...p.levels[0],id:"r"+n}));
const bytes=canonical(p);
const c=await compile(parseProject(bytes));
console.log("Eight rooms",bytes.length,c.hash);
assert(c.levels.every(l=>l.solids.length===126));
const m=await compile(blank("sector","idle","Idle"));
const r=await record(m,0,Array.from({length:54000},()=>({x:0,held:0,pressed:0})));
const t=canonical(r);
const v=await verify(m,parseReplay(t));
assert.equal(v.ended,"limit");
console.log(v.tick,t.length,v.hash);
BUN
```

### Browser and audio

```bash
# export PLAYWRIGHT_CORE=/absolute/path/to/playwright-core/index.mjs
for dir in "$work" "$work/candidate"; do
  (
    cd "$dir/src"
    ver=$(bun -e 'console.log(require("./package.json").version)')
    bun run browser > ../http.log 2>&1
    bun run browser "../portable/ARCADE2-$ver" > ../file.log 2>&1
    diff -u <(grep -v '^Chrome\|^\$' ../http.log) <(grep -v '^Chrome\|^\$' ../file.log)
    for lab in brawler kinetic breach tempest lancer; do bun run "audio:$lab"; done
    bun run stress:lancer
    bun run stress:tempest
  )
done
```

For just the workbench, run `bun run browser:foundry` and `bun run browser:foundry ../portable/ARCADE2-0.9.0` in the candidate source. For the extended historical passes, run the [disconnected matrix](A2-008-qualification.md#disconnected-replay-matrix) and [live clock](A2-008-qualification.md#live-clock) snippets from each extracted source. Change the portable path in both snippets to v0.9.0 for the candidate. The selector thumbnail and screenshot were generated from the actual canvas and editor with `bun scripts/foundry-gallery.js` in a development checkout. This overwrites the two capture files. Browser rasterisation can vary.

To check the final PR head recorded on GitHub, run these commands from a clean checkout of that head after the steps above. The final commit only adds documentation.

```bash
cd "$root"
git show -s --format='%H %T %P' HEAD
git diff --exit-code "$candidate" HEAD -- . ':(exclude)docs'
git archive --format=tar HEAD > "$work/head.tar"
sha256sum "$work/head.tar"
bun run offline
cmp dist/ARCADE2-0.9.0.zip "$work/candidate/first.zip"
bun test
bun run verify
```

Owner checks remain open for editor usability, shortcut comfort, discoverability, real device behaviour and creative workflow. Tests provide no universal solvability, enjoyment or cross-runtime bit-equality guarantee. There was no merge, tag, release, deployment or transfer to another repository. A2-010 remains on hold.
