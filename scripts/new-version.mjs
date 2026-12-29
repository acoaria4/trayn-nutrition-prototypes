// Start the next version in both repositories: node scripts/new-version.mjs free-shipping [--bigger]
// Adds 0.0.1 to the highest version in use in either repository, or 0.1 with --bigger. Creates <version>-<slug> from each
// repository's latest main, and writes VERSION here and release.json there. Pushes nothing.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const releases = resolve(root, process.env.TRAYN_RELEASES ?? '../trayn-nutrition-releases');
const fail = message => { console.error(message); process.exit(1); };
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const slug = process.argv.slice(2).find(arg => !arg.startsWith('--')), bigger = process.argv.includes('--bigger');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) fail('Give a short lowercase name with hyphens, for example: node scripts/new-version.mjs free-shipping');
if (!existsSync(releases)) fail(`Clone trayn-nutrition-releases next to this repository first (looked in ${releases}).`);
for (const repo of [root, releases]) if (git(repo, 'status', '--porcelain')) fail(`Commit or stash the changes in ${repo} first.`);

// 2.3, 2.3.0 and v2.3.0 are the same version.
const parse = text => { const m = text.match(/^v?(\d+)\.(\d+)(?:\.(\d+))?(?:-|$)/); return m ? [m[1], m[2], m[3] ?? 0].map(Number) : [0, 0, 0]; };
const used = [];
for (const repo of [root, releases]) {
  git(repo, 'fetch', '--quiet', '--prune', '--tags', 'origin');
  const refs = git(repo, 'for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes/origin', 'refs/tags').split('\n');
  used.push(...refs.map(ref => parse(ref.replace(/^refs\/(heads|tags|remotes\/origin)\//, ''))));
}
// VERSION keeps the last number after its branch has been merged and deleted.
used.push(parse(readFileSync(resolve(root, 'VERSION'), 'utf8').trim()));
try { used.push(parse(git(root, 'show', 'origin/main:VERSION'))); } catch { /* main has no VERSION yet */ }
try { git(releases, 'cat-file', '-e', 'origin/main:layout/theme.liquid'); } catch { fail('main in trayn-nutrition-releases does not hold the theme yet. Merge the current release first, or branch from it by hand.'); }

const [major, minor, patch] = used.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).at(-1);
const version = bigger ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`, branch = `${version}-${slug}`;
for (const repo of [root, releases]) git(repo, 'switch', '--no-track', '-c', branch, 'origin/main');
writeFileSync(resolve(root, 'VERSION'), `${version}\n`);
const file = resolve(releases, 'release.json');
writeFileSync(file, `${JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), version, branch }, null, 2)}\n`);
console.log(`Both repositories are on ${branch}. Commit VERSION here and release.json there with your first change.`);
