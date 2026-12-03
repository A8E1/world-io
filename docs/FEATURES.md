# Feature map

Every player-facing feature: how to reach it from a script, what proves it works, and known traps.
The app is the source of truth; this is the index into it. Update it in the same commit as a feature.

Reach a screen by hand with `node verify/cli.mjs shot <screen>`. In a scenario or the browser console, `window.__worldio` is the hook (`src/ui/hook.js`).

| Feature | Reach it | Checked by | Traps |
|---|---|---|---|
| Menu, prologue, briefing | `go('menu')`, press `begin-campaign`, `prologueNext` | `menu-to-deployment` | Quotes live in `src/content.js`; the briefing must not reveal the outcome. |
| Deployment, formations | `startDeploy('crescent')`, press `formation` | `formations-and-ambush` | The Roman allied horse (`acav`) is unscouted and must not be drawn before battle. |
| Ambush in dead ground | drag a unit into `ENGINE.DEAD`, press `ambush` | `formations-and-ambush` | Moving out of dead ground clears `hidden`. |
| Battle start | press `begin` | `battle-start-shows-enemy` | Sight must be computed at tick 0 (was a shipped bug). The opening dispatch must not cover your army. |
| Drag to move / charge / cancel | real drag from a unit | `orders-by-drag` | Phone drags are touch events, Mac drags are mouse; empty-ground mouse drag is a box-select. |
| Recall messenger | press `recall` (toast) or `R` | `orders-by-drag` | Recall is itself logged. |
| Unit panel, Hold, Face, Fall back | tap a unit, press `hold` / `face` / `withdraw` | `unit-panel-and-rally`, `tutorial-all-lessons` | Panel re-renders every 150 ms; wait before reading it. |
| Rally to the Standard | select a unit, press `rally` | `unit-panel-and-rally`, engine balance tests | 90 s recharge (`ENGINE.RALLY_COOLDOWN`). |
| Dispatches | appear on battle events; `closeDispatch`, `toggleDispatch` | `battle-start-shows-enemy` | — |
| End report and history | battle ends → `end` screen; press `endTab` | `battle-to-end-and-replay` | History text only after the battle. |
| Replay, seek, take command | press `watchReplay`; tap `#track`; press `takeCommand` | `battle-to-end-and-replay`, engine determinism tests | The viewer advances a few ticks per frame; orders on a frame boundary were once applied twice. |
| Tutorial (7 lessons) | `startTutorial()` | `tutorial-all-lessons` | On phones the lesson card starts folded so it doesn't cover the army. Tutorial battles are never saved as replays. |
| Formations guide | press `formations`, `fpick`, `practice` | `formations-guide` | — |
| Mac controls | box drag, right-click, keys Space H F B R 1–9 Esc | `mac-controls` | Only on fine pointers (`FINE`). |
| Same result on every device | `simulateFingerprint(setup, log, tick)` | `same-battle-in-this-browser` (Chromium + WebKit in CI), engine tests in Node | WebKit can't be installed in Claude's cloud workspace; it runs in CI. |
