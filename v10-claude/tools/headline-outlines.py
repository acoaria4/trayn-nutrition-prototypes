# Builds src/type.json from the brand face. Run from v10-claude: python tools/headline-outlines.py
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
import json
f = TTFont('public/assets/fonts/barlow-800.woff2'); gs = f.getGlyphSet(); cm = f.getBestCmap(); upm = f['head'].unitsPerEm
TRACK = -0.03
def outline(word):
    x = 0; out = []
    for ch in word:
        n = cm[ord(ch)]; pen = DecomposingRecordingPen(gs); gs[n].draw(pen); cs = []; cur = None
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]; cs.append(cur)
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                on = cur[-1]; offs = a[:-1]; end = a[-1]
                for i, c in enumerate(offs):
                    e = end if i == len(offs) - 1 else ((c[0] + offs[i+1][0]) / 2, (c[1] + offs[i+1][1]) / 2)
                    for t in (.17, .33, .5, .67, .83, 1): cur.append(((1-t)**2*on[0] + 2*t*(1-t)*c[0] + t*t*e[0], (1-t)**2*on[1] + 2*t*(1-t)*c[1] + t*t*e[1]))
                    on = e
            elif op == 'curveTo': raise SystemExit('cubic outlines not expected')
        for c in cs:
            if abs(c[0][0]-c[-1][0]) + abs(c[0][1]-c[-1][1]) > .01: c.append(c[0])
        out.append([[(round((px + x) / upm, 4), round(py / upm, 4)) for px, py in c] for c in cs]); x += f['hmtx'][n][0] + TRACK * upm
    return {'w': [round(x / upm, 4)], 'g': [out]}
d = {'fuel': outline('FUEL YOUR'), 'potential': outline('POTENTIAL.')}
print({k: v['w'] for k, v in d.items()}, 'ascent', f['hhea'].ascent / upm, 'descent', f['hhea'].descent / upm)
json.dump(d, open('src/type.json', 'w'), separators=(',', ':'))
