# TRAYN — Scene-specific fire choreography proof

Local review, 8 November 2026. **Not published.** This is independent of the parent V5, `a-proof/` and the older `proof/`. It does not replace an approved page or authorize a release.

Preview: **http://127.0.0.1:4183/v5/route-proof/**

```powershell
node v5/route-proof/scripts/build.mjs
node v5/route-proof/scripts/serve.mjs
node --test v5/route-proof/tests/*.test.mjs
```

## What changed

The More Nutrition restudy identified a compositional problem: the previous version kept the complete A-shaped image beside the pouch through most scenes. This proof replaces that fixed silhouette with a traveling head and trailing end on a connected authored route.

| Scene | Fire composition | Product relationship |
|---|---|---|
| Package | A tapered source emerges from the actual lower printed sweep. | Seam and outgoing tangent follow the approved front image. |
| Flavour | A broad asymmetric rising arc with a brief foreground crossing. | Fire passes behind chocolate and crosses its outer edge. |
| Scoop | The tail leaves the opening arc; only a low elongated bracket remains. | The pouch fades out and an explicitly illustrated scoop becomes the subject. |
| Mix | A rising diagonal bridge with a connected side fork. | Main fire passes behind the glass; the fork emerges outside the drink. |
| Closing | The tail catches up into a smaller tapered return. | The pouch returns; some fire stays visible beside its silhouette. |

The page is a motion proof, with chapter navigation and preparation/label facts. It is not a replacement for V5's complete label reader or commerce destination.

## Artwork and renderer

- The exact approved `v5/assets/fiery-slipstream.png` is preserved: SHA-256 `f70166ae9b416c645b5672b205bf654c5098adea382bf00b60d6a5bbdd3ccdd7`.
- A disposable runtime material atlas samples A's curved dark-red core and scarlet forks. It is applied to variable-width route geometry; the complete C-shaped raster is not moved from scene to scene.
- A narrow irregular charred-red underlayer fills missing central atlas mass; opaque A highlights and outer forks are preserved. Neutral overspray is removed from the disposable atlas, while two fine curved wires retain the silver detail.
- Connected tapered tongues and material renewal provide finer fire movement. Narrow silver traces are controlled separately from neutral overspray.
- Two aligned canvas passes place negative-depth fire behind the product actors and positive-depth fire in front. This is authored layered depth, **not volumetric fire simulation or a live 3D pouch**. Blender was not required for this route proof.
- Background fields, pouch, actors, copy and both depth passes share one scroll state with a short 70 ms catch-up. Native scroll remains the source of truth, forward and backward.
- Copy and subjects have separate exit/entry gates. They do not crossfade on top of the next chapter. A short interval gives the moving fire the stage between scenes; hidden copy is inert and removed from the accessibility tree.
- Each canvas is capped at 1.9 MP desktop / 0.95 MP phone, DPR at most 1.3. Rendering pauses outside the journey and when the document is hidden. The renderer batches geometry into one draw per depth pass.
- Reduced motion, `?motion=still`, unsupported canvas and very small screens retain a normal-flow content presentation. This fallback presents the product story and illustrations without decorative fire choreography.
- The approved front pack, logo, fonts and existing labelled illustrations are copied byte for byte. Original artwork files are not rewritten. Bold red remains `#e50914`.

## Review and limits

The route/fire unit suite covers seam registration, distinct footprints, head/tail advance, reverse determinism, depth crossings, copy gutters, closing visibility, material classification, GPU resource cleanup and fallback behavior. Tests support correctness; they do not establish visual approval.

Final checks: **22 tests passed**; build validated 14 files, 19 local references and all 9 copied assets byte for byte, including the exact approved A checksum. No browser console entries were reported in the reviewed session. Final source and built output are synchronized.

Browser review covers the desktop sequence and phone compositions, with compact/tablet/laptop/wide text-fit checks at 665×577, 768×900, approximately 1024×768 and 1440×900. The stage uses `overflow:clip` so focus cannot scroll its hidden contents. A `?motion=still` browser check confirmed all five scenes remain available in normal flow. The local-only server binds to `127.0.0.1`.

Material and layered-raster illustrations remain an art-directed proof. No physical-device frame-rate measurement, Safari test or user approval of this new treatment is claimed. No Sites synchronization, deployment, public rollback or Shopify modification is part of this proof.

Final captures: [flavour](qa/flavour-desktop-final.jpg), [scoop](qa/scoop-desktop-final.jpg), [handoff](qa/flavour-scoop-handoff-final.jpg), [mix](qa/mix-desktop-final.jpg), [closing](qa/closing-desktop-final.jpg), [phone flavour](qa/flavour-phone-final.jpg), [phone mix](qa/mix-phone-final.jpg), [phone closing](qa/closing-phone-final.jpg). Earlier `initial`, `material` and `current` captures record intermediate iterations; the final review files use `.jpg`, matching the browser capture payload.

Source reference: [More Nutrition concept](https://more-nutrition.webflow.io/), revisited 8 November 2026. Its main stage's three drawn/erased SVG routes and changing motif roles informed the mechanism; its artwork, claims and page compositions are not reused.
