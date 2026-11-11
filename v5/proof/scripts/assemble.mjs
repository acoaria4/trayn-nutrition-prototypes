import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const checkout=path.join(root,'sites/trayn-nutrition-v2/.sites-checkout');
const distribution=path.join(checkout,'dist');
const output=path.join(root,'output/sites-v5-proof');
const baselinePath=path.join(output,'baseline.json');
const proofSource=path.join(root,'v5/proof/dist');
const target=path.join(distribution,'v5/proof');
const digest=async filename=>createHash('sha256').update(await readFile(filename)).digest('hex');
async function files(directory,base=directory){const out=[];for(const entry of await readdir(directory,{withFileTypes:true})){if(entry.isSymbolicLink())throw new Error('Unexpected collection symlink');const name=path.join(directory,entry.name);out.push(...(entry.isDirectory()?await files(name,base):[path.relative(base,name).split(path.sep).join('/')]));}return out;}
const hosting=JSON.parse(await readFile(path.join(checkout,'.openai/hosting.json'),'utf8'));
if(hosting.project_id!=='appgprj_6ad019fa261081918a78a062818d6585'||hosting.static?.directory!=='dist')throw new Error('Wrong Sites collection checkout');
if(process.argv.includes('--baseline')){
  const baseline=Object.fromEntries(await Promise.all((await files(distribution)).map(async name=>[name,await digest(path.join(distribution,name))])));
  if(Object.keys(baseline).some(name=>name.startsWith('v5/proof/')))throw new Error('Proof already exists; inspect before replacing its baseline.');
  await mkdir(output,{recursive:true});
  await writeFile(baselinePath,JSON.stringify(baseline,null,2)+'\n',{flag:'wx'});
  console.log(`Recorded ${Object.keys(baseline).length} existing collection files before the isolated proof.`);
}else{
  const baseline=JSON.parse(await readFile(baselinePath,'utf8'));
  async function verify(){for(const [name,hash] of Object.entries(baseline)){if(await digest(path.join(distribution,name))!==hash)throw new Error(`An existing collection file changed: ${name}`);}}
  await verify();
  await cp(proofSource,target,{recursive:true});
  const sourceFiles=await files(proofSource),targetFiles=await files(target);
  if(sourceFiles.length!==targetFiles.length)throw new Error('Unexpected proof output files');
  for(const name of sourceFiles)if(await digest(path.join(proofSource,name))!==await digest(path.join(target,name)))throw new Error(`Proof assembly mismatch: ${name}`);
  await verify();
  const unknown=(await files(distribution)).filter(name=>!Object.hasOwn(baseline,name)&&!name.startsWith('v5/proof/'));
  if(unknown.length)throw new Error(`Unexpected non-proof additions: ${unknown.join(', ')}`);
  console.log(`Assembled /v5/proof/: ${sourceFiles.length} files. Preserved all ${Object.keys(baseline).length} existing collection files byte for byte.`);
}
