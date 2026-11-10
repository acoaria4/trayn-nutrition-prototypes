# V5 flavour illustration provenance

## Version 14 upward fire plumes

- File: [fire-plumes-v14.png](fire-plumes-v14.png); [exact prompt](fire-plumes-v14-prompt.md).
- Generated with built-in Image Generation on 7 November 2026. Four flame variations on genuine transparent alpha, copied unchanged from the generated-images directory. No raster editing, resizing or alpha conversion.
- 1254×1254 RGBA, 1,634,836 bytes; SHA-256 `ac840d6e0c851f5e32284d1a25e68e86e6d30a653dbdd754f8bcf2c7c221d897`.
- Live use: upward flame billboards, with runtime turbulence, red colour mapping, hot cores and rising embers. SVG and ordinary-flow decorative fire also sample this atlas. The original brush material remains packaged for preservation but is no longer used by current V5's fire treatments.
- Decorative campaign artwork. No product, pack or actual preparation footage was used as a generation target; no product performance is demonstrated. [Implementation and validation](../COMBUSTION.md).

## Continuous journey fire material

`fire-flow-material.png` is copied byte for byte from the isolated proof’s [generated material](../proof/assets/ASSET_NOTES.md), with the exact [saved prompt](../proof/assets/fire-flow-material-prompt.md). Its SHA-256 remains `f7a7578051151b5884d3aea8645473cd57a15a92e980f0dcabc7916f93ed3311` (1536 × 1024 RGBA, 1,720,950 bytes). Versions 10–12 used it along the continuous live route. Version 13 retains it for still compositions and preservation, while the live renderer uses a procedural gas field and no longer samples this texture. Neither treatment edits the approved pouch or portrays the product physically burning. The proof’s original files remain unchanged; no new image generation or raster processing was needed for version 13.

## Chocolate fragments

- File: [chocolate-fragments.png](chocolate-fragments.png)
- Intended use: decorative chocolate-flavour illustration on V5’s light ivory taste chapter.
- Created: 7 November 2026 using the built-in imagegen tool. One initial generation and one targeted transparency/contact-shadow edit; no CLI/API fallback.
- Style reference: the saved V5 hero composition was visually inspected for its tactile warm daylight direction. No brand/pack image was used as a generation input. The edit’s sole input was the first generated chocolate image.
- Exact prompts: [chocolate-fragments-prompt.md](chocolate-fragments-prompt.md).
- Final source: `exec-d392ed38-9ba3-4532-9e6a-bc99eef90b49.png`, copied unchanged from the built-in tool’s generated-images directory. No raster editing, resizing or alpha conversion was performed.

This is AI-generated flavour illustration. It is not a photograph of TRAYN’s actual product, prepared drink or ingredients, and it makes no Belgian-origin claim. It must not be described as proof that the product contains solid chocolate fragments. The actual pack and exact approved label remain separate assets/content authorities.

## Technical metadata and verification

- PNG, 1536 × 1024 pixels; 8-bit RGBA, non-interlaced; 1,612,686 bytes.
- SHA-256: `a657d30e3eec1706c17990a6c32a807f684e3c1a11de172840a7dc3a5ae17f12`.
- Alpha decoded read-only using Node’s standard `fs`/`zlib` libraries. All four outer canvas edges are alpha 0. No opaque ivory rectangle or rendered checkerboard is present.
- 1,142,278 pixels are fully transparent; 430,586 have nonzero alpha. The generated tool’s maximum alpha is 254/255, with 393,515 pixels at alpha 240 or greater. This is a near-opaque cutout with antialiased edges and faint translucent shadows.
- Nonzero-alpha bounds: x 47–1511, y 19–998. Alpha above 10/255 is confined to x 120–1430, y 278–831. Faint shadow pixels extend beyond that area without reaching the canvas edge.
- Visual inspection: four irregular chocolate pieces, one dominant left-of-center fragment, small shards and crumbs, warm upper-left daylight, rough paler broken faces. No pack, logo, text, drink or other props.

Place on the page’s intended background with the alpha intact. Keep readable product information outside the illustration. No photograph of the actual prepared product has been generated; the preparation guide below is explicitly an illustration.

## Mixing illustration

- File: [mixing-illustration.png](mixing-illustration.png)
- Intended use: an editorial 3D preparation guide beside the exact HTML quantities and directions on V5’s red preparation field. Caption: **Illustrated preparation guide**.
- Created: 7 November 2026 using built-in imagegen after the owner explicitly permitted illustrations. One initial generation and one targeted alpha/halo cleanup. No CLI/API fallback, raster code edits, resizing or alpha conversion.
- Exact prompts: [mixing-illustration-prompt.md](mixing-illustration-prompt.md). No real product photograph or packaging image was used as an input. The edit used the first generated illustration only.
- Final source: `exec-a869a066-5d35-4257-a8a2-485e5c7de53c.png`, copied unchanged from the built-in tool’s generated-images directory.
- PNG, 1536 × 1024 pixels; 8-bit RGBA, non-interlaced; 1,271,346 bytes.
- SHA-256: `ab2efb17bc161e5c7fffedf83eed50b57d8962e58bb9280ad22b2099c925efe9`.

The silver scoop, symbolic powder, falling particles, glass and cocoa-toned contents are a stylised preparation illustration. They are not a photograph or measurement proof of TRAYN’s actual scoop, powder, finished drink, texture, volume or colour. Exact approximately 33 g / one heaped scoop and 200 ml directions remain HTML; no values are printed into the illustration. Keep the same appearance for Water/Milk choices to avoid fabricating a prepared-drink comparison or nutrient total. No packaging, logos, other products or commercial claims are depicted.

Read-only Node alpha verification found 1,295,636 fully transparent pixels and 277,228 nonzero-alpha pixels. Maximum alpha is 254/255; 210,184 pixels have alpha 240 or greater. Alpha above 10/255 is confined to x 274–967, y 76–957. One outer-edge pixel remains at alpha 1/255 after the targeted edit; every other outer-edge pixel is alpha 0. This residual is visually negligible but is recorded rather than claiming mathematically empty edges. There is no opaque background rectangle or checkerboard.

## Fiery slipstream

- File: [fiery-slipstream.png](fiery-slipstream.png)
- Intended use: separate fiery campaign slipstream around the actual pouch, replacing the smooth uniform ribbon treatment after the owner’s explicit bold-red/fire-like art-direction feedback. The printed pouch artwork remains unchanged.
- Created: 7 November 2026 using built-in imagegen. One initial generation and one targeted alpha/margin edit; no raster code editing, resizing or alpha conversion.
- Exact prompts: [fiery-slipstream-prompt.md](fiery-slipstream-prompt.md). The verbal identity brief used the pouch’s red/silver direction; no packaging was generated or edited. The edit used only the initial generated streak.
- Final source: `exec-c88fa8a3-90d1-4d6a-bc0e-73e406c6d9a1.png`, copied unchanged from the built-in tool’s generated-images directory.
- PNG, 1536 × 1024 pixels; 8-bit RGBA, non-interlaced; 1,576,158 bytes.
- SHA-256: `f70166ae9b416c645b5672b205bf654c5098adea382bf00b60d6a5bbdd3ccdd7`.

The abstract open arc uses a substantial dark-red core, saturated scarlet forked edges and fine fast filaments, a few hot cinders and two very narrow steel-silver traces. It is energetic campaign illustration, not a depiction of the product burning, an ingredient claim or a product-property demonstration. It contains no package, text, logo, drink or person.

Read-only Node alpha verification found 1,244,636 fully transparent pixels and 328,228 nonzero-alpha pixels. Maximum alpha is 254/255; 236,822 pixels have alpha 240 or greater. Meaningful alpha above 10/255 is confined to x 107–1451, y 76–948. Following the targeted cleanup, 165 outer-edge pixels retain alpha 1/255; all other outer-edge pixels are alpha 0. This faint residual is recorded rather than claiming mathematically empty edges. There is no opaque background or baked-in ivory rectangle. Keep the generated alpha when compositing on the page.
