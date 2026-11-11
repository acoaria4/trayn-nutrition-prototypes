import {createHash} from 'node:crypto';
import {mkdir,readFile,copyFile,readdir,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),repo=path.resolve(root,'../..'),dist=path.join(root,'dist');
const approved=path.join(repo,'v3/shopify/assets');
const sources=['index.html','src/proof.css','src/proof.js','src/routes.js','src/fire.js'];
const retail=['belgian-chocolate-wpc-front-retail.webp','trayn-logo-256.webp','barlow-800.woff2','manrope-variable.woff2','Barlow-Condensed-OFL.txt','Manrope-OFL.txt'];
const art=['fiery-slipstream.png','chocolate-fragments.png','mixing-illustration.png'];
const files=[...sources.map(name=>({source:path.join(root,name),output:name})),...retail.map(name=>({source:path.join(approved,name),output:`assets/${name}`})),...art.map(name=>({source:path.join(repo,'v5/assets',name),output:`assets/${name}`}))];
const digest=async filename=>createHash('sha256').update(await readFile(filename)).digest('hex');
const expectedA='f70166ae9b416c645b5672b205bf654c5098adea382bf00b60d6a5bbdd3ccdd7';
if(await digest(path.join(repo,'v5/assets/fiery-slipstream.png'))!==expectedA)throw Error('Approved A artwork changed.');
const html=await readFile(path.join(root,'index.html'),'utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
if(new Set(ids).size!==ids.length)throw Error('Duplicate HTML ID.');
for(const [,id] of html.matchAll(/href="#([^"]+)"/g))if(!ids.includes(id))throw Error(`Missing anchor ${id}`);
if(!html.includes('23<span>g</span>')||!html.includes('(dry basis)')||!html.includes('Per approximately 33 g serving.')||!html.includes('Contains milk, even when mixed with water.'))throw Error('Qualified product facts missing.');
if(/\b(?:lorem ipsum|TODO|placeholder)\b/i.test(html))throw Error('Unfinished proof content.');
for(const file of files){const out=path.join(dist,file.output);await mkdir(path.dirname(out),{recursive:true});await copyFile(file.source,out);if(await digest(file.source)!==await digest(out))throw Error(`Asset mismatch ${file.output}`);}
async function walk(dir){const list=[];for(const item of await readdir(dir,{withFileTypes:true})){if(item.isSymbolicLink())throw Error('Unexpected symlink');const full=path.join(dir,item.name);list.push(...item.isDirectory()?await walk(full):[full]);}return list;}
const outputs=await walk(dist),expected=new Set(files.map(f=>f.output));let references=0;
for(const filename of outputs){const name=path.relative(dist,filename).split(path.sep).join('/');if(!expected.has(name))throw Error(`Unexpected output ${name}`);if(!/\.(html|css|js)$/.test(filename))continue;const content=await readFile(filename,'utf8');let urls=[];
 if(filename.endsWith('.html'))urls=[...content.matchAll(/(src|href)="([^"]+)"/g)].map(m=>({url:m[2],parentNavigation:m[1]==='href'&&m[2]==='../'}));
 if(filename.endsWith('.css'))urls=[...content.matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g)].map(m=>m[1]);
 if(filename.endsWith('.js'))urls=[...content.matchAll(/(?:from\s*|new URL\(\s*)['"](\.[^'"]+)['"]/g)].map(m=>m[1]);
 for(const reference of urls){const url=typeof reference==='string'?reference:reference.url;if(/^(?:#|\?|[a-z]+:)/i.test(url))continue;const target=path.resolve(path.dirname(filename),url.split(/[?#]/)[0]);if(!target.startsWith(dist+path.sep)){if(typeof reference!=='string'&&reference.parentNavigation)continue;throw Error(`Nonportable reference ${url}`);}await access(target);references++;}
}
console.log(`Built local route proof: ${outputs.length} files, ${references} local references. All ${retail.length+art.length} assets copied byte for byte; approved A checksum preserved.`);
console.log(`Local-only output: ${dist}`);
