# A2-006 qualification · BREACH

Executed 15 December 2026 in Adelaide for the v0.6.0 review candidate. The implementation commit is the qualification head. All executable checks below refer to its clean Git archive. A subsequent documentation-only commit adds the [guide](A2-006.md), [research notes](A2-006-research.md) and this evidence. The PR records the final documentation head, tree and corresponding source archive separately to avoid self-reference.

| Identity | Value |
|---|---|
| Feature branch | `feat/a2-006-the-director` |
| Prior qualified KINETIC candidate | `7d81ee6835bb45c7597c9039611bda12578c7a04` |
| Merged baseline, [PR #8](https://github.com/QSOLKCB/ARCADE2/pull/8) | `63385348e0d54a187e17ad5e6ce58f7904f1cc41` |
| Shared baseline and prior candidate tree | `1b0c1691600670876260af4fbd2e0f6d7091334d` |
| Baseline source tar, 1,873,920 bytes, SHA-256 | `3937003ab2f0d53a67a0c88fdef71f2989819d91d90462c0e5a4211fc1fa3331` |
| Baseline ZIP, 446,805 bytes, SHA-256 | `5ed2307de06927543b3fba8541c1ff5155860f0586be4344d2ff450381347d87` |
| Implementation and qualification head | `d680790c345b8e2a668f80a8261f350a09528841` |
| Implementation tree | `7a08d9efee11614aa3512f908ab1f77d5a276208` |
| Implementation source tar, 3,624,960 bytes, SHA-256 | `361fb5c5bc43e479078329bfa3c31cb4192db761ee77263ca01139a75816c564` |
| ARCADE2-0.6.0.zip, 712,188 bytes, SHA-256 | `2a88ae30fa1b3af59595799c1adb7e043afac6c60396650af650c639927d5925` |

Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, Git 2.53.0, Bun 1.4.5+a7733435c, Info-ZIP 3.0, headless Google Chrome 158.0.8127.107 with the Chrome sandbox enabled, local Playwright Core 1.64.0. Only the optional browser tools require that driver. The SHA-256 values for source use Git's uncompressed tar with no path prefix. Archive timestamps and compression settings matter.

## Baseline and preservation

Checked the merged ancestor and tree against the owner's identities. Extracted the merge into an empty directory. Followed the [KINETIC reproduction procedure](A2-005-qualification.md) using the merge as candidate. Ran the complete historical suite and donor verification, built twice and compared bytes, checked ZIP integrity, extracted and compared the directory, generated all prior routes and ran the integrated browser suites and both audio probes. The supplemental live-clock comparison was run separately.

* **192 tests passed, zero failures, 7,063 assertions, 27 files**. All six donor byte checks passed. Both builds reproduced the prior ZIP identity above.
* The implementation preserves all old campaign directories, core modules, donor files and their notices byte for byte. The 17 Classic, Resistance and Street exports and the four KINETIC exports matched the [A2-004](A2-004-qualification.md) and [A2-005](A2-005-qualification.md) hash lists. All 21 files also matched the freshly generated baseline copies via `cmp`. KINETIC's experiment output matched exactly, including 16,024 nonzero momentum residuals in 20,736 cases.
* [Flow completion](../tests/flow-completion.test.js) and [SECTOR ZERO records](../tests/speedrun.test.js) checked the remaining fixed historical receipts. No schema migration or rewriting of earlier PB namespaces was performed.

| Schema | Run | SHA-256 receipt |
|---|---|---|
| 1 | Flow | `930a5617919fcd0a868780aad2c34aade25d5e396274652cda418f58238b266b` |
| 1 | Legacy | `34f00cf4f25d3dc4152f47997dc287db51a0a3cb6fbb304cd65739d59d6613d6` |
| 2 | Any% | `ff49d0bf7e26a58ed7e091917f7ab8da75e70c3fa130e892728e7b1d7f43bbfb` |
| 2 | 100% | `fe3e4c14c3ba57aa94000b3b59c673b5e7bf0c4a6ed66c1f8c31d34ce5bd1f8f` |

## Reproduce the implementation

Run in a checkout containing this feature branch. Use a separate working directory for each baseline or candidate to avoid stale portable contents. Set `PLAYWRIGHT_CORE` to the absolute path of a local `playwright-core/index.mjs` and optionally `CHROME` to your browser executable for the last five commands.

```sh
work=$(mktemp -d)
set -eu
candidate=d680790c345b8e2a668f80a8261f350a09528841
base=63385348e0d54a187e17ad5e6ce58f7904f1cc41
previous=7d81ee6835bb45c7597c9039611bda12578c7a04
git merge-base --is-ancestor "$previous" "$base"
git diff --exit-code "$previous" "$base"
git diff --exit-code "$base" "$candidate" -- vendor DONORS.json LICENSE NOTICE core platform iron resistance brawler kinetic index.html app.js style.css
git show -s --format='%H %T %P' "$candidate"
mkdir -p "$work/src"
git archive --format=tar "$candidate" > "$work/source.tar"
tar -xf "$work/source.tar" -C "$work/src"
cd "$work/src"
bun run verify
bun run offline
cp dist/ARCADE2-0.6.0.zip ../first.zip
bun run offline
cmp ../first.zip dist/ARCADE2-0.6.0.zip
unzip -tq dist/ARCADE2-0.6.0.zip
unzip -q dist/ARCADE2-0.6.0.zip -d ../portable
diff -qr dist/ARCADE2-0.6.0 ../portable/ARCADE2-0.6.0
sha256sum ../source.tar dist/ARCADE2-0.6.0.zip
wc -c ../source.tar dist/ARCADE2-0.6.0.zip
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
bun run audio:brawler
bun run audio:kinetic
bun run audio:breach
bun run browser
bun run browser ../portable/ARCADE2-0.6.0
```

**237 tests passed, zero failures, 9,637 assertions in 34 files**. All six donors verified. ZIP repeat, integrity and directory comparison passed. The separate statistical rerun is already included in the 237. The independent checks inside each seed throw on failure and do not inflate the Bun assertion count.

The 1,024 paired trials admitted 4,034 actors per set of seeds with 3,149 refusal observations including searches, 768 forced expiry refusals, 204 relief and 32 surge schedules. They covered all 36 profile/deck/chamber combinations. Separate Survival fixtures cleared 12 generations. Two runs of `scripts/breach-experiments.js` produced identical output with SHA-256 `b4326e4b98e860b3f7fa569dea5a67fcce9580a42099fa16c4345a967170007a`. See the [pressure thresholds, independent accounting and retained failures](A2-006-research.md).

## Input-only campaign evidence

The [pilot](../scripts/breach-route.js) starts from a fresh state and can only submit ordinary keyboard-equivalent samples. Map reads guide its next choice. The verifier reconstructs independently from tick zero using only the recorded frames. The [records suite](../tests/breach-records.test.js) also reconstructs across different frame partitions and checks checksums, all six cumulative splits, PB reloads, import rejection and record isolation. Each run below cleared 18 encounters, used zero assists and lost zero lives. None used the optional amplifier or Prism.

| Profile | Mode | Cumulative ticks | Logs | Kills | Final HP |
|---|---|---|---:|---:|---:|
| authored | campaign | 1152, 3307, 4981, 7218, 9207, 11370 | 0 | 74 | 34 |
| adaptive | campaign | 1185, 3402, 5140, 7377, 9366, 11529 | 0 | 81 | 40 |
| authored | any | 1152, 3307, 4981, 7218, 9207, 11370 | 0 | 74 | 34 |
| adaptive | any | 1185, 3402, 5140, 7377, 9366, 11529 | 0 | 81 | 40 |
| authored | 100 | 1938, 4881, 7395, 10312, 13247, 16172 | 12 | 74 | 7 |
| adaptive | 100 | 1953, 4958, 7536, 10453, 13388, 16313 | 12 | 80 | 13 |

### Replay files

SHA-256 of the exact CLI JSON including its final newline.

```text
f13b30eed421cf9674b365639e5231b390d82e183cb8d11ebf7aa943f5c8a8c2  breach-100-adaptive.json
8e0e3bf4ea7bc2df944b60e8f3eed0a3d6ba6a3655a8f7eaaaa566f366676b74  breach-100-authored.json
3c3320b219ed01445abe31ea187f01946b87b68a4311c87ac06e05a9f087ab9e  breach-any-adaptive.json
e1aa2bb02b7e100ce5b3c3a6df5c401a0ad8ecb3f2db636fb8a287c36c9b9ccb  breach-any-authored.json
e91852ac72374b2549e421f90396a1bb4fd62febcf24df4c2246384f6edbd384  breach-campaign-adaptive.json
175ca5ae426adb470cb4b0ce3899e2a301d4303036301ac9a9aa9399f51b5718  breach-campaign-authored.json
```

### Authoritative receipts

SHA-256 stored inside each file.

```text
aafff85240302eef5e961a2848ee29eee4d33ca2a335d762b24aeabbe589e48d  breach-campaign-authored.json
92b813613ccf135fa672f92b434ff8dd71fc0c07d4360dead1f0f556ba1e78ee  breach-campaign-adaptive.json
97f8bb6c9d940295f5bf38ffe0819a961e587e3f8c7b405ae147476a656c3c6e  breach-any-authored.json
6469f4ac8d392f179a073ec0affa7b896534e7ef2438bb0c2acb2201c2397d06  breach-any-adaptive.json
96eb87d2445f9482f3a381f497cdb7467542203c38744379f5a7672beb7b315a  breach-100-authored.json
7fd571bc803c34775ce1695ad62e42e87ccbf3fc26d6943614bbc6b0877a1ee1  breach-100-adaptive.json
```

The [schema 7 boundary](../breach/records.js) requires lab `breach`, rules `a2-006-v1`, profile `authored` or `adaptive`, exact category and dense frames of `x,y,ax,ay,held,pressed`. Each axis is −1, 0 or 1. Masks use Fire 1, Use 2, Swap 4, Dash 8 and Next 16. The [digest](../breach/sim.js) includes the entire replay command string, even ineffective actions, and a serialised timer snapshot. The record maximum is 6,000,000 bytes and the tick maximum is 90,000. Each local slot uses `arcade2:breach:pb:1:a2-006-v1:<profile>:<category>` for `any` or `100`. A2D1 run-length compression applies only to local storage. A local digest checks deterministic reconstruction. It supplies neither player authentication nor a claim of human input.

## Browser and audio evidence

**Both integrated runs passed** over loopback HTTP and disconnected files. After omitting launch lines and environment-specific URLs, their outputs matched. Removing the BREACH lines also reproduced the historical browser report. All six BREACH campaign and competitive receipts matched the CLI digests above. The four simultaneously stored records occupied 3,924, 3,973, 4,900 and 4,949 characters respectively in Any% Authored, Any% Adaptive, Objectives Authored and Objectives Adaptive order.

The [browser harness](../scripts/browser.js) rejects page exceptions, failed requests and unexpected URLs. [Integrated navigation](../scripts/qualify.js) follows all seven links and starts real animation loops. For the disconnected run the driver sets the browser context offline, loads the extracted ZIP via file URLs and permits only its own files and local blob/data resources.

The [BREACH gate](../scripts/breach-browser.js) exercises keyboard taps between frames, held movement with independent aim, mouse fire, blur, visibility, menu focus, cancellation and remapping. A 390 × 844 viewport checks touch controls. A simulated standard pad covers held-on-connect rejection, neutral arming, menu selection, firing, rearming and disconnection. Practice skips, assisted races and replay viewing cannot write a PB.

The deterministic portion replaces animation timestamps. The first 240 or more ticks use Playwright keyboard transitions. The rest use batched DOM keyboard events with at most six simulation ticks per draw. Each sample exported by the page is compared with the expected command. Competitive checks reload all four slots, compare cumulative splits, toggle a ghost and check for a changed frame with the same export, remove the record, replay a verified file and reject a tampered digest. A separate assisted Any% attempt finished with digest `501785edacdbaa413ed212259871fcc76d23d1550d74fc420f279b0c4cf1409c` and no PB.

Survival used identical 360-tick idle histories with individual changes to viewport, Fixed and Follow cameras, shake, flashes, shadow comparison and batching. The observed digest was `0b74a0a007ac4513d99f6d1f10cf4112c9b40ebdea87c054c20c2a51b41e5b16`. Separate detached rendering probes compared smoothing alone, zoom alone and headless reconstruction.

The audio checks rendered 21 distinct Street excerpts, 19 KINETIC excerpts and 27 BREACH excerpts. [BREACH audio](../scripts/breach-audio.js) covers six themes, nineteen cues and two extreme stereo positions at 48 kHz. Absolute channel peaks ranged from 0.0032093753 to 0.3330310881 in this archived run. Each requested side reached at least three times the opposite channel. These checks measure the generated graph. Playback volume on hardware and the perceived mix remain unqualified.

Two development runs of `bun scripts/breach-gallery.js` produced the same browser captures from verified Authored 100% playback at ticks 1806, 3620, 7263, 9681, 12301 and 16030. The [selector image](../labs/breach.png) SHA-256 is `1463e2a13de45ec7853ecc31c3cce851d3583a80414583baa105bcd00eaa227b`. The [six-deck gallery](A2-006-gallery.png) SHA-256 is `bb782fbeb30a065c67671b23f33537bb594d08d047ecd8f60ce32a1f1afaf0a1`. Regenerating these optional images writes those two PNG files. Different browser rasterisation can change the bytes.

### Live-clock spot checks

The [KINETIC supplemental procedure](A2-005-qualification.md#supplemental-real-time-check) passed against both versions, on HTTP and offline. Each sample reached x = 430.125 at tick 240 and recorded momentum 160 → 160. The observed digest was `f0ec371cabb09e04f852c205ebc5b7ee4a12239c3cec4a688db2cefe4c122c71`. This zero residual on a single route is compatible with the negative quantisation results.

In BREACH, using the unmodified animation clock and displayed prompts, both environments cleared room A, restarted its relay with three kills, retained 100 health and stopped in Resolution at tick 211. Both exports verified as `c41e091791050464657959bdc758f5a8de871936f631194a471963a13de8fe59`. Exact input timing can vary between live runs.

```sh
bun - <<'BUN'
import assert from "node:assert/strict";
import {checkBrowser,browserControls} from "./scripts/browser.js";
import {verifyReplay} from "./breach/records.js";
for (const path of [undefined,"../portable/ARCADE2-0.6.0"]) {
  await checkBrowser(async(page,base)=>{
    const {download}=browserControls(page),kb=page.keyboard;
    await page.goto(base+"breach/index.html");
    await kb.press("Escape");
    await kb.down("w");
    await page.waitForFunction(()=>document.querySelector("#prompt").textContent.includes("Clear this chamber"));
    await kb.up("w");
    await kb.down("Space");
    await page.waitForFunction(()=>document.querySelector("#prompt").textContent.includes("Restart relay"));
    await kb.up("Space");
    await kb.press("e");
    await page.waitForFunction(()=>document.querySelector("#story").textContent.includes("Relay online"));
    await kb.press("Escape");
    const file=await download(),s=await verifyReplay(file);
    assert(s.relayCount===1 && !s.deaths && s.director.totalCompleted===1);
    console.log("real clock",s.tick,s.kills,s.p.hp,s.room,s.director.state,file.digest);
  },path);
}
BUN
```

### Survival counterexample

Holding only Fire cleared four waves under both directors and lost on tick 1,876. Adding a short trip to the cell and workbench cleared fourteen waves and lost on tick 4,845 with Authored or 4,961 with Adaptive. An earlier 22-tick diagonal approached the cell by 46.75 pixels and missed its pickup threshold. The 24-tick approach below worked. This is an input-only comparison of two strategies, with both position history and equipment changed. It does not isolate a causal effect size for the amplifier.

```sh
bun - <<'BUN'
import {create,step,B,digest} from "./breach/sim.js";
for (const profile of ["authored","adaptive"]) for (const detour of [false,true]) {
  const s=create(profile,"survival");
  let held=0;
  while(!s.ended && s.tick<12000) {
    const t=s.tick, keys=B.fire|(detour && t===41?B.use:0);
    // Collect the cell, visit the workbench, then return to the centre.
    const x=detour && t<41?(t<24?1:-1):0;
    const y=detour && t<68?(t<24?1:t>=51?-1:0):0;
    step(s,{x,y,ax:0,ay:0,held:keys,pressed:keys&~held});
    held=keys;
  }
  console.log(profile,s.p.upgrade,s.ended,s.tick,s.kills,s.director.totalCompleted,await digest(s));
}
BUN
```

| Director | Detour | SHA-256 receipt |
|---|---|---|
| Authored | No | `41a8e8decae6eef01edd5e7998c88a3df19d4446aa5c1ac864baeaf7f19d1244` |
| Adaptive | No | `58f9410b7764c87ffb28c00c9419ae4fb8c9dc45f00db99d60826462bc0b389c` |
| Authored | Yes | `9c6d1371c27fb9d3d2cd6f82a1749537394b15d4320c6ab1fa36bab88410a88c` |
| Adaptive | Yes | `17706a21e71baf491a228290169a9eaa9a3095f4bd4784c5dfde3a71fc656c73` |

## Failed checks and remaining scope

The [research notebook](A2-006-research.md) retains the incomplete random coverage, obstructed Warden pads, Practice ID reuse, stuck pursuit and failed cross-profile command transfer. Additional development checks found a stale scenery variable after adding floor caching, a Survival camera exposing unused space and an independent hash probe that omitted the timer's private state. The renderer now keys its blueprint by deck, the arena projection keeps the walls visible, and the probe includes the public timer snapshot using an independent SHA-256 implementation. No historical receipt was replaced.

Chrome automation covers one desktop environment, emulated contacts and synthetic controller samples. The owner still needs to assess physical keyboard, mouse, touchscreen and controller behaviour, stereo mix, sustained performance, camera comfort, clarity, pacing and perceived fairness. Exact cross-runtime arithmetic, GPU pixels, file-origin storage availability and player enjoyment are outside these results. No change is proposed for other repositories. A2-007 remains on hold pending explicit owner acceptance.
