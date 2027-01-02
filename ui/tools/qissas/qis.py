# The 25 story models: shapes from the page's sculptor (in/*.bin), real materials, real leaves and path-traced light, baked into one picture each.
#   python qis.py wra9 | <id> [<id> ...]      Q=samples factor  S=texture size
import bpy, sys, os, json, math, random, time, numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from dn import denoise
H = os.path.dirname(os.path.abspath(__file__)); Q = float(os.environ.get('Q', 1)); S = int(os.environ.get('S', 1536)); pi = math.pi; Tm = lambda a: np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1); Bm = lambda a: np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1)
os.makedirs(H+'/out', exist_ok=True)
def reset(smp):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = max(4, int(smp*Q)); s.cycles.max_bounces = 5; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 4)); s.cycles.transparent_max_bounces = 24; s.view_settings.view_transform = 'Standard'; return s
def mesh(n, v, f, uv=None, smooth=True):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, p)) for p in v], [], [list(map(int, q)) for q in f]); me.polygons.foreach_set('use_smooth', [smooth]*len(f))
    if uv is not None: l = me.uv_layers.new(name='uv0'); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', np.asarray(uv, np.float32)[vi].ravel())
    me.update(); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); return o
def grid(P, wrap=False):
    r, c = P.shape[:2]; i, j = np.meshgrid(np.arange(r-1), np.arange(c if wrap else c-1), indexing='ij'); k = (j+1) % c; return P.reshape(-1, 3), np.stack([i*c+j, i*c+k, (i+1)*c+k, (i+1)*c+j], -1).reshape(-1, 4)
# ---------- materials
AVG = {}
def avg(t):
    if t not in AVG: i = bpy.data.images.load(f'{H}/tex/{t}_diff.jpg', check_existing=True); a = np.empty(i.size[0]*i.size[1]*4, np.float32); i.pixels.foreach_get(a); a = a.reshape(-1, 4)[::97, :3]; AVG[t] = (np.where(a < .04045, a/12.92, ((a+.055)/1.055)**2.4)).mean(0)
    return AVG[t]
class M:
    def __init__(s, n):
        s.m = bpy.data.materials.new(n); s.m.use_nodes = True; s.N, s.L = s.m.node_tree.nodes, s.m.node_tree.links; s.b = next(x for x in s.N if x.type == 'BSDF_PRINCIPLED'); s.b.inputs['Specular IOR Level'].default_value = 0; s.b.inputs['Roughness'].default_value = .8; s.co = s.N.new('ShaderNodeTexCoord').outputs['Object']; s.nor = None
    def new(s, k, **a):
        n = s.N.new('ShaderNode'+k)
        for q, v in a.items(): setattr(n, q, v)
        return n
    def attr(s, n): a = s.new('Attribute'); a.attribute_name = n; return a.outputs['Fac']
    def rgb(s, c): n = s.new('RGB'); n.outputs[0].default_value = (*c, 1); return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.new('MixRGB', blend_type=mode)
        for i, v in enumerate((f, a, b)):
            if hasattr(v, 'links'): s.L.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v if i == 0 else (*v, 1)
        return n.outputs[0]
    def ramp(s, x, *st):
        n = s.new('ValToRGB'); e = n.color_ramp.elements
        while len(e) < len(st): e.new(.5)
        for q, (p, c) in zip(e, st): q.position = p; q.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        s.L.new(x, n.inputs[0]); return n.outputs[0]
    def noise(s, k, d=4, sc=None): n = s.new('TexNoise'); n.inputs['Scale'].default_value = k; n.inputs['Detail'].default_value = d; s.L.new(s.co if sc is None else s.scaled(sc), n.inputs['Vector']); return n.outputs[0]
    def scaled(s, v): m = s.new('Mapping'); m.inputs['Scale'].default_value = v if isinstance(v, tuple) else (v,)*3; s.L.new(s.co, m.inputs[0]); return m.outputs[0]
    def photo(s, t, k, col, nor=.6): # photo texture on all sides, recoloured: only its relief and grain stay
        n = s.new('TexImage', projection='BOX', projection_blend=.3); n.image = bpy.data.images.load(f'{H}/tex/{t}_diff.jpg', check_existing=True); v = s.scaled(k); s.L.new(v, n.inputs[0]); a = avg(t); g = s.mix(1, n.outputs[0], tuple(float(.55/x) for x in a), 'MULTIPLY'); c = s.mix(1, g, col, 'MULTIPLY'); c = s.mix(1, c, (1.8, 1.8, 1.8), 'MULTIPLY')
        if nor: h = s.new('RGBToBW'); s.L.new(n.outputs[0], h.inputs[0]); s.bump(h.outputs[0], nor, .02)
        return c
    def bump(s, h, k, d): n = s.new('Bump'); n.inputs['Strength'].default_value = k; n.inputs['Distance'].default_value = d; s.L.new(h, n.inputs['Height']); (s.L.new(s.nor, n.inputs['Normal']) if s.nor else None); s.nor = n.outputs[0]
    def done(s, col=None, emit=None, dirt=0):
        if col is not None:
            if dirt: a = s.new('AmbientOcclusion'); a.inputs['Distance'].default_value = .05; a.samples = 6; col = s.mix(dirt, col, s.mix(1, col, a.outputs['Color'], 'MULTIPLY'))
            s.L.new(col, s.b.inputs['Base Color']) if hasattr(col, 'links') else None
        if emit is not None: s.L.new(emit[0], s.b.inputs['Emission Color']); (s.L.new(emit[1], s.b.inputs['Emission Strength']) if hasattr(emit[1], 'links') else setattr(s.b.inputs['Emission Strength'], 'default_value', emit[1]))
        if s.nor: s.L.new(s.nor, s.b.inputs['Normal'])
        return s.m
INK = [(.80, .70, .48), (.018, .016, .014), (.42, .040, .030), (.80, .47, .13), (.34, .12, .03), (.82, .80, .74), (.02, .26, .14), (.05, .085, .11), (.72, .50, .16), (.075, .08, .085), (.75, .30, .32)]
def math2(m, op, a, b): n = m.new('Math', operation=op); [m.L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((a, b))]; return n.outputs[0]
def star_tiles(m, uvscale): # zellige: eight-pointed stars and crosses from the uv of the face
    u = m.new('UVMap'); u.uv_map = 'uv0'; mp = m.new('VectorMath', operation='SCALE'); m.L.new(u.outputs[0], mp.inputs[0]); m.L.new(uvscale, mp.inputs['Scale']) if hasattr(uvscale, 'links') else setattr(mp.inputs['Scale'], 'default_value', uvscale); x = m.new('SeparateXYZ'); m.L.new(mp.outputs[0], x.inputs[0]); f = [math2(m, 'ABSOLUTE', math2(m, 'SUBTRACT', math2(m, 'FRACT', math2(m, 'ADD', x.outputs[i], .5), 0), .5), 0) for i in (0, 1)]
    a, b = math2(m, 'MAXIMUM', *f), math2(m, 'MULTIPLY', math2(m, 'ADD', *f), .7071); d = math2(m, 'SUBTRACT', math2(m, 'MINIMUM', a, b), .35355); return d
ROOM = False
PLASTER = [(.72, .56, .35), (.50, .31, .165)]
def make(i):
    m = M(f'm{i}'); A, B = m.attr('mA'), m.attr('mB')
    if i == 0: return m.done(m.photo('clay_plaster', 2.4, m.mix(A, *PLASTER), .35))
    if i == 1: # green glazed roof tiles
        u = m.new('UVMap'); u.uv_map = 'uv0'; w = m.new('TexWave', wave_type='BANDS', bands_direction='X', wave_profile='SIN'); w.inputs['Scale'].default_value = 8.3; m.L.new(u.outputs[0], w.inputs[0]); r = m.new('TexWave', bands_direction='Y', wave_profile='SAW'); r.inputs['Scale'].default_value = 5; m.L.new(u.outputs[0], r.inputs[0]); m.bump(w.outputs[1], .9, .02); m.bump(r.outputs[1], .5, .01); return m.done(m.mix(math2(m, 'MULTIPLY', w.outputs[1], .8), (.004, .06, .036), m.mix(m.noise(30), (.012, .20, .115), (.05, .40, .23))))
    if i == 2 and ROOM: return m.done(m.rgb((.5, .5, .5)))
    if i == 2:
        sc = math2(m, 'MAXIMUM', A, 6.0); d = star_tiles(m, sc); st = m.ramp(d, (.49, 1.0), (.51, 0.0)) if False else m.new('Math', operation='LESS_THAN').outputs[0]; n = st.node; m.L.new(d, n.inputs[0]); n.inputs[1].default_value = 0; ln = m.new('Math', operation='COMPARE'); m.L.new(d, ln.inputs[0]); ln.inputs[1].default_value = 0; ln.inputs[2].default_value = .035
        g = m.mix(m.noise(26, 2), (.006, .11, .068), (.015, .26, .16)); iv = m.mix(m.noise(22, 2), (.46, .34, .17), (.70, .58, .34)); c = m.mix(st, g, m.mix(math2(m, 'GREATER_THAN', B, .5), m.mix(m.noise(9, 1), (.004, .08, .08), (.01, .20, .13)), iv)); c = m.mix(ln.outputs[0], c, (.62, .39, .13)); return m.done(c)
    if i == 3: return m.done(m.mix(m.noise(18), (.52, .29, .075), (.88, .58, .22)))
    if i == 4 or i == 24: c = m.mix(math2(m, 'GREATER_THAN', B, .5), (1.0, .60, .22), (.95, .97, 1.0)); return m.done(m.rgb((.02, .02, .02)), (c, math2(m, 'MULTIPLY', A if i == 24 else math2(m, 'ADD', 1.0, 0), 2.2)))
    if i == 5: return m.done(m.photo('sapele_veneer', (3, 3, 3), m.rgb((.30, .145, .058)), .5))
    if i == 6: return m.done(m.mix(m.noise(7), (.004, .080, .075), (.012, .17, .15)))
    if i == 7: return m.done(m.mix(m.noise(60, 6), (.012, .070, .018), (.085, .20, .05)))
    if i == 8: return m.done(m.photo('clay_plaster', 3.4, m.mix(m.noise(5), (.50, .42, .28), (.68, .59, .42)), .3))
    if i == 9: # carved plaster net
        u = m.new('UVMap'); u.uv_map = 'uv0'; mp = m.new('VectorMath', operation='SCALE'); m.L.new(u.outputs[0], mp.inputs[0]); m.L.new(math2(m, 'MAXIMUM', A, 8), mp.inputs['Scale']); v = m.new('TexVoronoi', feature='DISTANCE_TO_EDGE'); v.inputs['Randomness'].default_value = 0; v.inputs['Scale'].default_value = 1; m.L.new(mp.outputs[0], v.inputs[0]); h = m.ramp(v.outputs[0], (.08, 1.0), (.22, 0.0)); m.bump(h, 1, .012); return m.done(m.mix(h, m.mix(math2(m, 'GREATER_THAN', B, .5), (.26, .16, .075), (.01, .12, .075)), (.74, .59, .37)))
    if i == 10: return m.done(m.photo('large_sandstone_blocks_01', 1.9, m.mix(m.noise(3), (.52, .36, .20), (.72, .54, .33)), .8))
    if i == 11: return m.done(m.photo('red_sand', 3, m.rgb((.14, .085, .038)), .5))
    if i == 20: return m.done(m.photo('coast_sand_01', 2.2, m.rgb((.64, .44, .22)), .6))
    if i == 21:
        s_ = m.new('TexWave', bands_direction='Z', wave_profile='SAW'); s_.inputs['Scale'].default_value = 3.4; s_.inputs['Distortion'].default_value = 5; s_.inputs['Detail'].default_value = 5; m.L.new(m.co, s_.inputs[0]); red = m.mix(s_.outputs[1], (.33, .185, .105), (.58, .37, .215)); gr = m.mix(s_.outputs[1], (.17, .15, .125), (.40, .365, .30)); c = m.mix(m.ramp(A, (.35, 0.0), (.75, 1.0)), red, gr); c = m.mix(math2(m, 'GREATER_THAN', A, 1.5), c, (.075, .08, .088)); return m.done(m.photo('cliff_side', 1.5, c, 1.0))
    if i == 22:
        d = m.noise(11, 5); g = m.ramp(math2(m, 'ADD', A, math2(m, 'MULTIPLY', math2(m, 'SUBTRACT', d, .5), .9)), (.36, 0.0), (.62, 1.0)); sand = m.photo('coast_sand_01', 2.4, m.mix(m.noise(4), (.55, .355, .165), (.74, .525, .285)), .7); red = m.photo('red_sand', 2.4, m.mix(m.noise(6), (.30, .125, .055), (.46, .22, .105)), .5); ash = m.photo('aerial_rocks_02', 1.6, m.mix(m.noise(6), (.17, .155, .13), (.36, .33, .285)), .9); c = m.mix(m.ramp(B, (.3, 0.0), (.8, 1.0)), sand, red); c = m.mix(math2(m, 'GREATER_THAN', B, 1.5), c, ash); gr = m.photo('leafy_grass', 3.2, m.mix(m.noise(8), (.095, .175, .032), (.29, .37, .085)), .8); m.bump(m.noise(70, 3), .35, .012); return m.done(m.mix(g, c, gr))
    if i == 23:
        u = m.new('UVMap'); u.uv_map = 'uv0'; w = m.new('TexWave', bands_direction='X', wave_profile='TRI'); w.inputs['Scale'].default_value = 2.86; m.L.new(u.outputs[0], w.inputs[0]); k = math2(m, 'GREATER_THAN', w.outputs[1], .34); wv = m.new('TexWave', bands_direction='Y'); wv.inputs['Scale'].default_value = 60; m.L.new(u.outputs[0], wv.inputs[0]); m.bump(wv.outputs[1], .25, .004); one = math2(m, 'GREATER_THAN', A, .5); two = math2(m, 'GREATER_THAN', A, 1.5); c1 = m.mix(two, m.mix(one, (.66, .52, .33), (.050, .033, .024)), (.38, .050, .032)); c2 = m.mix(two, m.mix(one, (.24, .115, .048), (.22, .13, .075)), (.66, .46, .20)); c = m.mix(k, c2, c1); d = star_tiles(m, 16); ln = m.new('Math', operation='COMPARE'); m.L.new(d, ln.inputs[0]); ln.inputs[1].default_value = 0; ln.inputs[2].default_value = .05; rug = m.mix(ln.outputs[0], (.36, .040, .028), (.66, .44, .16)); return m.done(m.mix(math2(m, 'GREATER_THAN', B, 1.5), c, rug))
    if i == 25:
        c = m.rgb(INK[0])
        for q in range(1, 11): c = m.mix(math2(m, 'GREATER_THAN', A, q-.5), c, INK[q])
        return m.done(m.mix(m.noise(40), m.mix(1, c, (.82, .82, .82), 'MULTIPLY'), c))
    if i == 26: return m.done(m.rgb((0, 0, 0)), (m.mix(m.noise(14), (1.0, .20, .03), (1.0, .70, .22)), 3.0))
    if i == 27:
        z = m.new('SeparateXYZ'); m.L.new(m.co, z.inputs[0]); deep = m.ramp(math2(m, 'ADD', math2(m, 'MULTIPLY', z.outputs[2], 2.2), .25), (.0, (.003, .040, .062)), (.55, (.007, .115, .135)), (1.0, (.030, .27, .27))); n1 = m.noise(17, 6); n2 = m.noise(46, 5); cr = m.ramp(math2(m, 'SUBTRACT', math2(m, 'ADD', z.outputs[2], math2(m, 'MULTIPLY', math2(m, 'SUBTRACT', n1, .5), .16)), A), (.0, 0.0), (.09, 1.0)); n3 = m.noise(9, 7); lace = m.ramp(math2(m, 'ABSOLUTE', math2(m, 'SUBTRACT', math2(m, 'ADD', math2(m, 'MULTIPLY', n2, .35), math2(m, 'MULTIPLY', n3, .65)), .5), 0), (.0, 1.0), (.030, .55), (.085, 0.0)); m.bump(n1, .5, .03); m.bump(n2, .3, .012); return m.done(m.mix(m.mix(1, cr, lace, 'MULTIPLY'), deep, (.90, .95, .92)))
    if i == 30: return m.done(m.mix(m.noise(9), (.02, .10, .12), (.06, .24, .25)))
    if i == 31: return m.done(m.mix(math2(m, 'GREATER_THAN', A, .5), m.photo('palm_tree_bark', 5, m.rgb((.30, .19, .105)), 1.0), m.photo('bark_brown_02', 5, m.rgb((.22, .135, .075)), 1.0)))
    if i == 32: return m.done(m.mix(m.noise(24, 4, (3, 3, .5)), (.16, .45, .45), (.92, .97, .95)), (m.rgb((.6, .8, .8)), .10))
    if i == 33: return m.done(m.rgb((.86, .88, .90)), (m.rgb((.6, .7, .8)), .10))
    if i == 34:
        k = m.ramp(A, (.42, 0.0), (.62, 1.0)); gw = m.new('Math', operation='PINGPONG'); m.L.new(math2(m, 'MULTIPLY', A, 34), gw.inputs[0]); gw.inputs[1].default_value = .5; m.bump(m.noise(26, 6), .4, .015); top = m.mix(m.noise(9, 6), (.022, .042, .058), (.07, .11, .135)); bel = m.mix(math2(m, 'GREATER_THAN', gw.outputs[0], .14), (.20, .22, .22), (.48, .51, .50)); c = m.mix(m.mix(1, k, m.ramp(B, (.70, 1.0), (.74, 0.0)), 'MULTIPLY'), top, bel); ey = math2(m, 'ADD', math2(m, 'POWER', math2(m, 'MULTIPLY', math2(m, 'SUBTRACT', B, .27), 1.1), 2), math2(m, 'POWER', math2(m, 'MULTIPLY', math2(m, 'SUBTRACT', A, .36), .8), 2)); c = m.mix(math2(m, 'LESS_THAN', ey, .00046), c, (.5, .5, .48)); c = m.mix(math2(m, 'LESS_THAN', ey, .00021), c, (.004, .004, .004)); return m.done(c)
    if i == 40: # wool: twisted yarn
        u = m.new('UVMap'); u.uv_map = 'uv0'; w = m.new('TexWave', bands_direction='DIAGONAL', wave_profile='SIN'); w.inputs['Scale'].default_value = 26; w.inputs['Distortion'].default_value = 1.5; m.L.new(u.outputs[0], w.inputs[0]); m.bump(w.outputs[1], .9, .012); m.bump(m.noise(90, 3), .5, .006); c = m.rgb(INK[0])
        for q in range(1, 11): c = m.mix(math2(m, 'GREATER_THAN', A, q-.5), c, INK[q])
        return m.done(m.mix(w.outputs[1], m.mix(1, c, (.45, .42, .40), 'MULTIPLY'), m.mix(1, c, (1.15, 1.15, 1.1), 'MULTIPLY')))
    return m.done(m.rgb((.5, .5, .5)))
KIND = {6: 1, 27: 1, 32: 2, 24: 3, 26: 3, 4: 3, 3: 4, 30: 5}
# ---------- leaves: four pictures of real sprigs
def leafmesh(L, W, curl, n=9): # a leaf along +y with a fold and a tip that bends down
    t = np.linspace(0, 1, n)[:, None]; u = np.linspace(-1, 1, 5)[None]; w = W*np.sin(pi*np.clip(t, 0, 1)**.8)**.9+.0005; return grid(np.stack([u*w, t*L*np.ones_like(u), curl*L*(t*(1-t)*1.6)+np.abs(u)*w*.45], -1))
def do_wra9():
    s = reset(200); R = random.Random(4); s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 512; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = (0, 0, 5); w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (1, 1, 1, 1); next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = .8; l = bpy.data.lights.new('s', 'SUN'); l.energy = 1.6; l.angle = .4; q = bpy.data.objects.new('s', l); s.collection.objects.link(q); q.rotation_euler = (.5, .35, 0)
    def green(n, a, b):
        m = M(n); g = m.new('NewGeometry'); f = m.mix(g.outputs['Random Per Island'], a, b); u = m.new('UVMap'); return m.done(m.mix(m.noise(9), f, m.mix(1, f, (1.35, 1.3, 1.1), 'MULTIPLY')))
    G = green('g', (.10, .20, .035), (.27, .42, .10)); F = green('f', (.10, .23, .06), (.24, .42, .12)); Gr = green('gr', (.16, .27, .05), (.42, .52, .14)); st = M('stem'); st = st.done(st.rgb((.16, .10, .05)))
    def put(cell, items, mat): V, F_, n = [], [], 0; cx, cy = (cell % 2)-.5, .5-(cell//2); [(V.append(np.asarray(v)+np.array([cx, cy, 0])), F_.append(np.asarray(f)+k)) for (v, f), k in zip(items, np.cumsum([0]+[len(i[0]) for i in items[:-1]]))]; mesh('x', np.concatenate(V), np.concatenate(F_)).data.materials.append(mat)
    def turn(v, a, tilt=0, at=(0, 0, 0), roll=0): X = Matrix.Translation(at) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Rotation(roll, 4, 'Y'); X = np.array(X); return v @ X[:3, :3].T+X[:3, 3]
    for cell, L, W, n in ((0, .20, .052, 46), (1, .25, .088, 30)): # sprigs: olive-like, broad
        it = []
        for i in range(n): r = .30*math.sqrt(R.random()); a = R.uniform(0, 6.283); v, f = leafmesh(L*R.uniform(.75, 1.15), W*R.uniform(.8, 1.1), R.uniform(-.5, .5)); it.append((turn(v, a+R.uniform(-.7, .7)-pi/2, R.uniform(-.5, .5), (r*math.cos(a)-.06*math.cos(a), r*math.sin(a)-.06*math.sin(a), R.uniform(-.1, .1)), R.uniform(-.5, .5)), f))
        put(cell, it, G)
    it = [] # palm frond: grows to the top of the cell
    for i in range(62): t = .06+.93*i/61; sd = 1 if i % 2 else -1; ln = .44*math.sin(pi*min(1, .16+t*.80))**.75; v, f = leafmesh(ln, .0135, -.25, 6); it.append((turn(v, -sd*(1.18-.62*t), 0, (0, -.49+t*.94, 0), sd*.5), f))
    put(2, it, F); y = np.linspace(-.49, .47, 12); w_ = np.linspace(.011, .003, 12); a = np.linspace(0, pi, 5); v, f = grid(np.stack([-w_[:, None]*np.cos(a)[None], y[:, None]*np.ones((1, 5)), w_[:, None]*np.sin(a)[None]+.01], -1)); put(2, [(v, f)], F)
    it = [] # grass tuft
    for i in range(44): x = R.uniform(-.30, .30); v, f = leafmesh(R.uniform(.45, .94), .0165, 0, 9); v[:, 0] += (v[:, 1]**2)*R.uniform(-.55, .55)*1.1; it.append((np.clip(v+np.array([x*.7, -.49, R.uniform(-.05, .05)]), -.49, .49), f))
    put(3, it, Gr); s.render.filepath = H+'/out/wra9.exr'; bpy.ops.render.render(write_still=True)
# ---------- one model
def shrink(o, room): # the walls and the floor of a room are far away: fewer dots for them
    if not room: return
    import bmesh; b = bmesh.from_edit_mesh(o.data); ul = b.loops.layers.uv.active
    for f in b.faces:
        c = f.calc_center_median(); w = c.y > .86 or c.z < .001 or f.calc_area() > 1.2
        for l_ in f.loops: l_[ul].uv = l_[ul].uv*(.34 if w else 1.)
    bmesh.update_edit_mesh(o.data)
def tube(path, r0, r1, seg=7):
    P = np.array(path, float); n = len(P); T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; ref = np.where(np.abs(T_[:, 1:2]) > .9, [[1., 0, 0]], [[0, 1., 0]]); b = np.cross(T_, ref); b /= np.linalg.norm(b, axis=1)[:, None]; k = np.cross(b, T_); a = np.linspace(0, 2*pi, seg, endpoint=False); r = np.linspace(r0, r1, n)[:, None, None] if np.isscalar(r0) else np.asarray(r0)[:, None, None]; return grid(P[:, None]+(b[:, None]*np.cos(a)[None, :, None]+k[:, None]*np.sin(a)[None, :, None])*r, True)
def ball(p, r, n=5): t = np.linspace(.01, pi-.01, n); f = np.linspace(0, 2*pi, 7, endpoint=False); return grid(np.stack([p[0]+r*np.sin(t)[:, None]*np.cos(f)[None], p[1]+r*np.cos(t)[:, None]*np.ones((1, 7)), p[2]+r*np.sin(t)[:, None]*np.sin(f)[None]], -1), True)
def do(id):
    global PLASTER, ROOM
    t0 = time.time(); s = reset(140); J = json.load(open(f'{H}/in/{id}.json')); PLASTER = J.get('plaster', PLASTER); room = ROOM = 'screen' in J; raw = np.fromfile(f'{H}/in/{id}.bin', np.uint8); n, m = J['n'], J['m']; fl = raw[:n*48].view(np.float32); P, Nn, uv, A = fl[:n*3].reshape(-1, 3).astype(float), fl[n*3:n*6].reshape(-1, 3), fl[n*6:n*8].reshape(-1, 2), fl[n*8:].reshape(-1, 4); I = raw[n*48:].view(np.uint32).reshape(-1, 3).astype(int); R = random.Random(id); rr = np.random.default_rng(len(id)*7+ord(id[0]))
    V, UV, AT, F, sm = [P], [uv], [A], [I], []; cnt = n
    def add(v, f, mid, a=0, b=0, u=None): nonlocal cnt; V.append(np.asarray(v)); UV.append(np.zeros((len(v), 2)) if u is None else u); AT.append(np.tile([mid, a, b, 1.], (len(v), 1))); f = np.asarray(f); f = np.concatenate([f[:, :3], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f; F.append(f+cnt); cnt += len(v)
    cards = [] # foliage: centre, half axes t and w, normal, cell, strip
    def card(c, t, w, nn, cell): cards.append((np.array([c-t-w, c+t-w, c+t+w, c-t+w]), np.tile(nn, (4, 1)), cell, np.array([[0, 0], [1, 0], [1, 1], [0, 1.]])))
    for p in J['props']:
        o = np.array([p['x'], p['y'], p['z']]); c, s_ = math.cos(p['ry']), math.sin(p['ry']); Ry = np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]); W = lambda v, k=1: (np.asarray(v, float)*k) @ Ry.T+o
        if p['k'] == 'tree':
            k = p['s']; v, f = tube([(0, 0, 0), (.010, .08, .004), (.004, .16, .012), (.02, .30, 0)], .036, .017, 8); a = np.arctan2(v[:, 0], v[:, 2]); v[:, 0] *= 1+.8*np.exp(-v[:, 1]*40); v[:, 2] *= 1+.8*np.exp(-v[:, 1]*40); add(W(v, k), f, 31, 1)
            for q in (((.004, .17, .01), (.07, .28, .03), (.12, .38, .05)), ((.004, .15, .01), (-.06, .25, -.02), (-.11, .36, -.04)), ((.006, .20, .01), (.03, .30, .08), (.03, .38, .13)), ((.006, .19, 0), (-.01, .28, -.07), (-.02, .37, -.13))): v, f = tube(q, .013, .005, 5); add(W(v, k), f, 31, 1)
            B = [(.02, .46, 0, .150), (.14, .41, .05, .105), (-.13, .40, -.03, .110), (.03, .41, .13, .10), (-.02, .40, -.14, .10), (.05, .57, .02, .09)]; C = np.array([.01, .40, 0]); nl = int(120*max(.55, min(1.35, k))); cell = 1 if p['fruit'] >= 0 or p['tone'] > .6 else 0
            for i in range(nl):
                b = B[i % 6]; d = rr.normal(size=3); d /= np.linalg.norm(d)
                if d[1] < -.72: d[1] *= -1
                e = np.array(b[:3])+d*np.array([1, .88, 1])*b[3]*rr.uniform(.45, 1.12); sh = e-C; sh /= np.linalg.norm(sh); t = np.cross(rr.normal(size=3), d); t /= np.linalg.norm(t); w = np.cross(d, t)+d*rr.uniform(-.7, .7); w /= np.linalg.norm(w); z = .072*rr.uniform(.8, 1.25)*(1 if k > .7 else 1.15); card(W(e, k), (t*z*k) @ Ry.T, (w*z*k) @ Ry.T, (sh*.75+d*.45) @ Ry.T, cell)
            if p['fruit'] >= 0:
                for i in range(14): b = B[i % 6]; a = i*2.4; v, f = ball(np.array([b[0]+math.sin(a)*b[3]*1.05, b[1]-.03+math.cos(i)*.05, b[2]+math.cos(a)*b[3]*1.05]), .0155); add(W(v, k), f, 25, p['fruit'])
        else:
            hh = p['s']; L = p['lean']*hh; tt = np.linspace(0, 1, 15); r = (.034-.013*tt+.010*np.exp(-tt*14))*(.5+hh*.5)*(1+.10*(np.arange(15) % 2)); v, f = tube(np.stack([L*tt*tt, hh*tt, 0*tt], 1), r, None, 9); add(W(v), f, 31, 0); nf, Rr = 19, .13+hh*.36
            for i in range(nf):
                a = i*2.399963; up = 1.05-1.35*i/nf; l = Rr*rr.uniform(.88, 1.10); out = lambda v: l*v*(1-.12*v); sd = np.array([math.cos(a), 0, -math.sin(a)]); fw = np.array([math.sin(a), 0, math.cos(a)]); ns = 5; pt = [np.array([L, hh, 0])+fw*out(v)+np.array([0, l*(up*v-1.02*v*v), 0]) for v in np.linspace(0, 1, ns+1)]; wd = l*.30
                for j in range(ns):
                    a0, a1 = pt[j], pt[j+1]; g = a1-a0; nn = np.cross(g, sd); nn = nn/np.linalg.norm(nn)*(1 if nn[1] < 0 else 1); nn = nn if nn[1] > 0 else -nn
                    for e in (-1, 1): d = np.array([0, -wd*.42, 0]); q = np.array([a0, a0+e*sd*wd+d, a1+e*sd*wd+d, a1]); ns_ = (nn*.6+fw*.35+np.array([0, .5, 0])+e*sd*.3); u = np.array([[.5, j/ns], [.5+.5*e, j/ns], [.5+.5*e, (j+1)/ns], [.5, (j+1)/ns]]); cards.append((W(q), np.tile((ns_/np.linalg.norm(ns_)) @ Ry.T, (4, 1)), 2, u))
            if p['dates']:
                for g in (.5, 2.4, 4.2, 5.5):
                    for i in range(6): e = i*2.4; w = .020*(1-i/9); v, f = ball(np.array([L+math.sin(g)*.060+math.sin(e)*w, hh-.045-i*.013, math.cos(g)*.060+math.cos(e)*w]), .0135, 4); add(W(v), f, 25, 4)
    # grass tufts on the green ground
    fc = P[I]; g_ = (A[I][:, :, 0].min(1) == 22) & (A[I][:, :, 0].max(1) == 22); nr = np.cross(fc[:, 1]-fc[:, 0], fc[:, 2]-fc[:, 0]); ar = np.linalg.norm(nr, axis=1)/2; up = np.abs(nr[:, 1])/(2*ar+1e-12); wt = ar*g_*(A[I][:, :, 1].mean(1) > .55)*(up > .6); water = P[(A[:, 0] == 6)]; at_ = float(wt.sum())
    if at_ > .02:
        num = int(min(760, 420*at_)); ix = rr.choice(len(I), num, p=wt/wt.sum()); bc = rr.dirichlet((1, 1, 1), num); pts = (fc[ix]*bc[:, :, None]).sum(1)
        for q in pts:
            if len(water) and np.min(np.hypot(water[:, 0]-q[0], water[:, 2]-q[2])) < .035 or math.hypot(q[0], q[2]) > .95: continue
            a = rr.uniform(0, pi); h = rr.uniform(.013, .027)*(1.5 if rr.random() < .10 else 1); d = np.array([math.cos(a), 0, math.sin(a)]); card(q+np.array([0, h*.92, 0]), d*h*.95, np.array([d[2]*.15*h, h, -d[0]*.15*h]), np.array([0, 1, .12]), 3)
    V, UV, AT, F = np.concatenate(V), np.concatenate(UV), np.concatenate(AT), np.concatenate(F); ar = np.linalg.norm(np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]), axis=1); F = F[ar > 1e-9]; o = mesh('solid', Tm(V), F, UV); me = o.data; ids = AT[F[:, 0], 0].round().astype(int); used = sorted(set(ids)); [me.materials.append(make(i)) for i in used]; me.polygons.foreach_set('material_index', [used.index(i) for i in ids])
    lv0 = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv0)
    for nme, c in (('mA', 1), ('mB', 2)): a = me.attributes.new(nme, 'FLOAT', 'CORNER'); a.data.foreach_set('value', AT[lv0, c].astype(np.float32))
    # keep the sculptor's soft normals where they exist
    vn = np.zeros((len(V), 3)); vn[:n] = Nn; fx = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); acc = np.zeros((len(V), 3)); [np.add.at(acc, F[:, k], fx) for k in range(3)]; vn[n:] = acc[n:]; ln = np.linalg.norm(vn, axis=1); vn[ln < 1e-9] = (0, 1, 0); vn /= np.maximum(np.linalg.norm(vn, axis=1), 1e-9)[:, None]
    # which side of each surface faces the open air (the sculptor's shader did not care): vote per connected piece
    from mathutils.bvhtree import BVHTree
    import mathutils
    tv = Tm(V); n0_ = len(tv); lid = [] if room or id in ('sniya', 'nezg') else Tm(np.array([(-1.3, -.108, -1.3), (1.3, -.108, -1.3), (1.3, -.108, 1.3), (-1.3, -.108, 1.3)])).tolist(); bv = BVHTree.FromPolygons(tv.tolist()+lid, F.tolist()+([(n0_, n0_+1, n0_+2), (n0_, n0_+2, n0_+3)] if lid else [])); par = np.arange(len(V))
    ky = np.unique(np.round(V, 5), axis=0, return_inverse=True)[1].ravel(); par = np.arange(ky.max()+1); Fk = ky[F]
    ny = vn[F].mean(1); ny /= np.maximum(np.linalg.norm(ny, axis=1), 1e-9)[:, None]; co_ = (ny[:, None]*vn[F]).sum(-1).min(1)
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for t_ in F: # join by the sculptor's own vertices, not by position: pieces that touch stay apart
        pass
    pv = np.arange(len(V))
    def rv(i):
        while pv[i] != i: pv[i] = pv[pv[i]]; i = pv[i]
        return i
    for t_ in F.tolist():
        r0 = rv(t_[0])
        for q_ in t_[1:]: pv[rv(q_)] = r0
    comp = np.array([rv(i) for i in F[:, 0].tolist()]); dirs = rr.normal(size=(10, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; score = np.zeros(len(F)); cen = V[F].mean(1); arx = np.linalg.norm(fx, axis=1)
    for i in range(len(F)):
        nn = Tm(ny[i]); c_ = Tm(cen[i])
        for d in dirs:
            k_ = float(d @ nn); d2 = d if k_ > 0 else -d
            for sg in (1, -1):
                h_ = bv.ray_cast(Vector(c_+nn*sg*.0016), Vector(d2*sg), .8); score[i] += sg*(1. if h_[0] is None else h_[3]/.8*.7)
    tot = np.zeros(len(V)); np.add.at(tot, comp, score*arx); am = np.zeros(len(V)); np.add.at(am, comp, arx); mas = np.arange(len(V)) < J.get('mason', 0); inv = tot[comp] < np.where(mas[comp], -5., -1.1)*am[comp]; gf = np.isin(AT[F[:, 0], 0].round(), (20, 22)) & ~mas[comp]; gy = np.zeros(len(V)); np.add.at(gy, comp[gf], (ny[:, 1]*arx)[gf]); inv = np.where(gf, gy[comp] < 0, inv); bv_ = np.zeros(len(V), bool); bv_[F[inv].ravel()] = True; vn[bv_] *= -1
    flip = (fx*vn[F[:, 0]]).sum(1) < 0; F2 = F.copy(); F2[flip] = F2[flip][:, ::-1]; bad = flip.nonzero()[0]; [me.polygons[int(i)].flip() for i in bad]; me.update(); me.normals_split_custom_set_from_vertices(Tm(vn).astype(np.float32).tolist()); ca_ = me.attributes.new('nrm', 'FLOAT_VECTOR', 'CORNER'); lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv); ca_.data.foreach_set('vector', Tm(vn)[lv].astype(np.float32).ravel())
    # foliage
    cards_n = len(cards); cards.sort(key=lambda c: c[2] == 3); ng_ = sum(c[2] == 3 for c in cards); fos = []
    if cards_n:
        cv = np.concatenate([c[0] for c in cards]); cn = np.concatenate([c[1] for c in cards]); cn /= np.linalg.norm(cn, axis=1)[:, None]; cu = np.concatenate([(np.array([(c[2] % 2)*.5, .5-(c[2]//2)*.5])+np.clip(c[3], .012, .988)*.5) for c in cards])
        leafm = bpy.data.materials.new('leaf'); leafm.use_nodes = True; N_, L_ = leafm.node_tree.nodes, leafm.node_tree.links; out = next(x for x in N_ if x.type == 'OUTPUT_MATERIAL'); tx = N_.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(H+'/out/wra9.exr', check_existing=True); d = N_.new('ShaderNodeBsdfDiffuse'); tr = N_.new('ShaderNodeBsdfTranslucent'); a1 = N_.new('ShaderNodeMixShader'); a1.inputs[0].default_value = .35; tp = N_.new('ShaderNodeBsdfTransparent'); a2 = N_.new('ShaderNodeMixShader'); L_.new(tx.outputs[0], d.inputs[0]); L_.new(tx.outputs[0], tr.inputs[0]); L_.new(d.outputs[0], a1.inputs[1]); L_.new(tr.outputs[0], a1.inputs[2]); L_.new(tx.outputs[1], a2.inputs[0]); L_.new(tp.outputs[0], a2.inputs[1]); L_.new(a1.outputs[0], a2.inputs[2]); L_.new(a2.outputs[0], out.inputs[0])
        for q0, q1 in ((0, cards_n-ng_), (cards_n-ng_, cards_n)):
            if q1 == q0: continue
            fo = mesh('fo', Tm(cv[q0*4:q1*4]), np.arange((q1-q0)*4).reshape(-1, 4), cu[q0*4:q1*4]); fo.data.normals_split_custom_set_from_vertices(Tm(cn[q0*4:q1*4]).astype(np.float32).tolist()); fo.data.materials.append(leafm); fo.visible_shadow = q0 == 0 and ng_ != cards_n; fos.append(fo)
    # light: the sun and sky of this story
    sun, sc, sk, hr, nt = (np.array(J[k]) for k in ('sun', 'sunCol', 'sky', 'hor', 'night')); l = bpy.data.lights.new('s', 'SUN'); l.energy = pi*float(sc.max())*1.08; l.color = tuple(sc/sc.max()); l.angle = .05; q = bpy.data.objects.new('s', l); s.collection.objects.link(q); q.rotation_euler = (-Vector(Tm(sun))).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; N_, L_ = w.node_tree.nodes, w.node_tree.links; b = next(x for x in N_ if x.type == 'BACKGROUND'); g = N_.new('ShaderNodeNewGeometry'); z = N_.new('ShaderNodeSeparateXYZ'); L_.new(g.outputs['Incoming'], z.inputs[0]); mr = N_.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .9; mr.inputs[2].default_value = -.3; L_.new(z.outputs[2], mr.inputs[0]); cr = N_.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; f0 = .17*(1-nt)+.12*nt; e[0].position = 0; e[0].color = (*(sk*.95+f0), 1); e[1].position = 1; e[1].color = (*(hr*.30+.06), 1); m1 = e.new(.68); m1.color = (*(hr*.70+sk*.35+.07), 1); L_.new(mr.outputs[0], cr.inputs[0]); L_.new(cr.outputs[0], b.inputs[0])
    for x, y, zz, k in J['lamps']:
        if k <= 0: continue
        l = bpy.data.lights.new('p', 'POINT'); l.energy = .55*k*float(.55+.70*nt); l.color = (1, .66, .30); l.shadow_soft_size = .035; q = bpy.data.objects.new('p', l); s.collection.objects.link(q); q.location = Tm(np.array([x, y, zz]))
    if room: # the sun comes through
        l0_ = next(x for x in s.collection.objects if x.type == 'LIGHT' and x.data.type == 'SUN'); l0_.data.angle = .0045 # a carved wooden screen; the rug hangs in front and throws its shade
        zs = 9.2; W_, H_ = 8., 4.6; px_ = 280; yy, xx = np.mgrid[0:int(H_*px_), 0:int(W_*px_)]; qx, qy = (xx+.5)/px_-W_/2, (yy+.5)/px_-H_/2; wx = np.mod(qx+1.12, 2.24)-1.12; arch = np.maximum(np.maximum(np.hypot(wx, np.maximum(qy-.95, 0))-.98, -qy-1.55), np.abs(qx)-3.3); st8 = lambda a, b, rr_: np.minimum(np.maximum(np.abs(a), np.abs(b)), (np.abs(a)+np.abs(b))*.7071)-rr_; fr = lambda v: v-np.floor(v)-.5; hole = (np.minimum(st8(fr(qx*3.1), fr(qy*3.1), .27), st8(fr(qx*3.1+.5), fr(qy*3.1+.5), .115)) < 0) & (arch < 0)
        im_ = bpy.data.images.new('scr', hole.shape[1], hole.shape[0], alpha=False, float_buffer=True); im_.colorspace_settings.name = 'Non-Color'; im_.pixels.foreach_set(np.repeat(hole[..., None].astype(np.float32), 4, 2).ravel()); im_.update(); of = sun[:2]/sun[2]*(zs+.9)+np.array([-.05, 1.80]); co_s = [(of[0]+a*W_/2, of[1]+b*H_/2, zs) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; scr = mesh('scr', Tm(np.array(co_s)), [(0, 1, 2, 3)], np.array([[0, 0], [1, 0], [1, 1], [0, 1]]), False); mt = bpy.data.materials.new('scr'); mt.use_nodes = True; N_, L_ = mt.node_tree.nodes, mt.node_tree.links; N_.clear(); t_ = N_.new('ShaderNodeTexImage'); t_.image = im_; a_ = N_.new('ShaderNodeBsdfTransparent'); b_ = N_.new('ShaderNodeBsdfDiffuse'); b_.inputs[0].default_value = (0, 0, 0, 1); m_ = N_.new('ShaderNodeMixShader'); o_ = N_.new('ShaderNodeOutputMaterial'); L_.new(t_.outputs[0], m_.inputs[0]); L_.new(b_.outputs[0], m_.inputs[1]); L_.new(a_.outputs[0], m_.inputs[2]); L_.new(m_.outputs[0], o_.inputs[0]); scr.data.materials.append(mt)
        big = 30.; fr_ = [(of[0]+x, of[1]+y, zs) for x, y in ((-big, -big), (big, -big), (big, -H_/2), (-big, -H_/2), (-big, H_/2), (big, H_/2), (big, big), (-big, big), (-W_/2, -H_/2), (-W_/2, H_/2), (W_/2, -H_/2), (W_/2, H_/2))]; pan = mesh('pan', Tm(np.array(fr_)), [(0, 1, 2, 3), (4, 5, 6, 7), (3, 8, 9, 4), (10, 2, 5, 11)], smooth=False); dk = M('dk'); pan.data.materials.append(dk.done(dk.rgb((0, 0, 0))))
        RW_, Y0_, Y1_ = .26*7+.30, .46, .59+.158*16; rug = mesh('rug', Tm(np.array([(-RW_/2, Y0_, .03), (RW_/2, Y0_, .03), (RW_/2, 3.55, .03), (-RW_/2, 3.55, .03)])), [(0, 1, 2, 3)], np.array([[0, 0], [1, 0], [1, 1], [0, 1.]]), False); rm = M('rug'); rug.data.materials.append(rm.done(rm.rgb((.25, .06, .04))))
    # unwrap and bake
    lm = me.uv_layers.new(name='lm'); me.uv_layers.active = lm; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.00002, use_sharp_edge_from_normals=False); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0015, scale_to_bounds=False, area_weight=.3); bpy.ops.uv.average_islands_scale(); shrink(o, room); bpy.ops.uv.pack_islands(shape_method='CONCAVE', rotate=True, margin_method='FRACTION', margin=.0012); bpy.ops.object.mode_set(mode='OBJECT'); q_ = np.empty(len(me.loops)*3, np.float32); me.attributes['nrm'].data.foreach_get('vector', q_); me.normals_split_custom_set(q_.reshape(-1, 3).tolist()); im = bpy.data.images.new('b', S, S, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
    for mt in me.materials: t = mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; mt.node_tree.nodes.active = t; t.select = True
    for mt in me.materials: # uv0 stays the uv of the patterns
        for x in mt.node_tree.nodes:
            if x.type == 'UVMAP': x.uv_map = 'uv0'
    s.render.bake.margin_type = 'EXTEND'; t1 = time.time()
    if room:
        bg = next(x for x in s.world.node_tree.nodes if x.type == 'BACKGROUND'); sun_ = next(x for x in s.collection.objects if x.type == 'LIGHT' and x.data.type == 'SUN'); pts = [x for x in s.collection.objects if x.type == 'LIGHT' and x.data.type == 'POINT']
        def two(f): bg.inputs[1].default_value = 0; [setattr(x, 'hide_render', True) for x in pts]; a = f(); bg.inputs[1].default_value = 1; [setattr(x, 'hide_render', False) for x in pts]; sun_.hide_render = scr.hide_render = pan.hide_render = True; b = f(); sun_.hide_render = scr.hide_render = pan.hide_render = False; return a+b
    def bake(smp, **k): s.cycles.samples = max(1, int(smp)); bpy.ops.object.bake(margin=5, use_clear=True, **k); a = np.empty(S*S*4, np.float32); im.pixels.foreach_get(a); return a.reshape(S, S, 4)[..., :3].copy()
    print('prep', round(t1-t0), flush=True); alb = bake(5, type='DIFFUSE', pass_filter={'COLOR'}); emi = bake(2, type='EMIT') if set(used) & {4, 24, 26, 32, 33} else 0; print('colour', round(time.time()-t1), flush=True); lum = bake(30*Q, type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}) if not room else two(lambda: bake(30*Q, type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})); ta = time.time(); a = alb*denoise(lum, alb)+emi; print('denoise', round(time.time()-ta), flush=True); bpy.context.window.scene = s; t2 = time.time()
    fc_ = np.zeros((0, 3))
    if fos: # light on every leaf corner: a tiny white triangle stands there, turned like the leaf cluster
        s.cycles.samples = max(8, int(48*Q)); nn_ = cn.copy(); a_ = np.cross(nn_, np.where(np.abs(nn_[:, 1:2]) > .9, [[1., 0, 0]], [[0, 1., 0]])); a_ /= np.linalg.norm(a_, axis=1)[:, None]; b_ = np.cross(nn_, a_); mid_ = np.repeat(cv.reshape(-1, 4, 3).mean(1), 4, 0); q_ = cv*.8+mid_*.2+nn_*.004; tv_ = np.stack([q_+a_*.003, q_-a_*.0015+b_*.0026, q_-a_*.0015-b_*.0026], 1).reshape(-1, 3); px = mesh('px', Tm(tv_), np.arange(len(tv_)).reshape(-1, 3), smooth=False); wm = M('px'); px.data.materials.append(wm.done(wm.rgb((.8, .8, .8))))
        px.visible_shadow = px.visible_diffuse = px.visible_glossy = px.visible_transmission = False
        bpy.ops.object.select_all(action='DESELECT'); px.select_set(True); bpy.context.view_layer.objects.active = px; ca = px.data.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); px.data.color_attributes.active_color = ca; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True); x = np.empty(len(px.data.loops)*4, np.float32); px.data.color_attributes['c'].data.foreach_get('color', x); x = x.reshape(-1, 4, 3, 4)[..., :3].mean(2); fc_ = (x*.6+x.mean(1, keepdims=True)*.4).reshape(-1, 3)
    if room: # the light that falls on the rug
        im2 = bpy.data.images.new('r', 384, 576, float_buffer=True, alpha=False); im2.colorspace_settings.name = 'Non-Color'; t = rug.data.materials[0].node_tree.nodes.new('ShaderNodeTexImage'); t.image = im2; rug.data.materials[0].node_tree.nodes.active = t; bpy.ops.object.select_all(action='DESELECT'); rug.select_set(True); bpy.context.view_layer.objects.active = rug; rug.data.uv_layers.active = rug.data.uv_layers[0]
        def rb(): s.cycles.samples = int(160*Q); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=2, use_clear=True); a = np.empty(384*576*4, np.float32); im2.pixels.foreach_get(a); return a.reshape(576, 384, 4)[..., :3].copy()
        rl = two(rb); np.save(f'{H}/out/{id}_rug.npy', denoise(rl, np.ones_like(rl)*.5))
    me = o.data; me.calc_loop_triangles(); tri = np.empty(len(me.loop_triangles)*3, np.int32); me.loop_triangles.foreach_get('loops', tri); pi_ = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('polygon_index', pi_); nl = len(me.loops); vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co); co = Bm(co.reshape(-1, 3))[vi]; no = np.empty(nl*3, np.float32); me.corner_normals.foreach_get('vector', no); no = Bm(no.reshape(-1, 3)); u = np.empty(nl*2, np.float32); me.uv_layers['lm'].data.foreach_get('uv', u); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi); lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); mid = np.array(used)[np.repeat(mi, lt)]; mA = np.empty(len(me.loops), np.float32); me.attributes['mA'].data.foreach_get('value', mA); kd = np.array([KIND.get(i, 0) for i in mid]); kd[(mid == 2) & room] = 6; kd[(mid == 25) & (np.abs(mA-3) < .3)] = 4
    np.savez_compressed(f'{H}/out/{id}.npz', img=a, P=co, N=no, uv=u.reshape(-1, 2), kind=kd, tri=tri, fP=cv if fos else fc_, fUV=cu if fos else np.zeros((0, 2)), fC=fc_*np.repeat(np.array([[.50, .66, .52], [.52, .64, .50], [.72, .80, .74], [.50, .56, .42]])[[c[2] for c in cards]]*np.random.default_rng(3).uniform(.80, 1.18, (cards_n, 1)), 4, 0) if cards_n else fc_); print(id, 'faces', len(F), 'cards', cards_n, f'uv {t1-t0:.0f}s bake {t2-t1:.0f}s leaves {time.time()-t2:.0f}s', flush=True)
for a in sys.argv[1:]: do_wra9() if a == 'wra9' else do(a)
