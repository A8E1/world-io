// In-battle dispatches: period quotes that appear as the battle unfolds.
import C from '../content.js';
import { $, S, esc, unitsNow, own } from './state.js';
import { toClient } from './flow.js';

export function showDispatch(key) {
  if (S.dSeen.has(key) && key !== 'rally') return;
  // each battle has its own dispatches; Cannae's are the originals, and two of them suit any battle
  const own = C.battles[S.scn].dispatches[key], d = own || (S.scn === 'cannae' || key === 'rear' || key === 'romanRout' ? C.dispatches[key] : null); if (!d) return;
  S.dSeen.add(key); S.dispatch = { key };
  if (S.hideDispatch) return;
  $('dispatch').innerHTML = `<div class="dcard"><div class="t"><span>DISPATCH · ${esc(d.title.toUpperCase())}</span><button data-act="closeDispatch" aria-label="Close dispatch">✕</button></div>
    ${d.quote ? `<div class="q">${esc(d.quote)}</div>` : ''}${d.text ? `<div class="q">${esc(d.text)}</div>` : ''}
    ${d.source ? `<div class="src">${esc(d.source)}</div>` : ''}${d.note ? `<div class="muted" style="margin-top:5px">${esc(d.note)}</div>` : ''}</div>`;
  place();
}
/** Puts the dispatch in the corner that covers the fewest of your own units (top-left first). */
function place() {
  const el = $('dispatch'), card = /** @type {HTMLElement | null} */ (el.firstElementChild); if (!card) return;
  const covered = () => { const r = card.getBoundingClientRect(); return (unitsNow() || []).filter((u) => own(u) && u.state !== 'dead').filter((u) => { const p = toClient(u.x, u.y); return p.x >= r.left - 6 && p.x <= r.right + 6 && p.y >= r.top - 6 && p.y <= r.bottom + 6; }).length; };
  let best = '', bestN = 1e9;
  for (const c of ['', 'low', 'low right', 'right']) {
    el.className = c; const n = covered();
    if (n < bestN) { best = c; bestN = n; } if (!n) break;
  }
  el.className = best;
}
export function closeDispatch() { $('dispatch').innerHTML = ''; S.dispatch = null; }
