// node preview.mjs         http://127.0.0.1:4191/ on this computer only
// node preview.mjs phone   also prints an address for a phone on the same Wi-Fi
import { networkInterfaces } from 'node:os';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, ''), port = Number(process.env.PORT) || 4191, phone = process.argv[2] === 'phone';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain', '.pdf': 'application/pdf' };
createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(root, path)); if (!file.startsWith(root + sep)) throw 0;
    const body = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, phone ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`TRAYN V11: http://127.0.0.1:${port}/`);
  if (phone) for (const n of Object.values(networkInterfaces()).flat()) if (n.family === 'IPv4' && !n.internal) console.log(`On your phone: http://${n.address}:${port}/`);
});
