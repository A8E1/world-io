// Shared plumbing for product verification: a local server for the built game, browser
// launch, devices, real input (mouse, touch, keys), assertions and screenshot evidence.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = join(ROOT, 'verify-out');

export const DEVICES = {
  // iPhone held sideways, touch only
  phone: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  // MacBook Safari window, mouse and keyboard
  mac: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, isMobile: false, hasTouch: false },
  // Real phones held sideways as home-screen apps, with their notch and home-indicator safe areas
  // (Chromium has no notch, so the harness sets the same CSS variables iOS would fill from env()).
  iphone11: { viewport: { width: 896, height: 414 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, safe: { top: 0, right: 48, bottom: 21, left: 48 } },
  iphone15pro: { viewport: { width: 852, height: 393 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, safe: { top: 0, right: 59, bottom: 21, left: 59 } },
  iphoneSE: { viewport: { width: 667, height: 375 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  // iPhone 11 in Safari (not the home-screen app): the toolbars take some height
  iphone11safari: { viewport: { width: 896, height: 340 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, safe: { top: 0, right: 48, bottom: 0, left: 48 } },
};

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
export async function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = join(ROOT, path === '/' ? 'index.html' : path);
    if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((r) => server.close(r)) };
}

/** Launches a browser. Returns null (with a reason) if this machine can't run it. */
export async function launch(name) {
  const type = name === 'webkit' ? webkit : chromium;
  try { return { browser: await type.launch() }; } catch (e) {
    const local = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => existsSync(p));
    if (name === 'chromium' && local) return { browser: await chromium.launch({ executablePath: local, args: ['--no-sandbox'] }) };
    return { browser: null, reason: `${name} is not installed here (${String(e.message).split('\n')[0]})` };
  }
}

export class Failure extends Error {}
export function expect(cond, message) { if (!cond) throw new Failure(message); }

/** One page of the game on one device, with helpers that act like a player. */
export async function openGame(browser, url, deviceName, outDir) {
  const { safe, ...device } = DEVICES[deviceName];
  const ctx = await browser.newContext({ ...device });
  const page = await ctx.newPage();
  if (safe) await page.addInitScript((sf) => { const set = () => { for (const [k, v] of Object.entries({ '--sat': sf.top, '--sar': sf.right, '--sab': sf.bottom, '--sal': sf.left })) document.documentElement.style.setProperty(k, v + 'px'); }; if (document.documentElement) set(); document.addEventListener('DOMContentLoaded', set); }, safe);
  const problems = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) problems.push(`console error: ${m.text()}`); });
  // Only the game itself loads; web fonts are blocked so runs are the same offline and online.
  await page.route('**/*', (route) => (route.request().url().startsWith(url) ? route.continue() : route.abort()));
  await page.goto(url);
  await page.waitForFunction(() => !!window.__worldio);
  let shotN = 0, cdp = null;
  const touch = !!device.hasTouch;
  const g = {
    page, device: deviceName, safe: safe || { top: 0, right: 0, bottom: 0, left: 0 }, problems,
    hook: (fn, arg) => page.evaluate(fn, arg),
    state: () => page.evaluate(() => window.__worldio.state()),
    units: () => page.evaluate(() => window.__worldio.units()),
    unit: async (id) => (await g.units()).find((u) => u.id === id),
    drawn: () => page.evaluate(() => window.__worldio.drawn()),
    call: (name, ...args) => page.evaluate(([n, a]) => window.__worldio[n](...a), [name, args]),
    /** Waits for the frame loop to repaint. */
    frames: (n = 3) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n),
    async waitFor(pred, what, ms = 4000) {
      const t0 = Date.now(); let last;
      while (Date.now() - t0 < ms) { last = await g.state(); if (await pred(last)) return last; await page.waitForTimeout(50); }
      throw new Failure(`timed out waiting for ${what} (screen ${last && last.screen})`);
    },
    async shot(name) {
      await g.frames(2);
      await mkdir(outDir, { recursive: true });
      const file = join(outDir, `${String(++shotN).padStart(2, '0')}-${name}.png`);
      await page.screenshot({ path: file });
      return file;
    },
    /** Presses a button by its data-act name: a tap on the phone, a click on the Mac. */
    async press(act, nth = 0) {
      const el = page.locator(`[data-act="${act}"]`).nth(nth);
      await el.waitFor({ state: 'visible', timeout: 3000 });
      if (touch) await el.tap(); else await el.click();
      await g.frames(2);
    },
    async screenOf(id) { const u = await g.unit(id); return page.evaluate(([x, y]) => window.__worldio.toScreen(x, y), [u.x, u.y]); },
    worldToScreen: (x, y) => page.evaluate(([a, b]) => window.__worldio.toScreen(a, b), [x, y]),
    /** Taps (phone) or clicks (Mac) at a screen point. */
    async tapAt(p) {
      if (touch) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y);
      await g.frames(2);
    },
    /** Drags like a finger (phone) or a mouse (Mac) through the given screen points. */
    async drag(points, opts = {}) {
      const pts = points.flatMap((p, i) => (i === 0 ? [p] : interpolate(points[i - 1], p, 8)));
      if (touch && !opts.mouse) {
        cdp = cdp || (await ctx.newCDPSession(page));
        const ev = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
        await ev('touchStart', pts[0]);
        for (const p of pts.slice(1)) { await ev('touchMove', p); await page.waitForTimeout(8); }
        await ev('touchEnd', null);
      } else {
        await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down({ button: opts.button || 'left' });
        for (const p of pts.slice(1)) { await page.mouse.move(p.x, p.y); await page.waitForTimeout(8); }
        await page.mouse.up({ button: opts.button || 'left' });
      }
      await g.frames(2);
    },
    /** Your units whose centre is hidden under a card, panel or toast (so you couldn't tap them). */
    async coveredUnits() {
      const own = (await g.units()).filter((u) => u.side === 'carthage' && u.state !== 'dead');
      const out = [];
      for (const u of own) {
        const p = await page.evaluate(([x, y]) => window.__worldio.toScreen(x, y), [u.x, u.y]);
        const vp = page.viewportSize();
        if (p.x < 0 || p.y < 0 || p.x > vp.width || p.y > vp.height) { out.push(u.id + ' (off screen)'); continue; }
        if (!(await page.evaluate(([x, y]) => document.elementFromPoint(x, y) === document.getElementById('cv'), [p.x, p.y]))) out.push(u.id);
      }
      return out;
    },
    /** Everything a player must see or touch that is cut off: outside the screen, under the notch or the home indicator, or clipped. */
    async fitProblems(where) {
      const out = await page.evaluate((sf) => {
        const W = innerWidth, H = innerHeight, bad = [];
        const vis = (el) => { const st = getComputedStyle(el); if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !!el.offsetParent; };
        const name = (el) => (el.dataset.act ? `[${el.dataset.act}${el.dataset.k ? ':' + el.dataset.k : ''}]` : el.tagName.toLowerCase()) + ' "' + (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 24) + '"';
        if (document.documentElement.scrollWidth > W + 1) bad.push(`the page is wider than the screen (${document.documentElement.scrollWidth} > ${W})`);
        const screen = document.querySelector('.screen.show');
        if (screen && screen.scrollWidth > screen.clientWidth + 1) bad.push(`the ${screen.className} screen scrolls sideways (${screen.scrollWidth} > ${screen.clientWidth})`);
        for (const el of document.querySelectorAll('button, a, [data-act], .title, .chip, #hint, .toast, .dcard, .lcard')) {
          if (!vis(el)) continue;
          const r = el.getBoundingClientRect();
          let scroller = null;
          for (let p = el.parentElement; p; p = p.parentElement) {
            const st = getComputedStyle(p), pr = p.getBoundingClientRect();
            const clipsX = /(hidden|auto|scroll|clip)/.test(st.overflowX), clipsY = /(hidden|auto|scroll|clip)/.test(st.overflowY);
            if (clipsX && (r.left < pr.left - 0.5 || r.right > pr.right + 0.5) && !(el.closest('.chips') && el.matches('.chip'))) bad.push(`${name(el)} is cut off sideways by its container`);
            if (/(auto|scroll)/.test(st.overflowY) && p.scrollHeight > p.clientHeight + 1) { scroller = p; break; }
            if (clipsY && (r.top < pr.top - 0.5 || r.bottom > pr.bottom + 0.5)) bad.push(`${name(el)} is cut off top or bottom by its container`);
          }
          if (el.matches('.chip')) continue; // scouting chips may trail off the bar; the panel repeats them
          if (r.left < sf.left - 0.5 || r.right > W - sf.right + 0.5) bad.push(`${name(el)} sits under the notch or off screen (x ${Math.round(r.left)}–${Math.round(r.right)})`);
          if (!scroller && (r.top < sf.top - 0.5 || r.bottom > H - sf.bottom + 0.5)) bad.push(`${name(el)} sits under the home indicator or off screen (y ${Math.round(r.top)}–${Math.round(r.bottom)})`);
        }
        const top = document.getElementById('top');
        if (vis(top) && top.scrollWidth > top.clientWidth + 1) bad.push(`the top bar's contents overflow it (${top.scrollWidth} > ${top.clientWidth})`);
        return bad;
      }, g.safe);
      const s = await g.state();
      if (['battle', 'deploy', 'replay'].includes(s.screen)) {
        const vp = page.viewportSize(), sf = g.safe;
        const a = await g.worldToScreen(0, 0), b = await g.worldToScreen(900, 420);
        const field = await page.locator('#field').boundingBox();
        if (a.x < Math.max(sf.left, field.x) - 0.5 || a.y < field.y - 0.5 || b.x > Math.min(vp.width - sf.right, field.x + field.width) + 0.5 || b.y > vp.height - sf.bottom + 0.5) out.push(`the battlefield runs off the safe screen (${Math.round(a.x)},${Math.round(a.y)} to ${Math.round(b.x)},${Math.round(b.y)})`);
        const cvb = await page.locator('#cv').boundingBox();
        if (Math.abs(cvb.width - field.width) > 1 || Math.abs(cvb.height - field.height) > 1 && s.screen !== 'replay') out.push(`the canvas (${Math.round(cvb.width)}×${Math.round(cvb.height)}) does not fill the field (${Math.round(field.width)}×${Math.round(field.height)})`);
        const panelOpen = await page.evaluate(() => getComputedStyle(document.getElementById('panel')).display !== 'none');
        if (panelOpen) {
          // in battle every control in the unit panel must be in view; in deployment the long lists may
          // scroll, but the main action (Begin battle) must not
          const hidden = await page.evaluate((deploy) => { const p = document.getElementById('panel'), pr = p.getBoundingClientRect(); return [...p.querySelectorAll('button')].filter((x) => x.offsetParent && (!deploy || x.classList.contains('dark')) && (x.getBoundingClientRect().bottom > pr.bottom + 0.5 || x.getBoundingClientRect().top < pr.top - 0.5)).map((x) => x.innerText.trim()); }, s.screen === 'deploy');
          if (hidden.length) out.push(`panel buttons need scrolling to reach: ${hidden.join(', ')}`);
        }
      }
      return out.map((m) => `${where}: ${m}`);
    },
    close: () => ctx.close(),
  };
  return g;
}
function interpolate(a, b, n) { const out = []; for (let i = 1; i <= n; i++) out.push({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }); return out; }
