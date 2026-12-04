// window.__worldio: the verification hook. Scenarios in verify/ drive and inspect the game
// through it. Reads are plain snapshots; the only ways it changes the game are the same
// buttons, screens and engine calls the player's own input uses.
import E from '../engine.js';
import { S, unitsNow, B } from './state.js';
import { go, startDeploy, startBattle, startTutorial, toClient, resize } from './flow.js';
import { openReplay } from './replay.js';
import { act } from './actions.js';
import { order } from './orders.js';
import { drawn } from './draw.js';

const unitView = (u) => ({
  id: u.id, name: u.name, side: u.side, type: u.type, x: u.x, y: u.y, a: u.a, w: u.w, d: u.d,
  men: u.men, maxMen: u.maxMen, morale: u.morale, fatigue: u.fatigue, state: u.state,
  hidden: !!u.hidden, seen: !!u.seen, pending: u.pending ? u.pending.length : 0, order: u.order ? u.order.type : null,
  nextOrder: u.pending && u.pending.length ? u.pending[0].order.type : null, beasts: u.beasts || 0,
  ammo: u.ammo === undefined ? null : u.ammo, evading: !!u.evading,
  veiled: !!(B() && u.side === E.P && E.concealed(B(), u)), // hidden from the enemy right now (ambush, mist)
});

export function installHook() {
  /** @type {any} */ (window).__worldio = {
    version: 1,
    /** What the player is looking at. */
    state() {
      const b = B();
      return {
        screen: S.screen, scenario: S.scn, progress: JSON.parse(JSON.stringify(S.progress)), paused: S.paused, speed: S.speed, sel: S.sel.slice(), mode: S.mode, formation: S.formation,
        tutorial: S.tutorial ? { lesson: S.tutorial.i, done: S.tutorial.done } : null,
        dispatch: S.dispatch ? S.dispatch.key : null, hideDispatch: S.hideDispatch, endTab: S.endTab,
        tick: b ? b.tick : null, over: b && b.over ? { ...b.over } : null, log: b ? b.log.length : 0,
        lastLogged: b && b.log.length ? { unit: b.log[b.log.length - 1].unit, type: b.log[b.log.length - 1].order.type } : null,
        events: b ? b.events.map((e) => e.key || e.text) : [],
        replay: S.replay ? { tick: S.replay.rb.tick, total: S.replay.game.tick, playing: S.replay.playing } : null,
        hasLastGame: !!S.lastGame,
        legend: b && b.legend ? { ids: b.legend.ids.slice(), used: Object.keys(b.legend.used) } : null,
        effects: b ? b.effects.map((e) => ({ id: e.id, unit: e.unit, left: e.until - b.tick })) : [],
        pre: S.pre ? { scn: S.pre.scn, doctrine: S.pre.doctrine, picks: S.pre.picks.slice() } : null,
        panel: document.getElementById('panel').innerText, top: document.getElementById('top').innerText,
      };
    },
    units: () => (unitsNow() || []).map(unitView),
    /** Unit ids painted in the last frame (soldiers and commanders). */
    drawn: () => [...drawn],
    /** Where a world point is on screen, for real pointer input. */
    toScreen: (x, y) => toClient(x, y),
    fingerprint: () => (S.b ? E.fingerprint(S.b) : null),
    /** The replay's current fingerprint, and the one recorded when the battle ended. */
    replayFingerprint: () => (S.replay ? { now: E.fingerprint(S.replay.rb), tick: S.replay.rb.tick, final: S.replay.game.final, finalTick: S.replay.game.tick } : null),
    /** Runs a whole battle in this browser's JavaScript engine (for cross-browser determinism). */
    simulateFingerprint: (setup, log, toTick, scenario) => E.fingerprint(E.simulate(setup, log, toTick, { scenario: scenario || 'cannae' })),
    /** True when re-simulating the live battle from its setup and order log lands on the same state. */
    replayMatches() {
      const b = S.b; if (!b) return null;
      return E.fingerprint(E.simulate(b.setup, b.log, b.tick, b.opts)) === E.fingerprint(b);
    },
    /** Advance the live battle by n ticks right now (pause first so the frame loop doesn't also step). */
    advance(n) {
      const b = S.b; if (!b) return 0;
      let k = 0; while (k < n && !b.over) { E.step(b); k++; }
      return b.tick;
    },
    /** Give an order the same way a drag or button does (through the order log). */
    order: (ids, o) => order(ids, () => o),
    act: (name, data) => act(name, /** @type {any} */ ({ dataset: data || {} })),
    /** Speed up replay playback (it still advances frame by frame, like the real viewer). */
    replaySpeed: (n) => { if (S.replay) { S.replay.speed = n; S.replay.playing = true; } },
    /** Deploy any battle directly (tests); the player reaches battles through the library. */
    deployBattle: (id, formation) => startDeploy(formation || null, id),
    go, startDeploy, startBattle, startTutorial, openReplay, resize,
  };
}
