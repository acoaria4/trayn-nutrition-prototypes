// node build-dist.mjs   writes dist/: the page as published, with only the files it loads.
// Internal notes on the page (class="draft") are for review only. They are left out here, and nothing unfinished may remain.
import assert from 'node:assert/strict';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url)), out = join(root, 'dist');
const html = (await readFile(join(root, 'index.html'), 'utf8')).replace(/[ \t]*<p class="draft">[\s\S]*?<\/p>\r?\n?/g, '');
assert.ok(!/class="draft"|to add/i.test(html), 'The page still has unfinished text');

// Follow every reference from the page, its styles and its modules. The names that main.js puts together are listed by hand.
const files = new Set(['vendor/three.js', 'vendor/THREE-LICENSE.txt', 'assets/fonts/Barlow-Condensed-OFL.txt', 'assets/fonts/Manrope-OFL.txt', 'assets/share.jpg',
  ...['front', 'back', 'foil', 'sweep', 'mark-height'].map((n) => `assets/${n}.webp`)]), queue = [];
const add = (from, ref) => { const p = relative(root, resolve(root, dirname(from), ref.split(/[?#]/)[0])).split(sep).join('/'); assert.ok(!p.startsWith('..'), `Outside the page: ${ref}`); if (!files.has(p)) { files.add(p); queue.push(p); } };
for (const [, ref] of html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)) add('index.html', ref);
for (const n of ['world-pack', 'world-chain', 'world-bar', 'world-nought', 'cut']) add('index.html', `./src/${n}.js`);
while (queue.length) {
  const p = queue.pop(); if (!/\.(js|css)$/.test(p) || p.startsWith('vendor/')) continue;
  const text = await readFile(join(root, p), 'utf8');
  for (const [, ref] of text.matchAll(p.endsWith('.css') ? /url\(["']?([^"')]+)["']?\)/g : /(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) if (!ref.startsWith('data:')) add(p, ref);
}
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
let bytes = 0;
for (const p of files) { bytes += (await stat(join(root, p))).size; await cp(join(root, p), join(out, p)); }
await writeFile(join(out, 'index.html'), html);
console.log(`V11: ${files.size + 1} files, ${(bytes / 1e6).toFixed(1)} MB\n${[...files].sort().join('\n')}`);
