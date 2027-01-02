# Small things of the home page and of the bars, modelled and lit in Blender: wall mosaic, coin face, school board, prayer medallion, gold star, glazed buttons.
# python yawm.py <what>   what: wall coin star zina glb
import sys, os, random; from scene import *; from modelb import *
from shapely.geometry import Polygon, box as sbox, LineString, Point; from shapely import affinity; from shapely.ops import split as cutby, unary_union
WHAT = sys.argv[1]; OUT = '/root/bab/yw/'; s = reset(); D_ = bpy.data; rnd = random.Random(7)
def ortho(w, d=6, h=None):
    c = D_.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = w; o = D_.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = T((0, 0, d)); o.rotation_euler = (T((0, 0, 0))-o.location).to_track_quat('-Z', 'Z').to_euler(); return o
def flat(n):  # a material that only writes data
    m = D_.materials.new(n); m.use_nodes = True; N, L_ = m.node_tree.nodes, m.node_tree.links; N.clear(); e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); L_.new(e.outputs[0], o.inputs[0]); return m, N, L_, e
def relief(dist):
    """R, G = normal (three.js x, y), B = how open the spot is"""
    m, N, L_, e = flat('rel'); g = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L_.new(g.outputs['Normal'], sp.inputs[0]); cb = N.new('ShaderNodeCombineXYZ')
    for i, k in ((0, 'X'), (1, 'Z')): a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5; a.inputs[2].default_value = .5; L_.new(sp.outputs[k], a.inputs[0]); L_.new(a.outputs[0], cb.inputs[i])
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = dist; ao.samples = 16; L_.new(ao.outputs['AO'], cb.inputs[2]); L_.new(cb.outputs[0], e.inputs[0]); return m
def data(): m, N, L_, e = flat('dat'); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'tcol'; L_.new(a.outputs[0], e.inputs[0]); return m
def shoot(f, w, h, smp, raw=True, png=True):
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100; s.cycles.samples = smp; s.cycles.use_denoising = not raw; s.view_settings.view_transform = 'Raw' if raw else 'AgX'; s.view_settings.look = 'None' if raw else 'AgX - Medium High Contrast'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB' if raw else 'RGBA'; s.render.filepath = OUT+f
    bpy.ops.render.render(write_still=True); print(f, flush=True)
def put(b, mats, cols=None):
    o = b.mesh(); [o.data.materials.append(m) for m in mats]
    if cols: a = o.data.attributes.new('tcol', 'FLOAT_COLOR', 'FACE'); [setattr(a.data[i], 'color', (*c, 1)) for i, c in enumerate(cols)]
    return o
def ring_(g): return [tuple(p) for p in Polygon(g.exterior.coords).simplify(.0005).exterior.coords[:-1]]
def piece(b, g, z, be, cols, col, tip=1.3):
    """one tessera: bevelled, laid a hair off level, the way hands lay them"""
    if g.is_empty or g.area < 1e-4: return
    q = Build('t'); q.slab(ring_(g), -.05, z, be, seg=3); cx, cy = g.centroid.x, g.centroid.y; a, c = (math.radians(rnd.uniform(-tip, tip)) for _ in (0, 1)); n = len(b.v); b.v += [(x, y, zz+(x-cx)*math.tan(a)+(y-cy)*math.tan(c)) for x, y, zz in q.v]; b.f += [[i+n for i in f] for f in q.f]; b.uv += q.uv; b.sm += q.sm; cols += [col]*len(q.f)
if WHAT == 'wall':
    b, cols, G = Build('w'), [], .011; seeds = {}
    def R(*k): return seeds.setdefault(k, rnd.random())
    S = lambda x, y, r: Polygon(st8(x, y, r)).buffer(0)
    for i in range(-1, 6):
        for j in range(-1, 6):
            k = (i % 4, j % 4); rnd.seed(str(k)); star = S(i, j, .5); inn = S(i, j, .20)
            piece(b, inn.buffer(-G, join_style=2), .020, .010, cols, (1, R('a', *k), 0), 1)
            band = star.buffer(-G, join_style=2).difference(inn.buffer(G, join_style=2)); rays = unary_union([LineString([(i, j), (i+math.cos(t)*.7, j+math.sin(t)*.7)]) for t in [pi/8+q*pi/4 for q in range(8)]]).buffer(G)
            for q, g in enumerate(sorted(band.difference(rays).geoms, key=lambda g: math.atan2(g.centroid.y-j, g.centroid.x-i))): piece(b, g, .012, .014, cols, (0, .15+.55*R('p', q, *k), 0))
            x, y = i+.5, j+.5; cross = sbox(i, j, i+1, j+1).difference(unary_union([S(i+a, j+c, .5) for a in (0, 1) for c in (0, 1)])); mid = S(x, y, .115); rnd.seed('x'+str(k))
            piece(b, mid.buffer(-G*.8, join_style=2), .022, .010, cols, (0, .5, 1), 1); arms = cross.buffer(-G, join_style=2).difference(mid.buffer(G*.8, join_style=2)).difference(unary_union([LineString([(x-1, y-1), (x+1, y+1)]), LineString([(x-1, y+1), (x+1, y-1)])]).buffer(G))
            for q, g in enumerate(sorted(arms.geoms, key=lambda g: math.atan2(g.centroid.y-y, g.centroid.x-x))): piece(b, g, .010, .014, cols, (.45, .2+.6*R('c', q, *k), 0))
    b.v = [(x-2, y-2, z) for x, y, z in b.v]; g = Build('g'); g.rbox(8, 8, .02, 0, 0, -.02, 0); w = put(b, [relief(.10)], cols); gr = put(g, [w.data.materials[0]]); ortho(4)
    shoot('wall-n.png', 512, 512, 96); w.data.materials[0] = data(); m, N, L_, e = flat('gr'); e.inputs[0].default_value = (0, 0, .5, 1); gr.data.materials[0] = m; shoot('wall-m.png', 512, 512, 32)
if WHAT == 'coin':
    b = Build('c'); b.lathe([(1.0, -.05), (1.0, .050), (.985, .062), (.965, .066), (.935, .064), (.918, .050), (.912, .030), (.79, .030), (.782, .042), (.768, .048), (.754, .042), (.746, .020), (0, .012)], (0, 0, 0), 160, 'z')
    for i in range(24): t = i/24*2*pi; x, y = .852*math.cos(t), .852*math.sin(t); (b.slab(st8(x, y, .046, t=t), .02, .052, .012, seg=2), b.lathe([(.020, .050), (.015, .061), (0, .066)], (x, y, 0), 12, 'z')) if i % 2 == 0 else b.lathe([(.024, .028), (.022, .040), (.012, .050), (0, .053)], (x, y, 0), 14, 'z')
    for i in range(72): t = i/72*2*pi; r0 = .46 if i % 2 else .40; b.strap([[(r0*math.cos(t), r0*math.sin(t)), (.735*math.cos(t), .735*math.sin(t))]], .0155, [(1, 0), (.45, .016)], .013, dome=.004)
    b.strap([st8(0, 0, .40)+[st8(0, 0, .40)[0]], st8(0, 0, .40, t=pi/8)+[st8(0, 0, .40, t=pi/8)[0]]], .010, [(1, 0), (.5, .014)], .012, dome=.002)
    put(b, [relief(.10)]); ortho(2.04); shoot('coin-n.png', 512, 512, 96)
def studio(k=1.0, top=40):
    world(.45); light('k', (-2.2, 3.2, 3.4), (0, 0, 0), (1.6, 1.6), 260*k, (1, .90, .74)); light('f', (3.2, .6, 2.4), (0, 0, 0), (1.2, 3), 90*k, (.75, 1, .88)); light('b', (0, -3, 2.0), (0, 0, 0), (3, .8), 50*k, (1, .72, .40)); light('t', (.4, .5, 5), (0, 0, 0), (.8, .8), top*k+.01, (1, 1, .95)); s.render.film_transparent = True
def M(n, c, r=.5, m=0): return mat(n, color=c, rough=(r, 0), metal=m)
def dome(b, r, h, at, n=40, m=10): b.lathe([(r*math.cos(t), h*math.sin(t)) for t in np.linspace(0, pi/2, m)], at, n, 'z')
if WHAT == 'star':
    studio(.9); G_, E_ = M('g', (.83, .52, .15), .20, 1), M('e', (.004, .16, .075), .05); g, e = Build('g'), Build('e')
    for sg in (1, -1):
        q, w = Build('g'), Build('e'); q.slab(st8(0, 0, .96), 0, .085, .030, seg=3); q.strap([st8(0, 0, .76)+[st8(0, 0, .76)[0]]], .030, [(1, 0), (.5, .030)], .085, dome=.008)
        for i in range(8): t = i*pi/4; dome(q, .034, .034, (.845*math.cos(t), .845*math.sin(t), .082), 14, 5)
        q.lathe([(.50, .085), (.49, .135), (.455, .150), (.42, .135), (.41, .10)], (0, 0, 0), 48, 'z'); dome(w, .415, .20, (0, 0, .10), 48, 12)
        for a, c in ((g, q), (e, w)): n = len(a.v); a.v += [(sg*x, y, sg*z) for x, y, z in c.v]; a.f += [[i+n for i in f] for f in c.f]; a.uv += c.uv; a.sm += c.sm
    os_ = [put(g, [G_]), put(e, [E_])]; ortho(2.06); N_ = 24
    for i in range(N_):
        for o in os_: o.rotation_euler = (0, 0, i/N_*pi)
        shoot(f'star{i:02d}.png', 128, 128, 40, False)
if WHAT == 'zina':
    studio(.9, 0); G_ = M('g', (.83, .52, .15), .22, 1); ortho(2.08); GL_ = dict(emerald=(.002, .060, .030), sky=(.010, .085, .17), honey=(.22, .078, .008), gold=None, orbg=None, orbe=(.002, .055, .028)); first = len(sys.argv) > 2
    gl_ = light('t2', (.4, .5, 5), (0, 0, 0), (.8, .8), 34, (1, 1, .95)); gl_ = gl_ or D_.objects['t2']
    for n, c in GL_.items():
        gl_.hide_render = c is not None
        if first and c is not None: continue
        q, w = Build('g'), Build('e')
        if n.startswith('orb'):
            q.lathe([(1.0, -.1), (1.0, .05), (.97, .10), (.93, .11), (.885, .085), (.875, .05)], (0, 0, 0), 96, 'z')
            for i in range(40): t = i/40*2*pi; dome(q, .030, .030, (.935*math.cos(t), .935*math.sin(t), .104), 10, 5)
            w.lathe([(.885, .04), (.80, .075), (.60, .115), (.35, .140), (0, .150)], (0, 0, 0), 96, 'z')
            k = Build('k'); k.strap([st8(0, 0, .82)+[st8(0, 0, .82)[0]]], .016, [(1, 0), (.5, .016)], 0, dome=.004); k.v = [(x, y, z-.003+float(np.interp(math.hypot(x, y), [0, .35, .60, .80, .885], [.150, .140, .115, .075, .04]))) for x, y, z in k.v]; n0 = len(q.v); q.v += k.v; q.f += [[i+n0 for i in f] for f in k.f]; q.uv += k.uv; q.sm += k.sm
        else:
            out_, in_ = Polygon(st8(0, 0, 1.0)), Polygon(st8(0, 0, .875)); q.slab(st8(0, 0, 1.0), -.1, .07, .035, holes=[st8(0, 0, .875)[::-1]], seg=3)
            g0 = Polygon(st8(0, 0, .88)).buffer(0); rows = [(0, .035), (.03, .062), (.07, .082), (.13, .098), (.22, .112), (.34, .122)]; P = []
            for d, z in rows: gg = g0.buffer(-d, join_style=1, quad_segs=8); P.append(([gg.exterior.interpolate(t, normalized=True).coords[0] for t in np.linspace(0, 1, 129)[:-1]], z))
            def al(p): a = [math.atan2(y, x) for x, y in p]; i = min(range(len(p)), key=lambda i: abs(a[i])); return p[i:]+p[:i]
            V = [(x, y, z) for p, z in P for x, y in al(p)]; F = [[a*128+i, a*128+(i+1) % 128, (a+1)*128+(i+1) % 128, (a+1)*128+i] for a in range(len(P)-1) for i in range(128)]+[[(len(P)-1)*128+i for i in range(128)]]; sg = np.cross(np.subtract(V[F[0][1]], V[F[0][0]]), np.subtract(V[F[0][2]], V[F[0][0]]))[2]; w.add(V, F if sg > 0 else [f[::-1] for f in F])
        ob = [put(q, [G_]), put(w, [M('e'+n, c, .07) if c else G_])]; shoot(f'zina-{n}.png', 192, 192, 96, False); [D_.objects.remove(o) for o in ob]
if WHAT == 'glb':
    HW, HB, HT = .5, -.81, .52; half = [(HW-.05, HB), (HW-.015, HB+.015), (HW, HB+.05), (HW, HT-.10), (HW-.012, HT-.05), (HW-.05, HT-.012)]+[(.45-.27*math.sin(t), HT+.12*(1-math.cos(t))) for t in np.linspace(0, pi/2, 13)[1:]]+[(.165, .70), (.15, .75), (.10, .795), (.04, .81)]
    out_ = half+[(-x, y) for x, y in half[::-1]]; out_ = out_[::-1] if Polygon(out_).exterior.is_ccw is False else out_; TK = .060; wd, br, cl = Build('ywood'), Build('ybrass'), Build('yclay')
    hole = list(circ(0, .705, .042, 24).exterior.coords)[:-1]; fr = sbox(-.43, HB+.07, .43, HT-.06)
    wd.slab(out_, -TK/2, TK/2, .012, grain=(0, 1, 0), holes=[hole[::-1]], seg=3); wd.strap([list(fr.exterior.coords)], .016, [(1, 0), (.8, .010), (.35, .016)], TK/2, dome=.002)
    wd.strap([list(Polygon(out_).buffer(-.030).simplify(.002).exterior.coords)], .0045, [(1, 0), (.5, .0045)], TK/2)
    for sg in (1, -1): wd.slab(st8(sg*.30, HT-.005, .036), TK/2-.004, TK/2+.010, .004, seg=2)
    br.torus(.046, .0075, (0, .705, TK/2), 28, 10, tilt=pi/2); 
    for x in (-.43, .43):
        for y in (HB+.07, HT-.06): br.slab(st8(x, y, .034), TK/2, TK/2+.020, .005, seg=2); dome(br, .012, .010, (x, y, TK/2+.019), 12, 5)
    cl.v = [(x, y, TK/2+.0015) for x, y in ((-.42, HB+.08), (.42, HB+.08), (.42, HT-.07), (-.42, HT-.07))]; cl.f = [[0, 1, 2, 3]]; cl.uv = [[(0, 0), (1, 0), (1, 1), (0, 1)]]; cl.sm = [False]
    # prayer medallion: scalloped gold rim, enamel dish
    md, en = Build('ymed'), Build('yenam'); n, pr = 96, [(1.30, -.30), (1.30, .02), (1.27, .12), (1.19, .19), (1.10, .18), (1.03, .10), (1.0, .0)]; V = []
    for i in range(n): a = i/n*2*pi; k = 1+.035*math.cos(12*a); V += [((r*(k if r > 1.05 else 1))*math.cos(a), (r*(k if r > 1.05 else 1))*math.sin(a), z) for r, z in pr]
    m = len(pr); md.add(V, [[i*m+j, ((i+1) % n)*m+j, ((i+1) % n)*m+j+1, i*m+j+1] for i in range(n) for j in range(m-1)]); [dome(md, .045, .045, (1.145*math.cos(i*pi/6+pi/12), 1.145*math.sin(i*pi/6+pi/12), .175), 10, 4) for i in range(12)]
    en.lathe([(1.01, .0), (.96, .035), (.86, .05), (.5, .065), (0, .07)], (0, 0, 0), 64, 'z')
    for b in (wd, br, cl, md, en):
        o = b.mesh(); me = o.data; me.set_sharp_from_angle(angle=math.radians(38)); me.calc_loop_triangles(); tri = np.array([t.loops for t in me.loop_triangles]).reshape(-1); vi = np.array([l.vertex_index for l in me.loops]); co = np.array([v.co for v in me.vertices]); no = np.array([c.vector for c in me.corner_normals]); uv = np.array([u.uv for u in me.uv_layers[0].data]); I = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
        P, N = I(co[vi]), I(no); m_ = np.concatenate([P.round(5), N.round(2), uv.round(4)], 1); _, i, j = np.unique(m_, axis=0, return_index=True, return_inverse=True); np.savez(OUT+f'g_{b.name}.npz', P=P[i], N=N[i], uv=uv[i], idx=j.reshape(-1)[tri]); print(b.name, len(i), len(tri)//3)
