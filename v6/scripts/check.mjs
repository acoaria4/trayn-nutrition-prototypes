import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function scriptsIn(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await scriptsIn(filename));
    else if (/\.(?:m?js)$/.test(entry.name)) result.push(filename);
  }
  return result;
}
const files = [...await scriptsIn(path.join(projectRoot, 'src')), ...await scriptsIn(path.join(projectRoot, 'scripts'))];
for (const filename of files) {
  const result = spawnSync(process.execPath, ['--check', filename], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
const build = spawnSync(process.execPath, [path.join(projectRoot, 'scripts', 'build.mjs')], { stdio: 'inherit' });
process.exitCode = build.status || 0;
