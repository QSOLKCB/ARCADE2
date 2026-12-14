# A2-007 qualification · STEEL TEMPEST

Executed 15 December 2026 in Adelaide. The implementation commit is the qualification head for this v0.7.0 candidate. These checks used a clean, extracted Git archive. The following documentation commit adds this record, the [field guide](A2-007.md) and [research notebook](A2-007-research.md). The PR records that final head, tree and separate source archive to avoid a self-referential hash.

| Identity | Value |
|---|---|
| Branch | `feat/a2-007-the-impact` |
| Qualified BREACH head | `47af2cc11c064037d186dbf40bfa52d94d71a66b` |
| [Merged PR #9](https://github.com/QSOLKCB/ARCADE2/pull/9) | `b8b3460a4d281d967c986f504699b9c6909224dc` |
| Shared baseline and qualified BREACH tree | `64328e2fa2283c715b3f6f1aa90d609ef4976d58` |
| Baseline source tar, 3,686,400 bytes, SHA-256 | `65d204d9fce107eb73a7b8f1d70cda52aa5a7e374fadf67bd0c64ec2601629e7` |
| Baseline ZIP, 712,188 bytes, SHA-256 | `2a88ae30fa1b3af59595799c1adb7e043afac6c60396650af650c639927d5925` |
| Implementation and qualification head | `f99fe188864bb5291782fa6d5459bd7a447e8817` |
| Implementation tree | `8d11906416153923adbb5b75c86214ff66b0736f` |
| Implementation source tar, 5,038,080 bytes, SHA-256 | `29bc4c30032948b5187e3aa33ca1c4d63f4528c2c387cf38519d31a77d1c06ef` |
| ARCADE2-0.7.0.zip, 935,247 bytes, SHA-256 | `053c3fdcdbd3bd78d0b4ac98442f76014207c81a027b4e41a1d8c4bcf41df2f7` |

Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, Git 2.53.0, Bun 1.4.5+a7733435c, Info-ZIP 3.0, headless Google Chrome 158.0.8127.107 with its sandbox enabled and local Playwright Core 1.64.0. Source hashes use uncompressed `git archive --format=tar` without a prefix. Reproducing ZIP bytes also depends on the bundler and compressor versions. No remote runtime dependency or new donor was introduced.

## Historical controls

The qualified BREACH head is an ancestor of the merge with an identical tree. Follow [A2-006 qualification](A2-006-qualification.md) with the merge as candidate in its own empty work directory. The baseline passed **237 tests, 9,637 assertions across 34 files**, all six donor checks, both complete Chrome passes, the three sound suites and deterministic packaging. Builds were compared byte for byte, validated with unzip, extracted and compared recursively. The same procedure on this implementation yielded **275 tests, 10,230 assertions across 40 files, zero failures**, six verified donor files and identical candidate ZIP bytes across builds.

* Schemas 1 and 2 retain the four [fixed receipts](A2-006-qualification.md#baseline-and-preservation) checked by the Flow and SECTOR ZERO tests. For schemas 3–7, all 27 exports matched the recorded [Classic, Resistance and Street](A2-004-qualification.md), [KINETIC](A2-005-qualification.md) and [BREACH](A2-006-qualification.md) SHA-256 lists. Each file also matched its freshly generated baseline byte for byte.
* Both experimental reports matched across repetitions and the merge. KINETIC SHA-256 `e0d55c3c18ccc03ecfcc0e04425696c78825220293721f9a9ce1019a1858b012` retains 16,024 nonzero momentum residuals in 20,736 trials. BREACH SHA-256 `b4326e4b98e860b3f7fa569dea5a67fcce9580a42099fa16c4345a967170007a` retains the pacing comparisons. The four BREACH Survival comparisons and the 211-tick live smoke check reproduced the earlier results.
* A separate KINETIC live keyboard check reached tick 240, x = 430.125 and zero support residual over both transports. HTTP yielded `f0ec371cabb09e04f852c205ebc5b7ee4a12239c3cec4a688db2cefe4c122c71` and file playback with fresh live input yielded `d62d73f5452e652921d246e355dda8e23c22c619001f5a2b48b660a816cb6ce3`. Equal sampled positions cannot establish identical histories when browser key transitions use wall time. Fixed-history reconstruction is the equivalence check.

## Reproduction

Start at the repository root with both commits available. The optional Chrome checks require `PLAYWRIGHT_CORE` set to the absolute path of a local `playwright-core/index.mjs`. Set `CHROME` if the executable is outside PATH. No package download is performed. The shell stays in the extracted source directory.

```sh
work=$(mktemp -d)
set -eu
candidate=f99fe188864bb5291782fa6d5459bd7a447e8817
base=b8b3460a4d281d967c986f504699b9c6909224dc
previous=47af2cc11c064037d186dbf40bfa52d94d71a66b
git merge-base --is-ancestor "$previous" "$base"
git diff --exit-code "$previous" "$base"
git diff --exit-code "$base" "$candidate" -- vendor DONORS.json LICENSE NOTICE core platform iron resistance brawler kinetic breach index.html app.js style.css
git show -s --format='%H %T %P' "$candidate"
mkdir -p "$work/src"
git archive --format=tar "$candidate" > "$work/source.tar"
tar -xf "$work/source.tar" -C "$work/src"
cd "$work/src"
bun run verify
bun run offline
cp dist/ARCADE2-0.7.0.zip ../first.zip
bun run offline
cmp ../first.zip dist/ARCADE2-0.7.0.zip
unzip -tq dist/ARCADE2-0.7.0.zip
unzip -q dist/ARCADE2-0.7.0.zip -d ../portable
diff -qr dist/ARCADE2-0.7.0 ../portable/ARCADE2-0.7.0
sha256sum ../source.tar dist/ARCADE2-0.7.0.zip
wc -c ../source.tar dist/ARCADE2-0.7.0.zip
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
bun run audio:brawler
bun run audio:kinetic
bun run audio:breach
bun run audio:tempest
bun run browser
bun run browser ../portable/ARCADE2-0.7.0
bun run stress:tempest
```

For the direct comparison, set `baseline` to the directory containing the 27 baseline JSON exports, `experiments.txt` and `director.txt` from the prior procedure.

```sh
for file in "$baseline"/*.json "$baseline"/experiments.txt "$baseline"/director.txt; do
  cmp "$file" "../$(basename "$file")"
done
```

## Reachability and replay evidence

The [pilot](../scripts/tempest-route.js) uses layout, pose, pickups and windup to choose ordinary left/right, aim, jump and fire samples. It supplies no state patches, load calls, skips, suit activation, equipment swap or retry lives. Each route starts at tick zero. The CLI replays the inputs from scratch, then the verifier reconstructs them again. Campaign and Any% used the same actions under distinct category and spare-life rules. All three reached the sixth exit without a death, assistance request or omitted event. These are reachability witnesses, with no claim of optimal time.

| Mode | Cumulative exit ticks at 60 Hz | Cores | Kills | Objects destroyed | HP left | Events |
|---|---|---:|---:|---:|---:|---:|
| Campaign | 1053, 2307, 3732, 5430, 7039, 8802 | 0 | 93 | 216 | 83 | 4694 |
| Any% | 1053, 2307, 3732, 5430, 7039, 8802 | 0 | 93 | 216 | 83 | 4694 |
| 100% Objectives | 1144, 2614, 4135, 5771, 7576, 9684 | 12 | 92 | 214 | 16 | 5018 |

### SHA-256 of CLI exports including the trailing newline

```text
f0021c542fa3be0e644b3bb380178c3da87dfc78fddac16a9d70b91460ee185c  tempest-100.json
2ce7f41725c722db7fa75d22a87a751324ddf592007409cecf0764d0a30c5fba  tempest-any.json
f1d58a84022f49091987df2c90d98869e829bb68949f7fa40b010abe64f547d8  tempest-campaign.json
```

### Authoritative receipts

| Run | SHA-256 |
|---|---|
| Campaign | `e2e1a6385a663891851c3e20250f6e36eb92af2187927886f7a3e1f69eb3d799` |
| Any% | `fdda5c29c272f943ed3f75c5f6a2c738c4ccaa9a3d080cc8e5a31f839c3addf0` |
| 100% Objectives | `55cea2fee84c3ed1d42711db421370a26b9fe1e39bd25cbaaa1633a67b0fd1a2` |
| Survival, 240 ticks | `c6c8791679e96a9d724a76df143d9e070f6fd94988355de6831d4fe8cbb804b0` |

Schema 8 accepts exactly `schema, lab, rules, profile, category, inputs, digest`. Identity is `tempest`, `a2-007-v1`, `flow` and one of `practice`, `campaign`, `survival`, `any`, `100`. The exact frame fields are `x, ax, ay, held, pressed`. Each axis is −1, 0 or 1. The masks encode fire 1, jump 2, crouch 4, dash 8, swap 16, boost 32 and Next 64. The history is bounded to 90,000 frames. The storage and file limit is 6,000,000 bytes. SHA-256 covers UTF-8 JSON of the reconstructed simulation, including the packed command history, final event batch and counters. Verification tests compare WebCrypto against an independent hash computation. A receipt checks deterministic reconstruction and cannot establish human authorship.

The two competitive keys are `arcade2:tempest:pb:1:a2-007-v1:flow:any` and `arcade2:tempest:pb:1:a2-007-v1:flow:100`. Local packing uses the prefix `A2T1\n`. A verified race requires six splits, victory, zero assistance and zero deaths. The 100% category also requires all 12 cores. The optional ghost is a drawing of a verified run. Playback, Practice, Campaign and Survival cannot write a race record.

## Adversarial and browser results

[1,024 seeds](../tests/tempest-adversarial.test.js), numbered 1–1024, each ran 25 ticks under two distinct delivery schedules. Both runs agreed with an independently maintained event and resource journal. Counts from the first schedule only were 72,009 events, 10,240 admitted bursts, 15,238 objects destroyed, 2,870 drops, 3,598 repeat admissions after the initial hit, maximum propagation depth five, 621,116 suppressed duplicates and 24,393 deliberately omitted observations. The trial repeated each contact batch after mutation and checked the boundary one subunit either side of a Comet radius. Additional [impact fixtures](../tests/tempest-impact.test.js) exhausted the 512-event batch, broke cover during detection, shut down a pending hazard and checked boss transitions, powered armour, support, class recovery and mobility.

The integrated [Chrome harness](../scripts/browser.js) passed on loopback HTTP and a fresh extraction of the ZIP under `file://` with the browser context offline. It blocked unexpected requests and checked page errors and HTTP failures. Browser output matched across transports after removing the launcher and ephemeral address lines. All earlier game results also matched the merge.

* [STEEL TEMPEST browser tests](../scripts/tempest-browser.js) ran Campaign, Any% and 100% in Classic, Enhanced and Spectacle on **each** transport. All 18 clears matched their CLI input histories and receipts. Spectacle included shake and flashes. Keyboard events and controlled animation timestamps traversed the real page controls and clock. The harness batches later DOM events inside the page. It never sets gameplay state.
* The assisted Any% clear at tick 8802 was ineligible on both transports, receipt `715295f78168dc92a5bd60bfcf76d23a5082d2ed599573dc5ac03ddad8aa5868`. Two PBs occupied 1,975 and 3,489 characters concurrently. Reload, ghost visibility, export, verified playback across a profile change, wrong schema and altered SHA rejection all passed. The [record suite](../tests/tempest-records.test.js) also rejected missing cores, confirmed old namespaces and independently repartitioned full histories.
* All eleven Survival observations matched the same complete recording. They covered a reference, viewport change, double animation speed, minimum motion, shake, flashes, live sound, mute, suspended context, unavailable output and six ticks per draw. Paused duplicate probes increased suppression without changing the image. Restart admitted ID 1 anew. Keyboard taps, mouse direction, remapping, menu focus, visibility, blur, simulated standard pad neutral and disconnect, 390-pixel layout and three overlapping touch contacts with cancellation passed.
* [Renderer checks](../tests/tempest-render.test.js) covered repeated and skipped draws, rebuilding a canvas, immutable snapshots, clip choices, unshaken pointer coordinates, camera bounds, independent animation rates and reuse of bounded slots. During development, `bun scripts/tempest-gallery.js` reproduced the two checked-in PNGs twice from verified 100% playback at ticks 924, 1421, 3132, 4493, 7285 and 9462. The script writes the images in its checkout. SHA-256 was `b0abc773e3db2a32e7a509464cde0456c28ba572e1f7600cd389ba58c1c6f2c2` for the selector and `d5a5f04e3cfb59a6ac0a54c23494a3ec2c89a50363e4e4f7353577b09937c1ec` for the gallery. Other rasterisers may differ.

## Sustained presentation experiment

[The stress harness](../scripts/tempest-stress.js) processed all 9,684 ticks of 100% Objectives four times in Chrome, once per profile and once at Spectacle density with no particle slots. Each pass represents 161.4 seconds of game time. The timer includes step, detached snapshot, observers, live Web Audio scheduling, 480 × 270 Canvas 2D rendering with frequent readback requested, and a synchronous one-pixel readback. It excludes the repeat probe and task yield after every 120 ticks. Quantiles use the nearest rank. These are processing times in milliseconds under headless automation, with other regression work sharing the host. The samples do not measure display latency or guarantee sustained frame rate.

| Profile | p50 | p95 | p99 | Maximum | Peak particles / limit | Dropped particles | Accepted / refused effect layers | Preemptions |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Classic | 1.9 | 2.9 | 3.4 | 14.4 | 64 / 64 | 2352 | 2038 / 9502 | 827 |
| Enhanced | 2.1 | 3.5 | 4.4 | 9.6 | 208 / 208 | 5170 | 2289 / 9251 | 897 |
| Spectacle | 2.2 | 3.4 | 4.1 | 10.0 | 512 / 512 | 7353 | 2333 / 9207 | 911 |
| Exhausted | 1.9 | 2.9 | 3.3 | 9.8 | 0 / 0 | 83545 | 1991 / 9549 | 805 |

Every pass reached the same 100% receipt. Peak event batch was 33, peak simultaneous pulses 28, peak audio voices 24. Each of four consumers admitted 5,018 events and suppressed 114 repeat observations. The accelerated harness can submit several seconds of effects per second of audio time. Voice refusals here are a stress observation. Preemptions are included in the accepted count.

A paired Bun experiment ran the same particle updates with either retained slot objects or newly allocated objects on retirement. It alternated order over 14 pairs, discarded two warm-ups, checked equal final live data, peak, count and drops, and replaced 76,182 objects per allocation trial. Whole-history times in milliseconds were 8.504 median and 9.893 p95, p99 and maximum with reuse, versus 10.550 median and 11.282 p95, p99 and maximum with replacement. Twelve samples per arm make the upper quantiles coincide with the maximum. The measured difference is specific to this kernel and host. It does not establish a general pooling advantage or isolate garbage collection.

### Signal qualification

The [48 kHz stereo probe](../scripts/tempest-audio.js) found 35 distinct left-channel sample hashes across twelve stage and boss excerpts and 23 cues. Both channels had nonzero RMS for audible samples. Absolute peaks ranged from 0.047255 to 0.259034. Mute, all volume controls, stereo direction, distance attenuation, suspension and recovery passed. The prior Street, KINETIC and BREACH probes retained 21, 19 and 27 distinct clips respectively.

An offline 30-second overload supplied 32,471 events with repeated frames. Of 92,016 layer requests, 2,411 were admitted including 1,210 replacements, and 89,605 refused. The graph created 24 sources and peaked at 24 voices. Peak amplitude was 0.567954 with left/right RMS 0.095584 and 0.098292. Separate native context suspension and [failure tests](../tests/tempest-audio.test.js) confirmed silent degradation without deferred playback or altered receipts.

### Live display sample

This supplementary Spectacle check used ordinary animation timestamps with sound enabled. Over 720 intervals the measured p50 / p95 / p99 / maximum were 16.70 / 16.70 / 16.80 / 16.80 ms over HTTP and 16.70 / 16.80 / 16.80 / 16.80 ms offline. Both exports verified at tick 719 with seven kills, 20 destroyed objects, 301 events and receipt `9578140ee4998ec1daa9042aeeabf3501deba4be8df80956fd78f09ba5baed6f`. Wall-clock samples and command boundaries can vary.

```sh
bun - <<'BUN'
import assert from "node:assert/strict";
import {checkBrowser,browserControls} from "./scripts/browser.js";
import {verifyReplay} from "./tempest/records.js";
for (const path of [undefined,"../portable/ARCADE2-0.7.0"]) {
  await checkBrowser(async(page,base)=>{
    const {download}=browserControls(page),kb=page.keyboard;
    await page.goto(base+"tempest/index.html");
    await page.selectOption("#presentation","spectacle");
    await page.click("#sound");
    await page.click("#start");
    await kb.down("j");
    await kb.down("d");
    const times=await page.evaluate(()=>new Promise(resolve=>{
      const a=[];
      function record(t) {
        a.push(t);
        if(a.length<721) requestAnimationFrame(record);
        else resolve(a.slice(1).map((t,i)=>t-a[i]));
      }
      requestAnimationFrame(record);
    }));
    await kb.press("Escape");
    await kb.up("j");
    await kb.up("d");
    const file=await download(),s=await verifyReplay(file);
    assert(s.destroyed>0 && s.kills>0 && !s.deaths);
    times.sort((a,b)=>a-b);
    const ms=[.5,.95,.99,1].map(p=>times[Math.ceil(times.length*p)-1].toFixed(2));
    console.log(s.tick,s.kills,s.destroyed,s.eventCount,ms.join("/"),file.digest);
  },path);
}
BUN
```

## Limits and owner review

The [negative findings](A2-007-research.md#counterexamples-retained) include a duplicate blast, a strict camera bound violation, missed core approaches and geometry corrections. These cases were retained as evidence and regression targets. Consumer cursors allow final gaps. The game makes no claim that every cosmetic effect will be seen or heard. Physical controls, perceived impact, visual readability and quality, listening quality, input latency and sustained performance on owner hardware remain open. No cross-engine or cross-GPU equality is inferred. This is a review candidate only. A2-008 remains on hold pending explicit acceptance.
