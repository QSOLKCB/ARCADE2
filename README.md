# ARCADE2 — THE GAMEPLAY LABORATORY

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

## Status

[IRON FRONT · The Resistance](docs/A2-003A.md) is the A2-003A v0.3.1 review candidate. Fight through seven stages, climb into the occupied districts and decide how many keys to spend on rescues or equipment. Compare persistent Rotary aim with Direct aim. Owner review is pending.

**Try it** — Start in Practice. Hold D and F to run and fire. Tap Q to aim diagonally upward, then E to level out. Climb the first ladder with W and use R near Mira's cell. After the first stage, use arrows and Enter in the armoury or N to deploy.

The [original three-stage IRON FRONT](docs/A2-003.md) was merged in [PR #5](https://github.com/QSOLKCB/ARCADE2/pull/5). It remains playable as Classic with its schema 3 recordings and records. The accepted A2-002A timing extension remains in [SECTOR ZERO](docs/A2-002.md). All historical URLs remain available. See the [roadmap](ROADMAP.md), [donor survey](docs/A2-000.md), [catalogue](DONORS.json), [contracts](docs/CONTRACTS.md) and [contributor rules](AGENTS.md).

## Tooling

Bun is the default development/test runner. No npm install, external runtime dependency, CDN, mandatory server infrastructure, account or telemetry. Original Apache-2.0 work; third-party notices and terms retained individually.

```sh
bun test
bun run verify
bun run serve
```

Open the [laboratory selector](http://127.0.0.1:8000/labs/). Each game links back to it.

| Direct link | Experiment |
|---|---|
| [IRON FRONT · The Resistance](http://127.0.0.1:8000/resistance/index.html) | Rotary and Direct aim, rescues, armoury and three speedrun categories |
| [IRON FRONT Classic](http://127.0.0.1:8000/iron/index.html) | Independent movement, eight-way aim and held-fire cadence |
| [SECTOR ZERO](http://127.0.0.1:8000/platform/index.html) | Jump policy, route timing and local records |
| [The Flow Invariant](http://127.0.0.1:8000/) | [Legacy and Flow controls](docs/A2-001.md) on the same street |

Source modules use loopback HTTP. For file-open play, run `bun run offline` and open `dist/ARCADE2-0.3.1/labs/index.html`. With Info-ZIP installed the command also builds a portable ZIP. Extract the whole folder first. Games run locally without external requests. Browser storage can differ between file paths and origins, so export important runs before moving a copy.
