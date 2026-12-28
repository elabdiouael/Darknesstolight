# L-khizana: bookcase model, three.js axes (x right, y up, z to the viewer); T() turns them into Blender's.
import bpy, bmesh, math, random, numpy as np
from mathutils import Vector, Matrix
from shapely.geometry import LineString, Polygon, box as sbox, MultiLineString
from shapely.ops import unary_union, linemerge
R = random.Random(11); pi = math.pi
COLS, ROWS, TH, BH, DEEP, GAP, SH = 10, 3, 0.31, 1.0, 0.66, 0.012, 1.27
IW = COLS*(TH+GAP)+0.10; IH = ROWS*SH; FR, TK, OD = 0.17, 0.07, 0.98
W = IW+2*FR; TY = IH/2+TK; PH = 0.52; PY = -IH/2-TK-PH/2+0.03; DW = W/2; DH = IH+2*TK+0.02
FLOOR = PY-PH/2-0.25; TILE = 1.15
def T(v): return Vector((v[0], -v[2], v[1]))
def seat(i):
    row, col = divmod(i, COLS); return IW/2-0.05-(col+0.5)*(TH+GAP), IH/2-(row+1)*SH+TK/2

class Build:
    """collects pieces: verts (three axes), faces, uv0 per corner, smooth flag"""
    def __init__(s, name): s.name, s.v, s.f, s.uv, s.sm = name, [], [], [], []
    def add(s, v, f, uv=None, grain=None, smooth=True, tile=TILE):
        n = len(s.v); s.v += [tuple(p) for p in v]
        ox, oy, k = R.random()*7, R.random()*7, 1+R.uniform(-.12, .12)
        if grain is None:
            a = np.array(v); ext = a.max(0)-a.min(0); g = int(ext.argmax()); G = np.eye(3)[g]
        else: G = np.array(grain, float); G /= np.linalg.norm(G)
        for i, q in enumerate(f):
            s.f.append([n+j for j in q]); s.sm.append(smooth)
            if uv is not None: s.uv.append([uv[j] for j in q]) if not callable(uv) else s.uv.append(uv(q)); continue
            p = np.array([v[j] for j in q], float); nn = np.zeros(3)
            for j in range(len(p)): nn += np.cross(p[j], p[(j+1) % len(p)])
            l = np.linalg.norm(nn); nn = nn/l if l > 1e-12 else np.array([0, 0, 1.])
            g = G-nn*G.dot(nn)
            if np.linalg.norm(g) < 0.35: g = np.array([1., 0, 0]) if abs(nn[0]) < .7 else np.array([0, 0, 1.]); g = g-nn*g.dot(nn); sc = .45
            else: sc = 1
            g /= np.linalg.norm(g); c = np.cross(g, nn)
            s.uv.append([(float(x.dot(c))*k/tile+ox, float(x.dot(g))*sc/tile+oy) for x in p])
    def rbox(s, w, h, d, x=0, y=0, z=0, b=0.012, seg=2, grain=None, rot=None, div=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, h, d), verts=bm.verts)
        if b: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(b, w*.45, h*.45, d*.45), segments=seg, profile=.5, affect='EDGES')
        if div:
            ax = int(np.argmax([w, h, d])); L = [w, h, d][ax]; N = [0, 0, 0]; N[ax] = 1
            for q in [-L/2+.022, L/2-.022]+[L*(i/div-.5) for i in range(1, div)]:
                P = [0, 0, 0]; P[ax] = q; bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=P, plane_no=N)
        M = rot or Matrix(); bm.verts.index_update(); v = [tuple((M @ p.co)+Vector((x, y, z))) for p in bm.verts]; f = [[q.index for q in g.verts] for g in bm.faces]; bm.free()
        if grain is None: grain = np.eye(3)[int(np.argmax([w, h, d]))]
        if rot: grain = tuple(rot.to_3x3() @ Vector(grain))
        s.add(v, f, grain=grain)
    def sweep(s, prof, path, closed=False, up=(0, 1, 0)):
        """prof: [(out, height)], path: list of (point, outward vector already mitred)"""
        n = len(prof); m = len(path); U = np.array(up, float)
        for i in range(m if closed else m-1):  # one plank per side so the mitre joint shows
            a, b = path[i], path[(i+1) % m]; v = []
            for (p, o) in (a, b): v += [tuple(np.array(p)+np.array(o)*u+U*h) for u, h in prof]
            s.add(v, [[j, j+1, n+j+1, n+j] for j in range(n-1)], grain=np.array(b[0])-np.array(a[0]))
    def frame(s, w, h, prof, at, flip=1):
        """rectangular moulding in the xy plane; prof: (inward from the outer edge, height along z)"""
        x, y, z = at; P = [((x-w/2, y-h/2, z), (1, 1, 0)), ((x+w/2, y-h/2, z), (-1, 1, 0)), ((x+w/2, y+h/2, z), (-1, -1, 0)), ((x-w/2, y+h/2, z), (1, -1, 0))]
        s.sweep(prof[::-1] if flip > 0 else prof, P, True, (0, 0, flip))
    def lathe(s, prof, at, n=28, axis='y', grain=(0, 1, 0)):
        v, f, m = [], [], len(prof)
        for i in range(n):
            a = i/n*2*pi
            for r, h in prof: v.append((r*math.cos(a), h, -r*math.sin(a)) if axis == 'y' else (r*math.cos(a), r*math.sin(a), h))
        for i in range(n):
            for j in range(m-1): f.append([i*m+j, ((i+1) % n)*m+j, ((i+1) % n)*m+j+1, i*m+j+1])
        s.add([(p[0]+at[0], p[1]+at[1], p[2]+at[2]) for p in v], f, grain=grain)
    def torus(s, r, t, at, n=36, m=12, tilt=0):
        v, f = [], []
        for i in range(n):
            a = i/n*2*pi
            for j in range(m): b = j/m*2*pi; x, y, z = (r+t*math.cos(b))*math.cos(a), (r+t*math.cos(b))*math.sin(a), t*math.sin(b); y, z = y*math.cos(tilt)-z*math.sin(tilt), y*math.sin(tilt)+z*math.cos(tilt); v.append((x+at[0], y+at[1], z+at[2]))
        for i in range(n):
            for j in range(m): f.append([i*m+j, ((i+1) % n)*m+j, ((i+1) % n)*m+(j+1) % m, i*m+(j+1) % m])
        s.add(v, f, grain=(1, 0, 0))
    def slab(s, pts, z0, z1, b=.012, grain=(1, 0, 0), holes=(), back=True, seg=2):
        """extruded polygon with a rounded front edge"""
        bm = bmesh.new(); loops = []
        for ring in [pts, *holes]:
            vs = [bm.verts.new((x, y, z1)) for x, y in ring]; loops += [bm.edges.new((vs[i], vs[(i+1) % len(vs)])) for i in range(len(vs))]
        if holes: r = bmesh.ops.triangle_fill(bm, edges=loops, use_beauty=True, use_dissolve=False, normal=(0, 0, 1))
        else: bm.faces.new(bm.verts[:])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
        for f in bm.faces:
            if f.normal.z < 0: f.normal_flip()
        edge = [e for e in bm.edges if e.is_boundary]; ex = bmesh.ops.extrude_edge_only(bm, edges=edge); low = [v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)]
        for v in low: v.co.z = z0
        if b: bmesh.ops.bevel(bm, geom=[e for e in edge if e.is_valid], offset=b, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        bm.normal_update(); bm.verts.index_update(); s.add([tuple(v.co) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], grain=grain); bm.free()
    def strap(s, lines, w, prof, z, both=False, dome=.0):
        """mitred straps. prof: [(half width factor, height)] from the wall foot to the top; the two halves meet on the centre line"""
        und = unary_union([LineString(l) for l in lines]); seg = set(); key = lambda p: (round(p[0], 4), round(p[1], 4))
        for g in (und.geoms if hasattr(und, 'geoms') else [und]):
            c = [key(p) for p in g.coords]
            for a, b in zip(c, c[1:]):
                if math.dist(a, b) > .004: seg.add((min(a, b), max(a, b)))
        nb = {}
        for a, b in seg: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
        for a in nb: nb[a].sort(key=lambda b: math.atan2(b[1]-a[1], b[0]-a[0]))
        def corner(a, b, side, h):  # corner of strap a->b at a, on its left (+1) or right (-1)
            L = nb[a]; d = np.array(b)-np.array(a); d /= np.linalg.norm(d); n = np.array([-d[1], d[0]])*side; A = np.array(a)
            if len(L) == 1: return A+n*h-d*h*.0
            o = L[(L.index(b)+side) % len(L)]; e = np.array(o)-A; e /= np.linalg.norm(e); m = np.array([-e[1], e[0]])*-side
            t = d+e; cr = d[0]*e[1]-d[1]*e[0]
            if abs(cr) < 1e-3: return A+n*h
            q = np.linalg.solve(np.array([[n[0], n[1]], [m[0], m[1]]]), [h, h]); l = np.linalg.norm(q)
            return A+(q if l < h*3.2 else q*(h*3.2/l))
        for a, b in seg:
            v = []; k = len(prof)
            ends = [(a, b, 1), (b, a, -1)]
            for side in (1, -1):
                for (p, q, s2) in ends: v += [(*corner(p, q, side*s2, w*f), z+h) for f, h in prof]
            c = [(*a, z+prof[-1][1]+dome), (*b, z+prof[-1][1]+dome)]; n0 = len(v); v += c; f = []
            for sd in (0, 1):
                A, B = sd*2*k, sd*2*k+k
                for j in range(k-1): q = [A+j, B+j, B+j+1, A+j+1]; f.append(q[::-1] if sd == 0 else q)
                q = [A+k-1, B+k-1, n0+1, n0]; f.append(q[::-1] if sd == 0 else q)
            if both:
                f += [[0, 2*k, 3*k, k][::-1]]  # plain back
                v = [(p[0], p[1], 2*z-p[2]) for p in v]; f = [q[::-1] for q in f]  # the carved side looks inwards: that is what an open door shows
            s.add(v, f, grain=(b[0]-a[0], b[1]-a[1], 0), smooth=False)
    def mesh(s, tilt=None):
        me = bpy.data.meshes.new(s.name); me.from_pydata([T(v) for v in s.v], [], s.f); uv = me.uv_layers.new(name='uv0')
        i = 0
        for q in s.uv:
            for c in q: uv.data[i].uv = c; i += 1
        me.polygons.foreach_set('use_smooth', s.sm); me.validate(clean_customdata=False); me.update(); o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o); return o

def girih(x0, y0, x1, y1, cell):
    nx, ny = max(1, round((x1-x0)/cell)), max(1, round((y1-y0)/cell)); cx, cy = (x1-x0)/nx, (y1-y0)/ny; out = []; C = .5; a = C*(math.sqrt(2)-1); P = C*.56; q = math.sqrt(.5); clip = sbox(0, 0, nx, ny)
    for y in range(ny+1):
        for x in range(nx+1):
            for i in range(8):
                t0 = i*pi/4
                for t in (t0-pi/8, t0+pi/8): out.append(((x+math.cos(t0)*P, y+math.sin(t0)*P), (x+math.cos(t)*P*.765, y+math.sin(t)*P*.765)))
            for sx, sy in ((1, 0), (0, 1), (-1, 0), (0, -1)): out.append(((x+sx*P, y+sy*P), (x+sx*C, y+sy*C)))
            for sx in (1, -1):
                for sy in (1, -1): k = (x+sx*C*.72, y+sy*C*.72); out += [((x+sx*P*q, y+sy*P*q), k), (k, (x+sx*C, y+sy*a)), (k, (x+sx*a, y+sy*C))]
    res = []
    for l in out:
        g = LineString([(round(p[0], 6), round(p[1], 6)) for p in l]).intersection(clip)
        if g.geom_type == 'LineString' and g.length > 1e-3: res.append([(x0+p[0]*cx, y0+p[1]*cy) for p in g.coords])
    return res
def clip_to(lines, poly):
    out = []
    for l in lines:
        g = LineString(l).intersection(poly)
        for h in (g.geoms if hasattr(g, 'geoms') else [g]):
            if h.geom_type == 'LineString' and h.length > .004: out.append(list(h.coords))
    return out
def foils(x0, x1, y0, rise, n, m=9):
    P = [((x0+x1)/2+math.cos(i/n*pi)*(x1-x0)/2, y0+math.sin(i/n*pi)*rise) for i in range(n+1)]; out = []
    for (ax, ay), (bx, by) in zip(P, P[1:]):
        mx, my, nx, ny = (ax+bx)/2, (ay+by)/2, by-ay, -(bx-ax); c = (mx+nx*.42, my+ny*.42)
        out += [((1-t)**2*ax+2*t*(1-t)*c[0]+t*t*bx, (1-t)**2*ay+2*t*(1-t)*c[1]+t*t*by) for t in (j/m for j in range(m))]
    return out+[P[-1]]
def star(x, y, r, k=.765, turn=pi/8): return [(x+math.cos(i*pi/8+turn)*(r if i % 2 == 0 else r*k), y+math.sin(i*pi/8+turn)*(r if i % 2 == 0 else r*k)) for i in range(16)]

OVOLO = [(0, 0), (0, .018), (.004, .024), (.012, .027), (.020, .024), (.026, .016), (.030, .013), (.036, .012), (.040, .004), (.040, 0)]
def make():
    wood, relief, brass, cloth, door, dbrass = (Build(n) for n in ('wood', 'relief', 'brass', 'cloth', 'door', 'dbrass'))
    # posts: core, two beads and a fluted face
    for s in (-1, 1):
        x = s*(IW+FR)/2; wood.rbox(FR, IH+2*TK, OD, x, 0, 0, .014, 3)
        for q, r in ((-.055, .011), (0, .020), (.055, .011)): wood.lathe([(r, -IH/2+.06), (r, IH/2-.06)], (x+q, 0, OD/2-.002), 14)
        for y in (-IH/2+.05, IH/2-.05): wood.rbox(FR-.012, .035, .03, x, y, OD/2+.004, .010)
    for i in range(ROWS+1):
        y = IH/2-i*SH; wood.rbox(IW+.02, TK-.012, OD-.08, 0, y, -.035, .006, 1); wood.rbox(IW+.004, TK, .06, 0, y, OD/2-.036, .022, 4)
        if i: brass.rbox(IW-.02, .012, .012, 0, y+TK/2+.004, OD/2-.03, .004, 2)
    cloth.add([(-IW/2, -IH/2, -OD/2+.03), (IW/2, -IH/2, -OD/2+.03), (IW/2, IH/2, -OD/2+.03), (-IW/2, IH/2, -OD/2+.03)], [[0, 1, 2, 3]], uv=[(0, 0), (IW, 0), (IW, IH), (0, IH)])
    # base: carcass, two drawers, mouldings, feet
    wood.rbox(W+.08, PH-.04, OD+.05, 0, PY, 0, .012); zf = OD/2+.025
    def U(w, d, prof, y):
        x, z = w/2, d/2; wood.sweep(prof, [((-x, y, -z), (-1, 0, 0)), ((-x, y, z), (-1, 0, 1)), ((x, y, z), (1, 0, 1)), ((x, y, -z), (1, 0, 0))])
    TOPM = [(-.02, .062), (.074, .062), (.088, .056), (.094, .044), (.088, .032), (.074, .027), (.062, .024), (.050, .012), (.044, -.004), (.030, -.018), (.018, -.024), (.012, -.030), (.012, -.042), (0, -.046), (-.02, -.046)]
    BOTM = [(-.02, .080), (.006, .078), (.014, .066), (.018, .050), (.030, .040), (.048, .034), (.062, .022), (.068, .008), (.068, -.004), (.080, -.010), (.092, -.022), (.094, -.060), (.086, -.074), (-.02, -.074)]
    U(W+.08, OD+.05, TOPM, PY+PH/2-.02); U(W+.08, OD+.05, BOTM, PY-PH/2+.05)
    wood.rbox(W+.02, .03, OD+.02, 0, PY-PH/2-.02, 0, .006, 1)
    for s in (-1, 1):
        w, h, x = W/2-.06, .285, s*(W/4+.006); y = PY+.012; wood.rbox(w, h, .036, x, y, zf+.006, .010, 3); wood.frame(w-.05, h-.05, OVOLO, (x, y, zf+.023))
        X, Y = (w-.13)/2, (h-.13)/2
        relief.strap(girih(x-X, y-Y, x+X, y+Y, .155), .0085, [(1.35, 0), (1.05, .012), (.7, .016)], zf+.024, dome=.0015)
        brass.slab(star(x, y, .062), zf+.036, zf+.050, .004); brass.lathe([(.034, 0), (.030, .008), (.016, .012), (.014, .024), (.022, .032), (.020, .042), (.0, .046)], (x, y, zf+.048), 24, 'z'); brass.torus(.046, .0075, (x, y-.040, zf+.074), tilt=.16)
    foot = [(.0, 0), (.066, 0), (.074, .012), (.066, .026), (.052, .034), (.060, .050), (.094, .082), (.104, .118), (.092, .152), (.066, .172), (.076, .186), (.084, .200), (.0, .204)]
    for x in (-1, 1):
        for z in (-1, 1): wood.lathe(foot, (x*(W/2-.03), FLOOR, z*(OD/2-.04)), 32)
    # crown
    CW = W/2+.11; k = .16; pts = [(-CW, 0), (CW, 0), (CW, .40)]+[(CW-.02*t-.14*t*t, .40+.10*(1-(1-t)**2)) for t in (.25, .5, .75)]+foils(-CW+k, CW-k, .50, .40, 9)+[(-CW+.02*t+.14*t*t, .40+.10*(1-(1-t)**2)) for t in (.75, .5, .25)]+[(-CW, .40)]
    P = Polygon(pts).buffer(0); P = P if P.geom_type == 'Polygon' else max(P.geoms, key=lambda g: g.area); up = lambda ring: [(x, y+TY) for x, y in list(ring.coords)[:-1]]
    ccw = lambda r: r if Polygon(r).exterior.is_ccw else r[::-1]
    wood.slab(ccw(up(P.exterior)), -OD/2, OD/2+.004, .014, seg=3)
    ins = P.buffer(-.062, join_style=1).simplify(.002); low = ins.intersection(sbox(-9, .47, 9, 9)); low = low if low.geom_type == 'Polygon' else max(low.geoms, key=lambda g: g.area)
    wood.slab(ccw(up(P.exterior)), OD/2, OD/2+.034, .013, holes=[up(low.exterior)[::-1]], seg=3)
    b = low.bounds; relief.strap(clip_to(girih(-1.98, TY+.33, 1.98, TY+.99, .22), Polygon(up(low.exterior)).buffer(.006)), .0125, [(1.35, 0), (1.05, .017), (.7, .022)], OD/2+.004, dome=.002)
    LW, LH = W-.10, .36; y = TY+.255; brass.frame(LW+.05, LH+.05, [(0, 0), (0, .016), (.005, .022), (.012, .023), (.018, .017), (.025, .012), (.025, .002)], (0, y, OD/2+.034))
    U(W+.02, OD-.0, [(-.02, .06), (.090, .06), (.100, .052), (.102, .040), (.094, .030), (.080, .024), (.066, .012), (.058, -.004), (.044, -.018), (.030, -.026), (.022, -.036), (.022, -.048), (.010, -.054), (-.02, -.054)], TY+.0)
    B = (0, TY+.655); brass.slab(star(*B, .135), OD/2+.03, OD/2+.054, .008, seg=3); brass.slab(star(*B, .092, turn=0), OD/2+.05, OD/2+.070, .007, seg=3); brass.lathe([(.046, 0), (.046, .010), (.040, .016), (.036, .014), (.034, .012), (.028, .024), (.014, .033), (0, .036)], (*B, OD/2+.066), 28, 'z')
    # door (hinge at the origin, panel towards +x, inner face -z)
    FRW, t = .135, .06; d = Build('door')
    door.rbox(FRW, DH, t, FRW/2, 0, .03, .010, 2, div=26); door.rbox(FRW, DH, t, DW-FRW/2-.006, 0, .03, .010, 2, div=26); iw = DW-2*FRW-.006; cx = FRW+iw/2
    ys = [DH/2-FRW/2, -DH/2+FRW/2, -DH*.17]
    for y in ys: door.rbox(iw+.004, FRW if y != ys[2] else .10, t-.004, cx, y, .03, .008, 2, grain=(1, 0, 0), div=12)
    for y0, y1 in ((-DH/2+FRW, ys[2]-.05), (ys[2]+.05, DH/2-FRW)):
        h = y1-y0; y = (y0+y1)/2
        for fl in (1, -1): door.frame(iw+.004, h+.004, [(u, v*.8) for u, v in OVOLO], (cx, y, .03+fl*.008), fl)
        door.strap(girih(cx-iw/2+.03, y0+.03, cx+iw/2-.03, y1-.03, .37), .0165, [(1, -.0165), (1, .010), (.66, .0165)], .03, True, .0025)
    for z, fl in ((.06, 1), (0, -1)):
        x, y = DW-FRW/2-.006, .03; q = Build('q'); q.slab(star(x, y, .046), 0, .010, .003); q.lathe([(.024, 0), (.020, .008), (.011, .012), (.010, .022), (.017, .029), (.015, .037), (0, .040)], (x, y, .008), 24, 'z'); q.torus(.036, .006, (x, y-.032, .032), tilt=.14)
        dbrass.add([(p[0], p[1], z+fl*p[2]) for p in q.v], [f if fl > 0 else f[::-1] for f in q.f], grain=(1, 0, 0))
    for s in (-1, 1):
        for y in (-DH*.36, 0, DH*.36): brass.lathe([(0, -.115), (.009, -.112), (.012, -.104), (.020, -.098), (.020, -.034), (.0185, -.032), (.020, -.030), (.020, .030), (.0185, .032), (.020, .034), (.020, .098), (.012, .104), (.009, .112), (0, .115)], (s*(W/2+.012), y, OD/2+.014), 18)
    return wood, relief, brass, cloth, door, dbrass

def book():
    """one volume, spine to +z. zone: 0 spine, 1 board outside, 2 paper, 3 board edges / inside"""
    v, f, uv, zone, lm, r = [], [], [], [], [], TH/2
    N = 14; dome = .072; bands = (.13, .32, .51, .70, .89); Y = [0, .004, .012, .024]
    def put(q, x0, y0, x1, y1): lm.extend((x0+a*(x1-x0), y0+b*(y1-y0)) for a, b in q)
    for b in bands: Y += [b-.024, b-.017, b-.011, b, b+.011, b+.017, b+.024]
    Y = sorted(Y+[.976, .988, .996, 1]+[(a+b)/2 for a, b in zip((.024,)+bands, bands+(.976,))])
    def bump(y):
        k = max(max(0, 1-((y-b)/.019)**2)**.5 if abs(y-b) < .019 else 0 for b in bands)*.017
        e = min(y, 1-y); return k-(.012*(1-e/.012)**2 if e < .012 else 0)
    def grid(P, UV, z, flip=False):
        n = len(v); a, b = len(P), len(P[0]); v.extend(p for row in P for p in row); uv.extend(q for row in UV for q in row)
        for j in range(a-1):
            for i in range(b-1): q = [n+j*b+i, n+j*b+i+1, n+(j+1)*b+i+1, n+(j+1)*b+i]; f.append(q[::-1] if flip else q); zone.append(z)
    P, U = [], []
    for y in Y:
        q = bump(y); row, ur = [], []
        for i in range(N+1): a = i/N*pi; row.append((-math.cos(a)*(r-.004+q*.25), y*BH, math.sin(a)**.85*(dome+q)-.012)); ur.append((i/N, y))
        P.append(row); U.append(ur)
    grid(P, U, 0); put([q for w in U for q in w], .01, .005, .36, .85)
    D = -DEEP; ct = .024; e = .0065  # boards with rounded edges, a groove along the spine
    for s in (1, -1):
        ring = [(-.012, -.010), (-.030, -.012), (-.046, -.005), (-.060, 0)]; depth = [z for z, _ in ring]+[D+.10, D+e, D+e*.3, D]; off = [o for _, o in ring]+[0, 0, -e*.3, -e]
        ys = [0, e*.3, e, .5, 1-e, 1-e*.3, 1]; yo = [-e, -e*.3, 0, 0, 0, -e*.3, -e]
        P = [[(s*(r+min(off[i], 0)+yo[j]), y*BH, z) for i, z in enumerate(depth)] for j, y in enumerate(ys)]; U = [[((-.012-z)/(-.012-D), y) for z in depth] for y in ys]; grid(P, U, 1, s < 0); put([q for w in U for q in w], *((.38, .005, .67, .85) if s > 0 else (.69, .005, .98, .85))); ei = 0
        xi = s*(r-ct); x = s*(r-e)
        for A in ([[(x, BH, depth[0]), (x, BH, D)], [(xi, BH, depth[0]), (xi, BH, D)]], [[(x, 0, D), (x, BH, D)], [(xi, 0, D), (xi, BH, D)]], [[(xi, BH, depth[0]), (xi, BH, D)], [(xi, 0, depth[0]), (xi, 0, D)]]):
            n = len(v); q = [A[0][0], A[0][1], A[1][1], A[1][0]]; c = np.cross(np.subtract(q[1], q[0]), np.subtract(q[2], q[0])); want = np.array([0, 1, 0]) if A[0][0][1] == BH and A[1][0][1] == BH else np.array([0, 0, -1]) if A[0][0][2] == D and A[1][1][2] == D else np.array([-s, 0, 0])
            if c.dot(want) < 0: q = q[::-1]
            v.extend(q); uv.extend([(0, 0), (1, 0), (1, 1), (0, 1)]); f.append([n, n+1, n+2, n+3]); zone.append(3); e0 = .5+(ei+(3 if s < 0 else 0))*.08; put([(0, 0), (1, 0), (1, 1), (0, 1)], e0, .88, e0+.06, .99); ei += 1
    p, t, zb = r-ct, BH-.028, D+.026; M = 8; X = [(-p+2*p*i/M) for i in range(M+1)]; cu = [.020*(1-(x/p)**2) for x in X]
    grid([[(x, t, .02) for x in X], [(x, t, zb+c) for x, c in zip(X, cu)]], [[(i/M, 0) for i in range(M+1)], [(i/M, 1) for i in range(M+1)]], 2); put([(i/M, 0) for i in range(M+1)]+[(i/M, 1) for i in range(M+1)], .01, .88, .22, .99)
    grid([[(x, t, zb+c) for x, c in zip(X, cu)], [(x, .02, zb+c) for x, c in zip(X, cu)]], [[(i/M, 0) for i in range(M+1)], [(i/M, 1) for i in range(M+1)]], 2); put([(i/M, 0) for i in range(M+1)]+[(i/M, 1) for i in range(M+1)], .24, .88, .46, .99)
    # head band, silk
    grid([[(x, BH-.020+.006*math.sin(k*pi), .012-.022*k) for x in X] for k in (0, .33, .66, 1)], [[(i/M, .02) for i in range(M+1)]]*4, 3); put([(i/M, 0) for i in range(M+1)]*4, .01, .88, .22, .885)
    assert len(lm) == len(v); return v, f, uv, zone, lm
