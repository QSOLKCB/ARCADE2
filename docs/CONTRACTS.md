# Proposed gameplay contracts

## FLOW

A continuous held and valid action executes at its simulation-defined cadence, not DOM key repeat or mouse click rate. If continuously ready every T ticks after an initial valid activation at t0, subsequent activations occur at t0+nT. Cooldown, ammunition, stun, pause and explicit game rules may interrupt validity.

| ID | Contract |
|---|---|
| FLOW-001 | Sustained valid action needs no repeated physical activation |
| FLOW-002 | Compatible movement and attack inputs coexist |
| FLOW-003 | Rendering frequency does not change logical cadence |
| FLOW-004 | Blur clears held inputs |
| FLOW-005 | Resume or pad connect requires neutral rearming; no unintended action |
| FLOW-006 | Rebinding preserves action semantics |
| FLOW-007 | Buffered actions have explicit acceptance, expiry or cancellation |
| FLOW-008 | Qualified input replay reproduces authoritative state |
| FLOW-009 | Menu input cannot leak into gameplay |
| FLOW-010 | Action gameplay has a keyboard-only path; genre-appropriate mouse use remains |

Recommended actions: held movement/fire/guard, press jump/dash/interact, release charged actions, optional variable-height jumping. Preserve legacy profiles and remapping. No global forced control scheme.

## COMMAND

Accepted persistent orders remain active until completed, replaced, explicitly cancelled or made invalid by a declared terminal event. Temporary blockage/suspension is an explicit state. Selection is UI state, not authoritative combat state.

| ID | Contract |
|---|---|
| CMD-001 | Persistent orders do not disappear silently |
| CMD-002 | Selection alone cannot issue a command |
| CMD-003 | Formation destinations respect collision and navigation bounds |
| CMD-004 | Queues execute in declared order |
| CMD-005 | Resources cannot be overspent |
| CMD-006 | Production settles exactly once |
| CMD-007 | Invalid placement spends nothing |
| CMD-008 | Frame frequency cannot advance logical simulation |
| CMD-009 | Failed navigation is reported |
| CMD-010 | AI obeys declared resource and information constraints |
| CMD-011 | Equal initial states and command streams replay within qualified runtime |
| CMD-012 | Inspection cannot accidentally command units |

## Renderer and experimental qualification

Inputs -> action/command snapshot -> fixed-tick CPU simulation -> read-only presentation -> Canvas 2D / WebGL2 / WebGPU. Replay authoritative input/commands with explicit schema, seed, rules and version identity. Compare state digests within declared numerical/runtime boundaries. No claim of identical pixels or bit-exact cross-runtime floating point.

For A2-001 compare identical original test streets with legacy and flow profiles, isolated from Games2 saves. Test held/edge semantics, focus, pause, remapping, pointer lifecycle, controller neutral and disconnect, replay and offline. Human review of responsiveness, perceived flow and difficulty is independent of unit tests. Transfer to Circuit Vice and Blade Circuit only through separately approved PRs.

For RTS, compare selection, contextual orders, attack-move, harvesting, queueing and congestion before adding factions. StarCraft/Brood War-inspired asymmetry uses original faction identities, units, art and maps; seeded AI tournaments are evidence about the tested AI and maps, not proof of universal balance.
