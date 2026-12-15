# ARCADE2 · Generation I

**v1.0.0 release candidate** · Nine games and Arcade Foundry, playable offline. Extract the complete portable ZIP and open `labs/index.html`. From source, run `bun run serve` and open the [cabinet](http://127.0.0.1:8000/labs/).

![Generation I cabinet running from the extracted ZIP](docs/A2-010-cabinet.png)

Browse with arrows or a standard controller, press G for a guide or O for the research directory. On a phone tap the cover or its book icon. Start with the [field guide](docs/GENERATION-I.md) or [owner checklist](docs/A2-010.md).

| Want to… | Reference |
|---|---|
| Rebuild the portable ZIP and check receipts | [Qualification](docs/A2-010-qualification.md) · [Compatibility](docs/REPLAY-COMPATIBILITY.md) |
| Inspect improvements and remaining limitations | [Candidate notes](docs/RELEASE-NOTES-v1.0.0.md) · [Browser and input audit](docs/A2-010-audit.md) |
| Investigate the experiments | [Invariant dossier](docs/INVARIANT-DOSSIER.md) · [Performance observatory](docs/PERFORMANCE-OBSERVATORY.md) |
| Review the separate Games2 proposal | [Read-only assessment](docs/GAMES2-TRANSFER.md) |

**Perfect the flow. Master the mechanics.**

An independent 2D, 2.5D, isometric and RTS gameplay research laboratory by QSOL-IMC. Investigating game feel, continuous controls, movement, combat, physics, command systems, pathfinding, strategic AI and deterministic simulation. Native web technologies and VANILLAJS. Offline-first.

> The player should be fighting the game world, not the interface.

## Purpose

Reuse proven mechanisms instead of reinventing them. ARCADE2 is an experimental bridge, not a replacement engine or another production arcade collection.

| Project | Role |
|---|---|
| GAMES | Native WebGL, input and PIXEL WARFRONT RTS donor |
| ARCADE | Fixed-step arcade mechanics and 2D game feel |
| VANILLAJS | Reusable engine contracts; prefer existing modules |
| FOUNDRY | Optional asset qualification |
| ARCADE2 | Comparative playable experiments |
| Games2 | Production recipient of owner-qualified improvements |

Action games: platformers, run-and-gun, belt-scrollers, shooters, sports and arcade physics. Strategy games: original C&C, Warcraft I/II, StarCraft (1998)/Brood War-inspired mechanisms, isometric tactics and economic simulation. Historical names are inspirations only; no commercial code or assets are authorised.

## Generation I laboratories

[ARCADE FOUNDRY](docs/A2-009.md) merged in [PR #12](https://github.com/QSOLKCB/ARCADE2/pull/12) at `275dedad9e7fc9cffb994b413379ffecb424f602`. Design a SECTOR ZERO course or wire a KINETIC cargo puzzle. Each playtest freezes a compiled room and records its inputs separately from official runs.

**First build** — Open the [workbench](http://127.0.0.1:8000/foundry/), choose Apex Limit and play it with D and Space. Under Tuning, pin A, change gravity from 8 to 16 and compare the same commands. The landing is 60 pixels higher. The stronger gravity limits the jump to 31 pixels. Undo restores the original project.

![Afterlight Dispatch in the editor](docs/A2-009-gallery.png)

See the [format and adapter matrix](docs/A2-009-schema.md), [research](docs/A2-009-research.md) and [qualification](docs/A2-009-qualification.md).

[VOID LANCER](docs/A2-008.md) merged in [PR #11](https://github.com/QSOLKCB/ARCADE2/pull/11) at `b09345fe9a75fd0c220e59d86e43a9e3ebe41836`. Fly the Meridian route in one of three ships. Evade coordinated dives, recover twelve cores and break the six guardians. The Practice observatory shows formations, attack costs and a separate escape experiment.

**First sortie** — Move with WASD or the arrows and hold J to fire. The bright cockpit square is your hitbox. Hold Shift for precision. Charge K, then release through a formation. At the first guardian, break the lower relay before attacking the eye.

![Aperture Six on the Meridian route](labs/lancer.png)

See the [six-stage gallery](docs/A2-008-gallery.png), [adversary experiments](docs/A2-008-research.md) and [reproduction record](docs/A2-008-qualification.md).

[STEEL TEMPEST](docs/A2-007.md) merged in [PR #10](https://github.com/QSOLKCB/ARCADE2/pull/10) at `03a20320a1d1ae1f15dc6fdc99991fb2088c5ff0`. The controller correction in `5699281` consumes a held menu direction until neutral. Its corrected v0.7.0 portable ZIP has SHA-256 `403797cf14592375ee8536acd5651a8c9eab1d0a07a041bcff0e19d7419dfcfc`. Cross six machine districts, collapse barricades, ride freight skiffs and disable the weather engine. Compare Classic, Enhanced and Spectacle during the same run. The Impact observatory lets you resubmit an event batch and see which consumers suppress duplicates.

**First chain reaction** — Hold J as you advance with D. Watch the barrels behind the first crate ignite. Hold Space to climb to the gold core, then aim with the arrows while moving. Destroy every motor to wake the boss.

![Rakejaw on the Scrap Frontier](labs/tempest.png)

See the [six-stage gallery](docs/A2-007-gallery.png), [impact experiments](docs/A2-007-research.md) and [reproduction record](docs/A2-007-qualification.md).

[BREACH](docs/A2-006.md) merged in [PR #9](https://github.com/QSOLKCB/ARCADE2/pull/9) at `b8b3460a4d281d967c986f504699b9c6909224dc`. Restore the station clock across six decks, recover twelve crew recordings and disconnect the Warden. Compare three camera profiles in play. In the Director observatory, select **Compare next run** and restart to feed the same commands to both encounter schedules.

**First lockdown** — Start Campaign, head north from Dock 04 and watch the red rings. Hold Space to target nearby threats. Move off the warning lines, press E at the cleared relay and look for the next gold bracket on the map.

![Orison station during lockdown](labs/breach.png)

See the [field guide](docs/A2-006.md), [research and counterexamples](docs/A2-006-research.md) and [qualification record](docs/A2-006-qualification.md).

[KINETIC](docs/A2-005.md) merged in [PR #8](https://github.com/QSOLKCB/ARCADE2/pull/8) at `63385348e0d54a187e17ad5e6ce58f7904f1cc41`. Restore power across six puzzle stages, recover the blueprints, and try two bonus rooms. In Practice, rewind a jump and inspect the support and impulse readings. Race Any% or 100% Objectives with a verified local ghost.

**First puzzle** — Start Campaign. Walk right with D until the crate depresses the brass plate. Hold Space to jump over it, then climb the terraces. Press E at the lever and watch the wire to the door.

![KINETIC in the Mechanical Garden](labs/kinetic.png)

See the [qualification record](docs/A2-005-qualification.md) for replay hashes, clean-archive reproduction and outstanding hardware checks. The [research notes](docs/A2-005-research.md) cover moving contacts, custody and rounding residuals.

[STREET RECKONING](docs/A2-004.md) merged in [PR #7](https://github.com/QSOLKCB/ARCADE2/pull/7) at `8ece79e0b3fc4eb3762271f41ad5520a9176eefd`. All three fighters, Survival and the six schema 5 record slots remain available. See the [A2-004 qualification](docs/A2-004-qualification.md).

**First fight** — Pick Juno in Practice and press Escape to start. Use WASD to line up your feet with the nearest opponent. Hold J for two punches and tap K to finish. Step up or down to evade the next attack. Press E next to a loose item to take it, then E again to throw it.

![Juno on the rain-slick streets of Neon District](labs/brawler.png)

[IRON FRONT · The Resistance](docs/A2-003A.md) was merged in [PR #6](https://github.com/QSOLKCB/ARCADE2/pull/6). Its seven stages, two aim profiles and schema 4 records remain available.

The [original three-stage IRON FRONT](docs/A2-003.md) was merged in [PR #5](https://github.com/QSOLKCB/ARCADE2/pull/5). It remains playable as Classic with its schema 3 recordings and records. The accepted A2-002A timing extension remains in [SECTOR ZERO](docs/A2-002.md). All historical URLs remain available. See the [roadmap](ROADMAP.md), [donor survey](docs/A2-000.md), [catalogue](DONORS.json), [contracts](docs/CONTRACTS.md) and [contributor rules](AGENTS.md).

## Tooling

Bun is the default development/test runner. No npm install, external runtime dependency, CDN, mandatory server infrastructure, account or telemetry. Original Apache-2.0 work; third-party notices and terms retained individually.

```sh
bun test
bun run verify
bun run offline
bun run archive
bun run examples:foundry
bun run check:foundry dist/rooms/relay.json dist/rooms/relay-1-replay.json
bun run serve
```

Open the [laboratory selector](http://127.0.0.1:8000/labs/). Each game links back to it.

The optional `archive` command needs Info-ZIP. It reconstructs 72 game histories, two example projects and their six custom playtests. Extract the separate `dist/ARCADE2-1.0.0-replays.zip` and run `sha256sum -c SHA256SUMS` inside its top-level directory. No archive import is required to play.

| Direct link | Experiment |
|---|---|
| [ARCADE FOUNDRY](http://127.0.0.1:8000/foundry/) | Room editor, local project library, immutable A/B tests and custom recordings |
| [VOID LANCER](http://127.0.0.1:8000/lancer/) | Formations, telegraphs, evasive reachability, six bosses and verified races |
| [STEEL TEMPEST](http://127.0.0.1:8000/tempest/) | Destruction, event delivery, animation, audio priority, particle limits and verified races |
| [BREACH](http://127.0.0.1:8000/breach/) | Camera framing, encounter scheduling, resource pressure and director-specific records |
| [KINETIC](http://127.0.0.1:8000/kinetic/) | Environmental physics, mechanical puzzles, cell transfers, practice rewind and verified races |
| [STREET RECKONING](http://127.0.0.1:8000/brawler/index.html) | Belt movement, buffered melee, crowd control and fighter-specific records |
| [IRON FRONT · The Resistance](http://127.0.0.1:8000/resistance/index.html) | Rotary and Direct aim, rescues, armoury and three speedrun categories |
| [IRON FRONT Classic](http://127.0.0.1:8000/iron/index.html) | Independent movement, eight-way aim and held-fire cadence |
| [SECTOR ZERO](http://127.0.0.1:8000/platform/index.html) | Jump policy, route timing and local records |
| [The Flow Invariant](http://127.0.0.1:8000/) | [Legacy and Flow controls](docs/A2-001.md) on the same street |

Source modules use loopback HTTP. For file-open play, run `bun run offline` and open `dist/ARCADE2-1.0.0/labs/index.html`. With Info-ZIP installed the command also builds a portable ZIP. Extract the whole folder first. Games run locally without external requests. Browser storage can differ between file paths and origins, so export important projects and runs before moving a copy.

Generate a VOID LANCER recording with `bun scripts/lancer-route.js 100 lancer-master-meridian > flight.json`. Run `bun run experiments:lancer` for the complete reference flight matrix, equipment comparison and escape windows.

Generate an input-only STEEL TEMPEST replay with `bun scripts/tempest-route.js 100 > tempest.json`. Import it under Replay & verification. The optional `bun run stress:tempest` benchmark uses local Chrome and the driver described in the [qualification notes](docs/A2-007-qualification.md).

Run `bun run experiments:breach` for the director comparison and `bun scripts/breach-route.js 100 adaptive > breach.json` for an input-only replay. Import the file in BREACH under Replay & verification.

Run `bun run experiments:kinetic` for isolated motion and circuit observations. Run `bun scripts/kinetic-route.js 100 > objectives.json` to generate a full input-only replay for KINETIC's import control.
