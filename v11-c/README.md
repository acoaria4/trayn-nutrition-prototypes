# TRAYN V11: Inside one scoop

A scroll-driven story for TRAYN WHEY, Belgian Chocolate. Local prototype, not published.

    node preview.mjs          http://127.0.0.1:4191/
    node preview.mjs phone    also prints an address for a phone on the same Wi-Fi

There is nothing to install or build. The page is plain files plus the copy of three.js already in V9.

## The idea

Reference: Pioneer, *Corn. Revolutionized.* by Resn. What V11 takes from it is the structure: one subject followed
inward through separately lit worlds and back again. The artwork, code, copy and transition are TRAYN's own.

| Beat | World | What it says |
| --- | --- | --- |
| 0 | The pack in red haze, the headline standing behind it | Fuel your potential. |
| 1 | A coil of protein strands | 23 g protein, dry basis, per scoop of about 33 g |
| 2 | The strands burn off and leave 17 beads | The amino acids on the label, bead volume in proportion to grams |
| 3 | A heap of cocoa under one low light | Belgian Chocolate. |
| 4 | Looking down into the mix; scrolling stirs it | One scoop. 200 ml. |
| 5 | The pack turns from label to front | Get built. Price and Shop |

The label in full, questions and footer follow as an ordinary page.
Worlds are joined by a cut shaped like the red and silver sweep printed on the pack (`src/cut.js`).

## Where things are

- `src/main.js`: scroll position becomes one number, `beat` (0 to 5). Text windows and cut positions are the two tables there.
- `src/world-*.js`: one file per world. `strands.js`, `pouch.js`, `dust.js` are shared parts.
- `src/aminos.js`: grams per serving, as printed on the label.
- `build-page.py` writes `index.html`, taking the label tables, questions and footer from `v10-claude/index.html`. Edit copy here, not in `index.html`.
- `?beat=2.5` holds one moment. `?still` shows the version without motion, which reduced-motion visitors get.

## Assets

Nothing was generated for V11. Pack front, back, label, logo, foil and fonts are copied unchanged from V10.
`sweep.webp` is the last frame of V10's Blender slipstream. `still-1..4.webp` are captures of these worlds.
The strands, beads, cocoa and mix are drawn live in code and are illustrations, not photographs of the product.
