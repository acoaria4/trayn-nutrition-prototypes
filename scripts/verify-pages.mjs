import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,relative,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../dist');
const base=(process.env.PAGES_BASE??'/trayn-nutrition-prototypes').replace(/\/$/,'');
const origin='https://acoaria4.github.io';
for(const route of ['index.html','404.html','v3/index.html','v11/index.html'])assert.match(await readFile(resolve(root,route),'utf8'),/<main\b/,route);
assert.deepEqual((await readdir(root,{withFileTypes:true})).filter(e=>e.isDirectory()).map(e=>e.name).sort(),['v11','v3'],'Only V3 and V11 may be published');
async function filesWithin(dir){const files=[];for(const entry of await readdir(dir,{withFileTypes:true})){assert.ok(!entry.isSymbolicLink());const p=resolve(dir,entry.name);if(entry.isDirectory())files.push(...await filesWithin(p));else files.push(p);}return files;}
let checked=0;
for(const file of await filesWithin(root)){
 const ext=extname(file);if(!['.html','.css'].includes(ext))continue;
 const text=await readFile(file,'utf8');assert.ok(!text.includes('http://127.0.0.1:'),`Local URL in ${file}`);
 // Quoted data-URI SVGs may contain their own url(#filter) expressions.
 // Consume the complete outer URL so those aren't treated as asset files.
 let refs=ext==='.css'?[...text.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/g)].map(m=>m[1]??m[2]??m[3]):[...text.matchAll(/\b(?:href|src|poster)="([^"]*)"/g)].map(m=>m[1]);
 if(ext==='.html')for(const match of text.matchAll(/\b(?:srcset|imagesrcset)="([^"]*)"/g))refs.push(...match[1].split(',').map(x=>x.trim().split(/\s+/)[0]));
 for(const ref of refs){const url=new URL(ref.replaceAll('&amp;','&'),`${origin}${base}/${relative(root,file).split(sep).join('/')}`);if(url.origin!==origin)continue;assert.ok(url.pathname.startsWith(`${base}/`),`Escaped Pages prefix: ${ref}`);const path=resolve(root,'.'+decodeURIComponent(url.pathname.slice(base.length)));assert.ok(path===root||path.startsWith(root+sep));let info;try{info=await stat(path);if(info.isDirectory())info=await stat(resolve(path,'index.html'));}catch{assert.fail(`${relative(root,file)} → missing ${ref}`);}assert.ok(info.isFile());checked++;}
}
for(const path of ['v11/src/main.js','v11/src/world-pack.js','v11/src/world-chain.js','v11/src/world-bar.js','v11/src/world-nought.js','v11/src/cut.js','v11/vendor/three.js','v11/assets/sweep.webp','v11/assets/mark-height.webp'])assert.ok((await stat(resolve(root,path))).size>0);
const v11=await readFile(resolve(root,'v11/index.html'),'utf8'),shared=v11.match(/property="og:image" content="([^"]+)"/)?.[1];
assert.equal(shared,`${origin}${base}/v11/assets/share.jpg`,'V11 link preview must name its published picture');
const picture=(await stat(resolve(root,'v11/assets/share.jpg'))).size;assert.ok(picture>0&&picture<300_000,'V11 share picture must stay under 300 KB');
assert.match(v11,/<meta name="robots" content="noindex, nofollow">/,'V11 stays hidden from search until the owner promotes it');
assert.ok(!/class="draft"|to add/i.test(await readFile(resolve(root,'v11/index.html'),'utf8')),'V11 still has unfinished text');
console.log(`PASS: the picker, V3, V11 and ${checked} local HTML/CSS references under ${base||'/'}.`);
