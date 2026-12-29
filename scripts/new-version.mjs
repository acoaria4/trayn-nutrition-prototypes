// Start the next version: node scripts/new-version.mjs shortName
// One number line is shared with trayn-nutrition-releases, so both repositories are checked for the highest number in use.
// Creates <next>-shortName from the latest main and writes VERSION. Pushes nothing.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const releases = resolve(root, process.env.TRAYN_RELEASES ?? '../trayn-nutrition-releases');
const fail = message => { console.error(message); process.exit(1); };
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const name = process.argv[2];
if (!/^[a-z][A-Za-z0-9]*$/.test(name ?? '')) fail('Give a short camelCase name, for example: node scripts/new-version.mjs labResults');
if (!existsSync(releases)) fail(`Clone trayn-nutrition-releases next to this repository first (looked in ${releases}).`);
if (git(root, 'status', '--porcelain')) fail('Commit or stash your changes first.');

// 2.3, 2.3.1 and v2.3 all count as 2.3. Numbers go up by 0.1, so 2.9 is followed by 3.0.
const tenths = text => { const m = text.match(/^v?(\d+)\.(\d)(?:\.\d+)?(?:-|$)/); return m ? Number(m[1]) * 10 + Number(m[2]) : 0; };
const used = [];
for (const repo of [root, releases]) {
  git(repo, 'fetch', '--quiet', '--prune', '--tags', 'origin');
  const refs = git(repo, 'for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes/origin', 'refs/tags').split('\n');
  used.push(...refs.map(ref => tenths(ref.replace(/^refs\/(heads|tags|remotes\/origin)\//, ''))));
}
// VERSION keeps the last number after its branch has been merged and deleted.
used.push(tenths(readFileSync(resolve(root, 'VERSION'), 'utf8').trim()));
try { used.push(tenths(git(root, 'show', 'origin/main:VERSION'))); } catch { /* main has no VERSION yet */ }

const next = Math.max(...used) + 1, version = `${Math.floor(next / 10)}.${next % 10}`, branch = `${version}-${name}`;
git(root, 'switch', '--no-track', '-c', branch, 'origin/main');
writeFileSync(resolve(root, 'VERSION'), `${version}\n`);
console.log(`On ${branch}. VERSION is ${version}; commit it with your first change.`);
