# V5 fluid-fire refinement — 7 November 2026

The owner requested a more fiery, fluid slipstream with natural curves and proper integration through the sections. This refinement changes the route, content spacing, surface and handoffs together. The earlier rectangular-cutout correction remains part of the history; this work removes the long, flat lane it created beneath the content.

## Integrated route

`src/journey-motion.js` now authors distinct curved compositions for the opening, flavour, scoop, mix and close. Route poses are separate from pouch poses: the outgoing flavour coil folds into the pouch’s open space before the measurement copy is revealed. The scoop uses a tall loop beside the pouch rather than a horizontal footer strip. The mix curve frames the preparation illustration. During normal-flow label reading it narrows at the viewport edge, then returns toward the closing pouch’s measured position.

The same actual pouch and source point remain registered throughout. The origin is image-local `(0.864, 0.819)`, with the outgoing tangent following the printed sweep plus the pouch’s rotation. Geometry is derived from native scroll position and reconstructs on reverse travel. The supplied pack image is uniformly scaled, translated and rotated; its artwork is not redrawn or warped.

Clearance uses individual headings, paragraphs, controls and fact rows instead of one large copy rectangle. A collision is resolved as a smooth deformation over a span of the curve, choosing available space beside, above or below content. Navigation clearance likewise lifts a span instead of clamping many points onto one horizontal shelf. Scene groups are solved independently and their complete curves are blended with the reveal weights. Cubic sampling keeps the resolved route smooth.

`src/journey.css` reserves space for these authored loops. The legacy flavour pseudo-element containing a separate static fire image was removed so it no longer competes with the live stream. Illustration captions retain their separate readable foreground layer.

## Fiery surface

`src/flame.js` uses the existing generated scarlet/crimson material. Its actual alpha defines the main silhouette, preserving the authored irregular outer tongues instead of cropping the image into a regular band. The dense flame stays near-opaque and bold red; fine peripheral wisps retain transparency. There is no broad metallic stripe, pink haze, orange or yellow treatment.

Eight unequal short tongues on desktop, or four on phone, emerge from the core and peel toward pointed outer tips. They remain inside the resolved envelope and preserve the package attachment. Two side batches plus the main surface require **three draw calls**: **17,664 vertices on desktop** and **7,584 on phone**. Sparse scarlet veins and small white-hot flecks add contrast on red fields without becoming a continuous reflective strap.

Only the material continues to move while the visitor pauses. The controller caps these surface updates at 30 per second on desktop and 24 on phone while the product stage or closing is visible. Cached states avoid DOM reads during these updates; unchanged geometry also skips CPU mesh rebuilding and GPU buffer uploads. Scroll or layout changes refresh the geometry. Reader, hidden-document and reduced-motion states pause this ambient loop. Pixel ratio is capped at 1.5 desktop / 1.25 phone, and GPU resources and listeners are released on exit.

## Section transitions and fallback

The incoming opaque background fields use a shared living tip and organic closed outline. The masks remain scroll-derived; ambient surface motion does not move the copy or scene boundary. Unsupported path clipping uses a circular mask. Bold UI red remains `#e50914`.

The SVG fallback follows the same resolved curve and navigation guard, but the branching textured material requires WebGL. Short/narrow layouts, reduced motion and `?motion=still` retain complete ordinary-flow compositions. No JavaScript retains the product content, label disclosures and shopping links.

Product facts, illustrations’ disclosure captions, packaging, label tables and purchase destinations are unchanged. The texture remains decorative campaign artwork, not the physical package burning or a demonstrated product property. The existing independent proof and the other collection versions are outside this edit.

## Validation record

All **17 geometry tests passed**, including a dense mesh regression against both visible text compositions at eight intermediate flavour-to-scoop positions. The checks cover registration, reader/closing handoffs, reverse evaluation, finite meshes, text/navigation clearance and substantial curvature rather than a long horizontal shelf. Syntax checks passed. The build retained 20 output files, 12 assets, 29 local references, 21 valid in-page links, four exact printed tables and all three approved gallery checksums. Final assembly preserved all **181 protected collection files byte for byte**, including the complete independent proof. Renderer mock checks confirmed finite uploads, the three-draw budget, zero geometry uploads for ambient-only frames, invalidation on phase/resize and resource cleanup.

Bounded browser QA at **1280×720** and **390×845** checked the settled scenes, flavour-to-scoop and scoop-to-mix handoffs, reverse travel, Milk selection, narrow reader route, closing and explicit still mode. The corrected handoff was reviewed at progress .3707 and .4132; the intermediate curve stays beside the pouch as the scoop field opens. No horizontal overflow appeared in the measured desktop/phone story states, and no console warnings/errors were captured. Direct captures:

- [Desktop scoop](qa/fluid-fire/scoop-desktop.jpg)
- [Desktop mix](qa/fluid-fire/mix-desktop.jpg)
- [Phone scoop](qa/fluid-fire/scoop-phone.jpg)
- [Phone mix with Milk selected](qa/fluid-fire/mix-phone.jpg)
- [Desktop closing](qa/fluid-fire/closing-desktop.jpg)
- [Desktop transition](qa/fluid-fire/transition-desktop.jpg)

No physical-device, Safari or GPU frame-rate claim is made. The update rates above are scheduling caps, not measured hardware performance. The earlier app/system crashes were not diagnosed or claimed fixed. WebGL context-loss behavior received code review, not a forced-loss browser test.

Published through native Sites as collection **version 12**, preserving the public audience. Source commit: `8952c16340555a92c8a1b847fe04a368171dc9b6`. Saved version: `appgprj_6ad019fa261081918a78a062818d6585~appgver_ce92ced0f538819192e611faf2a53427`. Deployment: `appgdep_6aeecbf546988191a268aab281592a17`, succeeded on 7 November 2026. [Open V5](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/).
