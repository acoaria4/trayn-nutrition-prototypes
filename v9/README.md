# V9 · One scoop, one continuous take

**Local interactive proof · 2 December 2026 · TRAYN Belgian Chocolate WHEY**

[Open the V9 preview](http://127.0.0.1:4189/v9/) · [Desktop recording](../output/v8-review/desktop-loop.mp4) · [Portrait recording](../output/v8-review/portrait-loop.mp4)

## Current build

The local preview runs one closed, reversible camera move through a shared 3D set. Scroll, swipe or use the arrow keys to travel. Drag the small progress control to inspect a particular instant. At the heaped scoop, “Read nutrition facts” opens the original label reader. “Product details” opens the finite reading view and returns to the same point in the take.

The retail pack face is the approved image. The scoop and glass were authored in Blender. The powder heap, individual falling grains and liquid ripple are illustrations sampled from scroll position. The HTML reading view uses stills from this same set. The runtime assets are all under this folder and the first proof used zero paid generation credits. [Editable props](assets/preparation-props.blend) · [Browser model](assets/preparation-props.glb) · [Camera](world.js) · [Material animation](props.js)

To restart the preview from the repository root, run `node v9/preview.mjs`. The page can also be served from any static HTTP host at its own folder path. Opening the HTML directly from disk gives the finite product details.

Chromium checks covered 1440 × 900 desktop and 390 × 844 emulated touch, two laps in each direction, a 9 px movement and its reversal, a held mid-pour frame, faster swipes, keyboard controls, opening and closing the label at the same position, reduced motion, disabled JavaScript and WebGL context loss. Holding the pour produced identical frames 450 ms apart at both sizes. Touch was emulated on the desktop GPU. [Interaction results](../output/v8-review/motion.json) · [Touch fling and transfer measurement](../output/v8-review/fling.json)

## Original direction

Put the retail pouch, a heaped scoop and a glass on one studio table. Start close enough to recognize the pouch. Travel past its shoulder until the powder looks like a landscape. Pull back just enough to discover that the landscape fits inside one scoop. Follow the pour into the glass. As the camera comes around the rim, the pouch comes back into view and the next lap begins. Someone who wants the product can shop or read the label at any point.

The first build should be a local, reversible camera study with simple geometry. We have the pack art, a usable pouch shape, Three.js and Blender. The two things worth proving first are whether the scoop-to-glass passage feels physical and whether the return to the pouch is invisible. The [resource and production brief](PRODUCTION.md) lists the files, new models, optional photography and Codex skills.

## What makes Pioneer flow

I revisited the live desktop experience at 1280 × 720. The earlier site-clone study also captured desktop, tablet and emulated portrait touch. Its measurements found one full-viewport WebGL canvas, Three.js and zero video elements in the sampled states. Resn describes a real-time journey from seed to crop and back to seed. The team began with one drawing of a plant on a long scrolling strip of paper. For V9, draw the whole route before commissioning a single shot. [Live experience](https://cornrevolution.resn.global/) · [Resn’s project film](https://vimeo.com/376927275) · [Creators’ interview](https://www.commarts.com/project/32502/pioneer-corn-revolution) · [Earlier measurements and captures](../v7/TEARDOWN.md)

| What I could see | What to carry into WHEY |
| --- | --- |
| On the way into Science, the green cob is still visible above an oblique edge as the gold helix rises underneath. Then the lower ends of the helix give way to individual lights while the headline is still readable. Motion happens **between** the composed views. | Let the pouch shoulder briefly occlude the scoop. Keep a ridge of powder in frame as the bowl appears around it. A visitor who stops halfway should be able to see where they came from and where they are going. |
| The individual seeds, tall plant and overhead trial plots give the eye very different scales to read. Foreground edges are distinct against soft backgrounds. A short caption and an optional detail control leave room for the subject. The prior captures include the field views. | Change scale from foil seam to powder grain to the whole serving. Keep one sharp edge in each view. Reserve quiet space for one fact. Open full nutrition and ingredients in the existing label reader. |
| In Result, a single kernel sits against warm light. Scrolling takes it up and out of view, brings in the closing links, then carries the visitor back to the green opening cob. I crossed that boundary with ordinary scrolling. | Keep the shop action available while the glass and pack share the frame. The same pouch, light and camera movement carry through the join. Continuing forward starts the next lap. |

Pioneer has legible resting compositions. V9 can give the visitor that reading time by slowing the apparent camera travel beside a subject. **Any point along the route should also be a valid place to stop.** The precise easing inside Pioneer remains unmeasured. The retained phone sweep covers the opening and Science. Full-loop phone behavior is a V9 test to perform. [Reference developer’s visual study](https://bendudson.dev/projects/pioneer-corn-revolutionized) · [Touch study](../output/playwright/v7-pioneer/phone-sheet.jpg)

## Why V7 feels like slides

V7 collects wheel movement until it reaches **35 normalized pixels**, then selects the next chapter. On touch it waits for the finger to lift. A clock then runs the adjacent transition for **780 ms**. During that move a snapshot of the outgoing canvas wipes away, and the scoop and glass are crops of the same flat preparation illustration. At the last chapter, forward scrolling stops. The replay button selects index zero and the animation travels back through the indices. [Input and transition code](../v7/story.js) · [Canvas composition](../v7/material.js) · [Scene artwork](../v7/index.html)

In a fresh 1440 × 900 Chromium check, a 10 px wheel input left the pouch selected. An isolated 55 px input selected flavour and the transition finished unaided. Another 400 px at the closing pouch left the visitor there. V9 needs new input handling **and** new intermediate views. Increasing the transition duration would give the visitor exactly the same five destinations.

## The proposed WHEY route

These percentages describe one lap for the storyboard. They are camera marks for the team, never stops imposed on the visitor.

| Travel | What the visitor sees | What carries across the boundary |
| --- | --- | --- |
| 0–18% · Pouch | The black pack fills the right half of a graphite studio frame. Its silver WHEY lettering and Belgian Chocolate line are readable. A shallow sideways move follows the red sweep toward the shoulder. | The foil edge passes close to the lens. Warm powder is already visible beyond it. Leave the printed artwork before the front image runs out of resolution. |
| 18–38% · Flavour | Raking light catches a few coarse clumps among finer cocoa-coloured grains. The camera skims one ridge. “Belgian Chocolate” can occupy the dark space beyond the crest. | As the camera widens, a narrow ellipse under the ridge resolves into the lip of the scoop. The same mound stays in view through the discovery. |
| 38–58% · Serving | The whole heaped scoop and its handle come into proportion. Give the visitor time to read “23 g protein (dry basis) per approximately 33 g serving.” The glass enters below before the scoop tips. | The scoop rotates around the handle. A few clumps break off the heap, cross the rim and establish where the rest of the pour will go. |
| 58–80% · Preparation | Follow those grains down to the surface. One shallow ripple spreads from the point of impact. The glass wall and rim make the scale clear. The preparation direction specifies 200 ml cold water or milk, followed by stirring or shaking. | Travel beside the rim as the ripple settles. The silver lettering of the pouch comes into focus beyond the glass. All preparation imagery is illustrative. |
| 80–100% · Return | The glass and pouch share a retail still life. Show 500 g, 15 servings and the shop action. A lateral move lets the pouch shoulder conceal the glass and the empty scoop. | The camera passes through the opening pose with the same speed, direction, focus and light. Reset the pour while those props are fully occluded so reversing here also works. |

**Art direction.** Preserve the highlights already photographed on the pack. Use a broad soft key for the scoop and a narrow reflected strip along the glass so both read against charcoal. Give foil a fine crease, powder a matte broken silhouette, and liquid a broad, quiet reflection. Let scarlet come principally from the printed sweep. The drama should come from the change in scale and surface. At the instant the first grain crosses the glass rim, the scoop lip, grain and liquid surface should all be legible together.

**Portrait and motion preferences.** In portrait, place the mound and scoop in the upper field, bring the glass up from below and keep preparation copy in a stable lower band. Widen the return pose enough to see both objects. With reduced motion, WebGL failure, or “Read product details,” use a finite HTML reading path with composed stills, the label reader and the purchase link.

## What the first build must show

1. With captions hidden, follow a single landmark through the foil-to-powder passage, the mound-to-scoop reveal, and the scoop-to-glass pour. Each transition must read at half speed.
2. Move 5–20 px, stop with grains suspended over the rim, then reverse. The camera and pour must respond to displacement, including while a finger is still down. The position should remain there once input and brief damping settle.
3. Scroll through two laps forward and two backward without clicking replay. Inspect the seam once with motion slowed and once at normal speed. The pouch edge, lighting, camera velocity and heading must carry across it. There should be no reset flash or long rewind.
4. Repeat on desktop and portrait touch. Check a fast fling, the label dialog and return to the same position, keyboard access to Shop, and the finite reading path. Capture the transitions in motion as well as the composed frames.

The first review deliverable is the interactive loop plus a desktop and portrait recording. The resource brief identifies which materials deserve a finished lighting pass after that proof.
