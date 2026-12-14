# A2-008 qualification · VOID LANCER

Executed 15 December 2026 in Adelaide. These results apply to an extracted, clean Git archive of the implementation commit. The following documentation commit adds the [guide](A2-008.md), [research notebook](A2-008-research.md), [flight ledger](A2-008-flights.json) and this record. The pull request records the final documentation head, tree and separate source archive to avoid a circular hash.

| Identity | Value |
|---|---|
| Branch | `feat/a2-008-the-adversary` |
| Owner-qualified STEEL TEMPEST correction | `5699281ecd2749fd16e12aca32bee70e7e625026` |
| Merged baseline, [PR #10](https://github.com/QSOLKCB/ARCADE2/pull/10) | `03a20320a1d1ae1f15dc6fdc99991fb2088c5ff0` |
| Shared baseline and owner-corrected tree | `8e0598eb35153a979657dce50ac9ca9b89d7034c` |
| Baseline source tar, 5,089,280 bytes, SHA-256 | `f7e46c0cbb9d46d518a3929e4e91367ec648c86ab6178fafc5ae82724b963e2f` |
| Corrected ARCADE2-0.7.0.zip, 935,270 bytes, SHA-256 | `403797cf14592375ee8536acd5651a8c9eab1d0a07a041bcff0e19d7419dfcfc` |
| Implementation and qualification head | `888b4a3e62462c7335ec9911b86f519c0a10b55b` |
| Implementation tree | `12a93b2aeb1f0474343f8e58d08974c95acc1d71` |
| Implementation source tar, 6,512,640 bytes, SHA-256 | `94720b81c542c9c3d353e011dbafdf6f697832aa63d82afd23ef01155675b506` |
| ARCADE2-0.8.0.zip, 1,173,834 bytes, SHA-256 | `b70a91e07db124fd885ce3354b219f3123fb80062aad66036d9ee516c5d395a5` |
| Flight ledger, 31,828 bytes, SHA-256 | `239902ee808c0a645ad068256954b2474a34b9dc3818b51dd057459e6662b95c` |

Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, Git 2.53.0, Bun 1.4.5+a7733435c, Info-ZIP 3.0, sandboxed headless Google Chrome 158.0.8127.107 and local Playwright Core 1.64.0. Tar digests use Git's uncompressed archive with no prefix. Bundler and compressor versions matter to the ZIP identity. The driver is only used for browser tests.

## Baseline and preservation

The owner correction is a parent of the merge. Their trees match. In a fresh work directory the merged baseline passed **276 tests across 40 files, 10,245 assertions, zero failures**. All six donor identities verified. Both ZIP builds reproduced the corrected identity above. Both complete Chrome suites passed, including the corrected controller behaviour. The four audio suites and Tempest presentation stress test ran. A final shell log display with `tail -3` was rejected by the installed utility after the checks finished. Re-running the log comparison and display with `tail -n 3` confirmed the successful endpoints.

The [earlier reproduction commands](A2-007-qualification.md#reproduction) can be used with the merged commit substituted for the original implementation and the corrected ZIP digest above. Verify the 30 exports with the four historical hash lists in the shell below. The initial A2-007 ZIP predates the menu correction. Its hash is unsuitable for this gate.

The A2-008 implementation passed **324 tests across 47 files, 11,531 assertions, zero failures** in 70.02 seconds during concurrent local browser work. All six donor byte checks passed. The existing labs, controller correction, donor bytes, licence, notices and old record namespaces are unchanged. Schemas 1–2 retain the [four earlier fixed receipts](A2-006-qualification.md#baseline-and-preservation). All 30 exports for schemas 3–8 matched their published file hashes and matched the newly generated baseline files byte for byte. Both historical experiment outputs matched on repetition and across the merge. KINETIC's 16,024 nonzero quantised momentum residuals in 20,736 cases remain in the report.

## Reproduce the candidate

Start from a checkout containing both commits. Use Bash with Bun, Git, Info-ZIP and standard utilities. Set `PLAYWRIGHT_CORE` to an existing absolute path ending in `playwright-core/index.mjs` and optionally set `CHROME` to a local executable for the browser steps. These scripts install nothing. Each check uses the extracted source, with files and reports written beside it.

```sh
work=$(mktemp -d)
set -eu
candidate=888b4a3e62462c7335ec9911b86f519c0a10b55b
base=03a20320a1d1ae1f15dc6fdc99991fb2088c5ff0
previous=5699281ecd2749fd16e12aca32bee70e7e625026
git merge-base --is-ancestor "$previous" "$base"
git diff --exit-code "$previous" "$base"
git diff --exit-code "$base" "$candidate" -- vendor DONORS.json LICENSE NOTICE core platform iron resistance brawler kinetic breach tempest index.html app.js style.css
git show -s --format='%H %T %P' "$candidate"
mkdir -p "$work/src"
git archive --format=tar "$candidate" > "$work/source.tar"
tar -xf "$work/source.tar" -C "$work/src"
cd "$work/src"
bun run verify
bun run offline
cp dist/ARCADE2-0.8.0.zip ../first.zip
bun run offline
cmp ../first.zip dist/ARCADE2-0.8.0.zip
unzip -tq dist/ARCADE2-0.8.0.zip
unzip -q dist/ARCADE2-0.8.0.zip -d ../portable
diff -qr dist/ARCADE2-0.8.0 ../portable/ARCADE2-0.8.0
sha256sum ../source.tar dist/ARCADE2-0.8.0.zip
wc -c ../source.tar dist/ARCADE2-0.8.0.zip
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
echo '239902ee808c0a645ad068256954b2474a34b9dc3818b51dd057459e6662b95c  ../lancer-experiments.json' | sha256sum -c -
set -eu
bun run browser > ../http.log 2>&1 & live=$!
bun run browser ../portable/ARCADE2-0.8.0 > ../file.log 2>&1 & off=$!
for id in brawler kinetic breach tempest lancer; do bun run "audio:$id" > "../audio-$id.log" 2>&1; done
bun run stress:lancer > ../stress.log 2>&1
bun run stress:tempest > ../stress-tempest.log 2>&1
wait "$live"
wait "$off"
diff -u <(grep -v '^Chrome\|^\$' ../http.log) <(grep -v '^Chrome\|^\$' ../file.log)
tail -n 3 ../http.log ../file.log
```

To compare directly, set `baseline` to the separate directory holding the merged version's 30 JSON exports and the two text reports. From the extracted source directory run the following.

```sh
for file in "$baseline"/{classic,resistance,street,kinetic,breach,tempest}-*.json "$baseline"/{experiments,director}.txt; do
  cmp "$file" "../$(basename "$file")"
done
```

## Input-only evidence

The [flight ledger](A2-008-flights.json) is the exact output of `bun scripts/lancer-experiments.js`. Each row in `flights` records the profile, mode, completion tick, six cumulative splits, resource and pressure measurements, authoritative SHA-256 in `receipt` and SHA-256 of the exported CLI JSON including its trailing newline in `file`. All 36 CLI exports matched the ledger. Running the experiment twice produced byte-identical reports.

The [reference pilot](../scripts/lancer-route.js) operates from tick zero. It reads the simulated positions and sends movement and continuous Pulse. No change of loadout, missile, charge, skip, state modification, extra life or retry is required. It can pick up repairs and power. Each craft and difficulty completed Campaign, Boss Rush, Any% and 100% Objectives, a total of **488,538 ticks**. Every flight had twelve phase transitions, six clears, zero omitted events and zero deaths. The 100% routes took all twelve cores. These witnesses establish completion under the measured rules. They make no optimal-time claim.

| Ship and difficulty on Meridian | Campaign | Boss Rush | Any% | 100% Objectives |
|---|---:|---:|---:|---:|
| lancer · arcade | 15423 | 7026 | 15423 | 15554 |
| lancer · expert | 15755 | 7210 | 15755 | 16257 |
| lancer · master | 15745 | 7088 | 15745 | 15733 |
| wraith · arcade | 15338 | 7284 | 15338 | 15377 |
| wraith · expert | 15151 | 7508 | 15151 | 15674 |
| wraith · master | 16196 | 7491 | 16196 | 16455 |
| bastion · arcade | 15575 | 7044 | 15575 | 15703 |
| bastion · expert | 15823 | 7221 | 15823 | 16014 |
| bastion · master | 15579 | 6903 | 15579 | 15826 |

### Replay and timing contract

Schema 9 has exactly `schema, lab, rules, profile, category, inputs, digest`. Its identity is `lancer`, `a2-008-v1`, an allowlisted `ship-difficulty-meridian` and one of `practice`, `campaign`, `survival`, `rush`, `any` or `100`. The frame is exactly `x, y, held, pressed`, with directions −1, 0 or 1 and nonnegative integer masks. Action bits are fire 1, charge 2, missile 4, module 8, speed 16, precision 32, swap 64 and Next 128. A deliberate charge release adds 256 to the pressed mask only. The parser rejects extra keys, malformed samples, histories above 90,000 ticks, input after terminal state and mismatched identities. Storage and file limit is 6,000,000 bytes.

The SHA-256 covers UTF-8 JSON of the reconstructed CPU state including packed commands. A second hash implementation and alternate fixed-clock partitions checked receipts. Each import reconstructs before playback. A hash does not prove human authorship. Local packing uses the `A2L1\n` prefix. A race PB key is `arcade2:lancer:pb:1:a2-008-v1:<profile>:<category>`. Only verified live races with six splits, victory, no assistance and no deaths qualify. Twelve cores are additionally required in 100%. The [record suite](../tests/lancer-records.test.js) checks all eighteen keys, wrong-profile imports, older namespaces, corrupt packing, tampering, partial histories, ghost positions and the ineligible completed routes.

## Independent mechanism checks

* [Adversarial histories](../tests/lancer-adversarial.test.js) used seeds 1–1024 and paired single-tick and batched schedules. The first schedule covered 236,993 ticks, 10,742 newly observed hulls, 4,655 warnings, 2,361 launches, 1,835 cancellations, 15 release refusals with live owners and 41,868 projectile births. Some histories end with pending warnings. Peak hostile projectiles were 21, peak cost seven, and the journal observed 505 eligible rail repeats. It covered all eight hostile and seven player attack classes. Separate probes exercised 27 fatal endings and the full authored formation catalogue.
* [Flight fixtures](../tests/lancer-flight.test.js) exercised moving and grazing intersections, missile debits, dock ownership, recoverable power, retirements, rigid and changing offsets, replacements, recovery, launch geometry and every guardian's death and phase boundaries. [Reachability tests](../tests/lancer-reach.test.js) compared independent frontier enumeration, negative windows and actual motor witnesses. See [research](A2-008-research.md) for domains and retained failures.
* [Input](../tests/lancer-input.test.js), [rendering](../tests/lancer-render.test.js) and [audio](../tests/lancer-audio.test.js) tests exercised the corrected reader, repeated navigation polls, handoffs, cancellation, immutable snapshots, warning alignment, inaccessible output, duplicate observations and exhaustion. Visual settings do not supply replay commands.

## Disconnected replay matrix

A separate Chrome context with networking disabled played **all 36 recordings** from the extracted portable ZIP. Every import verified, ended with six matching splits, retained its combined profile and exported an equal JSON object. Local storage stayed empty. This pass exercises the verified playback path. The integrated browser suite separately generates live runs through the controls.

```sh
bun - <<'BUN'
import assert from "node:assert/strict";
import {checkBrowser,manualFrames,browserControls} from "./scripts/browser.js";
import {formatTicks} from "./lancer/records.js";
const {flights}=await Bun.file("../lancer-experiments.json").json();
await checkBrowser(async(page,base)=>{
  const {upload,waitText,advance,status,download}=browserControls(page);
  await page.addInitScript(manualFrames);
  for (const {category,profile,ticks,splits,receipt} of flights) {
    const file=await Bun.file("../lancer-"+category+"-"+profile+".json").json();
    await page.goto(base+"lancer/index.html");
    await advance(0);
    await upload(file);
    await waitText("status","Verified replay");
    await advance(0);
    await advance(ticks);
    assert.equal(await status(),"Replay complete");
    assert.deepEqual(await page.locator("#stages li b").allTextContents(),splits.map(formatTicks));
    assert.equal(await page.inputValue("#profile"),profile);
    assert.equal(await page.evaluate(()=>localStorage.length),0);
    assert.deepEqual(await download(),file);
    console.log(category,profile,ticks,receipt);
  }
},"../portable/ARCADE2-0.8.0");
BUN
```

The optional example bundle contains those 36 JSON recordings, the experiment report and a checksum list for the recordings. It is separate from the game ZIP. SHA-256 of the 165,908-byte `ARCADE2-0.8.0-replays.zip` is `f3d4e9590c32b262b3b7ca7b5628191f51f5731bc52119d37e771d9e41c9cc3f`. In an early comparison the output redirected to a regular file differed at byte seven from output piped to `cmp`. Info-ZIP distinguishes seekable and streaming output. Both runs now use regular files, matching bytes. The extracted recordings passed all 36 hash checks.

```sh
(
  cd ..
  mkdir -p examples
  cp lancer-*.json lancer.sha256 examples/
  cd examples
  chmod 644 lancer-*.json lancer.sha256
  export TZ=UTC LC_ALL=C ZIPOPT=""
  touch -d @946684800 lancer-*.json lancer.sha256
  zip -q -X - lancer-*.json lancer.sha256 > ../ARCADE2-0.8.0-replays.zip
  zip -q -X - lancer-*.json lancer.sha256 > ../repeat.zip
  cmp ../repeat.zip ../ARCADE2-0.8.0-replays.zip
  unzip -tq ../ARCADE2-0.8.0-replays.zip
  sha256sum ../ARCADE2-0.8.0-replays.zip
)
```

## Computational and signal measurements

[Chrome stress](../scripts/lancer-stress.js) replayed the Lancer Master 100% history in a local browser twice with Spectacle recipes, shake and flashes. Each pass processed 15,733 simulation ticks and 5,124 events. Both receipts matched `e05472039aaea948b133af06f165a3668faf8ea404ecbc4527e53d2d8874f710`.

| Particle slots | Peak active | Omitted particles | p50 ms | p95 ms | p99 ms | Max ms |
|---:|---:|---:|---:|---:|---:|---:|
| 512 | 512 | 113 | 1.3 | 2.2 | 2.8 | 22.4 |
| 0 | 0 | 82,085 | 1.0 | 1.9 | 2.3 | 23.3 |

The interval includes the CPU step, detached clone, observer with sound off, 480 × 270 Canvas 2D render and one synchronous pixel readback. Quantiles use nearest rank. The task yields every 120 ticks outside the measurement. Other regression work shared the host. Maximum observations exceeded 16.67 ms in both runs. These samples do not establish frame delivery, long-term thermal performance, quality or a general speed advantage for any storage strategy.

[Native Web Audio](../scripts/lancer-audio.js) at 48 kHz stereo gave 45 distinct signals, twelve stage and guardian tracks plus 33 cue variants. Peak amplitudes ranged from 0.029792 to 0.354013. The 30-second overload submitted 28,784 events with 71,960 layer requests. The graph used four tables and 24 bounded sources. It accepted 4,412 requests including 2,133 replacements, refused 67,548 and peaked at 0.498625. These are generated signal checks. They cannot establish listening quality or perceptual latency.

[Gallery capture](../scripts/lancer-gallery.js) used verified Master playback at ticks 1960, 2870, 5551, 7491, 11012 and 15006. Two development runs reproduced the selector image SHA-256 `bbd57c18c1e07b9d557d970d3cbdbc0ef792074e15b8780811ed8274bb8f598a` and gallery `bd92f6c5bf90bba462f27cae28d492f8dbfd7b7feed61f464011118d5b3964fe`. To regenerate, run `bun scripts/lancer-gallery.js` in a disposable checkout with the local Chrome driver. It writes the two images. Other rasterisers may differ.

### Live clock

An additional smoke pass with normal animation timestamps and enabled sound reached tick 719 with six kills, one object destroyed, 187 events and receipt `6697d3a692e52aaaaa3aeb2077bc9ca0649d8f0248a9356db2e9dcd42f3aabbb` on both transports. Across 720 browser-reported intervals the p50, p95, p99 and maximum were 16.70, 16.70, 16.80 and 16.80 ms in each pass. Actual key timing can vary. The reproduction below omits only the paused screenshots.

```sh
bun - <<'BUN'
import assert from "node:assert/strict";
import {checkBrowser,browserControls} from "./scripts/browser.js";
import {verifyReplay} from "./lancer/records.js";
for (const path of [undefined,"../portable/ARCADE2-0.8.0"]) {
  await checkBrowser(async(page,base)=>{
    const {download}=browserControls(page);
    await page.goto(base+"lancer/index.html");
    await page.locator("#settings summary").click();
    await page.selectOption("#presentation","spectacle");
    await page.locator("#settings summary").click();
    await page.click("#sound");
    await page.click("#start");
    await page.keyboard.down("j");
    const times=await page.evaluate(()=>new Promise(resolve=>{
      const a=[];
      function record(t) {
        a.push(t);
        if(a.length<721) requestAnimationFrame(record);
        else resolve(a.slice(1).map((t,i)=>t-a[i]));
      }
      requestAnimationFrame(record);
    }));
    await page.keyboard.press("Escape");
    await page.keyboard.up("j");
    const file=await download(),s=await verifyReplay(file);
    assert(s.shots>50 && s.kills>0 && !s.deaths);
    times.sort((a,b)=>a-b);
    const ms=[.5,.95,.99,1].map(p=>times[Math.ceil(times.length*p)-1].toFixed(2));
    console.log(s.tick,s.kills,s.destroyed,s.eventCount,ms.join("/"),file.digest);
  },path);
}
BUN
```

## Integrated Chrome results

The [browser harness](../scripts/browser.js) ran the selector and all nine laboratories over loopback HTTP and from the extracted ZIP under `file://` with Chrome's context offline. It rejects page errors, failed HTTP responses and unexpected external requests. Both transports passed. Their transcripts matched after stripping invocation and ephemeral address lines. The earlier game transcripts also matched the corrected baseline.

* The [VOID LANCER driver](../scripts/lancer-browser.js) drove the page through DOM keyboard events, supplied animation timestamps and compared exports to the resolved command histories. It did not patch combat or progress. Both transports completed Lancer Arcade Campaign, Bastion Expert Boss Rush, Wraith Expert Any% and Bastion Master 100%. Their receipts matched the ledger. A separate Lancer Arcade Any% clear with a Practice request at tick one remained ineligible, receipt `7009294d96b0e8ffc0acc9578b7049876d412850c58a57330c24e472819947e4`.
* Both races reloaded their verified PBs and six splits. The ghost changed the canvas image without changing the export. Reimport restored the original selectors and playback could not recreate a deleted record. Altered digests and an old schema were refused. At 240 Survival ticks, the default, Spectacle, Classic, enabled sound, batched clock and changed viewport trials produced equal recordings, receipt `56766704c3dca5cc54052f8960f6af9d12841e7b33a9ca33f323d68e310d7083`.
* The actual shared GamepadReader processed synthetic devices under 60-poll gesture holds in Bun. Chrome held D-pad and analogue directions for 18 polls, checked direct changes without neutral, then verified fresh movement after neutral. Focus loss, pause, visibility, remapping, tap capture, disconnected devices, overlapping touch cancellation, deliberate and cancelled charge release, Practice overlays and the 18/19-tick Master boundary passed.

### Scope

See [negative findings and corrections](A2-008-research.md#failed-experiments-and-corrections). The tests distinguish finite escape witnesses from player reaction and skill. No real controller, touchscreen or audio device was physically evaluated. Perceived difficulty, attack readability, enjoyment, listening quality, input latency and sustained performance on owner hardware remain review gates. No cross-runtime or cross-GPU guarantee follows. No permanent invariant was allocated. A2-009 remains on hold for explicit owner acceptance.
