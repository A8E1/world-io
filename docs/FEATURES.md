# Feature map

Every player-facing feature: how to reach it from a script, what proves it works, and known traps.
The app is the source of truth; this is the index into it. Update it in the same commit as a feature.

Reach a screen by hand with `node verify/cli.mjs shot <screen>`. In a scenario or the browser console, `window.__worldio` is the hook (`src/ui/hook.js`).

| Feature | Reach it | Checked by | Traps |
|---|---|---|---|
| Menu, library, campaign map | `go('menu')`, press `begin-campaign` / `openCaptains`, `libPick` | `menu-to-deployment`, `iphone-fit` | Library code is `src/ui/library.js`; progress is `localStorage['worldio.progress']`. |
| Chapters (before battle) with a commander's question | press `openChapter`, `chapterNext`, `answer`, `toDeploy` | `menu-to-deployment`, `cannae-briefing-for-returning-players` | Text and quotes in `CONTENT.battles[id].chapter`; a chapter must never tell how the battle ended. |
| Gating: chapter → battle → debrief → next chapter | `fight`, end a battle, `endTab` 1, `debriefNext`, `finishDebrief` | `campaign-gating-and-debrief` | A returning Cannae player (has `worldio.last`) keeps Cannae open. Practice and tutorial battles bypass gating. |
| Battles: Trebia, Trasimene, Cannae, Zama, Pharsalus | `deployBattle(id)` | `every-battle-plays`, `battles.test.js` | Each battle's ground and armies are `ENGINE.SCENARIOS[id]`; Cannae keeps `romanAI` so its golden replay stays exact. |
| Chaeronea (Mythical General preview) | `?play=chaeronea`, or `deployBattle('chaeronea')` | `chaeronea-preview-plays`, `battles.test.js` (balance contract, golden), `iphone-fit` | Not on the menu until the Mythical General screens land. The player's general is `you`; `chaeroneaSetup({ name })` takes the name. Text is in `CONTENT.battles.chaeronea`, legends credited. |
| Before a Mythical battle: doctrine and two legend abilities (M6) | `?play=chaeronea`; press `preDoctrine`, `preAbility`, `preGo` | `prebattle-and-abilities`, `iphone-fit` | What you may choose comes from your life (`prepare(scn, you, unlocked, stakes)` in `ui/prebattle.js`); the preview offers every ability and the unlocked doctrines. A third ability lets go of the first chosen. |
| Legend abilities in battle | the gold buttons (`ability`) in the field's lower-left; Sandals and Shield also on a unit's card | `abilities.test.js`, `prebattle-and-abilities` | A cast is an order from your general through `issueOrder` (logged, instant, once). History battles have no `b.legend`, so it is refused. Effects live in `b.effects`; `E.mod(b, unit, key)` is the one lookup. Oracle's Foresight rebuilds the battle in place, so the UI resets `S.units` and `S.evIdx`. Replays need `b.opts` (name, legend). |
| Doctrines: formations by unit role | `E.FORMATIONS`, a unit's `role`; History's picker shows `E.PRESETS` | `types.test.js` (no overlaps), Cannae's crescent balance test | Cannae's preset positions are unchanged, only keyed by role. Hammer and anvil is a doctrine only. |
| Troop types and kinds of ground as data | `E.TYPES`, `E.VS`, `E.TERRAIN`, a ground's `areas` | `types.test.js` | A new type is an entry with a class, shape and tone plus a full `VS` row and column. render.js draws by shape and tone, never by type name. `isInf`/`isCav` are the only type-class checks. |
| Missile troops: archers, slingers, javelins | select one in Chaeronea; drag onto an enemy to shoot at it | `ranged.test.js`, `chaeronea-preview-plays` | They shoot only when halted, out of contact, with the target in range and arc and no friendly ranks in the way. A volley lands the tick it is loosed; the arrows in flight are drawn from the `volley` event and never touch the battle. Hills lengthen range, `mists` shorten it. Skirmishers fall back from formed troops slower than they are; horsemen catch them. Gated on the ground's `missiles`. |
| Elephants (Trebia, Zama) | in those battles | `battles.test.js` | Panicked elephants trample both sides; at Zama the Roman lanes halve their damage to infantry. |
| Deployment, formations | `startDeploy('crescent')`, press `formation` | `formations-and-ambush` | The Roman allied horse (`acav`) is unscouted and must not be drawn before battle. |
| Ambush in dead ground | drag a unit into `ENGINE.DEAD`, press `ambush` | `formations-and-ambush` | Moving out of dead ground clears `hidden`. |
| Battle start | press `begin` | `battle-start-shows-enemy` | Sight must be computed at tick 0 (was a shipped bug). The opening dispatch must not cover your army. |
| Drag to move / charge / cancel | real drag from a unit; drag back onto it ("Release to cancel") or press Esc mid-drag | `orders-by-drag`, `mac-controls` | Orders are straight lines only; the engine still reads old `path` orders so saved replays play. |
| Recall messenger | press `recall` (toast) or `R` | `orders-by-drag`, `recall-toast-does-not-outlive-its-battle` | Recall is itself logged. `go()` is the one place that clears toasts and `S.lastOrder`, so a messenger never outlives its screen. |
| Unit panel, Hold, Face, Fall back | tap a unit, press `hold` / `face` / `withdraw` | `unit-panel-and-rally`, `tutorial-all-lessons` | Panel re-renders every 150 ms; wait before reading it. |
| Rally to the Standard | select a unit, press `rally` | `unit-panel-and-rally`, engine balance tests | 90 s recharge (`ENGINE.RALLY_COOLDOWN`). The gold shockwave is drawn from the `rally` event, in battle time. |
| Swarm movement (dust, trails, facing, lock-in ripple) | any march | screenshots in `every-battle-plays` | Presentation only (`src/render.js`); the engine never reads it. |
| Fit on real iPhones | `iphone11`, `iphone15pro`, `iphoneSE`, `iphone11safari` devices | `iphone-fit`, `rotating-the-phone-refits-the-field` | Safe areas are CSS variables; the harness sets them because Chromium has no notch. |
| Dispatches | appear on battle events; `closeDispatch`, `toggleDispatch` | `battle-start-shows-enemy` | — |
| End report and history | battle ends → `end` screen; press `endTab` | `battle-to-end-and-replay` | History text only after the battle. |
| Replay, seek, take command | press `watchReplay`; tap `#track`; press `takeCommand` | `battle-to-end-and-replay`, engine determinism tests | The viewer advances a few ticks per frame; orders on a frame boundary were once applied twice. |
| Tutorial (7 lessons) | `startTutorial()` | `tutorial-all-lessons` | On phones the lesson card starts folded so it doesn't cover the army. Tutorial battles are never saved as replays. |
| Formations guide | press `formations`, `fpick`, `practice` | `formations-guide` | — |
| Mac controls | box drag, right-click, keys Space H F B R 1–9 Esc | `mac-controls` | Only on fine pointers (`FINE`). |
| Same result on every device | `simulateFingerprint(setup, log, tick)` | `same-battle-in-this-browser` (Chromium + WebKit in CI), engine tests in Node | WebKit can't be installed in Claude's cloud workspace; it runs in CI. |
