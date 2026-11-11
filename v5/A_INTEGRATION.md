# Original A integration — local review

The user requested a stronger post-reveal choreography after this first integration. The current implementation is documented in [Living A](LIVING_A.md). This record describes the preceding local version, which was preserved in `output/v5-a-before-living-20261108/` before further changes.

Completed 8 November 2026 after the user's request to resume. This is the local V5 implementation, not a publication, production rollback or Shopify update. The user must explicitly approve publication of a concrete result before any release action.

## Final behaviour

Package, flavour, scoop and mix share one native-scroll stage. A emerges from the actual retail pouch's lower-right printed sweep, retains its broad open arc, and moves behind the chocolate and illustrated mixing glass/scoop. Complementary colour masks carry paper → saturated red → paper → saturated red through the same scroll state. The intact assembly exits while the label is read and returns to the measured closing pouch on the dark field. Reverse scrolling reconstructs the same settled poses.

The original asset is `assets/fiery-slipstream.png`, SHA-256 `f70166ae9b416c645b5672b205bf654c5098adea382bf00b60d6a5bbdd3ccdd7`. No replacement raster or recolouring was introduced. The broad core and forks draw directly from one uniformly scaled source crop. Only the incoming narrow tail receives the bend needed to meet the pouch seam and tangent.

## Smoother motion

The proof mapped raw scroll updates directly to the artwork. V5 now applies a time-based 85 ms catch-up to one global scroll position, then derives the pouch, artwork, masks and copy from that value. It never intercepts wheel input, never overshoots and snaps the final subpixel remainder to the exact native scroll position. Browser review observed the transition from `catching-up` to `settled` during reverse navigation.

The renderer also avoids rebuilding a full-viewport image from 48 slices on every scroll frame. The core is one direct image draw; only the narrow connector is cached in native image coordinates. Translation, scale and co-rotation reuse that cache. Relative tangent changes rebuild it. The reveal's small irregular edge is stable in artwork coordinates. Restrained fringe movement and a few cinders animate independently of scroll direction.

The visible canvas is capped near 3 million pixels, with DPR caps of 1.35 desktop / 1.15 phone. The authored connector stays below 0.7 million pixels. These allocation and cache checks are not an FPS benchmark.

## Layout and existing product features

Desktop mix artwork scales uniformly to leave a copy gutter at tablet and medium widths. Phones retain the full arc within the side gutters. The still fallback's chocolate image is contained to prevent short-screen horizontal overflow. The flavour caption has transparent backing and readable text on red.

Water/Milk controls, label disclosures, retail image inspection and the existing product links remain available. The label facts remain approximately 33 g / one heaped scoop, 23 g protein (dry basis), 0 g added sugar, 15 servings / 500 g and the milk allergen. The chocolate and preparation media remain identified as illustrations. The build compares complete disclosures and four printed tables against the approved retail source.

## Verification

- 17 passing tests in `tests/a-journey-motion.test.mjs` and `tests/a-artwork.test.mjs`: exact seam/tangent, unchanged first three proof compositions and core proportions, finite/continuous/reversible poses, phone fit, measured closing return, smoothing without overshoot, desktop mix gutter, cache reuse, bounded allocations, mask state, source readiness/errors and cleanup.
- Build passed: 20 output files, 11 assets, 31 local references and 21 valid in-page links. All copied asset bytes, original A SHA-256, four printed tables and three approved gallery checksums are verified.
- Browser review: 1280×720 desktop flavour/scoop/mix/closing and a reverse handoff at progress .72238; 768×900 tablet mix clearance and full scoop qualifier; 1024×768 mix; 390×845 phone mix/scoop/closing and full directions; 1024×768 forced still mode; 390×600 automatic ordinary-flow fallback.
- The short-screen fallback's final document width is 375 CSS pixels at a 390-pixel viewport, without horizontal overflow. The final desktop review settled at progress .84999 with no overflow and no captured console warnings/errors. Temporary viewport override was reset.

Physical devices, Safari, sustained FPS and the cause of earlier application/system crashes were not established by these checks. No crash fix is claimed.

## Direct captures

- [Flavour on desktop](qa/a-integration/flavour-desktop.jpg)
- [Scoop on desktop](qa/a-integration/scoop-desktop.jpg)
- [Mix on desktop](qa/a-integration/mix-desktop.jpg)
- [Closing on desktop](qa/a-integration/closing-desktop.jpg)
- [Reverse scoop/mix transition](qa/a-integration/scoop-mix-transition.jpg)
- [Mix on phone](qa/a-integration/mix-phone.jpg)
- [Closing on phone](qa/a-integration/closing-phone.jpg)
- [Still desktop composition](qa/a-integration/still-desktop.jpg)

The standalone `a-proof/` and earlier `proof/` remain preserved. Historical runtime source remains in place where unused, and the previous active index/journey files were copied to `output/v5-before-a-integration/`. No collection assembly, Sites source synchronization, deploy, production rollback or live Shopify operation was performed.
