# TRAYN V6 local review

YAAS-inspired exploration of WHEY, YEAST Protein and Radiance. This is an independent local version. Pioneer remains reserved for V7; the Cartier handoff is separate.

**Published:** [Open V6](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v6/) · Sites collection version 16 · 10 November 2026. [Release receipt](production/RELEASE.json).

**GitHub Pages:** [Open V6 on Pages](https://acoaria4.github.io/trayn-nutrition-prototypes/v6/). The owner separately authorized this deployment on 11 November 2026; the Pages workflow builds the same source under the repository path prefix.

Current review copy: **FIND YOUR TRAYN.** at the opening and **EXPECT MORE.** at closing. Radiance now matches the pouches' bright studio-packshot treatment, with its brushed-gold detail retained. [Current lighting decision and comparisons](production/RADIANCE_LIGHTING.md) supersede the earlier dark physical-material treatment.

## Preview

Open http://127.0.0.1:4186/v6/ while the local preview server is running. From this folder, use Node 22 or newer:

```powershell
npm run dev
```

The build has no npm install step. The small set of Three.js modules is vendored locally with its license. The server binds to `127.0.0.1`; it does not publish a website. Build output is `v6/dist/`.

## What is implemented

- Three-product stage with coordinated position, colour, copy and action changes; keyboard and touch selection.
- Authored closed presentation geometry, studio lighting, restrained floating motion, pointer depth and a pause control. Known front images supply the artwork. Rotation stays bounded because no approved backs or physical dimensions exist for the development products.
- A shared second product view carries scroll-controlled depth through the three product chapters, then reunites the range at closing. One canvas moves between those hosts; offscreen rendering stops. A chapter pause control shares the hero's motion setting.
- WHEY purchase links, preparation information, unchanged original front/back/label assets and four exact approved printed tables.
- YEAST Protein and Radiance chapters marked in development, with no purchase or release-date promises.
- Responsive phone composition, reduced motion, no-JavaScript navigation and a static product fallback if WebGL fails.

## Asset production

The original three product images are unchanged and checksum-verified by the build. `assets/products/sources.json` records their provenance. The page uses the imagegen YEAST isolation and a revised Radiance metal presentation. The owner rejected the first Radiance derivative's cardboard appearance; the new image removes paper grain. Its current known front surfaces preserve the photographed studio lighting, matching the pouches. One closed metal profile supplies the lid top and rolled seams with a soft reflection field. [Radiance revision record and prompt](production/radiance-metal-review.json) preserve its provenance. All image prompts and hashes are in `production/generated-images.json`.

The paid WHEY model and motion pilots cost **26.75 credits** total within the authorized **190-credit ceiling**. Both completed but failed identity review and are retained only in `assets/production/`, excluded from the preview bundle. The page uses authored geometry rather than the rejected Tripo model. No additional paid jobs were submitted. The checked post-pilot account balance is **407.5 credits**.

See [production brief](PRODUCTION_BRIEF.md), [credit ledger](ASSET_BUDGET.json), [model review](production/whey-pilot-review.json) and [motion review](production/whey-motion-review.json).

## Verification

```powershell
npm run build
npm run check
npm test
npm run verify:browser
node scripts/verify-story.mjs
node scripts/capture-story.mjs
```

Browser verification uses the repository's existing Playwright installation from `v2/node_modules/`. Reports and desktop/phone captures are under `../output/playwright/v6/`. It checks selection and geometry state, keyboard controls, pause and reduced motion, product labels, no-JavaScript navigation, local resource loading and overflow. Build checks validate original image hashes and exact WHEY disclosure content. Server tests cover serving, media ranges and traversal protection.

The revised Radiance/headline version passed **18 baseline browser checks and 7 story-motion groups, with zero browser/resource/console errors** on 10 November 2026. Three unchanged server tests had already passed. The story checks verify one reused canvas, reversible pose changes, correct product identity, pause/reduced/offscreen frame stops, a complete phone closing lineup and the WHEY label viewer after visiting every 3D chapter. Saved 33 fresh captures plus six separate Radiance material-review views (39 total); earlier evidence is preserved in `../output/v6-before-radiance-metal-20261110/`. The revised build contains 25 files, 13 assets, 49 checked local references and 20 in-page links.

Chrome automation and screenshots are development evidence. Physical-device Safari, long-session battery use, low-end GPU performance and owner visual approval are still separate review steps. Static Hallmark lint has no failures or mandatory reflex findings; the remaining advisory findings and rationale are in `production/design-review.json`.

## Publication

The owner explicitly authorized committing all current work and publishing/deploying the versions on 10 November 2026. This concrete result is published in Sites collection version 16, with earlier versions and current independent proofs preserved. This is not standing approval for future releases or unrelated Shopify changes.
