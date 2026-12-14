# A2-004.0 · Before the first punch

The branch starts at `73e5d8ba62fcf5a26a5364ec6d0000d6c77c32e1`. Its second parent is `cb7871e9a60c044639eb71479daffdbabf6d4d1c`. Both point at tree `c3cbe0a0a9a8fee65ba28b050c0a525591970005`. Remote main matched at preflight. See the [previous qualification](A2-003A-qualification.md) for the expected historical receipts.

## Design questions

In [PlayStation's interview with the Streets of Rage 4 developers](https://blog.playstation.com/2020/04/30/streets-of-rage-4-how-three-studios-revived-a-legendary-series/), Jordi Asensio describes the pressure created by complementary opponents in the second game. Cyrille Lagarigue connects pacing with when and how enemies enter. [Capcom's Final Fight interview](https://game.capcom.com/cfn/sfv/column/132673?lang=en) discusses enemy reactions as a design problem in their own right. These suggest experiments for a new cast.

* Can a player read a crowd while tracking one dangerous attack? Let flanking, blocking and positioning overlap. Give only one opponent the right to wind up and strike. Let the player see that commitment and leave its lane.
* Can an ordinary hit set up a choice? Keep a first punch close enough to link, let a kick buy space and let a launcher create an aerial opportunity. Allow steering through these transitions. Compare a held basic action with a timed follow-up. Watch the effect on recovery and exposure.
* Does the same attack communicate a block, an interruption and a knockdown differently? Compare pose, sound, freeze duration, displacement and the time before control returns. Repeat with camera shake and flashes disabled.
* Does a detour change a fight? Place objectives on both edges of the belt. Let players draw a pursuit across a timed hazard, take cover behind a destructible prop or bring a recovered item to the next engagement.

These are design hypotheses for owner play, independent of whether the input schedules clear the campaign. No reference graphics, levels, tunes, recordings, frame data or commercial code were used.

## Mechanism comparison

Reviewed [AGENTS](../AGENTS.md), [roadmap](../ROADMAP.md), [catalogue](../DONORS.json), [contracts](CONTRACTS.md), prior laboratory notes, implementation, browser fixtures and [admission receipts](../vendor/PROVENANCE.json). No new donor admission. The six files under verification retain their source blobs, notices and modifications as recorded. The catalogue and vendor pins serve different purposes.

| Need | Inspected exports and closure | Decision |
|---|---|---|
| Clock and motion | Vendored VANILLAJS `FixedClock`, `stepBody2D`, `direction2D` have no module imports. The platform motor uses Y for elevation. The shmup profile permits two independent axes with impulses. SECTOR ZERO exposes `overlap` and `sweep`. | Reuse fixed time, integer planar movement and box contacts. Keep belt depth and jump height independent. |
| Input | GAMES `shared/qsol-input.js` at `7e0a9019d07b491cffc9b698fa51acdb843c49cc` matched the vendored standard pad reader byte for byte. Its global API exposes `GamepadReader` and `BUTTON`. ARCADE2 `Input` merges sources and latches edges. IRON FRONT adds touch, remapping and the shared `play` session. | Keep the lifecycle, add a brawler action map. VANILLAJS `Actions` and `FlightGamepad` pull math and lack this lab's full input contract. |
| Melee | Local VANILLAJS `combat2d` is a leaf. `defineAttack2D` accepts a closed set of timing and hit fields. `stepCombat2D` uses cardinal XY boxes, one victim list and immutable worlds. `collision` pulls math. Vendored `WeaponTimer` discards cooldown requests. | Need separate elevation, typed cancels, explicit expirations, per-target hit intervals, grabs, transferable ownership and reservations. Keep these policies in the lab. |
| Existing brawlers | ARCADE `f29b780734a50171d55ae2f770930db8a487b31c`, `js/games/brawl.js` and `ninja.js` bind cabinet classes to Arcade globals, game base, drawing, sound and input. They use elapsed seconds, depth and windups. | Study readable depth, pacing and poise. No standalone attack or recording contract to reuse. |
| Audio and pixel drawing | VANILLAJS `createSound2D` renders PCM. ARCADE uses the cabinet audio engine. ARCADE2 has Web Audio `envelope`, pixel primitives and a glyph renderer. | Compose an original score and poses over existing local helpers. |
| Records | VANILLAJS `sealIntegerReplay` and `verifyIntegerReplay` depend on integer-engine, integer-physics and integer-math with a different command and checksum model. ARCADE2 `campaignRecords` already uses `reconstruct` and `recordStore` from `core/speedrun.js`. | Reuse reconstruction, SHA-256 receipts, observation, splits, storage and stage-scoped ghosts. Give this lab its own schema, rules and namespace. |

The local VANILLAJS comparison used `75c5ffce268632195692489bbb218eb71b8dd4dc`. The catalogue commit was absent from the sibling checkout. Only the existing vendored leaves at `a44fba969df9af058d778e92fea87824ffb574f8` were eligible for reuse. No file from another checkout enters the distribution.
