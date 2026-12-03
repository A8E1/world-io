// ===== world.io renderer: terrain, soldiers, shapes (presentation only — never affects the battle) =====
import E from './engine.js';

export const Render = (function () {
  const COL = {
    carthage: { heavyInf: '#1F4E8C', lineInf: '#4F7BB5', heavyCav: '#1F4E8C', lightCav: '#4F7BB5', general: '#1F4E8C', edge: '#0F2D57' },
    rome: { heavyInf: '#C2551F', lineInf: '#D98A63', heavyCav: '#C2551F', lightCav: '#D98A63', general: '#C2551F', edge: '#7A2E0C' },
  };
  const LAYOUT = { // spacing across, spacing in depth, dot size
    heavyInf: { sx: 6, sf: 6, size: 4 },
    lineInf: { sx: 7.5, sf: 7, size: 5.2 },
    heavyCav: { sx: 9, sf: 8.5, size: 7 },
    lightCav: { sx: 11, sf: 10, size: 7 },
  };

  // ---------- terrain ----------
  function buildTerrain() {
    const k = 2, c = document.createElement('canvas'); c.width = E.W * k; c.height = E.H * k;
    const g = c.getContext('2d'); g.scale(k, k);
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#E4D9B8'; g.fillRect(0, 0, E.W, E.H);
    const patch = (x, y, rx, ry, col) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 6.3); g.fill(); g.restore(); };
    patch(180, 120, 260, 150, 'rgba(196,205,160,0.75)');
    patch(620, 330, 300, 140, 'rgba(186,198,150,0.7)');
    patch(480, 80, 220, 120, 'rgba(232,214,168,0.9)');
    patch(830, 160, 160, 110, 'rgba(206,186,140,0.6)');
    patch(300, 380, 200, 90, 'rgba(214,200,160,0.6)');
    // farm plots
    const plot = (x, y, w, h, rot, a, b) => { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = 0.75; for (let i = 0; i < w; i += 6) { g.fillStyle = a; g.fillRect(i - w / 2, -h / 2, 3, h); g.fillStyle = b; g.fillRect(i + 3 - w / 2, -h / 2, 3, h); } g.restore(); };
    plot(150, 70, 60, 34, 0.07, '#E3CF97', '#D9C285'); plot(214, 66, 48, 30, 0.07, '#C6CFA2', '#B9C493');
    plot(640, 385, 70, 34, -0.1, '#E3CF97', '#D9C285'); plot(712, 392, 52, 30, -0.1, '#C6CFA2', '#B9C493');
    plot(560, 30, 54, 28, 0.04, '#C6CFA2', '#B9C493');
    // road
    g.lineCap = 'round';
    const road = () => { g.beginPath(); g.moveTo(60, 420); g.bezierCurveTo(160, 380, 240, 360, 330, 378); g.bezierCurveTo(470, 404, 600, 400, 700, 360); g.bezierCurveTo(770, 330, 800, 240, 822, 200); };
    g.strokeStyle = '#D9C9A0'; g.lineWidth = 7; road(); g.stroke();
    g.strokeStyle = '#C9B78B'; g.lineWidth = 1; g.setLineDash([3, 5]); road(); g.stroke(); g.setLineDash([]);
    // hill: shaded with contour rings (no label: height reads from the rings)
    const hg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    hg.addColorStop(0, 'rgba(176,150,100,0.42)'); hg.addColorStop(1, 'rgba(176,150,100,0)');
    g.save(); g.translate(E.HILL.x, E.HILL.y); g.scale(E.HILL.rx * 1.1, E.HILL.ry * 1.1); g.fillStyle = hg; g.beginPath(); g.arc(0, 0, 1, 0, 6.3); g.fill(); g.restore();
    for (let i = 0; i < 4; i++) {
      const f = 1 - i * 0.24; g.strokeStyle = `rgba(150,124,78,${0.4 + i * 0.12})`; g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(E.HILL.x + i * 2, E.HILL.y - i * 2, E.HILL.rx * f, E.HILL.ry * f, 0, 0, 6.3); g.stroke();
    }
    // the town of Cannae on its hill
    const blocks = [[0, 0, 10, 7], [12, -2, 8, 7], [22, 1, 10, 6], [3, 9, 9, 6], [14, 8, 8, 6]];
    for (const [x, y, w, h] of blocks) { g.fillStyle = (x + y) % 2 ? '#B58E66' : '#C9A27A'; g.fillRect(E.HILL.x - 10 + x, E.HILL.y - 30 + y, w, h); }
    g.fillStyle = '#6E5634'; g.font = '600 10px Inter, sans-serif'; g.fillText('CANNAE', E.HILL.x - 12, E.HILL.y - 4);
    // river Aufidus with sandy banks
    const river = () => { g.beginPath(); g.moveTo(26, -10); g.bezierCurveTo(48, 60, 12, 120, 30, 190); g.bezierCurveTo(46, 260, 10, 320, 28, 430); };
    g.strokeStyle = '#CDBF98'; g.lineWidth = 46; river(); g.stroke();
    g.strokeStyle = '#A9C6D4'; g.lineWidth = 32; river(); g.stroke();
    g.strokeStyle = '#BFD6E1'; g.lineWidth = 16; river(); g.stroke();
    g.strokeStyle = '#E4EEF2'; g.lineWidth = 1.3;
    for (const y of [50, 150, 250, 350]) { g.beginPath(); g.moveTo(20, y); g.quadraticCurveTo(28, y + 6, 36, y); g.stroke(); }
    g.save(); g.translate(16, 260); g.rotate(-1.45); g.fillStyle = '#3D5A6C'; g.font = '10px Inter, sans-serif'; g.fillText('A U F I D U S', 0, 0); g.restore();
    // trees
    const trees = (cx, cy, n, sp) => {
      for (let i = 0; i < n; i++) {
        const x = cx + (rnd() - 0.5) * sp * 2, y = cy + (rnd() - 0.5) * sp * 1.2, r = 3.5 + rnd() * 2.5;
        g.fillStyle = 'rgba(60,70,40,0.18)'; g.beginPath(); g.arc(x + 1.5, y + 2, r, 0, 6.3); g.fill();
        g.fillStyle = '#8FA273'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
        g.fillStyle = '#A9B98C'; g.beginPath(); g.arc(x - 1.2, y - 1.4, r * 0.45, 0, 6.3); g.fill();
      }
    };
    trees(110, 30, 7, 14); trees(520, 26, 5, 12); trees(880, 300, 6, 12); trees(640, 410, 6, 14); trees(250, 410, 5, 12); trees(890, 60, 4, 10);
    // grass and stones
    g.strokeStyle = 'rgba(96,110,62,0.5)'; g.lineWidth = 1.1;
    for (let i = 0; i < 120; i++) {
      const x = 56 + rnd() * (E.W - 60), y = 6 + rnd() * (E.H - 12);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1.5, y - 4); g.moveTo(x + 3, y); g.lineTo(x + 3, y - 5); g.moveTo(x + 6, y); g.lineTo(x + 4.5, y - 4); g.stroke();
    }
    for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(120,104,80,0.33)'; g.beginPath(); g.arc(56 + rnd() * (E.W - 56), rnd() * E.H, 0.8 + rnd() * 0.8, 0, 6.3); g.fill(); }
    return c;
  }

  // ---------- soldiers ----------
  const bodies = new Map(); // unit id -> { dots, shapeA, still, n }
  function reset() { bodies.clear(); }
  function slotsFor(u) {
    const L = LAYOUT[u.type];
    const cols = Math.max(1, Math.floor(u.w / L.sx)), rows = Math.max(1, Math.floor(u.d / L.sf));
    const out = [];
    let seed = 0; for (const ch of u.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = E.mulberry32(seed);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      let s = (c - (cols - 1) / 2) * L.sx, f = u.d / 2 - L.sf / 2 - r * L.sf;
      if (u.type === 'lineInf' && r % 2) s += L.sx / 2 * (c < cols - 1 ? 1 : -1);
      if (u.type === 'lightCav') { s += (rnd() - 0.5) * 5; f += (rnd() - 0.5) * 4; }
      out.push({ s, f, row: r, rows, sc: (rnd() - 0.5) * 44, fc: (rnd() - 0.5) * 30 });
    }
    return out;
  }
  function slotWorld(u, sl, routing) {
    const c = Math.cos(u.a), sn = Math.sin(u.a);
    const s = routing ? sl.s * 1.6 + sl.sc : sl.s, f = routing ? sl.f * 1.6 + sl.fc : sl.f;
    return { x: u.x + c * f - sn * s, y: u.y + sn * f + c * s };
  }
  // simDt: seconds of battle time that passed this frame (0 while paused)
  function update(units, simDt, instant) {
    for (const u of units) {
      if (u.type === 'general') continue;
      let bd = bodies.get(u.id);
      if (!bd) { const sl = slotsFor(u); bd = { slots: sl, dots: sl.map((q) => { const p = slotWorld(u, q, false); return { x: p.x, y: p.y }; }), shapeA: 1, still: 1, fade: 1 }; bodies.set(u.id, bd); }
      const routing = u.state === 'routing', dead = u.state === 'dead';
      const want = dead ? 0 : Math.max(1, Math.round(bd.slots.length * Math.min(1, u.men / u.maxMen)));
      bd.n = want;
      if (dead) bd.fade = Math.max(0, bd.fade - simDt * 1.5);
      const T = E.TYPES[u.type];
      let err = 0;
      for (let i = 0; i < bd.slots.length; i++) {
        const sl = bd.slots[i], d = bd.dots[i], p = slotWorld(u, sl, routing);
        const dx = p.x - d.x, dy = p.y - d.y, dd = Math.sqrt(dx * dx + dy * dy);
        if (instant || dd > 160) { d.x = p.x; d.y = p.y; continue; }
        const lag = 1 - 0.28 * sl.row / Math.max(1, sl.rows - 1) - 0.3 * u.fatigue / 100;
        const maxStep = (T.speed * 1.7 + 8) * lag * simDt;
        if (dd > 0.001) { const k = Math.min(1, maxStep / dd); d.x += dx * k; d.y += dy * k; }
        if (i < want) err += Math.max(0, dd - maxStep);
      }
      err /= Math.max(1, want);
      if (instant) { bd.shapeA = routing || dead ? 0 : 1; bd.still = 1; continue; }
      if (!u.moving && !routing && !dead && err < 1.2) bd.still += simDt; else bd.still = 0;
      const target = bd.still > 0.5 ? 1 : 0;
      if (simDt > 0) bd.shapeA += Math.max(-simDt * 5, Math.min(simDt * 2.5, target - bd.shapeA));
    }
  }

  function moraleAlpha(u) { return u.state === 'routing' ? 0.45 : 0.45 + 0.55 * Math.max(0, Math.min(100, u.morale)) / 100; }
  // local frame: x = across the front, y = -forward (front edge at y = -d/2)
  function shapePath(ctx, type, w, d) {
    ctx.beginPath();
    if (type === 'heavyInf') ctx.rect(-w / 2, -d / 2, w, d);
    else if (type === 'lineInf') { ctx.moveTo(-w / 2, -d / 2); ctx.lineTo(w / 2, -d / 2); ctx.lineTo(w / 2, -d / 2 + 0.55 * d); ctx.lineTo(0, d / 2); ctx.lineTo(-w / 2, -d / 2 + 0.55 * d); ctx.closePath(); }
    else if (type === 'heavyCav') { ctx.moveTo(0, -d / 2); ctx.lineTo(w / 2, d / 2); ctx.lineTo(-w / 2, d / 2); ctx.closePath(); }
    else if (type === 'lightCav') { const y = (p) => -d / 2 + p * d; ctx.moveTo(0, y(0)); ctx.lineTo(w / 2, y(0.62)); ctx.lineTo(w / 2, y(1)); ctx.lineTo(0, y(0.42)); ctx.lineTo(-w / 2, y(1)); ctx.lineTo(-w / 2, y(0.62)); ctx.closePath(); }
  }
  function drawSoldiers(ctx, u, opts) {
    const bd = bodies.get(u.id); if (!bd) return;
    const c = COL[u.side], base = moraleAlpha(u) * (bd.fade ?? 1) * (opts.ghost ? 0.35 : 1);
    if (base <= 0.01) return;
    const L = LAYOUT[u.type];
    const dotA = (1 - bd.shapeA) * base;
    if (dotA > 0.02) {
      ctx.fillStyle = c[u.type]; ctx.globalAlpha = dotA;
      const rot = u.a + Math.PI / 2;
      for (let i = 0; i < bd.n; i++) {
        const d = bd.dots[i];
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(rot);
        shapePath(ctx, u.type, L.size, L.size * (u.type === 'heavyInf' ? 1 : 1.05)); ctx.fill();
        ctx.restore();
      }
    }
    if (bd.shapeA > 0.02) {
      const sh = Math.max(0.55, Math.min(1, bd.n / bd.slots.length) ** 0.5);
      ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(u.a + Math.PI / 2);
      ctx.globalAlpha = bd.shapeA * base; ctx.fillStyle = c[u.type];
      const w = u.w * (u.type === 'heavyInf' || u.type === 'lineInf' ? sh : 1), d = u.d;
      shapePath(ctx, u.type, w, d); ctx.fill();
      if (u.type === 'heavyInf' || u.type === 'lineInf') { ctx.fillStyle = c.edge; ctx.fillRect(-w / 2, -d / 2, w, 3); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function drawGeneral(ctx, u, opts) {
    const col = u.side === 'carthage' ? '#1F4E8C' : '#C2551F';
    ctx.save(); ctx.translate(u.x, u.y);
    ctx.globalAlpha = opts.ghost ? 0.3 : 1;
    const guards = Math.max(0, Math.round(6 * Math.max(0, u.hp) / 100));
    ctx.fillStyle = col;
    for (let i = 0; i < guards; i++) { const an = -Math.PI / 2 + i * Math.PI / 3; ctx.beginPath(); ctx.arc(Math.cos(an) * 16, Math.sin(an) * 16, 2.3, 0, 6.3); ctx.fill(); }
    if (opts.glow) { ctx.fillStyle = 'rgba(201,162,122,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = '#FBF9F4'; ctx.strokeStyle = col; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, 6.3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.2 : 5; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawGhostOutline(ctx, u, x, y, a, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
    ctx.setLineDash([4, 3]); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.9;
    shapePath(ctx, u.type === 'general' ? 'heavyInf' : u.type, u.type === 'general' ? 18 : u.w, u.type === 'general' ? 18 : u.d); ctx.stroke();
    ctx.setLineDash([]); ctx.restore(); ctx.globalAlpha = 1;
  }
  // small icon of a troop type for the HTML panel
  function iconSVG(type, side, w = 30, h = 20) {
    const col = COL[side || 'carthage'][type] || '#1F4E8C';
    const pts = { heavyInf: '0,0 30,0 30,20 0,20', lineInf: '0,0 30,0 30,11 15,20 0,11', heavyCav: '15,0 30,20 0,20', lightCav: '15,0 30,12.4 30,20 15,8.4 0,20 0,12.4' }[type];
    if (!pts) return `<svg width="${h}" height="${h}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="#FBF9F4" stroke="${col}" stroke-width="2"/><path d="M10 4.5 L11.4 8.2 L15.3 8.3 L12.2 10.7 L13.3 14.5 L10 12.3 L6.7 14.5 L7.8 10.7 L4.7 8.3 L8.6 8.2 Z" fill="${col}"/></svg>`;
    return `<svg width="${w}" height="${h}" viewBox="0 0 30 20" aria-hidden="true"><polygon points="${pts}" fill="${col}"/></svg>`;
  }
  return { buildTerrain, reset, update, drawSoldiers, drawGeneral, drawGhostOutline, shapePath, iconSVG, COL, bodies };
})();

export default Render;
