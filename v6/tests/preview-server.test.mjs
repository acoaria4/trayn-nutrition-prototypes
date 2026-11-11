import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createPreviewServer } from '../scripts/serve.mjs';

let server;
let origin;
before(async () => {
  const fixtureRoot = await mkdtemp(path.join(os.tmpdir(), 'trayn-v6-server-'));
  await writeFile(path.join(fixtureRoot, 'index.html'), '<!doctype html><title>TRAYN V6 preview fixture</title>');
  await writeFile(path.join(fixtureRoot, 'clip.mp4'), Buffer.from('0123456789'));
  await writeFile(path.join(fixtureRoot, '.private.json'), '{}');
  server = createPreviewServer(fixtureRoot);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await new Promise(resolve => server.close(resolve)); });

test('root and version prefix serve the same document', async () => {
  const [root, version] = await Promise.all([fetch(`${origin}/`), fetch(`${origin}/v6/`)]);
  assert.equal(root.status, 200);
  assert.equal(version.status, 200);
  assert.equal(await root.text(), await version.text());
  const redirect = await fetch(`${origin}/v6`, { redirect: 'manual' });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('location'), '/v6/');
});
test('video byte ranges preserve exact lengths and contents', async () => {
  const range = await fetch(`${origin}/v6/clip.mp4`, { headers: { Range: 'bytes=2-5' } });
  assert.equal(range.status, 206);
  assert.equal(range.headers.get('content-type'), 'video/mp4');
  assert.equal(range.headers.get('content-range'), 'bytes 2-5/10');
  assert.equal(range.headers.get('content-length'), '4');
  assert.equal(await range.text(), '2345');
  const suffix = await fetch(`${origin}/clip.mp4`, { headers: { Range: 'bytes=-3' } });
  assert.equal(await suffix.text(), '789');
  const invalid = await fetch(`${origin}/clip.mp4`, { headers: { Range: 'bytes=10-' } });
  assert.equal(invalid.status, 416);
});
test('HEAD, method restrictions and hidden metadata are handled without mutation', async () => {
  const head = await fetch(`${origin}/clip.mp4`, { method: 'HEAD', headers: { Range: 'bytes=0-2' } });
  assert.equal(head.status, 206);
  assert.equal(head.headers.get('content-length'), '3');
  assert.equal(await head.text(), '');
  assert.equal((await fetch(`${origin}/`, { method: 'POST' })).status, 405);
  assert.equal((await fetch(`${origin}/v6/.private.json`)).status, 403);
  assert.equal((await fetch(`${origin}/missing`)).status, 404);
});
