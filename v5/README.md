# TRAYN V5 — original slipstream A

**Published 10 November 2026:** the current A integration and all three independent proofs are live in [Sites collection version 16](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/), after the owner explicitly authorized committing and deploying all current work. The local-only notes below describe the earlier review stage. [Release receipt](../v6/production/RELEASE.json).

**8 November 2026 · local review only.** Original A now has articulated flame geometry through package → flavour → scoop → mix → closing. Its upper arc folds into the scoop posture and opens again at mix, while the source remains attached to the pouch. The label reader follows the closing scene. Bold red remains `#e50914`. Nothing in this integration has been published; explicit approval is required before any public release.

[Open local V5](http://127.0.0.1:4179/v5/) · [Mix](http://127.0.0.1:4179/v5/#mix) · [Closing](http://127.0.0.1:4179/v5/#choose) · [Still version](http://127.0.0.1:4179/v5/?motion=still)

The original fiery PNG is unchanged. Its rendered shape now moves on a small GPU mesh with linked body and fork hinges, propagated ignition pulses and shedding flame fragments. The opening reveal still uses the original artwork; deformation builds after it. Chocolate pieces separate in depth, the illustrated scoop tilts and pours, and the glass settles. Closing retracts in the flame's source coordinates so it follows the articulated arc. One 85 ms scroll catch-up value keeps the geometry and colour masks together.

## Run locally

Node.js 22 or later; no third-party dependencies. From the repository root:

```powershell
node --test v5/tests/a-journey-motion.test.mjs v5/tests/a-artwork.test.mjs v5/tests/a-fire-material.test.mjs v5/tests/a-scene-art.test.mjs v5/tests/a-flame-shape.test.mjs
node v5/scripts/build.mjs
node v5/scripts/serve.mjs
```

The server binds to `127.0.0.1:4179`. Generated output is `v5/dist/`. Scroll naturally or use the chapter links. Reduced motion, short screens and unavailable canvas restore ordinary-flow content.

## Verification and records

All 42 motion/rendering tests pass. The build verifies 23 files, 11 assets, 38 local references, 22 in-page links, the exact original A checksum, four approved printed tables and all three retail gallery checksums. Current browser review includes desktop scoop/mix, phone scoop and closing retraction, and the compact preview. Previous fallback, preparation-control and label checks remain recorded in the linked history.

[Current articulated flame, captures and limits](ARTICULATED_A.md) · [Previous surface-motion record](LIVING_A.md) · [First A integration record](A_INTEGRATION.md) · [Preserved independent A proof](a-proof/README.md)

The previous README is preserved verbatim in [Historical version 14 record](HISTORICAL_V14.md). Its publication details describe that older release, which the user rejected; they do not describe the current local A integration. The old V5 index and journey source were also retained under `output/v5-before-a-integration/` before replacement. V1–V4, approved package media, product facts and Shopify were preserved.
