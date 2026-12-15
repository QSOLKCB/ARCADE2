# Generation I invariant dossier

## Scope and evidence

This dossier follows the implemented transitions from the A2-000 donor survey and [FLOW contracts](CONTRACTS.md) through the nine games and ARCADE FOUNDRY. The statements apply to admitted states and ordered calls under the release candidate's recorded runtime. They are scoped research observations. No new record or external repository change is proposed here.

**Source key.** Every unmarked path, symbol and source line below refers to [ARCADE2 at 275dedad9e7fc9cffb994b413379ffecb424f602](https://github.com/QSOLKCB/ARCADE2/tree/275dedad9e7fc9cffb994b413379ffecb424f602), the merged A2-009 baseline. **RC** denotes [the A2-010 implementation at bd545efc6db37642b1de78dd56b045de4e705915](https://github.com/QSOLKCB/ARCADE2/tree/bd545efc6db37642b1de78dd56b045de4e705915). Use that revision for the integrated rerun and new cabinet checks. Test names such as `flow` resolve to `tests/flow.test.js`. Paths and function names identify the reference mechanisms. The headline test count alone cannot establish these relationships.

- **Derivation** gives a conditional consequence of the stated model. It assumes that the implementation and its numerical domain match that model.
- **Tests** identify executed finite probes. Generated histories and constructed scenes isolate transitions. Only input-only routes starting at the admitted initial state witness actual completion.
- **Observations** refer to recorded game or browser runs. Where historical counts are quoted, the linked milestone record supplies their original execution context. The current [qualification record](A2-010-qualification.md) separates reproduced results from retained evidence.
- **Proof status.** No ARCADE2 claim below has a machine-checked proof. Passing a reference implementation, verifying SHA-256 or matching two runs does not confer that status.

[A2-000](A2-000.md) recorded 28 surveyed repositories. Only [the admitted closure](../vendor/PROVENANCE.json) supplies the six checked donor files. The reference mechanisms below include the fixed clock, motion and weapon kernels and the standard input reader. Byte checks establish continuity of those specific files. Dependency behaviour still needs the integration tests.

## Controls, recordings and readiness

### Continuous actions and neutral admission

**Domain and derivation.** In `core/input.js:4 Input`, let H be the OR of held masks across sources. A change latches newly true bits into pending until sampled. A press and release between ticks can therefore yield pressed without held. Holding two aliases does not create a second rising edge. In `core/sim.js:21 step`, continuous valid Flow fire, with fixed cooldown T and no interruptions, yields activations at t₀ + nT. Legacy edge fire is deliberately different. Bit latches coalesce multiple sub-tick taps on the same action.

The cabinet uses **RC** `labs/cabinet.js padAction` and the admitted reader in `vendor/games/qsol-input.js`. A linked or unarmed controller cannot select. A navigation action consumes the gesture, resets the reader and requires neutral before another admission. Direction wins over simultaneous confirmation. This statement concerns sampled standard pad state. An unsampled release cannot rearm the pad.

**Tests and reuse.** `flow` exercises alias release, held movement and fire, tap preservation, focus reset, disconnect and Legacy's one shot. **RC** `cabinet`, `standard-input` and `scripts/cabinet-browser.js` probe held directions and input boundaries. A second selection without a neutral sample falsifies admission. These gates can protect mode pickers and device handoffs. Physical controller behaviour remains an owner observation.

### Compatible movement, aiming and independent timers

**Domain and derivation.** `iron/sim.js:78 move` and `:135 fire` consume the horizontal motor input and aim octant separately. For equal admitted movement and unchanged terrain, facing the opposite way to fire need not reverse travel. In `resistance/world.js:19 aim`, direct aim can override rotary aiming. Otherwise the rotary heading changes by the clockwise edge minus the counterclockwise edge, modulo eight. `resistance/combat.js:168 fire` advances separate primary and secondary timers, spending one round or charge per accepted equipped volley.

**Tests and reuse.** `iron-sim` tests all octants and a six-tick Pulse interval through crouch and landing. `resistance-sim` and `resistance-combat` test turning on edges, ladder traversal, simultaneous timers and finishing a special cooldown before Pulse resumes. A held turn cannot supply an edge every tick. Clearing cover with a shot can change future movement, so the claim does not compare entire trajectories through destructible worlds. These observations support independent control bindings with explicit shared or separate deadlines.

### Deterministic reconstruction

**Domain and derivation.** Given a fixed engine transition F, initial state, complete rules and ordered decoded commands, equality at tick k implies equality at k+1 by applying F to equal arguments. The premise covers tuning, profile, category, explicit releases, branch order and any randomness. Wall-clock input sampled at different times need not produce those commands. See `core/sim.js:70 replay`, `platform/sim.js:147 replay`, `iron/replay.js:5 campaignRecords` and `foundry/replay.js:38 record`. Reconstruct before accepting a result. Ghost drawing and storage encoding supply no commands.

**Tests and reuse.** `flow`, `speedrun`, the engine record suites, `lancer-flight` and `foundry-replay` check partitions, malformed fields, category separation, charge release and input binding. **RC** `scripts/archive.js` and [replay compatibility](REPLAY-COMPATIBILITY.md) describe the archive. A refused climb tap and idle can yield equal terminal Sector states with different Foundry recording hashes. Historical state receipts cover their own projections. A state hash alone cannot identify every history. Use reconstruction for local records and regression comparisons, with no guarantee of authentic authorship or universal runtime equivalence.

### Cumulative timing and record eligibility

**Domain and derivation.** `core/speedrun.js:15 observe` compares the pre-step tick and level with the resulting state. One observation per step appends a cumulative tick at a level change or win and ignores a zero-tick transition. `:28 reconstruct` starts at tick zero. The same-level ghost reads a trace entry by tick. `platform/speedrun.js:15 eligible` requires an official victory and checks the secret count for Objectives. Schema 2's verifier takes the category separately.

**Tests and reuse.** `speedrun` reconstructs Any% and Objectives, rejects trailing commands and missing secrets, and checks the original storage keys, ties and blocked storage. The split observer assumes a single caller per advancing step. Reusing the same old pre-step tick in a second call could duplicate a split. The observation protocol supports timing displays only when coupled with a separate eligibility check.

### Temporal and semantic readiness

**Domain and observation.** `breach/world.js:122 interact` needs an admitted Use edge and a nearby eligible relay whose cost check succeeds on that tick. A denied edge is consumed. Vents separately require 45 consecutive qualifying hold ticks. Schedule time alone is insufficient. In [BREACH's paired experiment](A2-006-research.md), 11,370 authored commands clear A at tick 208 on both profiles. At 451, H's budget differs, 5 versus 6. Authored clears H at 617 and admits Use at 618. Adaptive denies that edge, clears H at 996 and retains a pending relay at sample end.

**Tests and reuse.** `scripts/breach-experiments.js`, `breach-economy` and `breach-director` test denial, held input through clearance and fresh presses. Profile-aware histories win both ways. This counterexample rejects cross-profile timing portability. A pilot or UI automation should observe the relevant readiness predicate before issuing an edge. It cannot infer progress from elapsed time alone.

## Contact, ownership and transfers

### Ordinary single-hit settlement

**Domain and derivation.** `brawler/combat.js:291 settle` owns a victim map per attack instance. For serial eligible observations of a target, the first writes its identity before settlement. Every subsequent observation during that ordinary attack fails the membership test. Admission includes guarded contacts. Invulnerable and down targets fail before insertion. A different attack or target is a new pair. `tempest/combat.js:59 damage` also checks live targets and consumes an ordinary projectile's target slot.

**Tests and reuse.** `brawler-combat` compares sustained overlap with independent simultaneous trades. `brawler-adversarial` checks 1,024 histories. `tempest-impact` exercises overlapping bursts and destructible cover. Recreating the ledger per draw would admit repeated rewards. Preserve instance identity across observations when implementing contact rewards. This model does not specify persistent support forces.

### Explicit multi-hit cadence

**Domain and derivation.** Successive admissions to the same attack and target require age difference at least c on the owning clock. Recording the last admission or setting next = now + c enforces the bound. `brawler/moves.js:26` and `brawler/combat.js:291` use six active-world ticks for Special and five for Flurry. Hitstop can advance input history without advancing combat time. `tempest/combat.js:59` uses eight simulation ticks for Halo. `lancer/combat.js:98 hit` uses six for Rail, including blocked contacts.

**Tests and reuse.** `brawler-adversarial`, `tempest-adversarial` and `lancer-flight` exercise repeated observations, cadence boundaries, guard and separate targets. Ordinary Lance spends once per target. A hit at c−1 falsifies the bound. A hit exactly at c still requires a live eligible overlap. This is useful for sustained effects with a per-target interval.

### Object custody

**Domain and derivation.** Each KINETIC cell has one owner in the world, hand or a compatible socket. A hand and each socket have unit capacity. `kinetic/machines.js:33 nearby` selects a legal transition and `:62 operate` assigns the new owner once. Refused requests cannot move a cell. Ownership is a mapping over stable identities. Two items can exchange locations without changing the aggregate count.

**Tests and reuse.** `kinetic-conservation` independently enumerates 13 arrangements of two distinguishable cells and five requests each, including repeated observations. It finds 28 admissions and 37 refusals. `brawler-combat` tests disarm, thrown props and final durability. Double-booking a socket or retaining a second hand copy violates custody. The mapping can audit equipment or cargo within a scene. Snapshot restoration starts from recorded custody.

### Closed resource transfers

**Domain and derivation.** For an admitted amount q, debiting q and crediting q changes the closed sum by zero. In `kinetic/machines.js:17 balances`, world + hand + socket charge counts the item in transit. In `breach/world.js:31–87` and `:122 interact`, account separately for generated stock, world packets, carried units, spending and retirement. A working stock balance can change when the boundary has a source or sink.

**Tests and reuse.** `kinetic-conservation` shows that omitting a carried unit loses one from the observed total. `breach-economy` checks full-capacity refusal, simultaneous credit and spend, consumption and untouched deck packets. A repeated transfer might still balance. Pair a ledger with identity checks for shops and supply systems. The sum says nothing about momentum or eligibility.

### Support-relative displacement

**Domain and derivation.** For a rigid carry with no relative movement, detachment or obstruction, body position = support position + fixed offset. Subtract successive positions to obtain Δbody − Δsupport = 0. Use the accepted translation in `kinetic/physics.js:27 contacts` and `:70 drive`. A motor request can be vetoed.

**Tests and reuse.** `kinetic-motion` and `scripts/kinetic-experiments.js` compare a (48,0) deck stroke against standing, belted and jumping bodies. Their residuals are (0,0), (56,0) and (0,−213) in subunits. Seams, stacks, ceilings and a descending body contacted mid-stroke test the boundary. Starting grounded alone is insufficient. A carry diagnostic can flag drift only during an admitted rigid interval.

### Quantised momentum residuals

**Domain and derivation.** In `kinetic/physics.js:17 impact`, integer masses are 1–16 and velocities have magnitude at most 512 subunits per tick. For the isolated horizontal perfectly inelastic pair, write P = m₁u₁ + m₂u₂ and M = m₁ + m₂. The ideal common velocity P/M preserves P. Integer truncation toward zero gives residual M trunc(P/M) − P, the negative signed remainder, with magnitude below M.

**Tests and reuse.** The independent BigInt oracle in `kinetic-conservation` and [experiment record](A2-005-research.md) found 4,712 divisible and **16,024 inexact** pairs among 20,736. For masses 1 and 3 with the second body still, speeds 8, 9 and −9 produce residuals 0, −1 and +1. At 9 the ideal final kinetic energy is 10.125 and the quantised value 8. Use this residual as a rounding audit. Motors, external constraints, friction and whole-tick clamping are outside the derivation.

## Encounters, effects and adversaries

### Reservation and settlement bounds

**Domain and derivation.** For one activated BREACH encounter let B be the frozen sum of its initial token costs. In `breach/director.js:83 reserve`, `:99 admit`, `:118 account` and `:177 resolve`, pending + reserved + active + spent = B at settled boundaries. Reserving moves a token, due-time obstruction returns it, successful admission moves it to the live set and death accounts for its cost. Nonnegative costs bound simultaneous pressure by B. Completion requires spent = B and a fresh settlement flag.

In `lancer/patterns.js:27 reserve` and `:99 reconcile`, a separate bound sums weighted claims for warnings and attacks with remaining hazards. A Dart or Wave costs one and other patterns cost two. Rejecting an over-budget bid and retiring exhausted claims preserves the cap. No lifetime sum of released hazards is conserved.

**Tests and reuse.** Each of `breach-adversarial` and `lancer-adversarial` runs 1,024 paired trials. BREACH rechecks blocked pads at expiry. Seed 34 retains a stationary-player denial regression. Lancer includes warning cancellation and fatal-tick reconciliation. If a warning were free until discharge, the next bid could overbook. Such budgets are useful for scheduling, with no guarantee of liveness under permanent obstruction or of subjective fairness.

### Presentation noninterference

**Domain and derivation.** In `breach/sim.js:75 snapshot`, `breach/camera.js`, `tempest/sim.js:83 snapshot` and `lancer/sim.js:130 snapshot`, presentation consumes views outside the transition F. For identical admitted commands, replacing observations preserves the input to the next F if observers cannot write simulation state. A different set of actual input samples, e.g. after a slow frame, breaks the premise. A viewport-derived spawn decision would falsify isolation.

**Tests and reuse.** `breach-camera`, `tempest-render`, `lancer-render`, their recording tests and [A2-007's browser controls](A2-007-qualification.md) vary framing, repeated draws, animation, audio and resource availability. Historically the 9,684-tick Tempest Objectives run with **zero slots omitted 83,545 particles**, retaining the same receipt as Classic, Enhanced and Spectacle. **RC** `scripts/performance-browser.js` separately compares full Spectacle runs to Bun with live audio. This permits visual accessibility settings to share compatible records. Neither observation establishes pixel or audio identity.

### Event fan-out

**Domain and derivation.** A simulation instance owns one ordered stream. `tempest/events.js:9 emit` advances the event number even when the per-tick 512-event buffer is full. For one retained event the visual, camera, animation and audio observers in `tempest/observer.js:12 createObserver` can each respond. The sum of those observations can exceed one while the count of authoritative settlements stays fixed. An output omission cannot cancel a confirmed hit.

**Tests and reuse.** `tempest-impact` saturates a batch, while `tempest-adversarial` compares two schedules against a separate journal. The [historical stress pass](A2-007-qualification.md) recorded 5,018 admissions for each of four consumers and 114 suppressed repeats per consumer. Counting every effect as fresh damage would multiply settlement. Use shared observations for HUD, effects and sound. Delivery to every consumer is optional.

### Consumer-local duplicate suppression

**Domain and derivation.** `tempest/events.js:22 createDelivery` keeps a high-water mark L per consumer within a run. Only positive safe IDs greater than L are admitted. L advances **before** the callback, so re-entry cannot accept that ID again. A new simulation or replay transport resets the delivery lifetime. Persistent effects can still be painted many times.

**Tests and reuse.** `tempest-impact` probes nested callbacks, stale batches, gaps and separate consumers. Sequence 1, 3, 2 suppresses 2 even on its first observation. Thus the method supplies at-most-once delivery for an ordered stream with final gaps. Reordered reliable delivery would need different bookkeeping. The cursor can suppress duplicate one-shot sounds across repeated draws.

### Formation-relative geometry

**Domain and derivation.** During a rigid interval, upper-left positions in `lancer/formation.js:35 offset` and `:102 march` satisfy pᵢ = A + uᵢ. For two surviving identities with fixed slot offsets and no individual displacement or clipping, pᵢ − pⱼ = uᵢ − uⱼ. Removing another member leaves those offsets unchanged. `:80 join` gives a replacement its own identity, and `:93 regroup` retires empty formations.

**Tests and reuse.** `lancer-flight` removes and replaces members, rotates a circle and separates then reunites a split formation. `lancer-adversarial` checks motion journals. Changes in relative position during pursuit disprove unconditional rigidity. Interpolated quantised rotations need not preserve exact lengths. Fixed-offset segments are useful for reconstruction and formation overlays within this domain only.

### Projectile retirement and phase ownership

**Domain and derivation.** In `lancer/combat.js:98 hit`, `:133 travel` and `:187 settle`, only live projectile identities enter the next tick. The final travel segment can settle before life is decremented. Contact consumption, expiry, exit and explicit purge retire a projectile. The canonical token cannot damage later because it leaves the live list and the damage path rejects retired tokens. A single activation can issue several distinct tokens.

`lancer/combat.js:63 switchPhase` clamps damage to the current core threshold via `hit` and advances the phase once. Pending warnings, previously released hazards and stage purges have distinct lifetimes under `lancer/patterns.js:107 schedule`. A dead emitter cannot start a new discharge. Launched hazards survive ordinary owner death until retirement or a stage purge.

**Tests and reuse.** `lancer-flight` checks grazing and opposing sweeps, interruption, an emitter destroyed during warning and simultaneous phase observations. `lancer-adversarial` accounts for active and retired tokens. Recycling an ID while a claim remains or passing an untracked stale clone would invalidate the model. Use ownership journals to audit lifetime counters and phase rewards.

### Conditional evasive reachability

**Domain and derivation.** In the isolated Master chamber in `lancer/reach.js:9 experiment`, start at (96,135), take idle or unit cardinal precision moves after the declared delay, allow 48 warning ticks and 24 hazard ticks. The first frontier is the reachable Manhattan ball during warning. Each later frontier contains in-bounds successors whose swept step misses both hazards. A position represents a complete evasive state only because these future transitions depend on that position and the common tick. A nonempty terminal set witnesses at least one history.

**Tests and reuse.** `lancer-reach` independently enumerates cells and replays witnesses. [VOID LANCER's ledger](A2-008-flights.json) preserves 1,252 endpoints at delay 18 and zero at 19. Delay 21 also fails for that alphabet. Eleven down-right precision steps at 11/16 pixel per axis plus sixteen right steps give (23.5625,7.5625) displacement and survive with diagonals. The negative result cannot transfer to another alphabet. Use the chamber to compare warning windows. It omits live combat, gravity and human response uncertainty.

## Creative tooling

### Transactional editing and bounded restoration

**Domain and derivation.** `foundry/history.js:14 History` clones the current admitted project, applies a synchronous draft change, validates and freezes the result before publishing. A real change creates one before/after pair and retires the redo suffix. Undo restores the previous project projection, redo the subsequent one. A rejected edit leaves content and cursor history unchanged. Diagnostics can change on refusal. Revisions advance on restoration. Only 64 retained entries can be undone.

**Tests and reuse.** `foundry-history` compares 1,024 generated histories against two independent stacks, including over-depth branches. Compound wiring, clipboard remapping, room deletion, nested edits, exceptions and invalid drafts exercise reference preservation and refusal. An undo followed by a successful new change cannot recover the abandoned redo. This is snapshot restoration for bounded authoring, without a mathematical inverse for arbitrary operations or rollback of external side effects.

### Deterministic compilation and reference integrity

**Domain and derivation.** `foundry/schema.js:88 checkRoom` resolves each wire to a compatible room-local plate, switch or socket. `foundry/data.js:54 canonical` sorts object keys at every depth after strict admission. Array order, IDs, names, units, tuning and appearance remain meaningful. `foundry/schema.js:166 compile` captures a frozen revision before either asynchronous digest. For identical admitted values, lowering code and compiler inputs, `foundry/adapters.js:70 lower` emits equal ordered levels. SHA-256 over UTF-8 canonical JSON binds the project and then the body containing compiler, project hash, rules and levels. Comparing digests assumes collision resistance and correct encoding.

**Tests and reuse.** `foundry-schema` changes member order, entity order, tuning and identity, rejects duplicate decoded keys and invalid links, and mutates the source during hashing. `scripts/foundry-routes.js` rebuilds both projects and six example wins. The [room ledger](A2-009-rooms.json) anchors comparisons. A dangling input or equal digest attributed to a changed compiler without updating its identity would undermine cache safety. Reuse compiled levels only with complete identity and admitted dependencies. Compilation alone cannot establish a playable route.

### Playtest snapshot isolation

**Domain and derivation.** A session starts from a registered frozen compilation and explicit room in **RC** `foundry/transport.js:19 Transport`. Its private state and recorded inputs evolve independently of later editor changes. `foundry/replay.js:9 binding` records project, compiler, compiled hash, rules, room ID and index. Verification reconstructs before registering the recording. Replacing an editor project does not adopt a new configuration into a running session.

**Tests and reuse.** `foundry-replay` edits a spawn after starting each adapter, verifies the original replay against the original compilation, then rejects the changed compilation, a plain clone, another room and official PB admission. Frame partitions and paused input are also checked. Use this isolation for immutable A/B trials. No compatibility is inferred for arbitrary data clones or other engines.

### Qualification freshness

**Domain and derivation.** **RC** `foundry/app.js refresh` captures the editor object and revision, clears prior results and publishes asynchronous compilation only while both identities remain current. The import checks also require a current operation generation. A project restored by undo can have the same bytes while a request from its earlier revision is stale. A revision number alone can recur in another document.

**Tests and reuse.** `foundry-history` and `foundry-replay` exercise revision changes, fresh A/B bindings and changed-content refusal. `scripts/foundry-browser.js` races file reads against a newer operation and checks stale replay refusal. These tests sample specific interleavings. A late successful result replacing a newer active session would falsify freshness. Apply the same discipline to build receipts, identifying the exact tested head separately from a merge tree and from a Git archive hash.

### Reachability under authored tuning

**Domain and derivation.** In the [isolated Foundry gravity experiment](A2-009-research.md), Sector's single launch has impulse 512, 256 subunits per pixel, constant positive gravity g, one floor and no auxiliary lift, ladder, launch or extra jump. The motor applies gravity before displacement. Summing the positive terms 512 − ig gives at most (512n − gn(n+1)/2)/256 pixels with n = floor(511/g). See `vendor/vanillajs/motion2d.js stepBody2D`, `platform/sim.js:77 step` and `foundry/replay.js:63 compare`.

**Tests and reuse.** `foundry-adapters` and `foundry-replay` exercise the rooms and tuning. Both variants satisfy structural checks. The 60-pixel step lies below the 63-pixel bound at gravity 8, and ordinary inputs win in 188 ticks. At gravity 16 the bound is 31. The same commands end at (228,330). The height bound excludes this crossing under these assumptions. A failed recording alone would leave other histories undecided. Use the analytic screen only for geometries satisfying the premise. Additional upward forces invalidate it.

## Read-only correspondence review

Inspected the local [INVARIANT records at 60ce54228a4a35b549890439c188fd03639e8b15](https://github.com/QSOLKCB/INVARIANT/tree/60ce54228a4a35b549890439c188fd03639e8b15/invariants) and [OPT catalogue at 130eb90c1889d89bab19df27b3afd68e5f06796c](https://github.com/QSOLKCB/OPT/blob/130eb90c1889d89bab19df27b3afd68e5f06796c/CATALOG.md). The following links are conceptual comparisons. Each external record retains its own status, hypotheses and evidence limits.

| Existing record | Correspondence and boundary |
|---|---|
| INV-013, Input Representation Equivalence | Relevant after controls have produced equal logical commands. Physical devices need separate lifecycle evidence. |
| INV-015, The Single-Hit Invariant | Serial admission for exact attack and target identities. Timed hits need a deadline. Consumer cursors additionally require ordered IDs and final gaps. |
| INV-012, The Commodity Transfer Invariant | Applies to balanced closed debits and credits. Custody, destruction and a pressure cap each require more than a sum. |
| INV-014, Coordinate Frame Representation Equivalence | Relates coordinate descriptions. Rigid offset cancellation is narrower and gives no general theorem for collision, rotation or pursuit. |
| INV-003 and INV-008 | Cross-call deterministic reuse and semantic test identity motivate complete compiler inputs and recording domains. A digest cannot repair an incomplete key. |
| INV-007, The Review Freshness Invariant | Related exact revision check. Foundry additionally scopes the result to a document and asynchronous request. |
| OPT-ID-001, OPT-INC-001 and OPT-TRUST-001 | Define equivalence, bind successful work to complete inputs and distinguish integrity from producer trust before reusing compiled or verified work. |
| OPT-FAN-001 and OPT-APPROX-001 | One materialised event may have independent observers. Cosmetic degradation has an explicit capacity boundary. Gameplay outcomes have no permitted approximation here. |
| OPT-INV-001 and OPT-INV-003 | Equivalent-state reuse and symmetry reconstruction motivate asking which fields can be reconstructed. OPT's separate integer symmetry model cannot establish game formation behaviour or a speedup. |

No exact catalogue conclusion was inferred for human reaction, fun, delayed readiness, general solvability or target performance. No new identifiers were allocated. The [performance measurements](PERFORMANCE-OBSERVATORY.md) keep operation limits separate from observed time.
