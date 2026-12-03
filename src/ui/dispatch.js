// In-battle dispatches: period quotes that appear as the battle unfolds.
import C from '../content.js';
import { $, S, esc } from './state.js';

export function showDispatch(key) {
  if (S.dSeen.has(key) && key !== 'rally') return;
  const d = C.dispatches[key]; if (!d) return;
  S.dSeen.add(key); S.dispatch = { key };
  if (S.hideDispatch) return;
  $('dispatch').innerHTML = `<div class="dcard"><div class="t"><span>DISPATCH · ${esc(d.title.toUpperCase())}</span><button data-act="closeDispatch" aria-label="Close dispatch">✕</button></div>
    ${d.quote ? `<div class="q">${esc(d.quote)}</div>` : ''}${d.text ? `<div class="q">${esc(d.text)}</div>` : ''}
    ${d.source ? `<div class="src">${esc(d.source)}</div>` : ''}${d.note ? `<div class="muted" style="margin-top:5px">${esc(d.note)}</div>` : ''}</div>`;
}
export function closeDispatch() { $('dispatch').innerHTML = ''; S.dispatch = null; }
