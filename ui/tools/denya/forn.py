# "L-forn": Blender (Cycles) bakes a Model (bni.py) into pictures the page can read:
#   <name>-c: colour (square root), <name>-n: carving + rounded edges as slopes (r, g) and gloss (b), <name>-l: light: r = open sky, g = its own lamps, b = sun bounced around
# Colours come from the pattern sheets (zowaq.py) and from CC0 scans (README.md). Nothing is lit by hand.
import bpy, math, os, sys, json, struct, time, numpy as np, cv2
from bni import Model, layout
HERE = os.environ.get('DENYA', '/home/claude/blend'); PAT, TEX = HERE+'/pat/', HERE+'/tex/'
T = lambda P: np.column_stack([P[:, 0], -P[:, 2], P[:, 1]])  # three.js axes -> Blender's

# ---------- materials ----------
class G:
    """node graph helper"""
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.uv = s.new('ShaderNodeUVMap', uv_map='m').outputs[0]; a = s.new('ShaderNodeAttribute', attribute_name='tint'); q = s.new('ShaderNodeSeparateColor'); s.link(a.outputs['Color'], q.inputs[0]); s.warm, s.r1, s.r2 = q.outputs; s.pos = s.new('ShaderNodeNewGeometry').outputs['Position']
    def new(s, kind, **k):
        n = s.t.nodes.new(kind)
        for a, b in k.items(): setattr(n, a, b)
        return n
    def link(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.link(v, sock)
        elif v is not None: sock.default_value = (*v, 1.) if isinstance(v, (tuple, list, np.ndarray)) and len(v) == 3 and sock.type == 'RGBA' else v
    def f(s, op, a, b=None, c=None, clamp=False):
        n = s.new('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is not None: s.put(n.inputs[i], v)
        return n.outputs[0]
    def mix(s, k, a, b, mode='MIX'): n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.put(n.inputs[0], k); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def lerp(s, k, a, b): return s.f('ADD', s.f('MULTIPLY', s.f('SUBTRACT', b, a), k), a) if isinstance(a, bpy.types.NodeSocket) or isinstance(b, bpy.types.NodeSocket) else s.f('MULTIPLY_ADD', k, b-a, a)
    def step(s, x, a, b): n = s.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.put(n.inputs[0], x); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
    def map(s, v, k, off=None, rot=0): n = s.new('ShaderNodeMapping'); s.link(v, n.inputs[0]); n.inputs[3].default_value = k if len(k) == 3 else (*k, 1); n.inputs[2].default_value = (0, 0, rot); return n.outputs[0] if off is None else s.vadd(n.outputs[0], off)
    def vadd(s, a, f): n = s.new('ShaderNodeVectorMath', operation='ADD'); s.link(a, n.inputs[0]); c = s.new('ShaderNodeCombineXYZ'); s.put(c.inputs[0], s.f('MULTIPLY', f, 7.31)); s.put(c.inputs[1], s.f('MULTIPLY', f, 3.77)); s.link(c.outputs[0], n.inputs[1]); return n.outputs[0]
    def noise(s, v, k, detail=4, rough=.55): n = s.new('ShaderNodeTexNoise', noise_dimensions='3D'); s.link(v, n.inputs['Vector']); n.inputs['Scale'].default_value = k; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; return n.outputs[0]
    def img(s, path, v, srgb=True):
        i = bpy.data.images.load(path, check_existing=True); i.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'; i.alpha_mode = 'CHANNEL_PACKED'; n = s.new('ShaderNodeTexImage', image=i, interpolation='Cubic'); s.link(v, n.inputs[0]); return n
    def sheet(s, name, unit, off=(0, 0)):
        W, H, A = map(float, open(f'{PAT}{name}.txt').read().split()); m = s.new('ShaderNodeMapping'); s.link(s.uv, m.inputs[0]); m.inputs[1].default_value = (off[0], off[1], 0); m.inputs[3].default_value = (1/(W*unit), 1/(H*unit), 1); c = s.img(f'{PAT}{name}_c.png', m.outputs[0]); h = s.img(f'{PAT}{name}_h.png', m.outputs[0], False); return c.outputs[0], c.outputs[1], h.outputs[0], A*unit
    def scan(s, name, unit, mean=None, warp=True):
        """scan as shades around 1 (colour) and height 0..1; unit = size of one repeat"""
        v = s.map(s.uv, (1/unit, 1/unit), s.r1 if warp else None); c = s.img(f'{TEX}{name}_diff_2k.jpg', v).outputs[0]; im = cv2.imread(f'{TEX}{name}_diff_2k.jpg'); m = (np.power(im.reshape(-1, 3).astype(float)/255, 2.2).mean(0))[::-1]
        n = s.new('ShaderNodeVectorMath', operation='DIVIDE'); s.link(c, n.inputs[0]); n.inputs[1].default_value = tuple(m); p = f'{TEX}{name}_disp_2k.png'; h = s.img(p, v, False).outputs[0] if os.path.exists(p) else c; return n.outputs[0], h
    def bump(s, h, dist, n=None): b = s.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = dist; s.link(h, b.inputs['Height']); (s.link(n, b.inputs['Normal']) if n is not None else None); return b.outputs[0]
    def ao(s, dist, local=False, n=16): a = s.new('ShaderNodeAmbientOcclusion', samples=n, only_local=local); a.inputs['Distance'].default_value = dist; return a.outputs['AO']
    def bevel(s, r): b = s.new('ShaderNodeBevel', samples=12); b.inputs[0].default_value = r; return b.outputs[0]
    def edge(s, nb):
        g = s.new('ShaderNodeNewGeometry'); d = s.new('ShaderNodeVectorMath', operation='DOT_PRODUCT'); s.link(nb, d.inputs[0]); s.link(g.outputs['Normal'], d.inputs[1]); return s.f('SUBTRACT', 1, d.outputs['Value'])
    def done(s, col, gloss, normal, wear=None, dirt=.62, reach=.07, streak=.0, grime=.16):
        """same weather on everything: soot in the corners, rubbed edges, rain marks, slow changes of shade"""
        a = s.ao(reach); k = s.f('POWER', a, 1.5); big = s.noise(s.pos, 1.7, 5); col = s.mix(1, col, s.new_grey(s.lerp(big, 1-grime, 1+grime)), 'MULTIPLY')
        if streak: v = s.map(s.uv, (26, 1.15), s.r1); w = s.step(s.noise(v, 1, 5, .62), .50, .72); col = s.mix(s.f('MULTIPLY', w, streak), col, s.mix(1, col, (.50, .40, .30), 'MULTIPLY'))
        if wear is not None: e = s.f('MULTIPLY', s.step(s.edge(s.nb), .02, .22), s.step(a, .62, .92)); e = s.f('MULTIPLY', e, s.step(s.noise(s.pos, 34, 4), .30, .60)); col = s.mix(e, col, wear)
        col = s.mix(1, col, s.mix(k, (dirt*.62, dirt*.52, dirt*.42), (1, 1, 1)), 'MULTIPLY'); s.col, s.gloss, s.nor = col, gloss, normal
        s.e = s.new('ShaderNodeEmission'); s.d = s.new('ShaderNodeBsdfDiffuse'); s.out = s.new('ShaderNodeOutputMaterial'); s.put(s.d.inputs[0], col); return s.m
    def new_grey(s, v): c = s.new('ShaderNodeCombineColor'); [s.link(v, c.inputs[i]) for i in range(3)]; return c.outputs[0]
    def mode(s, what):
        for l in list(s.d.inputs['Normal'].links)+list(s.e.inputs[0].links): s.t.links.remove(l)
        if what == 'c': s.put(s.e.inputs[0], s.col); s.link(s.e.outputs[0], s.out.inputs[0])
        elif what == 'g': s.put(s.e.inputs[0], s.gloss if not isinstance(s.gloss, float) else (s.gloss,)*3); s.link(s.e.outputs[0], s.out.inputs[0])
        else:
            if what == 'n': s.link(s.nor, s.d.inputs['Normal'])
            s.link(s.d.outputs[0], s.out.inputs[0])
ROUND = .0055
def base(name): g = G(name); g.nb = g.bevel(ROUND); return g
def m_plaster(name='plaster', scan='yellow_plaster', a=(.82, .68, .47), b=(.62, .41, .225), unit=.95, deep=.010, streak=.35, dirt=.62):
    g = base(name); c, h = g.scan(scan, unit); c2, h2 = g.scan('clay_plaster', .42); col = g.mix(1, g.mix(g.warm, a, b), g.mix(.75, (1, 1, 1), c), 'MULTIPLY'); col = g.mix(.35, col, g.mix(1, col, c2, 'MULTIPLY')); n = g.bump(h, deep, g.nb); n = g.bump(h2, .004, n); return g, g.done(col, .07, n, (.92, .84, .70), streak=streak, dirt=dirt)
def m_white(name='white'):
    g = base(name); v = g.map(g.pos, (1, 1, 1)); w = g.noise(v, 5, 6, .7); vein = g.f('POWER', g.f('SUBTRACT', 1, g.f('ABSOLUTE', g.f('MULTIPLY_ADD', w, 2, -1))), 22); col = g.mix(g.noise(v, 9), (.80, .71, .56), (.90, .83, .68)); col = g.mix(g.f('MULTIPLY', vein, .55), col, (.42, .37, .30)); return g, g.done(col, g.f('SUBTRACT', .72, g.f('MULTIPLY', g.noise(g.pos, 22), .25)), g.bump(g.noise(g.pos, 60), .0006, g.nb), (.95, .92, .85), dirt=.60, streak=.18)
def m_twist(name='twist', girth=2*math.pi*.061, strands=8, pitch=.30):
    """marble cable: strands that wind round the shaft"""
    g = base(name); u = g.new('ShaderNodeSeparateXYZ'); g.link(g.uv, u.inputs[0]); q = g.f('FRACT', g.f('ADD', g.f('DIVIDE', u.outputs[0], girth/strands), g.f('DIVIDE', u.outputs[1], pitch/strands))); x = g.f('ABSOLUTE', g.f('MULTIPLY_ADD', q, 2, -1)); h = g.f('SQRT', g.f('SUBTRACT', 1, g.f('MULTIPLY', g.f('MULTIPLY', x, x), .97))); w = g.noise(g.pos, 6, 6, .7); vein = g.f('POWER', g.f('SUBTRACT', 1, g.f('ABSOLUTE', g.f('MULTIPLY_ADD', w, 2, -1))), 22); col = g.mix(g.noise(g.pos, 9), (.80, .71, .56), (.90, .83, .68)); col = g.mix(g.f('MULTIPLY', vein, .5), col, (.44, .36, .26)); col = g.mix(g.step(h, .22, .75), (.30, .20, .11), col); return g, g.done(col, .55, g.bump(h, .016, g.nb), None, dirt=.60, streak=.18)
def m_blocks(name, scan, unit, col, deep=.02, wear=None, gloss=.06):
    g = base(name); c, h = g.scan(scan, unit, warp=False); return g, g.done(g.mix(1, col, c, 'MULTIPLY'), gloss, g.bump(h, deep, g.nb), wear, dirt=.55, streak=.25)
def m_sheet(name, sheet, unit, tint=None, k=1., dirt=.62, wear=None, off=(0, 0), streak=0.):
    g = base(name); c, a, h, A = g.sheet(sheet, unit, off); col = c if tint is None else g.mix(1, c, tint, 'MULTIPLY'); return g, g.done(col, a, g.bump(h, A*k, g.nb), wear, dirt=dirt, reach=.045, grime=.10, streak=streak)
def m_tile(name='tile'):
    """glazed roof tile: each one its own green, darker where the glaze pools, clay at the broken lip"""
    g = base(name); u = g.new('ShaderNodeSeparateXYZ'); g.link(g.uv, u.inputs[0]); v = g.vadd(g.uv, g.r2); r = g.new('ShaderNodeValToRGB'); g.link(g.r1, r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color = 0, (.004, .085, .046, 1); e[1].position, e[1].color = 1, (.020, .235, .120, 1)
    for p, c in ((.25, (.006, .130, .070, 1)), (.5, (.010, .180, .098, 1)), (.72, (.012, .165, .135, 1)), (.88, (.055, .190, .050, 1))): x = e.new(p); x.color = c
    n = g.noise(v, 26, 5); col = g.mix(1, r.outputs[0], g.new_grey(g.lerp(n, .55, 1.45)), 'MULTIPLY'); chip = g.f('MULTIPLY', g.step(g.noise(v, 60, 4), .50, .62), g.f('SUBTRACT', 1, g.step(u.outputs[1], .002, .024))); run = g.f('MULTIPLY', g.step(g.noise(g.map(v, (60, 9)), 1, 4), .60, .72), .5); k = g.f('MAXIMUM', chip, run); col = g.mix(k, col, (.33, .155, .070)); return g, g.done(col, g.f('MULTIPLY', .92, g.f('SUBTRACT', 1, g.f('MULTIPLY', k, .85))), g.bump(g.noise(v, 45, 3), .0012, g.nb), None, dirt=.34, reach=.035, grime=.18)
def m_wood(name='wood', col=(.23, .098, .036), paint=None):
    g = base(name); c, h = g.scan('sapele_veneer', .30) if os.path.exists(TEX+'sapele_veneer_diff_2k.jpg') else (None, None); b = g.mix(1, col, c, 'MULTIPLY'); n = g.bump(h, .0022, g.nb)
    if paint: k = g.step(g.noise(g.pos, 40, 5), .34, .46); b = g.mix(k, b, g.mix(1, paint, g.new_grey(g.lerp(g.noise(g.pos, 7), .7, 1.3)), 'MULTIPLY'))
    return g, g.done(b, .34, n, (.40, .20, .085), dirt=.42, reach=.05)
def m_opening(name, sheet, unit):
    """door or window drawn on a sheet; the wall shows around it"""
    g = base(name); c, a, h, A = g.sheet(sheet, unit); w, h2 = g.scan('clay_plaster', .42); col = g.mix(g.step(a, .015, .045), g.mix(1, HOUSE, w, 'MULTIPLY'), c); return g, g.done(col, a, g.bump(h, A, g.nb), None, dirt=.62, reach=.03, grime=.10)
HOUSE = (.70, .565, .395)
def m_leafy(name='bush'):
    g = base(name); v = g.new('ShaderNodeTexVoronoi', feature='F1'); g.link(g.pos, v.inputs['Vector']); v.inputs['Scale'].default_value = 55; k = g.step(v.outputs['Distance'], .15, .75); col = g.mix(k, (.095, .200, .040), (.010, .040, .010)); q = g.new('ShaderNodeSeparateColor'); g.link(v.outputs['Color'], q.inputs[0]); col = g.mix(1, col, g.new_grey(g.lerp(q.outputs[0], .55, 1.5)), 'MULTIPLY'); return g, g.done(col, .18, g.bump(g.f('SUBTRACT', 1, k), .012, g.nb), None, dirt=.5)
def m_rug(name='rug', a=(.36, .030, .022), b=(.66, .42, .12)):
    """woven stripes and diamonds"""
    g = base(name); u = g.new('ShaderNodeSeparateXYZ'); g.link(g.uv, u.inputs[0]); X = g.f('DIVIDE', u.outputs[0], .17); Y = g.f('DIVIDE', u.outputs[1], .17); d = g.f('ADD', g.f('ABSOLUTE', g.f('SUBTRACT', g.f('FRACT', g.f('MULTIPLY', X, 3)), .5)), g.f('ABSOLUTE', g.f('SUBTRACT', g.f('FRACT', g.f('MULTIPLY', Y, 3)), .5))); k = g.step(d, .30, .36); w = g.step(g.f('ABSOLUTE', g.f('SUBTRACT', d, .5)), .06, .03); col = g.mix(k, b, a); col = g.mix(w, col, (.78, .70, .54)); e = g.step(g.f('ABSOLUTE', g.f('SUBTRACT', X, .5)), .40, .42); col = g.mix(e, col, (.012, .09, .06)); th = g.noise(g.map(g.uv, (40, 420)), 1, 2); return g, g.done(g.mix(1, col, g.new_grey(g.lerp(th, .6, 1.4)), 'MULTIPLY'), .05, g.bump(th, .002, g.nb), None, dirt=.6)
def m_plain(name, col, gloss=.1): g = base(name); return g, g.done(g.mix(1, col, g.new_grey(g.lerp(g.noise(g.pos, 9), .75, 1.25)), 'MULTIPLY'), gloss, g.nb)
GOLD = (1., .70, .285)
def m_gold(name='gold', sheet=None, unit=.1, k=1., off=(0, 0), gloss=.86):
    """gilt brass: bright on the ridges, brown in the cut lines. sheet: pattern cut in the metal"""
    g = base(name); w = g.noise(g.pos, 38, 5); col = g.mix(1, GOLD, g.new_grey(g.lerp(w, .86, 1.12)), 'MULTIPLY'); n = g.bump(g.noise(g.pos, 130, 3), .00035, g.nb); q = g.lerp(w, gloss-.10, gloss+.06)
    if sheet: c, a, h, A = g.sheet(sheet, unit, off); col = g.mix(g.step(h, .12, .55), g.mix(1, col, (.50, .33, .20), 'MULTIPLY'), col); n = g.bump(h, A*k, n); q = g.f('MULTIPLY', q, g.lerp(g.step(h, .12, .55), .72, 1.))
    return g, g.done(col, q, n, None, dirt=.42, reach=.028, grime=.06)
def m_gilt(name, sheet, unit, off=(0, 0), lo=.30, hi=.46):
    """glass painted with gold: gloss over .5 is gold, under it clear glass"""
    g = base(name); c, a, h, A = g.sheet(sheet, unit, off); k = g.step(h, lo, hi); w = g.noise(g.pos, 46, 4); return g, g.done(g.mix(k, (.80, .95, .86), g.mix(1, GOLD, g.new_grey(g.lerp(w, .84, 1.10)), 'MULTIPLY')), g.lerp(k, .06, .90), g.bump(h, A*.35, g.nb), None, dirt=.9, reach=.01, grime=.02)
def m_clear(name='clear'): g = base(name); return g, g.done((.80, .95, .86), .06, g.nb, None, dirt=.9, reach=.01, grime=.0)
def m_tadelakt(name='tadelakt', a=(.010, .118, .074), b=(.022, .185, .112)):
    """polished lime plaster: slow clouds of shade, soft trowel marks"""
    g = base(name); w = g.noise(g.pos, 1.9, 6, .62); f = g.noise(g.map(g.pos, (1, 1, 2.4)), 9, 5, .6); col = g.mix(g.step(w, .28, .72), a, b); col = g.mix(1, col, g.new_grey(g.lerp(f, .78, 1.24)), 'MULTIPLY'); return g, g.done(col, g.lerp(f, .46, .62), g.bump(f, .003, g.nb), None, dirt=.55, grime=.10)
def m_marble(name, a=(.78, .71, .58), b=(.90, .85, .74), slab=.05, tile=1.1):
    """polished slabs: veins, thin dark joints"""
    g = base(name); v = g.map(g.pos, (1, 1, 1)); w = g.noise(v, 1.6, 7, .68); vein = g.f('POWER', g.f('SUBTRACT', 1, g.f('ABSOLUTE', g.f('MULTIPLY_ADD', w, 2, -1))), 26); w2 = g.noise(v, 4.1, 6, .7); fine = g.f('POWER', g.f('SUBTRACT', 1, g.f('ABSOLUTE', g.f('MULTIPLY_ADD', w2, 2, -1))), 34); col = g.mix(g.noise(v, 2.2, 4), a, b); col = g.mix(g.f('MULTIPLY', vein, .62), col, tuple(x*.34 for x in a)); col = g.mix(g.f('MULTIPLY', fine, .35), col, tuple(x*.45 for x in a)); return g, g.done(col, .90, g.nb, None, dirt=.6, grime=.06)
def m_voussoir(name='voussoir', w=.034):
    g = base(name); u = g.new('ShaderNodeSeparateXYZ'); g.link(g.uv, u.inputs[0]); q = g.f('DIVIDE', u.outputs[0], w); k = g.f('GREATER_THAN', g.f('FRACT', g.f('MULTIPLY', q, .5)), .5); f = g.f('ABSOLUTE', g.f('SUBTRACT', g.f('FRACT', q), .5)); j = g.step(f, .40, .47); col = g.mix(k, (.80, .72, .56), (.010, .150, .085)); col = g.mix(1, col, g.new_grey(g.lerp(g.noise(g.pos, 30), .72, 1.28)), 'MULTIPLY'); col = g.mix(j, col, (.30, .22, .14)); return g, g.done(col, g.lerp(k, .30, .80), g.bump(g.f('SUBTRACT', 1, j), .003, g.nb), None, dirt=.5)

# ---------- meshes ----------
def mesh(name, picks, mats, uvs):
    """picks: [(chart, place)], uvs: {layer: [uv per pick]}"""
    V, F, MI, NO, TI, off = [], [], [], [], [], 0; names = sorted({c.mat for c, _ in picks}); L = {k: [] for k in uvs}
    for i, (c, (P, N, _)) in enumerate(picks):
        V.append(T(P)); n = None if N is None else T(N)
        for q in c.f:
            F.append([off+j for j in q]); MI.append(names.index(c.mat)); a = V[-1][q]; fl = None
            if n is None: fl = np.zeros(3); [fl.__iadd__(np.cross(a[k]-a[0], a[k+1]-a[0])) for k in range(1, len(q)-1)]; fl /= np.linalg.norm(fl)+1e-15
            for j in q: NO.append(fl if n is None else n[j]); TI.append((*c.tint, 1)); [L[k].append(uvs[k][i][j]) for k in uvs]
        off += len(P)
    me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(V).tolist(), [], F)
    for k in uvs: me.uv_layers.new(name=k).data.foreach_set('uv', np.asarray(L[k], np.float32).ravel())
    me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', np.asarray(TI, np.float32).ravel()); me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', [True]*len(F))
    for n in names: me.materials.append(mats[n][1])
    me.normals_split_custom_set(np.asarray(NO, np.float32).tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def soup(name, polys, mat):
    V, F = [], []
    for P in polys: F.append(list(range(len(V), len(V)+len(P)))); V += T(np.asarray(P)).tolist()
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def scene(samples):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False; sc.cycles.diffuse_bounces = 4; sc.cycles.max_bounces = 5; sc.cycles.sample_clamp_indirect = 6; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.render.bake.margin = 6; sc.render.bake.use_selected_to_active = False; return sc
def sky(v): n = bpy.context.scene.world.node_tree.nodes; b = n.get('Background') or n.new('ShaderNodeBackground'); b.inputs[0].default_value = (v, v, v, 1); b.inputs[1].default_value = 1; o = n.get('World Output') or n.new('ShaderNodeOutputWorld'); bpy.context.scene.world.node_tree.links.new(b.outputs[0], o.inputs[0])
def bake(objs, uv, size, kind, mats, samples, clear=0.):
    im = bpy.data.images.new('t', size, size, alpha=True, float_buffer=True, is_data=True); sc = bpy.context.scene; sc.cycles.samples = samples; seen = {m for o in objs for m in o.data.materials}
    for m in seen: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; n.name = 'TARGET'; m.node_tree.nodes.active = n
    for i, o in enumerate(objs):
        o.data.uv_layers.active = o.data.uv_layers[uv]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; k = dict(type=kind, use_clear=i == 0, margin=6)
        if kind == 'DIFFUSE': k['pass_filter'] = clear or {'DIRECT', 'INDIRECT'}
        if kind == 'NORMAL': k['normal_space'] = 'TANGENT'
        bpy.ops.object.bake(**k)
    a = np.empty(size*size*4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    for m in seen: m.node_tree.nodes.remove(m.node_tree.nodes['TARGET'])
    return a.reshape(size, size, 4)[::-1].copy()
def webp(path, a, q): cv2.imwrite(path, (np.clip(a, 0, 1)*255+.5).astype(np.uint8)[:, :, ::-1], [cv2.IMWRITE_WEBP_QUALITY, q]); print(os.path.basename(path), os.path.getsize(path)//1024, 'KB', flush=True)

def soft_fill(a, empty):
    """no hard holes between the pieces: spreads their colour outwards, which also packs far smaller"""
    a = a.astype(np.float32).copy(); w = (~empty).astype(np.float32)[..., None]; out, k = a*w, w
    lv = []
    while min(out.shape[:2]) > 4: lv.append((out, k)); out, k = (cv2.resize(x, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA).reshape(x.shape[0]//2, x.shape[1]//2, -1) for x in (out, k))
    cur = out/np.maximum(k, 1e-6)
    for o, q in lv[::-1]: up = cv2.resize(cur, (o.shape[1], o.shape[0]), interpolation=cv2.INTER_LINEAR); t = np.clip(q*4, 0, 1); cur = np.where(q > 1e-3, o/np.maximum(q, 1e-6), 0)*t+up*(1-t)
    return np.where(w > 0, a, cur)
def pictures(out, name, col, nor, light, empty=None, sizes=(2048, 1536, 1024), q=(77, 74, 74)):
    from PIL import Image
    for a, k, n, w in zip((col, nor, light), 'cnl', sizes, q):
        if a is None: continue
        if empty is not None: a = soft_fill(a, empty)
        elif k == 'l': a = soft_fill(a, a.max(2) < .004)
        if a.shape[0] > n: a = cv2.resize(a.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA)
        im = Image.fromarray((np.clip(a, 0, 1)*255+.5).astype(np.uint8)); im.save(f'{out}/{name}-{k}.webp', quality=w, method=6); print(name, k, im.size, os.path.getsize(f'{out}/{name}-{k}.webp')//1024, 'KB', flush=True)
LAMP = (1., .50, .16)
def dull(name, col):
    """matte colour for what only has to receive or return light (ground, roof planes, lamps): the painted materials show nothing until mode() wires them"""
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); d = n.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*col, 1); o = n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(d.outputs[0], o.inputs[0]); return m
def whole(M):
    """a face that uses the same corner twice (the tip of a turned shape) makes Blender crash"""
    for c in M.charts: c.f = [q for q in c.f if len(set(q)) > 2]
def cook(name, M, mats, out, size=2048, light=1024, spp=(12, 6, 128), around=(), sun=(), direct=None, q=(77, 74, 74), pad=4, exportonly=False, lightonly=False):
    """M: Model. mats: function that builds the materials. around: extra polygons that only cast shadow. sun: directions for the bounce. direct: a sun that never moves, baked with its shadows"""
    whole(M); t0 = time.time(); spp = (*spp[:2], spp[2]*3//4) if lightonly else spp; sc = scene(8); mats = mats(); solid = [c for c in M.charts if c.mat not in LIVE]; live = [c for c in M.charts if c.mat in LIVE]
    A, k = layout([(c.uv, c.dens) for c in solid], size, pad); print(name, 'charts', len(solid), 'triangles', M.size, 'pixels per unit', round(k), flush=True)
    # light places: one per placement, roofs by their proxy
    places = [(i, c, p) for i, c in enumerate(solid) for p in c.places]; own = [q for q in places if q[2][2] is None]; items = [(c.uv, c.lite*(.6+.4*min(1.5, c.dens))) for _, c, _ in own]+[(uv, .8) for _, uv in M.proxies]
    B, kl = layout(items, light, 3, 3.); print('light pixels per unit', round(kl), flush=True); lit = {id(q[2]): B[i] for i, q in enumerate(own)}; frame = {g: (uv, B[len(own)+g]) for g, (_, uv) in enumerate(M.proxies)}
    def onproxy(g, uv): (src, dst) = frame[g]; X = np.column_stack([src, np.ones(len(src))]); return np.column_stack([uv, np.ones(len(uv))])@np.linalg.lstsq(X, dst, rcond=None)[0]
    for _, c, p in places:
        if p[2] is not None: lit[id(p)] = onproxy(*p[2])
    export(name, M, solid, live, A, lit, out)
    if exportonly: return
    first = mesh('first', [(c, c.places[0]) for c in solid], mats, {'m': [c.uv for c in solid], 'a': A}); rest = [(i, c, p) for i, c, p in places if p is not c.places[0]]; others = []
    if rest: others.append(mesh('rest', [(c, p) for _, c, p in rest], mats, {'m': [c.uv for _, c, _ in rest]}))
    grey = dull('grey', (.45, .36, .25)); mats['grey'] = None
    if len(around): others.append(soup('around', around, grey))
    glass = bpy.data.materials.new('glass'); glass.use_nodes = True; gt = glass.node_tree; gt.nodes.clear(); em = gt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (1, 1, 1, 1); em.inputs[1].default_value = 0; go = gt.nodes.new('ShaderNodeOutputMaterial'); gt.links.new(em.outputs[0], go.inputs[0])
    lampcharts = [(c, p) for c in live if c.mat == 'glow' for p in c.places]; metal = [(c, p) for c in live if c.mat != 'glow' for p in c.places]
    if metal: others.append(soup('metal', [p[0][q] for c, p in metal for q in c.f], dull('metal', (.55, .36, .14))))
    lampo = soup('lamps', [p[0][q] for c, p in lampcharts for q in c.f], glass) if lampcharts else None; G_ = [m[0] for m in mats.values() if m]
    def mode(w): [g.mode(w) for g in G_]
    if lightonly: Z = np.load(f'{HERE}/{name}-raw.npz'); c = np.dstack([Z['col'].astype(np.float32)**2, Z['a'].astype(np.float32)])
    else:
        mode('c'); c = bake([first], 'a', size, 'EMIT', G_, spp[0]); print('colour', round(time.time()-t0), 's', flush=True)
        mode('g'); g = bake([first], 'a', size, 'EMIT', G_, 4)
        mode('n'); n = bake([first], 'a', size, 'NORMAL', G_, spp[1]); print('normals', round(time.time()-t0), 's', flush=True)
        col = np.sqrt(np.clip(c[:, :, :3], 0, 1)); v = n[:, :, :3]*2-1; z = np.maximum(v[:, :, 2], .28); s = np.clip(v[:, :, :2]/z[..., None], -1.6, 1.6)*.3+.5; empty = n[:, :, 3] < .5; s[empty] = .5; np.savez_compressed(f'{HERE}/{name}-raw.npz', col=col.astype(np.float16), s=s.astype(np.float16), g=g[:, :, 0].astype(np.float16), a=c[:, :, 3] > .5)
        pictures(out, name, col, np.dstack([s, g[:, :, 0]]), None, c[:, :, 3] < .5, q=q)
    # light: every placement, all with the colour picture that was just painted
    im = bpy.data.images.new('paint', size, size, float_buffer=True, is_data=True); im.pixels.foreach_set(np.dstack([c[:, :, :3], np.ones((size, size))])[::-1].astype(np.float32).ravel()); paint = bpy.data.materials.new('paint'); paint.use_nodes = True; nt = paint.node_tree; nt.nodes.clear(); a, b, d, e = (nt.nodes.new('ShaderNode'+n) for n in ('UVMap', 'TexImage', 'BsdfDiffuse', 'OutputMaterial')); a.uv_map = 'a'; b.image = im; nt.links.new(a.outputs[0], b.inputs[0]); nt.links.new(b.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], e.inputs[0]); one = {n: (None, paint) for n in mats}
    first.hide_render = True; [setattr(o, 'hide_render', True) for o in others if o.name == 'rest']
    flat = mesh('flat', [(c, p) for _, c, p in own], one, {'a': [A[i] for i, _, _ in own], 'l': [lit[id(p)] for _, c, p in own]}); onroof = [(i, c, p) for i, c, p in places if p[2] is not None]; sheets = []
    if onroof: mesh('roofs', [(c, p) for _, c, p in onroof], one, {'a': [A[i] for i, _, _ in onroof]}); pr = soup('proxy', [P for P, _ in M.proxies], grey); u = pr.data.uv_layers.new(name='l'); u.data.foreach_set('uv', np.concatenate([frame[g][1] for g in range(len(M.proxies))]).astype(np.float32).ravel()); sheets = [pr]; [setattr(pr, a, False) for a in ('visible_diffuse', 'visible_glossy', 'visible_shadow', 'visible_transmission', 'visible_camera')]
    L = np.zeros((light, light, 3), np.float32); sky(1); a = bake([flat, *sheets], 'l', light, 'DIFFUSE', G_, spp[2]); L[:, :, 0] = np.sqrt(np.clip(a[:, :, :3].mean(2)/1.15, 0, 1)); print('sky', round(time.time()-t0), 's', flush=True); sky(0)
    if lampo: em.inputs[1].default_value = 14.; a = bake([flat, *sheets], 'l', light, 'DIFFUSE', G_, spp[2]); L[:, :, 1] = np.sqrt(np.clip(a[:, :, :3].mean(2), 0, 1)); em.inputs[1].default_value = 0; print('lamps', round(time.time()-t0), 's', flush=True)
    for d in (direct,) if direct else sun:
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = math.pi; l.angle = .02; o = bpy.data.objects.new('sun', l); sc.collection.objects.link(o); from mathutils import Vector; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((d[0], -d[2], d[1])).to_track_quat('Z', 'Y'); a = bake([flat, *sheets], 'l', light, 'DIFFUSE', G_, spp[2]//2, {'DIRECT', 'INDIRECT'} if direct else {'INDIRECT'}); L[:, :, 2] += a[:, :, :3].mean(2)/(1 if direct else len(sun)); bpy.data.objects.remove(o)
    L[:, :, 2] = np.sqrt(np.clip(L[:, :, 2]*(.7 if direct else 1.6), 0, 1)); L = cv2.bilateralFilter(cv2.medianBlur(L, 3), 7, .06, 2.2); pictures(out, name, None, None, L, q=q); np.savez_compressed(f'{HERE}/{name}-light.npz', L=L.astype(np.float16)); print('done', round(time.time()-t0), 's', flush=True)

def look(name, M, mats, cam, aim, size=(900, 1200), fov=30, sun=(-.5, .75, .75), spp=48, around=(), power=4.2, world=.55, ortho=None):
    """quick picture of the model in Blender"""
    from mathutils import Vector
    sc = scene(spp); mats = mats(); sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = size; sc.view_settings.view_transform = 'AgX'; P = [(c, p) for c in M.charts for p in c.places]
    for n, col, rough, met in (('brass', (.80, .46, .13), .22, 1), ('glow', (1, .62, .25), .5, 0), ('water', (.02, .12, .11), .05, 0), ('fall', (.5, .7, .7), .2, 0)):
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = met; mats[n] = (None, m)
    for n, q in mats.items():
        if q[0]: g = q[0]; b = g.new('ShaderNodeBsdfPrincipled'); g.put(b.inputs['Base Color'], g.col); g.link(g.nor, b.inputs['Normal']); g.put(b.inputs['Roughness'], g.f('SUBTRACT', 1, g.f('MULTIPLY', g.gloss, .85))); g.link(b.outputs[0], g.out.inputs[0])
    mesh('all', P, mats, {'m': [c.uv for c, _ in P]}); (soup('around', around, m_plain('grey', (.45, .36, .25))[1]) if len(around) else None); sky(world); sc.world.node_tree.nodes['Background'].inputs[0].default_value = (world*.75, world*.95, world*1.25, 1)
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.angle = .012; l.color = (1, .92, .78); o = bpy.data.objects.new('sun', l); sc.collection.objects.link(o); V = lambda p: Vector((p[0], -p[2], p[1])); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V(sun).to_track_quat('Z', 'Y')
    c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(fov); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); o.location = V(cam); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (V(cam)-V(aim)).to_track_quat('Z', 'Y'); sc.camera = o; sc.render.filepath = name; t = time.time(); bpy.ops.render.render(write_still=True); print('look', round(time.time()-t), 's')

LIVE = ('brass', 'glow', 'water', 'fall'); LIVE_ID = {'brass': 3, 'glow': 4, 'water': 6, 'fall': 27, 'taqa': 9}  # 9: windows that can light up (|tangent.w| = .5)
def export(name, M, solid, live, A, lit, out):
    """raw.glb with two meshes: stone (atlas + light uv) and live (brass, lit glass, water; uv in units)"""
    def gather(list_, uv, uv2, tang):
        V, N, U, L, S, F, off = [], [], [], [], [], [], 0
        for i, c in enumerate(list_):
            for p in c.places:
                P, Nn, _ = p
                if Nn is None:
                    for q in c.f:
                        a = P[q]; n = np.zeros(3)
                        for k in range(1, len(q)-1): n += np.cross(a[k]-a[0], a[k+1]-a[0])
                        n /= np.linalg.norm(n)+1e-15
                    # flat charts: a chart is flat or its faces are cut; keep one normal per face
                    if len(c.f) == 1 or all(abs(np.dot(n, P[q[1]]-P[q[0]])) < 1e-6 and abs(np.dot(n, P[q[2]]-P[q[0]])) < 1e-6 for q in c.f): V.append(P); N.append(np.tile(n, (len(P), 1))); U.append(uv(i, c, p)); L.append(uv2(i, c, p)); idx = c.f
                    else:
                        o = [j for q in c.f for j in q]; V.append(P[o]); nn = []
                        for q in c.f: a = P[q]; m = sum(np.cross(a[k]-a[0], a[k+1]-a[0]) for k in range(1, len(q)-1)); nn += [m/(np.linalg.norm(m)+1e-15)]*len(q)
                        N.append(np.array(nn)); U.append(uv(i, c, p)[o]); L.append(uv2(i, c, p)[o]); idx = []; z = 0
                        for q in c.f: idx.append(list(range(z, z+len(q)))); z += len(q)
                else: V.append(P); N.append(Nn); U.append(uv(i, c, p)); L.append(uv2(i, c, p)); idx = c.f
                S.append(np.tile([[LIVE_ID.get(c.mat, 0), c.am[1], c.am[0], 0]], (len(V[-1]), 1)))
                for q in idx:
                    for k in range(1, len(q)-1): F.append([off+q[0], off+q[k], off+q[k+1]])
                off += len(V[-1])
        if not V: return None
        V, N, U, L, S, F = np.concatenate(V), np.concatenate(N), np.concatenate(U), np.concatenate(L), np.concatenate(S), np.array(F); D = {'POSITION': V, 'NORMAL': N, 'TEXCOORD_0': U}
        if tang:  # direction of the picture on the surface (same as Blender's for flat pieces)
            e1, e2 = V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]; u1, u2 = U[F[:, 1]]-U[F[:, 0]], U[F[:, 2]]-U[F[:, 0]]; d = u1[:, 0]*u2[:, 1]-u2[:, 0]*u1[:, 1]; s = np.where(d < 0, -1., 1.)[:, None]; t = (e1*u2[:, 1:]-e2*u1[:, 1:])*s; b = (e2*u1[:, :1]-e1*u2[:, :1])*s; Tt, Bt = np.zeros_like(V), np.zeros_like(V)
            for k in range(3): np.add.at(Tt, F[:, k], t); np.add.at(Bt, F[:, k], b)
            Tt -= N*(N*Tt).sum(1)[:, None]; Tt /= np.linalg.norm(Tt, axis=1)[:, None]+1e-15; w = np.where((np.cross(N, Tt)*Bt).sum(1) < 0, -1., 1.); D['TANGENT'] = np.column_stack([Tt, w*np.where(S[:, 0] == 9, .5, 1.)]); D['TEXCOORD_1'] = L
        else: D['_AM'] = S
        if tang: D['TEXCOORD_0'] = np.column_stack([U[:, 0], 1-U[:, 1]]); D['TEXCOORD_1'] = np.column_stack([L[:, 0], 1-L[:, 1]])  # pictures start at the top row
        # one vertex for equal corners
        key = np.round(np.column_stack([D[k]*(1e5 if k == 'POSITION' else 1e4) for k in D])).astype(np.int64); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return {k: D[k][ix] for k in D}, inv.reshape(-1)[F]
    parts = []
    for tag in sorted({c.tag for c in M.charts}):
        o = M.origin.get(tag, np.zeros(3))
        for kind, L_, tang in (('stone', [(i, c) for i, c in enumerate(solid) if not c.near], True), ('more', [(i, c) for i, c in enumerate(solid) if c.near], True), ('live', [(i, c) for i, c in enumerate(live)], False)):
            L_ = [q for q in L_ if q[1].tag == tag]
            if not L_: continue
            ids = {id(c): i for i, c in L_}; b = gather([c for _, c in L_], (lambda i, c, p: A[ids[id(c)]]) if tang else (lambda i, c, p: c.uv), (lambda i, c, p: lit[id(p)]) if tang else (lambda i, c, p: c.uv), tang); b[0]['POSITION'] = b[0]['POSITION']-o; n = kind+(f'_{tag}' if tag else ''); parts.append((n, b))
    glb(f'{HERE}/{name}-raw.glb', parts)
def glb(path, meshes):
    J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'buffers': []}; blob = b''
    def put(a, kind, comp, target):
        nonlocal blob; raw = a.tobytes(); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw), 'target': target}); acc = {'bufferView': len(J['bufferViews'])-1, 'componentType': comp, 'count': len(a), 'type': kind}
        if kind == 'VEC3': acc['min'], acc['max'] = a.min(0).tolist(), a.max(0).tolist()
        J['accessors'].append(acc); blob += raw+b'\0'*(-len(raw) % 4); return len(J['accessors'])-1
    for name, (D, F) in meshes:
        at = {k: put(v.astype(np.float32) if k != 'TEXCOORD_0' and k != 'TEXCOORD_1' else np.column_stack([v[:, 0], v[:, 1]]).astype(np.float32), {2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[v.shape[1]], 5126, 34962) for k, v in D.items()}; J['meshes'].append({'name': name, 'primitives': [{'attributes': at, 'indices': put(F.astype(np.uint32).ravel(), 'SCALAR', 5125, 34963)}]}); J['nodes'].append({'name': name, 'mesh': len(J['meshes'])-1}); J['scenes'][0]['nodes'].append(len(J['nodes'])-1); print(name, len(F), 'triangles', len(D['POSITION']), 'vertices', flush=True)
    J['buffers'].append({'byteLength': len(blob)}); j = json.dumps(J).encode(); j += b' '*(-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 12+8+len(j)+8+len(blob))+struct.pack('<I4s', len(j), b'JSON')+j+struct.pack('<I4s', len(blob), b'BIN\0')+blob)
