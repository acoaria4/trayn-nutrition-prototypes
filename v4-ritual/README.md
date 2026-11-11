# TRAYN V4 — From the pack to your daily ritual

For GitHub Pages, this current static V4 is kept in `v4-ritual/` and hosted at `/trayn-nutrition-prototypes/v4-ritual/`. The earlier Pages V4 (“The Work”) remains unchanged in `v4/`. Build this copy with `node v4-ritual/scripts/build.mjs`. Historical local/Sites instructions below refer to its original `v4/` location.

V4 is an independent static prototype, built from the selected [reference study](../docs/website-directions/V4_STUDY_AND_DIRECTION.md): MORPHO leads the product continuity, Arc’teryx informs facts and inspection, and Agrumea informs flavour presentation. V1, V2, V3 and the native Shopify storefront remain separate.

**Published:** [Open V4](https://trayn-nutrition-v2.diwakar-logins.chatgpt.site/v4/) · 7 November 2026 · Sites collection version 7.

The five chapters are the product opening, Belgian Chocolate, combined product facts/pack inspection, preparation, and product choice/questions. The hero retains **FUEL YOUR POTENTIAL**. Buying links lead to the existing TRAYN Belgian Chocolate Shopify product; no parallel cart or checkout is introduced.

## Local use

Requires Node.js 22 or later, with no third-party dependencies.

```powershell
npm --prefix v4 run check
npm --prefix v4 run dev
```

The local server prints `http://127.0.0.1:4178/`. The build output is `v4/dist/`. All asset URLs are relative so the same output can be hosted at `/v4/`.

If the machine’s global npm shim is stale, run `node v4/scripts/build.mjs` and `node v4/scripts/serve.mjs` from the repository root. The complete package check was run successfully with the installed `E:\nodejs\npm.cmd`.

## Media and product information

The actual approved retail front, manufacturer-blank back and enlarged label are reused without alteration. Native product disclosures preserve the complete approved retail tables and text. The build verifies the three gallery checksums and compares every printed table with the existing approved product description.

The chocolate ribbon and foil material are existing generated campaign artwork. They express flavour and brand atmosphere; they are not photographs of the prepared TRAYN drink or evidence of sourcing. The preparation chapter currently uses clear labelled steps with a material image. Genuine powder, preparation and prepared-drink photography remain a future enhancement. No video generation is required for this version.

The product viewer supports front/back/label choices, full-size inspection, zoom, Escape and focus restoration. Without JavaScript, the page retains reading content and direct image links. Phones use natural scrolling. The short desktop hero handoff is removed for reduced motion.

## Hosting

Sites project: `appgprj_6ad019fa261081918a78a062818d6585`.

The Sites repository is a separate static collection checkout, kept locally under ignored `sites/trayn-nutrition-v2/.sites-checkout/`. Publish by adding only `dist/v4/` and a chooser link to the existing collection. Verify all earlier version/draft files against the saved baseline before saving a version. Do not replace the collection with the repository root’s older `dist/` output.

Published source commit: `b1b7811396e030f89f9262f0333528b20c5cf5e6`. Saved version: `appgprj_6ad019fa261081918a78a062818d6585~appgver_a630c9ab31748191a5c10b40c8788ac6`.

## Verification

The check/build validates 23 local references, all four exact printed tables, complete retail disclosures and three approved gallery checksums. The assembled collection contains 19 V4 files; all 148 earlier files were checked against the pre-build baseline. All 14 in-page links resolve to valid, unique targets.

Browser review covered the desktop composition and opening handoff, the 390 × 844 phone opening, and 320 × 568 layout boundaries without page overflow. Front/back/label selection, 300% phone zoom, Escape/focus restoration, phone navigation focus, nutrition disclosure and the full-directions shortcut were exercised. No console warnings or errors were observed. Reduced-motion behavior was reviewed in source; operating-system motion preferences were not changed. The Shopify destination and the published V4 route were opened successfully.
