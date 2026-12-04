// ===== world.io renderer: terrain, soldiers, shapes (presentation only — never affects the battle) =====
import E from './engine.js';

export const Render = (function () {
  // Each side's colours by tone (E.TYPES[type].tone): dark for heavy troops, light for light ones.
  const COL = {
    carthage: { dark: '#1F4E8C', light: '#4F7BB5', beast: '#3A5F8F', edge: '#0F2D57' },
    rome: { dark: '#C2551F', light: '#D98A63', beast: '#B5653A', edge: '#7A2E0C' },
    senate: { dark: '#5B3F7A', light: '#8A6FA8', beast: '#6E5490', edge: '#34204D' },
  };
  // Which palette each side is drawn in. The player is always the 'carthage' side in the engine;
  // at Pharsalus that side is Caesar's Romans (rust) and the enemy is Pompey's (purple).
  let PAL = { carthage: 'carthage', rome: 'rome' };
  function setPalette(map) { PAL = { carthage: 'carthage', rome: 'rome', ...(map || {}) }; }
  const colors = (side) => COL[PAL[side] || side] || COL.carthage;
  const shapeOf = (type) => E.TYPES[type].shape;
  const colorOf = (side, type) => colors(side)[E.TYPES[type].tone];
  const LAYOUT = { // by shape: spacing across, spacing in depth, dot size
    square: { sx: 6, sf: 6, size: 4 },
    shield: { sx: 7.5, sf: 7, size: 5.2 },
    triangle: { sx: 9, sf: 8.5, size: 7 },
    chevron: { sx: 11, sf: 10, size: 7 },
    dot: { sx: 9, sf: 9, size: 7.5 },
    ring: { sx: 9.5, sf: 8, size: 4.2 }, // missile troops in loose order: open rings
  };

  // ---------- terrain ----------
  // Each battlefield is painted once into an offscreen canvas. What the sources describe (rivers,
  // the lake, hills, the road) is placed from the engine's ground; farms, trees, scrub and
  // stones are invented scenery.
  /** @param {string} id the battle @param {any} [T0] its ground, when a Mythical approach chose one */
  function buildTerrain(id, T0) {
    if (!id || id === 'cannae') return buildCannae();
    const T = T0 || E.SCENARIOS[id].T;
    const k = 2, c = document.createElement('canvas'); c.width = E.W * k; c.height = E.H * k;
    const g = c.getContext('2d'); g.scale(k, k);
    let seed = 7 + id.length * 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const look = {
      trebia: { base: '#E2E0D2', patches: ['rgba(196,202,176,0.6)', 'rgba(214,214,200,0.7)'], grass: 'rgba(110,118,96,0.45)', trees: '#8C9A7C' },
      trasimene: { base: '#E2D9B6', patches: ['rgba(190,204,150,0.7)', 'rgba(206,214,170,0.6)'], grass: 'rgba(96,110,62,0.5)', trees: '#8FA273' },
      zama: { base: '#E8D6AE', patches: ['rgba(222,196,146,0.7)', 'rgba(206,196,150,0.5)'], grass: 'rgba(130,120,70,0.45)', trees: '#A3A06E' },
      pharsalus: { base: '#E3D8B4', patches: ['rgba(198,206,160,0.7)', 'rgba(226,212,166,0.7)'], grass: 'rgba(96,110,62,0.5)', trees: '#8FA273' },
      chaeronea: { base: '#E4D8B0', patches: ['rgba(204,206,156,0.7)', 'rgba(228,210,160,0.7)'], grass: 'rgba(104,112,66,0.5)', trees: '#869A6C' },
      granicus: { base: '#E2DAB4', patches: ['rgba(196,206,150,0.7)', 'rgba(222,212,168,0.7)'], grass: 'rgba(96,110,62,0.5)', trees: '#7F9468' },
      issus: { base: '#E3D9B2', patches: ['rgba(200,204,150,0.7)', 'rgba(226,210,164,0.7)'], grass: 'rgba(100,112,66,0.5)', trees: '#7E9266' },
      gaugamela: { base: '#E8D9AE', patches: ['rgba(222,200,150,0.7)', 'rgba(214,204,160,0.5)'], grass: 'rgba(130,120,74,0.4)', trees: '#A09A6A' },
      hydaspes: { base: '#DED6B4', patches: ['rgba(196,190,150,0.7)', 'rgba(186,176,140,0.6)'], grass: 'rgba(96,110,62,0.5)', trees: '#7D9266' },
      jaxartes: { base: '#E7DDB6', patches: ['rgba(214,206,150,0.6)', 'rgba(226,214,170,0.6)'], grass: 'rgba(120,118,70,0.5)', trees: '#94A070' },
      tyre: { base: '#E6DABA', patches: ['rgba(214,200,160,0.7)', 'rgba(200,204,170,0.5)'], grass: 'rgba(110,112,80,0.35)', trees: '#8A9670' },
      persianGate: { base: '#DCD6C2', patches: ['rgba(196,196,176,0.7)', 'rgba(214,206,180,0.6)'], grass: 'rgba(100,104,84,0.4)', trees: '#6F7F62', snow: true },
    }[id];
    g.fillStyle = look.base; g.fillRect(0, 0, E.W, E.H);
    const patch = (x, y, rx, ry, col) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 6.3); g.fill(); g.restore(); };
    for (let i = 0; i < 7; i++) patch(60 + rnd() * 780, 30 + rnd() * 360, 120 + rnd() * 160, 60 + rnd() * 80, look.patches[i % 2]);
    const trees = (cx, cy, n, sp) => {
      for (let i = 0; i < n; i++) {
        const x = cx + (rnd() - 0.5) * sp * 2, y = cy + (rnd() - 0.5) * sp * 1.2, r = 3.5 + rnd() * 2.5;
        g.fillStyle = 'rgba(60,70,40,0.18)'; g.beginPath(); g.arc(x + 1.5, y + 2, r, 0, 6.3); g.fill();
        g.fillStyle = look.trees; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc(x - 1.2, y - 1.4, r * 0.45, 0, 6.3); g.fill();
      }
    };
    const label = (text, x, y, col, rot) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.fillStyle = col; g.font = '600 10px Inter, sans-serif'; g.fillText(text, 0, 0); g.restore(); };
    // hills with contour rings (height reads from the rings)
    for (const hl of T.hills) {
      const hg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      hg.addColorStop(0, 'rgba(150,132,90,0.4)'); hg.addColorStop(1, 'rgba(150,132,90,0)');
      g.save(); g.translate(hl.x, hl.y); g.scale(hl.rx * 1.1, hl.ry * 1.1); g.fillStyle = hg; g.beginPath(); g.arc(0, 0, 1, 0, 6.3); g.fill(); g.restore();
      for (let i = 0; i < 4; i++) { const f = 1 - i * 0.22; g.strokeStyle = `rgba(140,118,76,${0.35 + i * 0.12})`; g.lineWidth = 1.1; g.beginPath(); g.ellipse(hl.x + i * 2, hl.y - i * 2, hl.rx * f, hl.ry * f, 0, 0, 6.3); g.stroke(); }
    }
    // kinds of ground from the engine's `areas` (rivers are drawn per battle, as each runs its own course);
    // walls and mountainsides first, so the paths, breaches and gates through them show on top
    const under = (A) => (E.TERRAIN[A.kind].blocks ? 0 : 1);
    for (const A of [...T.areas].sort((a, b) => under(a) - under(b))) {
      const w = A.x1 - A.x0, h = A.y1 - A.y0;
      const x0 = Math.max(-2, A.x0), x1 = Math.min(E.W + 2, A.x1), y0 = Math.max(-2, A.y0), y1 = Math.min(E.H + 2, A.y1);
      if (A.kind === 'mountain') { // slopes as rows of peaks, snow on some when the look has it
        g.fillStyle = 'rgba(124,110,86,0.34)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        for (let i = 0; i < Math.round((x1 - x0) * (y1 - y0) / 420); i++) {
          const x = x0 + rnd() * (x1 - x0 - 14), y = y0 + 12 + rnd() * (y1 - y0 - 12), l = 6 + rnd() * 8;
          g.fillStyle = 'rgba(92,78,58,0.22)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.5, y - l); g.lineTo(x + l, y); g.fill();
          g.strokeStyle = 'rgba(84,70,50,0.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.5, y - l); g.lineTo(x + l, y); g.stroke();
          if (look.snow && rnd() < 0.35) { g.fillStyle = 'rgba(250,250,246,0.9)'; g.beginPath(); g.moveTo(x + l * 0.32, y - l * 0.64); g.lineTo(x + l * 0.5, y - l); g.lineTo(x + l * 0.68, y - l * 0.64); g.fill(); }
        }
      }
      if (A.kind === 'wall') { // dressed stone in courses, crenellated on the defenders' side
        g.fillStyle = '#C3B595'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.fillStyle = 'rgba(96,80,56,0.28)'; g.fillRect(x0, y1 - 5, x1 - x0, 5);
        g.strokeStyle = 'rgba(110,92,64,0.45)'; g.lineWidth = 0.8;
        for (let y = y0 + 7, r = 0; y < y1 - 4; y += 7, r++) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); for (let x = x0 + (r % 2) * 7; x < x1; x += 14) { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x, y); g.stroke(); } }
        g.fillStyle = '#9C8C6C'; for (let x = x0 + 2; x < x1 - 4; x += 9) g.fillRect(x, y0 - 3, 5, 4);
      }
      if (A.kind === 'path') { // a shepherd's track: trodden earth with a dashed line along it
        g.fillStyle = 'rgba(226,214,180,0.85)'; g.fillRect(x0 + 8, y0 + 8, x1 - x0 - 16, y1 - y0 - 16);
        const along = w > h, mid = along ? (y0 + y1) / 2 : (x0 + x1) / 2;
        g.strokeStyle = 'rgba(150,128,90,0.7)'; g.lineWidth = 1.2; g.setLineDash([4, 5]); g.beginPath();
        if (along) { g.moveTo(x0 + 8, mid); g.lineTo(x1 - 8, mid); } else { g.moveTo(mid, y0 + 8); g.lineTo(mid, y1 - 8); }
        g.stroke(); g.setLineDash([]);
      }
      if (A.kind === 'breach') { // the wall thrown down: a slope of rubble
        g.fillStyle = look.base; g.fillRect(x0, y0 - 4, x1 - x0, y1 - y0 + 8);
        g.fillStyle = 'rgba(176,160,124,0.55)'; g.beginPath(); g.ellipse((x0 + x1) / 2, (y0 + y1) / 2, w / 2, h / 2, 0, 0, 6.3); g.fill();
        for (let i = 0; i < Math.round(w * h / 40); i++) { g.fillStyle = `rgba(${120 + Math.round(rnd() * 40)},${106 + Math.round(rnd() * 30)},80,${0.5 + rnd() * 0.4})`; g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 2 + rnd() * 3, 1.5 + rnd() * 2); }
      }
      if (A.kind === 'gate') { // a gate between two towers
        g.fillStyle = 'rgba(160,140,104,0.5)'; g.fillRect(x0 + 8, y0, x1 - x0 - 16, y1 - y0);
        g.fillStyle = '#A9997A'; g.fillRect(x0 - 4, y0 - 4, 14, y1 - y0 + 6); g.fillRect(x1 - 10, y0 - 4, 14, y1 - y0 + 6);
        g.strokeStyle = 'rgba(96,80,56,0.6)'; g.lineWidth = 1; g.strokeRect(x0 - 4, y0 - 4, 14, y1 - y0 + 6); g.strokeRect(x1 - 10, y0 - 4, 14, y1 - y0 + 6);
      }
      if (A.kind === 'woods') for (let i = 0; i < Math.round(w * h / 260); i++) trees(A.x0 + 6 + rnd() * (w - 12), A.y0 + 6 + rnd() * (h - 12), 1, 3);
      if (A.kind === 'rough') {
        g.fillStyle = 'rgba(150,132,96,0.16)'; g.beginPath(); g.ellipse(A.x0 + w / 2, A.y0 + h / 2, w / 2, h / 2, 0, 0, 6.3); g.fill();
        for (let i = 0; i < Math.round(w * h / 140); i++) { g.fillStyle = `rgba(118,104,80,${0.35 + rnd() * 0.3})`; g.beginPath(); g.arc(A.x0 + rnd() * w, A.y0 + rnd() * h, 1.2 + rnd() * 2.4, 0, 6.3); g.fill(); }
      }
    }
    /** A river along the western edge, which no one crosses (Pharsalus, Chaeronea). */
    const edgeRiver = (name) => {
      const river = () => { g.beginPath(); g.moveTo(26, -10); g.bezierCurveTo(46, 70, 14, 140, 30, 210); g.bezierCurveTo(44, 290, 12, 350, 28, 430); };
      g.strokeStyle = '#C9BC98'; g.lineWidth = 40; river(); g.stroke();
      g.strokeStyle = '#A9C6D4'; g.lineWidth = 24; river(); g.stroke();
      g.strokeStyle = '#BFD6E1'; g.lineWidth = 10; river(); g.stroke();
      label(name, 16, 250, '#3D5A6C', -1.45);
    };
    if (id === 'trebia') {
      // the Trebia, running north to south between the armies, with sandy banks
      const Z = T.areas.find((A) => A.kind === 'river'), mid = (Z.x0 + Z.x1) / 2;
      const river = () => { g.beginPath(); g.moveTo(mid - 4, -10); g.bezierCurveTo(mid + 14, 90, mid - 16, 200, mid + 6, 290); g.bezierCurveTo(mid + 18, 360, mid - 6, 400, mid, 430); };
      g.lineCap = 'round';
      g.strokeStyle = '#D4CDB6'; g.lineWidth = Z.x1 - Z.x0 + 16; river(); g.stroke();
      g.strokeStyle = '#A7BFCB'; g.lineWidth = Z.x1 - Z.x0 - 6; river(); g.stroke();
      g.strokeStyle = '#C4D5DE'; g.lineWidth = 12; river(); g.stroke();
      label('T R E B I A', mid - 4, 230, '#3D5A6C', -1.5);
      // the overgrown watercourse where an ambush could hide
      const D = T.dead[0];
      g.strokeStyle = 'rgba(120,130,96,0.6)'; g.lineWidth = 10; g.beginPath(); g.moveTo(D.x0 - 20, D.y0 + 40); g.bezierCurveTo(D.x0 + 60, D.y0 + 20, D.x1 - 60, D.y1 - 10, D.x1 + 40, D.y0 + 30); g.stroke();
      for (let i = 0; i < 26; i++) trees(D.x0 + rnd() * (D.x1 - D.x0), D.y0 + 16 + rnd() * (D.y1 - D.y0 - 24), 1, 4);
      // sleet on the ground
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(rnd() * E.W, rnd() * E.H, 0.6 + rnd() * 0.8, 0, 6.3); g.fill(); }
      trees(120, 40, 5, 12); trees(820, 380, 5, 12); trees(860, 60, 4, 10);
    }
    if (id === 'trasimene') {
      // the lake along the south, the shore road beneath the hills, wooded slopes
      const ly = T.lakeY;
      g.fillStyle = '#D6CCAA'; g.fillRect(0, ly - 8, E.W, 20);
      const lk = g.createLinearGradient(0, ly, 0, E.H); lk.addColorStop(0, '#B7CDD6'); lk.addColorStop(1, '#97B5C3');
      g.fillStyle = lk; g.beginPath(); g.moveTo(0, ly + 6); for (let x = 0; x <= E.W; x += 30) g.lineTo(x, ly + 6 + Math.sin(x / 47) * 3); g.lineTo(E.W, E.H); g.lineTo(0, E.H); g.closePath(); g.fill();
      g.strokeStyle = '#E4EEF2'; g.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const x = rnd() * E.W, y = ly + 24 + rnd() * 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + 4, x + 16, y); g.stroke(); }
      label('L A K E   T R A S I M E N E', 330, ly + 56, '#3D5A6C', 0);
      g.lineCap = 'round';
      const road = () => { g.beginPath(); g.moveTo(-10, 286); g.bezierCurveTo(200, 296, 420, 268, 600, 280); g.bezierCurveTo(720, 288, 800, 300, 910, 296); };
      g.strokeStyle = '#D9C9A0'; g.lineWidth = 8; road(); g.stroke();
      g.strokeStyle = '#C4B184'; g.lineWidth = 1; g.setLineDash([3, 5]); road(); g.stroke(); g.setLineDash([]);
      for (let i = 0; i < 16; i++) trees(40 + rnd() * 820, 30 + rnd() * 120, 3, 10);
      trees(860, 150, 6, 12);
    }
    if (id === 'zama') {
      // dry plain with scrub; the exact site is debated, so nothing here is a named place
      for (let i = 0; i < 70; i++) { const x = rnd() * E.W, y = rnd() * E.H; g.fillStyle = 'rgba(120,116,70,0.45)'; g.beginPath(); g.arc(x, y, 1.6 + rnd() * 2.2, 0, 6.3); g.fill(); }
      trees(90, 40, 4, 12); trees(820, 380, 5, 14); trees(40, 380, 3, 10); trees(870, 70, 3, 10);
      g.lineCap = 'round'; g.strokeStyle = '#DCC79A'; g.lineWidth = 6; g.beginPath(); g.moveTo(-10, 210); g.bezierCurveTo(200, 190, 600, 240, 910, 200); g.stroke();
    }
    if (id === 'pharsalus') {
      // the Enipeus on the western flank, the plain, hills to the north behind Pompey's camp
      edgeRiver('E N I P E U S');
      for (let i = 0; i < 5; i++) { const hx = 160 + i * 170; g.strokeStyle = 'rgba(140,118,76,0.35)'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(hx, 4, 90, 26, 0, 0, 6.3); g.stroke(); }
      trees(860, 300, 5, 12); trees(120, 400, 4, 12); trees(500, 410, 4, 10);
    }
    if (id === 'chaeronea') {
      // the Cephisus on your left, the town's heights behind the Athenians; the grove and fields are invented
      edgeRiver('C E P H I S U S');
      const hl = T.hills[0];
      g.fillStyle = 'rgba(196,148,110,0.55)'; for (const [dx, dy] of [[-10, -6], [4, -10], [14, -2], [-2, 4], [10, 8]]) g.fillRect(hl.x + dx - 4, hl.y + dy - 3, 8, 6);
      label('CHAERONEA', hl.x - 30, hl.y + 26, '#6E5634', 0);
      g.lineCap = 'round'; g.strokeStyle = '#DCC9A0'; g.lineWidth = 6; g.beginPath(); g.moveTo(-10, 200); g.bezierCurveTo(240, 186, 560, 214, 910, 120); g.stroke();
      trees(500, 410, 4, 10); trees(880, 300, 3, 10);
    }
    /** A river across the field between the armies (from the ground's 'stream' area), its steep far banks
     *  hatched (a 'bank' area: one, or several), fords as gravel. `stakes` draws a stockade along each bank. */
    const streamAcross = (name, stakes) => {
      const Z = T.areas.find((A) => A.kind === 'stream'), Ks = T.areas.filter((A) => A.kind === 'bank'), F = T.areas.filter((A) => A.kind === 'ford');
      const mid = (Z.y0 + Z.y1) / 2, wide = Z.y1 - Z.y0;
      const river = () => { g.beginPath(); g.moveTo(-10, mid + 2); g.bezierCurveTo(220, mid - 6, 420, mid + 7, 600, mid - 2); g.bezierCurveTo(740, mid - 8, 840, mid + 5, 910, mid); };
      g.lineCap = 'butt';
      for (const K of Ks) { // the bank: earth darkening toward the water, with hachures pointing down the slope
        const bg = g.createLinearGradient(0, K.y0, 0, K.y1); bg.addColorStop(0, 'rgba(150,126,86,0)'); bg.addColorStop(1, 'rgba(120,96,62,0.42)');
        g.fillStyle = bg; g.fillRect(Math.max(0, K.x0), K.y0, Math.min(E.W, K.x1) - Math.max(0, K.x0), K.y1 - K.y0);
        g.strokeStyle = 'rgba(96,76,48,0.45)'; g.lineWidth = 1;
        for (let x = Math.max(4, K.x0); x < Math.min(E.W, K.x1); x += 7) {
          if (F.some((A) => x > A.x0 - 2 && x < A.x1 + 2)) continue;
          const l = 6 + rnd() * Math.min(8, K.y1 - K.y0 - 12), y = K.y1 - 4 - rnd() * Math.max(2, K.y1 - K.y0 - 18);
          g.beginPath(); g.moveTo(x, y - l); g.lineTo(x + 1, y); g.stroke();
        }
        if (stakes) { g.strokeStyle = '#6E5634'; g.lineWidth = 1.6; for (let x = Math.max(4, K.x0) + 3; x < Math.min(E.W, K.x1); x += 6) { g.beginPath(); g.moveTo(x, K.y0 + 1); g.lineTo(x + 2, K.y0 - 6); g.stroke(); } }
      }
      g.strokeStyle = '#D6CDB2'; g.lineWidth = wide + 14; river(); g.stroke();
      g.strokeStyle = '#9FBCC9'; g.lineWidth = wide - 4; river(); g.stroke();
      g.strokeStyle = '#B9D0DA'; g.lineWidth = 9; river(); g.stroke();
      g.strokeStyle = '#E2ECF0'; g.lineWidth = 1.1; for (let i = 0; i < 22; i++) { const x = rnd() * E.W, y = mid - 6 + rnd() * 12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 7, y - 2, x + 14, y); g.stroke(); }
      for (const A of F) { // the fords: shallow gravel across the water and a gentle way up the bank
        g.fillStyle = 'rgba(214,200,160,0.85)'; g.beginPath(); g.ellipse((A.x0 + A.x1) / 2, mid, (A.x1 - A.x0) / 2, wide / 2 + 3, 0, 0, 6.3); g.fill();
        if (Ks[0]) { g.fillStyle = 'rgba(206,190,146,0.6)'; g.fillRect(A.x0 + 6, Ks[0].y0 + 4, A.x1 - A.x0 - 12, Ks[0].y1 - Ks[0].y0); }
        for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(150,136,104,${0.35 + rnd() * 0.3})`; g.beginPath(); g.arc(A.x0 + 6 + rnd() * (A.x1 - A.x0 - 12), mid - wide / 2 + rnd() * wide, 1 + rnd() * 1.6, 0, 6.3); g.fill(); }
        label('ford', (A.x0 + A.x1) / 2 - 10, Z.y1 + 14, '#5C6E78', 0);
      }
      label(name.split('').join(' '), 300, mid + 4, '#3D5A6C', 0);
      for (let i = 0; i < 9; i++) trees(30 + i * 104 + rnd() * 30, Z.y1 + 10, 2, 8);
    };
    if (id === 'granicus') {
      // the Granicus between the armies; planes and willows along the water. The river's course and the fords
      // are invented: where exactly they fought is debated.
      streamAcross('GRANICUS', false);
      trees(860, 400, 4, 12); trees(60, 400, 3, 10);
    }
    if (id === 'issus') {
      // the Pinarus, stockaded where its bank was easy; the sea on your left, the Amanus mountains on your right
      streamAcross('PINARUS', true);
      const sx = T.riverX;
      const sea = g.createLinearGradient(0, 0, sx + 10, 0); sea.addColorStop(0, '#97B5C3'); sea.addColorStop(1, '#B7CDD6');
      g.fillStyle = '#D6CCAA'; g.fillRect(0, 0, sx + 8, E.H);
      g.fillStyle = sea; g.beginPath(); g.moveTo(0, 0); for (let y = 0; y <= E.H; y += 30) g.lineTo(sx - 4 + Math.sin(y / 41) * 3, y); g.lineTo(0, E.H); g.closePath(); g.fill();
      g.strokeStyle = '#E4EEF2'; g.lineWidth = 1.1; for (let i = 0; i < 10; i++) { const x = 6 + rnd() * (sx - 24), y = rnd() * E.H; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + 3, x + 12, y); g.stroke(); }
      label('G U L F   O F   I S S U S', 22, 330, '#3D5A6C', -1.5708);
      label('A M A N U S', 846, 412, '#6E5634', 0);
      trees(760, 60, 5, 12); trees(860, 120, 6, 14);
    }
    if (id === 'hydaspes') {
      // the river on your left; the plain turned to clay by the rain: dark wet patches and puddles (where is invented)
      edgeRiver('H Y D A S P E S');
      for (let i = 0; i < 14; i++) patch(90 + rnd() * 780, 130 + rnd() * 190, 40 + rnd() * 50, 14 + rnd() * 16, 'rgba(150,132,96,0.35)');
      g.fillStyle = 'rgba(176,200,208,0.55)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.ellipse(90 + rnd() * 780, 130 + rnd() * 190, 4 + rnd() * 7, 1.5 + rnd() * 2, 0, 0, 6.3); g.fill(); }
      trees(840, 40, 4, 12); trees(120, 400, 3, 10);
    }
    if (id === 'jaxartes') {
      // the river behind you and the open steppe beyond, its far edge a skyline the Scythians ride over
      streamAcross('JAXARTES', false);
      const sky = g.createLinearGradient(0, 0, 0, 40); sky.addColorStop(0, 'rgba(196,186,140,0.5)'); sky.addColorStop(1, 'rgba(196,186,140,0)');
      g.fillStyle = sky; g.fillRect(0, 0, E.W, 40);
      label('S T E P P E', 410, 22, '#6E5634', 0);
    }
    if (id === 'tyre') {
      // the island city behind its wall: roofs packed up to the rampart (the plan of the streets is invented)
      for (let i = 0; i < 70; i++) { const x = 10 + rnd() * (E.W - 30), y = 6 + rnd() * 84, w = 8 + rnd() * 10, h = 6 + rnd() * 6; g.fillStyle = rnd() < 0.5 ? 'rgba(201,162,122,0.35)' : 'rgba(181,142,102,0.3)'; g.fillRect(x, y, w, h); }
      label('T Y R E', 12, 20, '#6E5634', 0);
    }
    if (id === 'persianGate') {
      // the Zagros: the pass walled across, a shepherd's path round through the mountains
      label('Z A G R O S', 640, 412, '#5E5444', 0);
      label('shepherd’s path', 116, 252, '#6E5634', -1.5708);
      label('to Persepolis ↑', 310, 16, '#6E5634', 0);
    }
    if (id === 'gaugamela') {
      // a plain levelled for chariots: smoothed tracks across it; the low hills behind are invented
      g.strokeStyle = 'rgba(176,156,112,0.18)'; g.lineWidth = 2;
      for (let i = 0; i < 9; i++) { const y = 150 + i * 14 + rnd() * 6; g.beginPath(); g.moveTo(140, y); g.lineTo(760, y + rnd() * 4 - 2); g.stroke(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(150,132,96,0.35)'; g.beginPath(); g.arc(rnd() * E.W, 20 + rnd() * 120, 1 + rnd() * 2, 0, 6.3); g.fill(); }
      trees(40, 400, 3, 10); trees(880, 40, 3, 10);
    }
    // grass and stones everywhere
    g.strokeStyle = look.grass; g.lineWidth = 1.1;
    for (let i = 0; i < 110; i++) {
      const x = rnd() * E.W, y = 6 + rnd() * (E.H - 12);
      if (T.lakeY && y > T.lakeY - 4) continue;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1.5, y - 4); g.moveTo(x + 3, y); g.lineTo(x + 3, y - 5); g.moveTo(x + 6, y); g.lineTo(x + 4.5, y - 4); g.stroke();
    }
    return c;
  }
  function buildCannae() {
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
  // Every soldier dot is a small "boid": it has its own pace and momentum, steers to its slot in
  // the formation, keeps a little room from its neighbours, and turns to face where it is going.
  // Presentation only: the unit's real position comes from the engine; this is how men get there.
  const bodies = new Map(); // unit id -> { slots, dots, shapeA, still, n, fade, ripple }
  let dust = []; // { x, y, r, life, vx, vy }
  function reset() { bodies.clear(); dust = []; }
  function slotsFor(u) {
    const L = LAYOUT[shapeOf(u.type)];
    const cols = Math.max(1, Math.floor(u.w / L.sx)), rows = Math.max(1, Math.floor(u.d / L.sf));
    const out = [];
    let seed = 0; for (const ch of u.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = E.mulberry32(seed);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      let s = (c - (cols - 1) / 2) * L.sx, f = u.d / 2 - L.sf / 2 - r * L.sf;
      if (L === LAYOUT.shield && r % 2) s += L.sx / 2 * (c < cols - 1 ? 1 : -1);
      if (L === LAYOUT.chevron || L === LAYOUT.ring) { s += (rnd() - 0.5) * 5; f += (rnd() - 0.5) * 4; }
      out.push({ s, f, row: r, rows, sc: (rnd() - 0.5) * 44, fc: (rnd() - 0.5) * 30, pace: 0.85 + rnd() * 0.4, wob: rnd() * 6.3 });
    }
    return out;
  }
  function slotWorld(u, sl, routing) {
    const c = Math.cos(u.a), sn = Math.sin(u.a);
    const s = routing ? sl.s * 1.6 + sl.sc : sl.s, f = routing ? sl.f * 1.6 + sl.fc : sl.f;
    return { x: u.x + c * f - sn * s, y: u.y + sn * f + c * s };
  }
  // simDt: seconds of battle time that passed this frame (0 while paused).
  // fx.rallies: [{ x, y, age, target }] rally waves in progress (age in seconds).
  function update(units, simDt, instant, fx) {
    const rallies = (fx && fx.rallies) || [];
    for (const u of units) {
      if (u.type === 'general') continue;
      let bd = bodies.get(u.id);
      if (!bd) {
        const sl = slotsFor(u);
        bd = { slots: sl, dots: sl.map((q) => { const p = slotWorld(u, q, false); return { x: p.x, y: p.y, vx: 0, vy: 0, a: u.a, ph: q.wob, flash: 0 }; }), shapeA: 1, still: 1, fade: 1, ripple: 0, n: sl.length };
        bodies.set(u.id, bd);
      }
      const routing = u.state === 'routing', dead = u.state === 'dead';
      const want = dead ? 0 : Math.max(1, Math.round(bd.slots.length * Math.min(1, u.men / u.maxMen)));
      bd.n = want;
      if (dead) bd.fade = Math.max(0, bd.fade - simDt * 1.5);
      const T = E.TYPES[u.type];
      const wave = rallies.find((r) => r.target === u.id);
      let err = 0, glow = 0;
      for (let i = 0; i < bd.slots.length; i++) {
        const sl = bd.slots[i], d = bd.dots[i], p = slotWorld(u, sl, routing);
        const dx = p.x - d.x, dy = p.y - d.y, dd = Math.sqrt(dx * dx + dy * dy);
        if (instant || dd > 160) { d.x = p.x; d.y = p.y; d.vx = 0; d.vy = 0; d.a = u.a; continue; }
        if (simDt <= 0) continue;
        // rally wave: each man flashes gold as the ring passes him and snaps back into rank
        let snap = 1;
        if (wave) { const r = wave.age * 160, dw = Math.hypot(d.x - wave.x, d.y - wave.y); if (Math.abs(r - dw) < 14) d.flash = 1; if (dw < r) snap = 2.2; }
        d.flash = Math.max(0, d.flash - simDt * 2.2); if (d.flash > glow) glow = d.flash;
        const tired = 1 - 0.3 * u.fatigue / 100;
        const maxV = (T.speed * 2.2 + 10) * sl.pace * tired * snap * (routing ? 1.3 : 1);
        let wx = dx * 3.4 * snap, wy = dy * 3.4 * snap; const wl = Math.sqrt(wx * wx + wy * wy);
        if (wl > maxV) { wx *= maxV / wl; wy *= maxV / wl; }
        sl.wob += simDt * 2.3;
        const jig = u.moving ? 4 : 0.6;
        wx += Math.cos(sl.wob * 0.7) * jig; wy += Math.sin(sl.wob) * jig;
        // keep a little room from the men beside you (only near neighbours in the same unit)
        const R = LAYOUT[shapeOf(u.type)].sx * 0.75;
        for (let k = Math.max(0, i - 12); k < Math.min(bd.dots.length, i + 13); k++) {
          if (k === i) continue; const o = bd.dots[k], ex = d.x - o.x, ey = d.y - o.y, e2 = ex * ex + ey * ey;
          if (e2 < R * R && e2 > 0.0001) { const e = Math.sqrt(e2), f = (R - e) * 6; wx += ex / e * f; wy += ey / e * f; }
        }
        const cav = E.isCav(u), acc = (cav ? 260 : 150) * snap;
        let ax = wx - d.vx, ay = wy - d.vy; const al = Math.sqrt(ax * ax + ay * ay), lim = acc * simDt;
        if (al > lim) { ax *= lim / al; ay *= lim / al; }
        d.vx += ax; d.vy += ay; d.x += d.vx * simDt; d.y += d.vy * simDt;
        const sp = Math.sqrt(d.vx * d.vx + d.vy * d.vy);
        const ta = sp > 4 ? Math.atan2(d.vy, d.vx) : u.a;
        let da = ta - d.a; da = Math.atan2(Math.sin(da), Math.cos(da)); d.a += da * Math.min(1, simDt * (sp > 4 ? 8 : 3));
        d.ph += simDt * sp * 0.6;
        if (i < want && sp > (cav ? 14 : 8) && dust.length < 320 && Math.random() < simDt * (cav ? 7 : 1.6)) {
          dust.push({ x: d.x - d.vx * 0.05, y: d.y + 1.5, r: 1.2 + Math.random() * 1.6, life: 1, vx: -d.vx * 0.08 + (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2 });
        }
        if (i < want) err += Math.max(0, dd - 2);
      }
      err /= Math.max(1, want);
      bd.glow = glow;
      if (instant) { bd.shapeA = routing || dead ? 0 : 1; bd.still = 1; continue; }
      const was = bd.still;
      if (!u.moving && !routing && !dead && err < 1.6) bd.still += simDt; else bd.still = 0;
      if (was <= 0.5 && bd.still > 0.5) bd.ripple = 1; // the unit locks back into formation
      bd.ripple = Math.max(0, bd.ripple - simDt * 1.8);
      const target = bd.still > 0.5 ? 1 : 0;
      if (simDt > 0) bd.shapeA += Math.max(-simDt * 5, Math.min(simDt * 2.5, target - bd.shapeA));
    }
    if (simDt > 0) {
      for (const p of dust) { p.life -= simDt * 0.9; p.x += p.vx * simDt; p.y += p.vy * simDt; p.r += simDt * 3.5; }
      dust = dust.filter((p) => p.life > 0);
    }
  }
  function drawDust(ctx) {
    for (const p of dust) { ctx.fillStyle = `rgba(170,146,108,${(0.3 * p.life).toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill(); }
  }

  function moraleAlpha(u) { return u.state === 'routing' ? 0.45 : 0.45 + 0.55 * Math.max(0, Math.min(100, u.morale)) / 100; }
  // local frame: x = across the front, y = -forward (front edge at y = -d/2)
  function shapePath(ctx, shape, w, d) {
    ctx.beginPath();
    if (shape === 'square') ctx.rect(-w / 2, -d / 2, w, d);
    else if (shape === 'shield') { ctx.moveTo(-w / 2, -d / 2); ctx.lineTo(w / 2, -d / 2); ctx.lineTo(w / 2, -d / 2 + 0.55 * d); ctx.lineTo(0, d / 2); ctx.lineTo(-w / 2, -d / 2 + 0.55 * d); ctx.closePath(); }
    else if (shape === 'triangle') { ctx.moveTo(0, -d / 2); ctx.lineTo(w / 2, d / 2); ctx.lineTo(-w / 2, d / 2); ctx.closePath(); }
    else if (shape === 'chevron') { const y = (p) => -d / 2 + p * d; ctx.moveTo(0, y(0)); ctx.lineTo(w / 2, y(0.62)); ctx.lineTo(w / 2, y(1)); ctx.lineTo(0, y(0.42)); ctx.lineTo(-w / 2, y(1)); ctx.lineTo(-w / 2, y(0.62)); ctx.closePath(); }
    else if (shape === 'dot' || shape === 'ring') ctx.ellipse(0, 0, w / 2, d / 2, 0, 0, 6.3);
  }
  function drawSoldiers(ctx, u, opts) {
    const bd = bodies.get(u.id); if (!bd) return;
    const c = colors(u.side), base = moraleAlpha(u) * (bd.fade ?? 1) * (opts.ghost ? 0.35 : 1);
    if (base <= 0.01) return;
    const shape = shapeOf(u.type), L = LAYOUT[shape], col = colorOf(u.side, u.type);
    const dotA = (1 - bd.shapeA) * base;
    if (dotA > 0.02) {
      for (let i = 0; i < bd.n; i++) {
        const d = bd.dots[i], sp = Math.sqrt(d.vx * d.vx + d.vy * d.vy);
        if (sp > 10) { // a soft trail behind men on the move
          ctx.globalAlpha = Math.min(0.22, sp / 300) * dotA; ctx.strokeStyle = col; ctx.lineWidth = L.size * 0.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.vx * 0.1, d.y - d.vy * 0.1); ctx.stroke();
        }
        ctx.globalAlpha = dotA; ctx.fillStyle = d.flash > 0.25 ? '#D9A441' : col;
        const bob = sp > 6 ? 1 + 0.12 * Math.sin(d.ph) : 1;
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.a + Math.PI / 2); ctx.scale(bob, bob);
        shapePath(ctx, shape, L.size, L.size * (shape === 'square' || shape === 'dot' || shape === 'ring' ? 1 : 1.05));
        if (shape === 'ring') { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.3; ctx.stroke(); } else ctx.fill();
        ctx.restore();
      }
    }
    if (bd.shapeA > 0.02) {
      const sh = Math.max(0.55, Math.sqrt(Math.min(1, bd.n / bd.slots.length)));
      ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(u.a + Math.PI / 2);
      ctx.globalAlpha = bd.shapeA * base; ctx.fillStyle = col;
      const foot = shape === 'square' || shape === 'shield', w = u.w * (foot ? sh : 1), d = u.d;
      if (shape === 'dot') { for (let i = 0; i < bd.n; i++) { const p = bd.dots[i]; ctx.restore(); ctx.save(); ctx.globalAlpha = bd.shapeA * base; ctx.fillStyle = col; ctx.translate(p.x, p.y); ctx.rotate(u.a + Math.PI / 2); shapePath(ctx, 'dot', L.size, L.size); ctx.fill(); } }
      else if (shape === 'ring') { // a hollow band: loose order, halted
        ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.strokeRect(-w / 2, -d / 2, w, d);
        ctx.globalAlpha = bd.shapeA * base * 0.2; ctx.fillRect(-w / 2, -d / 2, w, d);
      } else {
        shapePath(ctx, shape, w, d); ctx.fill();
        if (foot) { ctx.fillStyle = c.edge; ctx.fillRect(-w / 2, -d / 2, w, 3); }
        if (bd.glow > 0.05) { ctx.globalAlpha = bd.shapeA * base * bd.glow * 0.8; ctx.fillStyle = '#D9A441'; shapePath(ctx, shape, w, d); ctx.fill(); }
      }
      ctx.restore();
    }
    if (bd.ripple > 0 && u.state === 'ok') { // locked back into formation
      const e = 1 - bd.ripple;
      ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(u.a + Math.PI / 2);
      ctx.globalAlpha = bd.ripple * 0.45 * base; ctx.strokeStyle = c.edge; ctx.lineWidth = 1.2;
      ctx.strokeRect(-u.w / 2 - 2 - e * 7, -u.d / 2 - 2 - e * 7, u.w + 4 + e * 14, u.d + 4 + e * 14);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  // the gold ring that bursts from the general when he rallies a unit
  function drawRallyWave(ctx, r) {
    if (r.age > 1.1) return;
    const k = r.age / 1.1;
    ctx.save(); ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = '#D9A441'; ctx.lineWidth = 5 * (1 - k) + 1;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.age * 160, 0, 6.3); ctx.stroke();
    ctx.globalAlpha = (1 - k) * 0.25; ctx.fillStyle = '#E8C47A'; ctx.beginPath(); ctx.arc(r.x, r.y, 14 + 10 * k, 0, 6.3); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawGeneral(ctx, u, opts) {
    const col = colorOf(u.side, 'general');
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
    shapePath(ctx, u.type === 'general' ? 'square' : shapeOf(u.type), u.type === 'general' ? 18 : u.w, u.type === 'general' ? 18 : u.d); ctx.stroke();
    ctx.setLineDash([]); ctx.restore(); ctx.globalAlpha = 1;
  }
  // small icon of a troop type for the HTML panel
  function iconSVG(type, side, w = 30, h = 20) {
    const col = colorOf(side || 'carthage', type), shape = shapeOf(type);
    const pts = { square: '0,0 30,0 30,20 0,20', shield: '0,0 30,0 30,11 15,20 0,11', triangle: '15,0 30,20 0,20', chevron: '15,0 30,12.4 30,20 15,8.4 0,20 0,12.4' }[shape];
    if (shape === 'ring') return `<svg width="${w}" height="${h}" viewBox="0 0 30 20" aria-hidden="true">${[6, 15, 24].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 7 : 13}" r="3.6" fill="none" stroke="${col}" stroke-width="2"/>`).join('')}</svg>`;
    if (shape === 'dot') return `<svg width="${w}" height="${h}" viewBox="0 0 30 20" aria-hidden="true"><ellipse cx="8" cy="10" rx="7" ry="7" fill="${col}"/><ellipse cx="22" cy="10" rx="7" ry="7" fill="${col}"/></svg>`;
    if (!pts) return `<svg width="${h}" height="${h}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="#FBF9F4" stroke="${col}" stroke-width="2"/><path d="M10 4.5 L11.4 8.2 L15.3 8.3 L12.2 10.7 L13.3 14.5 L10 12.3 L6.7 14.5 L7.8 10.7 L4.7 8.3 L8.6 8.2 Z" fill="${col}"/></svg>`;
    return `<svg width="${w}" height="${h}" viewBox="0 0 30 20" aria-hidden="true"><polygon points="${pts}" fill="${col}"/></svg>`;
  }
  // arrows, stones and javelins in flight: drawn from 'volley' events, in battle time; age in ticks
  function drawVolley(ctx, v) {
    const dx = v.tx - v.x, dy = v.ty - v.y, dist = Math.sqrt(dx * dx + dy * dy), flight = Math.max(12, dist / 3.5);
    const p = v.age / flight; if (p >= 1) return;
    const n = v.what === 'javelins' ? 5 : 8, nx = -dy / (dist || 1), ny = dx / (dist || 1), lift = dist * 0.2 * Math.sin(Math.PI * p);
    ctx.save(); ctx.strokeStyle = '#1C1B19'; ctx.fillStyle = '#1C1B19'; ctx.globalAlpha = 0.8 * (1 - p * 0.3); ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 3.6, q = Math.min(1, p + (i % 3) * 0.05), x = v.x + dx * q + nx * off, y = v.y + dy * q + ny * off - lift;
      if (v.what === 'stones') { ctx.beginPath(); ctx.arc(x, y, 1.4, 0, 6.3); ctx.fill(); continue; }
      const len = v.what === 'javelins' ? 8 : 6; ctx.lineWidth = v.what === 'javelins' ? 1.5 : 1.2;
      ctx.beginPath(); ctx.moveTo(x - dx / dist * len, y - dy / dist * len); ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  /** Poseidon's Mist: a soft bank of fog over the circle it covers. */
  function drawMist(ctx, m, t) {
    const g = ctx.createRadialGradient(m.x, m.y, m.r * 0.2, m.x, m.y, m.r);
    g.addColorStop(0, 'rgba(244,246,246,0.62)'); g.addColorStop(0.75, 'rgba(240,243,244,0.45)'); g.addColorStop(1, 'rgba(240,243,244,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(160,176,184,0.5)'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { const y = m.y - m.r * 0.35 + i * m.r * 0.35, w = m.r * (0.9 - Math.abs(i - 1) * 0.25), s = Math.sin(t + i) * 6; ctx.beginPath(); ctx.moveTo(m.x - w + s, y); ctx.bezierCurveTo(m.x - w / 3 + s, y - 5, m.x + w / 3 + s, y + 5, m.x + w + s, y); ctx.stroke(); }
  }
  /** A unit under a legend: a gold outline (solid for the Shield of Athena, dashed while the Sandals of Hermes last). */
  function drawBlessing(ctx, u, id) {
    ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(u.a + Math.PI / 2);
    ctx.strokeStyle = '#D9A441'; ctx.lineWidth = id === 'shield' ? 2.6 : 1.8; if (id !== 'shield') ctx.setLineDash([5, 3]);
    ctx.strokeRect(-u.w / 2 - 6, -u.d / 2 - 6, u.w + 12, u.d + 12);
    if (id === 'sandals') { ctx.setLineDash([]); for (const s of [-0.3, 0, 0.3]) { ctx.beginPath(); ctx.moveTo(s * u.w, u.d / 2 + 9); ctx.lineTo(s * u.w, u.d / 2 + 17); ctx.stroke(); } }
    ctx.restore(); ctx.setLineDash([]);
  }
  /** The firing arc and reach of a selected missile unit, faint, so you can place it. */
  function drawFiringArc(ctx, u, range, arc) {
    ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(u.a);
    ctx.fillStyle = 'rgba(31,78,140,0.07)'; ctx.strokeStyle = 'rgba(31,78,140,0.35)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, range, -arc, arc); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore(); ctx.setLineDash([]);
  }
  return { buildTerrain, reset, update, drawSoldiers, drawDust, drawRallyWave, drawVolley, drawFiringArc, drawMist, drawBlessing, drawGeneral, drawGhostOutline, shapePath, iconSVG, colors, colorOf, setPalette, bodies, SHAPES: [...Object.keys(LAYOUT), 'star'] };
})();

export default Render;
