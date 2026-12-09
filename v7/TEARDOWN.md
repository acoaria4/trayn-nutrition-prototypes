# Pioneer’s chapter experience and the TRAYN WHEY adaptation

Inspected on 2 December 2026 in Chrome at 1440 × 900, 768 × 900 and an emulated 390 × 844 Android touch viewport. The study used the surface, motion and design-token probes from revision `f01d396b` of cth9191/site-clone, preloaded before navigation. “Confirmed” means a runtime or computed-style measurement. “Observed” describes a captured interaction or frame. “Inferred” identifies a design interpretation. [Pioneer experience](https://cornrevolution.resn.global/) · [Analysis method](https://github.com/cth9191/site-clone/tree/f01d396b64afa07870c6fc6757a35b92993791e2/skills/clone-site)

## From the ear of corn to the field and back

| Moment | Evidence from Pioneer | Translation for WHEY |
| --- | --- | --- |
| Opening | **Observed.** A single ear rises through a dark green field behind a title that nearly spans the desktop. The explanation and scroll cue sit below. The visitor sees the physical subject before learning how it was developed. | Introduce the actual black WHEY pouch and the printed red sweep at a scale that shows the seal and silver lettering. The headline invites the visitor inside a scoop. |
| Inside the subject | **Observed.** A sloping edge moves up through the frame, leaving the cob visible on one side while a luminous gold helix enters on the other. In the science scene, the helix fills the height. The heading and short explanation move left. A separate circular control invites visitors to inspect the library. | Follow the product into its Belgian Chocolate flavour. Keep the scale change and brief overlap between scenes. Give the cocoa and ingredients their own visual language and link directly to the actual label. |
| From material to something measurable | **Observed.** Small points give way to distinct golden kernels against a darker field. Subsequent scenes change the frame of reference from individual seeds to a stalk against a defocused field, then to an overhead patchwork of trial plots. | Make the serving size physically intelligible. Show a heaped scoop with its approximate weight and the protein figure on its stated basis, followed by the amount of liquid used to prepare it. The visitor can read each figure in its settled scene. |
| Return | **Observed.** Selecting Result or following the desktop wheel sequence brings back the hero cob and wide title on green. The right rail advances to the third chapter. The return gives the preceding explanation a recognizable destination. | Return to the same approved WHEY pouch with the 500 g format, servings and product link. The story now ends in a buying decision. |

**Inferred.** The continuity comes from changes in the scale of one subject. The visitor recognizes the cob after following its development through different views. For TRAYN, the corresponding sequence is pouch → cocoa → scoop → mix → pouch. This gives each scene something concrete to show and gives the last appearance of the pack a different purpose from the first.

**Observed.** Clicking the library control in Science opened a distinct inspection view. A single kernel appeared inside concentric diagrams on the left, an explanation occupied the right, and a close control appeared in the upper right. Visitors could follow the main story without entering it. V7 gives this role to the pack and label reader. [Library control](../output/playwright/v7-pioneer/detail-hover.jpg) · [Opened detail](../output/playwright/v7-pioneer/detail-library.jpg)

## What the browser measured

| Surface or control | Evidence |
| --- | --- |
| Story stage | **Confirmed.** At all three sizes a single absolutely positioned canvas at (0, 0) covered 100% of the viewport. It requested a `webgl` context, and the Three.js global was present. The surface probe counted zero video elements. During wheel and touch navigation, document height equalled viewport height and `scrollY` remained zero. |
| Navigation | **Confirmed.** The desktop menu exposed three chapter choices in the DOM: Science, Real World Testing and Result. At 1440 px, chapter links began at x = 120 in a 600 px column. A separate 360 px action column began at x = 840. The computed chapter heading size was 67.5 px and the action text was 15 px. **Observed.** Clicking all three chapter choices led back into the corresponding visual sequence. |
| Motion | **Confirmed.** The preloaded probe recorded repeated animation frames, keyboard listeners and mobile touch input. It reported zero ScrollTrigger entries and zero Web Animations API animations in the sampled state. **Observed.** Two worlds share the frame along an oblique boundary during several chapter handoffs. Chapter lettering appears first in interrupted outlines. Exact easing, camera paths and shader formulas were unavailable in the measurements. |
| Type and material | **Confirmed.** Menu CSS requested Manifold CF Extra Bold for headings and Gilroy for captions. One Manifold font request failed during capture. **Observed.** Some canvas frames rendered conspicuous white blocks over characters. Their cause is unverified. V7 uses readable HTML headings and TRAYN’s own artwork for the graphic detail. |

## Recomposition at smaller widths

**Observed.** At 390 px the logo moved to the top centre, the menu remained at top left, and the ear grew toward the right edge. The title wrapped on the left with two lines of explanation underneath. In Science the helix and round library control occupied the upper area while the heading and copy moved down. The first swipe sequence exposed the diagonal boundary between worlds. At 768 px with a desktop user agent, the wide opening title was visibly cropped. The 390 px touch capture covered the opening and Science. Desktop wheel navigation and direct chapter jumps covered the later material.

**V7 design decision.** Recompose the artwork and copy independently at small widths, give the reader ordinary chapter links, and preserve a complete static reading path for reduced motion. The original label reader supplies optional detail. The retail product link remains reachable from the story.

## Evidence retained locally

The ignored research folder contains the original viewport captures, probe JSON and a repeatable inspection script. The desktop menu is useful for checking hierarchy. The touch and tablet contact sheets show how the layout changes through the sequence. [Desktop opening](../output/playwright/v7-pioneer/desktop-opening.jpg) · [Chapter menu](../output/playwright/v7-pioneer/desktop-menu.jpg) · [Tablet sweep](../output/playwright/v7-pioneer/tablet-sheet.jpg) · [Touch sweep](../output/playwright/v7-pioneer/phone-sheet.jpg) · [Surface map](../output/playwright/v7-pioneer/desktop-surface-map.json) · [Motion inventory](../output/playwright/v7-pioneer/desktop-motion.json)

## Local V7 implementation

Open [Inside the Scoop](index.html) directly in a browser. The five chapters support wheel, swipe, arrow keys and visible navigation controls. The same files also work under a static host's `/v7/` path. The JavaScript-free layout presents the chapters in reading order and opens the printed label image directly.

V7 uses an original Canvas 2D material sequence, HTML typography, a diagonal transition and a native label dialog. The approved front pack and printed label match their V6 source files byte for byte. The chocolate fragments and preparation illustration come from the existing [flavour and preparation artwork](../v5/assets/ASSET_NOTES.md). The fine creases at the edges are from TRAYN’s earlier [foil campaign artwork](../v3/public/images/campaign/tension-detail-960.webp).

Chromium checks covered file opening and static HTTP hosting, wheel and touch input, keyboard and browser history, reduced motion, pausing, modal focus return and the no-JavaScript reading path. Five settled chapters were captured at 1440 × 900, 768 × 1024, 667 × 375, 390 × 844 and 320 × 568. The motion pass sampled the animated material and transitions separately. [Desktop opening](../output/v7-review/1440-pouch.jpg) · [Phone opening](../output/v7-review/390-pouch.jpg) · [Motion checks](../output/v7-review/motion.json)
