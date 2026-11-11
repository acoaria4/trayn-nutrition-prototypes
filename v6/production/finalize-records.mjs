import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const digest = async relative => createHash('sha256').update(await readFile(path.join(projectRoot, relative))).digest('hex');
const recordPath = path.join(projectRoot, 'production/generated-images.json');
const record = JSON.parse(await readFile(recordPath, 'utf8'));
const entries = {
  yeast: { derivative: 'assets/products/yeast-cutout.png', usedInPage: true, decision: 'Accepted after alpha and browser review; original retained unchanged.' },
  radiance: { derivative: 'assets/products/radiance-cutout.png', usedInPage: true, decision: 'Accepted after alpha and browser review; original retained unchanged.' },
  'whey-angle': { derivative: 'assets/production/raw/whey-angle.png', usedInPage: false, decision: 'Authored concept view used only as pilot model input; not manufacturer-verified.' }
};
for (const item of record.images) {
  if (!entries[item.id]) continue;
  Object.assign(item, entries[item.id]);
  item.sha256 = await digest(item.derivative);
}
if (!record.images.some(item => item.id === 'whey-film')) record.images.push({
  id: 'whey-film',
  derivative: 'assets/production/whey-film-keyframe.png',
  prompt: "Use case: identity-preserve product-mockup. Create a cinematic commercial product-film keyframe using the supplied approved TRAYN WHEY Belgian Chocolate pouch as the exact identity reference. One complete pouch floats upright in the centre of a seamless saturated scarlet red studio with a soft red-to-warm-coral light gradient and a very faint grounded soft shadow far beneath it. No other objects. Camera at product level, long lens, front almost square to camera with only 8 degrees of turn, entire pack including top seam and base inside frame. Product about 72% of image height, generous clean space around it. Beautiful controlled studio lighting reveals black metallic foil and red/silver printed slipstream without gloss overpowering the readable lettering. Preserve EXACT silver TRAYN NUTRITION logo, WHEY, Belgian Chocolate, Net Quantity: 500 g and the original printed red/silver sweep. No redesign, no new text or labels, no person, no powder, no simulated burning, no flame or smoke. The background is an abstract brand studio, not product evidence. Output one clean 16:9 landscape movie frame, not a website mockup; no headings/UI/copy outside the pack.",
  usedInPage: false,
  decision: 'Pilot start/end reference only. Generated video rejected; keyframe retained source-only.',
  sha256: await digest('assets/production/whey-film-keyframe.png')
});
await writeFile(recordPath, JSON.stringify(record, null, 2) + '\n');
const motionPath = path.join(projectRoot, 'production/whey-motion-review.json');
const motion = JSON.parse(await readFile(motionPath, 'utf8'));
motion.sha256 = await digest(motion.source);
motion.bytes = (await readFile(path.join(projectRoot, motion.source))).length;
await writeFile(motionPath, JSON.stringify(motion, null, 2) + '\n');
console.log('Recorded imagegen derivatives and the motion pilot hash.');

