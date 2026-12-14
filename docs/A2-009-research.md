# A2-009 research · What survives an edit?

**Finding.** For the two room contracts and tested runtimes, a local JSON project is sufficient to rebuild the world and check an input-only recording outside the editor. The testable unit is the complete admitted project under a particular compiler and rules version. The original filename, local save order and viewport are unnecessary. Editing a single motor parameter can invalidate a previously successful route without invalidating the room's structure.

The [schema](A2-009-schema.md) specifies the encoding and domains. The [qualification record](A2-009-qualification.md) identifies the implementation, input histories, measured environment and failures. These are candidate observations for owner review. No new INVARIANT or OPT identifiers have been assigned.

## Survey at the merged A2-008 tree

The [contributor rules](../AGENTS.md), [roadmap](../ROADMAP.md), [survey pins](../DONORS.json), [contracts](CONTRACTS.md), [notices](../NOTICE), [admitted bytes](../vendor/PROVENANCE.json) and prior qualification chain constrain reuse. The following boundaries determined which rooms could be authored without introducing a common game engine.

| Laboratory | Source and consequence |
|---|---|
| The Flow Invariant | [Motor presets](../core/sim.js) and [held/edge arbitration](../core/input.js). Keep bounded parameters and reuse the input class. The fixed target street has no general level table. |
| SECTOR ZERO | [Pixel tables](../platform/levels.js), [fixed-point simulation](../platform/sim.js) and [eligibility](../platform/speedrun.js). The original motor, sweep, ladder, patrol, lift, lock, combat and interaction steps now accept a room bound to that instance. An authored room never swaps the global level table. |
| IRON FRONT Classic | [Level/checkpoint progression](../iron/sim.js) and [record reconstruction](../iron/replay.js) depend on campaign splits. Reuse the drawing brush and input ancestry, keep campaign results out of the editor. |
| The Resistance | [Stage specifications](../resistance/levels.js) and [equipment/mission simulation](../resistance/sim.js) require character and rescue state. A renamed platform table cannot encode those contracts. |
| STREET RECKONING | [Depth, gates and fighters](../brawler/world.js) depend on lane constraints, attack reservations and action data. The device layer underlies the KINETIC keyboard path. |
| KINETIC | [Layout callbacks](../kinetic/levels.js) build engine records. The new adapter emits fresh fixed-point solids, bodies, cells, machines and exits from typed data. It calls the existing [physics](../kinetic/physics.js) and [machine](../kinetic/machines.js) routines. No user callback is evaluated. |
| BREACH | [Encounter director](../breach/director.js) and [rooms](../breach/levels.js) bind spawn safety, warning duration and threat reservations. This would need a distinct validator. |
| STEEL TEMPEST | [Event admission](../tempest/events.js) and [presentation](../tempest/render.js) separate simulation events from visual observation. Preview sprites and outlines settle no edits or collisions. |
| VOID LANCER | [Formations](../lancer/formation.js), [flight plans](../lancer/levels.js) and the [finite chamber](../lancer/reach.js) require trajectories, command alphabets and horizons. Its counterexample informs the scope of the Foundry witness. |

Official SECTOR ZERO still creates a named profile and loads the campaign. A separate entry point constructs a one-room state with a custom profile, optional lift and explicit collectibles. The official speedrun helper also refuses room-bound states. The KINETIC adapter has its own room lifecycle and uses the underlying settlement functions directly. Running the two adapters in different orders cannot select a different campaign table. The [adapter tests](../tests/foundry-adapters.test.js) check interleaving and detached output.

### External mechanisms, read only

* [VANILLAJS](https://github.com/QSOLKCB/VANILLAJS/tree/a44fba969df9af058d778e92fea87824ffb574f8) provides the already admitted Apache-2.0 FixedClock, motion2d and WeaponTimer. The three source blobs and licence at this pin match the provenance file. No module has further imports. The additional local survey at `75c5ffce268632195692489bbb218eb71b8dd4dc` found that integer-replay targets IntegerEngine and integer-math. Replay-audit brings in trajectory, vehicle and combat engines with different input and receipt domains.
* [ARCADE](https://github.com/QSOLKCB/ARCADE/tree/f29b780734a50171d55ae2f770930db8a487b31c) uses a 60 Hz step in js/core.js and whole-save admission in js/cartridge.js. Its score cartridge merges scores using a ternary store. Project replacement must retain ordering and arbitrary local IDs instead.
* [GAMES](https://github.com/QSOLKCB/GAMES/tree/7e0a9019d07b491cffc9b698fa51acdb843c49cc) shared/qsol-input.js and its notice remain in the historical package. The editor uses keyboard and pointer events. [Games2](https://github.com/QSOLKCB/Games2/blob/b6f20f534805d173f0ff9c06f3b31a0d5e9e6135/cabinet/registry.js) uses a data-only field whitelist for cabinet listings. Its registry has no room or wiring semantics. The local cabinet survey also inspected `d14e1510f932ac481d14dce8ed1e7f0d5be3b41c`.
* [FOUNDRY](https://github.com/QSOLKCB/FOUNDRY/tree/366eeb755ec2dfcaad4fa8af287f48352a447064) sdk/manifest.js binds local resources and imports GLB inspection and rig admission. The catalogue records asset identities. A sprite palette needs neither mesh nor rig processing. This workshop previews built-in drawing routines and stores three colours. No imported artwork or licence assertion can enter through a project.
* [INVARIANT](https://github.com/QSOLKCB/INVARIANT/tree/60ce54228a4a35b549890439c188fd03639e8b15) INV-003, INV-007 and INV-008 and [OPT](https://github.com/QSOLKCB/OPT/tree/130eb90c1889d89bab19df27b3afd68e5f06796c) OPT-INV-001 and OPT-INC-001 informed the distinction between a complete semantic key and a revision receipt. Foundry validates before use and recomputes each admitted project. It makes no claim that caching would save time.

No new donor or asset admission. The source import graph from foundry/app.js contains the twelve Foundry JS modules and the following existing modules before bundler elimination.

```text
core/input
brawler/actions input
iron/art input levels render sim
kinetic/input levels machines physics scenery sprites
platform/levels sim
vendor/vanillajs/motion2d time weapons
```

The three vendor modules retain their original bytes, notices and licence. The graphics dependencies arise from the KINETIC sprites, wheel and IRON FRONT brush and text helpers. There is no record-store module in the graph. The historical test and donor protocol remains executable from [A2-008 qualification](A2-008-qualification.md).

## Candidate relationships and falsification

### Canonical content and deterministic lowering

Domain P is the exact admitted JSON subset. Two files are equivalent when decoding yields the same recursive values, ignoring order of object members and retaining all list positions. The projection excludes filenames, layout, browser timestamps and whitespace. It includes every field in P, even labels and palette. This can refuse equivalent gameplay under a different title. The policy makes a receipt specific to an entire authored work.

For scalar leaves the compact encoding is fixed. Recursive sorted object emission is independent of insertion order. Array emission is position by position. Induction gives identical bytes for equivalent values. Parsing those bytes recovers the admitted value under this relation. The preflight matters. Ordinary JSON parsing can replace duplicate keys with the last value or round a fractional spelling to an admitted integer. Both are rejected before normalisation.

Given fixed compiler, rules and engine code, lowering selects a table by lab, partitions ordered objects into fixed groups, uses declared defaults from the pinned implementation and performs exact unit conversions. No file lookup, editor selection, random draw or clock participates. Project hash plus compiler, rules and ordered lowered rooms bind the result. The [independent recursive encoder](../tests/foundry-schema.test.js) uses a separate byte construction and Node-compatible hashing API. Reversing every object member list preserved hashes. Reordering entities or levels, changing the ID, renaming or recolouring gave different hashes in these trials. For example, sorting two overlapping interactive devices could change which equal-distance candidate wins. Sorting arrays by ID would invalidate the contract.

As in INV-003 and INV-008, key sufficiency is conditional on including every relevant input. A compiler update retaining the same version string but changing runtime semantics would violate the assumption. We retain the source and tree separately, and assume trusted code and practical collision resistance of SHA-256. No signature, author identity or formal proof follows from a hash match.

### Transactionality and bounded restoration

Let S be the admitted project value and H the retained ordered entries with cursor. Operations clone S, apply a synchronous change, validate the entire candidate and detach it before publication. A failed operation publishes neither project nor cursor, restores the allocation counter and may change diagnostics. Nested history operations are refused. A no-op preserves the redo tail. A committed edit retires that tail and appends the immutable pair (before, after). One drag or paste of a selection is one transaction.

At the cursor immediately following that entry, undo selects before. Redo selects after. This equality is over project values, excluding selection, serial, revision, file handles, warnings and UI state. It follows from retained snapshots. Inferring a unique mathematical inverse for deletion is impossible without retaining the removed state. After 65 successive edits the earliest pair can be evicted. A fresh branch cannot redo the old future. Neither case satisfies the preconditions of the restoration statement.

The [two-stack oracle](../tests/foundry-history.test.js) tracks a scalar tuple of switch position, plate width and door source with no production encoding or edit methods for its expected values. The generator uses seeds 1 through 1,024 and a 32-bit LCG. Every 32nd sequence runs 320 commands, others run 32. It compares both history depths, revision and values on every transition. Additional cases cover duplicate/delete, branch ID allocation, room insertion, 180 consecutive compound edits, refusal after undo and exact retention of 64 pairs. The oracle's finite command set does not cover arbitrary callback code or every DOM gesture.

### Reference integrity

A room admits one local ID per entity and only edges from a load to a local switch, plate or socket. Source types have no outgoing dependency. Thus a reference resolves uniquely and a dependency path cannot contain a cycle. A compound paste creates an old-to-new mapping before writing any edge. A link to an unselected source stays external to the copied set. Deleting only a still-referenced source fails. The clipboard is cleared on room changes. Tests also try a door wired to itself, a nonexistent source, another room's source, a duplicate input and cell owner names. A future load that can act as a source would require a new scheduling contract.

For The Salt Exchange the input witness has a loaded plate and closed door at tick 151. At tick 196 the lever makes the conjunction true. The cell is in hand at 257 and in the supply socket at 353. The resulting signal powers the lock and crane. The history records the switch and transfers as commands. The engine alone admits their effects.

### Snapshot isolation and freshness

The compiler captures a canonical copy before its first asynchronous hash. Both the project and runtime templates are deeply frozen. A transport accepts a registered compiled snapshot, keeps the bound level, and works on private simulation state. The renderer consumes detached data. Mutating a view, including the array of door links, left the next state unchanged. Playing the same example in 1, 5 and 13 tick frame groups gave identical receipts. An accepted recording can be reused only against the same compiled binding, even for another room in the same project.

Verification recomputes the terminal or partial result and binds every ordered input. A rejected climb tap and idle can produce the same final Sector state but different recording receipts. This is a counterexample to using final state alone as a command identity. A receipt cannot be transferred to a changed tuning profile. A/B runs stop independently at terminal to avoid admitting subsequent commands.

The UI clears prior results on edits. Asynchronous completions must still match the owning document and revision or transport and operation generation. Even when undo restores identical bytes, the UI computes a fresh result. The old file can be verified again after exact restoration. This is the revision condition suggested by INV-007. Browser trials held back one successful file read while a subsequent import failed, blocked storage, and corrupted the newest save. A later success from an obsolete request must not replace the user's current attempt. Only an intact previous slot may be recovered. Cross-tab serialisation, protection against malicious same-origin code and crash durability of browser storage remain outside this scope.

### Reachability depends on dynamics and commands

A completion witness is a finite sequence from the actual admitted spawn. Failure of one sequence alone leaves reachability undecided. The six [routes](../scripts/foundry-routes.js) are open-loop commands. They never set positions, tick counters, ownership or outcomes. A valid underpowered configuration in [Apex Limit](../tests/foundry-adapters.test.js) also has an independent geometric bound.

For a held jump from the single floor, impulse 512 and positive gravity g, the donor motor applies gravity before movement. Upward displacement on tick i is at most max(512 − i g, 0) subunits. Take n = floor(511/g). The total rise in pixels is

```text
(512 n − g n (n + 1) / 2) / 256
```

No lift, extra platform, ladder, second airborne jump or other upward impulse exists in that room. Cutting the jump can only shorten it. The upper landing requires the player's feet to clear a 60 px rise. At gravity 8 the bound is 63 and the witness wins in 188 ticks. At gravity 16 the bound is 31. The same input ends at (228,330) against the step. The height bound rules out crossing this step for this geometry and alphabet. Both variants pass structural checks. This argument would fail in a room with a conveyor-driven launch or an accessible higher support.

Two further retained negative trials have successful alternatives. In Bridge Watch, holding the second jump from tick 418 overshoots the key and leaves the exit blocked at X 644 after 767 ticks. In Drift Chamber, walking straight after installation loses the crossing at tick 80. Jumping instead reaches the powered exit at 362. An unsuccessful last run cannot establish that either room is unwinnable.

The [VOID LANCER ledger](A2-008-flights.json) and [chamber](A2-008-research.md) remain intact. In the Master 72-tick window, cardinal precision at delay 18 leaves 1,252 endpoints and delay 19 leaves zero. At delay 21 the restricted search also fails. Eleven down-right precision steps at 11/16 px per axis and sixteen right steps yield (23.5625,7.5625) displacement and survive. Applying the old solver unchanged to gravity, jump buffering, cargo and doors would hide additional state and misstate the command alphabet. Foundry instead uses exact reconstruction, a narrow permanent-wall diagnostic and the isolated analytical case above.

The [KINETIC experiment](../scripts/kinetic-experiments.js) still exhibits quantised momentum residuals. For an incoming velocity of 9 and stationary partner in the mass 1 and 3 case, truncating the shared velocity from 2.25 to 2 yields momentum 8 and residual −1. Reversing the velocity gives +1. Editable masses are model parameters. Determinism cannot turn this approximation into a general conservation law.

### Development findings

An early viewport fit could hide the bottom of a level when the editor shrank. Resize handling now recomputes the automatic camera while preserving deliberate manual pan and zoom. A damaged-save warning initially widened a 390 px layout to 531 px. The shell now permits the grid to shrink around that message. A stale upload could compete with resumed gameplay, so generation checks guard presentation of completed reads. The [browser driver](../scripts/foundry-browser.js) exercises resizing, cancelled pointer gestures, revision changes, import races and fallback storage. These are bounded checks. Room quality and the experience of authoring with real input devices remain owner decisions.
