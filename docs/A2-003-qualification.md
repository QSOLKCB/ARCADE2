# A2-003 qualification record

Executed 2026-12-15 in Adelaide. This record covers the [IRON FRONT](A2-003.md) candidate. A separate documentation commit records the results so that the executable tree can be identified exactly.

## Baseline and candidate

| Evidence | Identity |
|---|---|
| Accepted A2-002A head | `f876e81230511a6710e8e41ac8019195ccf18035` |
| Merged main | `85699bf76a8789fce12ada9ccf016d72011db5e2` |
| Tree of both | `189c08dd66b271fd12279bfe0ce74a76a094bdd6` |
| Feature branch | `feat/a2-003-run-and-gun` |
| Qualified implementation | `00d7c2993234d641d6046b19eed76694ce69180c` |
| Implementation tree | `b6b1afac520fd73aaaf29c885edcfcd80640320e` |

The owner accepted A2-002A and explicitly authorized marking [PR #4](https://github.com/QSOLKCB/ARCADE2/pull/4) ready and merging it. GitHub reported MERGED. A fast-forward to the merge, ancestry check and empty diff against the accepted head established the baseline. Before edits on the new branch, `bun test` passed 35 tests with 298 assertions and `bun run verify` verified all six donor files.

The final implementation was exported with Git into a fresh directory. On Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, Git 2.53.0, Bun 1.4.5+a7733435c, Info-ZIP 3.0, Google Chrome 158.0.8127.107 and local Playwright Core 1.56.1, the following checks passed.

| Check | Executed result |
|---|---|
| Bun | 65 passed, 0 failed, 645 assertions across 10 files |
| Donor verification | 6 of 6 Git blob identities matched. No vendor diff from the merged baseline |
| Two portable builds | Identical 165,828-byte ZIPs. Archive integrity passed. Extracted contents matched the build directory recursively |
| Headless Chrome against loopback HTTP | Passed navigation, input, lifecycle, both campaigns, storage and replay checks |
| Headless Chrome against extracted file URLs | Passed the same game checks in a fresh offline browser context |
| Page requests | No intercepted external requests, page errors or HTTP errors on the exercised paths. A separate server test confirmed the donor catalogue is outside the allowlist |

## Reproduce

Run from a checkout containing the implementation commit. The archive excludes untracked build products. The last two commands require an existing local Playwright Core installation and Chrome. Set `PLAYWRIGHT_CORE` to its absolute `index.mjs` path and optionally set `CHROME` to the browser executable. No browser tooling is needed to play. The ZIP checks use Info-ZIP and unzip.

```sh
set -eu
candidate=00d7c2993234d641d6046b19eed76694ce69180c
git show -s --format='%H %T %P' "$candidate"
git merge-base --is-ancestor f876e81230511a6710e8e41ac8019195ccf18035 85699bf76a8789fce12ada9ccf016d72011db5e2
git diff --exit-code f876e81230511a6710e8e41ac8019195ccf18035 85699bf76a8789fce12ada9ccf016d72011db5e2
git diff --exit-code 85699bf "$candidate" -- vendor
work=$(mktemp -d)
git archive --format=tar "$candidate" > "$work/source.tar"
mkdir "$work/src"
tar -xf "$work/source.tar" -C "$work/src"
cd "$work/src"
bun test
bun run verify
bun scripts/iron-route.js any > ../any.json
bun scripts/iron-route.js 100 > ../100.json
bun run offline
bun run offline
sha256sum ../source.tar dist/ARCADE2-0.3.0.zip ../any.json ../100.json
unzip -tq dist/ARCADE2-0.3.0.zip
unzip -q dist/ARCADE2-0.3.0.zip -d ../portable
diff -qr dist/ARCADE2-0.3.0 ../portable/ARCADE2-0.3.0
bun run browser
bun run browser ../portable/ARCADE2-0.3.0
```

For manual playback run `bun run serve`, open [IRON FRONT](http://127.0.0.1:8000/iron/index.html), expand **Replay & verification**, and import either generated JSON file. Alternatively open the extracted `labs/index.html` and choose IRON FRONT.

### File SHA-256

```text
806f237a97bd1633458e90c2a20a551c4f2e26cd5de4c19ff46bca85b14b2f54  source.tar
7cacabe7a5a053a91f6f77651fc17e1ff7090ad46ef5fe97f2aa70617542469a  ARCADE2-0.3.0.zip
83b3246dd7477bea049507f4dd772ac6983c3272c68e5e49c268fa7077ad743f  any.json
bb854fed086b4825ed4f9bc69ba4ecf1a5075c5d62310aea4a9951ded60eb02e  100.json
```

## Recorded campaigns

The fixed input schedules in [iron-route.js](../scripts/iron-route.js) use no simulation reads or state injection. Bun reconstructed each from tick zero with one- and four-tick presentation groups. Chrome received the corresponding keyboard transitions through the real page handlers with controlled animation timestamps in groups of up to five ticks. The harness compared every exported input against the schedule, independently verified the recording in Bun, reloaded the PB, drew the verified ghost, cleared that test record, played the exported file to completion and exported it again. Both playback receipts matched and neither replay created a PB. Corrupt receipts were rejected.

| Category | Cumulative exit ticks | Time | Score | Volleys / hits | Jumps | Secrets | Final HP / deaths |
|---|---|---|---:|---|---:|---:|---|
| Any% | 1440 / 3101 / 5212 | 01:26.866 | 14,050 | 628 / 346 | 9 | 0 | 4 / 0 |
| 100% | 1535 / 3197 / 5401 | 01:30.016 | 15,700 | 691 / 361 | 24 | 3 | 4 / 0 |

### Terminal state SHA-256

```text
e0a38afb712fbbfe1e4e36ab48468fef2081c0745f4df7ed890f9e6714a295a2  Any%
023d444512d2565120a83a687efb4ece16c29e956d9bb0a49e175501c10b2e4a  100%
```

## Observed boundaries

- Straight fire initially cleared the first two stages. The revised exits now require deliberate play. The regression exhausted all upgrades at each Sky Warden. Flat fire lost, while jumping or aiming diagonally won with Pulse. Changing aim across all eight sectors preserved forward velocity. During a 100-tick crouch, jump and aim experiment, Pulse fired 17 times at ticks 1, 7, …, 97.
- Isolated tests exercise collision and combat with controlled setups. Only the separate input-only campaigns establish reachability. Additional tests cover respawns, cooldowns, hit duplication, frozen render snapshots, invalid frame fields, post-terminal inputs, category spoofing, the full 54,000-tick cap, storage contention and quota denial.
- The original schema-1 Flow and Legacy routes cleared in 934 and 1,312 ticks. The merged schema-2 SECTOR ZERO PBs reloaded without rewriting their original keys or values. Cumulative splits remained 838 / 1932 / 3289 and 966 / 2112 / 3619. The original digests are pinned in [Flow completion](../tests/flow-completion.test.js) and [speedrun tests](../tests/speedrun.test.js).
- The real animation loop advanced and paused on all three pages. IRON FRONT checks also covered a 390-pixel viewport, three concurrent emulated touch contacts and cancellation, mouse fire, sound toggle, remapping, interrupted binding, focus restoration, synthetic blur and visibility loss, restart, simulated standard-pad neutral arming, held controls across resume and disconnect. Delayed file reads and SHA-256 verification were interrupted by restart.
- No physical controller, touchscreen, audio listening, performance, cross-browser portability or human difficulty assessment was performed. Matching receipts apply to the tested runs and builds only. Owner acceptance of A2-003 remains open. No A2-004 work, release, deployment or upstream promotion is included.
