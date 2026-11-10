# Articulated A — local flame geometry

8 November 2026. The user found the background transitions effective but the flame itself still parked. This revision changes the rendered flame's geometry. It remains local; nothing was synchronized to Sites, assembled into a public collection, deployed, rolled back in production or changed in Shopify.

## Shape and section movement

The full original A image now sits on a 24×16-cell GPU mesh with 425 vertices and 2,304 indices. Its source UVs remain unchanged. Linked lower-body and upper-arc hinges move the artwork in physical 3:2 source space, retaining its dark-red bulk and forked edges. The entire connector at source x≤.28 remains pinned; the package image still uses its ordinary uniform transform.

The upper arc makes a substantial inward/downward sweep through the scoop passage, then opens at mix. The rig's measured flavour-to-scoop upper-tip sweep is approximately 127 pixels for a 500-pixel artwork, with approximately 28 pixels of broad-belly movement across flavour and mix. Delayed, irregular ignition pulses add movement at a fixed scroll position: at 210-pixel artwork width, the measured tip excursion is 20.65 pixels, belly 10.51 pixels and outer bend 21.13 pixels. These are shape movements, separate from colour flicker.

Sparse fragments sampled from A's own upper forks shed from the moving front and fade while drifting left/up. The source stamp is cached and feathered once. Fragment drawing checks the current copy area with a size margin; it does not erase rectangular areas from the main flame. The phone scoop composition was lowered slightly to retain space below the label link.

## Reveal, closing and palette

The approved opening continues to draw the original image with zero shape energy through progress .255. Closing masks the fire in source coordinates before geometry articulation, so retraction follows the flame's own arc. The background masks retain their existing curved treatment and use the rig's scroll-derived leading position after the opening.

The page red stays `#e50914`. The original A PNG remains byte-identical, SHA-256 `f70166ae9b416c645b5672b205bf654c5098adea382bf00b60d6a5bbdd3ccdd7`. No new raster or replacement flame atlas was introduced. This is a graphic articulation of A, not a volumetric fire simulation.

## Geometry, resources and verification

- All 42 tests pass across the camera route, 2D fallback, mesh material, shape rig and layered illustrations. Tests cover the pinned connector, zero-energy identity, separate scoop/mix outlines, deterministic ignition, reverse poses, width retention, source retraction, GPU failure/disposal, bounded allocations, preparation timing and semantic cleanup.
- Perpendicular core-thickness sampling retains at least 94.6% across the tested section/clock poses. All 136 mesh cells containing source alpha greater than two have positive occupied triangles across the 427 sampled poses. Entirely transparent proximal UV cells can fold during a large hinge; the fragment shader discards those pixels so they cannot erase visible fire. This is an occupied-artwork check, rather than a claim that all empty canvas space stays unfolded.
- Original texture and static UV/index buffers upload once. Each active frame uploads 3,400 position bytes and uses one indexed draw. The padded GPU plane remains capped at 900×600 desktop / 640×427 phone. The existing approximately 3MP visible-canvas cap remains; the small detached-fork stamp adds one cached 256-pixel-wide image.
- Build passed: 23 output files, 11 byte-identical copied assets, 38 local references and 22 valid in-page links. Four exact printed tables, complete retail disclosures and three approved product gallery hashes remain verified.
- Actual browser review confirmed compiled articulated geometry at desktop scoop and mix, a distinct hooked scoop outline, phone copy clearance, and phone closing retraction near progress .98005. No horizontal overflow appeared in those reviewed states. The temporary viewport override was reset for the compact local review.

Physical devices, Safari, sustained FPS and the cause of earlier application/system crashes have not been established by this work. The 2D fallback retains the original artwork when the optional mesh renderer is unavailable.

## Captures and history

- [Hooked scoop posture on desktop](qa/articulated-a/scoop-final-desktop.jpg)
- [Reopened mix posture on desktop](qa/articulated-a/mix-final-desktop.jpg)
- [Phone scoop with copy clearance](qa/articulated-a/scoop-final-phone.jpg)
- [Phone closing retraction](qa/articulated-a/closing-retraction-phone.jpg)

The earlier surface-motion version is preserved as a complete static output and its records in `output/v5-a-before-shape-20261108/`. The independent proofs and prior versions remain preserved. Explicit approval of a concrete result is still required before publication.
