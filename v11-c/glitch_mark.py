"""The gLitCh Labs mark for the footer, redrawn as vector, with this page's red catching its upper right. Used by build-page.py.
The lattice (x, y, dot width, height with its tail) is measured from studio-dots.png in the gLitCh-Labs-Releases repository.
The little tails under the original dots are left out: at footer size they only blur the lattice."""
import math
DOTS = [(256, 16, 20, 36),
        (90, 86, 12, 27), (171, 85, 15, 29), (256, 82, 29, 43), (340, 84, 15, 28), (422, 85, 12, 24),
        (12, 167, 13, 25), (90, 169, 17, 30), (172, 166, 25, 35), (256, 164, 35, 45), (340, 166, 26, 38), (422, 167, 17, 28), (500, 167, 12, 12),
        (12, 256, 24, 35), (90, 256, 33, 40), (172, 256, 36, 42), (256, 256, 47, 54), (342, 256, 36, 45), (422, 256, 32, 41), (500, 256, 24, 33),
        (12, 343, 13, 24), (90, 343, 17, 27), (172, 343, 24, 31), (256, 344, 35, 42), (340, 343, 23, 33), (422, 343, 17, 20), (500, 343, 12, 12),
        (90, 422, 12, 23), (172, 423, 14, 24), (256, 422, 28, 34), (340, 423, 14, 21), (422, 423, 12, 15),
        (256, 492, 21, 23)]

def mark():
    dots = ''.join(f'<circle style="--d:{math.hypot(x - 256, y - 256) / 256:.2f}" cx="{x}" cy="{y}" r="{d * .62:.1f}"/>' for x, y, d, _ in DOTS)
    return ('<svg viewBox="-8 -8 528 528" aria-hidden="true"><defs><linearGradient id="gl-lit" gradientUnits="userSpaceOnUse" x1="90" y1="420" x2="430" y2="90">'
            f'<stop offset=".44" stop-color="#f5f4f0"/><stop offset=".7" stop-color="#f82030"/></linearGradient></defs><g fill="url(#gl-lit)">{dots}</g></svg>')
