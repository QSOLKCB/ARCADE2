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

[A2-003 — IRON FRONT](docs/A2-003.md) is the v0.3.0 review candidate. Fight through three handcrafted stages, break supply crates and shoot in eight directions while moving. Compare held fire across three weapons and try the Any% and 100% routes. Owner review is pending.

The accepted A2-002A speedrun extension remains part of [SECTOR ZERO](docs/A2-002.md). Both older labs keep their replay formats and URLs. See the [roadmap](ROADMAP.md), [donor survey](docs/A2-000.md), [catalogue](DONORS.json), [contracts](docs/CONTRACTS.md) and [contributor rules](AGENTS.md).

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
| [IRON FRONT](http://127.0.0.1:8000/iron/index.html) | Independent movement, eight-way aim and held-fire cadence |
| [SECTOR ZERO](http://127.0.0.1:8000/platform/index.html) | Jump policy, route timing and local records |
| [The Flow Invariant](http://127.0.0.1:8000/) | [Legacy and Flow controls](docs/A2-001.md) on the same street |

Source modules use loopback HTTP. For file-open play, run `bun run offline` and open `dist/ARCADE2-0.3.0/labs/index.html`. With Info-ZIP installed the command also builds a portable ZIP. Extract the whole folder first. Games run locally without external requests. Browser storage can differ between file paths and origins, so export important runs before moving a copy.
