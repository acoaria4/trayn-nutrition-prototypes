# TRAYN V11: Inside one scoop

A scroll-driven story for TRAYN WHEY, Belgian Chocolate. Published at https://acoaria4.github.io/trayn-nutrition-prototypes/v11/
Its Shopify theme is built separately, in trayn-nutrition-releases.

    node preview.mjs          http://127.0.0.1:4191/
    node preview.mjs phone    also prints an address for a phone on the same Wi-Fi

There is nothing to install or build. The page is plain files plus the copy of three.js already in V9.

## The idea

Reference: Pioneer, *Corn. Revolutionized.* by Resn. What V11 takes from it is the structure: one subject followed
inward through separately lit worlds, every stop composed for one screen, and a scroll that loops. The artwork, code,
copy, transition and scroll control are TRAYN's own.

| Stop | World | What it says |
| --- | --- | --- |
| 0 Pack | The pack in red haze, the headline standing behind it | Fuel your potential. |
| 1 Protein | A coil of protein strands between the headline and the list | 23 g protein per heaped scoop, dry basis; all 17 amino acids with their grams |
| 2 Flavour | A tablet of dark chocolate, each square moulded with the TRAYN mark; a ripple runs through and squares snap free | Belgian Chocolate, and what is in it |
| 3 Quality | The headline font's own nought in brushed metal, with the pack's sweep passing through it | 0 g added sugar and the label's claims; then, under a red line, what was found in this batch, and the certificate |
| 4 Label | The back of the pack beside six tabs: nutrition, amino acids, ingredients, use, storage and warnings, questions | Know your pack. |
| 5 Buy | The pack turns to its front | Get built. Price and Shop |
| 6 Contact | The pack leaves upwards, the sweep stays | Raise your standard. Address, care, policies |

Then the pack rises from below into stop 0. Label round to Pack is one unbroken shot; the other four joins are a cut
shaped like the red and silver sweep printed on the pack (`src/cut.js`).

## Scrolling

The page itself never scrolls. `src/scroll.js` turns wheel, touch, keys and links into one number that can run on for
ever in either direction, and comes to rest on a composed stop. `src/dial.js` is the control on the right: the ring holds
still, the stops roll through it on an endless drum, and the red arc closes once per lap. Drag it to scrub, press a stop to
travel there. If a label sheet is ever taller than its space, that sheet scrolls by itself first.

## On a phone

Upright screens (narrower than 95:100) get their own layout; the rules are the last blocks of `style.css`.

- `dial.js` lays the same control along the bottom edge with the stop names: tap a name, or drag to scrub.
- A swipe up or down moves the story. A swipe across turns the pack all the way round (it swings back to its front), or changes
  the sheet on the label. `scroll.js` tells the two apart; `turn` in `main.js` does the turning.
- Each world is given the room its copy leaves above it (`setRoom`, measured in `resize`), so longer copy shrinks the picture.
- Tilting moves the light only where no permission box is needed: Android, over https. iPhones do not get it.
- Up to 2 pixels per point, dropping by itself if the phone cannot keep up.

## How it opens

There is no loading screen: the opening is one. The headline is in the page as an outline and fills (`--load`) as the parts of the
first picture arrive. Only the pack scene is needed to begin. `prepare()` in `src/main.js` then readies the other scenes and the
printed back one at a time, off the main thread where the browser allows. Someone who scrolls ahead of it waits at the edge of the
cut (`needs()`, `scroll.pin`). `src/picture.js` decodes the pictures in the background; they are stored top row first.
A link to another stop loads behind that stop's headline. If anything fails to load, the page without motion takes over.

## The batch certificate

`quality.json` holds GMN's certificate of analysis for batch TBC586 (report GMN/26/586), shown at Quality as a page. For a new
batch, replace every value, then run `build-page.py`. GMN is TRAYN's contract manufacturer, so the page says "Made and tested
by"; never call these results independent. The PDF is left out because its rows are misnumbered and GMN is to correct it. When
the corrected copy arrives, put it in `assets/` and name it in `pdf`; the link then appears.

**The separate lab test results are still to come.** Until `lab_tests` is filled in from that report, the sheet shows a pink
"To add" line for review. `build-dist.mjs` leaves it out of the published page and stops if any other "To add" remains.

## Sharing and search

- `SITE` in `build-page.py` is the public address; the link preview (title, text and `assets/share.jpg`) is built from it.
- `assets/share.jpg` is the opening at 1200 x 630 (`?beat=0`) without the menu, dial and small text. Take it again if the opening changes.
- **Hidden from search on purpose.** The owner will make V11 the main site once the lab results arrive (27 December 2026). At that point: change
  `SITE`, remove `noindex` and its check in `scripts/verify-pages.mjs`, add the canonical address, add product details using the store's real
  price and stock, and name the product beside the headline.

## Publishing

`node build-dist.mjs` writes `dist/` with only the files the page loads. The GitHub Pages workflow runs it on every push to `main`
and serves it at `/v11/`.

## Where things are

- `glitch_mark.py`: the gLitCh Labs mark in the footer credit, drawn from the measured lattice of the studio's own logo; `build-page.py` puts it in the page.
- The last stop (Contact): three headline links (shop, call, email), the address, then one row with the policies and the credit. Its styles are the last block of `src/style.css`; the ribbon's height behind it is `lift` in `src/world-pack.js`.
- `src/main.js`: turns the scroll number into `beat` (0 to 7, where 7 is 0). Cut positions and text timing are there.
- `src/world-*.js`: one file per world. `strands.js`, `pouch.js`, `dust.js` are shared parts. 
  No longer loaded, kept from earlier versions: `world-mix.js`, `world-cocoa.js`, `world-cocoa-live.js`, `world-zero.js`, `film.js`, `aminos.js`, `still-2.webp`, `still-4.webp`, `assets/cocoa/`, `tools/`.
- `src/label.js`: the tabs.
- `build-page.py` writes `index.html`, taking the label, questions and footer from `v10-claude/index.html`. Edit copy here, not in `index.html`.
- `?beat=2.5` holds one moment. `?still` shows the version without motion, which reduced-motion visitors get: an ordinary scrolling page.

## The cocoa pour (retired)

The owner found this scene crude on 25 December 2026 and it was replaced. Kept for reference.

Path traced in Blender for V11, approved by the owner on 25 December 2026. Procedural: no outside models or textures.

    "E:\Blender 5.2\blender.exe" -b -P tools\cocoa_render.py -- shot=wide     (then shot=tall)
    python tools\cocoa_encode.py

Masters are in `output/v11-cocoa/` (ignored by git), the encoded frames in `assets/cocoa/` (9.5 MB, not loaded by the page).

## Assets

Pack front, back, label, logo, foil and fonts are copied unchanged from V10. `sweep.webp` is the last frame of V10's
Blender slipstream. `still-1`, `still-3` and `still-4b.webp` are captures of the strands, the chocolate and the nought, for the page without motion. `mark-height.webp` is
the TRAYN mark from the logo as a height map, for the mould. The strands, the chocolate and the metal nought are drawn live in code. They are illustrations: the product is a powder.
No Higgsfield credits were used.

## Flavour and Quality (27 December 2026)

- **Merging Protein and Flavour was tried and rejected.** A single chocolate bar carried the amino acids; the owner found it worse than the two
  scenes it replaced, so both are back unchanged. It is kept in `output/v11-c-six-stops-20261227/`.
- **What's in it.** The six rows at Flavour follow the label's ingredients in the label's order; `build-page.py` stops if that text changes.
  Do not write "six ingredients" as a claim: the label's nutrition table also gives 50 mg digestive enzymes, which its ingredients leave out.
- **0 g added sugar** is a label claim, and the product is sweetened with sucralose, so the page says both together.
- **Tested, and not tested.** GMN's certificate covers protein, fat, carbohydrate, moisture and ash, not added sugar. Keep the red line between
  the claims and the tested figures, unless the coming lab report tests sugar.
