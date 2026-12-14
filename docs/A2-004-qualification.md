# A2-004 qualification · STREET RECKONING

Executed 15 December 2026 in Adelaide. This review candidate targets v0.4.0. The executable commit precedes the evidence so its source archive, tree, browser tests and ZIP have fixed identities. See the [game guide](A2-004.md) and [preflight comparison](A2-004-research.md).

| Identity | Value |
|---|---|
| Branch | `feat/a2-004-the-brawler` |
| Previous qualified head | `cb7871e9a60c044639eb71479daffdbabf6d4d1c` |
| Merged baseline and candidate parent | `73e5d8ba62fcf5a26a5364ec6d0000d6c77c32e1` |
| Shared baseline tree | `c3cbe0a0a9a8fee65ba28b050c0a525591970005` |
| Qualified implementation | `e00c074b6eb29ca7847c63234c660dd043228228` |
| Implementation tree | `888fd3e37a1e340a03fa806634c8c2fd4dc054cb` |
| Source tar SHA-256 | `53b471803831b0c0007272a2a119cfd70425097a0ae2252ab41038f2c768fa6a` |
| ARCADE2-0.4.0.zip SHA-256 | `98344d4992c9b23ae128015b36c1061eaf3720728009576b9957b7f111a605a3` |

The host ran Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, Git 2.53.0, Bun 1.4.5+a7733435c, Info-ZIP 3.0, Chrome 158.0.8127.107 and local Playwright Core 1.64.0. Chrome ran headlessly with its browser sandbox enabled.

## Before implementation

Confirmed ancestry, identical trees and remote main. Repeated [the full A2-003A procedure](A2-003A-qualification.md) from a clean archive of the merged baseline, omitting its branch fetch and using the merged commit as the archive source. All 108 tests and 1,400 assertions passed. Each of the six donor blobs matched. The two builds reproduced `5925fee71c4ecfdca2f728f34dd90c81dd662a473c30c24b50e2e6e3219fa96e`. Extraction, file comparison, both Classic and all six Resistance replays, HTTP and disconnected file-open browser gates passed. The first browser launch was blocked by the workspace process sandbox. The same command ran with browser process access authorized.

## Reproduction from a clean checkout

Bun alone runs the test and donor gates. Packaging needs zip and unzip for these comparisons. For the optional browser gates point `PLAYWRIGHT_CORE` at an existing local `playwright-core/index.mjs`. The qualification host used `$HOME/.local/share/qsol/browser-tools/node_modules/playwright-core/index.mjs`. Chrome defaults to `google-chrome` on PATH, or set `CHROME` to an absolute path. No package installation is part of the runtime.

```sh
set -eu
git fetch origin feat/a2-004-the-brawler
candidate=e00c074b6eb29ca7847c63234c660dd043228228
base=73e5d8ba62fcf5a26a5364ec6d0000d6c77c32e1
previous=cb7871e9a60c044639eb71479daffdbabf6d4d1c
git merge-base --is-ancestor "$previous" "$base"
git diff --exit-code "$previous" "$base"
work=$(mktemp -d)
git show -s --format='%H %T %P' "$candidate"
git diff --exit-code "$base" "$candidate" -- vendor DONORS.json
git archive --format=tar "$candidate" > "$work/source.tar"
mkdir "$work/src"
tar -xf "$work/source.tar" -C "$work/src"
cd "$work/src"
bun run verify
bun run offline
cp dist/ARCADE2-0.4.0.zip ../first.zip
bun run offline
cmp ../first.zip dist/ARCADE2-0.4.0.zip
unzip -tq dist/ARCADE2-0.4.0.zip
unzip -q dist/ARCADE2-0.4.0.zip -d ../portable
diff -qr dist/ARCADE2-0.4.0 ../portable/ARCADE2-0.4.0
sha256sum ../source.tar dist/ARCADE2-0.4.0.zip
wc -c dist/ARCADE2-0.4.0.zip
bun test
for category in campaign any 100; do
  for fighter in juno raven titan; do
    bun scripts/brawler-route.js "$category" "$fighter" > "../street-$category-$fighter.json"
  done
done
for category in any rescue 100; do
  for profile in direct rotary; do
    bun scripts/resistance-route.js "$category" "$profile" > "../resistance-$category-$profile.json"
  done
done
bun scripts/iron-route.js any > ../classic-any.json
bun scripts/iron-route.js 100 > ../classic-100.json
sha256sum ../*.json
export PLAYWRIGHT_CORE="$HOME/.local/share/qsol/browser-tools/node_modules/playwright-core/index.mjs"
bun run browser
bun run browser ../portable/ARCADE2-0.4.0
bun run audio:brawler
```

The browser commands were launched concurrently in separate fresh profiles. Sequential invocation above is equivalent for reproducing each gate. To repeat only the new game's browser checks substitute `bun run browser:brawler` in each browser command. The [capture utility](../scripts/brawler-gallery.js) uses `bun scripts/brawler-gallery.js` on HTTP and writes the selector still and [six-stage gallery](A2-004-gallery.png) in the working copy. Its sources are verified Objectives playbacks.

## Automated findings

* A fresh archive passed **148 tests in 20 files, 4,509 assertions, zero failures**. This includes the 108 historical tests. All six donor identities passed. The catalogue, runtime donors, licence and notices have no diff.
* Two successive offline builds produced identical **355,485-byte** ZIPs. The archive test and recursive extracted-file comparison passed. A working-copy build also matched the clean archive. All eight historical replay exports matched the preflight files byte for byte.
* [Constructed combat fixtures](../tests/brawler-combat.test.js) covered timing, first and last legal cancel ages and adjacent boundaries, buffered links, trades, hitstop, interruption, guard, depth, elevation, custody, hazards, knockdowns and reservations. An early input experiment exposed loss of direction when a dodge tap ended inside a freeze. The regression now checks northward dodge and simultaneous jump/strike on thaw.
* [Adversarial trials](../tests/brawler-adversarial.test.js) repeated seeds 1–1,024 twice for up to 320 ticks each. They check body bounds, object and grab ownership, reservation bounds, hit cadence, accepted command accounting, deadlines and final JSON equality. These include staged starting conditions. The [route generator](../scripts/brawler-route.js) is separate.
* [Render probes](../tests/brawler-render.test.js) drew deep-frozen snapshots of all districts and both phases of all bosses. They checked repeatable draw commands, the three roster portraits, visual ghost, impact flashes and shake. [Input tests](../tests/brawler-input.test.js) covered complete taps, held inputs, concurrent devices, remaps, overlapping fingers, cancellation, pad identity changes, neutral rearming and disconnect.
* [Audio signal checks](../scripts/brawler-audio.js) generated 21 distinct non-silent, in-range mono excerpts via Chrome OfflineAudioContext at 48 kHz. The four-second samples excluded their first half second. Peak magnitudes ranged from 0.089878 to 0.405744 across six stage cues, six boss cues and nine effects. These checks do not assess musical quality or speaker output.

## Input-only results

Every run starts at spawn. The pilot reads a detached snapshot every four ticks and chooses keyboard directions, jab chains, finishers, counters and specials. It can route to provisions and objectives. Only input frames reach the simulation. A second pass replays the resulting fixed sequence from scratch. Verification independently reconstructs the state, timing and competitive eligibility. The [clock tests](../tests/brawler-records.test.js) compare single ticks with repeated 6 / 1 / 3 / 2 / 5 groups for each speedrun and 2 / 1 / 4 / 6 groups with reconstruction for Campaign.

Each of the nine streams cleared 90 opponents, saw both phases of all six bosses and finished with zero deaths. Campaign and Any% used identical controls per fighter, with different mode identities and receipts. Each Objectives run collected all twelve tapes. Other runs collected none. Times include hitstop. These are reachability results. The pilot has precise timing and access to positions, so the table cannot establish balance or an optimal route.

| Mode | Fighter | Cumulative exit ticks | IGT | Score | Final HP |
|---|---|---|---:|---:|---:|
| Campaign and Any% | Juno | 1343 / 3173 / 5313 / 7380 / 10168 / 13129 | 03:38.816 | 63,644 | 99 |
| Campaign and Any% | Raven | 1301 / 3011 / 4955 / 6946 / 10044 / 13051 | 03:37.516 | 68,463 | 75 |
| Campaign and Any% | Titan | 1292 / 3260 / 5300 / 7342 / 10272 / 13048 | 03:37.466 | 60,016 | 118 |
| 100% Objectives | Juno | 1307 / 3233 / 5392 / 7527 / 10443 / 13494 | 03:44.900 | 74,001 | 87 |
| 100% Objectives | Raven | 1289 / 3114 / 5088 / 7269 / 10198 / 13305 | 03:41.750 | 80,718 | 105 |
| 100% Objectives | Titan | 1461 / 3468 / 5722 / 7793 / 10897 / 13936 | 03:52.266 | 71,958 | 122 |

### Replay files · SHA-256

These cover the exact CLI output including the trailing newline. Browser downloads serialize the same JSON without that newline.

```text
bb854fed086b4825ed4f9bc69ba4ecf1a5075c5d62310aea4a9951ded60eb02e  classic-100.json
83b3246dd7477bea049507f4dd772ac6983c3272c68e5e49c268fa7077ad743f  classic-any.json
574e75dad872573f71c3226e886d92f04edb490226c4e1b8e01c039aef2b75d2  resistance-100-direct.json
4a57d235cec9105b479867af71e74f9db88eb2ce5fc07a638e33dde449025c7f  resistance-100-rotary.json
5326556c7274c10930743c31a19c4b381da1f51de1130745c69e235e87c0c883  resistance-any-direct.json
eabf2bfb010eb8d7034db7cff959c868e1abcd65f80ca6ab92bb89eeffba2bdc  resistance-any-rotary.json
188e21605d4c701f341f163e7c3e1fa17b2dc0868a6a10fe5df8cd51be2920ef  resistance-rescue-direct.json
f65861fc17933ad60e8cdbd0564cdf49029271df4d45007c443e02a07e057c0d  resistance-rescue-rotary.json
5a7871ee62e2a77645c19cd31a7671f5348bef85547c05a4540c313cb78f0bcc  street-100-juno.json
37d8624c63fce62b0b023b7e627ac85d3412432ad60cca5ee1c3da8c9687eed4  street-100-raven.json
06a36b35ba634d7cacc0e2bf06ebae3029f2e6376a426e29f4393ca4e03a4a02  street-100-titan.json
227bf2995b47c0b7efd7d16ea6c8c18030300771212a9eaed1163a63b6560fe3  street-any-juno.json
7ab8bd9fee8bb37342794ce8fef81e2d6db76c08e6b6a85424821674f328974c  street-any-raven.json
1a032638e5a29056a29dc7aa6cc6a294ef329ba6e0d5c12b816fad62ee3b0fc9  street-any-titan.json
54d95ed904c4f6c42b15b2c0e11e658b46fc391775234745874fa2bd3f65f879  street-campaign-juno.json
df1102edbf858a2f26b4a029114a55a4b5a3f68f33835049dbab03d943c1c9f5  street-campaign-raven.json
1dfd4657ce3398f758b39f41ca7456c693d083fe432b7cb1153f45bef611d666  street-campaign-titan.json
```

### Authoritative state · SHA-256

The last column names the file containing each receipt in its `digest` field.

```text
a0e26a3177d524775a7ce80215c576270939ed49dc3a1d743204f330f18dddfc  street-100-juno.json
73e202cc06320ca398792b1e3a414e6e4c98a7adbeed824d9720a7eff7b9ac51  street-100-raven.json
18bbf8bfbf01eecd118314f33dbfbcfcb059e6591b14db6dcfb51b5669adaba9  street-100-titan.json
0a044ce17f8cbf085835adb1e1f23629d2a1dc83e7e6e29e4224ce386ad984c0  street-any-juno.json
47a1c6c18c7e6edfc1e8d9ce46a0fc1c17427624a0e6a92c50e3d146ba3be23f  street-any-raven.json
ed842867d6e0707365df1500f57d068f0893ea38ce521283ab93f9db3024fc1a  street-any-titan.json
e782fe073a863f12fae50a8db6f360bc628d1fa1e7870d84fff027475f94da13  street-campaign-juno.json
64615103fadb5082819ce7db61952b5c989c17146c513badfd06fb51cb9592e2  street-campaign-raven.json
c07a4bd33167c0c367285dad7fcf2579b8031d003de6253a11b66f1196c20baa  street-campaign-titan.json
```

## Supplemental real-time and Campaign checks

In each environment a fresh browser ran Survival with the unmodified animation clock, holding D and J until the timer showed two seconds. Both samples yielded 120 ticks, six hits and 60 damage. The exact sample length can vary with host scheduling. Each of the three standard Campaign JSON files then played to the same final receipt with empty storage. Repeat after the commands above from the same extracted source directory.

<details>
<summary>Supplemental Bun command</summary>

```sh
bun - <<'BUN'
import assert from "node:assert/strict";
import {checkBrowser,browserControls,manualFrames} from "./scripts/browser.js";
import {verifyReplay} from "./brawler/records.js";

for (const path of [undefined, "../portable/ARCADE2-0.4.0"]) {
  await checkBrowser(async(page,base)=>{
    const {status,click,advance,upload,waitText,download}=browserControls(page);
    const url=base+"brawler/index.html";
    await page.goto(url);
    await page.selectOption("#runmode","survival");
    await page.click("#start");
    await page.keyboard.down("d");
    await page.keyboard.down("j");
    await page.waitForFunction(()=>document.getElementById("clock").textContent.startsWith("00:02."));
    await page.keyboard.up("j");
    await page.keyboard.up("d");
    await page.keyboard.press("Escape");
    assert.equal(await status(),"Paused");
    const s=await verifyReplay(await download());
    assert.equal(s.category,"survival");
    assert.ok(s.stats.hits>0);
    console.log("real-time survival",s.tick,s.stats.hits,s.stats.damage);
    await page.addInitScript(manualFrames);
    for(const f of ["juno","raven","titan"]) {
      const file=await Bun.file("../street-campaign-"+f+".json").json();
      await page.goto(url);
      await advance(0);
      await upload(file);
      await waitText("status","Verified replay");
      await advance(0);
      await advance(file.inputs.length);
      assert.equal(await status(),"Replay complete");
      assert.equal((await download()).digest,file.digest);
      assert.equal(await page.evaluate(()=>localStorage.length),0);
      console.log("campaign",f,file.digest);
    }
  },path);
}
BUN
```

</details>

## Browser procedure

The [historical harness](../scripts/qualify.js) follows the five selector links, starts each game using its own animation loop, moves, pauses and navigates back. The two IRON FRONT editions also exercise long keyboard schedules, export and playback. The [Street Reckoning harness](../scripts/brawler-browser.js) uses fresh profiles over local HTTP and file URLs. The file context is set offline. The shared harness checks for page exceptions, HTTP errors and unexpected requests.

The Street checks include a complete tap between frames, active keyboard controls at blur, neutral resume, menu focus, remapping and cancellation, simulated hidden-tab pause, the observatory, opt-in audio and sliders. A 390 × 844 viewport exercises simultaneous emulated movement, guard and kick, then a touch cancellation. A simulated standard pad starts held, passes through neutral, starts the run, moves and strikes, re-arms after pause and disconnects.

For each speedrun the driver sends Playwright keyboard transitions through at least the first 240 ticks, then dispatches equivalent keyboard events to the game's canvas. The harness supplies timestamps in groups of up to five ticks and runs the actual clock, inputs, simulation, drawing and storage. It compares every exported sample, time, split reconstruction and terminal receipt. A separate comparison of the shared compact storage helper against the archived baseline found identical A2R1 text on all six Resistance exports.

An early test compared the ghost against the live fighter at their identical spawn position. The live sprite occluded it. The final check compares canvas images at tick 32 while the live fighter stands still, then checks the replay evidence is identical with the ghost on and off.

## Browser results and limits

Both browser commands exited successfully. Each passed all five navigation and real-loop checks, two Classic clears, six Resistance clears and the six live Street speedruns. All six Street records coexisted in each fresh profile. In Juno, Raven and Titan order their lengths were 13,854 / 17,123 / 11,693 characters for Any% and 14,601 / 17,281 / 12,627 for Objectives. The runs reached **Static** and **Live wire** respectively. Reload, ghost, JSON export, import and playback passed for every slot. Removing the test record before playback confirmed that importing the run did not write a PB. Tampered receipts were rejected. No unexpected page error, HTTP error or external request was observed on these paths.

These results apply to the tested commands, scripts and runtimes. They supply no general cross-browser or GPU equality guarantee. Emulated contacts and pad fixtures cannot establish physical controller compatibility, multitouch comfort or keyboard rollover. Some browsers reserve Ctrl combinations, so remap Dodge when needed. Human listening, sustained frame pacing, difficulty and owner assessment of responsiveness remain open. There is no formal proof of the candidate invariants. A2-005 stays on hold for explicit owner acceptance. This qualification includes no merge, tag, release, deployment or upstream transfer.
