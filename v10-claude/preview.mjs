// Serves the finished build on this computer only: node preview.mjs
// To open it on your own phone, on the same Wi-Fi: node preview.mjs phone
import { networkInterfaces } from 'node:os';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const port = Number(process.env.PORT) || 4190;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/v10-claude(?=\/|$)/, '');
    if (!path || path.endsWith('/')) path += '/index.html';
    const file = normalize(join(root, path));
    if (!file.startsWith(root + sep)) throw new Error('outside build');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, process.argv[2] === 'phone' ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`TRAYN V10: http://127.0.0.1:${port}/`);
  if (process.argv[2] === 'phone') for (const n of Object.values(networkInterfaces()).flat()) if (n.family === 'IPv4' && !n.internal) console.log(`On your phone: http://${n.address}:${port}/`);
});
