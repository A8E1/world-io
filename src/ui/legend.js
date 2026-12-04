// Your legend abilities in battle: one round gold button each, in the field's lower-left corner.
// Ready, running (seconds left), or spent. Abilities that need a unit or a place wait for a tap.
import E from '../engine.js';
import C from '../content.js';
import { $, S, FINE, esc } from './state.js';

// small line drawings, drawn whole in a 24×24 box
const ICON = {
  wings: '<path d="M12 15c-3-6-7-7-10-6 2 1 3 3 4 5M12 15c3-6 7-7 10-6-2 1-3 3-4 5M12 15v4"/>',
  eye: '<path d="M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3"/>',
  sandals: '<path d="M4 18h12l4-3-6-1-3-6H8z"/><path d="M14 9l4-4M16 11l5-3"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
  mist: '<path d="M3 9c3-2 5 2 8 0s5 2 8 0M3 14c3-2 5 2 8 0s5 2 8 0M5 19c3-2 5 2 8 0s4 1 6 0"/>',
  oracle: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l-3 2M5 5l2 2"/>',
};

let sig = '';
export function updateLegend() {
  const el = $('legend'), b = S.b;
  if (S.screen !== 'battle' || !b || !b.legend) { if (sig) { el.innerHTML = ''; sig = ''; } return; }
  const h = b.legend.ids.map((id) => {
    const live = b.effects.find((e) => e.id === id && e.side === E.P), used = !!b.legend.used[id], picking = S.mode === 'ability:' + id;
    const state = live ? Math.ceil((live.until - b.tick) / 30) + 's' : used ? 'spent' : 'ready';
    const name = C.abilities[id].name;
    return `<button class="lgb ${live ? 'live' : ''} ${picking ? 'on' : ''}" data-act="ability" data-k="${id}" ${used && !live ? 'disabled' : ''} aria-label="${esc(name)}, ${state}">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[id]}</svg>
      ${FINE ? `<span class="lgn">${esc(name)}</span>` : ''}<span class="lgs">${state}</span></button>`;
  }).join('');
  if (h !== sig) { el.innerHTML = h; sig = h; }
}
