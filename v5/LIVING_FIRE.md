# V5 living fire — 7 November 2026

The owner found the version 12 surface too brush-like despite its improved route. The live renderer now uses a procedural gas field instead of the fixed raster's fibrous alpha. The authored curves, measured text clearance, package attachment and tip-driven scene masks remain in place.

## What changed

- Broad, unequal flame masses merge into the body. Warped contours, curling cusps and moving cavities create forks and torn edges. The outline changes while the visitor pauses; this is more than texture sliding inside a fixed silhouette.
- Two-dimensional advected turbulence controls the scarlet/crimson heat patches. It avoids the continuous radial highlight that made the first procedural trial look like a shiny cord. Small dense hot points provide contrast; there is no broad pale halo or orange/yellow treatment. UI red remains `#e50914`.
- Flame time advances with elapsed time during both scroll and stationary frames. Reversing scroll reconstructs the route without reversing combustion. Surface animation pauses at the reader edge, when hidden and in reduced-motion/still layouts.
- One cleared mesh now makes **one draw**: 11,520 desktop / 5,280 phone vertices. Ambient frames update uniforms without rebuilding or uploading geometry. The existing 30 desktop / 24 phone update caps and 1.5 / 1.25 pixel-ratio caps remain. No raster image or texture allocation is required by the live fire.
- The ordinary-flow still layouts and same-route SVG fallback remain available. The procedural gas appearance requires WebGL; SVG does not reproduce the live surface.

## Verification

All **17 geometry tests** and JavaScript syntax checks passed. The build retained 20 output files, 12 assets, 28 local references and 21 in-page links, with all four printed tables, complete disclosures and three approved gallery checksums preserved. Assembly preserved all **181 protected collection files byte for byte**, including the independent proof.

A bounded WebGL mock checked finite uploaded geometry, one draw per frame, zero uploads over five ambient frames, changing clock uniforms, resize/state invalidation, context-loss draw suppression and idempotent cleanup of one buffer, two shaders and one program. Vertex/fragment compilation and program-link failure paths return the fallback and release resources. Changing scroll phase at fixed surface time leaves the flame clock unchanged.

Browser QA used 1280×720 and 390×845 viewports. It covered scoop, flavour on red, the flavour/scoop handoff and reverse travel, mix, Milk selection, phone closing and explicit still mode. No console warning/error was captured in the reviewed session. The measured phone mix and desktop scoop had no horizontal overflow.

The two stationary scoop frames below have identical progress (`0.5499`) and package transform (`translate3d(154.8px, 151.2px, 0px) rotate(-0.0349065rad)`), with visibly different flame silhouettes. They demonstrate changing surface shape without moving the pouch or route:

- [Stationary frame A](qa/living-fire/scoop-frame-a.jpg)
- [Stationary frame B](qa/living-fire/scoop-frame-b.jpg)
- [Flavour on bold red](qa/living-fire/flavour-desktop.jpg)
- [Section handoff](qa/living-fire/transition-desktop.jpg)
- [Desktop mix](qa/living-fire/mix-desktop.jpg)
- [Phone mix with Milk selected](qa/living-fire/mix-phone.jpg)
- [Phone scoop](qa/living-fire/scoop-phone.jpg)
- [Phone closing](qa/living-fire/closing-phone.jpg)

This is a bounded browser and code review, not physical-device, Safari or measured GPU frame-rate validation. The earlier app/system crashes were not diagnosed or claimed fixed. The original texture remains packaged for still compositions and preservation; the live renderer no longer samples it. Packaging, approved product facts, shopping destinations and the earlier versions are unchanged.

## Publication

Published through native Sites as collection **version 13**, preserving the public audience. Source commit: `2ae4d29d9172b71c44cb9152250310a93261cd4a`. Saved version: `appgprj_6ad019fa261081918a78a062818d6585~appgver_3a7dec7f41dc81919a720884cc890421`. Deployment: `appgdep_6aeecfa2f1088191a8f01d58cce99dff`, succeeded on 7 November 2026. [Open V5](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/).
