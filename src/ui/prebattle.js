// Before a Mythical General battle (mockup M6): choose a doctrine, which is how your army deploys,
// and equip two legend abilities. What you may choose comes from your life (the campaign); a preview
// link offers everything but the locked doctrines.
import E from '../engine.js';
import C from '../content.js';
import { S, esc } from './state.js';

/** The doctrines and abilities on offer, with what is locked. */
export function offer(unlocked) {
  return {
    doctrines: Object.keys(C.doctrines).map((id) => ({ id, locked: !unlocked.doctrines.includes(id) })),
    abilities: Object.keys(E.ABILITIES).map((id) => ({ id, locked: !unlocked.abilities.includes(id) })),
  };
}

/** Sets up the pre-battle choices for battle `scn`. `you`: { name, age, year }; `unlocked`: { doctrines, abilities };
 *  `stakes`: { win, lose }; `opts`: the engine options your life sets for this battle (army, enemyScale, fatigue, wounds, ground). */
export function prepare(scn, you, unlocked, stakes, opts) {
  const o = offer(unlocked), first = o.doctrines.find((d) => !d.locked);
  S.pre = { scn, you, offer: o, stakes: stakes || C.battles[scn].stakes, doctrine: first ? first.id : 'line', picks: [], opts: opts || {} };
}

export function pickDoctrine(id) { const d = S.pre.offer.doctrines.find((x) => x.id === id); if (d && !d.locked) S.pre.doctrine = id; }
/** Toggles an ability; choosing a third lets go of the first chosen. */
export function toggleAbility(id) {
  const a = S.pre.offer.abilities.find((x) => x.id === id); if (!a || a.locked) return;
  const p = S.pre.picks; S.pre.picks = p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2);
}

export function prebattleHTML() {
  const P = S.pre, B = C.battles[P.scn], yr = P.you;
  const docs = P.offer.doctrines.map((d) => {
    const on = d.id === P.doctrine, t = C.doctrines[d.id];
    return `<button class="pdoc ${on ? 'on' : ''}" data-act="preDoctrine" data-k="${d.id}" ${d.locked ? 'disabled' : ''} aria-pressed="${on}"><span class="nm">${esc(E.FORMATIONS[d.id].name)}</span><span class="nt">${esc(d.locked ? t.unlock : t.note)}</span></button>`;
  }).join('');
  const abil = P.offer.abilities.map((a) => {
    const on = P.picks.includes(a.id), t = C.abilities[a.id];
    return `<button class="pab ${on ? 'on' : ''}" data-act="preAbility" data-k="${a.id}" ${a.locked ? 'disabled' : ''} aria-pressed="${on}"><span class="nm">${esc(t.name)}</span><span class="nt">${esc(a.locked ? 'Not yet earned' : t.does)}</span>${a.locked ? '' : `<span class="ct">${esc(t.cost)}</span>`}</button>`;
  }).join('');
  return `<div class="pre">
    <div class="pleft">
      <div class="kicker">${esc(yr.name.toUpperCase())} · AGE ${yr.age} · ${esc(yr.year)}</div>
      <div class="ptitle">${esc(B.title)}</div>
      <div class="serif psmall">${esc(B.setting)}</div>
      <div class="pcard"><div class="kicker">IN HISTORY</div><div class="ptext">${esc(B.inHistory.text)}</div><div class="src">${esc(B.inHistory.source)}</div></div>
      <div class="pstakes"><div class="kicker">STAKES</div><div class="ptext">Win: ${esc(P.stakes.win)} · Lose: ${esc(P.stakes.lose)}</div></div>
    </div>
    <div class="pright">
      <div class="kicker">DOCTRINE · HOW YOUR ARMY DEPLOYS</div>
      <div class="pdocs">${docs}</div>
      <div class="kicker">LEGEND ABILITIES · CHOOSE TWO</div>
      <div class="pabs">${abil}</div>
      <div class="pfoot"><button class="dark" data-act="preGo" ${P.picks.length === 2 ? '' : 'disabled'}>${esc(B.go)}</button><span class="muted">${P.picks.length} of 2 abilities chosen</span>${P.life ? '<button class="sm" data-act="toMap" style="margin-left:auto">Back to the map</button>' : ''}</div>
    </div></div>`;
}
