# V5 fire behaviour — 7 November 2026

The owner rejected the version 13 surface because it still resembled water. This pass removes the coloured tube entirely. The curved path now positions ignition; upward flames and detached embers determine the silhouette.

## Implementation

- `fire-emission.js` samples the authored route by arc length, placing unequal, overlapping ignition groups. A small exact seam flare is followed by a stronger cluster 15–100 pixels outside the pouch on desktop. Later flames shrink in both axes and resolve toward embers rather than completing a glossy ring.
- Every complete plume rectangle is fitted to measured headings, paragraphs, controls, fact rows, header and navigation before rendering. Heights and widths reduce in constrained spaces; no text-shaped alpha holes erase the fire. The finite pool is capped at 28 desktop / 18 phone plumes. Open-space targets reach 140–230 px tall on desktop and 70–125 px on phone.
- A new transparent four-variant flame atlas provides branching combustion detail. Rising turbulence warps the tongues independently; irregular base erosion breaks horizontal sprite feet. White-hot interiors and small embers provide emitted light. The shader maps coloured gas to scarlet/crimson, keeping UI red `#e50914` and suppressing a broad pink/orange wash.
- Motion rises in screen space rather than travelling around a pipe. The elapsed-time flame clock remains independent of scroll direction. The native-scroll route, approved pouch registration and tip-driven section masks stay continuous and reversible.
- Foreground copies of the existing flavour/preparation illustrations keep the rocks, scoop and glass legible in stable scenes. Their source images, sizes and captions remain the approved assets. The fire is decorative campaign artwork, not a product-property demonstration.
- One WebGL batch draws the visible plumes. Ambient frames update uniforms without mesh rebuilding or GPU uploads; existing 30 desktop / 24 phone update caps, 1.5 / 1.25 pixel-ratio caps, hidden/reader pauses and resource cleanup remain. The SVG fallback now places static flame-atlas sprites in the same fitted rectangles instead of restoring the old ribbon. Ordinary-flow reduced-motion, short-screen and still scenes also use a flame-atlas cell for their decorative art instead of the old brush texture.

## Asset

Generated with the built-in image generation tool and copied unchanged to [fire-plumes-v14.png](assets/fire-plumes-v14.png). [Exact generation prompt](assets/fire-plumes-v14-prompt.md). No raster editing, resizing or alpha conversion was performed. Runtime UV sampling and colour mapping are renderer operations; the saved source remains unchanged.

The PNG is 1254×1254 RGBA, 1,634,836 bytes. SHA-256: `ac840d6e0c851f5e32284d1a25e68e86e6d30a653dbdd754f8bcf2c7c221d897`. Read-only inspection found alpha range 0–255 and 908,164 completely transparent pixels. Alpha above 10/255 is contained within each cell's separate bounds; runtime UVs retain the clear margins. The generated source includes pale hot detail; the live shader remaps coloured pixels to the brand's red while retaining dense hot cores.

## Validation

All **21 tests passed**: 17 route/clearance tests and four new tests for complete upward-emitter bounds, exact seam anchoring, phone constraints and blocked states. Syntax checks and the build passed: **22 files, 13 assets, 32 local references, 21 valid in-page links**. Four exact printed tables, complete product disclosures and all three approved gallery checksums remain intact. Assembly preserved all **181 protected collection files byte for byte**, including the entire independent proof.

The renderer mock confirmed one visible draw, finite cleared billboards, five ambient frames with zero uploads, scroll-independent time, resize/obstacle invalidation, texture success/failure, context-loss draw suppression and idempotent cleanup of one texture, one buffer, two shaders and one program. The fixture uses 96 desktop / 72 phone vertices; the finite maximum is 168 / 108 vertices. These are draw/geometry bounds, not measured hardware frame rates.

Bounded browser review at 1280×720 and 390×845 covered flavour, scoop, mix, Milk selection, foreground illustration layering, reverse travel, quiet reader and phone closing. The atlas loaded as `buoyant-fire-ready`; the reviewed session captured no console warnings/errors. The measured desktop mix and phone mix had no horizontal overflow.

- [Desktop scoop](qa/combustion/scoop-desktop.jpg)
- [Desktop mix](qa/combustion/mix-desktop.jpg)
- [Desktop flavour](qa/combustion/flavour-desktop.jpg)
- [Phone scoop](qa/combustion/scoop-phone.jpg)
- [Phone mix](qa/combustion/mix-phone.jpg)
- [Phone closing](qa/combustion/closing-phone.jpg)

The new SVG sprite fallback received code review and syntax validation; WebGL failure was not forced in the browser. Physical-device performance, Safari and the earlier app/system crashes were not diagnosed or claimed tested/fixed.

## Publication

Published through native Sites as collection **version 14**, preserving the public audience. Source commit: `c60feb4fab530f33c525845ffd4fc36323dd643c`. Saved version: `appgprj_6ad019fa261081918a78a062818d6585~appgver_212bf5c068408191ae2c28dc90acbb05`. Deployment: `appgdep_6aeef2a3dd308191a4e51ab45fd82e11`, succeeded on 7 November 2026. [Open V5](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/).
