import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
const require = createRequire(import.meta.url);
const sharp = require('G:/Programs/trayn-alternates/node_modules/sharp');
const root = path.resolve(import.meta.dirname, '..');
const source = JSON.parse(await readFile(path.join(import.meta.dirname, 'generated-images.json'), 'utf8'));
await mkdir(path.join(root, 'assets/production/raw'), { recursive: true });
const reports = [];
for (const item of source.images) {
  const raw = path.join(root, 'assets/production/raw', `${item.id}.png`);
  const sourcePath = item.path || path.join(root, item.derivative);
  if (path.resolve(sourcePath) !== path.resolve(raw)) await copyFile(sourcePath, raw);
  const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let zero = 0, solid = 0, edgeMax = 0;
  const bounds = [info.width, info.height, -1, -1];
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const a = data[(y * info.width + x) * 4 + 3];
    if (!a) zero++;
    if (a > 240) solid++;
    if (x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1) edgeMax = Math.max(edgeMax, a);
    if (a > 10) { bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y); bounds[2] = Math.max(bounds[2], x); bounds[3] = Math.max(bounds[3], y); }
  }
  reports.push({ id: item.id, width: info.width, height: info.height, zero, solid, edgeMax, bounds });
}
await writeFile(path.join(import.meta.dirname, 'alpha-report.json'), JSON.stringify(reports, null, 2) + '\n');
console.log(JSON.stringify(reports));
