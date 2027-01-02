# "Shamsa": the sun disc that opens a mushaf, as pierced gold. Three rings that turn on their own, lit from the middle
# (light and reflections are the same from every side, so a turning ring stays right). Run: python shamsa.py out/ px samples
import bpy, math, sys, numpy as np
from mathutils import Vector
from shapely.geometry import Polygon, Point, LineString, MultiPolygon, box as sbox
from shapely.affinity import rotate, translate
from shapely.ops import unary_union
import khz; from khz import Build, T, girih, star
pi = math.pi; OUT, PX, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else ['qalb', 'zennar', 'chou3a3']
pol = lambda r, a: (r*math.cos(a), r*math.sin(a))
ccw = lambda r: r if Polygon(r).exterior.is_ccw else r[::-1]
ring = lambda p: ccw(list(p.coords)[:-1])
def plate(b, poly, z0, z1, bev, seg=3):
    for g in (poly.geoms if hasattr(poly, 'geoms') else [poly]):
        if g.area > 1e-5: b.slab(ring(g.exterior), z0, z1, bev, holes=[ring(h)[::-1] for h in g.interiors], seg=seg)
def circ(r, n=256): return Polygon([pol(r, i/n*2*pi) for i in range(n)])
def ball(b, r, at, k=1.0, n=20): b.lathe([(r*math.sin(i/10*pi/2+.0001), r*k*math.cos(i/10*pi/2)) for i in range(11)][::-1], at, n, 'z')
def leaf(l, w, n=22):  # pointed drop, from the origin up
    P = [(w*math.sin(pi*t)**1.0*(1-t)**.55*1.55, l*t) for t in (i/n for i in range(n+1))]; return Polygon(P+[(-x, y) for x, y in P[::-1][1:-1]]).buffer(0)
def dome(b, poly, z0, h, n=7):  # polished stone: the outline shrinks towards its middle while it rises
    P = np.array(ring(poly.exterior)); c = np.array(poly.centroid.coords[0]); m = len(P); v = []; f = []
    for j in range(n+1):
        t = j/n*pi/2; k = math.cos(t)*.999+.001; v += [(*(c+(p-c)*k), z0+h*math.sin(t)) for p in P]
    for j in range(n): f += [[j*m+i, j*m+(i+1) % m, (j+1)*m+(i+1) % m, (j+1)*m+i] for i in range(m)]
    f.append([n*m+i for i in range(m)]); b.add(v, f)
def at(g, r, a): return rotate(translate(g, 0, r), math.degrees(a)-90, origin=(0, 0))

def outward(P):
    P = np.array(P); d = np.roll(P, -1, 0)-np.roll(P, 1, 0); d /= np.linalg.norm(d, axis=1)[:, None]+1e-9; return [(y, -x, 0) for x, y in d]
def qalb():
    g, e = Build('gold'), Build('enamel'); R0, N = .352, 16
    P = [pol(R0, i/N*2*pi) for i in range(N)]
    for k, w, z, h in ((6, .0074, .012, .017), (5, .0052, .004, .011)): g.strap([(P[i], P[(i+k) % N]) for i in range(N)], w, [(1.3, 0), (1.05, h*.7), (.62, h)], z, dome=.003)
    g.torus(R0+.006, .0125, (0, 0, .014), 192, 16); g.torus(R0-.013, .0045, (0, 0, .020), 192, 10); g.torus(.128, .0075, (0, 0, .026), 128, 14); g.torus(.142, .0035, (0, 0, .024), 128, 8)
    for i in range(N):
        a = (i+.5)/N*2*pi; plate(g, at(leaf(.118, .0225).difference(translate(leaf(.074, .0115), 0, .024)), .146, a), -.004, .012, .0055, 4)
        dome(e, at(translate(leaf(.074, .0125), 0, .024), .146, a), -.002, .009); ball(g, .0058, (*pol(.272, a), .010), n=14); ball(g, .0055, (*pol(.158, i/N*2*pi), .022), n=14); ball(g, .0070, (*pol(.322, a), .012), n=14)
    return g, e
def zennar():
    g, e = Build('gold'), Build('enamel'); r0, r1, nx = .412, .640, 32
    f = lambda p: pol(r0+(r1-r0)*p[1]/2, p[0]/nx*2*pi); L = []
    for l in girih(0, 0, nx, 2, 1.0):
        q = LineString(l); n = max(1, int(q.length/.12)); pts = [q.interpolate(i/n, normalized=True).coords[0] for i in range(n+1)]; L.append([f((p[0] % nx if abs(p[0]-nx) > 1e-6 else 0, p[1])) for p in pts])
    g.strap(L, .0052, [(1.35, 0), (1.05, .011), (.62, .015)], .004, dome=.003)
    for r, t, z in ((.398, .0135, .016), (.417, .0045, .022), (.655, .0150, .018), (.633, .0045, .022)): g.torus(r, t, (0, 0, z), 256, 16)
    n = 96
    for i in range(n): ball(g, .0088, (*pol(.678, i/n*2*pi), .012), n=14)
    for i in range(16):
        x, y = pol((r0+r1)/2, i/16*2*pi); g.lathe([(.030, 0), (.030, .008), (.0265, .0135), (.023, .0115), (.0215, .008)], (x, y, .013), 32, 'z'); ball(e, .0222, (x, y, .019), .72, 28)
        for j in range(8): ball(g, .0046, (x+.0325*math.cos(j*pi/4), y+.0325*math.sin(j*pi/4), .017), n=10)
        x, y = pol((r0+r1)/2, (i+.5)/16*2*pi); g.slab(star(x, y, .021), .012, .024, .003, seg=2); ball(g, .008, (x, y, .022))
    return g, e
def chou3a3():
    g, e = Build('gold'), Build('enamel'); N = 32; s = 2*pi/N
    # scalloped collar with enamel windows, each lobe carved like a petal
    lobes = unary_union([Point(pol(.772, i*s)).buffer(.0655, 32) for i in range(N)]+[circ(.790)]); collar = lobes.difference(circ(.700))
    win = [at(leaf(.088, .0265), .724, i*s) for i in range(N)]; rim = lambda q, k: q.buffer(k)
    plate(g, collar.difference(unary_union([rim(w, .003) for w in win])), -.004, .014, .010, 5)
    for i, w in enumerate(win):
        dome(e, rim(w, .0035), .000, .017); P = ring(rim(w, .0045).exterior); g.sweep([(.0030*math.cos(t), .0030*math.sin(t)) for t in (i/7*pi for i in range(8))], [((x, y, .0135), tuple(q)) for (x, y), q in zip(P, outward(P))], True, (0, 0, 1))
        for sd in (1, -1):  # two carved petals hold the stone
            q = [(.0125*sd, -.046), (.030*sd, -.030), (.0375*sd, -.006), (.033*sd, .018), (.020*sd, .039), (.006*sd, .052), (.0135*sd, .030), (.0205*sd, .008), (.021*sd, -.012), (.0165*sd, -.030)]
            q = Polygon(q).buffer(.004, 8).buffer(-.002, 8); plate(g, at(q, .772, i*s), .008, .0195, .0042, 4)
        for j in range(5): ball(g, .0036, (*[u+v for u, v in zip(pol(.772, i*s), pol(.0615, i*s+(j-2)*.42))], .0135), n=10)
    g.torus(.703, .0095, (0, 0, .018), 256, 16); g.torus(.7165, .0035, (0, 0, .021), 256, 10)
    for i in range(N): ball(g, .0088, (*pol(.8045, (i+.5)*s), .012), n=16)
    # rays: long palmettes and short drops
    for i in range(N):
        a = i*s; L = i % 2 == 0; r0 = .834
        if L:
            body = unary_union([leaf(.140, .0265), translate(rotate(leaf(.080, .0165), 40, origin=(0, 0)), -.002, .014), translate(rotate(leaf(.080, .0165), -40, origin=(0, 0)), .002, .014), translate(rotate(leaf(.046, .012), 78, origin=(0, 0)), 0, .006), translate(rotate(leaf(.046, .012), -78, origin=(0, 0)), 0, .006)]).buffer(.0012).buffer(-.0012)
            hole = translate(leaf(.082, .0125), 0, .028); plate(g, at(body.difference(hole), r0-.004, a), -.002, .014, .0068, 5); dome(e, at(hole.buffer(.003), r0-.004, a), -.001, .012)
            ball(g, .0098, (*pol(r0+.1430, a), .008), n=16); ball(g, .0062, (*pol(r0+.1590, a), .007), n=14); ball(g, .0085, (*pol(r0+.004, a), .014), n=14)
        else:
            plate(g, at(leaf(.094, .0185).difference(translate(leaf(.050, .0080), 0, .021)), r0-.004, a), -.002, .012, .0056, 5); dome(e, at(translate(leaf(.050, .0095), 0, .021), r0-.004, a), -.001, .009); ball(g, .0074, (*pol(r0+.0965, a), .008), n=14); ball(g, .0070, (*pol(r0+.003, a), .012), n=14)
    return g, e

def mat(name, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    for a, v in k.items(): b.inputs[a].default_value = v
    return m, b
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 8; S.cycles.device = 'CPU'
    S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = PX; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '8'; S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.exposure = .15
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(c); c.data.type = 'ORTHO'; c.location = T((0, 0, 4)); c.rotation_euler = (pi/2, 0, 0); S.camera = c
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .16, .12, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    # the same light from every side: a low sun in the middle, and rings of light that only the metal sees
    def lamp(z, p, r, col): l = bpy.data.lights.new('l', 'POINT'); l.energy = p; l.shadow_soft_size = r; l.color = col; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = T((0, 0, z))
    lamp(.34, 9, .05, (1, .80, .50)); lamp(1.7, 13, .25, (1, .93, .80))
    def halo(r0, r1, z, st, col):
        n = 96; v = [T((*pol(r, i/n*2*pi), z)) for i in range(n) for r in (r0, r1)]; f = [[2*i, 2*((i+1) % n), 2*((i+1) % n)+1, 2*i+1] for i in range(n)]; me = bpy.data.meshes.new('h'); me.from_pydata(v, [], f); o = bpy.data.objects.new('h', me); S.collection.objects.link(o); m = bpy.data.materials.new('h'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); u = nt.nodes.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = st; nt.links.new(e.outputs[0], u.inputs[0]); me.materials.append(m); o.visible_camera = False; o.visible_shadow = False
    halo(.15, .55, 1.5, 3.2, (1, .90, .70)); halo(.56, 1.02, 1.55, .16, (1, .80, .50)); halo(1.02, 1.48, 1.55, .62, (1, .82, .52)); halo(1.5, 1.9, 1.3, 5.0, (1, .86, .62)); halo(2.6, 3.4, .5, 2.2, (.45, .95, .70))
    gold, b = mat('gold', **{'Base Color': (1.0, .640, .215, 1), 'Metallic': 1.0, 'Roughness': .24}); nt = gold.node_tree
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 70; n.inputs['Detail'].default_value = 3; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .10; bp.inputs['Distance'].default_value = .004; nt.links.new(n.outputs[0], bp.inputs['Height']); vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 62; vo.feature = 'SMOOTH_F1'; b2 = nt.nodes.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .34; b2.inputs['Distance'].default_value = .006; nt.links.new(vo.outputs[0], b2.inputs['Height']); nt.links.new(bp.outputs[0], b2.inputs['Normal']); nt.links.new(b2.outputs[0], b.inputs['Normal'])
    # dirt in the corners: older, deeper gold
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .03; ao.samples = 8; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (.26, .115, .025, 1); mx.inputs[7].default_value = (1.0, .640, .215, 1); cr = nt.nodes.new('ShaderNodeMath'); cr.operation = 'POWER'; cr.inputs[1].default_value = 1.6; nt.links.new(ao.outputs[1], cr.inputs[0]); nt.links.new(cr.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    enamel, _ = mat('enamel', **{'Base Color': (.002, .085, .045, 1), 'Metallic': 0.0, 'Roughness': .06, 'Coat Weight': 1.0, 'Coat Roughness': .03, 'IOR': 1.62, 'Emission Color': (.0, .22, .11, 1), 'Emission Strength': .12})
    return S, c, gold, enamel
if __name__ == '__main__':
    for name, make, half in (('qalb', qalb, .385), ('zennar', zennar, .695), ('chou3a3', chou3a3, 1.005)):
        if name not in ONLY: continue
        S, c, gold, enamel = scene(); c.data.ortho_scale = half*2; S.render.resolution_x = S.render.resolution_y = round(PX*half)
        g, e = make(); o = g.mesh(); o.data.materials.append(gold); q = e.mesh(); q.data.materials.append(enamel); S.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print(name, len(o.data.polygons), len(q.data.polygons), S.render.resolution_x)
