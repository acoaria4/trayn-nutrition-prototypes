# V5 package-to-fire / first flavour proof

An isolated motion proof for the owner’s 7 November 2026 request. The existing V5 and all other versions remain separate. Scope ends after the first flavour scene; this is not the remaining scoop/preparation/label choreography.

**Published:** [Open the motion proof](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/proof/). Use normal scroll in either direction, or the Package / Flavour chapter buttons. [Still composition](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/proof/?motion=still). [Verification and limits](VERIFICATION.md).

## Behaviour

- Uses the unchanged approved 1024×1536 retail pouch. The source point starts behind its lower-right outgoing red sweep at image-local (0.864, 0.819), just inside the visible edge. The initial tangent follows the printed direction at 35° plus the pouch’s rotation.
- One native-scroll progress value controls the pouch transform, growing mesh, internal material movement, and scene reveal in either direction. No wheel hijacking, autoplay or animation loop while stationary.
- A live tapered surface carries the new branching scarlet/crimson flame material. The flame starts narrow, grows out from the package and curls toward the flavour scene. An opaque expanding field at its travelling tip reveals solid `#e50914`; background colours never opacity-blend. The incoming copy and illustration are revealed by that same mask.
- The flame passes behind the chocolate illustration and readable text. The actual pouch remains in front of the source seam. No package artwork, logo, copy or silhouette is generated or warped.
- Desktop and phone use separate route geometry and composition. Reduced motion uses a complete still in ordinary flow. `?motion=still` selects the same still branch for review. Without WebGL, an SVG route follows the same attachment/path; without JavaScript, the complete flavour composition and facts remain in the document.
- The illustrative fire is campaign graphics, not the physical package burning or a demonstrated product benefit. Chocolate fragments retain their illustration caption. Serving facts preserve the dry-basis and approximately 33 g qualifiers and milk allergen.

## Run

From the repository root:

```powershell
node --test v5/proof/tests/motion.test.mjs
node v5/proof/scripts/build.mjs
node v5/proof/scripts/serve.mjs
```

Preview: `http://127.0.0.1:4180/v5/proof/`.

## Rendering budget

One WebGL canvas; no real-time lighting, post-processing, simulation, video decoding, dependencies or third-party network requests. Device pixel ratio capped at 1.5. The desktop mesh has 15,960 vertices / 255,360 bytes; phone geometry is smaller. Curve sampling is cached per row and the vertex buffer reused. The measured CPU mesh generation on this host was approximately 0.22 ms per update after warm-up, excluding DOM and GPU time; this is not a phone frame-rate guarantee. Rendering stops at an unchanged scroll state, at the endpoints and when the document is hidden. GPU objects and listeners are disposed on page exit.

Blender was available, but no Blender render, fire simulation or fabricated 3D pack was needed for this bounded proof. A single generated texture is mapped onto deforming geometry; the existing C-shaped static flame image is not used.

Asset provenance: [new flame material](assets/ASSET_NOTES.md), [existing flavour illustration](../assets/ASSET_NOTES.md). Verification captures are saved under [qa/](qa/).

## Publication

Sites collection version **9**, successfully deployed 7 November 2026. Source commit `dbff340a609f26a01677201da9b082284043d3c1`. Saved version `appgprj_6ad019fa261081918a78a062818d6585~appgver_f9647ef2d444819184cd67d8236e55ce`; deployment `appgdep_6aeeb3d893b881919c99d510f52c4860`. Existing public audience retained. All 183 existing collection files, including the current V5 and chooser, remained byte-identical. Only `/v5/proof/` was added. Shopify and GitHub Pages were not modified.
