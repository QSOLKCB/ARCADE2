# Replay compatibility · Generation I

Use the original laboratory’s replay import. Choose a project in Foundry before opening a custom recording. Keep the exported files for backup. Browser storage may be blocked, full or isolated by origin, port, browser profile or file URL. A verified playback never submits a personal best (PB).

## Recording matrix

The first column identifies the exact importer and schema. Limits are inclusive maxima for ordered input frames and browser file bytes. At 60 Hz, 54,000 frames cover 15 minutes of simulation time. File size and frame count have independent checks. "Keys" counts competitive storage slots. Lab tokens are case sensitive.

| Schema and entry | PB lab token | Rules | Authoritative profiles | Frames | Bytes | Keys |
|---|---|---|---|---:|---:|---:|
| 1 · THE FLOW INVARIANT | — | Schema + tuning | `legacy`, `flow` | 18,000 | 2,000,000 | 0 |
| 2 · SECTOR ZERO | `sector-zero` | `a2-002-v2` | `classic`, `flow` | 54,000 | 3,000,000 | 4 |
| 3 · IRON FRONT Classic | `iron-front` | `a2-003-v1` | `flow` | 54,000 | 5,000,000 | 2 |
| 4 · IRON FRONT — THE RESISTANCE | `iron-front-resistance` | `a2-003a-v1` | `direct`, `rotary` | 54,000 | 5,000,000 | 6 |
| 5 · STREET RECKONING | `street-reckoning` | `a2-004-v1` | `juno`, `raven`, `titan` | 108,000 | 6,000,000 | 6 |
| 6 · KINETIC | `kinetic` | `a2-005-v1` | `operator` | 108,000 | 6,000,000 | 2 |
| 7 · BREACH | `breach` | `a2-006-v1` | `authored`, `adaptive` | 90,000 | 6,000,000 | 4 |
| 8 · STEEL TEMPEST | `tempest` | `a2-007-v1` | `flow` | 90,000 | 6,000,000 | 2 |
| 9 · VOID LANCER | `lancer` | `a2-008-v1` | Ship-difficulty-meridian | 90,000 | 6,000,000 | 18 |
| `arcade2.foundry.replay/1` · ARCADE FOUNDRY | — | `a2-002-v2/room-1` or `a2-005-v1/room-1` | Exact authored revision | 54,000 | 3,145,728 | 0 |

VOID LANCER combines `lancer`, `wraith` or `bastion` with `arcade`, `expert` or `master` on the single `meridian` route, for example `wraith-expert-meridian`. STEEL TEMPEST presentation profiles, BREACH camera choices and display settings stay outside PB identity.

### Input and category rules

Read each frame in sequence from tick zero. `H` below stands for the two integer columns `held,pressed`. A short tap can have a press without a held bit. Never infer one column from the other. The final column lists the additional condition for a 100% win. Every race requires a verified win with one cumulative split per stage.

| Schema | Frame columns | Playback outside races | Competitive conditions |
|---|---|---|---|
| 1 | x,H | All, including custom tuning | None |
| 2 | x,H | Practice | All three secrets for 100% |
| 3 | x,ax,ay,H | Practice | All three caches for 100% |
| 4 | x,ax,ay,H,order | Practice | Rescue all seven for `rescue`. Add seven secrets for 100% |
| 5 | x,y,H | Practice, Campaign, Survival | No deaths. Twelve tapes for 100% |
| 6 | x,H | Practice, Campaign, Challenge | No deaths, assists, rewinds, resets or checkpoints. Six prints for 100% |
| 7 | x,y,ax,ay,H | Practice, Campaign, Survival | No deaths or assists. Twelve logs for 100% |
| 8 | x,ax,ay,H | Practice, Campaign, Survival | No deaths or assists. Twelve storm cores for 100% |
| 9 | x,y,H | Practice, Campaign, Survival, Rush | No deaths or assists. Twelve cores for 100% |
| Foundry | x,H | Individual room playtests | Always excluded |

* Schema 1 starts from the named preset. The bounded tuning fields in `core/sim.js` can override its values. Schema 2 has a rules field. Its category is supplied separately to `platform/speedrun.js` and the same completion can satisfy both predicates. Neither format requires exact field sets. Their browser handlers compare the digest after replay.
* Schemas 3–9 pass through `iron/replay.js` and each laboratory’s `records.js` and `sim.js`. They require exactly `schema,lab,rules,profile,category,inputs,digest` and exact decoded frame keys. Each game validates integer ranges and allowed actions. The shared reader copies the inputs before asynchronous hashing. An incomplete recording can play. Commands after a terminal tick are refused. Official file parsing uses ordinary JSON semantics, including last-value handling of duplicate object members.
* In schema 4 only the armoury accepts nonzero orders and it rejects gameplay input. Armoury ticks and schema 5 hitstop remain on the run clock. In schema 9 release is an explicit `pressed` bit of 256. `held` is bounded at 255, `pressed` at 511. A cancelled charge can return to neutral without a launch. See `lancer/input.js` and `tests/lancer-input.test.js`.
* Foundry requires compiler `arcade2.foundry/1`, exact project and compiled hashes, rules, level index and level ID. The separate project file is capped at 131,072 bytes. `foundry/data.js` rejects duplicate members and noncanonical integer tokens. `foundry/adapters.js` checks the adapter-specific masks. `foundry/replay.js` checks the canonical snapshot result and the hash over the recording body including inputs, terminal status and tick. Changing gravity or another project field requires its own compilation. See [Foundry schema](A2-009-schema.md) and [six original receipts](A2-009-rooms.json).

## Personal bests and cancellation

`arcade2:<lab>:pb:1:<rules>:<profile>:<category>` identifies the 44 competitive slots. Categories are `any` and `100`, plus `rescue` for schema 4. Schemas 3–9 require exact category agreement. A playback-only category has no slot. `core/speedrun.js` reconstructs stage-local ghost coordinates from spawn through the last sample. A stage mismatch or missing tick hides the ghost. Cumulative time is integer ticks, displayed as floor(ticks × 1000 / 60) milliseconds. The ghost never enters the simulation.

SECTOR ZERO and Classic store JSON. Schemas 4–9 use the respective browser prefixes `A2R1`, `A2B1`, `A2K1`, `A2D1`, `A2T1`, `A2L1` followed by LF and JSON. Rows store a positive run length then the columns above. Expansion checks shape, input domain and tick budget before admitting samples. Plain JSON remains readable. SECTOR ZERO’s storage bound counts JS string units. Schemas 3–9 check expanded string length and UTF-8 bytes. File imports check actual file size. These limits do not guarantee storage quota.

The store verifies prior evidence on read, retains the earlier run on a tie and can replace malformed evidence with a verified improvement. It reports write failures. Three compare-and-recheck attempts provide only best-effort cross-tab protection. UI handlers invalidate pending work by generation or session identity. The browser archive gate delays a file read, dispatches blur and checks that its completion cannot start playback. See also `tests/replay-import.test.js` for pause during digest and [the browser audit](A2-010-audit.md) for the Foundry cancellation regression.

## What SHA-256 establishes

Official receipts hash the UTF-8 bytes of JS JSON serialization. Schemas 1–4 serialize the simulation snapshot, 5–9 the authoritative state, with the timer converted to its snapshot for BREACH. Starting at schema 6 the authoritative state carries an ordered command string omitted from presentation snapshots. Comparing a receipt assumes matching serialization and rules and the collision resistance of SHA-256. A local recording has no trusted signature or proof of human play. Its file checksum covers a different byte sequence.

### Negative control

On the candidate, one idle tick and one tick with an unused press produced equal presentation snapshots in all nine games. For schemas 1–5 both histories yielded **the same digest**. For 6–9 preserving the old digest after changing that press failed verification. Equal bytes in a state projection explain the former observation. It does not indicate a cryptographic collision. The probes use direct commands at spawn and make no claim about campaign completion or physical input.

Run from the repository root. Each output line ends with the two receipts. The captured LF-terminated output has SHA-256 `5a9502a85c4be4a24516a98459958f8bf8f4ab122b498933c54b85592b09b6a3`.

```sh
bun - <<'JS'
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const names = ["core","platform","iron","resistance","brawler","kinetic","breach","tempest","lancer"];
const profiles = ["legacy","classic","flow","direct","juno","operator","authored","flow","lancer-arcade-meridian"];
for (const [i,name] of names.entries()) {
  const schema = i+1, sim = await import("./"+name+"/sim.js");
  const profile = profiles[i], category = i<2 ? undefined : i<4 ? "any" : "campaign";
  const idle = {x:0,held:0,pressed:0};
  if ([3,4,7,8].includes(schema)) Object.assign(idle,{ax:0,ay:0});
  if ([5,7,9].includes(schema)) idle.y = 0;
  if (schema===4) idle.order = 0;
  const tap = {...idle,pressed:[8,8,8,8,16,2,2,32,256][i]};
  const a = sim.create(profile,category), b = sim.create(profile,category);
  sim.step(a,idle);
  sim.step(b,tap);
  assert.deepEqual(sim.snapshot(a),sim.snapshot(b));
  const before = await sim.digest(a), after = await sim.digest(b);
  const data = schema<5 ? sim.snapshot(a) : schema===7 ? {...a,timer:a.timer.snapshot()} : a;
  assert.equal(before,createHash("sha256").update(JSON.stringify(data)).digest("hex"));
  assert.equal(before===after, schema<=5);
  if (schema<=2) {
    assert.equal(await sim.digest(sim.replay({schema,profile,rules:sim.RULES,inputs:[tap]})),before);
  } else {
    const api = await import("./"+name+"/records.js");
    const altered = {...await api.makeRecording(a,[idle]),inputs:[tap]};
    if (schema<=5) assert.deepEqual(await api.verifyReplay(altered),b);
    else await assert.rejects(api.verifyReplay(altered),/digest mismatch/);
  }
  console.log(schema,name,"pressed",tap.pressed,before,after);
}
JS
```

## Reconstruct the optional local archive

```sh
bun run archive
unzip -q dist/ARCADE2-1.0.0-replays.zip -d /tmp/arcade-library
library=/tmp/arcade-library/ARCADE2-1.0.0-replays
(cd "$library" && sha256sum -c SHA256SUMS)
bun run browser:archive "$library"
bun run browser:archive "$library" /path/to/extracted/ARCADE2-1.0.0
```

Use a fresh extraction directory. Building requires Info-ZIP. The optional browser gate uses the local driver configured in [qualification](A2-010-qualification.md). The archive’s `index.json` lists the state receipts, eligible keys and splits plus the room identities. Its internal checksums cover member bytes apart from the checksum list itself.

* `scripts/archive.js` runs the 66 original CLI cases across schemas 3–9 (2 + 6 + 9 + 4 + 6 + 3 + 36). With `--from DIRECTORY` it reads the previously generated files instead. Both paths replay each history with its original verifier. These reconstructions reuse the game engines.
* `scripts/archive-routes.js` supplies two Flow clears and four Sector races. `tests/archive.test.js` pins the six results against the merged v0.9.0 engine. The two new Flow examples follow different lane schedules from the original fixed keyboard fixtures. Both sets of receipts remain checked. These six bring the official history count to 72. The browser archive gate imports and re-exports those 72, compares parsed recordings and checks for PB writes. It also exercises an oversized file and a wrong digest per schema.
* Two project exports and six custom replays are additional. The builder recompiles both examples, runs their input schedules and compares every receipt to the A2-009 ledger. The Foundry browser and replay tests cover the separate custom importer. A file checksum alone would only establish byte agreement.
