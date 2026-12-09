# The /zeroz motion study

The opening gives the viewer one object to follow. A suspended package sits in a pool of overhead light. The first scroll takes the lettering away before the package disappears. The light then expands into the first passage of text. This sequence gives TRAYN a way to move from the front of its WHEY pouch to the contents of one serving. [Live reference](https://otsuka-air.jp/) · [Awwwards entry](https://www.awwwards.com/sites/zeroz-brand-site)

## Method

On 9 December 2026, Playwright drove Chrome at 1440 × 900, 768 × 1024 and 390 × 844 CSS pixels. The phone run used Pixel 7 emulation and dispatched touch input through the Chrome DevTools Protocol. The desktop and tablet runs used wheel input. The three upstream site-clone probes were bundled and installed before page scripts executed. They recorded the initial canvas context, motion configuration and computed layout. Screenshots followed the settled opening, input gestures, chapter changes and navigation. This is a local analysis-mode study. [Site-clone source at f01d396](https://github.com/cth9191/site-clone/tree/f01d396b64afa07870c6fc6757a35b92993791e2)

## Measured behaviour

| Measured property | Desktop | Tablet | Phone |
| --- | --- | --- | --- |
| Opening section height | 2250 px | 2560 px | 2110 px |
| Intro copy begins | 900 px | 1024 px | 844 px |
| Opening graphic | 1440 × 900 WebGL2 canvas | 768 × 1024 WebGL2 canvas | 390 × 844 WebGL2 canvas |
| Chapter navigation | Six right-edge stops | Six right-edge stops | Compact menu, previous and next controls |
| Run’s document height | 44,335 px | 48,597 px | 27,968 px |

The comparatively long desktop story and shorter phone story share a 2.5-viewport opening. A fixed wrapper holds the canvas. The headings, navigation and purchase link are separate DOM elements. The probes detected bundled GSAP 3.14.2, split text and Lenis. Lenis reported wheel smoothing enabled, a wheel multiplier of 1 and a lerp of 0.1. Its touch synchronisation reported a lerp of 0.065 on the phone and 0.075 at the two wider sizes.

At 1440 px, the first 640 px wheel gesture moved the page to 59 px on the first sample, 113 px on the sample after a 100 ms wait and 640 px on the settled sample. These are observed positions in the capture environment. GPU rendering, page loading and frame timing vary by device.

The clean phone run used four equal 464 px touch drags. The first swipe exposed a growing light over the pouch, the second reached a white reading field, and the third brought the Japanese intro into view. The reverse swipe returned from 1856 px to 1392 px. Opening and closing the phone menu at that point preserved the scroll position. [Desktop and phone sequence](../output/v8-zeroz-study/motion-contact.jpg)

On desktop, the chapter stops became pointer-active deeper in the story. Selecting Product at 12,096 px moved through an intermediate field of images and landed on Chapter 4 at 26,680 px. This provides a second way to navigate the long scroll. [Chapter landing capture](../output/v8-zeroz-study/chapter-jump-settled-1440.jpg)

## Applying the study to TRAYN

- Keep the approved WHEY pack legible as the opening headline changes. Give the reader a continuous visual connection from pouch to serving and preparation.
- Use original typography, illustrative material, framing and movement for Belgian Chocolate. The reference’s green set, headline, camera path and shaders belong to its own campaign.
- Keep scroll progress reversible, with a stable reading position as soon as product facts enter. Native anchor links and a readable reduced-motion layout suit the shorter TRAYN story.
- Make the phone composition a separate layout. The reference changes scale and navigation on narrow screens. TRAYN can put the pouch and the buying action within reach and keep the nutritional information in normal page flow.

## Local evidence

The analysis run writes to [the local evidence folder](../output/v8-zeroz-study/). Each viewport has a `surface-*.json`, `motion-*.json`, `tokens-*.json` and `interaction-*.json`. Controlled forward/reverse runs have their own `continuity-*.json` and JPEG captures. The folder contains the Playwright capture scripts, the upstream probe bundle and the full teardown.

## Follow-up after the first V8 review

The first V8 used the upstream site-clone workflow in analysis mode. Its own implementation reduced the opening to a diagonal crossfade between a pouch and a chocolate photograph. Playwright recorded the pouch at zero opacity and the photograph at full opacity after just 792 px of desktop scrolling and 727 px on the emulated phone. The phone animation reached its final opacity at 0.57 viewport heights. This explains the abrupt switch observed during review. [First V8 desktop measurements](../output/v8-zeroz-revision/first-v8-desktop-poses.json) · [First V8 phone measurements](../output/v8-zeroz-revision/first-v8-phone-poses.json)

A second live study rebuilt the upstream probe bundle at `f01d396`, preloaded it before the production page scripts, and captured the same normalized scroll positions in Chrome at 1440 × 900 and 390 × 844. The runtime identified one full-screen WebGL2 canvas on each device. The table describes settled frames. The earlier wheel and touch sweeps record the movement between them. [Matched reference frames](../output/v8-zeroz-revision/opening-offsets.jpg) · [Desktop runtime](../output/v8-zeroz-revision/runtime-1440.json) · [Phone runtime](../output/v8-zeroz-revision/runtime-390.json)

| Scroll distance | Desktop reference | Phone reference |
| --- | --- | --- |
| Opening | The pouch and tablet float beneath the overhead light. The headline frames them. | The pouch takes up more of the opening, with copy above and below. |
| Half a viewport | The pouch stays fully recognizable. The headline is still present. | Light spreads outward from the pouch until it covers much of its face. The studio and lettering are visible at the edges. |
| One viewport | The headline recedes. A concentrated highlight sits on the package, which still has a clear silhouette. | The light fills the frame. The first passage begins to appear. |
| One and a half | A bright disc grows at the location of the pack. The overhead lamp, floor and green walls establish continuity. | The reading passage is legible in the white field. |
| Two and a half | The first passage sits inside the larger disc. The stage is still visible outside it. | The full intro passage is visible. |
| Three and a half | The next passage starts to rise through the same lit field. | Photographs begin to take the place of that field. |

The review calls for a longer hold on the TRAYN pouch on both device classes. The /zeroz frames show how to connect a product pose, a change of light and the arrival of text. The release point for the TRAYN pouch is a separate art-direction decision. Compare the actual pack visibility and movement at intermediate scroll distances as well as the first and last frames.

### The product returns later

The late product scene begins at 36,055 px on desktop and 21,599 px on the emulated phone in this run. A deeper wheel-driven pass let the GPU scene settle after entering it. A green sachet reappears above an outer carton in a sculptural studio. At 5% into that section, the product is small and the floor and plinth establish distance. At 25% and 50%, the foreground structure slides past and the carton fills more of the composition. Desktop copy stays alongside the object. On phone, the product is above the copy. A light opens again before the lifestyle photographs enter. This lets the product reappear in a new context and gives the visual journey a destination. [Product-return frames](../output/v8-zeroz-revision/pack-return.jpg) · [Measured desktop offsets](../output/v8-zeroz-revision/closing-1440.json) · [Measured phone offsets](../output/v8-zeroz-revision/closing-390.json)

The opening comparison used exact programmatic scroll offsets after load for repeatable framing. The product-return comparison used wheel input and at least 5.5 seconds of settling per frame on both viewport configurations. The original gesture captures document touch input separately. Chrome used device emulation and software WebGL. GPU render timing can vary, particularly when jumping over several chapters. The drivers, original JPEGs and upstream probe bundle are in the [follow-up evidence folder](../output/v8-zeroz-revision/).
