# Original slipstream A — local motion proof

This independent proof covers **package → flavour → scoop**. It is local only. It does not replace the parent V5 page or the earlier proof, and it has not been assembled into the public collection or published. Publication requires the user's explicit approval of the concrete result.

Open <http://127.0.0.1:4182/v5/a-proof/> while the local server is running. Scroll naturally or use the three chapter buttons. The handoffs run in both directions. Use `?motion=still` for all three ordinary-flow compositions; reduced motion and unavailable canvas also use this fallback.

From the repository root:

```powershell
node v5/a-proof/scripts/build.mjs
node v5/a-proof/scripts/serve.mjs
```

The server binds to `127.0.0.1` only. The build writes only to this folder's `dist/` and copies the eight source assets byte for byte.

## Artwork and choreography

- Uses the original `v5/assets/fiery-slipstream.png`, SHA-256 `f70166ae9b416c645b5672b205bf654c5098adea382bf00b60d6a5bbdd3ccdd7`. The build verifies this exact checksum. No new raster asset was generated or substituted.
- Registers the thin tail to the actual retail pouch's printed seam. Only the incoming tail bends; the broad core and forked arc retain the original proportions, texture and colour.
- Opens the artwork along its own arc with a feathered, irregular reveal edge. The travelling tip shapes each asymmetric colour handoff. Incoming copy waits until its field is clear.
- Keeps the saturated red field at `#e50914`. Restrained movement at the upper fringe and a few cinders provide the ambient motion.
- Places the fire behind the chocolate and the product copy. On phones, the entire arc scales uniformly to fit without cropping its outer fork.

Canvas2D caches the core artwork rather than rebuilding it on idle frames. Each canvas is limited to approximately 3 million pixels, with DPR caps of 1.35 on desktop and 1.15 on phones. Native scrolling drives the sequence; the page does not intercept the wheel.

## Verification

```powershell
node --test v5/a-proof/tests/motion.test.mjs
node output/a-proof-renderer-check.mjs
node --check v5/a-proof/src/proof.js
node --check v5/a-proof/src/renderer.js
node v5/a-proof/scripts/build.mjs
```

Seven motion tests pass: seam registration, tangent agreement, unchanged core geometry, deterministic reverse travel, continuous handoffs, finite/clamped state and phone arc fit. The renderer harness passes cache, invalidation, canvas-state, mask, readiness/error and cleanup checks. Five ambient frames trigger zero core rebuilds. At a 3840 × 2160 simulated viewport, each bitmap uses 2,999,391 pixels.

The build checks 13 output files, 19 local references, one in-page target and all eight asset hashes. Browser review covered 390 × 845, 768 × 900, 1024 × 768, 1440 × 900 and the default desktop viewport, including forward/reverse handoffs and the still fallback. No warnings or errors appeared in the final browser log. These checks do not establish physical-device/Safari performance or a fix for earlier application crashes.

Product facts remain as declared on the label: approximately 33 g / one heaped scoop; 23 g protein on a dry basis; 0 g added sugar; 15 servings per 500 g; contains milk. The chocolate visual is identified as a flavour illustration.

## Review captures

- [Desktop scoop](qa/scoop-desktop.jpg)
- [Desktop flavour](qa/flavour-desktop.jpg)
- [Phone scoop](qa/scoop-phone.jpg)
- [Phone flavour](qa/flavour-phone.jpg)
- [Package → flavour handoff](qa/package-flavour-transition.jpg)
- [Flavour → scoop handoff](qa/flavour-scoop-transition.jpg)
- [Still compositions](qa/still-desktop.jpg)
