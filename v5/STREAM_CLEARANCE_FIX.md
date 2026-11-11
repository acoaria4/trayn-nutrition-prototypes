# Scoop stream cutout correction — 7 November 2026

The owner supplied a screenshot of a rectangular gap in the stream beside the scoop note. The entire `.scoop-copy` bounding rectangle had been sent to the shader/SVG alpha masks. That protection erased part of the artwork rather than giving the stream a clear route. Browser reproduction also found the bottom of the scoop loop behind the navigation mask.

## Correction

- Resolve a shared sampled centreline and local width before rendering. The stream bends below measured text boxes and above the navigation boundary. It tapers when the available corridor is narrow, preserving a visible core.
- Use the local width for clearance, so a thin tip can continue upward through the right gutter. Preserve the first source/tangent samples unchanged.
- Blend obstacle weights with the scene reveals. Do not switch route constraints abruptly when accessibility chapter selection changes.
- WebGL mesh, SVG outline and reveal tip use the same adjusted samples. Hard alpha protection now applies only to the navigation boundary; it no longer cuts a hole through a copy rectangle.
- Draw illustration captions as a small decorative foreground text layer, while keeping the original accessible caption. The flame no longer obscures the preparation label.
- Override inherited phone `display:contents` styles for mix/closing copy, allowing their bounds and positioning to work correctly. Remove the inherited pale background from the live navigation bar on red.

## Verification

All 15 geometry tests passed: eight existing handoff/reversal/registration tests and seven clearance regressions. Dense triangles were checked against both the screenshot-sized text corridor and the measured 1280×720 scoop copy/facts rectangles, with no intersections. The build passed with 20 files, 12 assets, 29 local references, 21 in-page links, four exact printed tables and the approved gallery hashes.

Browser automation was available for this correction. The live defect was reproduced at 1280×720, then the local correction was visually inspected at the scoop stop and during reverse travel. Phone 390×845 scoop, mix, Milk selection and closing were inspected, without page overflow on the checked scenes. The mix copy returned a real 314×393 px box at its intended position after the inherited-style correction. No browser warning or error entries were observed.

Direct, unedited browser captures:

- [Corrected desktop scoop](qa/mask-fix/scoop-1280.jpg)
- [Phone scoop](qa/mask-fix/scoop-phone.jpg)
- [Phone mix with Milk selected](qa/mask-fix/mix-phone.jpg)
- [Phone closing](qa/mask-fix/closing-phone.jpg)

The closing capture shows the top of its ordinary-flow section; the pouch continues below the viewport. No physical-phone or Safari performance claim is made. WebGL was exercised in the browser; SVG uses the same geometry and was checked in source/tests. All 181 protected collection files, including the isolated proof, remain byte-identical. Product facts, package artwork and bold red are unchanged.

Native publication identifiers are recorded in README.md after deployment.
