#!/usr/bin/env node
// world.io verification CLI — one command to prove a change works.
//
//   node verify/cli.mjs all [--ci]            lint, types, build, engine tests, every product scenario
//   node verify/cli.mjs run [names…] [--device phone|mac] [--browser chromium|webkit]
//   node verify/cli.mjs shot <screen> [--device phone|mac]   one screenshot of any screen
//   node verify/cli.mjs list                  scenarios and screens
//
// Evidence (screenshots, report.json) goes to verify-out/. --ci makes a missing WebKit a failure
// and checks that the committed index.html is up to date instead of rebuilding it.
import { spawnSync } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { serve, launch, openGame, OUT, ROOT, Failure, DEVICES } from './harness.mjs';
import { scenarios } from './scenarios.mjs';

const args = process.argv.slice(2);
const cmd = args[0] || 'all';
const flag = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : null; };
const CI = args.includes('--ci');
const positional = [];
for (let i = 1; i < args.length; i++) { if (['--device', '--browser'].includes(args[i])) { i++; continue; } if (!args[i].startsWith('--')) positional.push(args[i]); }

const SCREENS = {
  menu: async (g) => g.call('go', 'menu'),
  prologue: async (g) => { await g.call('go', 'menu'); await g.press('begin-campaign'); },
  brief: async (g) => g.call('go', 'brief'),
  deploy: async (g) => g.call('startDeploy', 'crescent'),
  battle: async (g) => { await g.call('startDeploy', 'crescent'); await g.press('begin'); await g.call('advance', 900); },
  tutorial: async (g) => g.call('startTutorial'),
  formations: async (g) => g.call('go', 'formations'),
};

function step(name, command, commandArgs) {
  process.stdout.write(`\n▶ ${name}\n`);
  const r = spawnSync(command, commandArgs, { cwd: ROOT, stdio: 'inherit', shell: false });
  if (r.status !== 0) { console.error(`✗ ${name} failed`); return false; }
  return true;
}

async function runScenarios(names, { devices, browsers }) {
  const server = await serve();
  const results = [];
  try {
    for (const browserName of browsers) {
      const wanted = names.filter((n) => (scenarios[n].browsers || ['chromium']).includes(browserName));
      if (!wanted.length) continue;
      const { browser, reason } = await launch(browserName);
      if (!browser) {
        const r = { browser: browserName, skipped: reason };
        results.push(r);
        console.log(`${CI ? '✗' : '–'} ${browserName}: ${reason}${CI ? '' : ' (skipped here; runs in CI)'}`);
        if (CI) r.failed = true;
        continue;
      }
      for (const device of devices) {
        for (const name of wanted) {
          const sc = scenarios[name];
          if (!(sc.devices || ['phone', 'mac']).includes(device)) continue;
          const dir = join(OUT, `${browserName}-${device}`, name);
          const g = await openGame(browser, server.url, device, dir);
          const t0 = Date.now(); let error = null;
          try { await sc.run(g); } catch (e) { error = e instanceof Failure ? e.message : (e.stack || String(e)); try { await g.shot('FAILED'); } catch { /* page gone */ } }
          if (!error && g.problems.length) error = g.problems.join('\n');
          const r = { browser: browserName, device, scenario: name, ok: !error, error, seconds: (Date.now() - t0) / 1000, evidence: dir };
          results.push(r);
          console.log(`${r.ok ? '✓' : '✗'} ${browserName}/${device} ${name} (${r.seconds.toFixed(1)}s)${error ? '\n    ' + error.split('\n').join('\n    ') : ''}`);
          await g.close();
        }
      }
      await browser.close();
    }
  } finally { await server.close(); }
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, 'report.json'), JSON.stringify(results, null, 1));
  return results;
}

async function main() {
  if (cmd === 'list') {
    for (const [n, s] of Object.entries(scenarios)) console.log(`${n.padEnd(30)} ${s.about}`);
    console.log(`\nscreens for "shot": ${Object.keys(SCREENS).join(', ')}`);
    return 0;
  }
  if (cmd === 'shot') {
    const screen = positional[0], device = flag('device') || 'phone';
    if (!SCREENS[screen]) { console.error(`unknown screen "${screen}". Try: ${Object.keys(SCREENS).join(', ')}`); return 2; }
    const server = await serve(); const { browser, reason } = await launch('chromium');
    if (!browser) { console.error(reason); return 1; }
    const g = await openGame(browser, server.url, device, join(OUT, 'shots'));
    await SCREENS[screen](g); await g.page.waitForTimeout(300);
    const file = await g.shot(`${screen}-${device}`);
    console.log(file); if (g.problems.length) console.error(g.problems.join('\n'));
    await browser.close(); await server.close();
    return g.problems.length ? 1 : 0;
  }
  const devices = flag('device') ? [flag('device')] : Object.keys(DEVICES);
  // (each scenario says which devices it runs on; most run on the phone and the Mac)
  const browsers = flag('browser') ? [flag('browser')] : ['chromium', 'webkit'];
  if (cmd === 'run') {
    const names = positional.length ? positional : Object.keys(scenarios);
    for (const n of names) if (!scenarios[n]) { console.error(`unknown scenario "${n}" (see: node verify/cli.mjs list)`); return 2; }
    await rm(OUT, { recursive: true, force: true });
    const res = await runScenarios(names, { devices, browsers });
    return summarize(res);
  }
  if (cmd === 'all') {
    const ok = step('lint', 'npx', ['eslint', '.'])
      && step('types', 'npx', ['tsc', '-p', 'jsconfig.json'])
      && step(CI ? 'index.html is up to date' : 'build', 'node', ['scripts/build.mjs', ...(CI ? ['--check'] : [])])
      && step('engine and campaign tests', 'node', ['--test', '--test-reporter=dot', 'test/engine/*.test.js', 'test/campaign/*.test.js']);
    if (!ok) return 1;
    process.stdout.write('\n▶ product scenarios\n');
    await rm(OUT, { recursive: true, force: true });
    const res = await runScenarios(Object.keys(scenarios), { devices, browsers });
    return summarize(res);
  }
  console.error(`unknown command "${cmd}"`); return 2;
}

function summarize(res) {
  const ran = res.filter((r) => !r.skipped), failed = res.filter((r) => r.ok === false || r.failed);
  console.log(`\n${failed.length ? '✗' : '✓'} ${ran.length - failed.filter((r) => !r.skipped).length}/${ran.length} scenarios passed${res.some((r) => r.skipped) ? ' (some browsers skipped)' : ''}. Evidence: verify-out/`);
  return failed.length ? 1 : 0;
}

process.exitCode = await main();
