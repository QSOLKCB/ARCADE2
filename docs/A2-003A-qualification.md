# A2-003A qualification record

Executed on 2026-12-15 in Adelaide. [IRON FRONT · The Resistance](A2-003A.md) is a v0.3.1 review candidate. The implementation commit precedes this evidence so the executable tree has an unambiguous identity.

## Provenance

| Evidence | Identity |
|---|---|
| Owner-qualified A2-003 | `14f769e72e3194866258eef711a768ef6948761d` |
| Merged main and parent of this candidate | `fd7022d579324a600d26e0afe4a2194b18d4b09e` |
| Common tree | `d904d763ef3a231f19806e823db092d344702239` |
| Feature branch | `feat/a2-003a-the-resistance` |
| Qualified implementation | `f805b717bd7e385485ffa074e2acea98710d98bc` |
| Implementation tree | `cc9bec260ae262096f133f4cc0aa95140ad6ab2f` |

The owner reported the merge of [PR #5](https://github.com/QSOLKCB/ARCADE2/pull/5). GitHub reported MERGED. Git ancestry and identical trees confirmed the qualified head was included. On the independent branch before edits, 65 tests passed with 645 assertions, all six donor files verified, and the baseline ZIP SHA-256 matched the owner's `7cacabe7a5a053a91f6f77651fc17e1ff7090ad46ef5fe97f2aa70617542469a`.

The clean archive used Ubuntu 26.04.1 LTS, Linux 7.0.0-48-generic x86_64, Git 2.53.0, Bun 1.4.5+a7733435c, Info-ZIP 3.0, Google Chrome 158.0.8127.107 and local Playwright Core 1.56.1.

## Executed checks

| Check | Result |
|---|---|
| Bun | 108 passed, 0 failed, 1,400 assertions in 15 files |
| Donor verification | 6 of 6 Git blob identities matched. No vendor diff |
| Two offline builds | Byte-identical 260,827-byte ZIPs. Archive test passed. Recursive comparison of extracted and built directories was clean |
| Chrome over loopback HTTP | Passed navigation, inputs, armoury, lifecycle, all six Resistance campaigns, both Classic campaigns and replay checks |
| Chrome with networking disabled on extracted file URLs | Passed the corresponding checks in fresh offline contexts |

## Reproduce from the repository

Run inside the checkout. The archive step excludes build products and untracked work. The portable checks need Info-ZIP and unzip. Only the two optional browser commands need a local Playwright Core installation and Chrome. Set `PLAYWRIGHT_CORE` to the absolute path of its `index.mjs` and optionally set `CHROME` to the browser executable.

```sh
set -eu
git fetch origin feat/a2-003a-the-resistance
candidate=f805b717bd7e385485ffa074e2acea98710d98bc
base=fd7022d579324a600d26e0afe4a2194b18d4b09e
qualified=14f769e72e3194866258eef711a768ef6948761d
git show -s --format='%H %T %P' "$candidate"
git merge-base --is-ancestor "$qualified" "$base"
git diff --exit-code "$qualified" "$base"
git diff --exit-code "$base" "$candidate" -- vendor
work=$(mktemp -d)
git archive --format=tar "$candidate" > "$work/source.tar"
mkdir "$work/src"
tar -xf "$work/source.tar" -C "$work/src"
cd "$work/src"
bun test
bun run verify
for category in any rescue 100; do
  for profile in direct rotary; do
    bun scripts/resistance-route.js "$category" "$profile" > "../resistance-$category-$profile.json"
  done
done
bun scripts/iron-route.js any > ../classic-any.json
bun scripts/iron-route.js 100 > ../classic-100.json
bun run offline
cp dist/ARCADE2-0.3.1.zip ../first.zip
bun run offline
cmp ../first.zip dist/ARCADE2-0.3.1.zip
sha256sum ../source.tar dist/ARCADE2-0.3.1.zip ../*.json
unzip -tq dist/ARCADE2-0.3.1.zip
unzip -q dist/ARCADE2-0.3.1.zip -d ../portable
diff -qr dist/ARCADE2-0.3.1 ../portable/ARCADE2-0.3.1
bun run browser
bun run browser ../portable/ARCADE2-0.3.1
```

For playback run `bun run serve` in the checkout or the extracted source directory, then open [The Resistance](http://127.0.0.1:8000/resistance/). Under **Replay & verification**, import a generated Resistance JSON file. Use [Classic](http://127.0.0.1:8000/iron/) for either classic file. The offline selector is `labs/index.html` inside the extracted distribution.

### Artifact SHA-256

```text
a4ab09212ccc17f09c70b328add1b39babfd26a69215ff5fcc38d5d7fb599425  source.tar
5925fee71c4ecfdca2f728f34dd90c81dd662a473c30c24b50e2e6e3219fa96e  ARCADE2-0.3.1.zip
5326556c7274c10930743c31a19c4b381da1f51de1130745c69e235e87c0c883  resistance-any-direct.json
eabf2bfb010eb8d7034db7cff959c868e1abcd65f80ca6ab92bb89eeffba2bdc  resistance-any-rotary.json
188e21605d4c701f341f163e7c3e1fa17b2dc0868a6a10fe5df8cd51be2920ef  resistance-rescue-direct.json
f65861fc17933ad60e8cdbd0564cdf49029271df4d45007c443e02a07e057c0d  resistance-rescue-rotary.json
574e75dad872573f71c3226e886d92f04edb490226c4e1b8e01c039aef2b75d2  resistance-100-direct.json
4a57d235cec9105b479867af71e74f9db88eb2ce5fc07a638e33dde449025c7f  resistance-100-rotary.json
83b3246dd7477bea049507f4dd772ac6983c3272c68e5e49c268fa7077ad743f  classic-any.json
bb854fed086b4825ed4f9bc69ba4ecf1a5075c5d62310aea4a9951ded60eb02e  classic-100.json
```

## Input-only campaigns

The fixed [route schedules](../scripts/resistance-route.js) do not inspect simulation state or inject positions, items, health, enemy state or stage transitions. All six start at spawn with empty key inventory. Bun ran Direct in one-tick groups and Rotary in six-tick groups. Each reference run finished with 7 HP, 41 jumps and zero deaths. Both aim profiles yielded the same splits per category. These are reachability runs with no claim of optimal time.

| Category | Cumulative splits in ticks | Time | Score | Keys found / spent | Rescues / diamonds |
|---|---|---|---:|---|---|
| Any% | 1763 / 3836 / 6002 / 8376 / 10638 / 13003 / 16032 | 04:27.200 | 36,375 | 28 / 0 | 0 / 0 |
| All Rescues | 2039 / 4376 / 6890 / 9593 / 12186 / 14995 / 18396 | 05:06.600 | 44,075 | 28 / 7 | 7 / 0 |
| 100% Objectives | 2382 / 4949 / 7714 / 10687 / 13500 / 16483 / 19814 | 05:30.233 | 49,175 | 28 / 15 | 7 / 7 |

Any% and All Rescues used the unlimited Pulse alone, without locker purchases or secondary shots. 100% bought Pulse Core at the first stop and Aegis at the next five. All routes could collect supplies in the field. The first six splits include time spent in the armoury. The last is the final exit.

An additional paired Bun run compared position, velocity, aim, HP, primary shots and hits on every tick. No differences appeared in those fields across the corresponding Direct and Rotary schedules. Direct held right aim through travel and added up for 1,475, 1,510 and 710 diagonal ticks respectively. Rotary used 20, 20 and 18 single-tick turns with no direct aim. These are counts from the fixtures. They do not establish human control preference. Receipts differ because profile is authoritative.

### Snapshot SHA-256

```text
14942c715909843395094aecb5d2589278a0c8573bc75e47b26ecfe26ab342b9  Any% Direct
c9e08616e3d63571ec011a8626c5d4ddff55966f8a2a6502a65e0a5e6b8cf515  Any% Rotary
f0445f3ccc93361b85ea32b736de4670b380700daa829c2b3660414981babd23  All Rescues Direct
e767f65b436c832da6b499997a0383fc2ae969fee5fb1158901203ca8a0915f0  All Rescues Rotary
cc7b4ca03c180e86035509a7d9780bb5bc40c4c6cfa79c29b16e48eba13e18cc  100% Direct
10ad0ebce6cbcfb370255e8d4430f4c1f4a7f6506115feba8d31365c6ad1db89  100% Rotary
```

## Browser and compatibility evidence

The selector opened all four pages from real links. The normal animation loop started, advanced and paused each game. The longer runs used Playwright keyboard transitions and controlled animation timestamps in groups of up to five ticks. [The browser harness](../scripts/resistance-browser.js) drove the game through its normal handlers. It compared every exported input with the schedule, reconstructed each run in Bun and checked the in-game clock. Both environments produced the six Resistance snapshot receipts listed above.

- Keyboard, mouse, three simultaneous emulated touch contacts, touch cancellation, simulated standard-pad axes, buttons, neutral rearming and disconnect were exercised. The checks included remapping and cancelling it, restart, blur and resume, keyboard focus after changing volume, sound enable and both volume ranges. Classic also exercised hidden-tab handling and cancellation of delayed file reads and digests through the shared session.
- On the first armoury visit, Enter on Pause left the balance intact. Arrow navigation and Space bought the highlighted locker. Pausing cancelled a pending order. Holding Enter and retrying Pulse Core cost three keys once. A simulated pad held on connection spent nothing until neutral and a new press. A touch purchased Aegis and deployed to the next stage. Held menu inputs did not fire on return. A 390 × 844 viewport stayed within the available width.
- In an exploratory fresh Chrome origin, saving the six uncompressed input arrays exhausted local storage on the sixth. Compact storage retained all six verified runs concurrently using 3,516 / 3,926 / 4,581 / 4,991 / 5,557 / 5,926 characters. These figures depend on input repetition. Highly variable runs or other saved data can still exhaust storage.
- For all six combinations the harness reloaded the record, checked that toggling its ghost changed the canvas, removed the fixture PB and played back the export to the same receipt. Tampered receipts were refused and playback created no PB. No page error, unexpected HTTP error or external request was observed on the exercised paths.
- Zero and seven rescues produced **Dead air** and **Open frequency**. A separate input-only check removed the final Rescue press and hold from the All Rescues Rotary schedule, leaving six operators safe. Offline playback showed **Relay restored** at 18,396 ticks. Bun accepted playback and rejected All Rescues eligibility. The state SHA-256 was `b18ade203b1b63e75ca3f8cdd79598115f17b7c60fd10c8f77e1be0f929308b4`.

Both Classic replay JSON files above are byte-identical to the [A2-003 qualification](A2-003-qualification.md) artifacts. The Classic browser runs retained 5,212 and 5,401 ticks and the original state receipts. The earlier Flow/Legacy completion regressions and SECTOR ZERO replay and PB checks also passed. Only the Classic and Resistance campaigns were completed in Chrome during this qualification.

## Visual record and limits

![Seven Resistance stages and the first armoury captured during verified playback](A2-003A-gallery.png)

These are Chrome captures of the 100% Rotary replay at ticks 170, 2380, 3441, 7578, 7780, 12985, 14012 and 19295. The armoury panel is scaled to match the 480 × 270 canvas captures. The gallery is documentation only.

Tests with constructed combat fixtures isolate timing, purchase rejection and impact behaviour. Input-only runs independently demonstrate reachability. The automated evidence does not measure perceived difficulty, cue readability, audio quality, sustained performance, cross-browser equality or absence of all possible unfair hits. No physical controller or touchscreen, listening session or owner acceptance is claimed. No merge, tag, release, deployment, upstream promotion or A2-004 work is included.
