// Product scenarios: each one plays part of the real game in a real browser, asserts on what
// the player would see, and saves screenshots. docs/FEATURES.md maps features to scenarios.
import { readFileSync } from 'node:fs';
import E from '../src/engine.js';
import { expect, ROOT } from './harness.mjs';
import { join } from 'node:path';

const golden = JSON.parse(readFileSync(join(ROOT, 'test/fixtures/golden.json'), 'utf8'));

/** Starts a paused battle from deployment with the given formation. */
async function battle(g, formation = 'line') {
  await g.call('startDeploy', formation);
  await g.press('begin');
  return g.waitFor((s) => s.screen === 'battle' && s.paused, 'a paused battle');
}

export const scenarios = {
  'menu-to-deployment': {
    about: 'Menu → prologue → briefing → deployment, with the unscouted Roman wing hidden.',
    async run(g) {
      let s = await g.state();
      expect(s.screen === 'menu', `starts on the menu, not ${s.screen}`);
      await g.shot('menu');
      await g.press('begin-campaign');
      for (let i = 0; i < 3; i++) { s = await g.state(); if (s.screen !== 'prologue') break; await g.shot(`prologue-${i + 1}`); await g.press('prologueNext'); }
      s = await g.waitFor((st) => st.screen === 'brief', 'the briefing');
      const text = await g.page.locator('#screen').innerText();
      expect(text.includes('POLYBIUS 3.113') && text.includes('Gisco'), 'briefing shows its sourced quotes');
      await g.shot('briefing');
      await g.press('toDeploy');
      s = await g.waitFor((st) => st.screen === 'deploy', 'deployment');
      const drawn = await g.drawn();
      expect(drawn.includes('leg0') && drawn.includes('afrL'), `legions and your army are drawn in deployment: ${drawn}`);
      expect(!drawn.includes('acav'), 'the unscouted Roman allied horse is not drawn before battle');
      await g.shot('deployment');
    },
  },

  'formations-and-ambush': {
    about: 'Pick a formation, drag a unit into dead ground, set an ambush, and it stays hidden into battle.',
    async run(g) {
      await g.call('startDeploy', 'line');
      const before = await g.unit('gaul2');
      await g.press('formation', Object.keys(E.FORMATIONS).indexOf('crescent'));
      const after = await g.unit('gaul2');
      expect(after.y !== before.y, 'choosing the crescent moves the center forward');
      expect((await g.state()).formation === 'crescent', 'formation is remembered');
      const D = E.DEAD, target = await g.worldToScreen((D.x0 + D.x1) / 2, (D.y0 + D.y1) / 2);
      await g.drag([await g.screenOf('numid'), target], { mouse: true });
      const n = await g.unit('numid');
      expect(n.x > D.x0 && n.x < D.x1 && n.y > D.y0 && n.y < D.y1, `Numidians dragged into dead ground (at ${n.x.toFixed(0)},${n.y.toFixed(0)})`);
      await g.press('ambush');
      expect((await g.unit('numid')).hidden, 'Ambush hides the unit');
      await g.shot('ambush-set');
      await g.press('begin');
      await g.waitFor((s) => s.screen === 'battle', 'battle');
      expect((await g.unit('numid')).hidden, 'the ambush survives into battle');
      expect((await g.drawn()).includes('numid'), 'your hidden unit is still drawn for you (as a ghost)');
      await g.shot('battle-with-ambush');
    },
  },

  'battle-start-shows-enemy': {
    about: 'The first paused moment of battle shows every Roman unit your army can see (regression: Romans were missing).',
    async run(g) {
      const s = await battle(g);
      expect(s.tick === 0, 'battle starts at tick 0');
      expect(s.dispatch === 'start', 'the opening dispatch appears');
      const units = await g.units(), drawn = await g.drawn();
      const seen = units.filter((u) => u.side === E.R && u.seen).map((u) => u.id);
      expect(seen.length >= 8, `most of the Roman army is in sight at the start (${seen.length})`);
      const missing = seen.filter((id) => !drawn.includes(id));
      expect(missing.length === 0, `seen Romans not drawn: ${missing}`);
      const covered = await g.coveredUnits();
      expect(covered.length === 0, `the opening dispatch hides your units: ${covered}`);
      const unseen = units.filter((u) => u.side === E.R && !u.seen).map((u) => u.id);
      expect(unseen.every((id) => !drawn.includes(id)), `unseen Romans must not be drawn: ${unseen.filter((id) => drawn.includes(id))}`);
      await g.shot('battle-start');
      await g.press('closeDispatch');
      expect((await g.page.locator('#dispatch').innerText()).trim() === '', 'the ✕ closes the dispatch');
      await g.press('toggleDispatch');
      expect((await g.state()).hideDispatch, 'Hide dispatches turns them off');
      await g.shot('dispatch-closed');
    },
  },

  'orders-by-drag': {
    about: 'Drag to move, drag back to cancel, drag onto an enemy to charge, and recall the messenger.',
    async run(g) {
      await battle(g);
      await g.press('closeDispatch');
      const from = await g.screenOf('gaul2'), u = await g.unit('gaul2');
      await g.drag([from, await g.worldToScreen(u.x, u.y - 60)]);
      let s = await g.state(), v = await g.unit('gaul2');
      expect(s.log === 1 && s.lastLogged.type === 'move' && v.pending === 1, `a drag sends one move order by messenger (log ${s.log}, pending ${v.pending})`);
      expect(s.sel.length === 0, 'the unit deselects after the order is sent');
      await g.shot('move-sent');
      await g.press('recall');
      s = await g.state(); v = await g.unit('gaul2');
      expect(v.pending === 0 && s.lastLogged.type === 'recall', 'Recall stops the messenger');
      const f1 = await g.screenOf('gaul1');
      await g.drag([f1, { x: f1.x, y: f1.y - 70 }, f1]);
      expect((await g.state()).log === s.log, 'dragging back onto the unit cancels');
      const leg = await g.unit('leg1');
      await g.drag([await g.screenOf('afrL'), await g.worldToScreen(leg.x, leg.y)]);
      s = await g.state();
      expect(s.lastLogged.unit === 'afrL' && s.lastLogged.type === 'charge', `dragging onto an enemy charges it (${JSON.stringify(s.lastLogged)})`);
      await g.call('advance', 60);
      expect(await g.call('replayMatches'), 'the live battle equals the replay of its order log');
    },
  },

  'unit-panel-and-rally': {
    about: 'Select a unit to see its panel, give Hold, and send Hannibal to rally it.',
    async run(g) {
      await battle(g);
      await g.press('closeDispatch');
      await g.tapAt(await g.screenOf('gaul2'));
      let s = await g.state();
      expect(s.sel.length === 1 && s.sel[0] === 'gaul2', `tapping a unit selects it (${s.sel})`);
      await g.page.waitForTimeout(200);
      s = await g.state();
      expect(/of 7,000/.test(s.panel) && /Morale/.test(s.panel) && /Rally to the Standard/.test(s.panel), 'the panel shows men, morale and Rally');
      await g.shot('unit-panel');
      await g.press('hold');
      s = await g.state();
      expect(s.lastLogged.type === 'hold', 'Hold is sent');
      await g.tapAt(await g.screenOf('gaul2'));
      await g.page.waitForTimeout(200);
      await g.press('rally');
      s = await g.state();
      expect(s.lastLogged.unit === 'hannibal' && s.lastLogged.type === 'rally', 'Rally sends Hannibal');
      const empty = await g.worldToScreen(600, 380);
      await g.tapAt(await g.screenOf('afrR')); await g.tapAt(empty);
      expect((await g.state()).sel.length === 0, 'tapping empty ground deselects');
      expect(await g.call('replayMatches'), 'the live battle equals the replay of its order log');
    },
  },

  'battle-to-end-and-replay': {
    about: "Fight a whole battle, read the report and history, watch the replay to the end, then take command mid-replay.",
    async run(g) {
      await battle(g, 'crescent');
      const done = {};
      for (let i = 0; i < 700; i++) {
        const s = await g.state(); if (s.over) break;
        await playCannae(g, s, done);
        await g.call('advance', 15);
      }
      let s = await g.state();
      expect(!!s.over, 'the battle ends within ten minutes');
      expect(await g.call('replayMatches'), 'the finished battle equals the replay of its order log');
      s = await g.waitFor((st) => st.screen === 'end', 'the after-action report', 6000);
      const report = await g.page.locator('#screen').innerText();
      expect(/Victory|Defeat/.test(report) && /YOUR GENERALSHIP/.test(report), 'the report shows the result and grades');
      expect(!/Vincere scis/.test(report), 'no historical outcome before you open it');
      await g.shot('report');
      await g.press('endTab', 1);
      expect(/Vincere scis/.test(await g.page.locator('#screen').innerText()), '“What really happened” shows the history');
      await g.shot('history');
      await g.press('watchReplay');
      s = await g.waitFor((st) => st.screen === 'replay', 'the replay');
      await g.call('replaySpeed', 40);
      await g.waitFor((st) => st.replay && !st.replay.playing && st.replay.tick >= st.replay.total, 'the replay to finish', 30000);
      const rf = await g.call('replayFingerprint');
      expect(rf.now === rf.final, `watching the replay frame by frame ends exactly where the battle ended (${rf.now} vs ${rf.final})`);
      const track = await g.page.locator('#track').boundingBox();
      await g.tapAt({ x: track.x + track.width / 2, y: track.y + track.height / 2 });
      s = await g.state();
      expect(Math.abs(s.replay.tick - s.replay.total / 2) < s.replay.total * 0.05, `tapping the middle of the timeline seeks there (${s.replay.tick}/${s.replay.total})`);
      await g.shot('replay-mid');
      await g.press('takeCommand');
      s = await g.waitFor((st) => st.screen === 'battle', 'command handed back');
      expect(s.paused, 'taking command pauses');
      expect(await g.call('replayMatches'), 'the battle you took over is consistent with its log');
      await g.shot('took-command');
    },
  },

  'tutorial-all-lessons': {
    about: 'Complete all seven tutorial lessons with real input.',
    async run(g) {
      await g.page.evaluate(() => window.__worldio.go('menu'));
      await g.press('tutorial');
      let s = await g.waitFor((st) => st.tutorial && st.tutorial.lesson === 0, 'lesson 1');
      const covered = await g.coveredUnits();
      expect(covered.length === 0, `the lesson card hides units you must command: ${covered}`);
      await g.call('act', 'pause'); // keep the field still while we work
      const next = async (n) => { await g.waitFor((st) => st.tutorial && st.tutorial.done, `lesson ${n} complete`); await g.shot(`lesson-${n}-done`); await g.press('nextLesson'); };
      const g2 = await g.unit('gaul2');
      await g.drag([await g.screenOf('gaul2'), await g.worldToScreen(g2.x, g2.y - 40)]); await next(1);
      await g.tapAt(await g.screenOf('gaul1')); await g.page.waitForTimeout(200); await g.press('face');
      const g1 = await g.unit('gaul1');
      await g.tapAt(await g.worldToScreen(g1.x + 120, g1.y - 30)); await next(2);
      await g.tapAt(await g.screenOf('gaul3')); await g.page.waitForTimeout(200); await g.press('hold'); await next(3);
      await g.call('act', 'pause'); // lesson 4 unpaused the enemy
      await g.tapAt(await g.screenOf('gaul2')); await g.page.waitForTimeout(200); await g.press('withdraw'); await next(4);
      await g.call('act', 'pause');
      await g.tapAt(await g.screenOf('gaul1')); await g.page.waitForTimeout(200); await g.press('rally'); await next(5);
      await g.press('formations');
      await g.waitFor((st) => st.screen === 'formations', 'the formations guide');
      await g.press('formBack');
      await next(6);
      s = await g.state();
      expect(s.tutorial.lesson === 6, 'on the last lesson');
      await g.press('nextLesson');
      await g.waitFor((st) => st.screen === 'brief' && !st.tutorial, 'the tutorial hands you to the real briefing');
      await g.shot('tutorial-finished');
    },
  },

  'formations-guide': {
    about: 'Every formation in the guide has its card and a Practice button that deploys it.',
    async run(g) {
      await g.page.evaluate(() => window.__worldio.go('menu'));
      await g.press('formations');
      await g.waitFor((s) => s.screen === 'formations', 'the formations guide');
      const keys = Object.keys(E.FORMATIONS);
      for (let i = 0; i < keys.length; i++) {
        await g.press('fpick', i);
        const text = await g.page.locator('#screen').innerText();
        expect(text.includes(E.FORMATIONS[keys[i]].name) && /USE WHEN/.test(text) && /WATCH OUT/.test(text), `${keys[i]} card is complete`);
      }
      await g.shot('formations-last');
      await g.press('practice');
      const s = await g.waitFor((st) => st.screen === 'deploy', 'practice deployment');
      expect(s.formation === keys[keys.length - 1], `Practice deploys that formation (${s.formation})`);
    },
  },

  'mac-controls': {
    devices: ['mac'],
    about: 'Box-select, right-click to command, and the keyboard shortcuts.',
    async run(g) {
      await battle(g);
      await g.press('closeDispatch');
      const a = await g.worldToScreen(200, 230), b = await g.worldToScreen(700, 300);
      await g.drag([a, b]);
      let s = await g.state();
      expect(s.sel.length >= 5, `dragging a box on empty ground selects several units (${s.sel})`);
      const log0 = s.log;
      await g.page.mouse.click((a.x + b.x) / 2, a.y - 40, { button: 'right' }); await g.frames(2);
      s = await g.state();
      expect(s.log > log0, 'right-click sends the selection');
      await g.page.keyboard.press('1'); s = await g.state();
      expect(s.sel.length === 1, 'number keys select a unit');
      const log1 = s.log; await g.page.keyboard.press('h'); s = await g.state();
      expect(s.log === log1 + 1 && s.lastLogged.type === 'hold', 'H holds');
      await g.page.keyboard.press('Escape'); expect((await g.state()).sel.length === 0, 'Esc deselects');
      await g.page.keyboard.press(' '); expect(!(await g.state()).paused, 'Space resumes');
      await g.page.keyboard.press(' '); expect((await g.state()).paused, 'Space pauses');
      await g.shot('mac-panel');
      await g.press('quitAsk'); await g.press('quitAsk');
      await g.waitFor((st) => st.screen === 'menu', 'quit to the menu');
    },
  },

  'same-battle-in-this-browser': {
    browsers: ['chromium', 'webkit'],
    devices: ['phone'],
    about: "This browser's JavaScript engine replays the committed battle to the same fingerprints as Node (Safari = your iPhone).",
    async run(g) {
      for (const [tick, fp] of Object.entries(golden.fingerprints)) {
        const got = await g.call('simulateFingerprint', golden.setup, golden.log, Number(tick));
        expect(got === fp, `tick ${tick}: ${got} here vs ${fp} in Node`);
      }
    },
  },
};

/** A simple Hannibal plan driven through the UI's order path. */
async function playCannae(g, s, done) {
  const units = await g.units(), by = Object.fromEntries(units.map((u) => [u.id, u]));
  const send = (id, o) => g.call('order', [id], o);
  const ok = (id) => by[id] && by[id].state === 'ok';
  const idle = (id) => ok(id) && !by[id].order && !by[id].pending;
  const romans = units.filter((u) => u.side === E.R && u.state === 'ok' && u.type !== 'general');
  const nearest = (id) => romans.slice().sort((a, b) => Math.hypot(a.x - by[id].x, a.y - by[id].y) - Math.hypot(b.x - by[id].x, b.y - by[id].y))[0];
  if (!done.start) { done.start = 1; await send('hasdrubal', { type: 'charge', target: 'rcav' }); await send('numid', { type: 'charge', target: 'acav' }); }
  for (const id of ['hasdrubal', 'numid']) if (idle(id) && nearest(id)) await send(id, { type: 'charge', target: nearest(id).id });
  for (const id of ['gaul1', 'gaul2', 'gaul3']) if (ok(id) && !done[id] && /Engaged/.test(s.panel + '') === false && by[id].morale < 70) { done[id] = 1; await send(id, { type: 'withdraw', left: 40 }); }
  if (s.tick > 1500) for (const id of ['afrL', 'afrR']) if (idle(id) && nearest(id)) await send(id, { type: 'charge', target: nearest(id).id });
  const h = by.hannibal;
  if (h && h.state === 'ok' && h.order !== 'rally') {
    const w = units.find((u) => u.side === E.P && u.type === 'lineInf' && (u.state === 'routing' || (u.state === 'ok' && u.morale < 30)));
    if (w) await send('hannibal', { type: 'rally', target: w.id });
  }
}
