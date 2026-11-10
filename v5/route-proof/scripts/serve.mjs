import {createServer} from 'node:http';
import {readFile,realpath,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist'),port=Number(process.env.PORT||4183),prefix='/v5/route-proof';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const inside=name=>name===root||name.startsWith(root+path.sep);
const server=createServer(async(req,res)=>{try{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
 const pathname=decodeURIComponent((req.url||'/').split(/[?#]/)[0]);
 if(/[\\\0]/.test(pathname)||pathname.split('/').some(s=>s==='.'||s==='..')){res.writeHead(403).end();return;}
 if(pathname===prefix){res.writeHead(308,{Location:prefix+'/'}).end();return;}
 const relative=pathname.startsWith(prefix+'/')?pathname.slice(prefix.length+1):pathname.replace(/^\/+/, '');
 let file=path.resolve(root,relative||'index.html');if(!inside(file))throw Error('Path outside proof');if((await stat(file)).isDirectory())file=path.join(file,'index.html');if(!inside(await realpath(file)))throw Error('Symlink outside proof');
 const bytes=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':bytes.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404,{'Content-Type':'text/plain'}).end('Not found');}});
server.on('error',e=>{console.error(e.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log(`Local only: http://127.0.0.1:${port}${prefix}/`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
