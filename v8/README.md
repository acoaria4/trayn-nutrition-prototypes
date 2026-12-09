# TRAYN V8 · Belgian Chocolate WHEY

V8 is a standalone product experience on `1.4-v8-deep-red`. It includes commit `70f86e6`, the shared baseline of `1.3.1-v7-daily-scoop` and `1.3.2-v8-clean-start`. It presents the approved 500 g Belgian Chocolate pouch, its flavour, nutrition and preparation. The shop links open the existing TRAYN retail product.

## Preview

Clone the V8 branch on the other computer.

```sh
git clone --branch 1.4-v8-deep-red https://github.com/acoaria4/trayn-nutrition-prototypes.git
cd trayn-nutrition-prototypes
```

Start the preview from the repository root.

```sh
python3 -m http.server 4188 --bind 127.0.0.1 --directory v8
```

[Open V8](http://127.0.0.1:4188/) · [Read the complete WHEY label](http://127.0.0.1:4188/label.html) · [Revisit the eight references](http://127.0.0.1:4188/references/)

## Motion and art direction

Two Playwright runs used site-clone’s analysis probes on Otsuka’s /zeroz. In the desktop opening, the first half-viewport keeps the pouch and headline in view. A highlight grows from the product into a reading surface. A later scene approaches the product again on a plinth. The [reference study](REFERENCE_STUDY.md) records the measured desktop, tablet and emulated phone behaviour. [Matched reference frames](../output/v8-zeroz-revision/opening-offsets.jpg) · [Late product sequence](../output/v8-zeroz-revision/pack-return.jpg)

The TRAYN treatment uses an original deep-red studio rendered in Blender, the complete metallic TRAYN Nutrition logo, and a dimensional WHEY pouch. The front and rear come from the official retail artwork. The sealed edge and body depth are an authored approximation of the flexible pouch. [Image sources](assets/ASSETS.md)

The product remains opaque while the opening lettering recedes and the light opens behind it. The flavour chapter arrives after 2.4 screen heights. A continuous turn from front to back reaches the nutrition chapter at 3.95 screen heights. The stage releases after 4.55 screen heights of pinned travel. The desktop light keeps the red set visible around the reading surface. On a phone the light opens sooner and the pack moves above the copy. After preparation, the camera approaches the front pouch again on a red plinth.

Scroll, touch, keyboard and chapter links drive the same sequence. Pause and reduced motion switch to still compositions. Without WebGL, front and rear images follow the camera path. Without JavaScript, the page includes the product, flavour, nutrition and purchase chapters, plus preparation directions for water and milk.

The [full label reader](label.html) contains all four printed tables, disclosures and original artwork. Typeface licences are under `assets/fonts/`.

## Verify locally

With the preview running, execute the Playwright check from the repository root. It uses an installed Playwright module (including the one in `v1`) and Chromium or local Chrome.

```sh
node v8/tests/browser.cjs
```

The check covers desktop wheel input, emulated touch scrolling on tablet and phone, forward and reverse poses, menu navigation, motion preferences, preparation choices, the label reader and the JavaScript-disabled path. Set `V8_BASE_URL` for another server or base path. The revision record includes [pixel visibility checks](../output/v8-zeroz-revision/regression/), [WebKit captures](../output/v8-zeroz-revision/webkit/) and the [19-second local motion review](../output/v8-zeroz-revision/v8-deep-red-motion.mp4).
