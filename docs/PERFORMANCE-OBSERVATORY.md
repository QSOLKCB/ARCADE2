# Generation I performance observatory

These measurements describe the v1.0.0 candidate on one shared Linux host. They establish a baseline for future comparisons. The replay hashes and terminal conditions are correctness checks. The timings have no pass threshold.

## Reproduce from a clean archive

Use the implementation archive identified in [the qualification record](A2-010-qualification.md). Run in its root with Bun. The browser pass uses a separately installed local Playwright Core and sandboxed Chrome, as in `scripts/browser.js`. Set `CHROME` if the executable is outside PATH. Browser tooling is optional for players.

```sh
export PLAYWRIGHT_CORE=/absolute/path/to/playwright-core/index.mjs
out=$(mktemp -d)
bun run offline
bun scripts/performance.js > "$out/cpu.ndjson"
bun scripts/performance-browser.js > "$out/browser.log"
bun scripts/performance-report.js "$out/cpu.ndjson" "$out/browser.log" dist/ARCADE2-1.0.0.zip > "$out/report.md"
```

Check every command's exit status. The CPU log is newline-delimited JSON. The browser log starts with the Chrome version and loopback URL followed by JSON rows. Keep each run in its own directory, including failures. The report checks sample distributions, run counts, repeated receipts and the two Bun to Chrome receipt comparisons. Omit the ZIP argument for a timing-only run. See the qualification record for independent package reproduction.

## Measurement boundaries

- **Authoritative ticks.** Run the original input-only clear for Flow and the full Objectives routes for the other eight games. Run each ordered stream twice from tick zero. Time each `sim.step` with `performance.now()`. Collect the object census after the call. Pilot generation, file operations, playback verification, rendering and the census are outside the timed region. Timer calls, JIT, collection and scheduling noise can matter at microsecond scale. The second run shares the process, and route generation may already have exercised the engine.
- **Survival.** Generate ordered frames until each engine's terminal boundary. Street samples the existing fighter pilot every four ticks. Breach uses a square movement cycle, dash and fire. Tempest prioritises rollers, adjusts position for drones and evades nearby hostile projectiles. Lancer uses the route pilot without objective collection. There are no continuations or state writes by the pilots. Two fresh simulations and both verifier passes must agree on each receipt. A loss is an expected terminal condition. At 60 Hz, 90,000 ticks represent 25 minutes of game time executed at CPU speed.
- **Object peaks.** Count entries in the engine's enemies, crates, objects, props, machines, cells, items, pickups and terrain arrays where present. Exclude entries marked inactive or broken and entries with nonpositive HP. The maximum is taken over simultaneous totals after each step. Shots count the combined lengths of bolts, bullets and incoming arrays. Per-array peaks are in the log. This operational census excludes players, static wall geometry, melee zones, rendered particles and many other allocations. A carried item can still have a record. Counts are workload context and differ in meaning by game.
- **Replay and compilation.** Verify in-memory decoded recordings. Flow and Sector time replay plus digest comparison. Later engines time `verifyReplay`, including frame checks, reconstruction and SHA-256. Neither time includes reading JSON from disk or saving a best. Foundry times 100 complete `compile` calls per project per round on parsed example data. All hashes must match. Time the separate recording verifier for the three input-only wins per project. Keep both timing observations per recording, without estimating tail quantiles from two points.
- **Live frames.** Headless Chrome over loopback HTTP at 1440 × 960 with touch enabled. Navigate each entry twice in one context. Start the default run or Foundry playtest and give no further input. Keep 121 clock-bearing animation callbacks and their 120 intervals per visit. Use real browser timestamps. Count the steps and dropped seconds returned by the existing FixedClock. A callback can contain zero or multiple updates. Interval measures scheduler cadence. Callback includes game work, probe overhead, presentation and HUD. Post-clock starts as the clock wrapper returns and can include a cached frame, snapshots or DOM updates. A 15-second incomplete sample fails the run. This short probe covers normal startup pacing only.
- **Sustained drawing.** In the same browser, run complete Tempest and Lancer Objectives histories twice each. Use a detached 480 × 270 Canvas 2D with `willReadFrequently`, Spectacle, motion 1, shake and flashes enabled. Advance every tick and deliver each snapshot to the normal visual and audio observers. Time `render` separately from simulation, snapshots and observer delivery. The second timer includes a one-pixel readback. Yield every 120 ticks. Only the first submission per tick enters the distributions. At each stage entry draw the identical view once more after readback to probe the cost of entering a new scene. No extra tick or observer delivery occurs. The two games must match their Bun receipts. The audio context must run, and both resource peaks must be positive and within capacity.
- **Timing analysis.** Report the nearest rank at each percentile, including the first call, zero-duration samples and all maxima. The tables round for display. These are elapsed CPU-side measurements. They cannot establish GPU throughput, compositor delivery or sustained visible frame rate. The browser clock may quantise short intervals. The host was shared with other qualification work, without CPU pinning or control of thermal and power policy. Process high-water RSS covers the entire Bun benchmark including input histories, JIT and raw timing buffers. No browser-, GPU- or device-wide memory bound was inferred.

## Experiments and limits

An early Tempest pilot that stayed near spawn produced a long, unrepresentative workload with no kills. Other stationary or jump-heavy pilots stalled on early waves. The measured pilot instead traverses 44 waves before losing. The survival rows report actual terminal outcomes. No test requires artificial indefinite survival.

The preliminary full Lancer passes showed submission maxima of 21.3 and 20.5 ms, both on tick 9,737. Reconstructing level transitions put that tick at entry to stage five. The six largest submission times in each pass coincided with the six stage entries. This led to the immediate-repeat experiment below. [Lancer's scenery](../lancer/scenery.js) and [Tempest's scenery](../tempest/scenery.js) create canvas layers when a level changes. The comparison exercises that cache as well as any other first-draw costs. It cannot assign causality to an individual function. Preserve the spikes in the distributions and check stage transitions on owner hardware before considering changes.

Both accelerated draws reached the 512-particle cap and the 24-voice limit. Cosmetic drops and voice refusals are retained. Audio admission depends on real elapsed playback time, so refusal counts can differ across accelerated runs. Matching receipts test presentation isolation for these histories. They cannot establish listening quality or bound every possible workload.

For an owner comparison, repeat on the same hardware and runtime with a quiet host, preserve both raw logs and compare identical workload identities before interpreting timing changes. Also play full sessions at native speed, with real audio output, controller and touch devices. Inspect stage transitions, late-wave behaviour, heat, responsiveness and editor latency. These remain owner acceptance gates.

## Measured observations

AMD Ryzen 9 5950X 16-Core Processor, 32 logical CPUs, 32449773568 bytes of host RAM. linux 7.0.0-48-generic x64, Bun 1.4.5, Chrome 158.0.8127.107.
Bun reported peak process RSS of 231908 KiB.
Portable ZIP size was 1457094 bytes.

Each group of four gives median / p95 / p99 / maximum. Paired replay costs give round one / round two.

### Authoritative ticks

| Workload | Profile | Ticks per run | Objects / shots peak | Round 1 µs | Round 2 µs | Verify ms |
|---|---|---|---|---|---|---|
| Flow | flow | 934 | 7 / 13 | 3.5 / 11.3 / 23.7 / 715.0 | 2.4 / 4.3 / 8.9 / 32.9 | 3.0 / 3.7 |
| Sector | flow | 3619 | 15 / 14 | 42.1 / 83.6 / 111.0 / 1472.2 | 40.1 / 76.4 / 115.0 / 878.3 | 160.6 / 113.5 |
| Iron | flow | 5401 | 16 / 23 | 8.6 / 25.0 / 42.5 / 765.6 | 5.9 / 13.6 / 19.2 / 688.5 | 48.6 / 37.1 |
| Resistance | direct | 19814 | 22 / 13 | 10.0 / 25.6 / 39.9 / 1465.7 | 7.6 / 11.2 / 17.7 / 2594.6 | 183.9 / 159.1 |
| Street | juno | 13494 | 12 / 0 | 2.9 / 7.7 / 12.6 / 1589.6 | 3.3 / 9.2 / 15.7 / 5214.2 | 50.0 / 55.9 |
| Street Survival | titan | 23606 | 5 / 0 | 3.2 / 6.3 / 10.3 / 645.1 | 3.3 / 6.7 / 10.5 / 743.8 | 87.2 / 93.4 |
| Kinetic | operator | 5340 | 16 / 0 | 17.1 / 33.7 / 46.5 / 3016.3 | 16.2 / 27.8 / 40.2 / 1044.2 | 114.0 / 100.1 |
| Breach | authored | 16172 | 31 / 14 | 7.2 / 48.5 / 82.6 / 2706.8 | 6.9 / 41.8 / 66.2 / 1402.0 | 227.3 / 209.5 |
| Breach Survival | adaptive | 15781 | 9 / 16 | 4.6 / 9.4 / 20.5 / 930.9 | 4.0 / 8.6 / 20.5 / 2121.6 | 92.2 / 83.2 |
| Tempest | flow | 9684 | 65 / 28 | 11.9 / 27.7 / 48.9 / 745.0 | 13.5 / 33.3 / 42.6 / 1352.6 | 143.6 / 155.6 |
| Tempest Survival | flow | 11667 | 4 / 15 | 2.7 / 5.1 / 14.2 / 1208.2 | 2.6 / 4.8 / 11.7 / 966.9 | 39.7 / 42.0 |
| Lancer | lancer-master-meridian | 15733 | 16 / 29 | 6.5 / 12.8 / 25.3 / 1082.4 | 5.4 / 11.3 / 19.9 / 1687.9 | 121.8 / 111.1 |
| Lancer Survival | bastion-arcade-meridian | 90000 | 12 / 16 | 5.1 / 10.3 / 22.0 / 1501.8 | 4.9 / 10.3 / 22.5 / 2042.8 | 583.0 / 590.4 |

### Survival terminal receipts

| Workload | End | Wave | Kills | SHA-256 |
|---|---|---|---|---|
| Street | lost | 58 | 167 | 3dc4bc6f3606034c150830928e14e05da4d85a2828bbe6d4b6d208c6236975b4 |
| Breach | lost | 35 | 123 | c25ef33441ab26fa3dc7ea5a35ccb51968978ed469caf2aa9e48cd4033547339 |
| Tempest | lost | 44 | 111 | aa3ae25bdba8cf258d788adb074f5130267137a551c4e79e4b464d91bd641b3d |
| Lancer | limit | 593 | 1582 | d7a5c159f255b0d1df16964539d8036687fe64782c2fa7a3fefe0e4b948084e3 |

### Live browser frames

| Entry and round | Clock steps | Dropped seconds | Interval ms | Callback ms | Post-clock ms |
|---|---|---|---|---|---|
| Flow 1 | 121 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 0.2 / 0.4 / 1.1 / 1.4 | 0.2 / 0.3 / 0.4 / 0.4 |
| Flow 2 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 0.2 / 0.3 / 0.3 / 0.4 | 0.2 / 0.2 / 0.3 / 0.3 |
| Sector 1 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 0.3 / 0.5 / 0.6 / 1.3 | 0.3 / 0.4 / 0.5 / 0.5 |
| Sector 2 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 0.4 / 0.6 / 0.8 / 1.5 | 0.3 / 0.4 / 0.6 / 1.3 |
| Iron 1 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.3 / 1.9 / 2.0 / 2.9 | 1.2 / 1.7 / 1.9 / 1.9 |
| Iron 2 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.2 / 2.0 / 2.6 / 2.6 | 1.1 / 1.9 / 2.4 / 2.5 |
| Resistance 1 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.5 / 2.0 / 2.3 / 2.8 | 1.4 / 1.9 / 2.2 / 2.2 |
| Resistance 2 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.5 / 2.3 / 2.7 / 3.1 | 1.4 / 2.1 / 2.6 / 2.7 |
| Street 1 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.5 / 2.2 / 2.5 / 3.7 | 1.4 / 2.0 / 2.2 / 2.3 |
| Street 2 | 120 | 0 | 16.7 / 16.8 / 16.8 / 16.8 | 1.4 / 2.0 / 2.9 / 3.1 | 1.4 / 1.9 / 2.7 / 2.8 |
| Kinetic 1 | 121 | 0 | 16.7 / 16.8 / 16.8 / 16.8 | 2.0 / 3.2 / 4.0 / 4.9 | 1.9 / 2.7 / 3.6 / 3.8 |
| Kinetic 2 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.8 / 2.7 / 3.1 / 3.3 | 1.7 / 2.5 / 2.9 / 3.0 |
| Breach 1 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 2.0 / 3.0 / 3.9 / 4.0 | 1.9 / 2.9 / 3.2 / 3.5 |
| Breach 2 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 2.0 / 3.0 / 3.6 / 3.9 | 1.9 / 2.9 / 3.4 / 3.8 |
| Tempest 1 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.0 / 1.5 / 3.1 / 3.1 | 0.7 / 1.0 / 1.2 / 2.5 |
| Tempest 2 | 121 | 0 | 16.7 / 16.8 / 16.8 / 16.8 | 0.9 / 1.4 / 1.7 / 1.9 | 0.6 / 1.0 / 1.3 / 1.4 |
| Lancer 1 | 120 | 0 | 16.7 / 16.8 / 16.8 / 16.8 | 0.9 / 1.4 / 2.0 / 2.0 | 0.7 / 1.0 / 1.2 / 1.2 |
| Lancer 2 | 120 | 0 | 16.7 / 16.8 / 16.8 / 16.8 | 0.9 / 1.3 / 1.7 / 1.8 | 0.6 / 1.1 / 1.3 / 1.5 |
| Foundry 1 | 120 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.6 / 2.1 / 2.4 / 2.5 | 1.5 / 2.0 / 2.3 / 2.4 |
| Foundry 2 | 119 | 0 | 16.7 / 16.7 / 16.8 / 16.8 | 1.6 / 2.2 / 2.5 / 2.7 | 1.6 / 2.1 / 2.5 / 2.5 |

### Full Objectives draws

| Entry and round | Frames | Submission ms | Through readback ms | Particles peak / cap | Drops | Voices peak / cap | Refused |
|---|---|---|---|---|---|---|---|
| Tempest 1 | 9684 | 0.6 / 1.2 / 1.5 / 10.2 | 2.4 / 3.7 / 4.5 / 12.5 | 512 / 512 | 7353 | 24 / 24 | 8796 |
| Tempest 2 | 9684 | 0.7 / 1.2 / 1.5 / 9.0 | 2.5 / 3.9 / 4.8 / 11.2 | 512 / 512 | 7353 | 24 / 24 | 8673 |
| Lancer 1 | 15733 | 0.5 / 0.9 / 1.2 / 23.4 | 1.4 / 2.4 / 3.1 / 23.9 | 512 / 512 | 113 | 24 / 24 | 7513 |
| Lancer 2 | 15733 | 0.5 / 0.8 / 1.1 / 22.3 | 1.3 / 2.3 / 2.8 / 22.8 | 512 / 512 | 113 | 24 / 24 | 7600 |

### First submission and immediate repeat

| Entry | Stage | Tick | Round 1 ms | Round 2 ms |
|---|---|---|---|---|
| Tempest | 1 | 1 | 10.2 / 0.5 | 9.0 / 0.8 |
| Tempest | 2 | 1144 | 6.8 / 0.4 | 6.5 / 0.5 |
| Tempest | 3 | 2614 | 2.9 / 0.3 | 3.2 / 0.4 |
| Tempest | 4 | 4135 | 6.8 / 0.5 | 6.8 / 0.5 |
| Tempest | 5 | 5771 | 3.2 / 0.5 | 3.2 / 0.5 |
| Tempest | 6 | 7576 | 6.6 / 0.7 | 7.0 / 0.7 |
| Lancer | 1 | 1 | 14.9 / 0.3 | 18.2 / 0.4 |
| Lancer | 2 | 2246 | 11.0 / 0.3 | 12.3 / 0.2 |
| Lancer | 3 | 4543 | 15.5 / 0.3 | 16.1 / 0.2 |
| Lancer | 4 | 7034 | 9.4 / 0.2 | 9.3 / 0.2 |
| Lancer | 5 | 9737 | 23.4 / 0.2 | 22.3 / 0.2 |
| Lancer | 6 | 12467 | 8.7 / 0.2 | 8.7 / 0.2 |

### Compilation

| Project | Round 1 ms | Round 2 ms |
|---|---|---|
| afterlight | 0.407 / 0.725 / 1.686 / 2.909 | 0.375 / 0.583 / 0.700 / 1.469 |
| relay | 0.468 / 0.847 / 2.528 / 5.151 | 0.406 / 0.972 / 1.099 / 1.356 |

### Custom replay verification

| Project | Room | Ticks | Verify ms |
|---|---|---|---|
| afterlight | skyline | 841 | 24.18 / 20.93 |
| afterlight | ferry | 610 | 3.62 / 3.74 |
| afterlight | apex | 188 | 1.10 / 2.55 |
| relay | port | 759 | 23.14 / 13.11 |
| relay | span | 362 | 4.83 / 3.27 |
| relay | current | 280 | 5.16 / 3.26 |

## Matched baseline workloads

For comparison I also applied the same measurement scripts to a separate extraction of the merged A2-009 tar. The only pre-existing file replaced there was the pilot script, to export its existing decision function. The production code was unchanged. All 30 paired workload identities and receipts agreed between the two trees, including tick counts, terminal results, object peaks, waves and kills where present. Each cell shows two median times in microseconds per step, or per compilation for Foundry.

| Workload | Merged A2-009 | A2-010 candidate |
|---|---:|---:|
| core clear | 3.7 / 2.2 | 3.5 / 2.4 |
| platform 100 | 44.4 / 39.3 | 42.1 / 40.1 |
| iron 100 | 8.8 / 5.7 | 8.6 / 5.9 |
| resistance 100 | 10.2 / 7.9 | 10.0 / 7.6 |
| brawler 100 | 3.4 / 3.9 | 2.9 / 3.3 |
| kinetic 100 | 16.6 / 14.8 | 17.1 / 16.2 |
| breach 100 | 7.3 / 6.4 | 7.2 / 6.9 |
| tempest 100 | 14.7 / 13.6 | 11.9 / 13.5 |
| lancer 100 | 6.7 / 6.7 | 6.5 / 5.4 |
| brawler survival | 3.5 / 3.7 | 3.2 / 3.3 |
| breach survival | 4.4 / 4.5 | 4.6 / 4.0 |
| tempest survival | 2.8 / 2.8 | 2.7 / 2.6 |
| lancer survival | 5.2 / 5.5 | 5.1 / 4.9 |
| foundry afterlight | 483.3 / 396.4 | 407.0 / 374.9 |
| foundry relay | 565.5 / 536.2 | 467.5 / 405.7 |

Most simulation times vary within a few microseconds across rounds. The compilation medians were lower on the candidate in this sample, although the compiler is unchanged. Variability in unchanged code is a useful control against attributing a noisy difference to an edit. The workload identities were controlled, while thermal state, scheduling and concurrent Chrome work were not. These runs cannot rank the builds by speed.

In the corrected candidate the two stage-five entry submissions in Lancer took 23.4 and 22.3 ms, with 0.2 ms on both immediate repeats. The same first-draw issue deserves attention on owner hardware. No optimisation was made from the timing alone.

In matched baseline browser trials the same Lancer stage-five first/repeat pairs were 21.1/0.2 and 20.3/0.2 ms. Both builds had zero reported dropped seconds in the short live probes and a maximum interval of 16.8 ms rounded. All four full-draw receipts, peaks, capacities and particle omissions matched across builds.

| Submission p99 ms | Baseline rounds | Candidate rounds |
|---|---|---|
| Tempest | 1.4 / 1.3 | 1.5 / 1.5 |
| Lancer | 0.9 / 0.9 | 1.2 / 1.1 |

The candidate tails are higher in this sample. The detached harness bypasses the cabinet, controller and real-time frame driver. The same levels, renderers and scenery caches are used on both trees. The paired measurements and first-draw controls expose the costs, but shared-machine timing and execution order confound a causal regression claim. Keep these as follow-up measurements, including on an otherwise quiet machine. The observation bundle includes the original baseline report separately.
