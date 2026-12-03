# Verification design

How world.io proves a change works before it ships, written as a decision record.
The layers run cheapest first, following Lauren Tan's (poteto) trust pyramid: codebase → static analysis → verification → prose → human review.
Each correction an agent needs more than once should move up this list into something that checks itself.

Run everything with `npm run verify`. Each layer also runs on its own (see AGENTS.md).

## What the layers caught while being built

- **Replays drifted from the real battle** (Layer 2, property run seed 28). When the replay viewer advanced a few ticks per frame, or after seeking, an order that landed exactly on a step boundary was applied twice. Fixed in `ENGINE.advanceWithLog`; a test now replays in 1-, 2-, 3- and 7-tick steps.
- **The phone tutorial hid your army** (Layer 3, phone only). The lesson card covered the left wing the lesson asked you to command. It now sits at the top and starts folded on short screens, and every scenario can check that no card covers your units.
- **Romans missing at the start of battle** (found by hand before these layers existed; now `battle-start-shows-enemy`).
- **The field never re-fitted after the phone turned** (`rotating-the-phone-refits-the-field`). Nothing listened for resize or rotation, so a game opened in portrait, or launched before iOS settled its safe areas, kept a canvas the wrong size. The game now re-fits on resize, rotation, Safari's toolbars and any change in the field's size.
- **The battlefield ran under the home indicator** (`iphone-fit` on `iphone11`). With the unit panel closed, the bottom of the map sat behind the iPhone's home bar. Safe areas are now CSS variables (`--sat/--sar/--sab/--sal`, filled from `env()`); the field keeps the battle above `--sab`, and the harness sets the same variables to stand in for a real iPhone.
- **The top bar overflowed on an iPhone SE**, and **a dispatch hid Mago's horsemen at the Trebia**: both caught by the fit and covered-units checks the first time they ran on those screens.
- **A battle that was only winnable by luck** (Layer 2, `battles.test.js`). Pharsalus first won or lost depending on a 30-second change in when the third line went in. Each new battle's balance contract now requires its plan to win across four timings.

---

## Devices

Product scenarios run on a **phone** (844×390, touch) and a **Mac** (1280×800, mouse and keys). `iphone-fit` and the rotation check also run on four real iPhone shapes held sideways: **iPhone 11** home-screen app (896×414, notch insets 48, home indicator 21), **iPhone 15 Pro** (852×393, insets 59), **iPhone SE** (667×375) and **iPhone 11 in Safari** with its toolbars (896×340). On each, every screen is checked for anything you must see or touch sitting under the notch, under the home indicator, off screen, clipped by its container, or needing a scroll in the battle panel.

## Layer 0 — The codebase itself

**What.** Source, tests, build and docs live in this repo. `npm run build` assembles the single-file `index.html` that GitHub Pages serves; `build --check` fails if the committed `index.html` is stale. The UI is split by screen, dead code is deleted, and there is one way to change a battle in progress: `ENGINE.issueOrder`.

**Why.** Before this, the source existed only in a temporary workspace; the repo held a 116 KB generated file. Any future agent would have had to edit generated output.

**Adds.** A real starting point for every future session. One obvious pattern per job, so agents copy the right thing.

**Drawbacks.** The generated `index.html` is committed (Pages serves the repo root), so every change shows twice in a diff. The freshness check keeps the two honest.

**Usefulness.** Now: essential — nothing else works without it. Long-term: the base everything compounds on.

**Poteto on adding it.** The codebase is the cheapest layer, and agents copy what is there, so bad patterns have to be removed, not discouraged.
**On skipping it.** An agent working from generated output copies generated output. There is no inner loop to improve.

---

## Layer 1 — Static checks (lint + types)

**What.**
- ESLint everywhere for undefined names, unused code, `==`, `var`.
- *Engine purity rules* on `src/engine.js`: no `Math.random`, no `Math.sin/cos/tan/atan2/pow/exp/log/hypot/cbrt`, no `**`, no `Date`, `performance`, `window`, `document`, `localStorage` or timers. Each message says what to use instead (`dsin`, `dcos`, `datan2`, `mulberry32`, the battle tick).
- `// @ts-check` with JSDoc types for `Unit`, `Order` and `Battle` in the engine, checked by `tsc`.

**Why.** Determinism is the property replays (and later multiplayer) depend on. Today only discipline protects it. These are exactly the mistakes an agent makes when it "just adds a little randomness" or reaches for `Math.sin`.

**Adds.** Instant, deterministic feedback in under 2 seconds, with a fix in the message.

**Drawbacks.** Lint rules can't see everything (a sort with an unstable comparator, float tricks). Types cover the engine only; typing the 700-line UI would cost more than it returns right now.

**Usefulness.** Now: medium — prevents the most likely silent bug. Long-term: high — every repeated correction becomes another rule here.

**Poteto on adding it.** Static rules are deterministic: they don't depend on the agent reading or choosing to comply. For every correction you repeat, write a rule whose message says what to do instead.
**On skipping it.** The fallback is a line in AGENTS.md saying "NEVER use Math.random in the engine" — exactly the reflex she argues against.

---

## Layer 2 — Engine verification (headless)

**What.** `node --test test/engine/` loads `src/engine.js` the same way the page does (as a plain script) and checks:
1. **Balance contract.** Passive play loses; a head-on charge loses; a Cannae with Rally wins; the crescent preset wins. Outcomes and time windows are asserted.
2. **Determinism.** Replaying a battle from its order log reproduces it exactly; seeking to a point and continuing matches; a committed fingerprint of a scripted battle must not change unless you mean it to (`npm run test:engine -- --update-golden` after an intended tuning change).
3. **Property runs.** Dozens of battles driven by seeded random order streams. Every tick: no NaN, men within 0..max, morale and fatigue within 0..100, the dead stay dead, units stay near the map. At the end the log replays to the identical state. A failure prints its seed so it reproduces exactly.

**Why.** The engine is pure and fast (~30,000 ticks a second), so it can be tested thoroughly without a browser.

**Adds.** Catches balance regressions, determinism breaks and impossible states — including in odd order sequences no person would try.

**Drawbacks.** The golden fingerprint must be updated on every intended tuning change (one command, but it means engine diffs always touch `golden.json`). Balance assertions encode today's difficulty; when you retune, they change with it. Property runs add ~10 s.

**Usefulness.** Now: high — it would have caught the earlier replay and log-spam bugs. Long-term: very high — the base for multiplayer and new battles.

**Poteto on adding it.** Property-based checking is one of the forms of verification she lists, alongside runtime and formal. Reproduce a bug before fixing it: a seed is a reproduction.
**On skipping it.** "Replay identical: true" printed to a console is a self-report, not evidence. Done means the agent produced evidence, checked against the real thing.

---

## Layer 3 — Product verification (the real page in a real browser)

**What.** `verify/cli.mjs` drives the built `index.html` in Chromium with Playwright at two sizes (iPhone landscape, Mac window) and runs scenarios from the feature map: menu → prologue → briefing → deployment (formations, ambush) → battle (drag orders, charge, Rally, dispatches, pause) → end tabs → replay → take command; the tutorial; the formations guide; Mac box-select, right-click and keys.
Each scenario asserts on game state through a read-only hook and on **what was actually drawn** (the draw pass records which units it painted), and saves screenshots to `verify-out/` as evidence.
One cross-cutting check: **the live game equals the replay of its own log**, which proves the UI never changes a battle except through logged orders.

It's also a lever: `node verify/cli.mjs shot battle --device phone` gives any agent a screenshot of any screen in one command.

**Why.** The Romans-missing bug shipped because nothing checked what was on screen. The engine was correct; the drawing was not.

**Adds.** Confidence that the whole game works, not just the parts. Screenshots an agent (or you) can look at.

**Drawbacks.** Slowest layer (~1 minute). Scenarios reach into the game through `window.__worldio`, so they break if that hook changes. Chromium is not Safari.

**Usefulness.** Now: very high — this is the layer that would have caught the bug you saw. Long-term: very high — the thing that lets agents change the UI without you clicking through it.

**Poteto on adding it.** Verification is infrastructure, not one skill among many. Have the agent run the app and bring back a screenshot, not a "should work". Build the lever: a CLI is cheaper than a new script each time and humans can rerun it.
**On skipping it.** You stay the verification loop: you read the change, click through the app and report back, and it only scales as far as your attention.

---

## Layer 4 — Safari (WebKit) determinism, in CI

**What.** The same scripted battle runs in Node, Chromium and WebKit (Safari's engine, what your iPhone uses); their fingerprints must match.

**Why.** "Identical on every device" is the claim. This tests it on the device that matters.

**Adds.** Real evidence for cross-device replays now and multiplayer later.

**Drawbacks.** WebKit can't be installed in Claude's cloud workspace, so this runs only in GitHub Actions; locally it is skipped with a notice. It is the one layer an agent here can't run itself.

**Usefulness.** Now: medium (replays are local today). Long-term: high (multiplayer depends on it).

**Poteto on adding it.** Check against the real artifact, not a proxy — Chromium standing in for Safari is a proxy.
**On skipping it.** The determinism promise stays an assumption.

---

## Layer 5 — Pixel-perfect screenshot comparison — *not added*

**What it would be.** Committed reference images; any pixel difference fails.

**Why not now.** The look is still changing weekly, so references would churn on every intended change. Canvas antialiasing and font loading differ across machines, so it would be flaky. Flaky checks teach everyone to ignore failures, which costs trust.

**Instead.** State and drawn-units assertions (Layer 3) plus screenshots as evidence for review.

**Revisit when** the visual design settles, or a visual regression slips past Layer 3 twice.

**Poteto on adding it.** Spend more agent compute where being wrong is expensive; don't apply full rigor to tiny UI tweaks.
**On skipping it.** Acceptable as long as screenshots are still produced and looked at — evidence, not assertion.

---

## Layer 6 — CI gate

**What.** A GitHub Action on every push and pull request: install, lint, typecheck, build freshness, engine tests, product scenarios (Chromium + WebKit), and uploads the screenshots.

**Why.** Checks only protect you if they always run.

**Drawbacks.** A push now takes a few minutes to go live, because the site deploys only after every check passes (Pages source: GitHub Actions). A red `main` stays on the previous good version.

**Usefulness.** Now: medium. Long-term: required before agents merge their own work.

**Poteto on adding it.** Parallelism comes after trust: reliable product access, enough context, required evidence, and only then many agents.
**On skipping it.** Don't automate a bad loop.

---

## Layer 7 — Prose: AGENTS.md and the feature map

**What.** A short AGENTS.md (commands; the few rules no check can express) and `docs/FEATURES.md`, a compact map of every feature: how to reach it, how to drive it, what's checked, known traps.

**Why.** An agent needs to know where things are and how to prove them. The map is cheaper than rediscovering the game each session.

**Drawbacks.** Prose drifts. Keep it short, and move any line that could be a check up into Layers 1–3.

**Poteto on adding it.** The feature map is "materialized memory": the app is the source of truth and the map is a cheaper index into it, refreshed so it doesn't drift.
**On skipping it.** Each session pays to rediscover the app. But a long rules file is the wrong fix: move lines to lint.

---

## Layer 8 — Human review: you

**What stays with you.** Is it fun? Is the difficulty right? Is the history fair? Does it feel like the mockups?

**Practice.** Note anything you correct twice; that's the next check to add further down this list.
