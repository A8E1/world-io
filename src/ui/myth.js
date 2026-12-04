// Mythical General: the screens of a life (mockups M1–M3, M5, M7). The life itself is decided in
// src/campaign.js; this module shows it, keeps it in localStorage, and turns each season's decision into
// one call to it. Battles are fought on the usual screens: pre-battle, deployment, battle, report.
import E from '../engine.js';
import * as K from '../campaign.js';
import C from '../content.js';
import { S, esc, fmt } from './state.js';
import { go } from './flow.js';
import { prepare } from './prebattle.js';

const M = C.myth, KEY = 'worldio.myth';

// ---------- the saved life ----------
export function loadLife() {
  let r = null;
  try { r = K.restore(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { r = null; }
  S.meta = r ? r.meta : K.newMeta(); S.life = r ? r.life : null;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify({ meta: S.meta, life: S.life })); } catch (e) { /* storage unavailable */ } }
const alive = () => !!S.life && !S.life.endedBy;

// ---------- names ----------
const city = (id) => M.cities[id] || id;
const place = (id) => (C.battles[id] ? C.battles[id].title : M.places[id] || id);
const fill = (t, r) => t.replace(/\{(\w+)\}/g, (_, k) => k === 'city' ? city(r.city) : k === 'battle' ? place(r.battle) : k === 'route' ? M.routes[r.route].name.toLowerCase() : k === 'doctrine' ? E.FORMATIONS[r.doctrine].name.toLowerCase() : r[k]);
/** One line of what happened this season. */
export const reportLine = (r) => fill(r.key === 'lost' ? (r.city ? M.report.lostCity : M.report.lostBattle) : M.report[r.key], r);

// ---------- the flow ----------
/** The Mythical General card on the menu: back to your life, or a new one. */
export function start() { if (alive()) go('mythMap'); else go('mythEra'); }
export function beginLife(name) {
  name = String(name || '').trim().slice(0, 18); if (!name) return;
  const seed = (Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0; // the life is seeded; only its seed comes from the clock
  S.life = K.newLife(S.meta, { seed, name }); S.report = []; S.legacy = null; S.mapSel = null; S.dec = null;
  save(); go('mythMap');
}

/** A season's decision: `d` is the button's dataset. Two-step choices (which unit) wait in S.dec. */
export function choose(d) {
  const L = S.life; if (!alive() || L.pending) return;
  const dec = S.dec || {};
  let o = null;
  if (dec.id === 'approach' && d.route) o = { id: 'approach', battle: d.battle, route: d.route };
  else if (dec.id === 'army' && d.city) { if (L.army.length >= K.ARMY_CAP) { S.dec = { ...dec, city: d.city }; return; } o = { id: 'army', city: d.city }; }
  else if (dec.id === 'army' && d.unit && dec.city) o = { id: 'army', city: dec.city, replace: d.unit };
  else if (dec.id === 'drill' && d.doctrine) o = { id: 'drill', doctrine: d.doctrine };
  else if (dec.id === 'scout') o = { id: 'scout', battle: d.battle };
  else if (dec.id === 'rest') o = { id: 'rest' };
  else if (dec.id === 'garrison' && d.recall) o = { id: 'garrison', recall: true };
  else if (dec.id === 'garrison' && d.city) { S.dec = { ...dec, city: d.city }; return; }
  else if (dec.id === 'garrison' && d.unit && dec.city) o = { id: 'garrison', city: dec.city, unit: d.unit };
  if (!o) return;
  const r = K.decide(L, o);
  S.life = r.life; S.report = r.report; S.dec = null;
  if (S.life.endedBy) finishLife(); else { save(); go('mythMap'); }
}
export function pickDecision(id) { S.dec = S.dec && S.dec.id === id ? null : { id }; }

/** Off to the waiting battle: the pre-battle screen, with everything your life brings to it. */
export function toBattle() {
  const L = S.life, bf = alive() && K.battleFor(L, S.meta); if (!bf) return;
  const names = (ids) => ids.map(city).join(' and ');
  const stakes = { win: `${bf.stakes.take.length ? names(bf.stakes.take) + ' · ' : ''}Legend +${bf.stakes.legend}`, lose: `wounded, a year lost${bf.stakes.lose.length ? ', ' + names(bf.stakes.lose) + ' lost' : ''}` };
  prepare(bf.scenario, { name: L.name, age: L.age, year: K.yearOf(L) + ' BC' }, bf.unlocked, stakes, bf.opts);
  S.pre.life = true; S.pre.unscouted = bf.scouted ? [] : (C.battles[bf.scenario].unscoutedInLife || []);
  go('prebattle');
}

/** A life's battle is over: what it cost and what it won go into the life at once, so leaving the report changes nothing. */
export function battleOver(b) {
  if (!S.myth || !S.myth.life || S.myth.done || !alive() || !S.life.pending || S.life.pending.battle !== b.scenario) return;
  const survivors = {};
  for (const u of b.units) if (u.side === E.P && u.type !== 'general') survivors[u.id] = u.state === 'dead' ? 0 : u.state === 'routing' ? u.men * 0.6 : u.men;
  const g = E.general(b, E.P);
  const r = K.afterBattle(S.life, {
    win: !!b.over.win, fell: !g || g.state === 'dead', survivors, outnumbered: b.stats.roman0 / Math.max(1, b.stats.carth0),
    ambush: b.events.some((e) => e.key === 'ambush'), routed: b.events.some((e) => e.key === 'ourRout'), bold: b.stats.hannibalMinHp < 35,
  });
  S.life = r.life; S.report = r.report; S.myth.done = true; // once: the report screen's buttons lead back to the map
  if (S.life.endedBy) finishLife(false); else save();
}
/** The life has ended: it earns what it earns for every life after it, and the legacy screen tells it. */
function finishLife(show = true) {
  const lg = K.legacy(S.life), r = K.endLife(S.meta, S.life);
  S.meta = r.meta; S.legacy = { lg, earned: r.earned, last: S.life.pending ? S.life.pending.battle : null, journal: S.life.journal };
  S.life = null; save(); if (show) go('mythLegacy');
}
export function toMap() { go(S.legacy && !alive() ? 'mythLegacy' : 'mythMap'); }

// ---------- M1: the mode card on the menu ----------
// Mythical General is paused while its battles and decisions are reworked (4 Dec): the menu shows it greyed
// out. ?myth on the address opens it (the checks use that); a saved life is kept either way.
export const MYTH_OPEN = typeof location !== 'undefined' && new URLSearchParams(location.search).has('myth');
export function modeCardHTML() {
  const L = alive() ? S.life : null;
  if (!MYTH_OPEN) return `<button class="shelf mode gold off" data-act="mythStart" disabled aria-disabled="true"><span class="kicker"><span style="color:#D9A441">MYTHICAL GENERAL</span> <span class="new">PAUSED</span></span><span class="t">Be born a legend</span>
    <span class="d serif">Being reworked. Its battles are in History now, as Alexander’s Wars.</span>
    <span class="g">${L ? `Your life as ${esc(L.name)} is saved` : 'Coming back later'}</span></button>`;
  return `<button class="shelf mode gold" data-act="mythStart"><span class="kicker"><span style="color:#D9A441">MYTHICAL GENERAL</span> <span class="new">NEW</span></span><span class="t">Be born a legend</span>
    <span class="d serif">Take a great general’s place at birth. Choose your name. Face the same enemies, then go further than they ever did.</span>
    <span class="g">${L ? `Continue: ${esc(L.name)}, age ${L.age}` : 'Goal: conquer the known world'}</span></button>`;
}

// ---------- M2: the age you are born into ----------
export function eraHTML() {
  const cards = M.eras.map((e) => {
    const open = K.ERAS[e.id] && K.ERAS[e.id].open;
    return `<div class="era ${open ? 'on' : 'off'}"><span class="kicker">${esc(e.year)}</span><span class="pl">${esc(e.place)}</span><span class="who">${esc(e.who)}</span>
      <span class="serif bo">${esc(e.born)}</span><span class="ft">First enemy: ${esc(e.enemy)}</span><span class="ft">Conquer: ${esc(e.world)}</span>${open ? '' : '<span class="ns">Not built yet</span>'}</div>`;
  }).join('');
  return `<div class="mwrap"><div class="mhead"><div><div class="kicker gold">MYTHICAL GENERAL</div><div class="mt">Choose the age you are born into</div></div><button class="sm ghost" data-act="menu">Back</button></div>
    <div class="eras">${cards}</div>
    <div class="mfoot"><button class="goldbtn" data-act="mythBirth">Be born in Macedon</button><span class="muted">Same family, same enemies, same world. What you do with them is yours.</span></div></div>`;
}

// ---------- M3: birth and your name ----------
export function birthHTML() {
  const B = M.birth, n = S.meta.lives;
  const earned = S.meta.abilities.filter((a) => !K.FIRST_ABILITIES.includes(a)).map((a) => C.abilities[a].name).concat(S.meta.doctrines.map((d) => E.FORMATIONS[d].name));
  return `<div class="mwrap birth"><div class="bl"><div class="kicker" style="color:#C9A27A">${esc(B.kicker)}</div><div class="mt">${esc(B.title)}</div>
      ${B.story.map((p) => `<p class="serif">${esc(p)}</p>`).join('')}<div class="src">${esc(B.source)}</div></div>
    <div class="br"><label for="mythName" class="mt sm2">The child is yours to name.</label>
      <div class="muted lightm">This is the name the world will remember. Your epithet you will earn on the battlefield.</div>
      <input id="mythName" maxlength="18" autocomplete="off" placeholder="Your name" value="">
      <div class="namecard"><div class="kicker" style="color:#C9A27A">REMEMBER THE NAME</div><div class="nm"><span id="namePreview">Your name</span> <span class="blank">the ______</span></div></div>
      ${n ? `<div class="muted lightm">Life ${n + 1}.${earned.length ? ' Earned by your past lives: ' + esc(earned.join(', ')) + '.' : ''}</div>` : ''}
      <div class="mfoot"><button class="goldbtn" data-act="mythBegin" id="mythBegin" disabled>Continue</button><button class="sm ghost" data-act="mythEra">Back</button></div></div></div>`;
}
document.addEventListener('input', (e) => {
  const t = /** @type {HTMLInputElement} */ (e.target); if (t.id !== 'mythName') return;
  const v = t.value.trim(), p = document.getElementById('namePreview'), b = /** @type {HTMLButtonElement} */ (document.getElementById('mythBegin'));
  if (p) p.textContent = v || 'Your name'; if (b) b.disabled = !v;
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && /** @type {HTMLElement} */ (e.target).id === 'mythName') beginLife(/** @type {HTMLInputElement} */ (e.target).value); });

// ---------- M5: the world map, season by season ----------
// A schematic map, drawn for reading on a phone held sideways: Greece is drawn larger than it is.
const AT = {
  aegae: [250, 120], pella: [310, 104], amphipolis: [372, 92], larissa: [270, 172], chaeronea: [312, 214], thebes: [356, 232], athens: [372, 280],
  granicus: [486, 120], sardis: [500, 182], issus: [612, 222], tyre: [646, 274], memphis: [560, 372], gaugamela: [700, 160], babylon: [716, 236],
  persianGate: [770, 258], persepolis: [852, 306], jaxartes: [912, 56], maracanda: [866, 116], hydaspes: [956, 160], taxila: [908, 214],
  rome: [104, 200], carthage: [90, 340], arabia: [690, 350], gerrha: [776, 372],
};
const GEO = `<rect width="1000" height="420" fill="#E4D9B8"/>
  <path d="M452,96 C540,90 660,78 770,88 C870,94 950,100 1000,120 L1000,380 C910,360 850,346 810,336 C770,346 730,366 700,396 C660,376 640,346 630,346 C650,320 652,280 650,250 C620,226 580,226 540,220 C500,212 470,190 460,150 Z" fill="rgba(91,63,122,0.12)"/>
  <path d="M226,92 C290,78 360,72 404,86 C406,118 392,138 360,148 C310,158 262,152 232,130 Z" fill="rgba(31,78,140,0.12)"/>
  <g fill="#B9CDD4">
    <path d="M0,292 C60,282 110,300 160,308 C200,314 230,296 250,300 C280,306 300,320 330,318 C360,314 380,300 400,306 C430,312 470,300 520,296 C560,292 590,250 616,234 C636,226 652,240 652,268 C654,300 648,330 630,346 C580,356 520,344 460,350 C400,356 330,346 270,352 C200,358 140,346 90,352 C50,356 20,348 0,352 Z"/>
    <path d="M400,306 C406,262 404,218 416,168 C424,134 442,124 452,140 C460,170 452,214 462,252 C468,280 462,300 452,304 Z"/>
    <path d="M150,110 C180,150 214,220 240,292 L222,296 C196,226 166,160 138,118 Z"/>
    <path d="M0,140 C30,150 70,190 82,250 C86,270 70,290 0,292 Z"/>
    <ellipse cx="530" cy="54" rx="92" ry="24"/><ellipse cx="458" cy="98" rx="22" ry="7"/><ellipse cx="800" cy="70" rx="22" ry="48"/>
    <ellipse cx="812" cy="322" rx="56" ry="12" transform="rotate(28 812 322)"/><ellipse cx="664" cy="396" rx="60" ry="9" transform="rotate(58 664 396)"/>
  </g>
  <g fill="none" stroke="#9FBCC6" stroke-width="2.2" stroke-linecap="round">
    <path d="M562,420 C568,398 556,374 564,350"/><path d="M620,150 C650,196 700,240 750,274 C770,288 790,304 800,312"/>
    <path d="M670,128 C700,170 730,224 768,268 C780,284 792,298 800,308"/><path d="M972,110 C964,190 954,262 946,330 C942,370 938,400 936,420"/>
  </g>
  <g fill="none" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="round">
    <path d="M310,104 L486,120 L612,222 L646,274 L700,160 L770,258 L912,56 L956,160" stroke="rgba(154,106,42,0.7)"/>
    <path d="M250,120 C200,150 150,176 104,200" stroke="rgba(110,101,85,0.5)"/><path d="M104,200 C96,260 92,300 90,340" stroke="rgba(110,101,85,0.5)"/><path d="M646,274 C500,330 250,340 90,340" stroke="rgba(110,101,85,0.5)"/><path d="M716,236 C710,290 700,320 690,350" stroke="rgba(110,101,85,0.5)"/>
  </g>
  <g font-family="Inter, sans-serif" font-size="12" font-weight="600" letter-spacing="3" fill="rgba(60,52,40,0.42)">
    <text x="262" y="72">MACEDON</text><text x="640" y="112">PERSIAN EMPIRE</text><text x="452" y="404">EGYPT</text><text x="640" y="412">ARABIA</text><text x="930" y="284">INDIA</text><text x="96" y="150">ITALY</text><text x="40" y="404">AFRICA</text><text x="830" y="22">SCYTHIA</text>
  </g>`;
const HOLD = { you: ['#1F4E8C', '#0F2D57'], greeks: ['#C2551F', '#7A2E0C'], rome: ['#C2551F', '#7A2E0C'], persia: ['#5B3F7A', '#34204D'], carthage: ['#8A6238', '#5A3C1C'], india: ['#8A6238', '#5A3C1C'], arabia: ['#8A6238', '#5A3C1C'] };

/** Every place on the map with how it looks and its card. */
function nodes() {
  const L = S.life, open = K.openBattles(L), out = [];
  for (const [id, c] of Object.entries(L.cities)) {
    if (K.BATTLES[id] && !L.done[id]) continue; // the place is its battle until you win it
    const T = K.CITIES[id].troops, g = c.garrison;
    out.push({ id, kind: 'city', holder: c.holder, num: g ? Math.round(g.men / 1000) : T ? Math.round(K.TROOPS[T].men / 1000) : '', garrison: !!g,
      title: city(id), tag: c.holder === 'you' ? (K.CITIES[id].wonAt ? (g ? 'YOURS · GARRISONED' : `YOURS · LOYAL ${c.loyalty} MORE ${c.loyalty === 1 ? 'YEAR' : 'YEARS'}`) : 'YOURS') : M.holders[c.holder],
      text: M.nodes[id], stakes: T ? `Raises ${K.TROOPS[T].name} (${fmt(K.TROOPS[T].men)}).` : '' });
  }
  for (const [id, B] of Object.entries(K.BATTLES)) {
    if (L.cities[id] && L.done[id]) continue; // won: the city stands there now
    const done = L.done[id], isNext = open.includes(id), wait = L.pending && L.pending.battle === id;
    out.push({ id, kind: B.whatIf ? 'whatif' : done ? 'done' : 'battle', next: isNext, title: place(id),
      tag: done ? `WON AT ${done.age}` : wait ? 'WAITING FOR YOU' : isNext ? (B.whatIf ? 'WHAT IF? · OPEN' : 'OPEN') : B.whatIf ? 'WHAT IF?' : B.built ? 'LATER' : 'NOT BUILT YET',
      text: M.nodes[id], stakes: done ? '' : !B.built ? (B.whatIf ? 'A truth-stretched battle. Not built yet.' : 'Not built yet.') : `${B.whatIf ? 'A truth-stretched battle. ' : ''}Win: ${(Object.keys(K.CITIES).filter((c) => K.CITIES[c].wonAt === id).map(city).join(' and ') || 'the road on')} · Legend +${B.legend}${isNext && !wait && L.waited[id] ? ` · grown ${Math.round((K.enemyScale(L, id) - 1) * 100)}% while you waited` : ''}` });
  }
  return out;
}
function nodeSVG(n, sel) {
  const [x, y] = AT[n.id]; if (!x) return '';
  const on = n.id === sel, r = 17;
  let body;
  if (n.kind === 'city') {
    const [f, e] = HOLD[n.holder];
    body = `<circle r="${r}" fill="${f}" stroke="${n.garrison ? '#D9A441' : e}" stroke-width="${n.garrison ? 4 : 2.5}"/><text y="5" text-anchor="middle" font-size="14" font-weight="600" fill="#FBF9F4" font-family="Inter, sans-serif">${n.num}</text>`;
  } else {
    const ring = n.kind === 'whatif' ? 'stroke="#6E6555" stroke-dasharray="5 4"' : n.kind === 'done' ? 'stroke="#1F4E8C"' : 'stroke="#9A6A2A"';
    const col = n.kind === 'done' ? '#1F4E8C' : n.kind === 'whatif' ? '#55524A' : '#7A4E14';
    body = `<circle r="${r}" fill="${n.kind === 'whatif' ? 'rgba(251,249,244,0.75)' : '#FBF9F4'}" ${ring} stroke-width="2.5"/>
      <path d="M-6,-6 L6,6 M6,-6 L-6,6 M-7,3 L-3,7 M7,3 L3,7" stroke="${col}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      ${n.next ? `<circle r="${r + 4}" fill="none" stroke="#D9A441" stroke-width="2.5" class="pulse"/>` : ''}`;
  }
  return `<g class="mnode" data-act="mapPick" data-k="${n.id}" transform="translate(${x} ${y})" role="button" aria-label="${esc(n.title)}" tabindex="0">
    <circle r="30" fill="transparent"/>${on ? `<circle r="${r + 7}" fill="none" stroke="rgba(31,78,140,0.45)" stroke-width="5"/>` : ''}${body}
    <text y="${r + 15}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#3B3830" font-family="Inter, sans-serif" class="ml">${esc(n.title)}</text></g>`;
}

/** What the season panel offers: the six decisions, or the battle you have marched to. */
function seasonHTML() {
  const L = S.life;
  const rep = (S.report || []).length ? `<div class="rep">${S.report.map((r) => `<div>${esc(reportLine(r))}</div>`).join('')}</div>` : '';
  if (L.pending) {
    const p = L.pending, r = p.route ? K.BATTLES[p.battle].routes.find((x) => x.id === p.route) : null;
    const ground = r && r.ground && L.scouted[p.battle] ? ` · ${M.groundNames[r.ground]}` : '';
    return `${rep}<div class="kicker gold2">A BATTLE IS WAITING</div><div class="mt sm2">${esc(place(p.battle))}</div>
      <div class="muted">${r ? esc(M.routes[r.id].name) + ground + (L.fatigue ? ` · your army arrives ${L.fatigue >= 30 ? 'worn out' : 'tired'}` : '') : esc(M.routes.again.text)}</div>
      <button class="goldbtn wide" data-act="toBattle">${esc(C.battles[p.battle].go)}</button>`;
  }
  const ch = K.choices(L), dec = S.dec;
  const btns = ch.map((c) => `<button class="dec ${dec && dec.id === c.id ? 'on' : ''}" data-act="decide" data-k="${c.id}" ${c.why ? 'disabled' : ''} title="${esc(c.why || M.decisions[c.id].does)}">${esc(M.decisions[c.id].name)}</button>`).join('');
  let opts = '';
  const c = dec && ch.find((x) => x.id === dec.id);
  if (c) {
    const o = (data, label, sub) => `<button class="opt" data-act="choose" ${data}><span>${esc(label)}</span>${sub ? `<span class="muted">${esc(sub)}</span>` : ''}</button>`;
    const units = (L.army.map((u) => o(`data-unit="${u.id}"`, u.name, `${fmt(u.men)} of ${fmt(u.maxMen)}`))).join('');
    let list = '';
    const many = c.id === 'approach' && c.battles.length > 1;
    if (c.id === 'approach') list = c.options.map((r) => o(`data-battle="${r.battle}" data-route="${r.route}"`, `${many ? place(r.battle) + ': ' : ''}${M.routes[r.route].name}`, `${M.routes[r.route].text}${r.ground && M.groundNames[r.ground] ? ' Ground: ' + M.groundNames[r.ground] + '.' : ''}${r.fatigue ? ` Fatigue ${r.fatigue}.` : ''}`)).join('');
    else if (c.id === 'army' && dec.city) list = `<div class="muted">Your army is full: who goes home?</div>${units}`;
    else if (c.id === 'army') list = c.options.map((x) => o(`data-city="${x.city}"`, city(x.city), `${K.TROOPS[x.troops].name} · ${fmt(K.TROOPS[x.troops].men)}`)).join('');
    else if (c.id === 'drill') list = c.options.map((x) => o(`data-doctrine="${x.doctrine}"`, E.FORMATIONS[x.doctrine].name, C.doctrines[x.doctrine].note)).join('');
    else if (c.id === 'scout') list = c.options.map((x) => o(`data-battle="${x.battle}"`, `Send scouts to ${place(x.battle)}`, '')).join('');
    else if (c.id === 'rest') list = o('data-go="1"', 'Rest the army this year', L.wounds ? 'A wound will heal.' : '');
    else if (c.id === 'garrison' && dec.city) list = `<div class="muted">Who holds ${esc(city(dec.city))}?</div>${units}`;
    else if (c.id === 'garrison') list = c.options.map((x) => o(`data-city="${x.city}"`, city(x.city), `loyal ${L.cities[x.city].loyalty} more years without one`)).join('') + (c.recall ? o('data-recall="1"', 'Take everyone back', 'Garrisons rejoin the army') : '');
    opts = `<div class="does">${esc(M.decisions[c.id].does)}</div><div class="opts">${list}</div>`;
  }
  return `${rep}<div class="kicker">THIS YEAR · ${K.yearOf(L)} BC</div><div class="decs">${btns}</div>${opts || `<div class="muted">Each decision takes the year. The enemy grows while you prepare, and conquered cities drift.</div>`}`;
}

export function mapHTML() {
  const L = S.life, ns = nodes(), sel = S.mapSel || K.nextBattle(L) || 'pella', n = ns.find((x) => x.id === sel) || ns[0];
  const men = L.army.reduce((t, u) => t + u.men, 0), life = (L.age - K.FIRST.age) / (K.END_AGE - K.FIRST.age), real = (32 - K.FIRST.age) / (K.END_AGE - K.FIRST.age);
  return `<div class="mm">
    <div class="mmtop"><div class="who"><span class="nm">${esc(L.name)}</span><span class="muted">Age ${L.age} · ${K.yearOf(L)} BC${L.wounds ? ` · ${L.wounds} ${L.wounds === 1 ? 'wound' : 'wounds'}` : ''}</span></div>
      <div class="leg"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.8 L7.5 4.3 L11.3 4.6 L8.4 7 L9.3 10.8 L6 8.8 L2.7 10.8 L3.6 7 L0.7 4.6 L4.5 4.3 Z" fill="#D9A441"/></svg>Legend ${L.legend}</div>
      <div class="army">Army <b>${fmt(men)}</b> · ${L.army.length} of ${K.ARMY_CAP} units</div>
      <div class="clock"><div class="muted">Lifetime · the real Alexander died at 32</div><div class="bar"><div style="width:${Math.round(life * 100)}%"></div><span style="left:${Math.round(real * 100)}%"></span></div></div>
      <button class="sm" data-act="menu">Menu</button></div>
    <div class="mmbody"><div class="mmfield"><svg class="mmsvg" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid meet" aria-label="The world">${GEO}${ns.map((x) => nodeSVG(x, sel)).join('')}</svg>
      <div class="mcard"><div class="mch"><span class="mt sm2">${esc(n.title)}</span><span class="tag">${esc(n.tag)}</span></div><div class="serif mtx">${esc(n.text || '')}</div>${n.stakes ? `<div class="muted">${esc(n.stakes)}</div>` : ''}</div></div>
      <div class="mside">${seasonHTML()}<div class="mkey"><span><i style="background:#1F4E8C"></i>Yours</span><span><i style="background:#C2551F"></i>Greek, Roman</span><span><i style="background:#5B3F7A"></i>Persian</span><span><i style="background:#8A6238"></i>Others</span><span><i class="b"></i>Battle</span><span><i class="w"></i>What if?</span></div></div></div></div>`;
}

// ---------- M7: your legacy ----------
function worldSVG(held) {
  const cities = Object.keys(AT).filter((id) => K.CITIES[id]);
  return `<svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${GEO.replace(/<g fill="none" stroke-width="2" stroke-dasharray[\s\S]*?<\/g>/, '')}
    ${cities.map((id) => `<circle cx="${AT[id][0]}" cy="${AT[id][1]}" r="${held.includes(id) ? 15 : 9}" fill="${held.includes(id) ? '#1F4E8C' : 'rgba(110,101,85,0.35)'}"/>`).join('')}</svg>`;
}
export function legacyHTML() {
  const V = S.legacy || { lg: S.meta.past[S.meta.past.length - 1], earned: [], last: null };
  const lg = V.lg; if (!lg) return eraHTML();
  const ep = M.epithets[lg.epithet];
  const how = lg.endedBy === 'fell' ? `Fell at ${place(V.last || 'granicus')} in ${lg.year} BC, aged ${lg.age}.` : lg.endedBy === 'age' ? `Lived to fifty, and died in ${lg.year} BC.` : `By ${lg.year} BC, aged ${lg.age}, you had fought every battle history has built so far. ${M.notBuilt}`;
  const world = lg.world.length ? `Your world: ${lg.world.join(', ')}.` : 'You held no more than you were born to.';
  const earned = V.earned.map((e) => e.ability ? `${C.abilities[e.ability].name}${e.deed ? ' ' + M.deeds[e.deed] : ''}` : `the ${E.FORMATIONS[e.doctrine].name.toLowerCase()}`);
  const mine = Object.keys(K.CITIES).filter((c) => K.REGIONS.some((r) => lg.world.includes(r.name) && r.cities.includes(c)));
  return `<div class="mwrap legacy"><div class="kicker" style="color:#C9A27A">YOUR LEGACY · ${lg.year} BC</div>
    <div class="lhead"><span class="ln">${esc(lg.name)} ${esc(ep.name)}</span><span class="muted lightm">${esc(ep.why)}</span></div>
    <div class="serif ltx">${esc(how)} ${lg.wins} ${lg.wins === 1 ? 'battle' : 'battles'} won, ${lg.losses} lost. ${esc(world)}</div>
    <div class="lcols"><div class="lc on"><div class="kicker gold2">YOUR WORLD</div>${worldSVG(mine)}<div class="muted lightm">${esc(lg.world.join(', ') || 'Macedon was never wholly yours')}</div></div>
      <div class="lc"><div class="kicker" style="color:#C9A27A">${esc(M.real.name)}</div>${worldSVG(K.REGIONS.filter((r) => M.real.regions.includes(r.name)).flatMap((r) => r.cities))}<div class="muted lightm">${esc(M.real.text)}</div></div></div>
    <div class="mfoot"><button class="goldbtn" data-act="mythBirth">Be born again</button><button class="sm ghost" data-act="mythEra">Choose another age</button>
      <span class="muted lightm" style="margin-left:auto">${earned.length ? 'Earned for every life after this one: ' + esc(earned.join(', ')) + ' · ' : ''}Legend ${fmt(lg.legend)} · lived ${lg.age} years</span></div></div>`;
}
