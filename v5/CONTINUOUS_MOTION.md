# V5 continuous fiery slipstream — 7 November 2026

This records version 10. [Version 11 corrects copy-mask gaps and phone styles, with browser verification](STREAM_CLEARANCE_FIX.md).

## Implemented journey

The owner approved integrating the isolated package-to-fire proof into V5 and extending it through the scoop, mix and close. V5 now uses one native-scroll instrument for its opening, flavour, scoop and mix. The same approved pouch and fiery surface then move to the right edge during the normal-flow label reader and return toward the closing product composition. The original `/v5/proof/` remains an independent reference.

The stream originates at the approved pouch’s outgoing lower-right red sweep. Its source point and tangent follow the image’s translation, uniform scale and rotation. A tapered deforming mesh carries the proof’s branching scarlet/crimson texture; its length, route and texture coordinates respond to scroll in either direction. No wheel interception, autoplay, video sequence, external dependency or new packaging rendering is involved.

Flavour is revealed on bold red, the scoop on paper, and preparation on bold red again. Opaque masks reveal the incoming scene from the stream’s side of the composition; no background colour crossfade is used. The closing section uses black with strong red type and the returning scarlet stream. The literal UI red remains `#e50914`.

The stream narrows during factual reading, keeping its centreline inside the final 22 pixels of the viewport. Both WebGL and SVG use the same exclusions around visible copy, nutrition facts, story navigation and closing action. The pouch exits below the viewport before travelling right, avoiding the mix controls and quantities. Its return is registered to the closing image’s actual layout position rather than a second independent animated pack.

The global image is decorative and uses the unchanged retail front. The pack viewer retains the real front/back/label assets, original modal controls, zoom, keyboard navigation and focus return. Water/Milk choices retain the same preparation illustration and factual context. All approved label disclosures and qualifiers remain intact.

## Responsive and fallback behaviour

Motion requires a viewport at least 360 px wide and 720 px high and no reduced-motion preference. Tall phone layouts use separate pouch positions and routes. Short or narrow layouts, reduced motion and `?motion=still` use complete ordinary-flow scenes. Narrow fallback openings use a grid instead of overlapping absolute positions. No JavaScript retains the product, scenes, facts, disclosures and shop links. WebGL failure/context loss uses the shared SVG route and text-protection mask.

One canvas is capped at device pixel ratio 1.5. Mesh samples are cached by row and the vertex buffer reused. Rendering happens on scroll/layout changes and stops when the document is hidden; resources and listeners are disposed on exit. This is a bounded rendering design, not a diagnosis or promised fix for the previously reported app/system crashes.

## Verification

- Static build passed: 20 files, 12 assets, 29 local references and 21 valid in-page links.
- Four exact printed nutrition/amino-acid tables, full retail disclosures and all three approved gallery SHA-256 checksums were preserved.
- Eight geometry tests passed: source/tangent registration, exact story-to-reader and reader-to-closing handoffs, reversible geometry, continuous chapter boundaries, monotonic masks, safe pouch exit, reader-edge clearance and finite meshes across sizes.
- Syntax checks passed for the interaction controller, journey controller, renderer and geometry module.
- Source review checked focus/inert states, direct chapter links, initial directions disclosure, media changes, context loss, text protection and lifecycle cleanup.
- Assembly preserved all 181 protected collection files byte for byte, including every version outside current V5 and the complete proof route.

**Visual verification limit:** browser automation could not open localhost. Its automatic permission review timed out on the initial request and the one permitted retry; no decision that the page was unsafe was returned. No new full-journey browser screenshots, real-device checks or frame-rate claims are made. Earlier proof screenshots describe the isolated proof, not this integrated release. The Sites connection also briefly failed, then its read and credential-refresh calls recovered.

## Files and follow-up

`src/journey-motion.js` owns the reversible geometry; `src/journey.js` coordinates layout, masks, chapters and the reader/closing handoff; `src/flame.js` owns the renderer; `src/journey.css` owns responsive composition. `src/main.js` retains commerce-context and inspection interactions. The existing fire material is copied byte for byte from the proof; provenance is recorded in `assets/ASSET_NOTES.md`.

Run `node --test v5/tests/journey-motion.test.mjs` and `node v5/scripts/build.mjs` from the repository root. The next visual review should inspect every scene at desktop and phone sizes, slow/reverse scrolling at both handoffs, Water/Milk, label inspection and the complete still mode. No additional product facts or claims were introduced.

Publication identifiers are recorded in README.md after native Sites deployment succeeds.
