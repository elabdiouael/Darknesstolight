# S-sebha: gold beads, bead caps, pearls, the glass skin and the silk tassel, rendered by Cycles into small pictures (sprites).
#   python sebha.py [part...]   parts: spacer cap pearl glass tail      Q=quality (samples factor)
import bpy, math, random, os, sys, numpy as np
from mathutils import Vector, Matrix
pi, H = math.pi, os.path.dirname(os.path.abspath(__file__)); OUT = H+'/out/'; Q = float(os.environ.get('Q', 1)); R = random.Random(3)
HDR = H+'/tex/lythwood_room_1k.hdr'

def reset(size, half, smp, alpha=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = max(8, int(smp*Q)); s.cycles.use_denoising = True; s.cycles.max_bounces = 8
    s.render.film_transparent = alpha; s.render.resolution_x, s.render.resolution_y = size if isinstance(size, tuple) else (size, size); s.view_settings.view_transform = 'Raw' if False else 'Standard'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = half*2; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; return s, o
def look(o, at, frm): o.location = frm; o.rotation_euler = (Vector(at)-Vector(frm)).to_track_quat('-Z', 'Y').to_euler()
def world(k, rot=0, glossy_only=False):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(HDR); b = next(n for n in N if n.type == 'BACKGROUND'); L.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = k
    c = N.new('ShaderNodeTexCoord'); m = N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (0, 0, rot); L.new(c.outputs['Generated'], m.inputs[0]); L.new(m.outputs[0], e.inputs[0])
    if glossy_only: lp = N.new('ShaderNodeLightPath'); x = N.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = k; L.new(lp.outputs['Is Glossy Ray'], x.inputs[0]); L.new(x.outputs[0], b.inputs[1])
def area(at, to, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.color = color; l.shape = 'RECTANGLE'; l.size, l.size_y = size; o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o); look(o, to, at); return o
def mesh(n, v, f, m, smooth=True):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(p) for p in v], [], [list(map(int, q)) for q in f]); me.polygons.foreach_set('use_smooth', [smooth]*len(f)); me.materials.append(m); me.update(); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); return o
def grid(P, wrap=True):
    """P: (rows, cols, 3) -> verts, quads"""
    r, c = P.shape[:2]; i, j = np.meshgrid(np.arange(r-1), np.arange(c if wrap else c-1), indexing='ij'); k = (j+1) % c; return P.reshape(-1, 3), np.stack([i*c+j, i*c+k, (i+1)*c+k, (i+1)*c+j], -1).reshape(-1, 4)
def gold(rough=.20, dirt=True):
    m = bpy.data.materials.new('gold'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = rough; b.inputs['Base Color'].default_value = (.93, .60, .22, 1)
    if dirt: # dark in the engraving, bright on the worn edges
        a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .10; a.samples = 16; r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[0].color = (.16, .07, .015, 1); r.color_ramp.elements[1].position = .95; r.color_ramp.elements[1].color = (.95, .60, .215, 1); L.new(a.outputs['AO'], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
    return m
def studio(): world(.42, 2.3); area((0, -3.2, 4.2), (0, 0, 0), (1.7, 1.0), 175, (1, .93, .80)); area((-3.5, -2.0, .6), (0, 0, 0), (.6, 2.5), 28, (1, .80, .5)); area((3.5, -2.0, .6), (0, 0, 0), (.6, 2.5), 28, (.55, 1, .80))
def shot(name): s = bpy.context.scene; s.render.filepath = OUT+name+'.exr'; bpy.ops.render.render(write_still=True)
def bump(x, w): return np.clip(1-(x/w)**2, 0, 1)**.5

def spacer(m):
    """engraved gold ball along x: petals at both ends, a band of grains round the middle"""
    nr, nc = 260, 520; th = np.linspace(.17, pi-.17, nr)[:, None]*np.ones((1, nc)); ph = np.linspace(0, 2*pi, nc, endpoint=False)[None]*np.ones((nr, 1)); a = np.abs(th-pi/2)
    d = -.020*np.ones_like(a); n = 14; g = ((ph/(2*pi)*n) % 1-.5)*2*pi/n; d = np.where(a < .20, -.05, d); d = np.maximum(d, -.05+.115*bump(np.hypot(g, a), .19)); [None for _ in ()]
    for q in (.27, ): d = np.maximum(d, .045*bump(a-q, .05)-.02)
    k = 10; pw = np.abs(((ph/(2*pi)*k+.5) % 1-.5)*2)                    # petals from the hole towards the band
    s = np.clip((a-.36)/(1.40-.36), 0, 1); edge = np.clip(1-pw/np.maximum(.04, np.sin(np.clip(s*1.05+.12, 0, 1)*pi)**.6*.96), 0, 1); d = np.where(a > .34, -.055+.085*edge**.55-.03*np.exp(-(pw/.07)**2)*(edge > .3), d)
    d = np.maximum(d, .05*bump(a-1.33, .07)-.01); r = 1+d; P = np.stack([r*np.cos(th), r*np.sin(th)*np.cos(ph), r*np.sin(th)*np.sin(ph)], -1); return mesh('spacer', *grid(P), m)
def cap(m):
    """gold cup on the pole of a glass ball (axis x, ball radius 1)"""
    nr, nc = 150, 640; k = 8; ph = np.linspace(0, 2*pi, nc, endpoint=False)[None]*np.ones((nr, 1)); s = np.linspace(0, 1, nr)[:, None]*np.ones((1, nc)); w = np.abs(((ph/(2*pi)*k+.5) % 1-.5)*2); reach = .29+.17*(1-w**1.5)**.9; th = .035+s*(reach-.035)
    rim = bump(1-s, .11); vein = np.exp(-(w/.06)**2)*(s > .35)*(s < .9); leaf = np.exp(-((w-.55*np.sin(np.clip(s, 0, 1)*pi))/.05)**2)*(s > .3)*(s < .86); up = .040*np.clip((1-s)/.05, 0, 1)**.5+.020*rim-.022*vein-.016*leaf+.05*bump(th-.10, .045); up = np.where(s > .999, -.01, up)
    r = 1+up; P = np.stack([r*np.cos(th), r*np.sin(th)*np.cos(ph), r*np.sin(th)*np.sin(ph)], -1); o = [mesh('cap', *grid(P), m)]
    def ball(p, q, n=14): t = np.linspace(0, pi, n)[:, None]*np.ones((1, 2*n)); f = np.linspace(0, 2*pi, 2*n, endpoint=False)[None]*np.ones((n, 1)); return np.stack([p[0]+q*np.cos(t), p[1]+q*np.sin(t)*np.cos(f), p[2]+q*np.sin(t)*np.sin(f)], -1)
    V, F, c = [], [], 0
    def put(p, q):
        nonlocal c; v, f = grid(ball(p, q)); V.append(v); F.append(f+c); c += len(v)
    for i in range(k): # one grain at every petal tip and between the petals
        for f, t, q in ((i*2*pi/k, .49, .026), ((i+.5)*2*pi/k, .335, .020)): put((1.012*math.cos(t), 1.012*math.sin(t)*math.cos(f), 1.012*math.sin(t)*math.sin(f)), q)
    for i in range(18): f = i*2*pi/18; put((1.045*math.cos(.165), 1.045*math.sin(.165)*math.cos(f), 1.045*math.sin(.165)*math.sin(f)), .024)
    o.append(mesh('grains', np.concatenate(V), np.concatenate(F), m)); return o
def turn(objs, a):  # yaw about the vertical so the axis goes from sideways (90) to facing the camera (0)
    for o in objs: o.rotation_euler = (0, 0, a)
def do_spacer():
    s, c = reset(128, 1.12, 160); look(c, (0, 0, 0), (0, -6, 0)); studio(); o = spacer(gold())
    for i in range(8): turn([o], -pi/2*(1-i/7)); shot(f'spacer{i}')
def do_cap():
    s, c = reset(256, .56, 128); studio(); o = cap(gold(.18)); h = mesh('ball', *grid(np.stack([np.cos(t := np.linspace(0, pi, 90)[:, None]*np.ones((1, 180))), np.sin(t)*np.cos(f := np.linspace(0, 2*pi, 180, endpoint=False)[None]*np.ones((90, 1))), np.sin(t)*np.sin(f)], -1)), gold(.3, False)); h.is_holdout = True
    for i in range(8): # angle between the axis and the eye: 0 .. 105 degrees; sprite centre = the pole at radius .97
        a = math.radians(15*i); turn(o, a-pi/2); x = .97*math.sin(a); look(c, (x, 0, 0), (x, -6, 0)); shot(f'cap{i}')
def do_pearl():
    for n in ('gold', 'jade'):
        s, c = reset(128, 1.12, 200); look(c, (0, 0, 0), (0, -6, 0)); studio()
        if n == 'gold': spacer(gold()).rotation_euler = (0, 0, 0)
        else:
            m = bpy.data.materials.new('jade'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .10; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .03
            w = N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 1.6; w.inputs['Distortion'].default_value = 5; w.inputs['Detail'].default_value = 4; r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.004, .075, .045, 1); r.color_ramp.elements[1].color = (.012, .19, .11, 1); L.new(w.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
            t = np.linspace(.12, pi-.12, 120)[:, None]*np.ones((1, 240)); f = np.linspace(0, 2*pi, 240, endpoint=False)[None]*np.ones((120, 1)); mesh('p', *grid(np.stack([np.cos(t), np.sin(t)*np.cos(f), np.sin(t)*np.sin(f)], -1)), m)
            for sd in (-1, 1): # small gold washers at both ends
                a = np.linspace(0, 2*pi, 24, endpoint=False)[:, None]; g = np.linspace(0, 2*pi, 120, endpoint=False)[None]; P = np.stack([sd*(.985+.05*np.sin(a))*np.ones_like(g), (.20+.05*np.cos(a))*np.cos(g), (.20+.05*np.cos(a))*np.sin(g)], -1); P = np.concatenate([P, P[:1]]); mesh('w', *grid(P), gold(.2, False))
        shot('pearl_'+n)
def do_glass():
    """only what glass adds over the world inside: reflections of a real room and an arched window, outside and on the inner back wall"""
    s, c = reset(768, 1.02, 220, False); look(c, (0, 0, 0), (0, -6, 0)); world(1, float(os.environ.get('ROT', 2.3)), True); N, L = s.world.node_tree.nodes, s.world.node_tree.links; e = next(n for n in N if n.type == 'TEX_ENVIRONMENT'); e.image = bpy.data.images.load(H+'/tex/hall.exr'); e.image.colorspace_settings.name = 'Non-Color'; 
    m = bpy.data.materials.new('g'); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = 0; b.inputs['IOR'].default_value = 1.5
    t = np.linspace(0, pi, 240)[:, None]*np.ones((1, 480)); f = np.linspace(0, 2*pi, 480, endpoint=False)[None]*np.ones((240, 1)); P = np.stack([np.cos(t), np.sin(t)*np.cos(f), np.sin(t)*np.sin(f)], -1); v, q = grid(P); mesh('g', v, q, m)
    e = bpy.data.materials.new('win'); e.use_nodes = True; N, L = e.node_tree.nodes, e.node_tree.links; em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (1, .95, .84, 1); em.inputs[1].default_value = 26; L.new(em.outputs[0], next(n for n in N if n.type == 'OUTPUT_MATERIAL').inputs[0])
    def pane(x0, x1, y0, y1): # window cut into panes under a horseshoe arch
        n = 10; X = np.linspace(x0, x1, n); top = lambda x: .55+math.sqrt(max(0, 1.02**2-x*x)); pts = [(x, y0) for x in X]+[(x, min(y1, top(x))) for x in X[::-1]]; return pts
    M = (Vector((0, 0, 0))-Vector((-3.1, -3.4, 3.3))).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); M.translation = (-3.1, -3.4, 3.3); V, F = [], []
    for x0, x1 in ((-.98, -.36), (-.30, .30), (.36, .98)):
        for y0, y1 in ((-1.7, -.95), (-.88, -.13), (-.06, .60), (.67, 1.6)): p = pane(x0, x1, y0, y1); F.append(list(range(len(V), len(V)+len(p)))); V += [tuple(M @ Vector((x*1.15, y*1.15, 0))) for x, y in p]
    def glow(n, col, k, V, F):
        x = bpy.data.materials.new(n); x.use_nodes = True; N, L = x.node_tree.nodes, x.node_tree.links; em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); em.inputs[1].default_value = k; L.new(em.outputs[0], next(q for q in N if q.type == 'OUTPUT_MATERIAL').inputs[0]); o = mesh(n, V, F, x, False); o.visible_camera = o.visible_transmission = o.visible_diffuse = False
    glow('win', (1, .95, .84), 22, V, F)
    shot('glass')
def do_tail():
    """silk tassel lying on the floor, seen from above; its shadow comes in the alpha"""
    s, c = reset((768, 1152), .9, 200); c.data.ortho_scale = 1.8; look(c, (0, 0, 0), (0, 0, 6)); c.rotation_euler = (0, 0, 0); world(.5, 2.3); area((-1.6, 1.4, 3.0), (0, 0, 0), (1.0, 1.0), 62, (1, .92, .78))
    fl = mesh('fl', [(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [(0, 1, 2, 3)], gold(.5, False), False); fl.is_shadow_catcher = True; G = gold(.2)
    def silk(n, a, b): m = bpy.data.materials.new(n); m.use_nodes = True; p = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); N, L = m.node_tree.nodes, m.node_tree.links; o = N.new('ShaderNodeObjectInfo'); g = N.new('ShaderNodeNewGeometry'); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].color = (*b, 1); L.new(g.outputs['Random Per Island'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .32; p.inputs['Sheen Weight'].default_value = .35; p.inputs['Sheen Tint'].default_value = (.3, 1, .6, 1); p.inputs['Anisotropic'].default_value = .7; p.inputs['Specular IOR Level'].default_value = .22; return m
    S, V, F, n = silk('silk', (.002, .085, .045), (.016, .36, .18)), [], [], 0
    for i in range(3600):
        u = R.gauss(0, .42); u = max(-1, min(1, u)); z0 = R.random(); L_ = 1.02+R.uniform(-.045, .03)-.05*abs(u); ph, am = R.uniform(0, 6.28), R.uniform(.004, .013); r = .0024; pts = []
        for k in range(22): t = k/21; y = .35-t*(L_-.05); w = .070+.30*t**.75; lift = .080*(1-t)**1.5+.034; pts.append((u*w+am*math.sin(ph+t*9)*t+.03*math.sin(t*2.4), y, max(r, lift*(.25+1.5*z0)*math.sqrt(max(.05, 1-u*u*.9)))))
        P = np.array(pts); A = np.linspace(0, 2*pi, 5, endpoint=False); g = np.stack([P[:, None, 0]+r*np.cos(A)[None], np.repeat(P[:, None, 1], 5, 1), P[:, None, 2]+r*np.sin(A)[None]], -1); v, f = grid(g); V.append(v); F.append(f+n); n += len(v)
    mesh('silk', np.concatenate(V), np.concatenate(F), S)
    def lathe(prof, m, rib=0, k=0, y0=0): # around y, resting on the floor
        P = np.array(prof); A = np.linspace(0, 2*pi, 360, endpoint=False); rr = P[:, 1:2]*(1+rib*np.abs(np.sin(A*k/2))[None]*(P[:, 1:2] > .06)); return mesh('l', *grid(np.stack([rr*np.cos(A)[None], y0+P[:, 0:1]*np.ones((1, 360)), .125+rr*np.sin(A)[None]*.95], -1)), m)
    def arc(a, b, r, h, n=26): return [(a+(b-a)*i/n, r+h*math.sin(pi*i/n)**.7) for i in range(n+1)]
    lathe([(.36, .100)]+arc(.37, .40, .100, .018)+arc(.40, .43, .095, .014)+[(.43, .092)], G, .05, 40); lathe([(.43, .088), (.45, .100), (.50, .112), (.55, .106), (.60, .082), (.63, .050), (.64, .03)], G, .10, 16); lathe(arc(.63, .67, .028, .026), G); lathe(arc(.67, .75, .012, .045), G, .12, 14); lathe(arc(.75, .78, .015, .018), G)
    for q in range(5): lathe(arc(.300-q*.016, .315-q*.016, .096+q*.003, .010, 12), G, .06, 60)                      # gold thread wound round the neck
    lathe([(.36, .098), (.30, .094), (.22, .100)], S); shot('tail')
for p in (sys.argv[1:] or ['spacer', 'cap', 'pearl', 'glass', 'tail']): import time; t0 = time.time(); globals()['do_'+p](); print(p, round(time.time()-t0), 's', flush=True)
