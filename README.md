# TRAYN Nutrition prototypes

## Current release

Published on 10 November 2026 as **Sites collection version 16**, after the owner authorized committing all current work and deploying the versions together. Version 16 includes the favicon correction found during the version 15 live smoke check.

[Open the collection](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/) · [V6 — Find Your TRAYN](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v6/) · [V5 — Original Slipstream A](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/).

V6 introduces WHEY, YEAST Protein and Radiance with matched studio-packshot lighting, product selection, scroll motion and the WHEY label reader. WHEY links to its existing store page; YEAST and Radiance remain in development. The release also publishes the current [original proof](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/proof/), [A proof](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/a-proof/) and [route proof](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/route-proof/).

All six current builds and 75 motion/proof tests passed. Assembly verified 182 local references and preserved 148 earlier collection files byte for byte. [Release receipt](v6/production/RELEASE.json). Earlier collection-version notes below are historical; versions 13 and 14 do not describe the current V5 treatment.

V1 and V2 remain preserved as independent website previews. V3 includes the separate static Slipstream showcase and the source for the public Shopify store. [V4 Ritual](v4-ritual/README.md) is the MORPHO-led product experience, supported by Arc’teryx and Agrumea; [V4 The Work](v4/README.md) remains the earlier Pages experience.

## Sites prototype collection

The public [Sites collection](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/) contains V1–V5 and the earlier opening studies. [Open V5 — Chocolate, Every Day](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/) or [V4 — Your Daily Ritual](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v4/).

V4 was published on 7 November 2026 as collection version 7. All 148 existing version, draft and compatibility files were preserved byte for byte. The GitHub Pages deployment and Shopify theme were not changed. The [V4 study](docs/website-directions/V4_STUDY_AND_DIRECTION.md) and [V5 More Nutrition reservation](docs/website-directions/V5_MORE_NUTRITION_REFERENCE.md) retain the design context.

The [V5 study and proposed direction](docs/website-directions/V5_STUDY_AND_DIRECTION.md) informed the [completed V5 implementation](v5/README.md), published on 7 November 2026 as collection version 8. It uses a fiery slipstream, bold red and three original illustrations, with the approved pouch and retail facts preserved. All 167 earlier collection files remained byte-identical; only the chooser and `/v5/` were added or changed.

Collection version **10** integrates the later package-to-fire proof into [V5](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v5/) and carries one live stream through flavour, scoop, mix, the label-reader edge and closing pack. All 181 protected files, including the [independent proof](v5/proof/README.md), remained byte-identical. Build and eight geometry checks passed; browser visual review was unavailable because its permission review timed out. See the [continuous-motion record](v5/CONTINUOUS_MOTION.md).

Version **11** corrects the owner-reported rectangular stream cutout by routing around measured content, and fixes inherited phone mix/closing/navigation styles. Fifteen geometry checks passed; desktop/phone browser verification and captures are in the [correction record](v5/STREAM_CLEARANCE_FIX.md).

Version **12** gives the live stream authored curves through flavour, scoop, mix and closing, with short peeling flame tongues and cached surface flow. Seventeen geometry checks and bounded desktop/phone visual review passed; all 181 protected collection files remained byte-identical. [Fluid-fire implementation and captures](v5/FLUID_FIRE.md).

Version **13** replaces the live brush-like raster surface with procedural gas masses, curling flames and moving forks. Flame time stays independent of scroll direction, with one draw and no geometry uploads during ambient frames. Seventeen geometry checks, renderer mock checks and bounded desktop/phone review passed. [Living-fire implementation and captures](v5/LIVING_FIRE.md).

Version **14** removes the liquid-like tube and uses upward-burning flame plumes, hot cores and rising embers. The curved route positions ignition groups; complete plume bounds clear the copy. SVG and short-screen/still artwork also use flames. All 21 tests passed, with desktop/phone browser review and all 181 protected files preserved. [Fire implementation, asset and captures](v5/COMBUSTION.md).

## Versions and releases

This repository is where TRAYN sites are designed. The chosen design is built as a Shopify theme in **[trayn-nutrition-releases](https://github.com/acoaria4/trayn-nutrition-releases)** (private, formerly `traynnutrition-website`), and goes to the store from there. The full steps are in that repository's README.

- Both repositories share one version number and branch name, such as `2.4.0-v11-storefront`. `VERSION` holds the current number.
- `node scripts/new-version.mjs short-name` starts the next version in both repositories, 0.0.1 above the highest number used in either. Add `--bigger` for a 0.1 step.

The store has run V11 since 29 December 2026, now version 2.4.1 as theme `195341189408`. The theme before it, Storefront 1.6 (`194779283744`), is `v3/shopify/` as of commit `a0a32d2`; that folder is kept as the record of it. **Make theme changes in trayn-nutrition-releases, not here.** `RELEASES.md` there lists every release and the theme to roll back to.

## Earlier Shopify source

Until 2.4.0, the authoritative storefront theme was **[`v3/shopify/`](v3/shopify/README.md)**, synchronized from published theme **192621379872 — TRAYN V3 — Silver Identity** on 23 October 2026. All 59 native theme files, including editor settings and templates, were downloaded and compared. See the [sync record](v3/shopify/docs/REPO_SYNC_2026_10_23.md) and [SEO audit](v3/shopify/docs/SEO_AUDIT_2026_10_23.md).

`v3/` is a separate static concept showcase; it does not contain the live Shopify catalogue or checkout. No `v2/shopify/` folder was found in the available repository history. Do not use the older `traynnutrition-website-v2` project or its `new_website_3` concept as this storefront's baseline.

The sync is commit `ee1fc3a`, now part of `main`. V1, V2, the version chooser and deployment workflow were left untouched. The sync itself did not update any public deployment. Product records, media, availability and policies remain managed in Shopify separately from theme source. Audit fixes have not started.

## GitHub Pages collection

GitHub Pages publishes **V3 and V11 only**, at the owner's request on 27 December 2026. The other versions stay in this repository but are no longer built or served; their old addresses show the picker.

- [Choose a version](https://acoaria4.github.io/trayn-nutrition-prototypes/)
- [V11 — Fuel Your Potential](https://acoaria4.github.io/trayn-nutrition-prototypes/v11/), built from [`v11-c/`](v11-c/README.md).
- [V3 — Slipstream](https://acoaria4.github.io/trayn-nutrition-prototypes/v3/). Its source still links to V2; `scripts/assemble-pages.mjs` points that link at the picker.

To publish another version again, add its install, check and build steps to `.github/workflows/pages.yml`, copy its `dist` in `scripts/assemble-pages.mjs`, and add it to `index.html`, `scripts/verify-pages.mjs` and `scripts/smoke-pages.mjs`. The recipe that published V1–V6, V11 and the studies is in commit `89aa49a`.

V6 is the YAAS-inspired study for WHEY, YEAST Protein and Radiance. See [local preview and verification instructions](v6/README.md).

The studies remain in `v2/prototypes/openings/`. Each version retains its original README, documentation, dependencies, source, and assets. Commit `9d74a99` is the repository before the migration.

## Build and verify

Run from the repository root using Node.js 24:

```powershell
npm ci --prefix v1
npm ci --prefix v2
npm ci --prefix v2/prototypes/openings
npm --prefix v1 run check
npm --prefix v1 test
npm --prefix v2 run check
npm --prefix v2 test

$env:SITE_BASE_PATH = '/trayn-nutrition-prototypes/v1/'
npm --prefix v1 run build

$env:SITE_BASE_PATH = '/trayn-nutrition-prototypes/v2/'
npm --prefix v2 run build
npm --prefix v2 run test:hosting:static
```

Preview each package with its matching `SITE_BASE_PATH` and `npm --prefix v1 run preview` or `npm --prefix v2 run preview`. The root chooser is authored HTML; there is no root npm package.

`.github/workflows/pages.yml` is the complete build and test recipe. It checks and builds V3 and V11, then runs `scripts/assemble-pages.mjs` and `scripts/verify-pages.mjs`. The verifier checks the actual `/trayn-nutrition-prototypes/` path prefix. Pushes to `main` deploy through GitHub Actions. Generated output and local dependencies are ignored.

The versioned sites preserve their product and concept disclosures. Design and packaging concepts are not for sale.
