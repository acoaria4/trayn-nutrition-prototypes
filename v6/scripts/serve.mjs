import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(projectRoot, 'dist');
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.avif': 'image/avif', '.gif': 'image/gif',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.ktx2': 'image/ktx2',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8',
};
const contained = (root, filename) => filename === root || filename.startsWith(`${root}${path.sep}`);

export function createPreviewServer(root = publicRoot) {
  const resolvedRoot = path.resolve(root);
  return createServer(async (request, response) => {
    try {
      if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
      const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      if (pathname.includes('\0')) { response.writeHead(400).end('Bad request'); return; }
      if (pathname === '/v6') { response.writeHead(308, { Location: '/v6/' }).end(); return; }
      let relative = pathname.replace(/^\/+/, '');
      if (relative.startsWith('v6/')) relative = relative.slice(3);
      if (relative.split(/[\\/]/).some(segment => segment.startsWith('.'))) { response.writeHead(403).end('Forbidden'); return; }
      let filename = path.resolve(resolvedRoot, relative || 'index.html');
      if (!contained(resolvedRoot, filename)) { response.writeHead(403).end('Forbidden'); return; }
      let info = await stat(filename);
      if (info.isDirectory()) { filename = path.join(filename, 'index.html'); info = await stat(filename); }
      if (!info.isFile() || !contained(await realpath(resolvedRoot), await realpath(filename))) { response.writeHead(403).end('Forbidden'); return; }
      const headers = { 'Content-Type': mime[path.extname(filename).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' };
      let start = 0;
      let end = info.size - 1;
      let statusCode = 200;
      if (request.headers.range) {
        const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
        if (!range || (!range[1] && !range[2]) || info.size === 0) { response.writeHead(416, { ...headers, 'Content-Range': `bytes */${info.size}` }).end(); return; }
        if (!range[1]) start = Math.max(0, info.size - Number(range[2]));
        else start = Number(range[1]);
        if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= info.size) { response.writeHead(416, { ...headers, 'Content-Range': `bytes */${info.size}` }).end(); return; }
        statusCode = 206;
        headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
      }
      headers['Content-Length'] = info.size === 0 ? 0 : end - start + 1;
      response.writeHead(statusCode, headers);
      if (request.method === 'HEAD' || info.size === 0) { response.end(); return; }
      const stream = createReadStream(filename, { start, end });
      stream.on('error', () => response.destroy());
      response.on('close', () => stream.destroy());
      stream.pipe(response);
    } catch (error) {
      const statusCode = error instanceof URIError || error.code === 'ERR_INVALID_URL' ? 400 : 404;
      if (!response.headersSent) response.writeHead(statusCode, { 'Content-Type': 'text/plain; charset=utf-8' }).end(statusCode === 400 ? 'Bad request' : 'Not found');
      else response.destroy();
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4186);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer between 1 and 65535.');
  const server = createPreviewServer();
  server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use.` : error.message); process.exitCode = 1; });
  server.listen(port, '127.0.0.1', () => { console.log(`Local: http://127.0.0.1:${port}/v6/`); console.log(`Root compatibility: http://127.0.0.1:${port}/`); });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
}
