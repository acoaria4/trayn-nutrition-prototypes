# V5 proof: fire-flow material

- File: `fire-flow-material.png`
- Created: 7 November 2026 with built-in imagegen, one initial generation. No CLI/API fallback, edits, raster processing, resizing or alpha conversion.
- Original: `C:/Users/Diwakar Mohan/.codex/generated_images/01a1b464-598d-7303-abd0-cae0ebf09c7c/exec-82b4bf9a-21b6-44bd-9814-247c9594da43.png`, copied unchanged into this project.
- Prompt: [fire-flow-material-prompt.md](fire-flow-material-prompt.md).
- PNG, 1536 × 1024, 8-bit RGBA; 1,720,950 bytes.
- SHA-256: `f7a7578051151b5884d3aea8645473cd57a15a92e980f0dcabc7916f93ed3311`.

This is an abstract fiery campaign material for a live deforming surface, not a depiction of the product burning, an ingredient, or a product property. No actual packaging, brand mark or text was generated. It is a straight horizontal energy texture intended to be curved and revealed by the renderer.

Visual inspection: saturated scarlet/deep crimson body, irregular forked tongues and filament detail flowing left to right, one very fine steel-silver trace. No fabric folds, broad silver stripe, orange/yellow/pink or large white core. Some red plasma atmosphere surrounds the dense core; the supplied alpha should remain intact, and the renderer may control material opacity normally.

Read-only alpha inspection using Pillow: minimum 0, maximum 254; 970,536 fully transparent pixels; 476,930 pixels above alpha 10, 394,926 at or above 128, and 327,605 at or above 240. Rows 64, 128 and 900 have maximum alpha 1, so their faint residual is recorded rather than claiming perfectly empty margins. Canvas bounds contain a few 1/255 pixels. Left/right stream edges intentionally meet the canvas for longitudinal texture mapping. No opaque background or checkerboard is baked in.
