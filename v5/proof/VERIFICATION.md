# Proof verification — 7 November 2026

## Scope and result

The package-to-fire seam and first flavour transition are implemented independently under `/v5/proof/`. The current `/v5/` experience and all other collection routes are preserved. The proof ends at the flavour scene; no scoop, preparation or label transition is claimed complete.

## Checks completed

- Static build: 13 output files, 8 byte-verified assets, 13 local asset/module references, one valid in-page target. No third-party dependencies or external runtime requests.
- Four geometry tests passed: attachment and tangent registration throughout 101 scroll positions across five viewport sizes; deterministic forward/reverse states and geometry; monotonic scene reveal with complete final coverage; finite mesh values at emergence, endpoints and responsive boundaries.
- Browser: 1440×900 desktop opening, initial seam, intermediate reveal, completed flavour and reverse travel. Inspected default narrow view and a compact 1024×768 desktop configuration. The browser reported 1025 CSS pixels wide for the latter request. No horizontal page overflow observed.
- Phone: 390×845 opening and completed flavour; readable headline and actual pouch; illustration caption adjusted outside the chocolate image; no horizontal overflow. SVG still composition viewed at the same size.
- The `?motion=still` review route exercised the same branch selected by the OS reduced-motion preference: relative stage, journey and stage both 845 px tall, canvas hidden/not initialized, flavour content exposed to accessibility, chapter/replay controls hidden. Enter on the keyboard-focused skip link reached the ordinary-flow facts section.
- Package/Flavour buttons reached their scroll states. Reverse scrolling retracted the same route and restored the opening. No browser warning or error entries were observed at the end of the desktop review.
- Live material loaded successfully (`data-material="ready"`). The incoming red field computed as `rgb(229, 9, 20)`. Content is revealed by an opaque clip mask, not a colour crossfade. Small text on red uses white; oversized display type uses the paper tone.
- New texture and existing product/illustration media copied without image edits. The approved pouch/logo are byte-identical to their sources.
- Collection assembly checks all 183 existing files against the pre-proof SHA-256 baseline, then adds only 13 files under `/v5/proof/`.

## Evidence

- [Desktop opening](qa/desktop-opening.jpg)
- [Attached stream during reverse scrolling](qa/desktop-seam.jpg)
- [Intermediate scene reveal](qa/desktop-transition.jpg)
- [Completed desktop flavour](qa/desktop-flavour.jpg)
- [Completed phone flavour](qa/phone-flavour.jpg)
- [Phone still composition](qa/phone-still.jpg)

The captures are direct browser screenshots. No raster editing or synthetic UI reconstruction was used.

## Limits

This is browser QA on the available computer, not a physical-phone/GPU benchmark or Safari audit. The OS motion preference was not changed; its shared still-rendering branch was selected explicitly. No-JavaScript and context-loss handling were reviewed in source, not forced in the browser. Mesh CPU timing excludes GPU/DOM work and does not establish total frame rate. The previous app/system crashes were not diagnosed or claimed fixed. The proof limits rendering to scroll updates in one canvas, caps resolution, releases resources and avoids loading the reference site.

Publication identifiers are recorded in README.md after the native Sites deployment completes.
