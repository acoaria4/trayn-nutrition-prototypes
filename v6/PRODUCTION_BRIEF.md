# TRAYN V6 YAAS production brief

10 November 2026, Asia/Calcutta.

The owner selected YAAS as the reference for V6 and reserved Pioneer for V7 later. The subsequent “Let’s start” authorized local development and the proposed 190-credit Higgsfield ceiling, with the 26.75-credit pilot first. The first local V6 is now reviewable at http://127.0.0.1:4186/v6/. Publication remains subject to separate explicit approval.

## Confirmed inputs

The available product sources are the current images. The owner authorized creating the missing assets and recreating imagery where necessary for quality. Recreated images are separate production derivatives: preserve the supplied identity and printed artwork, retain the originals and record provenance.

| Product | Sources available | Work still required |
|---|---|---|
| WHEY Belgian Chocolate | [Approved front copied into V6](assets/products/whey-protein.webp), approved back and readable label media in `v3/shopify/assets/`, established label content in `v5/src/`. | High-resolution production review, model reference views, geometry, materials and motion assets. No approved physical dimensions or source model were found. |
| YEAST Protein | [User-supplied pearl-and-teal pouch image](assets/products/yeast-protein.png). | Product isolation, production master, authored model views, geometry, materials and supporting imagery. Product description and claims remain limited to confirmed information and development status. |
| Radiance | [Selected Morning Gold Cafe Latte tin](assets/products/radiance.png), supporting masters and a generated floating-tin layer in `G:/Programs/trayn-alternates/docs/radiance/assets/`. | The new isolated derivative is clean in the browser and alpha inspection. Printed concept specifications remain concept artwork, not final product facts. |

No reusable 3D models or flat packaging design files were found in the searched project and Radiance folders. The WHEY label PDF is a reference, not a confirmed full packaging texture set. [Source manifest](assets/products/sources.json) records the three local originals and checksums.

## Experience to develop

YAAS is the reference for product presence, depth and coordinated selection. The TRAYN version should give the two pouches and tin a coherent shared stage while preserving their different identities.

The initial implementation milestone is:

**All-three product introduction → direct product selection → WHEY product chapter → readable information and purchase route → coherent return to the range.**

Selection should coordinate product movement, contextual imagery and copy. It must remain clear which product is active. Movement needs composed entry, development, reading and exit states, including useful reverse behaviour. The middle and closing must maintain the care established by the opening.

WHEY retains its complete factual information and existing purchase destination. YEAST Protein and Radiance receive considered introductions with clear development status. No unconfirmed nutritional, suitability, manufacturing or release claims will be created to fill scenes. Additional descriptive copy can be drafted conservatively for review.

The TRAYN scene compositions, typography and visual language will be original. YAAS's can labels, illustrations, logo, copy and particular page arrangements are not production assets. V5's fire treatments remain separate; Cartier remains assigned to a different product set.

## Asset production plan

| Asset group | Initial target | Production approach |
|---|---|---|
| Product masters | 3 images | Use ChatGPT imagegen where needed to create clean, sharp presentation masters from the current references. Preserve artwork and compare each result against its original. |
| Supporting model views | 6 images | Two controlled additional angles per product, yielding a front plus two reference angles for each model. These are authored concept reconstructions from the supplied images, not manufacturer-verified dimensions or hidden artwork. |
| Scene keyframes | 6 images | One opening and one settled frame per product. Use them for art direction, motion inputs and still presentation. Exact package typography should remain under direct control during integration. |
| Candidate product geometry | 3 models | Tripo H3.1 multiview-to-3D, followed by geometry, texture, material and identity inspection. Refine or author geometry locally as necessary. Model generation alone is not a production-quality pass. |
| Short motion studies | 3 clips | One five-second silent Kling 3.0 Pro study per product, using defined start and end frames. Keep only material that adds useful cinematic movement and maintains identity. |
| Delivery derivatives | As needed | Optimize models, textures and accepted media for the actual browser compositions. Prepare still and phone presentations and accessible product information. |

Confirm Tripo's required view ordering and media roles before producing its reference set and submitting each model. The supporting angles must satisfy that contract rather than being treated as interchangeable views.

The initial still-image target is 15 assets, plus necessary revisions within ChatGPT imagegen availability and usage limits. These do not consume Higgsfield credits. Higgsfield image generation is a budgeted backup rather than an assumed extra charge for every still.

The product models support actual browser-controlled depth and movement. Video is a possible supporting medium, not a substitute for selection, navigation, readable information or a coherent scroll sequence. Its value must be demonstrated in the pilot. Phone presentation should be composed independently; a landscape clip is not automatically an adequate phone asset.

Only views supported by the authored assets may be used. Preserve the known front artwork, avoid inventing printed text on unseen faces, and check proportions against the supplied references. Reconstructed geometry and scene illustrations must not become evidence of an actual manufacturing process, ingredient, package dimension or finished product result.

## Higgsfield quote and requested credit cap

Native Higgsfield price-only preflights were checked on 10 November 2026. They submitted no jobs and uploaded no source references. Prices must be checked again with the actual inputs before generation. The quote does not validate that the future reference files are generation-ready.

| Paid asset type | Quoted unit cost | First pass | Retry or backup allowance | Maximum quoted allocation |
|---|---:|---:|---:|---:|
| Tripo H3.1 multiview model, detailed geometry and textures, PBR, target 30,000 faces | 18 credits | 3 attempts, 54 credits | 3 further attempts, 54 credits | 108 credits |
| Kling 3.0 Pro, 5 seconds, silent, 16:9 | 8.75 credits | 3 attempts, 26.25 credits | 3 further attempts, 26.25 credits | 52.50 credits |
| Higgsfield backup image, high quality, 4K, PNG, 2:3 | 4.25 credits | 0 | Up to 6 images, 25.50 credits | 25.50 credits |
| **Total** | | **80.25 credits** | **105.75 credits** | **186 credits** |

**Approved ceiling: 190 Higgsfield credits. Actual spend: 26.75 credits.** This is a ceiling, not a target to spend. Unused retry or backup allowances remain unused. Actual inputs were re-quoted before both jobs. [Machine-readable budget and ledger](ASSET_BUDGET.json) preserve the estimates and results.

## Pilot before expanding production

Start with the imagegen product masters and scene planning, then test one WHEY model attempt and one five-second WHEY motion study. Their current combined quote is **26.75 credits**, included inside the overall allocation above.

Review the moving result for sharp artwork, credible foil and material detail, consistent proportions, usable depth and sufficient control of the composition. Review the candidate assets in the actual local browser stage. A convincing model may make some planned clips unnecessary; an unsuitable clip should not be retained solely because it was generated.

Use the demonstrated result to refine production for the remaining products. The first pilot is a quality checkpoint, not proof in advance that every generated model or clip will meet the brief.

## Local implementation and verification

Build V6 independently under `v6/`, preserving earlier versions and proofs. Keep semantic product information, navigation and actions usable throughout. Implement responsive product compositions, keyboard/touch selection and complete reduced-motion states.

Verify the three-product selection, WHEY information and purchase route, development labels, forward/reverse transitions, loading behaviour and phone performance. Compare desktop and phone recordings with the YAAS reference and the authored storyboard. Passing code checks does not establish the intended appeal.

## Pilot results and implemented asset route

The Tripo WHEY candidate completed and loaded, but failed visual acceptance: excessive box-like depth, raised letter geometry, repeated artwork on additional faces and softened fine print. Its 9.1 MB GLB and inspection evidence are retained under source-only production files. It is excluded from the preview bundle. See [model review](production/whey-pilot-review.json).

The five-second Kling pilot completed. Frame inspection at two and three seconds found stronger yaw and artificial foil folds that clip or deform the printed artwork. It is retained source-only and excluded from the page. No remaining product jobs or paid retries were submitted after those results. See [motion review](production/whey-motion-review.json).

V6 instead uses authored closed pouch volumes and a cylindrical tin with the known front images registered onto their surfaces. These provide bounded camera depth, gentle float, lighting and coordinated selection without presenting invented backs as approved package artwork. They are concept presentation geometry; manufacturing dimensions and hidden surfaces are not established by the source images. The known front imagery remains the identity authority.

Five ChatGPT imagegen derivatives were made: isolated YEAST, the first isolated Radiance, one WHEY model-reference angle, one WHEY film keyframe and the revised Radiance metal presentation. The owner rejected the first Radiance treatment as cardboard-like. The replacement removes the paper grain. After further feedback about weird reflections and a dark/dull correction, the current known body and lid-front surfaces preserve the source's bright studio exposure using the same image treatment as the pouches. One closed metal profile provides the top, edges and narrow heel. [Current lighting notes](production/RADIANCE_LIGHTING.md) supersede the earlier physical relighting treatment. The page uses the YEAST isolation and revised Radiance presentation. Originals are retained unchanged, and source images, prompts, hashes and review decisions are recorded in `production/`. The original 15-still plan was an initial target; unnecessary angles, films and scene images were not generated after the pilot established a more controlled browser route.

The local implementation includes the three-product selector, WHEY information and preparation chapter, separate YEAST and Radiance development chapters, original WHEY label viewer and all four exact printed tables, FAQs and a WHEY store link. Phone composition, keyboard selection, pause, reduced motion and a static fallback are included. [Local run and verification notes](README.md) identify the checks and review limits.

A shared secondary product canvas extends the authored geometry through the three chapters with reversible scroll-controlled depth and bounded pose changes. Closing reunites all three products. The chapter view reuses one renderer, stops offscreen, exposes a nearby pause control and retains the source images as semantic fallbacks. Reduced motion settles each product into a readable composition.

Native balance after both completed jobs: **407.5 credits, Pro plan**. No unlimited generation entitlement is active. The approved cap has **163.25 credits unspent**; this is distinct from the account's overall remaining balance.

## Current decisions and review status

- YAAS is selected for local V6 development.
- Pioneer is reserved for V7 later; no V7 assets or implementation are included in this budget.
- The current images are sufficient starting references. The missing visual assets will be produced; no additional source files are expected from the owner.
- Local V6 development and the 190-credit ceiling were authorized. The 26.75-credit pilot is complete; no additional paid jobs are running.
- The first V6 implementation is ready for local visual review. Code and browser checks do not establish award-level equivalence or owner approval of the visual result.
- No publication is authorized. V1–V5 and their independent proofs remain preserved.
