import { readFile, writeFile } from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const asset='assets/products/radiance-metal-v2.png';
const bytes=await readFile(path.join(root,asset));
const entry={
 id:'radiance-metal-v2', derivative:asset, tool:'Built-in imagegen',
 generatedOn:'2026-11-10', sha256:createHash('sha256').update(bytes).digest('hex'),
 prompt:"Use case: precise-object-edit / product-mockup.\nEdit target: the supplied TRAYN Nutrition Radiance Café Latte ivory-and-gold tin packaging images. Recreate this SAME package as a premium photoreal metal nutrition tin for our interactive website. The current body looks like textured paper/cardboard: REMOVE all paper fibres, embossed paper grain, cardboard edges and parchment surface. Material correction only, retain the entire graphic identity and layout.\nMake the body smooth ivory lacquer-coated metal with subtle broad studio reflections and crisp printed brown artwork, convincing cylindrical light falloff, gently reflective enamel and dense rigid metal construction. The champagne-gold lid is machined/brushed metal with precise rolled and pressed rims, a realistic thin recessed circular top, bright narrow edge highlights and darker reflected bands. The base has a thin rolled gold metal crimp. Controlled satin metallic luxury finish, no plastic look, no fake glow, no overblown chrome.\nPreserve EXACT TRAYN symbol and NUTRITION wordmark, dark brown Radiance script, DAILY PROTEIN, gold sunburst and leaf artwork, coffee cup/botanical engraving, CAFE LATTE, 500 g, Contains Milk, and PACKAGING CONCEPT — NOT FOR SALE. Keep all text, graphic positions, ivory/gold/brown colours and proportions. No added claims or redesigned label. Front-facing whole tin, same tall diameter-to-height proportions as the reference, long lens, product-level camera with just enough elevation to see a slim top ellipse; no visible side or back artwork invented. Complete lid and base inside frame, upright, centred, about 85% image height, modest transparent margins.\nOutput one extremely sharp commercial packshot against true transparent alpha. No room, surface, floor, cast shadow, halo, glow, background gradient or caption. The metal reads through accurate reflections and construction, not a surrounding glow.",
 usedInPage:true,
 decision:'Replacement material study after owner rejected cardboard appearance. Preserves label design; smooth ivory lacquer and champagne-gold metal. Integrated appearance requires local review.',
 sourceReferences:['assets/products/radiance.png','assets/products/radiance-cutout.png'],
 alphaInspection:{width:1024,height:1536,bounds:[101,93,923,1421],zeroAlphaPixels:494522,edgeMaxAlpha:1}
};
const generatedPath=path.join(root,'production/generated-images.json');
const generated=JSON.parse(await readFile(generatedPath,'utf8'));
const old=generated.images.find(x=>x.id==='radiance');
if(old){old.usedInPage=false;old.decision='Preserved earlier isolation. Owner rejected paper/cardboard appearance; replaced locally by radiance-metal-v2.';}
const index=generated.images.findIndex(x=>x.id===entry.id);
if(index<0)generated.images.push(entry);else generated.images[index]=entry;
await writeFile(generatedPath,JSON.stringify(generated,null,2)+'\n');
await writeFile(path.join(root,'production/radiance-metal-review.json'),JSON.stringify({
 reviewedOn:'2026-11-10', ownerFeedback:'Radiance looks like cardboard and does not meet the expected standard.',
 status:'candidate-awaiting-integrated-visual-review', ownerApproval:'Pending local review; no publication authorized.',
 asset:entry,
 rendererChanges:['Replace full photographed-tin skin with printed-body-only registration.','Use physical lacquer for the printed body.','Build one profiled metal lid and rolled heel; remove duplicate bitmap lid.'],
 higgsfieldCreditsSpentForThisRevision:0
},null,2)+'\n');
const budgetPath=path.join(root,'ASSET_BUDGET.json');
const budget=JSON.parse(await readFile(budgetPath,'utf8'));
budget.chatgptImagegen='Five derivatives generated: YEAST isolation; original Radiance isolation later rejected for paper/cardboard appearance; source-only WHEY model angle and film keyframe; revised Radiance metal presentation. The page uses YEAST isolation and revised Radiance metal. No Higgsfield image credits spent.';
await writeFile(budgetPath,JSON.stringify(budget,null,2)+'\n');
console.log('Recorded Radiance metal v2 provenance, prompt, hash and unchanged paid-credit spend.');

