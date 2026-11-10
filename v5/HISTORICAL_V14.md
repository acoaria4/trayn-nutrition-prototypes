# TRAYN V5 — Chocolate, every day

**Updated 7 November 2026:** [Open V5](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/). Collection version **14** removes the liquid-like tube and uses upward-burning flame plumes, hot cores and rising embers. The curved route positions ignition groups; fire determines their silhouette. The SVG and short-screen/still artwork also use flames. [Implementation, asset and direct captures](COMBUSTION.md). [Version 13](LIVING_FIRE.md), [version 12 routes](FLUID_FIRE.md), [cutout correction](STREAM_CLEARANCE_FIX.md) and the independent [proof](proof/README.md) remain in the history.

The opening, flavour, scoop and mix share one native-scroll sequence. The actual retail pouch stays registered to the ignition source. Opaque scene masks reveal bold red `#e50914`, paper and red again. Reverse scrolling reconstructs the same route while buoyancy continues upward. During label reading fire stays at the viewport edge, then returns toward the actual closing-pack position on black.

Packaging and approved retail content remain unchanged. V1–V4, the independent proof, GitHub Pages and Shopify were preserved. Shop actions lead to the existing [Belgian Chocolate product](https://traynnutrition.com/products/trayn-whey-rich-chocolate); no parallel cart, price or invented product variants were added.

## Run and check

Node.js 22 or later; no third-party dependencies.

```powershell
node --test v5/tests/journey-motion.test.mjs v5/tests/stream-clearance.test.mjs v5/tests/fire-emission.test.mjs
node v5/scripts/build.mjs
node v5/scripts/serve.mjs
```

Local preview: `http://127.0.0.1:4179/v5/`. Portable output: `v5/dist/`.

## Motion, facts and media

The approved 1024×1536 front image is translated, uniformly scaled and rotated; its artwork is not warped or redrawn. The source begins behind the outgoing lower-right red/silver sweep. A generated transparent flame atlas supplies four branching silhouettes. Screen-up turbulence, irregular base erosion, hot cores and small embers animate the fire; no reflective tube follows the path. One canvas uses one draw, capped at 28 desktop / 18 phone plumes (168 / 108 vertices). Cached flow updates at up to 30 times per second on desktop and 24 on phone without rebuilding geometry. Pixel ratio is capped at 1.5 desktop / 1.25 phone, and resources are released on exit.

Both renderers fit complete upward plume rectangles around measured copy, header and navigation before drawing. Text boxes do not erase rectangular pieces of the fire. Foreground illustration copies keep the chocolate, scoop and glass legible, with captions above the artwork. Motion requires at least 360×720 CSS pixels and no reduced-motion preference. Other layouts and [still mode](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/?motion=still) use complete ordinary-flow scenes with static flame artwork. No JavaScript retains content and purchase links.

The flavour fragments and preparation image are explicitly illustrations. They do not represent photographs of the actual prepared product, a physical measurement, an ingredient-origin claim or a product-property demonstration. Water/Milk changes preparation context, not the image or powder nutrition totals. The milk allergen remains explicit.

Front/back/label inspection, modal zoom, keyboard controls, disclosure tables and full directions remain available. Nutrition claims retain **23 g protein (dry basis)** and **0 g added sugar**, per approximately **33 g** serving; pack count is **15 servings / 500 g**. All four printed tables and complete retail disclosures are checked against approved sources during build. [Media provenance](assets/ASSET_NOTES.md) and the [implementation/verification record](CONTINUOUS_MOTION.md) provide detail.

## Verification and publication

Build passed: 22 output files, 13 assets, 32 local references and 21 in-page links. Twenty-one geometry/emission tests and syntax checks passed. Assembly preserved all 181 protected collection files byte for byte, including the entire independent proof.

Version 14 received bounded browser review at 1280×720 and 390×845: flavour, scoop, mix, foreground layering, Milk selection, reverse travel, quiet reader and phone closing. No console warnings/errors were captured in the reviewed session. Renderer mock checks verified one draw, zero ambient geometry uploads, scroll-independent time, texture states and cleanup. [Direct captures and limits](COMBUSTION.md) record this review. The new static/SVG styling received code/build validation; WebGL failure and the final short-screen decoration were not visually forced. Physical-device performance and Safari were not tested; the earlier app/system crashes were not diagnosed or claimed fixed.

Native Sites deployment succeeded with the existing public audience. Source commit: `c60feb4fab530f33c525845ffd4fc36323dd643c`. Saved version: `appgprj_6ad019fa261081918a78a062818d6585~appgver_212bf5c068408191ae2c28dc90acbb05`. Deployment: `appgdep_6aeef2a3dd308191a4e51ab45fd82e11`.

Version history: 8 introduced V5; 9 added the isolated proof; 10 integrated the full journey; 11 corrected clearance and phone styles; 12 added flowing routes; 13 tried a procedural body; 14 replaces that body with upward combustion plumes. The proof remains at `/v5/proof/`.
