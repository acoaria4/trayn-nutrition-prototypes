// Copy a finished Shopify theme into trayn-nutrition-releases: node scripts/promote-theme.mjs [v3/shopify]
// Uses the same version and branch name there, and records the source commit and every file's SHA-256 in release.json.
// Commits, pushes and publishes nothing.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const FOLDERS = ['assets', 'config', 'layout', 'locales', 'sections', 'snippets', 'templates'];
const root = fileURLToPath(new URL('..', import.meta.url));
const releases = resolve(root, process.env.TRAYN_RELEASES ?? '../trayn-nutrition-releases');
const from = (process.argv[2] ?? 'v3/shopify').replace(/\/+$/, ''), source = resolve(root, from);
const fail = message => { console.error(message); process.exit(1); };
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const works = (cwd, ...args) => { try { git(cwd, ...args); return true; } catch { return false; } };

// 1. The version, the branch and VERSION agree.
const version = readFileSync(resolve(root, 'VERSION'), 'utf8').trim(), branch = git(root, 'branch', '--show-current');
if (!/^\d+\.\d$/.test(version) || !(branch.startsWith(`${version}-`) || branch.startsWith(`${version}.`))) fail(`VERSION is ${version} but the branch is ${branch || 'detached'}. Promote from the version's own branch.`);

// 2. The theme is complete, passes its own checks, and is exactly what is committed.
for (const folder of FOLDERS) if (!existsSync(resolve(source, folder))) fail(`${from}/${folder} is missing. Only a native Shopify theme can be promoted.`);
for (const script of ['build', 'check']) execFileSync('npm', ['run', '--silent', script], { cwd: source, stdio: 'inherit' });
if (git(root, 'status', '--porcelain', '--', from)) fail(`${from} has uncommitted changes, or the build changed it. Commit them, then promote again.`);
const commit = git(root, 'rev-parse', 'HEAD');
if (!git(root, 'branch', '-r', '--contains', commit)) console.warn('Note: this commit is not on GitHub yet. Push this branch so that the release can be traced.');

// 3. The destination is the right repository, and holds no work this would overwrite.
if (!existsSync(releases)) fail(`Clone trayn-nutrition-releases next to this repository first (looked in ${releases}).`);
if (!/trayn-nutrition-releases(\.git)?$/.test(git(releases, 'remote', 'get-url', 'origin'))) fail(`${releases} is not trayn-nutrition-releases.`);
const owned = [...FOLDERS, 'release.json'];
if (!works(releases, 'diff', '--quiet', '--', ...owned) || git(releases, 'ls-files', '--others', '--', ...owned)) fail('The theme files in trayn-nutrition-releases have changes that are not staged or committed. Deal with those first.');
if (git(releases, 'branch', '--show-current') !== branch) {
  git(releases, 'fetch', '--quiet', 'origin');
  if (works(releases, 'rev-parse', '--verify', `refs/heads/${branch}`)) git(releases, 'switch', branch);
  else if (works(releases, 'rev-parse', '--verify', `refs/remotes/origin/${branch}`)) git(releases, 'switch', '--track', `origin/${branch}`);
  else git(releases, 'switch', '--no-track', '-c', branch, 'origin/main');
}

// 4. Replace the seven theme folders with the committed files, and write the receipt.
const files = git(root, 'ls-files', '-z', '--', ...FOLDERS.map(folder => `${from}/${folder}`)).split('\0').filter(Boolean).map(path => path.slice(from.length + 1)).sort();
for (const folder of FOLDERS) rmSync(resolve(releases, folder), { recursive: true, force: true });
const hashes = {};
for (const file of files) {
  const target = resolve(releases, file);
  mkdirSync(dirname(target), { recursive: true });
  cpSync(resolve(source, file), target);
  hashes[file] = createHash('sha256').update(readFileSync(target)).digest('hex');
}
const receipt = { version, branch, source: { repository: 'acoaria4/trayn-nutrition-prototypes', path: from, commit }, promotedAt: new Date().toISOString(), files: hashes };
writeFileSync(resolve(releases, 'release.json'), `${JSON.stringify(receipt, null, 2)}\n`);
console.log(`Promoted ${files.length} files from ${from} at ${commit.slice(0, 7)} to ${releases} on ${branch}.\nNext, in that folder: npm run verify, review the diff, then commit.`);
