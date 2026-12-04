// Product scenarios: each one plays part of the real game in a real browser, asserts on what
// the player would see, and saves screenshots. docs/FEATURES.md maps features to scenarios.
import { readFileSync } from 'node:fs';
import E from '../src/engine.js';
import * as K from '../src/campaign.js';
import { expect, ROOT } from './harness.mjs';
import { join } from 'node:path';

const golden = JSON.parse(readFileSync(join(ROOT, 'test/fixtures/golden.json'), 'utf8'));
const ABILITY_IDS = Object.keys(E.ABILITIES);
const battlesGolden = JSON.parse(readFileSync(join(ROOT, 'test/fixtures/battles.json'), 'utf8'));

/** Saves a Mythical life (or none) as the game would and reloads, as if the player came back later. */
async function seedLife(g, saved) {
  await g.page.evaluate((v) => { if (v) localStorage.setItem('worldio.myth', JSON.stringify(v)); else localStorage.removeItem('worldio.myth'); }, saved);
  const u = new URL(g.page.url()); u.search = '?myth'; // the game itself, not a preview link, with paused Mythical mode opened
  await g.page.goto(u.href); await g.page.waitForFunction(() => !!window.__worldio);
}
/** A life that has won Chaeronea and has its next season to decide. */
function lifeAfterChaeronea(name = 'Arion') {
  const meta = K.newMeta(); let life = K.newLife(meta, { seed: 7, name });
  life = K.afterBattle(life, { win: true, fell: false, survivors: Object.fromEntries(life.army.map((u) => [u.id, u.men * 0.85])), outnumbered: 1.1, ambush: false, routed: false, bold: false }).life;
  return { meta, life };
}
/** Everyone in, again and again, until the battle is decided (the satraps never come to you). */
const fightItOut = (g) => g.page.evaluate(() => {
  const w = /** @type {any} */ (window).__worldio;
  for (let i = 0; i < 900 && !w.state().over; i++) {
    const U = w.units(), foes = U.filter((e) => e.side === 'rome' && e.state === 'ok' && e.type !== 'general');
    for (const u of U) if (u.side === 'carthage' && u.type !== 'general' && u.state === 'ok' && !u.order && !u.pending) {
      const t = foes.sort((a, c) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(c.x - u.x, c.y - u.y))[0];
      if (t) w.order([u.id], { type: 'charge', target: t.id });
    }
    w.advance(60);
  }
  return w.state().over;
});
const savedLife = (g) => g.page.evaluate(() => JSON.parse(localStorage.getItem('worldio.myth') || 'null'));

/** Starts a paused battle from deployment with the given formation. */
async function battle(g, formation = 'line') {
  await g.call('startDeploy', formation);
  await g.press('begin');
  return g.waitFor((s) => s.screen === 'battle' && s.paused, 'a paused battle');
}

export const scenarios = {
  'menu-to-deployment': {
    about: 'Menu → campaign → the Trebia chapter (with its question) → deployment; later chapters stay locked.',
    async run(g) {
      let s = await g.state();
      expect(s.screen === 'menu', `starts on the menu, not ${s.screen}`);
      await g.shot('menu');
      await g.press('begin-campaign');
      s = await g.waitFor((st) => st.screen === 'campaign', 'the campaign');
      const camp = await g.page.locator('#screen').innerText();
      expect(/Hannibal’s War/.test(camp) && /READ THE CHAPTER/.test(camp), 'the campaign opens on the first chapter');
      expect((await g.page.locator('[data-act="libPick"][data-k="trasimene"] svg[aria-label="locked"]').count()) === 1, 'Trasimene is locked until the Trebia debrief');
      expect((await g.page.locator('[data-act="libPick"][data-k="cannae"] svg[aria-label="locked"]').count()) === 1, 'Cannae is locked for a new player');
      await g.shot('campaign');
      await g.press('libPick', 1);
      expect(/Finish the debrief of The Trebia/.test(await g.page.locator('#screen').innerText()), 'a locked chapter says what opens it');
      await g.press('libPick', 0);
      await g.press('openChapter');
      s = await g.waitFor((st) => st.screen === 'chapter', 'the chapter');
      for (let i = 0; i < 6 && (await g.page.locator('[data-act="chapterNext"]').count()); i++) {
        const text = await g.page.locator('#screen').innerText();
        expect(!/perished|Placentia|ten thousand in number/.test(text), 'the chapter never tells how the battle ended');
        await g.shot(`chapter-${i + 1}`); await g.press('chapterNext');
      }
      let text = await g.page.locator('#screen').innerText();
      expect(/COMMANDER’S QUESTION/.test(text), 'the last page asks the commander’s question');
      expect(await g.page.locator('[data-act="toDeploy"]').isDisabled(), 'you cannot deploy before answering');
      await g.press('answer', 0);
      text = await g.page.locator('#screen').innerText();
      expect(/Not quite/.test(text) && await g.page.locator('[data-act="toDeploy"]').isDisabled(), 'a wrong answer explains nothing away and keeps you here');
      await g.press('answer', 1);
      expect(/Right\./.test(await g.page.locator('#screen').innerText()), 'the right answer is explained');
      await g.shot('question-answered');
      expect((await g.state()).progress.read.trebia, 'answering marks the chapter read');
      await g.press('toDeploy');
      s = await g.waitFor((st) => st.screen === 'deploy' && st.scenario === 'trebia', 'the Trebia deployment');
      const drawn = await g.drawn();
      expect(drawn.includes('celts') && drawn.includes('leg1'), `both armies are drawn: ${drawn}`);
      expect(/TREBIA/.test(s.top), `the top bar names the battle (${s.top})`);
      await g.shot('deployment');
    },
  },

  'cannae-briefing-for-returning-players': {
    about: 'Someone who played Cannae before the library keeps it open; its chapter carries the sourced briefing; their right wing is unscouted.',
    async run(g) {
      await g.page.evaluate(() => { localStorage.setItem('worldio.last', JSON.stringify({ scenario: 'cannae', setup: [], log: [], tick: 0, over: { win: false, reason: 'x' }, final: '', events: [] })); localStorage.removeItem('worldio.progress'); });
      await g.page.reload(); await g.page.waitForFunction(() => !!window.__worldio);
      await g.press('begin-campaign');
      await g.press('libPick', 2);
      let text = await g.page.locator('#screen').innerText();
      expect(/READY TO FIGHT/.test(text), 'Cannae is open and ready for a returning player');
      await g.press('openChapter');
      await g.press('chapterNext');
      text = await g.page.locator('#screen').innerText();
      expect(text.includes('POLYBIUS 3.113') && text.includes('Gisco'), 'the Cannae chapter shows its sourced quotes');
      await g.shot('briefing');
      await g.press('chapterNext'); await g.press('answer', 1); await g.press('toDeploy');
      await g.waitFor((st) => st.screen === 'deploy' && st.scenario === 'cannae', 'Cannae deployment');
      const drawn = await g.drawn();
      expect(drawn.includes('leg0') && drawn.includes('afrL'), `legions and your army are drawn in deployment: ${drawn}`);
      expect(!drawn.includes('acav'), 'the unscouted Roman allied horse is not drawn before battle');
      await g.shot('deployment');
    },
  },

  'alexander-campaign': {
    about: 'Menu → Alexander’s Wars: eight chapters on the road, Chaeronea open and the rest locked; its chapter (sourced, no outcome, a commander’s question) leads to a deployment where your general is Alexander and there are no legend abilities; fought and debriefed, it opens the Granicus. Mythical General is greyed out on the menu.',
    async run(g) {
      await g.page.evaluate(() => localStorage.removeItem('worldio.progress'));
      await g.page.reload(); await g.page.waitForFunction(() => !!window.__worldio);
      expect(await g.page.locator('[data-act="mythStart"]').isDisabled(), 'Mythical General is paused: its card is greyed out and does nothing');
      expect(/Alexander’s Wars/.test(await g.page.locator('#screen').innerText()), 'the History card names Alexander’s Wars');
      await g.shot('menu');
      await g.press('begin-campaign'); await g.press('openAlexander');
      await g.waitFor((st) => st.screen === 'alexander', 'Alexander’s Wars');
      let text = await g.page.locator('#screen').innerText();
      expect(/Alexander’s Wars/.test(text) && /338–326 BC/.test(text) && /READ THE CHAPTER/.test(text), 'the campaign opens on Chaeronea');
      expect((await g.page.locator('[data-act="libPick"]').count()) === 8, 'eight battles on the road');
      for (const id of ['granicus', 'issus', 'tyre', 'gaugamela', 'persianGate', 'jaxartes', 'hydaspes']) expect((await g.page.locator(`[data-act="libPick"][data-k="${id}"] svg[aria-label="locked"]`).count()) === 1, `${id} is locked for a new player`);
      await g.shot('campaign');
      await g.press('openChapter'); await g.waitFor((st) => st.screen === 'chapter' && st.scenario === 'chaeronea', 'the Chaeronea chapter');
      for (let i = 0; i < 6 && (await g.page.locator('[data-act="chapterNext"]').count()); i++) {
        text = await g.page.locator('#screen').innerText();
        expect(!/first to break|Perish miserably|Greece is Macedon/.test(text), 'the chapter never tells how the battle ended');
        if (i === 0) expect(/PLUTARCH, ALEXANDER 6\.5/.test(text), 'the chapter’s quote is cited by book and section');
        await g.shot(`chapter-${i + 1}`); await g.press('chapterNext');
      }
      expect(await g.page.locator('[data-act="toDeploy"]').isDisabled(), 'you cannot deploy before answering');
      await g.press('answer', 1); await g.shot('question-answered');
      await g.press('toDeploy');
      await g.waitFor((st) => st.screen === 'deploy' && st.scenario === 'chaeronea', 'the Chaeronea deployment');
      expect((await g.unit('you')).name === 'Alexander', 'your general is Alexander');
      await g.shot('deployment');
      await g.press('begin'); const s = await g.waitFor((st) => st.screen === 'battle', 'battle');
      expect(s.legend === null && (await g.page.locator('[data-act="ability"]').count()) === 0, 'a History battle has no legend abilities');
      // a fought battle (campaign-gating-and-debrief fights one to its end): its debrief waits in the library
      await g.page.evaluate(() => localStorage.setItem('worldio.progress', JSON.stringify({ read: { chaeronea: true }, fought: { chaeronea: { win: true } }, debriefed: {}, legacy: false })));
      await g.page.reload(); await g.page.waitForFunction(() => !!window.__worldio);
      await g.press('begin-campaign'); await g.press('openAlexander');
      expect(/DEBRIEF WAITING/.test(await g.page.locator('#screen').innerText()), 'a fought battle’s debrief is waiting');
      await g.press('openDebrief'); await g.waitFor((st) => st.screen === 'debrief', 'the debrief');
      expect(/PLUTARCH, ALEXANDER 9\.2/.test(await g.page.locator('#screen').innerText()), 'the debrief is sourced');
      await g.shot('debrief');
      while (await g.page.locator('[data-act="debriefNext"]').count()) await g.press('debriefNext');
      await g.press('finishDebrief');
      await g.waitFor((x) => x.screen === 'alexander', 'back in Alexander’s Wars');
      expect(/A new chapter is open: The Granicus/.test(await g.page.locator('#screen').innerText()), 'finishing the debrief opens the Granicus');
      await g.shot('granicus-open');
    },
  },

  'campaign-gating-and-debrief': {
    about: 'Fight a battle to its end; the debrief opens only then, and finishing it opens the next chapter.',
    async run(g) {
      await g.call('deployBattle', 'trebia');
      await g.press('begin');
      await g.waitFor((st) => st.screen === 'battle', 'battle');
      expect(!/perished|Placentia/.test(await g.page.locator('body').innerText()), 'no outcome during battle');
      await g.call('advance', 18000);
      const s = await g.waitFor((st) => st.screen === 'end', 'the after-action report', 6000);
      expect(!!s.progress.fought.trebia, 'the battle counts as fought');
      let report = await g.page.locator('#screen').innerText();
      expect(/YOUR GENERALSHIP/.test(report) && !/Placentia/.test(report), 'the report shows grades but not the history');
      await g.shot('report');
      await g.press('endTab', 1);
      report = await g.page.locator('#screen').innerText();
      expect(/Placentia|ten thousand/.test(report), '“What really happened” shows the debrief');
      await g.shot('debrief-1');
      while (await g.page.locator('[data-act="debriefNext"]').count()) await g.press('debriefNext');
      await g.shot('debrief-last');
      await g.press('finishDebrief');
      const st = await g.waitFor((x) => x.screen === 'campaign', 'back in the campaign');
      expect(st.progress.debriefed.trebia, 'the debrief is recorded');
      expect((await g.page.locator('[data-act="libPick"][data-k="trasimene"] svg[aria-label="locked"]').count()) === 0, 'Trasimene is now open');
      expect(/READ THE CHAPTER/.test(await g.page.locator('#screen').innerText()), 'and selected, ready to read');
      expect(/A new chapter is open: Lake Trasimene/.test(await g.page.locator('#screen').innerText()), 'the new chapter is announced');
      await g.shot('trasimene-open');
    },
  },

  'every-battle-plays': {
    about: 'Trebia, Trasimene, Zama, Pharsalus and the Mythical battles each deploy, fight, draw both armies and replay exactly.',
    async run(g) {
      for (const id of ['trebia', 'trasimene', 'zama', 'pharsalus', 'issus', 'gaugamela', 'tyre', 'persianGate', 'jaxartes', 'hydaspes']) {
        await g.call('deployBattle', id);
        let s = await g.state();
        expect(s.screen === 'deploy' && s.scenario === id, `${id} deploys`);
        await g.shot(`${id}-deploy`);
        await g.press('begin');
        s = await g.waitFor((st) => st.screen === 'battle' && st.paused, `${id} battle`);
        expect(s.dispatch === 'start', `${id} opens with its dispatch`);
        const covered = await g.coveredUnits();
        expect(covered.length === 0, `${id}: the opening dispatch hides your units: ${covered}`);
        const units = await g.units(), drawn = await g.drawn();
        const mine = units.filter((u) => u.side === E.P && u.state !== 'dead').map((u) => u.id);
        expect(mine.every((id2) => drawn.includes(id2)), `${id}: all your units are drawn (${mine.filter((x) => !drawn.includes(x))})`);
        expect(units.filter((u) => u.side === E.R && !u.seen).every((u) => !drawn.includes(u.id)), `${id}: unseen enemies are not drawn`);
        await g.shot(`${id}-start`);
        await g.press('closeDispatch');
        const foe = units.find((u) => u.side === E.R && u.type !== 'general');
        const first = units.find((u) => u.side === E.P && u.type !== 'general' && u.type !== 'elephant');
        await g.call('order', [first.id], { type: 'charge', target: foe.id });
        await g.call('advance', 900);
        expect(await g.call('replayMatches'), `${id}: the live battle equals the replay of its order log`);
        await g.shot(`${id}-fighting`);
      }
    },
  },

  'iphone-fit': {
    devices: ['iphone11', 'iphone15pro', 'iphoneSE', 'iphone11safari'],
    about: 'On real iPhone sizes (notch and home indicator included), nothing you must see or touch is cut off, on any screen.',
    async run(g) {
      const problems = [];
      const check = async (where) => { await g.frames(3); problems.push(...(await g.fitProblems(where))); await g.shot(where); };
      await check('menu');
      await g.press('begin-campaign'); await check('campaign');
      await g.press('libPick', 3); await check('campaign-locked-card');
      await g.press('openCaptains'); await check('captains');
      await g.press('openChapter'); await check('chapter-1');
      await g.press('chapterNext'); await check('chapter-2');
      await g.press('chapterNext'); await g.press('answer', 0); await check('chapter-question');
      for (const id of ['cannae', 'trebia', 'trasimene', 'zama', 'pharsalus', 'chaeronea', 'granicus']) {
        await g.call('deployBattle', id, id === 'cannae' ? 'crescent' : null);
        await check(`${id}-deploy`);
        const mine = (await g.units()).find((u) => u.side === E.P && u.type !== 'general');
        await g.tapAt(await g.screenOf(mine.id)); await check(`${id}-deploy-unit`);
        await g.press('begin'); await g.waitFor((st) => st.screen === 'battle', 'battle');
        await check(`${id}-battle`);
        await g.press('closeDispatch');
        await g.call('advance', 300);
        const u = (await g.units()).find((x) => x.side === E.P && x.type !== 'general' && x.state === 'ok');
        await g.tapAt(await g.screenOf(u.id)); await g.page.waitForTimeout(200);
        await check(`${id}-unit-panel`);
        const gen = (await g.units()).find((x) => x.side === E.P && x.type === 'general');
        await g.tapAt(await g.screenOf(gen.id)); await g.page.waitForTimeout(200);
        await check(`${id}-general-panel`);
      }
      await g.call('deployBattle', 'trebia'); await g.press('begin');
      await g.waitFor((st) => st.screen === 'battle', 'battle');
      await g.call('advance', 18000);
      await g.waitFor((st) => st.screen === 'end', 'the report', 6000);
      await check('report');
      await g.press('endTab', 1); await check('debrief');
      await g.press('watchReplay'); await g.waitFor((st) => st.screen === 'replay', 'the replay'); await check('replay');
      await g.call('go', 'menu'); await g.press('tutorial'); await check('tutorial');
      await g.call('go', 'formations'); await check('formations');
      // a Mythical battle: the pre-battle choices, the legend buttons, and a unit card with its ability buttons
      await g.page.goto(new URL('?play=chaeronea', g.page.url()).href); await g.page.waitForFunction(() => !!window.__worldio);
      await g.waitFor((st) => st.screen === 'prebattle', 'the pre-battle screen'); await check('prebattle');
      const goBox = await g.page.locator('[data-act="preGo"]').boundingBox();
      if (goBox.y + goBox.height > g.page.viewportSize().height - g.safe.bottom + 0.5) problems.push('prebattle: the march button is below the screen');
      await g.press('preAbility', ABILITY_IDS.indexOf('sandals')); await g.press('preAbility', ABILITY_IDS.indexOf('shield')); await g.press('preGo');
      await g.waitFor((st) => st.screen === 'deploy', 'deployment'); await check('chaeronea-legend-deploy');
      await g.press('begin'); await g.waitFor((st) => st.screen === 'battle', 'battle'); await g.press('closeDispatch'); await check('chaeronea-legend-battle');
      await g.tapAt(await g.screenOf('phalanxC')); await g.page.waitForTimeout(250); await check('chaeronea-legend-unit-panel');
      // a Mythical life's screens
      await seedLife(g, null); await check('menu-modes');
      await g.press('mythStart'); await check('myth-era');
      await g.press('mythBirth'); await g.page.locator('#mythName').fill('Arion'); await check('myth-birth');
      await g.press('mythBegin'); await check('myth-map');
      const later = lifeAfterChaeronea(); await seedLife(g, later);
      await g.press('mythStart'); await g.page.locator('[data-act="decide"][data-k="approach"]').click(); await check('myth-map-approach');
      const last = await g.page.locator('[data-act="choose"]').last().boundingBox();
      if (!last) problems.push('myth-map: no route to choose');
      await g.page.locator('[data-act="choose"][data-route="coast"]').click(); await g.press('toBattle'); await check('myth-prebattle-granicus');
      later.life.age = 49; await seedLife(g, later);
      await g.press('mythStart'); await g.page.locator('[data-act="decide"][data-k="rest"]').click(); await g.page.locator('[data-act="choose"]').first().click();
      await g.waitFor((st) => st.screen === 'mythLegacy', 'the legacy'); await check('myth-legacy');
      expect(problems.length === 0, problems.join('\n'));
    },
  },

  'rotating-the-phone-refits-the-field': {
    devices: ['iphone11'],
    about: 'Opening in portrait and turning the phone sideways (or Safari changing its bars) re-fits the battlefield.',
    async run(g) {
      await g.page.setViewportSize({ width: 414, height: 896 });
      await g.call('deployBattle', 'cannae', 'crescent');
      await g.page.waitForTimeout(200);
      await g.page.setViewportSize({ width: 896, height: 414 });
      await g.page.waitForTimeout(300);
      const problems = await g.fitProblems('after rotating');
      expect(problems.length === 0, problems.join('\n'));
      await g.shot('rotated');
      await g.page.setViewportSize({ width: 896, height: 340 });
      await g.page.waitForTimeout(300);
      const p2 = await g.fitProblems('after Safari shows its bars');
      expect(p2.length === 0, p2.join('\n'));
    },
  },

  'formations-and-ambush': {
    about: 'Pick a formation, drag a unit into dead ground, set an ambush, and it stays hidden into battle.',
    async run(g) {
      await g.call('startDeploy', 'line');
      const before = await g.unit('gaul2');
      await g.press('formation', E.PRESETS.indexOf('crescent'));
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
      await g.drag([f1, { x: f1.x, y: f1.y - 70 }, { x: f1.x + 4, y: f1.y - 3 }]);
      expect((await g.state()).log === s.log, 'dragging back onto the unit cancels');
      expect((await g.page.locator('#toasts').innerText()).includes('Order cancelled'), 'cancelling says so');
      // a curved drag gives a straight order to where you let go, never a route
      const g3 = await g.unit('gaul3'), from3 = await g.screenOf('gaul3');
      await g.drag([from3, { x: from3.x + 60, y: from3.y - 30 }, { x: from3.x - 50, y: from3.y - 60 }, await g.worldToScreen(g3.x - 30, g3.y - 70)]);
      s = await g.state();
      expect(s.lastLogged.unit === 'gaul3' && s.lastLogged.type === 'move', `a curved drag sends a straight move (${JSON.stringify(s.lastLogged)})`);
      const leg = await g.unit('leg1');
      await g.drag([await g.screenOf('afrL'), await g.worldToScreen(leg.x, leg.y)]);
      s = await g.state();
      expect(s.lastLogged.unit === 'afrL' && s.lastLogged.type === 'charge', `dragging onto an enemy charges it (${JSON.stringify(s.lastLogged)})`);
      await g.call('advance', 60);
      expect(await g.call('replayMatches'), 'the live battle equals the replay of its order log');
    },
  },

  'recall-toast-does-not-outlive-its-battle': {
    devices: ['phone', 'mac', 'iphone11'],
    about: 'Send an order, quit before the messenger arrives, deploy again: no Recall toast is left over (regression: it stayed, and its Recall did nothing).',
    async run(g) {
      await battle(g);
      await g.press('closeDispatch');
      const from = await g.screenOf('gaul2'), u = await g.unit('gaul2');
      await g.drag([from, await g.worldToScreen(u.x, u.y - 60)]);
      expect((await g.page.locator('.toast.recall').count()) === 1, 'the order shows its Recall toast');
      expect((await g.unit('gaul2')).pending === 1, 'the messenger is still riding');
      await g.shot('order-sent');
      await g.press('quitAsk'); await g.press('quitAsk');
      await g.waitFor((s) => s.screen === 'menu', 'the menu');
      await g.call('startDeploy', 'line');
      await g.waitFor((s) => s.screen === 'deploy', 'a new deployment');
      expect((await g.page.locator('.toast.recall').count()) === 0, 'no Recall toast from the last battle in the new deployment');
      await g.shot('deployment-clean');
      await g.press('begin');
      const s = await g.waitFor((st) => st.screen === 'battle', 'the new battle');
      expect((await g.page.locator('.toast.recall').count()) === 0 && s.log === 0, 'the new battle starts with no toast and an empty order log');
      await g.page.keyboard.press('r');
      expect((await g.state()).log === 0, 'R recalls nothing from the old battle');
    },
  },

  'chaeronea-preview-plays': {
    devices: ['phone', 'mac', 'iphone11'],
    about: 'The ?play=chaeronea preview (not on the menu) leads through the pre-battle screen to Chaeronea; missile troops show ammunition and their arc, both sides shoot, the battle replays exactly, and the debrief is sourced.',
    async run(g) {
      await g.page.goto(new URL('?play=chaeronea', g.page.url()).href);
      await g.page.waitForFunction(() => !!window.__worldio);
      await g.waitFor((st) => st.screen === 'prebattle', 'the pre-battle screen');
      await g.press('preAbility', 0); await g.press('preAbility', 1); await g.press('preGo');
      await g.waitFor((st) => st.screen === 'deploy' && st.scenario === 'chaeronea', 'the Chaeronea deployment');
      await g.page.waitForTimeout(250); // the panel re-renders every 150 ms
      let s = await g.state();
      const mine = (await g.units()).filter((u) => u.side === E.P).map((u) => u.id), drawn = await g.drawn();
      expect(mine.every((id) => drawn.includes(id)), `all your units are drawn: ${mine.filter((id) => !drawn.includes(id))}`);
      expect(/CHAERONEA/.test(s.top) && /Sacred Band/.test(s.panel), 'the top bar and scout report name the battle');
      await g.tapAt(await g.screenOf('archers')); await g.page.waitForTimeout(200);
      s = await g.state();
      expect(/24 volleys of arrows/.test(s.panel), `the deployment panel gives the archers' ammunition (${s.panel})`);
      await g.shot('deploy-archers');
      await g.press('begin');
      s = await g.waitFor((st) => st.screen === 'battle' && st.paused, 'the battle');
      expect(s.dispatch === 'start', 'the opening dispatch');
      expect((await g.coveredUnits()).length === 0, 'the opening dispatch hides none of your units');
      await g.press('closeDispatch');
      await g.call('order', ['archers'], { type: 'charge', target: 'greekJav' });
      await g.call('advance', 1200);
      s = await g.state();
      const vol = s.events.filter((k) => k === 'volley').length;
      expect(vol >= 4, `volleys were loosed (${vol})`);
      await g.tapAt(await g.screenOf('archers')); await g.page.waitForTimeout(200);
      s = await g.state();
      expect(/of 24 volleys/.test(s.panel) && /(Shoot at|Shooting at|Falling back|Out of|Waiting)/.test(s.panel), `the archers' panel shows ammunition and what they do (${s.panel})`);
      await g.shot('archers-panel-in-battle');
      expect(await g.call('replayMatches'), 'the live battle equals the replay of its order log');
      await g.call('go', 'menu');
      const menu = await g.page.locator('#screen').innerText();
      expect(/Be born a legend/.test(menu) && !/Chaeronea/i.test(menu), 'the menu offers the Mythical General, not a preview battle');
      await g.page.goto(new URL('?play=chaeronea', g.page.url()).href);
      await g.page.waitForFunction(() => !!window.__worldio);
      await g.waitFor((st) => st.screen === 'prebattle', 'the pre-battle screen again');
      await g.press('preAbility', 0); await g.press('preAbility', 1); await g.press('preGo');
      await g.waitFor((st) => st.screen === 'deploy', 'the deployment again');
      await g.press('begin'); await g.waitFor((st) => st.screen === 'battle', 'battle');
      await g.call('advance', 60000); // left alone, your army is ground down in about 25 minutes
      await g.waitFor((st) => st.screen === 'end', 'the after-action report', 8000);
      await g.press('endTab', 1);
      const text = await g.page.locator('#screen').innerText();
      expect(/PLUTARCH, ALEXANDER 9\.2/.test(text), 'the debrief credits the legend to Plutarch');
      await g.shot('debrief');
    },
  },

  'granicus-preview-plays': {
    devices: ['phone', 'mac', 'iphone11'],
    about: 'The ?play=granicus preview on the misty ground (a night march): the river, the steep bank and the fords are painted; the scout report names the ground; mist over the river hides your men from the enemy until he is close; the battle replays exactly, and the debrief is sourced.',
    async run(g) {
      await g.page.goto(new URL('?play=granicus&ground=mist', g.page.url()).href);
      await g.page.waitForFunction(() => !!window.__worldio);
      await g.waitFor((st) => st.screen === 'prebattle', 'the pre-battle screen');
      let s = await g.state();
      expect(/The Granicus/.test(await g.page.locator('#screen').innerText()), 'the pre-battle screen names the battle');
      await g.shot('prebattle');
      await g.press('preAbility', 0); await g.press('preAbility', 1); await g.press('preGo');
      await g.waitFor((st) => st.screen === 'deploy' && st.scenario === 'granicus', 'the Granicus deployment');
      await g.page.waitForTimeout(250);
      s = await g.state();
      expect(/GRANICUS/.test(s.top) && /Mist lies on the river/.test(s.panel), `the scout report names the ground (${s.panel.slice(0, 160)})`);
      const mine = (await g.units()).filter((u) => u.side === E.P).map((u) => u.id), drawn = await g.drawn();
      expect(mine.every((id) => drawn.includes(id)), `all your units are drawn: ${mine.filter((id) => !drawn.includes(id))}`);
      await g.shot('deploy-mist');
      await g.press('begin');
      s = await g.waitFor((st) => st.screen === 'battle' && st.paused, 'the battle');
      expect(s.dispatch === 'start', 'the opening dispatch');
      await g.press('closeDispatch');
      await g.call('order', ['phalanxC'], { type: 'move', x: 350, y: 212 });
      await g.call('advance', 900);
      const ph = (await g.units()).find((u) => u.id === 'phalanxC');
      expect(ph.y < 228 && ph.veiled, `the phalanx in the river mist is hidden from the enemy (y ${Math.round(ph.y)}, veiled ${ph.veiled})`);
      await g.tapAt(await g.screenOf('phalanxC')); await g.page.waitForTimeout(200);
      await g.shot('in-the-mist');
      expect(await g.call('replayMatches'), 'the live battle equals the replay of its order log');
      await fightItOut(g);
      await g.waitFor((st) => st.screen === 'end', 'the after-action report', 8000);
      await g.press('endTab', 1);
      const text = await g.page.locator('#screen').innerText();
      expect(/ARRIAN 1\.15\.1/.test(text), 'the debrief cites Arrian');
      await g.shot('debrief');
    },
  },

  'mythical-life': {
    devices: ['phone', 'mac', 'iphone11'],
    about: 'A Mythical General life from the menu: choose Macedon, name the child, march from the map to Chaeronea, fight, come back to the map with the result applied and saved; a season decision passes a year; reloading continues the life; at fifty the legacy screen gives an epithet and the real Alexander, and Be born again starts life two.',
    async run(g) {
      await seedLife(g, null);
      await g.shot('menu');
      await g.press('mythStart'); await g.waitFor((st) => st.screen === 'mythEra', 'the ages');
      let text = await g.page.locator('#screen').innerText();
      expect(/Macedon/.test(text) && (text.match(/Not built yet/g) || []).length === 3, 'Macedon is open, the other three ages are not built yet');
      await g.shot('era');
      await g.press('mythBirth'); await g.waitFor((st) => st.screen === 'mythBirth', 'the birth');
      expect(await g.page.locator('[data-act="mythBegin"]').isDisabled(), 'no life without a name');
      await g.page.locator('#mythName').fill('Arion');
      expect(/Arion/.test(await g.page.locator('#namePreview').innerText()), 'the name appears as the world will remember it');
      expect(/PLUTARCH TELLS IT · ALEXANDER 3/.test(await g.page.locator('#screen').innerText()), 'the birth story is credited to Plutarch');
      await g.shot('birth');
      await g.press('mythBegin'); await g.waitFor((st) => st.screen === 'mythMap', 'the map');
      text = await g.page.locator('#screen').innerText();
      expect(/Age 18 · 338 BC/.test(text) && /A BATTLE IS WAITING/.test(text) && /Chaeronea/.test(text), `the life starts at 18, on the eve of Chaeronea (${text.slice(0, 120)})`);
      await g.shot('map-first');
      await g.press('toBattle'); await g.waitFor((st) => st.screen === 'prebattle', 'the pre-battle screen');
      expect(/Athens and Thebes/.test(await g.page.locator('#screen').innerText()), 'the stakes name the cities a win takes');
      await g.press('preAbility', 0); await g.press('preAbility', 1); await g.press('preGo');
      await g.waitFor((st) => st.screen === 'deploy' && st.scenario === 'chaeronea', 'the deployment');
      await g.press('begin'); await g.waitFor((st) => st.screen === 'battle', 'the battle'); await g.press('closeDispatch');
      const over = await fightItOut(g);
      await g.waitFor((st) => st.screen === 'end', 'the report', 8000);
      expect(!(await g.page.locator('[data-act="playAgain"]').count()), 'a life’s battle cannot be fought again');
      await g.shot('report');
      let saved = await savedLife(g);
      expect(saved.life && !saved.life.pending && saved.life.age > 18 && (over.win ? saved.life.wins === 1 : saved.life.losses === 1), `the result is in the saved life (${JSON.stringify(over)}, age ${saved.life && saved.life.age})`);
      await g.press('toMap'); await g.waitFor((st) => st.screen === 'mythMap', 'the map again');
      text = await g.page.locator('.mside').innerText();
      expect(over.win ? /You won at Chaeronea/.test(text) : /beaten at Chaeronea/.test(text), `the season's news (${text.slice(0, 120)})`);
      await g.shot('map-after-battle');
      // a season: Rest takes the year
      const age = saved.life.age;
      await g.page.locator('[data-act="decide"][data-k="rest"]').click(); await g.page.locator('[data-act="choose"]').first().click();
      saved = await savedLife(g);
      expect(saved.life.age === age + 1 && saved.life.army.every((u) => u.men === u.maxMen), 'Rest passed a year and brought the army back to strength');
      await seedLife(g, saved); // a reload: the life carries on where it was
      expect((await g.page.locator('[data-act="mythStart"]').innerText()).includes(`Continue: Arion, age ${age + 1}`), 'the menu offers to continue the life');
      await g.press('mythStart'); await g.waitFor((st) => st.screen === 'mythMap', 'the map after a reload');
      // the end of a life: fifty years old
      saved.life.age = 49; saved.life.pending = null; await seedLife(g, saved);
      await g.press('mythStart'); await g.page.locator('[data-act="decide"][data-k="rest"]').click(); await g.page.locator('[data-act="choose"]').first().click();
      await g.waitFor((st) => st.screen === 'mythLegacy', 'the legacy screen');
      text = await g.page.locator('#screen').innerText();
      expect(/Arion the /.test(text) && /THE REAL ALEXANDER/.test(text) && /Lived to fifty/.test(text), `the legacy names an epithet and the real Alexander (${text.slice(0, 160)})`);
      saved = await savedLife(g);
      expect(saved.life === null && saved.meta.lives === 1 && saved.meta.abilities.length === 4, 'the life is over and earned a fourth ability for the next');
      await g.shot('legacy');
      await g.press('mythBirth'); await g.waitFor((st) => st.screen === 'mythBirth', 'a second birth');
      expect(/Life 2\./.test(await g.page.locator('#screen').innerText()), 'the next life knows it is the second');
    },
  },

  'prebattle-and-abilities': {
    devices: ['phone', 'mac', 'iphone11'],
    about: 'Before Chaeronea: a doctrine and exactly two legend abilities; the army deploys by the doctrine; in battle the abilities fire from their buttons and from the unit card, Oracle rewinds, and the live battle still equals its replay.',
    async run(g) {
      const open = async () => { await g.page.goto(new URL('?play=chaeronea', g.page.url()).href); await g.page.waitForFunction(() => !!window.__worldio); return g.waitFor((st) => st.screen === 'prebattle', 'the pre-battle screen'); };
      const pick = (id) => g.press('preAbility', ABILITY_IDS.indexOf(id));
      let s = await open();
      expect(s.pre.doctrine === 'hammer', `Hammer and anvil is chosen first (${s.pre.doctrine})`);
      expect(await g.page.locator('[data-act="preDoctrine"][data-k="crescent"]').isDisabled(), 'the Crescent is locked until it is earned');
      expect(await g.page.locator('[data-act="preGo"]').isDisabled(), 'you cannot march before choosing two abilities');
      await pick('wings'); await pick('eye'); await pick('sandals');
      s = await g.state();
      expect(JSON.stringify(s.pre.picks) === '["eye","sandals"]', `a third choice lets go of the first (${s.pre.picks})`);
      await g.press('preDoctrine', 1);
      expect((await g.state()).pre.doctrine === 'oblique', 'the Oblique order is chosen');
      await g.shot('prebattle');
      expect((await g.fitProblems('pre-battle')).length === 0, (await g.fitProblems('pre-battle')).join('\n'));
      await g.press('preGo');
      await g.waitFor((st) => st.screen === 'deploy', 'the deployment');
      const comp = await g.unit('companions');
      expect(comp.x === E.FORMATIONS.oblique.pos.horseL[0] && comp.y === E.FORMATIONS.oblique.pos.horseL[1], `the army deploys by the doctrine (Companions at ${comp.x},${comp.y})`);
      await g.page.waitForTimeout(200);
      expect(/Oblique order/.test((await g.state()).panel) && /Sandals of Hermes/.test((await g.state()).panel), 'the deployment panel names the doctrine and the legend');
      await g.press('begin'); await g.waitFor((st) => st.screen === 'battle', 'the battle'); await g.press('closeDispatch');
      expect((await g.page.locator('[data-act="ability"]').count()) === 2, 'two ability buttons on the field');
      expect((await g.coveredUnits()).length === 0, `the ability buttons hide none of your units: ${await g.coveredUnits()}`);
      await g.press('ability', 0); // Eye of Zeus: at once
      s = await g.state();
      expect(s.effects.some((e) => e.id === 'eye') && s.lastLogged.type === 'ability', 'the Eye of Zeus is cast as a logged order');
      await g.tapAt(await g.screenOf('phalanxC')); await g.page.waitForTimeout(250);
      await g.page.locator('#panel [data-act="ability"][data-k="sandals"]').click();
      s = await g.state();
      expect(s.effects.some((e) => e.id === 'sandals' && e.unit === 'phalanxC'), 'Sandals of Hermes from the unit card');
      await g.call('advance', 60); await g.tapAt(await g.screenOf('phalanxC')); await g.page.waitForTimeout(250);
      expect(/Sandals of Hermes · \d+s/.test((await g.state()).panel), 'the unit card shows the effect and its time left');
      await g.shot('abilities-at-work');
      expect(await g.call('replayMatches'), 'the live battle equals the replay of its log');
      // a second battle: Poseidon's Mist on a place, then Oracle's Foresight
      s = await open(); await pick('mist'); await pick('oracle'); await g.press('preGo');
      await g.waitFor((st) => st.screen === 'deploy', 'deployment'); await g.press('begin');
      await g.waitFor((st) => st.screen === 'battle', 'battle'); await g.press('closeDispatch');
      await g.press('ability', 0);
      expect((await g.state()).mode === 'ability:mist', 'the mist waits for a place');
      const c = await g.unit('companions');
      await g.tapAt(await g.worldToScreen(c.x, c.y));
      s = await g.state();
      expect(s.effects.some((e) => e.id === 'mist') && (await g.unit('companions')).hidden === false, 'the mist has fallen');
      await g.call('advance', 600);
      const t0 = (await g.state()).tick;
      await g.press('ability', 1);
      s = await g.state();
      expect(s.tick === t0 - 300 && s.legend.used.includes('oracle'), `Oracle's Foresight turned the battle back ten seconds (${t0} → ${s.tick})`);
      await g.call('advance', 120);
      expect(await g.call('replayMatches'), 'after a rewind, the live battle still equals its replay');
      await g.shot('after-the-oracle');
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
      expect(/Vincere scis/.test(await g.page.locator('#screen').innerText()), '“What really happened” shows the history (the debrief)');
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
      await g.waitFor((st) => st.screen === 'campaign' && !st.tutorial, 'the tutorial hands you to the campaign');
      await g.shot('tutorial-finished');
    },
  },

  'formations-guide': {
    about: 'Every formation in the guide has its card and a Practice button that deploys it.',
    async run(g) {
      await g.page.evaluate(() => window.__worldio.go('menu'));
      await g.press('formations');
      await g.waitFor((s) => s.screen === 'formations', 'the formations guide');
      const keys = E.PRESETS;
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
      // Esc in the middle of a drag cancels that order
      const p0 = await g.screenOf('gaul2'), log2 = (await g.state()).log;
      await g.page.mouse.move(p0.x, p0.y); await g.page.mouse.down();
      for (let i = 1; i <= 8; i++) { await g.page.mouse.move(p0.x + i * 8, p0.y - i * 10); await g.page.waitForTimeout(8); }
      await g.frames(2); await g.shot('dragging-before-esc');
      await g.page.keyboard.press('Escape'); await g.page.mouse.up(); await g.frames(2);
      s = await g.state();
      expect(s.log === log2, 'Esc while dragging sends nothing');
      expect((await g.page.locator('#toasts').innerText()).includes('Order cancelled'), 'Esc cancelling says so');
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
    about: "This browser's JavaScript engine replays every committed battle to the same fingerprints as Node (Safari = your iPhone).",
    async run(g) {
      for (const [tick, fp] of Object.entries(golden.fingerprints)) {
        const got = await g.call('simulateFingerprint', golden.setup, golden.log, Number(tick));
        expect(got === fp, `tick ${tick}: ${got} here vs ${fp} in Node`);
      }
      for (const [id, gb] of Object.entries(battlesGolden)) {
        for (const [tick, fp] of Object.entries(gb.fingerprints)) {
          const got = await g.call('simulateFingerprint', gb.setup, gb.log, Number(tick), id);
          expect(got === fp, `${id} tick ${tick}: ${got} here vs ${fp} in Node`);
        }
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
