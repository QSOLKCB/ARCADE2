# Generation I browser and input audit

The comparison starts at merge `275dedad9e7fc9cffb994b413379ffecb424f602`. This audit covers the pages reached through the cabinet. The release qualification record identifies the exact candidate and the separate cabinet and startup runs. No simulation or replay word layout changed in these fixes.

## Findings from the ten entries

Chrome 158.0.8127.107 rendered the ten original URLs. Initial screenshots and layout probes covered desktop, narrow portrait and short landscape views. In the candidate, every page has an explicit **← Arcade cabinet** link to the historical selector. The editor also keeps its header logo link.

| Entry | Observation and action |
| --- | --- |
| THE FLOW INVARIANT | On a 320 × 568 viewport the first touch button started at y=627. Reflowed the header, put the seven-drone objective first, moved replay controls next to the profile and gave touch actions a dedicated grid. The first button now starts at y=364. Added fullscreen, including touch and pause. |
| SECTOR ZERO | The speedrun panel pushed Start to y=709 and touch to y=814 at 320 × 568. It now follows the game controls, with Start at y=356 and touch at y=408. Added fullscreen. Kept keycard objective, jumps and local timing. |
| IRON FRONT Classic | The start screen shows the east-exit objective and campaign HUD. Kept its aim stick, independent fire and keyboard mapping. Removed a controller replacement leak. |
| THE RESISTANCE | Hiding the line break on narrow screens joined two words in the rescue instructions. Added a separating space. Kept the field radio and rotary controls. Fixed the same controller leak. |
| STREET RECKONING | Kept character selection, radio prompts, eight combat buttons and the narrow landscape control layout. Preserved spacing when the introduction wraps. Reused its pending-edge contract for the older titles. |
| KINETIC | Kept the goal, moving puzzle, blueprint counter, contextual prompts and mode-specific assistance controls. Preserved spacing in both introductory goals. |
| BREACH | The first room displays the relay prompt, map and director controls. Kept its independent camera and reduced-impact defaults. |
| STEEL TEMPEST | Kept the stage objective and boss ribbon, aim control and impact selector. Tested simultaneous direction and confirmation plus a direction reversal without neutral. |
| VOID LANCER | Kept spacecraft, difficulty, attack warnings, charge control and observatory restrictions. Repeated the combined direction and confirmation probe. |
| ARCADE FOUNDRY | The original explicit return link lived inside Help, hidden on small screens. Added a persistent footer link. Fixed native Pause keyboard activation and revoked pending replay imports on focus loss. |

The two earliest games now refocus the play surface after sound or ghost control changes where available. A hidden page cannot start either game. The new fullscreen controls follow browser support. On short landscape screens the page may still require scrolling to enter fullscreen. A successful centre hit test alone says little about thumb comfort or the legibility of a scaled sprite.

## Input evidence and retained failures

* In the four earliest games a standard controller A supplied South, then a replacement B arrived before the next simulation tick. The next recorded word had `held=0, pressed=1` even though B had not rearmed. The newer games recorded zero. The new `core/surface.js` moves the source accounting from `brawler/input.js` beneath both generations. A replacement or cancellation retires just that source. A shared rising edge remains until the sample if an independent contact still owns it or has completed normally. The analogue games retain their original horizontal sum and clamp.
* A first desktop touch probe could not establish the SECTOR ZERO case because the control lay outside the viewport. Repeating with the target scrolled into view on the extracted v0.9.0 package showed the same false `pressed=1` after unsampled touch cancellation in both FLOW and SECTOR ZERO. Both also stayed Running on an isolated pagehide event. The candidate drops a cancelled contact, keeps a completed tap through lost capture and pauses on pagehide.
* In the extracted baseline Foundry, Space on the focused Pause button advanced the playtest to tick 1 with vertical velocity −1.97 and status Running. The first correction exempted keydown and still failed the browser test. The transport also consumed keyup, cancelling native activation. The corrected button now pauses at tick 0, then resumes with focus on the canvas. Releasing an earlier gameplay key still clears it.
* A delayed six-tick Foundry recording completed verification after blur in v0.9.0 and switched to REPLAY. The candidate invalidates the pending request on blur, pagehide or hidden visibility. The test holds the file read, dispatches blur, releases the bytes and waits for the actual import handler. The original transport stays paused. A fresh import of the same recording succeeds.

## Reproduction and limits

Use Bun with the external Playwright Core path and local Chrome described in the qualification record.

```sh
bun test tests/standard-input.test.js
bun run browser:standard
bun run browser:standard /path/to/extracted/ARCADE2-1.0.0
```

The focused input tests passed 153 assertions across four tests. The broader local input and Foundry subset passed 89 tests and 1,202 assertions. The standalone HTTP browser pass checked widths and heights 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1024 × 720 and 1440 × 960. It exercised actual fullscreen entry and exit, visible control hit testing, page width, return targets and reduced-motion defaults. Practice-only actions hidden in campaign mode are excluded from visible control checks.

The browser then controls animation timestamps. It uses browser keyboard and mouse dispatch, Chromium touch events, real pointer capture loss, a simulated standard controller, and synthetic blur, pagehide and visibility notifications. The five titles with directional run-mode selection receive 24 held samples per gesture. A simultaneous South press must not launch, direction reversal before neutral must not move again, and a fresh analogue gesture must move exactly once. All nine game pages must reject a held launch gesture and a stale replacement press, preserve a good short touch, combine movement and action, clear inputs over pause and restart, and pause on disconnect.

For each game the script compares the complete ordered inputs and exported state digest after 120 ticks in the default mode. One pass uses a 390 × 844 viewport and five ticks per frame. The other uses 1440 × 960, one tick per frame and changes available map, camera, presentation, motion, flash and shake controls. These short comparisons supplement the individual laboratory gates. They do not establish completion, general equivalence for every setting, hardware compatibility, smoothness or artistic quality. Physical controller replacement with identical reported index and ID may be indistinguishable to the browser. Owner checks should include a real device switch, keyboard rollover, touch reach in both orientations, audio levels, visual comfort and an editor session with a personal project.
