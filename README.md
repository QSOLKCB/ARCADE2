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

A2-000 foundation candidate: 28 pinned donor references, zero admitted code imports. No playable laboratory or release yet. See [roadmap](ROADMAP.md), [donor catalogue](DONORS.json), [excavation](docs/A2-000.md), [contracts](docs/CONTRACTS.md) and [contributor policy](AGENTS.md).

## Tooling

Bun is the default development/test runner. No npm install, external runtime dependency, CDN, mandatory server infrastructure, account or telemetry. Original Apache-2.0 work; third-party notices and terms retained individually.

```sh
bun test
```

The current tests validate the catalogue policy, not gameplay. Browser-based runtime and offline packaging are future milestones.
