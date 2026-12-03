// Bundles src/ui/main.js (and everything it imports) into one script, inlines it and the icon
// into src/template.html, and writes index.html — the single file GitHub Pages serves.
//   node scripts/build.mjs           build
//   node scripts/build.mjs --check   fail if the committed index.html is out of date
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as esbuild from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

export async function build() {
  const out = await esbuild.build({
    entryPoints: [join(root, 'src/ui/main.js')], bundle: true, format: 'iife', write: false,
    target: ['safari15', 'chrome100'], legalComments: 'none', charset: 'utf8',
  });
  const js = out.outputFiles[0].text;
  let html = read('src/template.html');
  if (!html.includes('/*APP*/')) throw new Error('src/template.html is missing /*APP*/');
  html = html.replace('/*APP*/', () => js);
  const icon = readFileSync(join(root, 'src/icon.png')).toString('base64');
  html = html.replace('/*ICON*/', () => `data:image/png;base64,${icon}`);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = await build();
  if (process.argv.includes('--check')) {
    if (read('index.html') !== html) { console.error('index.html is stale: run `npm run build` and commit it.'); process.exit(1); }
    console.log('index.html is up to date.');
  } else {
    writeFileSync(join(root, 'index.html'), html);
    console.log(`built index.html (${html.length} bytes)`);
  }
}
