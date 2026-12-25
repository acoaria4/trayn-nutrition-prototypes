"""The cocoa pour for V11, path traced in Cycles. Blender 4.2 or newer.

    blender -b -P cocoa_render.py -- shot=wide        (1600 x 900)
    blender -b -P cocoa_render.py -- shot=tall        (810 x 1440, phones)

Options: frames=60   only=0,30,59   scale=50 (percent)   samples=32   out=folder   part=0/2 (render every other frame)
Finished frames are skipped, so a run can be stopped and restarted.
Powder falls on one spot; the heap under it grows by volume, so its height follows the cube root of time.
"""
import bpy, json, math, os, sys, time
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as wcv

HERE = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda k, d: next((type(d)(a[len(k) + 1:]) for a in ARGS if a.startswith(k + '=')), d)
SHOT = opt('shot', 'wide'); FRAMES = opt('frames', 60); SCALE = opt('scale', 100); SAMPLES = opt('samples', 96)
OUT = os.path.abspath(opt('out', os.path.join(HERE, '..', '..', 'output', 'v11-cocoa', SHOT))); TALL = SHOT == 'tall'
only = opt('only', ''); part, parts = map(int, opt('part', '0/1').split('/'))
TODO = [int(x) for x in only.split(',')] if only else [f for f in range(FRAMES) if f % parts == part]
rng = np.random.default_rng(11)
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t


def soft(a, s):
    fy = np.fft.fftfreq(a.shape[0])[:, None]; fx = np.fft.rfftfreq(a.shape[1])[None]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)), a.shape).astype('f4')


def noise(s):
    a = soft(rng.standard_normal((NY, NX)), s); return a / a.std()


def clumps(n, rmin, rmax, pw):
    h = np.zeros((NY, NX), 'f4'); r = rmin * (rmax / rmin) ** (rng.random(n) ** pw)
    for y, x, q in zip(rng.integers(0, NY, n), rng.integers(0, NX, n), r):
        k = int(q * 1.4) + 2; y0, y1, x0, x1 = max(0, y - k), min(NY, y + k), max(0, x - k), min(NX, x + k)
        Y, X = np.ogrid[y0 - y:y1 - y, x0 - x:x1 - x]; b = 1 + .35 * math.sin(q * 9 + x)
        h[y0:y1, x0:x1] = np.maximum(h[y0:y1, x0:x1], q * np.sqrt(np.clip(1 - ((X * b) ** 2 + (Y / b) ** 2) / (q * q), 0, 1)) * .8)
    return h


# ---- the surface -----------------------------------------------------------------------------
NX, NY = 2700, 2000; X0, X1, Y0, Y1 = -4.6, 4.4, -3.3, 3.4
gx = np.linspace(X0, X1, NX, dtype='f4'); gy = np.linspace(Y0, Y1, NY, dtype='f4'); X, Y = np.meshgrid(gx, gy); PX = (X1 - X0) / NX
R = np.hypot(X, Y); A = np.arctan2(Y, X)
swell, mid, fine, dust = noise(190), noise(48), noise(13), noise(2.2)
lumps = clumps(15000, 1.2, 13, 4.6) * PX * .7
wob = 1 + .055 * noise(150) + .02 * noise(40)
# Slides: ridges that follow the slope, strongest half way down.
k = 34; ang = rng.standard_normal((1, k * 8)); tongues = np.zeros_like(R)
for j in range(5, 40): tongues += np.sin(A * j + rng.random() * 6.28 + swell * .5) / j ** .75 * rng.standard_normal()
tongues = soft(tongues, 3); tongues /= tongues.std()
FLOOR = .045 * swell + .016 * mid - .10 * ss(1.2, 3.4, Y)


def surface(g):
    """g: 0 to 1, how much of the pour has landed."""
    r1 = 2.05 * (.05 + .95 * g) ** (1 / 3); q = R * wob / r1
    cone = np.sqrt((1 - np.minimum(q, 1.6)) ** 2 + .004) + (1 - np.minimum(q, 1.6)); cone = cone / 2  # soft foot
    tip = np.exp(-(R / (.16 * r1)) ** 2) * .055 * r1
    body = .69 * r1 * cone - tip
    on = np.clip(cone * 5, 0, 1)
    z = FLOOR * (1 - .7 * on) + body + on * tongues * .017 * np.clip(q * 2.2, .12, 1) * np.clip((1.12 - q) * 3, 0, 1)
    return z + .009 * mid * on + .0050 * fine + .0008 * dust + lumps * (.10 + .90 * on * np.clip(.3 + q, 0, 1))


def gridmesh(Z):
    v = np.stack([X, Y, Z], -1).reshape(-1, 3).astype('f4'); i = np.arange(NY * NX).reshape(NY, NX)
    q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('powder'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel())
    me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.ravel().astype('i4')); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype='i4'))
    me.update(); me.polygons.foreach_set('use_smooth', np.ones(len(q), bool))
    o = bpy.data.objects.new('powder', me); bpy.context.collection.objects.link(o); return o


def sample(Z, x, y):
    u = np.clip((x - X0) / PX, 0, NX - 2); v = np.clip((y - Y0) / (Y1 - Y0) * (NY - 1), 0, NY - 2); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j
    return (Z[j, i] * (1 - f) + Z[j, i + 1] * f) * (1 - g) + (Z[j + 1, i] * (1 - f) + Z[j + 1, i + 1] * f) * g


# ---- the pour --------------------------------------------------------------------------------
TOP = 5.2; SPEED = .36  # stream height, and how far one grain falls per frame near the heap
class Stream:
    """Clumps shedding grains. Everything is a sphere; a clump is a few dozen of them held together."""
    def __init__(s):
        n = 1500; c = rng.integers(40, 140, n); s.n = int(c.sum()); own = np.repeat(np.arange(n), c)
        size = (.010 + .040 * rng.random(n) ** 3.2)[own]; d = rng.standard_normal((s.n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]
        s.off = d * (rng.random(s.n) ** .4 * size)[:, None] * [1, 1, 1.25]; s.rad = size * rng.uniform(.14, .40, s.n) * .55
        m = 420000; t = np.concatenate([rng.random(n)[own], rng.random(m)])
        # the stream pulses: density varies along it
        s.t = t; s.own = np.concatenate([own, np.arange(m) + n])
        ph = rng.random(n + m) * 6.283; w = np.concatenate([.052 * rng.random(n) ** .6, .036 + .13 * rng.random(m) ** 3.6]); s.ph, s.w = ph[s.own], w[s.own]
        s.off = np.concatenate([s.off, np.zeros((m, 3))]); s.rad = np.concatenate([s.rad, .0009 + .0030 * rng.random(m) ** 5])
        s.drag = np.concatenate([np.zeros(len(own)), rng.random(m) ** 2])

    def at(s, f, peak):
        T = 1.0  # one trip takes TRIP frames; positions wrap, so the stream never ends
        trip = 21; t = (s.t + f / trip) % 1.0
        z = TOP - (TOP - peak) * (.34 * t + .66 * t * t)
        spread = .55 + .75 * t + s.drag * t * 1.3; wave = .020 * np.sin(z * 3.1 + f * .35) + .012 * np.sin(z * 7.7 - f * .5)
        p = np.stack([np.cos(s.ph) * s.w * spread + wave, np.sin(s.ph) * s.w * spread + wave * .6, z], -1) + s.off
        gap = .5 + .5 * np.sin(s.t * 6.283 * 9 + 2.1 * np.sin(s.t * 6.283 * 4)); keep = (gap > .16) | (s.drag > .12)
        return np.where(keep[:, None], p, [0, 0, -50.]), s.rad


class Splash:
    """Grains knocked off the peak, bouncing down the slope."""
    def __init__(s): m = 52000; s.a = rng.random(m) * 6.283; s.t = rng.random(m); s.v = .25 + rng.random(m) ** 2.2 * 1.25; s.h = rng.random(m) ** 2.5; s.r = .0009 + .0060 * rng.random(m) ** 9
    def at(s, f, Z):
        t = (s.t + f / 14) % 1.0; d = .05 + s.v * t; x, y = np.cos(s.a) * d, np.sin(s.a) * d; hop = np.abs(np.sin(t * 3.1416 * (1 + 2 * s.h))) * (1 - t) * (.05 + .34 * s.h)
        return np.stack([x, y, sample(Z, x, y) + hop + s.r], -1), s.r * (1 - ss(.85, 1, t))


class Crust:
    """Loose grains lying on the surface: what makes powder read as powder."""
    def __init__(s): m = 900000; s.x = rng.normal(0, 1.5, m); s.y = rng.normal(-.5, 1.2, m); s.r = .0007 + .0011 * rng.random(m) + .0085 * rng.random(m) ** 34
    def at(s, Z): return np.stack([s.x, s.y, sample(Z, s.x, s.y) + s.r * .1], -1), s.r


def cloud(name, mat, n):
    pc = bpy.data.pointclouds.new(name); pc.resize(n); o = bpy.data.objects.new(name, pc); bpy.context.collection.objects.link(o); pc.materials.append(mat); return pc


def put(pc, p, r):
    for n, t, k, v in (('position', 'FLOAT_VECTOR', 'vector', p), ('radius', 'FLOAT', 'value', r)):
        a = pc.attributes.get(n) or pc.attributes.new(n, t, 'POINT'); a.data.foreach_set(k, np.ascontiguousarray(v, 'f4').ravel())
    pc.update_tag()


def powder(name, light, dark, bump, fade=True):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']
    b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = .12
    b.inputs['Sheen Weight'].default_value = .22; b.inputs['Sheen Roughness'].default_value = .55; b.inputs['Sheen Tint'].default_value = (*[min(1, c * 3.2) for c in light], 1)
    g = N.new('ShaderNodeNewGeometry'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 6; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .78
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .33, .67; e[0].color, e[1].color = (*dark, 1), (*light, 1)
    L.new(g.outputs['Position'], n.inputs['Vector']); L.new(n.outputs[0], r.inputs[0]); 
    if not fade: L.new(r.outputs[0], b.inputs['Base Color']); return m  # falling grains: thousands overlap, and see-through ones would swallow the light
    # The powder darkens away from the heap, as if the lamps were flagged off the table.
    d = N.new('ShaderNodeVectorMath'); d.operation = 'LENGTH'; sx = N.new('ShaderNodeVectorMath'); sx.operation = 'MULTIPLY'; sx.inputs[1].default_value = (1, .8, 0)
    k = N.new('ShaderNodeMapRange'); k.interpolation_type = 'SMOOTHSTEP'; k.inputs['From Min'].default_value = 1.0; k.inputs['From Max'].default_value = 3.05; k.inputs['To Min'].default_value = 1; k.inputs['To Max'].default_value = .012
    q = N.new('ShaderNodeVectorMath'); q.operation = 'SCALE'
    L.new(g.outputs['Position'], sx.inputs[0]); L.new(sx.outputs[0], d.inputs[0]); L.new(d.outputs['Value'], k.inputs['Value']); L.new(r.outputs[0], q.inputs[0]); L.new(k.outputs[0], q.inputs['Scale']); L.new(q.outputs[0], b.inputs['Base Color'])
    L.new(k.outputs[0], b.inputs['Alpha'])  # and fades out entirely, so the page's own haze shows behind the heap
    for name, top in (('Sheen Weight', .16), ('Specular IOR Level', .12)):
        u = N.new('ShaderNodeMath'); u.operation = 'MULTIPLY'; u.inputs[1].default_value = top; L.new(k.outputs[0], u.inputs[0]); L.new(u.outputs[0], b.inputs[name])
    if bump:
        f = N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 95; f.inputs['Detail'].default_value = 7; f.inputs['Roughness'].default_value = .7
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .006
        L.new(g.outputs['Position'], f.inputs['Vector']); L.new(f.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m


def lamp(loc, at, size, watts, col):
    d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = watts; d.color = col
    o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)


bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r, c = sc.render, sc.cycles
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.010, .006, .0045, 1)
r.engine = 'CYCLES'; c.samples = SAMPLES; c.use_denoising = True; c.adaptive_threshold = .02; c.max_bounces = 6; c.diffuse_bounces = 4; c.transparent_max_bounces = 24; r.film_transparent = True; r.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
r.resolution_x, r.resolution_y = (810, 1440) if TALL else (1600, 900); r.resolution_percentage = SCALE
r.image_settings.file_format = 'WEBP'; r.image_settings.color_mode = 'RGBA'; r.image_settings.quality = 96  # masters; tools/cocoa_encode.sh makes the files the site loads
pr = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
    try: pr.compute_device_type = kind
    except TypeError: continue
    pr.get_devices(); on = [d for d in pr.devices if d.type == kind]
    if on:
        for d in pr.devices: d.use = d.type == kind
        c.device = 'GPU'; print('Rendering on', kind); break

LIGHT, DARK = (.148, .067, .036), (.080, .034, .018)
Z = surface(0); ground = gridmesh(Z); ground.data.materials.append(powder('ground', LIGHT, DARK, True)); loose = powder('grains', (.180, .084, .047), (.092, .040, .021), False, False); lying = powder('lying', (.180, .084, .047), (.092, .040, .021), False)
stream, splash, crust = Stream(), Splash(), Crust()
pcs = [cloud('stream', loose, len(stream.t)), cloud('splash', loose, len(splash.t)), cloud('crust', lying, len(crust.x))]
# One warm key raking across from the left, two lamps behind to light the edges and the falling powder, and just enough from the front to see into the shade.
lamp((-6.4, .2, 3.3), (0, 0, .6), (1.6, 1.3), 1500, (1, .90, .80)); lamp((3.2, 5.2, 3.6), (0, 0, 1.3), (1.4, 2.2), 900, (1, .90, .80)); lamp((-1.8, 5.0, 4.6), (0, 0, 2.4), (1.4, 1.4), 520, (1, .88, .76)); lamp((1.5, -7, 4.2), (0, 0, .5), (4, 2.4), 170, (1, .95, .92))
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.dof.use_dof = True

os.makedirs(OUT, exist_ok=True); peaks = {}
for f in range(FRAMES):
    t = f / (FRAMES - 1); g = ss(-.18, 1.0, t); g = float(g); Zf = None
    if TALL: pos = Vector((mix(-1.5, .9, t), mix(-5.6, -6.3, t), mix(1.05, 2.25, t))); aim = Vector((0, 0, mix(.75, .55, t))); cam.lens = 37; cam.shift_y = -.10
    else: pos = Vector((mix(-2.3, 1.1, t), mix(-4.3, -5.3, t), mix(.95, 1.95, t))); aim = Vector((mix(-.45, -.95, t), 0, mix(.95, .98, t))); cam.lens = 38
    co.location = pos; co.rotation_euler = (aim - pos).to_track_quat('-Z', 'Y').to_euler(); cam.dof.aperture_fstop = 1.5
    r1 = 2.05 * (.05 + .95 * g) ** (1 / 3); path = os.path.join(OUT, f'{f:03d}.webp')
    done = os.path.exists(path) and os.path.getsize(path) > 500
    if f in TODO and not done:
        s = time.time(); Z = surface(g); peak = float(Z[np.abs(gy).argmin(), np.abs(gx).argmin()])
        v = np.stack([X, Y, Z], -1).astype('f4').ravel(); ground.data.vertices.foreach_set('co', v); ground.data.update()
        put(pcs[0], *stream.at(f, peak)); put(pcs[1], *splash.at(f, Z)); put(pcs[2], *crust.at(Z))
        cam.dof.focus_distance = (Vector((0, -.5 * r1, .4)) - pos).length
        r.filepath = path; bpy.ops.render.render(write_still=True); print('frame', f, f'{time.time() - s:.1f}s', flush=True)
    bpy.context.view_layer.update(); p = wcv(sc, co, Vector((0, 0, .66 * r1))); q = wcv(sc, co, Vector((0, 0, .66 * r1 + 1))); peaks[f] = [round(p.x, 4), round(p.y, 4), round(q.y - p.y, 4)]
# Where the peak sits in each frame, so the page can keep a little live dust falling on the same spot.
json.dump({'frames': FRAMES, 'peak': [peaks[i] for i in range(FRAMES)]}, open(os.path.join(OUT, 'film.json'), 'w'))
