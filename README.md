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

A2-002 SECTOR ZERO platforming candidate, alongside the preserved A2-001 playable Flow laboratory. Includes local replay-verified Any% / 100% objective speedruns, splits and optional PB ghost. See [A2-002](docs/A2-002.md). A2-000 donor survey preserved. See [A2-001](docs/A2-001.md), [roadmap](ROADMAP.md), [donor catalogue](DONORS.json), [contracts](docs/CONTRACTS.md) and [contributor policy](AGENTS.md).

## Tooling

Bun is the default development/test runner. No npm install, external runtime dependency, CDN, mandatory server infrastructure, account or telemetry. Original Apache-2.0 work; third-party notices and terms retained individually.

```sh
bun test
```

Run the local laboratory with `bun run verify` then `bun run serve`. Open http://127.0.0.1:8000/ for Flow, or http://127.0.0.1:8000/platform/index.html for SECTOR ZERO. No external runtime requests; local HTTP is required. The candidate includes gameplay and replay tests; owner review and hosted offline packaging remain open.
