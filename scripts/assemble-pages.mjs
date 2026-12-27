import assert from 'node:assert/strict';
import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=resolve(root,'dist');
const base=(process.env.PAGES_BASE??'/trayn-nutrition-prototypes').replace(/\/$/,'');
assert.ok(base===''||/^\/[a-zA-Z0-9_/-]+$/.test(base),'Invalid Pages base path');
assert.equal(output,resolve(root,'dist'),'Only the generated collection directory may be replaced');
await rm(output,{recursive:true,force:true});await mkdir(output,{recursive:true});
// Only V3 and V11 are published. The other versions stay in the repository; their old addresses show the picker (404.html).
await cp(resolve(root,'v3/dist'),resolve(output,'v3'),{recursive:true,filter:source=>!source.endsWith('.build-report.json')});
// V11 lives in v11-c/, the third of the V11 studies; its public address is /v11/.
await cp(resolve(root,'v11-c/dist'),resolve(output,'v11'),{recursive:true});
// V3's footer compares it with V2, which is no longer published. Here, and only here, that link opens the picker.
const page=resolve(output,'v3/index.html'),v3=await readFile(page,'utf8'),old='<a href="../v2/">Compare with V2 ';
assert.equal(v3.split(old).length,2,'V3 no longer has its one link to V2');
await writeFile(page,v3.replace(old,'<a href="../">All versions '));
const chooser=(await readFile(resolve(root,'index.html'),'utf8')).replaceAll('/trayn-nutrition-prototypes/',`${base}/`);
await writeFile(resolve(output,'index.html'),chooser);await writeFile(resolve(output,'404.html'),chooser);await writeFile(resolve(output,'.nojekyll'),'');
console.log(`Assembled v3 and v11 for ${base||'/'} in ${output}`);
