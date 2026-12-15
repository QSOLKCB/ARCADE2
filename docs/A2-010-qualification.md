# Generation I qualification · v1.0.0 release candidate

Executed on 15 December 2026 in Adelaide. The original evidence remains under A2-000 through A2-009. See the [owner checklist](A2-010.md), [entry audit](A2-010-audit.md), [replay matrix](REPLAY-COMPATIBILITY.md), [research dossier](INVARIANT-DOSSIER.md), [performance report](PERFORMANCE-OBSERVATORY.md) and [read-only Games2 review](GAMES2-TRANSFER.md). There has been no release decision.

## Source identities

| Scope | Commit | Tree |
|---|---|---|
| Previous qualified PR | `1bd74022a05ad60bab5ca63da8663875dd3cd420` | `93994a815cbd377dc78f803a3a8a32e2f6a26aec` |
| Merged A2-009 baseline | `275dedad9e7fc9cffb994b413379ffecb424f602` | `93994a815cbd377dc78f803a3a8a32e2f6a26aec` |
| First implementation, failed VM gate | `d4905b4bc5927588a030b7d45b04697e81832f37` | `0d682d0c2152e06e1f238016dc4844c08583b7df` |
| Corrected implementation under test | `bd545efc6db37642b1de78dd56b045de4e705915` | `ffd6abbce1b4c1a345165124ccb843a85e789c39` |

The evidence commit follows the corrected implementation. The PR and external SHA256SUMS record the exact qualification head and source artifact. A tracked document cannot embed its own eventual Git object name. For the PR head, verify the docs-only diff and reproduce its ZIP against the implementation ZIP. The cabinet image in this record is a screenshot of the actual distributed interface.

## Artifact identities

Source means the bytes of `git archive --format=tar COMMIT` without a prefix. A Git tree identifies a hierarchy of objects and modes. Archive commit metadata and timestamps can differ for identical trees. The first two rows demonstrate this difference.

| Artifact | SHA-256 |
|---|---|
| Previous qualified A2-009 PR tar | `0ce6ce73121ad9c6a07fcc5999564f08d50bb513e5a0ce84847dbe19350a7ad0` |
| Merged baseline tar | `8597b717495854aebc2f40c50b3c2442839c04a49955b0d7855d10b9fa8b9681` |
| Baseline portable ZIP, 1,408,220 bytes | `1e8c26ad1315606a9280e3fd151c0d43cf18eda92a429c5901a8452a8d7f1ac5` |
| Reconstructed A2-009 room bundle | `640c6fdbe5d3246eac048efbb2b0ae7e45d0496ca7abc16ff49f77ee64b6dc6b` |
| Corrected implementation tar, 7,362,560 bytes | `35da0ca46c382d02faf1ea38e1a67472235da831a62e540e8be9e85e6918074e` |
| ARCADE2-1.0.0.zip, 1,457,094 bytes | `c37803e76b8a119ec4eb844456fa2dcd6ef34cba9c113afbbaf62c37916247dd` |
| ARCADE2-1.0.0-replays.zip, 280,073 bytes | `a75a3e992c0c69e329c95d673c15a69c9cfe3bd645e7aa9c7aa6bbbc92301e80` |
| ARCADE2-1.0.0-observations.zip, 12,028,686 bytes | `0e5300dfb2bb398652f65174a3eb65dcc649eaa551aab662a33d9caf89b6aed0` |
| Library index.json with game digests, applicable splits, keys and room receipts | `2e01cda7e21754c1de3cd6b4af59f0b6600bf27c0317238fc175e3f9622d148c` |
| Library internal SHA256SUMS | `9579b76c26ce5aa868212985380ca2c6e95448d43ff0ae8602d5f3216e110f38` |

The optional library includes both canonical example projects and all six custom playtests. The separate observations ZIP preserves raw measurements and negative trials. Its samples depend on elapsed time and machine state. Check its delivered bytes against the companion manifest. Do not expect independent timing samples to reproduce its hash.

## Host and tools

Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, AMD Ryzen 9 5950X, 16 cores and 32 logical processors, 32,449,773,568 physical memory bytes. Bun 1.4.5+a7733435c, Git 2.53.0, GNU shell/coreutils and tar, Info-ZIP 3.0, unzip, Chrome 158.0.8127.107 headless with sandbox and Playwright Core 1.64.0 from a local installation. Browser tooling is optional for players. Local listeners and Chrome required permission outside the command sandbox. No package installation, GPU guarantee or runtime service is part of the distribution. The shared host ran concurrent work, including browser jobs, during qualification.

## Executed regression evidence

* Clean merge archive passed **372 tests in 52 files, 12,208 assertions** in 71.75 seconds. The corrected implementation passed **382 tests in 55 files, 12,618 assertions** in 145.91 seconds. No failures in either run. Test duration varied with other jobs. The unmodified original assertions remain in place. The two browser suites also ran on the baseline over both transports.
* `bun run verify` verified all six vendored identities against the original provenance and notices. Git byte comparisons covered every donor, admission catalogue, original replay core, recorded simulation, levels, record modules and historical ledgers listed in the reproduction command. New changes operate at device, presentation, packaging and test boundaries. No new upstream mechanism or asset was admitted.
* Reconstructed the original 17 + 4 + 6 + 3 + 36 CLI files on both trees. All **66** matched their published SHA-256 values and the counterpart bytes. The ordered checksum list hashes to `5aa58975bfd367be4b5bbefcce8772101779d04c06949c04a56271a632a6eebe`. The four [old fixed receipts](A2-006-qualification.md#baseline-and-preservation) passed in the unchanged Flow and Sector tests. The archive adds six open-loop histories to the CLI set. The two new Flow lane schedules produce distinct state receipts from those original keyboard fixtures. Both sets are retained. The four Sector schedules cover both profiles and both categories. The six archive results were also verified on the unmodified merge.
* All 44 competitive keys remained distinct. The original verifiers reconstructed every eligible run from commands, checking objective eligibility and cumulative splits. Full campaign, Challenge and Boss Rush witnesses where applicable come from ordered input only. Constructed mechanism fixtures and presentation stress are excluded from reachability evidence. Imports cannot write a PB. See [receipt domains](REPLAY-COMPATIBILITY.md) for the unused-press experiment, output SHA-256 `5a9502a85c4be4a24516a98459958f8bf8f4ab122b498933c54b85592b09b6a3`.
* Kinetic and Breach observations repeated byte for byte and matched the merge. The respective SHA-256 values are `e0d55c3c18ccc03ecfcc0e04425696c78825220293721f9a9ce1019a1858b012` and `b4326e4b98e860b3f7fa569dea5a67fcce9580a42099fa16c4345a967170007a`. The [flight ledger](A2-008-flights.json) repeated and matched `239902ee808c0a645ad068256954b2474a34b9dc3818b51dd057459e6662b95c`. The adversarial suites and negative observations remain intact. See the dossier for the precise command alphabet and horizon.
* The two Foundry projects, six wins, timings in ticks, compiled identities and result hashes matched the [room ledger](A2-009-rooms.json). Two generations produced equal member bytes. The standalone checker admitted each room and refused Relay's recording against Afterlight. The actual library's JSON matched all eight exported files. Compound history, stale results, typed wiring, interrupted storage, A/B tuning, immutable snapshots and custom record isolation remain covered.
* The extracted portable files matched each staging directory byte for byte. Both transport guards reject external runtime requests. The file path uses an offline browser context before navigation. Clean independent extractions, including a separate rebuild with TZ=Australia/Adelaide, gave identical portable bytes. Both replay builders gave identical library bytes. Testing includes unzip integrity, nested checksums and actual playback.
* The read-only [Games2 proposal](GAMES2-TRANSFER.md) checked the pinned registry and traced every JS entry point. The receiver's packaging and worker behaviours are source observations. Transfer, integration execution, cache upgrades on a real deployment and external changes are outside this qualification.

## Selector startup

The [A2-009 failure](A2-009-qualification.md#browser-evidence-and-investigation) happened after navigation while waiting for Running and the first advancing clock. The initial record omitted the URL. **It was not reproduced. The cause is unresolved.** No retry replaced that result. The original 30 second wait remains. Each new visit navigates via the displayed cabinet link, clicks Start or Playtest without waiting for a diagnostic mark, holds D, checks Running and actual advancement, pauses with Escape and returns via the game link.

Each transport completed **100 of 100 full ten-entry sweeps**, zero failed visits. Each used four independent browser workers. Sweeps 1–50 opened a fresh context for each sweep. Sweeps 51–100 reused a context per worker. These are repeated navigations within a bounded host experiment, not independent estimates of production failure probability. No console error, unhandled exception, rejection or failed request surfaced in the accepted observations. No probes hid slow results. An additional 100 + 100 sweeps on the superseded implementation also passed and are separate from these counts.

The raw JSONL contains expected and observed URLs with actual ephemeral ports or extracted paths, time origin and navigation start, interactive/DOM ready/load times, app entry, first state creation and first successful draw submission, focus, visibility, click and running observations, errors and phase of failure. Foundry records editor readiness separately and marks its first playtest state and draw. The observed status is sampled after the running predicate passes. Frame submission is distinct from compositor presentation. Times below use nearest rank p50/p95/p99/max in milliseconds from the destination document's time origin. Each entry contributes 100 measurements per transport.

| Relative URL | HTTP first draw | File first draw | HTTP running observed | File running observed |
|---|---|---|---|---|
| index.html | 96.9/141.8/153.0/218.8 | 68.3/105.2/123.9/127.1 | 208.0/285.8/317.5/326.2 | 193.5/242.9/263.8/268.5 |
| platform/index.html | 96.7/134.8/147.5/164.8 | 60.4/102.0/143.5/144.0 | 205.6/260.3/303.3/306.1 | 178.8/228.3/248.8/261.1 |
| iron/index.html | 130.9/176.0/185.4/218.8 | 75.3/97.8/108.1/119.7 | 263.5/321.6/357.9/378.4 | 213.4/257.6/287.2/302.2 |
| resistance/index.html | 141.6/176.7/191.8/194.4 | 77.6/102.9/122.1/131.1 | 270.4/321.0/343.4/356.1 | 224.5/275.1/296.8/316.2 |
| brawler/index.html | 146.5/191.8/211.4/229.7 | 71.8/97.0/105.2/111.6 | 268.8/348.0/361.8/392.1 | 217.8/268.8/291.5/348.8 |
| kinetic/index.html | 133.8/172.8/192.6/204.1 | 69.2/88.9/101.2/122.9 | 256.2/305.1/333.5/367.2 | 200.8/236.7/258.2/263.1 |
| breach/index.html | 141.8/176.4/203.0/209.5 | 82.5/108.8/120.2/130.7 | 253.7/331.7/347.1/377.1 | 202.4/246.9/267.5/275.2 |
| tempest/index.html | 181.9/227.2/233.8/239.3 | 95.6/127.1/163.2/194.2 | 335.8/398.6/418.5/428.7 | 249.7/300.9/338.6/375.1 |
| lancer/index.html | 198.6/237.4/261.7/275.1 | 108.2/144.6/164.7/184.0 | 347.7/410.3/418.5/426.3 | 260.5/318.1/341.8/411.7 |
| foundry/index.html | 267.3/337.3/387.6/396.7 | 219.4/263.3/277.4/287.5 | 360.8/477.8/504.1/534.0 | 310.5/368.1/431.3/441.0 |

| Transport and context | Visits | Start click to observed advancement | Cabinet click through pause and return |
|---|---:|---|---|
| http fresh | 500 | 48.3/102.6/129.7/181.7 | 463.0/589.0/658.0/777.0 |
| http retained | 500 | 47.6/105.7/141.2/180.5 | 436.0/602.0/669.0/798.0 |
| file fresh | 500 | 47.3/105.4/122.2/154.1 | 383.0/498.0/571.0/610.0 |
| file retained | 500 | 48.6/109.0/142.5/183.4 | 395.0/518.0/578.0/753.0 |

## Retained failures

1. During cabinet development two of the first 20 visits timed out waiting for the Tempest and Lancer destination URLs. Both were still on the cabinet, before the game clock test. Work on the new markup and styles overlapped this trial. The final layout reserves space for the longest summary to prevent focus-dependent tile shifts. A subsequent eight-sweep HTTP check completed 80/80. There is insufficient evidence to attribute the two original failures to one specific cause. A separate stale guide focus issue and its exact regression are described in the [cabinet record](A2-010.md).
2. The first implementation passed 379 tests and failed three unchanged Flow import tests in the isolated VM. A mandatory call to performance.mark threw before the handlers could run. The correction made the timing API optional in each application. Browser checks still require the recorded marks. The three tests then passed with seven assertions and the whole gate was rerun. The superseded ZIP digest was `fd32596a9cdff63ba466242f66007a7e743380f9e4cf759878a0f4365f60ad6f`.
3. A broad *.json comparison after the corrected regression run tried to compare a new startup summary with a nonexistent historical file. The historical command sequence had completed, but the shell exited 2 before archive comparison finished. Repeated that comparison with exactly 66 unique published filenames, both text ledgers, flight ledger, room reports, room directory and room ZIP. Verified the independent library against the --from build. This retained all historical checks and kept the new startup results in their own domain.
4. Negative probes include a mismatched Foundry project, invalid digests and oversized files, stale input after cancellation, sustained controller directions, a deliberately incomplete performance report and a duplicate Games2 slug. The [entry audit](A2-010-audit.md) records the pre-correction failures. The [performance notes](PERFORMANCE-OBSERVATORY.md) retain unproductive pilots and costly first draws. No change to a challenge, rule or objective was used to obtain a passing result.

## Additional measurements and browser coverage

The integrated HTTP and disconnected ZIP gates both exited zero with matching output after removing launcher headers. Every prior browser result was preserved. The additional 12 output lines cover cabinet, responsive layout and lifecycle checks. Both archive runs played and re-exported **72/72 histories** with equal decoded records, zero PB writes and identical result logs after the URL header. Both included per-schema size, digest and cancellation probes. The six separate custom examples passed in both integrated Foundry runs. The observations archive contains 100 checksummed files, including desktop and phone views of the cabinet and all ten pages.

The browser gates exercise the actual cabinet links, held digital and analogue directions, simultaneous confirmation, restoration of focus, hot plug, replacement, disconnected play, keyboard and pointer inputs, synthetic visibility events, cancellation and real browser pointer capture. The responsive matrix includes 320×568, 390×844, 568×320, 844×390, 1024×720 and 1440×960. It includes nine fullscreen transitions and reduced-motion defaults. The presentation probe compares equal 120-tick words under one- and five-step schedules at two sizes with admitted display settings changed. Dedicated historical tests cover frozen snapshots and additional profiles. The focus and tab events and controller fixtures do not emulate every operating system or driver.

The five existing browser signal checks ran for Street, Kinetic, Breach, Tempest and Lancer. They measure generated signals or scheduling, never listening quality. The standalone Tempest runs produced the same Objectives receipt with Classic, Enhanced, Spectacle and zero capacity, with 5,018 events and 83,545 dropped effects at zero. Lancer kept 5,124 events and the same 15,733-tick receipt with 512 slots and zero slots, dropping 113 and 82,085 effects respectively. The two-round performance report includes full per-tick distributions, live frame observations, measured compilation and verification, and terminal Survival workloads for all four supported games. The Lancer pilot hit the 90,000-tick limit. Street, Breach and Tempest lost after 23,606, 15,781 and 11,667 ticks. Peak process RSS in the Bun trial was 231,908 KiB. This includes sample storage. Neither this nor the render timings bounds device-wide memory, GPU performance or enjoyment.

## Reproduction

Run the following Bash blocks in order in one session starting at the repository root. Use a clone containing the recorded commits. Use a clean temporary directory per attempt. Shell output redirection and concurrency can be changed for convenience. The original audit ran some independent checks concurrently and retained failure logs separately. Player use does not require these tools. Keep the historical room ZIP name even under v1.0.0 when reproducing A2-009 evidence.

### Clean source, unchanged contracts, donors and repeated builds

```bash
set -euo pipefail
work=$(mktemp -d)
echo "$work"
candidate=bd545efc6db37642b1de78dd56b045de4e705915
base=275dedad9e7fc9cffb994b413379ffecb424f602
previous=1bd74022a05ad60bab5ca63da8663875dd3cd420
git merge-base --is-ancestor "$previous" "$base"
git diff --exit-code "$previous" "$base"
git diff --exit-code "$base" "$candidate" -- vendor DONORS.json LICENSE NOTICE core/sim.js core/speedrun.js core/input.js "*/sim.js" "*/levels.js" "*/records.js" iron/replay.js platform/speedrun.js foundry/adapters.js foundry/replay.js docs/A2-008-flights.json docs/A2-009-rooms.json
git show -s --format='%H %T %P' "$candidate"
git archive --format=tar "$previous" | sha256sum
package() (
  mkdir -p "$2/src"
  git archive --format=tar "$1" > "$2/source.tar"
  tar -xf "$2/source.tar" -C "$2/src"
  cd "$2/src"
  bun run verify
  bun run offline
  cp "dist/ARCADE2-$3.zip" ../first.zip
  bun run offline
  cmp ../first.zip "dist/ARCADE2-$3.zip"
  unzip -tq ../first.zip
  unzip -q ../first.zip -d ../portable
  diff -qr "dist/ARCADE2-$3" "../portable/ARCADE2-$3"
  sha256sum ../source.tar ../first.zip
)
package "$base" "$work" 0.9.0
package "$candidate" "$work/corrected" 1.0.0
mkdir -p "$work/second"
git archive --format=tar "$candidate" | tar -xf - -C "$work/second"
(cd "$work/second" && TZ=Australia/Adelaide bun run offline && cmp dist/ARCADE2-1.0.0.zip ../corrected/first.zip)
cd "$work"
echo "1e8c26ad1315606a9280e3fd151c0d43cf18eda92a429c5901a8452a8d7f1ac5  first.zip" | sha256sum -c -
echo "c37803e76b8a119ec4eb844456fa2dcd6ef34cba9c113afbbaf62c37916247dd  corrected/first.zip" | sha256sum -c -
```

### Regression, all CLI files, independent archive construction and re-admission

```bash
historical() (
  cd "$1"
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
bun -e 'console.log(JSON.stringify(["afterlight","relay"].map(p=>require("../rooms/"+p+"-receipts.json")),null,2))' | cmp - docs/A2-009-rooms.json
)
historical src
historical corrected/src
(
  cd corrected/src
  bun run archive
  cp dist/ARCADE2-1.0.0-replays.zip ../independent.zip
  unzip -q ../independent.zip -d ../browser-archive
set -eu
(
  cd ..
  cat historical.sha256 kinetic.sha256 breach.sha256 tempest.sha256 lancer.sha256 > runs.sha256
  test "$(wc -l < runs.sha256)" -eq 66
  test "$(awk '{print $2}' runs.sha256 | sort -u | wc -l)" -eq 66
  sha256sum -c runs.sha256
  for file in $(awk '{print $2}' runs.sha256) lancer-experiments.json experiments.txt director.txt rooms.txt ARCADE2-0.9.0-rooms.zip; do
    cmp "$file" "../$file"
  done
  diff -qr rooms ../rooms
)
echo MATCHED
bun scripts/archive.js --from ..
cmp dist/ARCADE2-1.0.0-replays.zip ../independent.zip
unzip -q ../independent.zip -d ../library
(cd ../library/ARCADE2-1.0.0-replays && sha256sum -c SHA256SUMS)
echo ARCHIVE-OK
set -eu
archive="$PWD/../library/ARCADE2-1.0.0-replays"
for p in afterlight relay; do
  bun scripts/foundry-check.js "$archive/$p.json" "$archive"/"$p"-*-replay.json | cmp - "../rooms/$p-receipts.json"
  for part in "$p.json" "$p"-1-replay.json "$p"-2-replay.json "$p"-3-replay.json; do cmp "$archive/$part" "../rooms/$part"; done
done
for file in $(awk '{print $2}' ../runs.sha256); do cmp "$archive/$file" "../$file"; done
cd ../../src
for name in flow-legacy flow-flow sector-any-classic sector-100-classic sector-any-flow sector-100-flow; do
  bun - "$archive/$name.json" <<'BUN'
import assert from "node:assert/strict";
const r=await Bun.file(process.argv[2]).json();
const sim=r.schema===1?await import("./core/sim.js"):await import("./platform/sim.js");
const s=sim.replay(r);
assert.equal(await sim.digest(s),r.digest);
assert(r.schema===1?s.clear:s.ended==="won");
console.log(r.digest,s.tick);
BUN
done
)
```

### Chrome, disconnected verification and repeated startup

Set PLAYWRIGHT_CORE to the absolute path of an existing local playwright-core/index.mjs. Set CHROME to the browser executable if it is not named google-chrome. The optional browser checks do not install packages. The original baseline and corrected integrated runs each waited for both invocations. Only transport-specific launcher headers are excluded from their stdout comparison. Raw startup files refuse overwriting. Use a new location for any repeat trial.

```bash
# export PLAYWRIGHT_CORE=/absolute/path/to/playwright-core/index.mjs
(
  cd src
set -eu
bun run browser > ../http.log 2>&1 & live=$!
bun run browser ../portable/ARCADE2-0.9.0 > ../file.log 2>&1 & off=$!
http=0; file=0
wait "$live" || http=$?
wait "$off" || file=$?
echo "Exit HTTP $http FILE $file"
test $http = 0 && test $file = 0 || exit 1
diff -u <(grep -v '^Chrome\|^\$' ../http.log) <(grep -v '^Chrome\|^\$' ../file.log)
tail -n 1 ../http.log ../file.log
)
(
  cd corrected/src
set -eu
bun run browser > ../http.log 2>&1 & live=$!
bun run browser ../portable/ARCADE2-1.0.0 > ../file.log 2>&1 & off=$!
http=0; file=0
wait "$live" || http=$?
wait "$off" || file=$?
echo "Exit HTTP $http FILE $file"
test $http = 0 && test $file = 0 || exit 1
diff -u <(grep -v '^Chrome\|^\$' ../http.log) <(grep -v '^Chrome\|^\$' ../file.log)
tail -n 1 ../http.log ../file.log
)
(
  cd corrected/src
set -eu
bun scripts/archive-browser.js ../browser-archive/ARCADE2-1.0.0-replays ../portable/ARCADE2-1.0.0 > ../matrix.log 2>&1
wc -l ../matrix.log
tail -1 ../matrix.log
set -eu
bun scripts/archive-browser.js ../browser-archive/ARCADE2-1.0.0-replays > ../matrix-http.log 2>&1
wc -l ../matrix-http.log
tail -1 ../matrix-http.log
  diff -u <(tail -n +2 ../matrix.log) <(tail -n +2 ../matrix-http.log)
set -eu
for id in brawler kinetic breach tempest lancer; do
  bun run "audio:$id" > "../audio-$id.log" 2>&1
  echo "verified $id"
done
bun run stress:lancer > ../stress-lancer.log 2>&1
bun run stress:tempest > ../stress-tempest.log 2>&1
echo "audio and stress complete"
)
(
  cd corrected/src
set -eu
sweep() {
  bun scripts/startup.js "$1" "../startup-$2.jsonl" 100 4 > "../startup-$2.log" 2>&1 || echo "Inspect $2 failures"
  bun scripts/startup-report.js "../startup-$2.jsonl" > "../startup-$2.json"
}
sweep http http & a=$!
sweep ../portable/ARCADE2-1.0.0 file & b=$!
ah=0; bh=0
wait "$a" || ah=$?
wait "$b" || bh=$?
tail -n 1 ../startup-*.log
echo "Exit HTTP $ah FILE $bh"
test $ah = 0 && test $bh = 0
)
```

### Additional URL and measurement probes

The URL comparison used the merged server's explicit file list plus all eleven directory paths. All 147 files and 11 aliases returned 200 on both servers with matching content types. The first local listen was refused by the command sandbox. The permitted loopback run succeeded.

```bash
bun - <<'BUN'
import assert from "node:assert/strict";
const old=await import("./src/scripts/serve.js"), next=await import("./corrected/src/scripts/serve.js");
const a=old.serve(0), b=next.serve(0);
try {
  const source=await Bun.file("src/scripts/serve.js").text();
  const files=[...source.split("]);")[0].matchAll(/"([a-z0-9./-]+\.(?:html|js|css|png))"/g)].map(m=>m[1]);
  const urls=files.concat(files.filter(x=>x.endsWith("index.html")).map(x=>x.slice(0,-10)));
  assert(files.length>80 && urls.length===files.length+11 && urls.includes(""));
  for (const path of urls) {
    const get=async s=>fetch(new URL(path,s.url));
    const [prev,current]=await Promise.all([get(a),get(b)]);
    assert.equal(prev.status,200,path);
    assert.equal(current.status,200,path);
    assert.equal(prev.headers.get("Content-Type"),current.headers.get("Content-Type"));
    assert((await current.arrayBuffer()).byteLength>0);
    await prev.arrayBuffer();
  }
  console.log(files.length,"files plus",urls.length-files.length,"directory URLs");
} finally {a.stop(true);b.stop(true);}
BUN
(
  cd corrected/src
bun scripts/performance.js > ../performance-cpu.ndjson
bun scripts/performance-browser.js > ../performance-browser.log
bun scripts/performance-report.js ../performance-cpu.ndjson ../performance-browser.log ../first.zip > ../performance.md
)
set -eu
mkdir -p comparison
tar -xf source.tar -C comparison
cp corrected/src/scripts/{archive-routes,brawler-route,performance,performance-browser,performance-report,performance-stats}.js comparison/scripts/
(
  cd comparison
  bun scripts/performance.js > ../previous.ndjson
  bun scripts/performance-browser.js > ../previous.log
  bun scripts/performance-report.js ../previous.ndjson ../previous.log ../first.zip > ../previous.md
)
bun - <<'BUN'
import assert from "node:assert/strict";
const load=async file=>(await Bun.file(file).text()).trim().split("\n").slice(1,-1).map(row=>JSON.parse(row));
const prev=await load("previous.ndjson"), rc=await load("corrected/performance-cpu.ndjson");
assert.equal(prev.length,30);
assert.equal(rc.length,30);
const fields=["work","lab","id","category","profile","round","ticks","receipt","ended","peak","wave","kills"];
for(const [i,row] of prev.entries()) for(const k of fields) assert.deepEqual(row[k],rc[i][k]);
for(let i=0;i<prev.length;i+=2) {
 const {lab,category,id}=prev[i];
 const pairs=rows=>[i,i+1].map(j=>(rows[j].ms.p50*1000).toFixed(1)).join(" / ");
 console.log("| "+lab+" "+(category||id)+" | "+pairs(prev)+" | "+pairs(rc)+" |");
}
BUN
```

For the separate receipt control and read-only registry check see [Replay compatibility](REPLAY-COMPATIBILITY.md) and [Games2](GAMES2-TRANSFER.md). The [dossier](INVARIANT-DOSSIER.md) cites the existing INVARIANT and OPT records consulted. No external repository changes were made.
