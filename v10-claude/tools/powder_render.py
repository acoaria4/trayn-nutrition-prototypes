"""The cocoa the pack stands in: two stills, already on the site. Blender 4.2 or newer.

    blender -b -P powder_render.py

Options: scale=50 (percent)   samples=32   out=folder
"""
import bpy, bmesh, json, math, os, sys, time
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
opt = lambda k, d: next((type(d)(a[len(k) + 1:]) for a in ARGS if a.startswith(k + '=')), d)
OUT = opt('out', os.path.join(HERE, '..', 'public', 'assets', 'film')); SCALE = opt('scale', 100); SAMPLES = opt('samples', 0); FRAME = opt('frame', -1)
HEAP = dict(width=2800, height=1350)
rng = np.random.default_rng(4)


def soft(a, s):  # gaussian blur, wrapped
    fy = np.fft.fftfreq(a.shape[0])[:, None]; fx = np.fft.rfftfreq(a.shape[1])[None]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)), a.shape).astype('f4')


def noise(ny, nx, s):
    a = soft(rng.standard_normal((ny, nx)), s); return a / a.std()


def clumps(ny,nx,n,rmin,rmax,mask=None):
    h=np.zeros((ny,nx),'f4'); r=rmin*(rmax/rmin)**(rng.random(n)**3.2)
    ys=rng.integers(0,ny,n); xs=rng.integers(0,nx,n)
    for y,x,q in zip(ys,xs,r):
        if mask is not None and rng.random()>mask[y,x]: continue
        k=int(q)+2; y0,y1,x0,x1=max(0,y-k),min(ny,y+k),max(0,x-k),min(nx,x+k)
        Y,X=np.ogrid[y0-y:y1-y,x0-x:x1-x]; b=1+.3*math.sin(q*9+x); 
        v=q*np.sqrt(np.clip(1-((X*b)**2+(Y/b)**2)/(q*q),0,1))*.8
        h[y0:y1,x0:x1]=np.maximum(h[y0:y1,x0:x1],v)
    return h


def gridmesh(name,X,Y,Z,keep=None):
    ny,nx=Z.shape; v=np.stack([X,Y,Z],-1).reshape(-1,3).astype('f4')
    i=np.arange(ny*nx).reshape(ny,nx); q=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    if keep is not None: q=q[keep.reshape(-1)[q].all(1)]
    me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel())
    me.loops.add(q.size); me.loops.foreach_set('vertex_index',q.ravel().astype('i4')); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype='i4'))
    me.update(); me.validate(); me.polygons.foreach_set('use_smooth',np.ones(len(q),bool))
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o


def mat(name,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m


def powder(col,dark,scale):
    m=mat('powder',Roughness=1.0,Specular_IOR_Level=.15); nt=m.node_tree; N=nt.nodes; L=nt.links; b=N['Principled BSDF']
    t=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=8; n.inputs['Roughness'].default_value=.75
    r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.34; r.color_ramp.elements[1].position=.66; r.color_ramp.elements[0].color=(*dark,1); r.color_ramp.elements[1].color=(*col,1)
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.45; bp.inputs['Distance'].default_value=.004
    n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=scale*9; n2.inputs['Detail'].default_value=6
    L.new(t.outputs['Position'],n.inputs['Vector']); L.new(t.outputs['Position'],n2.inputs['Vector']); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color']); L.new(n2.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    b.inputs['Sheen Weight'].default_value=.25; b.inputs['Sheen Roughness'].default_value=.6; b.inputs['Sheen Tint'].default_value=(*[min(1,c*3) for c in col],1)
    return m


def light(loc,at,size,p,col=(1,1,1)):
    d=bpy.data.lights.new('l','AREA'); d.shape='RECTANGLE'; d.size,d.size_y=size; d.energy=p; d.color=col
    o=bpy.data.objects.new('l',d); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); return o


def cam(sc, loc, at, lens, f=None, fd=None):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); o.location = loc
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); sc.camera = o
    if f: c.dof.use_dof = True; c.dof.aperture_fstop = f; c.dof.focus_distance = fd


def setup(size, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.004, .004, .004, 1)
    r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.samples = SAMPLES or samples; c.use_denoising = True; c.adaptive_threshold = .02
    c.max_bounces = 12; c.transmission_bounces = 10; c.caustics_refractive = False; r.film_transparent = True; c.film_transparent_glass = True; r.use_persistent_data = True
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    r.resolution_x, r.resolution_y = size; r.resolution_percentage = SCALE
    r.image_settings.file_format = 'WEBP'; r.image_settings.color_mode = 'RGBA'; r.image_settings.quality = 84
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
            try: pr.compute_device_type = kind
            except TypeError: continue
            (getattr(pr, 'refresh_devices', None) or pr.get_devices)(); on = [d for d in pr.devices if d.type == kind]
            if on:
                for d in pr.devices: d.use = d.type == kind
                c.device = 'GPU'; print('Rendering on', kind); break
    except Exception as e: print('GPU setup skipped:', e)
    return sc


def save(sc, path):
    if os.path.exists(path) and os.path.getsize(path) > 500: return
    os.makedirs(os.path.dirname(path), exist_ok=True); t = time.time(); sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True); print(os.path.basename(os.path.dirname(path)), os.path.basename(path), f'{time.time() - t:.1f}s', flush=True)


def heap():
    sc = setup((HEAP['width'], HEAP['height']), 128)
    cx = 1.3; front = -.16  # the pack's centre, and where its face meets the powder
    ny, nx = 2300, 2300; X, Y = np.meshgrid(np.linspace(-2.8, 5.4, nx), np.linspace(-2.6, 2.2, ny)); px = 8.2 / nx
    q = np.hypot((X - cx) / (2.45 + .14 * noise(ny, nx, 150)), (Y + .1) / (1.35 + .1 * noise(ny, nx, 150)))
    e = np.clip(1 - q, 0, 1); Z = .50 * (1 - np.exp(-e * 2.6)) / .926 * (e > 0) - .02
    q2 = np.hypot((X + .95) / .8, (Y + .75) / .5); e2 = np.clip(1 - q2, 0, 1); Z = np.maximum(Z, .2 * e2 ** 1.1 - .02)
    Z += .10 * np.exp(-((np.abs(X - cx) - .72) / .3) ** 2 - ((Y - front) / .3) ** 2)  # pushed up at the corners
    k = np.clip(e * 8 + e2 * 8, 0, 1)
    Z += k * (noise(ny, nx, 70) * .022 + noise(ny, nx, 26) * .011 + noise(ny, nx, 9) * .0035 + noise(ny, nx, 3) * .0009 + clumps(ny, nx, 5000, 2, 17) * px * .45 + noise(ny, nx, 1.1) * .0006)
    m = np.exp(-np.clip(q - 1, 0, 9) * 5) * .05 + np.exp(-np.clip(q2 - 1, 0, 9) * 4) * .02; crumbs = clumps(ny, nx, 60000, 1, 5, m); Z = np.maximum(Z, crumbs * px - .004)
    keep = Z > -.003; pm = powder((.17, .075, .035), (.10, .042, .019), 7)
    back = gridmesh('back', X, Y, Z, keep & (Y > front - .02)); fore = gridmesh('fore', X, Y, Z, keep & (Y <= front + .004))
    for o in (back, fore): o.data.materials.append(pm)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, front + .16, 1.5)); p = bpy.context.object; p.scale = (1.66, .3, 2.72); p.data.materials.append(mat('bk', Base_Color=(.004, .004, .004, 1), Roughness=.6)); p.visible_camera = False
    cam(sc, (0, -7.4, 1.45), (0, 0, 1.3), 40 * 2400 / HEAP['width'], 5.6, 7.1); sc.camera.data.shift_x = .125
    r = sc.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 0, .38  # only the strip with powder in it
    light((cx - 3.6, 2.8, 2.6), (cx, .2, .3), (1.4, 1), 330, (1, .86, .72)); light((cx + 3.4, 2.4, 1.9), (cx, .2, .3), (1, 1.6), 230, (1, .9, .8)); light((cx - 1.8, -4, 3.6), (cx, -.4, .2), (2.8, 1.6), 270)
    save(sc, os.path.join(OUT, 'cocoa', 'cocoa.webp'))
    back.visible_camera = False; save(sc, os.path.join(OUT, 'cocoa', 'cocoa-front.webp'))
    from bpy_extras.object_utils import world_to_camera_view as wv
    for n, v in (('base', (cx, front, .0)), ('top', (cx, front, 2.0)), ('surface', (cx, front, float(Z[np.abs(Y[:, 0] - front).argmin(), np.abs(X[0] - cx).argmin()])))): print(n, [round(c, 4) for c in wv(sc, sc.camera, Vector(v))[:2]])


heap()
