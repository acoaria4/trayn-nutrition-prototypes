"""Turns the render masters in output/v11-cocoa into the files the site loads. Needs Pillow.
   python cocoa_encode.py [wide] [tall]"""
import json, pathlib, shutil, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
here = pathlib.Path(__file__).resolve().parent; src = here.parents[1] / 'output' / 'v11-cocoa'; out = here.parent / 'assets' / 'cocoa'
# size, quality, alpha quality, keep every n-th frame (phones get half as many)
SETTINGS = {'wide': ((1600, 900), 46, 25, 1), 'tall': ((720, 1280), 48, 28, 2)}
def encode(job):
    a, b, size, q, aq = job; im = Image.open(a).convert('RGBA')
    if im.size != size: im = im.resize(size, Image.LANCZOS)
    im.save(b, quality=q, alpha_quality=aq, method=6); return b.stat().st_size
for shot in sys.argv[1:] or SETTINGS:
    size, q, aq, step = SETTINGS[shot]; film = json.loads((src / shot / 'film.json').read_text()); (out / shot).mkdir(parents=True, exist_ok=True)
    keep = list(range(0, film['frames'], step));
    if keep[-1] != film['frames'] - 1: keep.append(film['frames'] - 1)
    with ThreadPoolExecutor(8) as pool: total = sum(pool.map(encode, [(src / shot / f'{f:03d}.webp', out / shot / f'{i:03d}.webp', size, q, aq) for i, f in enumerate(keep)]))
    (out / shot / 'film.json').write_text(json.dumps({'width': size[0], 'height': size[1], 'at': [round(f / (film['frames'] - 1), 4) for f in keep], 'peak': [film['peak'][f] for f in keep]}))
    print(shot, len(keep), 'frames', total // 1024, 'KB')
