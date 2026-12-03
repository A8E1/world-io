# world.io — project brief

Upload this as the project's knowledge file. It records decisions and direction; the code and its docs live in the repo (A8E1/world-io), which always wins over this file.

## What it is
- A personal parody of State.io: same calm, minimalist look, but battles follow real ancient tactics, so it feels like commanding as Hannibal, Caesar, Alexander or (later) Napoleon.
- Battle I: Cannae, 2 August 216 BC. You are Hannibal.
- Real time with pause. Played on iPhone (Safari → Add to Home Screen) and Mac (Safari → File → Add to Dock). Not an artifact: iOS couldn't run the game as an artifact, so it's a GitHub Pages site.
- Live: https://a8e1.github.io/world-io/ (the first version is at /cannae-v1.html).

## What's built (v2)
- Controls: tap selects, drag to command (ghost outline + messenger time), drag onto an enemy to charge, drag back to cancel, Recall the messenger. Mac: click, box-select, right-click, keys (Space, H, F, B, R, 1–9, Esc).
- Units as soldier dots (about 250 men per dot) that move individually, merging into one shape when halted.
- Big unit panel: men and fallen, morale with trend, fatigue, attack directions, one-line story, order and ETA.
- Rally to the Standard: Hannibal rides to a wavering or routing unit; morale surges, he's exposed, 90 s recharge.
- Deployment: wind, sun and ground effects; partial scouting ("?"); ambush in dead ground behind the hill; six formations.
- History: prologue, sourced briefing, in-battle dispatches, "What really happened" only after the battle.
- Tutorial (7 lessons) and a formations guide with Practice.
- Deterministic engine with order log; replays with timeline, seek, and "Take command from here".

## Design language
- Carthage blue (#1F4E8C / #4F7BB5), Rome rust (#C2551F / #D98A63), parchment field (#E2D7B5), ink #1C1B19.
- Unit shapes: heavy infantry squares, line infantry shields, heavy cavalry triangles, light cavalry chevrons, commander star with bodyguard dots. Every shape drawn whole, never clipped.
- Fonts: Cinzel for titles; Cormorant Garamond for big headline quotes; Libre Baskerville for other quotes and story text (no heavy italics); Inter for interface.
- Battlefield follows the sources: Romans face south, the Aufidus on the Roman right, morning sun side-on, the hot Vulturnus wind blowing toward Rome. Decorative scenery is invented; the exact site is debated.

## How the code is kept trustworthy
- `npm run verify`: lint (engine-purity rules), types, engine tests (balance contract, golden fingerprint, replay equality, 40 seeded random battles), and 18 real-browser scenarios on phone and Mac with screenshots.
- CI runs it on every push plus a same-battle check in WebKit (Safari's engine). The site deploys only if everything passes.
- Design record: docs/VERIFICATION.md. Feature map: docs/FEATURES.md.

## Direction (ideas, not yet decided)
- Orders: cavalry recall from a chase, reserve line, rotating a tired front line, feigned retreat.
- Campaign: choose the field or refuse battle, pursue or hold after victory.
- More battles: Zama as Scipio (needs elephants), Gaugamela, Alesia, Pharsalus; later a Napoleonic era.
- Modes: play the losing side, what-if scenarios, multiplayer over the deterministic engine.
- Learning: a history library where reading a battle's chapter unlocks playing it.
- Retune difficulty after more playtests.
- Housekeeping: update older mockups to shields and chevrons.
