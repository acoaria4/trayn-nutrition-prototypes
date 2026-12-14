import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const options = { bundle: true, minify: true, target: 'es2022', legalComments: 'eof' };
await Promise.all([
  build({ ...options, entryPoints: ['scripts/storefront-entry.js'], format: 'iife', outfile: 'assets/trayn.js' }),
  build({ ...options, entryPoints: ['scripts/desktop-motion.js'], format: 'esm', outfile: 'assets/trayn-motion.js' }),
]);
const reference = await readFile('scripts/reference/v3.css', 'utf8');
const css = reference.replace(/\/(?:images|fonts)\/([A-Za-z0-9_./-]+)/g, (_, path) => path.split('/').at(-1));
const layers = await Promise.all(['commerce', 'mobile-motion', 'mobile-chapters', 'feedback', 'label-reader', 'support'].map(name => readFile(`scripts/${name}.css`, 'utf8')));
await writeFile('assets/trayn.css', [css, ...layers].join('\n'));
const pages = await Promise.all(['collection', 'product-gallery'].map(name => readFile(`scripts/${name}.css`, 'utf8')));
await writeFile('assets/trayn-pages.css', pages.join('\n'));
console.log('Built theme assets.');
