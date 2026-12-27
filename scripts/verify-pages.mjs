import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,relative,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../dist');
const base=(process.env.PAGES_BASE??'/trayn-nutrition-prototypes').replace(/\/$/,'');
const origin='https://acoaria4.github.io';
for(const route of ['index.html','v1/index.html','v2/index.html','v3/index.html','v4/index.html','v4-ritual/index.html','v5/index.html','v6/index.html','v11/index.html','v5/proof/index.html','v5/a-proof/index.html','v5/route-proof/index.html','v2/drafts/index.html','v2/drafts/quiet.html','v2/drafts/tension.html','v2/drafts/flavour.html'])assert.match(await readFile(resolve(root,route),'utf8'),/<main\b/,route);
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
for(const path of ['v4/models/trayn-pouch.glb','v4/video/training-wide.mp4','v4/video/training-phone.mp4'])assert.ok((await stat(resolve(root,path))).size>0);
for(const path of ['v6/src/scene.js','v6/vendor/three/three.module.js','v6/vendor/three/three.core.js','v6/assets/products/radiance-metal-v2.png'])assert.ok((await stat(resolve(root,path))).size>0);
for(const path of ['v11/src/main.js','v11/src/world-pack.js','v11/src/world-chain.js','v11/src/world-bar.js','v11/src/world-zero.js','v11/src/cut.js','v11/vendor/three.js','v11/assets/sweep.webp','v11/assets/mark-height.webp'])assert.ok((await stat(resolve(root,path))).size>0);
assert.ok(!/class="draft"|to add/i.test(await readFile(resolve(root,'v11/index.html'),'utf8')),'V11 still has unfinished text');
console.log(`PASS: V1–V6, V11, both V4 experiences, all proofs/opening studies, and ${checked} local HTML/CSS references under ${base||'/'}.`);
