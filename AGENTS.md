# world.io — notes for agents

A single-file web game of ancient battles. History mode: Hannibal's War, Alexander's Wars and Great Captains, each battle read (chapter) before it is fought and debriefed after. Mythical General (a roguelite life) is paused and greyed out on the menu; `?myth` opens it. Every push to `main` runs CI; GitHub Pages publishes `index.html` only if every check passes.

## Commands

```
npm ci && npx playwright install chromium   # first time (in Claude's cloud workspace, system Chrome is used instead)
npm run verify                              # everything: lint, types, build, engine tests, product scenarios
npm run test:engine                         # engine only, ~15 s
node verify/cli.mjs run <scenario> --device phone|mac
node verify/cli.mjs shot <screen> --device phone|mac   # a screenshot of any screen → verify-out/shots/
node verify/cli.mjs list                    # scenarios and screens
```

Done means `npm run verify` passes and you have looked at the screenshots for what you changed (in `verify-out/`). Commit the rebuilt `index.html` with your source change; CI fails if it's stale.

## Where things are

- `src/engine.js` — the battle. Pure and deterministic; lint enforces it. Every battlefield is in `SCENARIOS` (ground + armies); `CUR` is the ground of the battle being stepped.
- `src/render.js` — terrain and soldier drawing. Presentation only.
- `src/content.js` — all historical text, quotes and lessons. Quotes must be real and cited.
- `src/ui/` — one module per job (`flow`, `orders`, `panel`, `screens`, `library`, `draw`, `input`, `actions`, `replay`, `tutorial`, `hook`).
- `test/engine/battle-plans.js` — scripted players for each battle beyond Cannae; `battles.test.js` holds their balance contracts.
- `docs/FEATURES.md` — every feature, how to reach it, what checks it. Update it when you add a feature.
- `docs/VERIFICATION.md` — why the checks are what they are.

## Rules no check can express yet

1. A battle in progress changes only through `ENGINE.issueOrder` (the UI's `order()` calls it). The scenarios check "live battle == replay of its log"; the tutorial is the one documented exception.
2. Never show the historical outcome before the player finishes the battle.
3. When you change how the engine plays, run `UPDATE_GOLDEN=1 npm run test:engine`, commit `test/fixtures/golden.json` and `test/fixtures/battles.json`, and say why in the commit. If a balance test fails, either fix the regression or change the expectation deliberately.
4. Keep Cannae's code paths byte-for-byte: new battle features are gated on fields of the ground (`CUR.elephants`, `CUR.water`, …) so Cannae's golden replay never moves.

If you find yourself correcting the same mistake twice, turn it into a lint rule, a test or a scenario check rather than a new line here.
