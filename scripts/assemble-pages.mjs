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
const versions=['v1','v2','v3','v4','v4-ritual','v5','v6'];
for(const version of versions)await cp(resolve(root,version,'dist'),resolve(output,version),{
 recursive:true,filter:source=>!source.endsWith('.build-report.json'),
});
// V11 lives in v11-c/, the third of the V11 studies; its public address is /v11/.
await cp(resolve(root,'v11-c/dist'),resolve(output,'v11'),{recursive:true});
for(const proof of ['proof','a-proof','route-proof'])await cp(resolve(root,'v5',proof,'dist'),resolve(output,'v5',proof),{recursive:true});
const chooser=(await readFile(resolve(root,'index.html'),'utf8')).replaceAll('/trayn-nutrition-prototypes/',`${base}/`);
await writeFile(resolve(output,'index.html'),chooser);await writeFile(resolve(output,'404.html'),chooser);await writeFile(resolve(output,'.nojekyll'),'');
console.log(`Assembled ${versions.join(', ')}, v11, three V5 proofs and opening studies for ${base||'/'} in ${output}`);
