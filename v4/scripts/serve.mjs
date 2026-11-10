import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(projectRoot, 'dist');
const port = Number(process.env.PORT || 4178);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer(async (request, response) => {
  try {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    let relative = pathname.replace(/^\/+/, '');
    // Both the local root and the future collection prefix exercise the same portable output.
    if (relative === 'v4' || relative.startsWith('v4/')) relative = relative.slice(2).replace(/^\/+/, '');
    const filename = path.resolve(publicRoot, relative || 'index.html');
    if (filename !== publicRoot && !filename.startsWith(`${publicRoot}${path.sep}`)) {
      response.writeHead(403).end('Forbidden');
      return;
    }
    const info = await stat(filename);
    const resolvedFile = info.isDirectory() ? path.join(filename, 'index.html') : filename;
    const buffer = await readFile(resolvedFile);
    response.writeHead(200, {
      'Content-Type': types[path.extname(resolvedFile).toLowerCase()] || 'application/octet-stream',
      'Content-Length': buffer.byteLength,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : buffer);
  } catch (error) {
    const badRequest = error instanceof URIError || error.code === 'ERR_INVALID_URL';
    response.writeHead(badRequest ? 400 : 404, { 'Content-Type': 'text/plain; charset=utf-8' }).end(badRequest ? 'Bad request' : 'Not found');
  }
});

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use.` : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Local: http://127.0.0.1:${port}/`);
  console.log(`Version-prefix check: http://127.0.0.1:${port}/v4/`);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
