# ARCADE2 · Generation I

**[Play ARCADE2](https://qsolkcb.github.io/ARCADE2/)** · [Open Arcade Foundry](https://qsolkcb.github.io/ARCADE2/play/foundry/index.html) · [v1.0.0 — The Arcade Standard](https://github.com/QSOLKCB/ARCADE2/releases/tag/v1.0.0) · [Field guide](docs/GENERATION-I.md)

Nine original games and a room editor from QSOL-IMC. Play in your browser without an account or installation, or [build an offline copy](#play-offline).

[![Open the ARCADE2 cabinet showing all nine games and Arcade Foundry](docs/A2-010-cabinet.png)](https://qsolkcb.github.io/ARCADE2/)

## Choose a game

Use the arrow keys to browse, **Enter** to play, **G** for the selected game's guide and **O** for the research directory. On a controller, browse with the D-pad or left stick and press **A** to open. On a touchscreen, tap a cover to play or its book icon for the guide.

| Play now | What to try |
|---|---|
| [Void Lancer](https://qsolkcb.github.io/ARCADE2/play/lancer/index.html) | Fly one of three ships through six sectors and recover twelve cores. |
| [Steel Tempest](https://qsolkcb.github.io/ARCADE2/play/tempest/index.html) | Chain explosions through six machine districts and shut down the weather engine. |
| [Street Reckoning](https://qsolkcb.github.io/ARCADE2/play/brawler/index.html) | Pick a fighter and recover twelve tapes across six districts. |
| [Kinetic](https://qsolkcb.github.io/ARCADE2/play/kinetic/index.html) | Move cargo, operate machinery and rewind a tricky jump in Practice. |
| [Breach](https://qsolkcb.github.io/ARCADE2/play/breach/index.html) | Restore power across six decks and compare two ways of scheduling encounters. |
| [Iron Front · The Resistance](https://qsolkcb.github.io/ARCADE2/play/resistance/index.html) | Rescue the crew across seven stages and try Rotary or Direct aim. |
| [Iron Front Classic](https://qsolkcb.github.io/ARCADE2/play/iron/index.html) | Aim in eight directions while moving and hunt for hidden caches. |
| [Sector Zero](https://qsolkcb.github.io/ARCADE2/play/platform/index.html) | Collect the keycards, ride the lifts and race your best time. |
| [The Flow Invariant](https://qsolkcb.github.io/ARCADE2/play/index.html) | Try the same street with Legacy and Flow controls. |

**[Arcade Foundry](https://qsolkcb.github.io/ARCADE2/play/foundry/index.html)** lets you build a Sector Zero course or a Kinetic puzzle. Open **Apex Limit**, pin the original settings under **Tuning**, then change gravity and replay the same inputs to see where the jump lands. A keyboard and pointer work best in the editor.

## Play offline

Get the [v1.0.0 source](https://github.com/QSOLKCB/ARCADE2/tree/v1.0.0) and open a terminal in the folder containing `package.json`. Build the offline copy with Bun 1.4.5.

```sh
bun run offline
```

Open `dist/ARCADE2-1.0.0/labs/index.html` in your browser. Keep the folder together. You can now play without Bun, a server or an internet connection.

If Info-ZIP is installed, the same command also creates `dist/ARCADE2-1.0.0.zip`. Extract it in full before playing. GitHub's source ZIP needs the build step above.

**Keep your saves.** The hosted cabinet and local files can use separate browser storage. Export important projects and recordings before switching copies or clearing browser data.

## Gameplay research

**Perfect the flow. Master the mechanics. Discover the invariants.**

ARCADE2 is QSOL-IMC’s laboratory for game feel and deterministic simulation. The games use native HTML, CSS and JavaScript with a fixed 60 Hz simulation. Record a run, change one setting and compare what happens under the same inputs. For example, Steel Tempest lets you replay one run with Classic, Enhanced and Spectacle effects.

| Explore | Reference |
|---|---|
| Reproduce the build and check recording formats | [Qualification and SHA-256 hashes](docs/A2-010-qualification.md) · [Replay compatibility](docs/REPLAY-COMPATIBILITY.md) |
| Review the release and known limitations | [Release notes](https://github.com/QSOLKCB/ARCADE2/releases/tag/v1.0.0) · [Technical notes](docs/RELEASE-NOTES-v1.0.0.md) · [Browser and input audit](docs/A2-010-audit.md) · [Owner checklist](docs/A2-010.md) |
| Investigate the experiments | [Invariant dossier](docs/INVARIANT-DOSSIER.md) · [Performance observatory](docs/PERFORMANCE-OBSERVATORY.md) |
| Trace the source of reused code | [Donor survey](docs/A2-000.md) · [Catalogue](DONORS.json) · [Contracts](docs/CONTRACTS.md) |
| Follow future work | [Roadmap](ROADMAP.md) · [Games2 assessment](docs/GAMES2-TRANSFER.md) · [Contributor rules](AGENTS.md) |

The lab builds on GAMES input handling, ARCADE’s fixed-step approach and VANILLAJS modules. FOUNDRY supports asset checks. The roadmap covers future strategy experiments, and any transfer to Games2 requires separate owner approval.

<details>
<summary>Generation I play tips, galleries and development history</summary>

[ARCADE FOUNDRY](docs/A2-009.md) merged in [PR #12](https://github.com/QSOLKCB/ARCADE2/pull/12) at `275dedad9e7fc9cffb994b413379ffecb424f602`. Design a SECTOR ZERO course or wire a KINETIC cargo puzzle. Each playtest freezes a compiled room and records its inputs separately from official runs.

**First build** — Open the [workbench](https://qsolkcb.github.io/ARCADE2/play/foundry/index.html), choose Apex Limit and play it with D and Space. Under Tuning, pin A, change gravity from 8 to 16 and compare the same commands. The landing is 60 pixels higher. The stronger gravity limits the jump to 31 pixels. Undo restores the original project.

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

The [original three-stage IRON FRONT](docs/A2-003.md) was merged in [PR #5](https://github.com/QSOLKCB/ARCADE2/pull/5). It remains playable as Classic with its schema 3 recordings and records. See [SECTOR ZERO](docs/A2-002.md) for jump timing and verified races, and [The Flow Invariant](docs/A2-001.md) for the original control comparison.

</details>

## Run from source

Use Bun 1.4.5. No package installation is required.

```sh
bun test
bun run verify
bun run serve
```

Open the [local cabinet](http://127.0.0.1:8000/labs/) while the server is running. The server root opens The Flow Invariant.

The [GitHub Pages workflow](.github/workflows/ci.yml) tests the games, verifies the vendor files and builds the portable copy. Pull requests check the build. Successful pushes to `main` publish the cabinet at [qsolkcb.github.io/ARCADE2/](https://qsolkcb.github.io/ARCADE2/).

### Replays and experiments

```sh
bun run archive
bun run examples:foundry
bun run check:foundry dist/rooms/relay.json dist/rooms/relay-1-replay.json
```

The optional `archive` command needs Info-ZIP. It reconstructs 72 game histories, two example projects and their six custom playtests. Extract the separate `dist/ARCADE2-1.0.0-replays.zip` and run `sha256sum -c SHA256SUMS` inside its top-level directory. No archive import is required to play.

Generate a VOID LANCER recording with `bun scripts/lancer-route.js 100 lancer-master-meridian > flight.json`. Run `bun run experiments:lancer` for the complete reference flight matrix, equipment comparison and escape windows.

Generate an input-only STEEL TEMPEST replay with `bun scripts/tempest-route.js 100 > tempest.json`. Import it under Replay & verification. The optional `bun run stress:tempest` benchmark uses local Chrome and the driver described in the [qualification notes](docs/A2-007-qualification.md).

Run `bun run experiments:breach` for the director comparison and `bun scripts/breach-route.js 100 adaptive > breach.json` for an input-only replay. Import the file in BREACH under Replay & verification.

Run `bun run experiments:kinetic` for isolated motion and circuit observations. Run `bun scripts/kinetic-route.js 100 > objectives.json` to generate a full input-only replay for KINETIC's import control.

## Licence

QSOL-IMC’s original work is licensed under [Apache 2.0](LICENSE). The [notices](NOTICE) and [vendor provenance](vendor/PROVENANCE.json) identify the reused GAMES and VANILLAJS files and their licences.
