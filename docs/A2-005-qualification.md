# A2-005 qualification · KINETIC

Executed 15 December 2026 in Adelaide. Target v0.5.0. See the [game guide](A2-005.md) and [research notebook](A2-005-research.md). The implementation commit is the qualification head for all executable gates. The following documentation commit records the observations. The PR description identifies that separate final head and tree so the document does not have to contain its own Git hash.

| Identity | Value |
|---|---|
| Feature branch | `feat/a2-005-the-kinetic-world` |
| Previous qualified candidate | `4adb4416df56738e54cbc5291c2b78de3d3ebde0` |
| Merged baseline, PR #7 | `8ece79e0b3fc4eb3762271f41ad5520a9176eefd` |
| Baseline tree shared with previous candidate | `5429108a73614d993178e78a0357c5ac80591ac3` |
| Baseline source tar SHA-256 | `e93ee6f93ab936449896bc7728ffd982171fdfac8814550e7ff41590c2da63ac` |
| Implementation and qualification head | `035f1a850a2df348b339fd03e5e7651594d292c7` |
| Implementation tree | `c0a14644e5ddd39b12163b80858c2bafaa3eba84` |
| Implementation source tar, 1,863,680 bytes, SHA-256 | `60a386ad72bfb845fbc35ad3915dae890bac0645eacdd488390a8618daf0915d` |
| ARCADE2-0.5.0.zip, 446,805 bytes, SHA-256 | `5ed2307de06927543b3fba8541c1ff5155860f0586be4344d2ff450381347d87` |

Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, Git 2.53.0, Bun 1.4.5+a7733435c, Info-ZIP 3.0, Google Chrome 158.0.8127.107 headless with its browser sandbox enabled and local Playwright Core 1.64.0. Playwright is optional browser test tooling. The game and Bun suite require no package installation.

## Baseline before implementation

Checked the merge and previous candidate, extracted the merge with `git archive --format=tar`, and ran [the A2-004 procedure](A2-004-qualification.md) from `bun run verify` through its browser and audio commands. Also repeated its supplemental browser block against both environments. The initial Chrome launch under workspace process restrictions failed before page load. The same checks succeeded with local browser process access.

* **148 tests, 4,509 assertions, 20 files, zero failures**. Six donor blobs verified. Two builds matched the expected 355,485-byte portable ZIP SHA-256 `98344d4992c9b23ae128015b36c1061eaf3720728009576b9957b7f111a605a3`. Archive integrity and extracted directory comparison passed.
* All 17 CLI exports matched the prior published file identities. The same files from the new implementation matched both the SHA-256 list and the baseline files via `cmp`. They cover both Classic runs, all six Resistance runs and all nine Street runs. [Schema 1](../tests/flow-completion.test.js) and [schema 2](../tests/speedrun.test.js) check the four earlier fixed receipts in both suites.
* Historical HTTP and disconnected file suites passed, as did the 21-clip Street audio test. The supplemental real-time Survival samples each produced 120 ticks, six hits and 60 damage. All three Campaign imports played back to the expected receipts without writing records.
* The implementation preserves the complete donor directory, licence, notice, catalogue, historical game code and core modules byte for byte. The selector test now traverses six links and also runs the new browser gate.

## Clean archive reproduction

Run from a Git checkout containing the implementation. Fetch the PR branch first if necessary. These commands produce a fresh source tree, a second build and an independently extracted file-open copy. The historical list is read from the first replay hash block in the existing A2-004 evidence.

```sh
work=$(mktemp -d)
set -eu
candidate=035f1a850a2df348b339fd03e5e7651594d292c7
base=8ece79e0b3fc4eb3762271f41ad5520a9176eefd
previous=4adb4416df56738e54cbc5291c2b78de3d3ebde0
git merge-base --is-ancestor "$previous" "$base"
git diff --exit-code "$previous" "$base"
git diff --exit-code "$base" "$candidate" -- vendor DONORS.json LICENSE NOTICE core platform iron resistance brawler index.html app.js style.css
git show -s --format='%H %T %P' "$candidate"
mkdir -p "$work/src"
git archive --format=tar "$candidate" > "$work/source.tar"
tar -xf "$work/source.tar" -C "$work/src"
cd "$work/src"
bun run verify
bun run offline
cp dist/ARCADE2-0.5.0.zip ../first.zip
bun run offline
cmp ../first.zip dist/ARCADE2-0.5.0.zip
unzip -tq dist/ARCADE2-0.5.0.zip
unzip -q dist/ARCADE2-0.5.0.zip -d ../portable
diff -qr dist/ARCADE2-0.5.0 ../portable/ARCADE2-0.5.0
sha256sum ../source.tar dist/ARCADE2-0.5.0.zip
wc -c ../source.tar dist/ARCADE2-0.5.0.zip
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
export PLAYWRIGHT_CORE="$HOME/.local/share/qsol/browser-tools/node_modules/playwright-core/index.mjs"
bun run browser
bun run browser ../portable/ARCADE2-0.5.0
bun run audio:brawler
bun run audio:kinetic
```

The two complete browser gates ran concurrently in separate fresh profiles. The sequential commands repeat each gate. Point `PLAYWRIGHT_CORE` at an existing local `playwright-core/index.mjs` and set `CHROME` if `google-chrome` is absent from PATH. Use `bun run browser:kinetic` in place of either browser command to isolate this game. The [gallery script](../scripts/kinetic-gallery.js) regenerates the selector still and six-stage gallery from verified Objectives playback. It writes PNGs in the current checkout. Rerun qualification on the exact archived source before regenerating images on a different host.

## Results

The clean candidate passed **192 tests, 7,063 assertions, 27 files, zero failures**. Six donor blobs verified. Both builds, the extracted file comparison, ZIP integrity test and a comparison against the working-copy ZIP passed. The controlled experiment JSON repeated byte for byte with SHA-256 `e0d55c3c18ccc03ecfcc0e04425696c78825220293721f9a9ce1019a1858b012` including its trailing newline.

* [Motion](../tests/kinetic-motion.test.js) covers movement, variable jumping, coyote and buffer expiry, airborne control, seam ordering, blocked strokes, stacked cargo, launch, drag, fields and bounded repair.
* [Machine fixtures](../tests/kinetic-machines.test.js) check circuit closure, latch and pressure lifecycles, timer boundaries, custody while crossing, barrier permanence, assisted restoration, race loss, hazard warnings and rewind isolation.
* [Adversarial checks](../tests/kinetic-adversarial.test.js) repeat each seed 1–1,024 twice for 200 ticks with a fixed 32-bit generator. They test natural starts and constructed machine, cargo and velocity fixtures. The tests check integer bounds, penetration, support identity and contacts, every moving support type, correction counts, exclusive custody, transfer admission and exact final serialization. A separate lattice walker checks 968 thin-obstacle cases.
* [Conservation oracles](../tests/kinetic-conservation.test.js) compare 65 independently enumerated transfer requests and 20,736 mass and velocity combinations. The [notebook](A2-005-research.md) reports residuals, falsifiers and domain limits. [Presentation](../tests/kinetic-render.test.js) draws frozen snapshots and checks map and ghost isolation. [Input](../tests/kinetic-input.test.js) exercises keyboard taps, remaps, overlapped fingers, canceled samples, hot swaps and neutral arming.
* [Record tests](../tests/kinetic-records.test.js) verify rejection of malformed identities, bad digests, post-terminal commands, misplaced records, malformed compact expansions and noncompetitive evidence. They also check a 108,000-tick terminal recording and the preservation of historical keys.

## Input-only clears

The [pilot](../scripts/kinetic-route.js) uses position, speed, support, prompts and machine indicators. Only signed direction, held bits and pressed bits enter the game. It never loads a fixture, sets a position or writes a switch. A second simulation plays the fixed schedule. The shared verifier reconstructs each receipt from spawn. Tests compare single ticks with repeated 6 / 1 / 3 / 2 / 5 groups for Campaign and both race modes. Challenge independently plays 2 / 5 / 3 groups and reconstructs from the file.

| Mode | Cumulative exit ticks | Clock | Prints | Cell transfers |
|---|---|---|---:|---:|
| Campaign | 751 / 1565 / 2270 / 3076 / 3892 / 4893 | 01:21.550 | 0 | 16 |
| Any% | 751 / 1565 / 2270 / 3076 / 3892 / 4893 | 01:21.550 | 0 | 16 |
| 100% Objectives | 846 / 1834 / 2485 / 3507 / 4330 / 5340 | 01:29.000 | 6 | 16 |
| Challenge | 724 / 1389 | 00:23.150 | 2 | 4 |

All four runs had zero deaths, corrections, reset commands and rewinds. Campaign registered five automatic checkpoints. Both races registered zero. Challenge and Campaign cannot earn a PB.

### Export file SHA-256

These include the single newline from the CLI. Browser downloads omit that newline.

```text
5d861bb691c86542cfe0aafbf8e0b290e4b6ec8a9bb67a7fc9bdafed1dd644d8  kinetic-100.json
d53d87bd5ad94511689b39c62556745af6090d946d9699f6e9879f2bdc97f9d1  kinetic-any.json
9471653741a5311c6734b5ed70be4b539da3a6efef2db6049048e4ad9979908e  kinetic-campaign.json
e0e4f54dfca6f087fecdbb529472277a9c5f482e1bf792db730c7212b92da279  kinetic-challenge.json
```

### Authoritative SHA-256 receipts

The values appear in the `digest` field inside each file.

```text
6a041a6d00a34f9b82306b26abc3a2a342a8ed18b0ea28b7f980684f7cdfaa1f  kinetic-campaign.json
428eed4694e4cd103dcfb186da3c5d1393c85453f76e70f27f9dc3e222769e99  kinetic-challenge.json
7e353cd29c3bdac9c2f17fb63d76a213503e2930ac0002428644755b3c9d43dc  kinetic-any.json
8636e7631e687ad289e8c83089a5cb02a2059c350b224b2174e590650157cbb9  kinetic-100.json
```

## Browser observations

The [shared harness](../scripts/browser.js) checks for page exceptions, HTTP errors and unexpected URLs. The [integrated gate](../scripts/qualify.js) follows all six selector links under the real animation loop. The disconnected pass uses file URLs from the extracted ZIP, with the browser context set offline. Each game runs in the browser. Longer checks replace animation timestamps so multiple simulation ticks can elapse per draw.

The [KINETIC gate](../scripts/kinetic-browser.js) tests an entire tap between frames, blur under held inputs, pause, visibility change, a canceled remap, a live rebind, keyboard focus on a summary, independent audio sliders, map and observatory, Practice rewind and stage advance. A 390 × 844 viewport exercises three emulated contacts and cancellation. A simulated standard gamepad starts held, passes neutral and is checked for movement, Use, rearming, Drop and disconnection.

For each clear the driver uses Playwright keyboard transitions for at least 240 ticks and canvas keyboard events afterward. It sends timestamps in groups of at most five ticks. It compares every recorded sample to the schedule. It also adds a single reset command to the start of a separate Any% run. That run can finish with a valid replay but remains ineligible. Reload, ghost isolation, playback with a cleared record slot and tampering exercise the storage boundary. A playback cannot refill the slot.

### Supplemental real-time check

This smoke test uses the unmodified browser clock and the game's displayed prompt. Both runs here exported 240 ticks, ended at x = 430.125 px through the first door, and observed the horizontal impact 160 → 160 with zero residual. Both receipts were `f0ec371cabb09e04f852c205ebc5b7ee4a12239c3cec4a688db2cefe4c122c71`. Real-time scheduling can change the exact tick count and receipt. Run inside the same extracted source directory with the browser environment set as above.

```sh
bun - <<'BUN'
import assert from "node:assert/strict";
import {checkBrowser,browserControls} from "./scripts/browser.js";
import {verifyReplay} from "./kinetic/records.js";
for (const path of [undefined,"../portable/ARCADE2-0.5.0"]) {
  await checkBrowser(async(page,base)=>{
    const {download}=browserControls(page),kb=page.keyboard;
    await page.goto(base+"kinetic/index.html");
    await kb.press("Escape");
    await kb.down("d");
    await page.waitForFunction(()=>document.querySelector("#objective").textContent.includes("terraces"));
    await page.waitForFunction(()=>document.querySelector("#clock").textContent.startsWith("00:03."));
    await kb.down("Space");
    await page.waitForFunction(()=>document.querySelector("#clock").textContent.startsWith("00:04."));
    await kb.up("Space");
    await kb.up("d");
    await kb.press("Escape");
    const file=await download(),s=await verifyReplay(file);
    assert(s.machines.find(m=>m.id==="trellis").on);
    assert(s.p.x>416*32 && s.momentum && !s.deaths);
    console.log("real clock",s.tick,s.p.x/32,s.momentum,file.digest);
  },path);
}
BUN
```

The Chrome audio checks used 48 kHz mono OfflineAudioContext. KINETIC produced 19 distinct, non-silent clips with peaks from 0.033061 to 0.342550 across six stage cues and thirteen effects. Street produced 21 distinct clips with peaks from 0.089878 to 0.405744.

## Failed cases and interpretation

* An early ledge fixture landed exactly on a face **while moving upward**. Treating that touch as ground minted a second jump. A second fixture retained jump credit through a spring launch. In both, the next jump reset vertical speed to −213. After separating touch from support and clearing jump credit on launch, the next speeds were −202 and −341. Both fixtures remain in the adversarial suite.
* Omitting the high-socket retrieval in Magnetic Labyrinth could leave a cell behind a closing gate. Dropping while inside the gate could also hide a loose cell inside a solid. The gate now starts on removal and needs carried power. Drop requires a stationary surface clear of doorways. Both modified input paths were rechecked, and the machine tests cover the two guards.
* The first pilot missed a terrace and hit the wrong side of the drained crate. Adjusting the run-up and backtracking over the crate solved them with ordinary controls. After the spring fix the pilot could no longer wait for a grounded sample on a launching coil. It now recognizes departure by negative vertical speed.
* A frozen render probe exposed an unset wire colour. The wire brush now supplies the colour explicitly. A browser attempt during concurrent source edits exported the requested sample count but had not cleared Any%. Its Campaign digest also differed from the then-current implementation. A fresh run passed after the edits settled. Only a fixed archived tree counts as final qualification.
* Of 20,736 isolated collisions, 16,024 had nonzero quantization residuals. Whole-world momentum conservation is outside this model. The rigid-carry relationship also fails if the rider jumps or rides a belt relative to the platform.

## Browser results and limits

Both integrated commands exited successfully, including the six real-loop link checks, Classic and Resistance clears and all six competitive Street slots. The supplemental A2-004 Survival and Campaign block also passed again on both paths with the directory name updated to `ARCADE2-0.5.0`. Both real-time Survival samples returned 120 ticks, six hits and 60 damage. The harness recorded no unexpected external requests, failed HTTP responses or page exceptions along the tested paths.

KINETIC matched the four CLI state receipts in both browser environments. The assisted Any% finish at 4,893 ticks returned `4f5ea457c3e303e49559bc243b852a5c1a843d32d1cc91f1a8a80b89125b931b` and saved nothing. Both verified race slots coexisted in each profile, occupying 4,277 and 4,924 characters in compact form. PB reload, same-stage ghost display, JSON export, import, playback, isolation and digest tamper rejection passed.

Schema 6 uses `kinetic`, `a2-005-v1`, `operator`, category and exact ordered frames with x in −1, 0, 1 and two seven-bit masks. Jump, Run, Use, Drop, Reset, Rewind and Next have values 1, 2, 4, 8, 16, 32 and 64. Only Any% and Objectives are admitted to `arcade2:kinetic:pb:1:a2-005-v1:operator:<category>` under `any` or `100`. A2K1 compression is confined to local storage. The input limit is 108,000 frames and the record file cap is 6,000,000 bytes.

These checks show reachability and repeatability on the tested paths. The pilot has precise position and timing information. It measures neither optimal routes nor human difficulty. UI screenshots, emulated contacts, simulated pads and offline signal measurements leave physical device comfort, keyboard rollover, listening, sustained frame pacing and owner play feel open. Storage on file URLs varies by browser. The solver covers the specified axis order, rectangular contacts and authored rails. Slopes, rigid-body rotation, general physical accuracy and cross-runtime or cross-GPU equivalence remain outside the evidence.

No merge, tag, release, deployment or upstream promotion is part of this qualification. A2-006 is on hold pending explicit owner acceptance.
