# Historical pause checkpoint — 7 November 2026

The user explicitly paused work on 7 November, then resumed it with “Continue” on 8 November 2026. **The remaining integration checks are now complete. Nothing was published.** The current handoff is in `A_INTEGRATION.md`; the notes below preserve the earlier pause state.

Completed after resumption: desktop mix clearance cap with regression coverage; 17 passing tests; tablet scoop qualifier confirmed complete; still and short-screen fallback review; short-screen chocolate-image overflow corrected; flavour-caption contrast corrected; final desktop flavour/scoop/mix/closing and reverse-transition captures. The temporary browser viewport override was reset and the local review tab was retained. No source assembly, Sites synchronization, deployment or Shopify change occurred.

## Saved work

- Local V5 now uses original A through package → flavour → scoop → mix, moves the intact assembly out for label reading, and returns to the measured closing pouch. `a-proof/` is unchanged.
- New runtime: `src/a-journey-motion.js`, `src/a-artwork.js`, `src/a-wave.js`; replaced `src/journey.js`; appended A layout overrides to `src/journey.css`; added separate colour fields and removed the old SVG world from `index.html`.
- One time-based 85 ms catch-up value drives pouch/art/masks/copy together and settles exactly. Browser observed `catching-up` then `settled` during reverse navigation. No wheel interception.
- Renderer draws A's entire core directly with uniform scale and caches only the narrow connector. It preserves the original PNG checksum and bold `#e50914`. Visible canvas capped near 3MP, connector cache below 0.7MP.
- `scripts/build.mjs` ships the new modules and 11 assets, verifies A's exact checksum and all approved product content, and removes only explicitly named retired generated files. Historical flame source remains intact.
- Before overwriting, previous V5 index/journey JS/CSS were copied to `output/v5-before-a-integration/`.

## Validation so far

- 16 tests passed: `node --test v5/tests/a-journey-motion.test.mjs v5/tests/a-artwork.test.mjs`.
- Controller syntax and local build passed: 20 output files, 11 assets, 31 local references, 21 hash links; exact printed tables and retail media checksums preserved.
- Browser reviewed default desktop 1280×720, phone 390×845 and tablet 768×900. Mix and closing look coherent; phone scoop/mix/closing and expanded full directions have no horizontal overflow. Water/Milk controls work. No console warnings/errors in the reviewed session.
- Captures saved in `qa/a-integration/`: closing-phone.jpg and mix-phone.jpg.

## Resume here

1. Inspect latest `a-journey-motion.js`: the motion agent was adding a desktop mix-art size cap to clear the copy at tablet/1024 widths when the user paused. It may be saved but not yet rebuilt or browser-checked. The last built tablet mix allowed the outer fork too close to the preparation note. Requested cap: min(existing width, (W × (W<1000 ? .61 : .64) − seamOriginX) / .94), preserving uniform proportions and the first three proof compositions.
2. Rebuild/test only if that saved change needs it, then verify the tablet mix note clearance. Check 1024×768 as well.
3. Inspect tablet scoop's small label qualifier. In the last 768×900 screenshot it appeared short/clipped; confirm actual DOM/computed width and wrapping before changing anything. Heading/facts and A shape were otherwise clear.
4. Still fallback was navigated to `?motion=still#mix`, and AX exposed complete scenes, but its screenshot review was not finished. Check that plus short-screen fallback; no physical-device/Safari/FPS claims.
5. Finish desktop flavour/scoop/mix, reverse boundary and closing captures, reset temporary viewport override (already reset at pause), check logs, mark review tab as deliverable, and write a current local-only V5 README/implementation record. Existing README still leads with the rejected public version 14 and must be labelled historical.
6. Do not assemble, sync Sites source, deploy, roll back production or change Shopify. Explicit publication approval is still required.

## Local preview

Browser tab 3 was marked for handoff, at `http://127.0.0.1:4179/v5/?motion=still#mix`. Its temporary viewport override was reset. Local servers are being stopped for this pause; restart with `node v5/scripts/serve.mjs` when resuming. Build command: `node v5/scripts/build.mjs`.

The prior A proof is at port 4182 if restarted with `node v5/a-proof/scripts/serve.mjs`. No public state was touched.
