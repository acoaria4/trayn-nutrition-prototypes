"""TRAYN slipstream, rendered. Run with Blender 4.2 or newer:

    blender -b -P slipstream_render.py                the two portrait shots for phones
    blender -b -P slipstream_render.py -- shot=hero    one shot by name: hero, buy, hero-tall, buy-tall
    blender -b -P slipstream_render.py -- test         one small frame per shot, to check the setup

Frames go to ../public/assets/film, each shot in its own folder.
The site picks them up by itself. Finished frames are skipped, so an interrupted render can be restarted.
"""
import bpy, json, math, os, sys, shutil, time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
TEST = 'test' in ARGS
OUT = next((a[4:] for a in ARGS if a.startswith('out=')), os.path.join(HERE, '..', 'public', 'assets', 'film'))
ONLY = next((a[5:] for a in ARGS if a.startswith('shot=')), None)
FRAME = next((int(a[6:]) for a in ARGS if a.startswith('frame=')), None)
WIDE, TALL = (2400, 1080), (720, 1560)  # 20:9 covers ultrawide windows, 6:13 covers phones
FPS = 30
# pose: x, y, z, rx, ry, rz, size, gap. Same camera and units as src/stage.js.
SHOTS = {
    'hero': dict(size=WIDE, frames=96, attack=26, a=(0.16 * 4.2, 0.7, -2.4, .04, -.10, -.04, 6.0, .6), b=(0.16 * 4.2, 1.5, -2.4, .10, .22, -.22, 6.6, .75)),
    'buy': dict(size=WIDE, frames=60, attack=22, a=(1.3, .4, -2.2, .04, -.26, -.06, 4.3, .8), b=(1.3, .8, -2.2, .04, .06, .06, 4.4, .9)),
    'hero-tall': dict(size=TALL, frames=56, attack=22, a=(.2, .78, -2.4, .04, -.10, .02, 3.6, .6), b=(.2, 1.25, -2.4, .10, .2, -.10, 3.9, .75)),
    'buy-tall': dict(size=TALL, frames=30, attack=0, a=(-.05, 1.62, -2.2, .04, -.24, .10, 3.0, .8), b=(-.05, 1.9, -2.2, .04, .06, .2, 3.1, .9)),
}
TRACE = json.load(open(os.path.join(HERE, 'blades.json')))
KNOT = np.array([(390 - 427.5) / 666, (666 - 1032) / 666])
ROWS = 150


def table(pts):
    p = np.array(pts, float); n = len(p) - 1
    x = np.minimum(np.linspace(0, 1, 801), .999999) * n; k = x.astype(int); f = (x - k)[:, None]
    g = lambda j: p[np.clip(j, 0, n)]
    a, b, c, d = g(k - 1), g(k), g(k + 1), g(k + 2)
    v = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
    v = np.stack([(v[:, 0] - 427.5) / 666, (666 - v[:, 1]) / 666], 1)
    # The outline was traced by hand: relax it so reflections run clean, with both tips pinned.
    line = v[:1] + (v[-1:] - v[:1]) * np.linspace(0, 1, len(v))[:, None]; q = v - line
    q = np.concatenate([-q[1:121][::-1], q, -q[-121:-1][::-1]]); k = np.exp(-(np.arange(-120, 121) / 42.) ** 2 / 2); k /= k.sum()
    return line + np.stack([np.convolve(q[:, c], k, 'same')[120:-120] for c in (0, 1)], 1)


def sample(t, u):
    x = np.clip(u, 0, 1) * (len(t) - 1); i = np.minimum(x.astype(int), len(t) - 2); f = (x - i)[:, None]
    return t[i] * (1 - f) + t[i + 1] * f


BL = [dict(b, A=table(b['a']), B=table(b['b']), n=i) for i, b in enumerate(TRACE)]


def place(p, z, tm, gap, whip):
    d2 = p - KNOT; far = (d2 ** 2).sum(1); d = np.sqrt(far)
    a = np.sin(d * 3.1 - tm * 2.2 + z * 9) * .02 * d + whip * far * .16
    c, s = np.cos(a), np.sin(a)
    x = KNOT[0] + d2[:, 0] * c - d2[:, 1] * s; y = KNOT[1] + d2[:, 0] * s + d2[:, 1] * c
    return np.stack([x, y, z * gap + np.sin(d * 2.3 - tm * 1.7) * .035 * d], 1)


# cross-section: front edge, bevel, ridge, bevel, back edge, then the underside
SECT = [(0, 0), (.035, .30), (None, 1), (.965, .30), (1, 0), (None, -.35)]


def verts(b, tm, draw, gap, whip):
    g = min(1, max(0, draw * 1.7 - b['n'] * .055)); grow = 1 - (1 - g) ** 4
    u = np.linspace(0, 1, ROWS + 1); A, B = sample(b['A'], u * max(grow, .002)), sample(b['B'], u * max(grow, .002))
    if grow < 1:
        s = (1 - np.maximum(0, (u - .7) / .3) ** 2)[:, None]; m = (A + B) / 2; A = m + (A - m) * s; B = m + (B - m) * s
    w = np.linalg.norm(A - B, axis=1); rows = []
    for v, h in SECT:
        v = b['ridge'] if v is None else v
        rows.append(place(A + (B - A) * v, b['layer'] + h * w * .2 / max(gap, .3), tm, gap, whip))
    return np.stack(rows, 1).reshape(-1, 3)


def material(name, red):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'UV'; sep = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0], sep.inputs[0])
    ramp = N.new('ShaderNodeValToRGB'); L.new(sep.outputs[1], ramp.inputs[0]); e = ramp.color_ramp.elements
    stops = [(0, (.94, .012, .022)), (.24, (.62, .004, .012)), (.36, (.12, .0, .003)), (.62, (.42, .002, .008)), (1, (.94, .012, .022))] if red else [(0, (.70, .71, .73)), (.4, (.30, .31, .33)), (1, (.62, .63, .65))]
    e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1); e[1].position, e[1].color = stops[-1][0], (*stops[-1][1], 1)
    for q, c in stops[1:-1]:
        x = e.new(q); x.color = (*c, 1)
    # brushed grain, stretched along the blade
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (4, 120, 1); L.new(uv.outputs[0], mp.inputs[0])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1; nz.inputs['Detail'].default_value = 3; L.new(mp.outputs[0], nz.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .14 if red else .1; mr.inputs['To Max'].default_value = .36 if red else .5; L.new(nz.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], p.inputs['Roughness'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .09 if red else .22; bp.inputs['Distance'].default_value = .004; L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], p.inputs['Normal'])
    L.new(ramp.outputs[0], p.inputs['Base Color']); p.inputs['Metallic'].default_value = .82 if red else 1
    tg = N.new('ShaderNodeTangent'); tg.direction_type = 'UV_MAP'; tg.uv_map = 'UV'; L.new(tg.outputs[0], p.inputs['Tangent'])
    p.inputs['Anisotropic'].default_value = .65; p.inputs['Coat Weight'].default_value = .35 if red else .1; p.inputs['Coat Roughness'].default_value = .06
    return m


def light(name, loc, size, power, color=(1, 1, 1), at=(0, 0, 0)):
    from mathutils import Vector
    d = bpy.data.lights.new(name, 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = power; d.color = color
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    r = sc.render; r.engine = 'CYCLES'; r.resolution_percentage = 40 if TEST else 100
    r.film_transparent = True; r.fps = FPS; r.use_motion_blur = True; r.motion_blur_shutter = .55
    r.image_settings.file_format = 'WEBP'; r.image_settings.color_mode = 'RGBA'; r.image_settings.quality = 80
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    c = sc.cycles; c.samples = 24 if TEST else 128; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True
    c.max_bounces = 6; c.sample_clamp_indirect = 6; r.use_persistent_data = True
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
            try: pr.compute_device_type = kind
            except TypeError: continue
            (getattr(pr, 'refresh_devices', None) or pr.get_devices)(); on = [d for d in pr.devices if d.type == kind]
            if on:
                for d in pr.devices: d.use = d.type == kind
                c.device = 'GPU'; print('Rendering on', kind, [d.name for d in on]); break
        else: print('No supported GPU found, rendering on CPU (slow)')
    except Exception as e: print('GPU setup skipped:', e)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera = cam
    cam.location = (0, 0, 10); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(28)
    # Room: near black with a soft horizon, so metal always has something to reflect.
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[1], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0])
    e = rp.color_ramp.elements; e[0].position, e[0].color = .12, (.006, .006, .008, 1); e[1].position, e[1].color = .95, (.20, .20, .22, 1)
    light('key', (-5, 7, 5), (6, 2.2), 900); light('strip', (7.5, 2, 4), (.7, 10), 900); light('front', (-1, 1.5, 9.5), (9, .5), 150, at=(1, 0, -2))
    light('top', (2, 8, -1), (14, 1.2), 620); light('low', (-2, -6, 4), (9, .8), 420, (1, .42, .38)); light('back', (4, 1, -9), (9, 5), 380, (1, .3, .28))
    return sc


def build(sc, shot):
    old = bpy.data.objects.get('slip')
    if old: bpy.data.objects.remove(old, do_unlink=True)
    n, attack = shot['frames'], shot['attack']; S = len(SECT); faces, uvs, mats = [], [], []; base = 0
    order = [0, 1, 2, 3, 4, 5]; vof = lambda b: [0, .035, b['ridge'], .965, 1, b['ridge']]
    for b in BL:
        V = vof(b)
        for i in range(ROWS):
            for j in range(S):
                k = (j + 1) % S; q = [base + i * S + order[j], base + (i + 1) * S + order[j], base + (i + 1) * S + order[k], base + i * S + order[k]]
                faces.append(q); u0, u1 = i / ROWS, (i + 1) / ROWS; vk = V[k] if k else 0
                uvs += [(u0, V[j]), (u1, V[j]), (u1, vk), (u0, vk)]; mats.append(0 if b['tone'] else 1)
        base += (ROWS + 1) * S

    def coords(f):
        t = f / FPS; e = (f - attack) / max(1, n - attack); draw = 1 if not attack else min(1, max(0, (f + 1) / attack))
        gap = shot['a'][7] + (shot['b'][7] - shot['a'][7]) * max(0, e)
        whip = .28 * math.exp(-max(0, f - attack * .55) / 7) * math.cos((f - attack * .55) * .5) if attack else 0
        return np.concatenate([verts(b, t, draw, gap, whip) for b in BL])
    me = bpy.data.meshes.new('slip'); me.from_pydata(coords(0).tolist(), [], faces); me.materials.append(bpy.data.materials.get('red') or material('red', True)); me.materials.append(bpy.data.materials.get('steel') or material('steel', False))
    me.polygons.foreach_set('material_index', mats); l = me.uv_layers.new(name='UV'); l.data.foreach_set('uv', np.array(uvs, 'f').ravel())
    # Smooth along the blade, hard at the ridge and cutting edges.
    me.polygons.foreach_set('use_smooth', [True] * len(faces)); me.update()
    hard = me.attributes.new('sharp_edge', 'BOOLEAN', 'EDGE') if 'sharp_edge' not in me.attributes else me.attributes['sharp_edge']
    ev = np.zeros(len(me.edges) * 2, 'i'); me.edges.foreach_get('vertices', ev); ev = ev.reshape(-1, 2)
    hard.data.foreach_set('value', ((ev[:, 0] % S) == (ev[:, 1] % S)))
    ob = bpy.data.objects.new('slip', me); bpy.context.collection.objects.link(ob)
    # One shape key every other frame: gives Cycles true deformation blur.
    ob.shape_key_add(name='b'); ks = list(range(-2, n + 3, 1 if attack else 3)); step = ks[1] - ks[0]
    if attack: ks = [k for k in ks if k <= attack + 14 or (k - attack) % 3 == 0]
    for i, f in enumerate(ks):
        kb = ob.shape_key_add(name=str(f)); kb.data.foreach_set('co', coords(f).astype('f').ravel())
        for g, v in ((ks[i - 1] if i else f - 1, 0), (f, 1), (ks[i + 1] if i + 1 < len(ks) else f + 1, 0)):
            kb.value = v; kb.keyframe_insert('value', frame=g)
    act = me.shape_keys.animation_data.action
    try: curves = act.layers[0].strips[0].channelbags[0].fcurves
    except Exception: curves = act.fcurves
    for c in curves:
        for p in c.keyframe_points: p.interpolation = 'LINEAR'
    a, b = shot['a'], shot['b']; ob.rotation_mode = 'XYZ'
    for f in range(-2, n + 3):
        e = min(1, max(0, f / (n - 1))); e = e * e * (3 - 2 * e) * .6 + e * .4; q = [x + (y - x) * e for x, y in zip(a, b)]
        ob.location = q[:3]; ob.rotation_euler = q[3:6]; ob.scale = [q[6]] * 3
        for path in ('location', 'rotation_euler', 'scale'): ob.keyframe_insert(path, frame=f)


def main():
    sc = setup(); done = {}
    for name, shot in SHOTS.items():
        if name != ONLY if ONLY else shot['size'] == WIDE and not TEST: continue
        sc.render.resolution_x, sc.render.resolution_y = shot['size']
        folder = os.path.abspath(os.path.join(OUT, name)); os.makedirs(folder, exist_ok=True); build(sc, shot)
        fs = [FRAME] if FRAME is not None else [min(shot['frames'] - 1, shot['attack'] + 14)] if TEST else range(shot['frames'])
        for f in fs:
            path = os.path.join(folder, f'{f:03d}.webp')
            if os.path.exists(path) and os.path.getsize(path) > 500 and not TEST: continue
            t = time.time(); sc.frame_set(f); sc.render.filepath = path; bpy.ops.render.render(write_still=True); print(f'{name} {f + 1}/{shot["frames"]}  {time.time() - t:.1f}s', flush=True)
        done[name] = shot['frames']
    if TEST or FRAME is not None: return
    p = os.path.join(OUT, 'manifest.json'); m = json.load(open(p)) if os.path.exists(p) else {}
    for k in done: v = SHOTS[k]; m[k] = dict(width=v['size'][0], height=v['size'][1], frames=v['frames'], attack=v['attack'])
    json.dump(m, open(p, 'w'))

main()
