# "L-bni": building kit. Sizes in three.js axes (x right, y up, z to the viewer). A model is a list of charts: every chart is one unfolded piece (uv in units),
# so the packer can give each its own place in the pictures. A repeated piece (`again`) is painted once and keeps its own light.
import math, random, numpy as np, shapely
from contextlib import contextmanager
from shapely.geometry import Polygon, LineString, box as sbox
from shapely.ops import unary_union
pi = math.pi
ARCH = [[0.10599,1],[0.10599,0.54932],[0.08103,0.52556],[0.05916,0.50043],[0.04054,0.47411],[0.02531,0.4468],[0.01358,0.41871],[0.00544,0.39003],[0.00095,0.36098],[0.00015,0.33178],[0.00303,0.30264],[0.00957,0.27378],[0.01974,0.24541],[0.03345,0.21773],[0.0506,0.19095],[0.07107,0.16528],[0.0947,0.14089],[0.12133,0.11798],[0.15074,0.0967],[0.18274,0.07721],[0.21707,0.05967],[0.2535,0.04419],[0.29174,0.0309],[0.33152,0.01988],[0.37254,0.01123],[0.4145,0.00501],[0.45709,0.00125],[0.5,0]]
ARCH = ARCH+[[1-x, y] for x, y in ARCH[:-1][::-1]]
def arch(w, h, every=2, x=0, y=0):
    """same outline as the page (lib/arches.ts): the shutters and the rooms have to fit it"""
    n = len(ARCH); keep = [i for i in range(n) if i in (0, 1, n-2, n-1, (n-1)//2) or (i-1) % every == 0 and i <= (n-1)//2 or (n-2-i) % every == 0 and i > (n-1)//2]; return [((ARCH[i][0]-.5)*w+x, (1-ARCH[i][1])*h+y) for i in keep]
def rot_y(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rot_x(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def rot_z(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

class Chart:
    __slots__ = ('mat', 'tint', 'f', 'uv', 'smooth', 'dens', 'am', 'places', 'n', 'lite', 'tag', 'near')
class Model:
    def __init__(s, seed=1): s.own = []; s.small = []; s.M = [(np.eye(3), np.zeros(3), 1.)]; s.R = random.Random(seed); s.mat = 'plaster'; s.t = (0, 0, 0); s.d = 1.; s.am = (0, 0); s.rec = None; s.proxies = []; s.tag = ''; s.near = False; s.origin = {}
    @contextmanager
    def at(s, x=0, y=0, z=0, ry=0, k=1., rx=0, rz=0):
        r, t, c = s.M[-1]; q = rot_y(ry)
        if rx: q = q@rot_x(rx)
        if rz: q = q@rot_z(rz)
        s.M.append((r@q, t+r@(np.array([x, y, z], float)*c), c*k)); yield s; s.M.pop()
    @contextmanager
    def use(s, mat, warm=0., glow=0, dens=None):
        w = (s.mat, s.t, s.am, s.d); s.mat = mat; s.t = (warm, 0, 0); s.am = (0, glow)
        if dens: s.d = w[3]*dens
        yield s; s.mat, s.t, s.am, s.d = w
    @contextmanager
    def only_near(s): w = s.near; s.near = True; yield s; s.near = w
    @contextmanager
    def part(s, tag, x=0, y=0, z=0):
        """a piece that leaves as a mesh of its own, measured from its own origin"""
        w = s.tag; s.tag = tag; s.origin[tag] = np.array([x, y, z], float)
        with s.at(x, y, z): yield s
        s.tag = w
    @contextmanager
    def fine(s, k): w = s.d; s.d = w*k; yield s; s.d = w
    def again(s, spots, fn):
        """first spot is modelled, the others show the same piece"""
        was = s.rec; a = len(s.own) if was is None else was[0]+was[1]
        for i, p in enumerate(spots):
            p = tuple(p)+(0,)*(4-len(p)) if len(p) < 4 else p; s.rec = was if i == 0 else [a, 0]
            with s.at(*p): fn()
        s.rec = was
    def chart(s, v, f, uv, smooth=False, light=None, dens=1., lite=1.):
        """v: points, f: faces, uv: one (u, v) per point (cut the points where the unfolding is cut)"""
        r, t, c = s.M[-1]; v = np.asarray(v, float); P = v@r.T*c+t; uv = np.asarray(uv, float)
        if smooth is True:
            N = np.zeros_like(P); key = [tuple(np.round(p, 5)) for p in P]; acc = {}
            for q in f:
                a = P[q]; n = sum(np.cross(a[i]-a[0], a[i+1]-a[0]) for i in range(1, len(q)-1))
                for i in q: acc[key[i]] = acc.get(key[i], 0)+n
            for i in range(len(P)): n = acc.get(key[i], np.zeros(3)); N[i] = n/(np.linalg.norm(n)+1e-12) if np.ndim(n) else 0
        else: N = None
        if s.rec is not None:
            o = s.own[s.rec[0]+s.rec[1]]; s.rec[1] += 1; o.places.append((P, N, light)); return o
        o = Chart(); o.mat, o.tint, o.f, o.uv, o.smooth, o.dens, o.am, o.lite = s.mat, (s.t[0], s.R.random(), s.R.random()), [list(q) for q in f], uv*c, smooth, s.d*dens, s.am, lite; o.places = [(P, N, light)]; o.n = len(v); o.tag, o.near = s.tag, s.near; s.own.append(o); return o
    # ---- pieces
    def quad(s, a, b, c, d, uv=None, **k):
        a, b, c, d = map(lambda q: np.array(q, float), (a, b, c, d))
        if uv is None: w = max(np.linalg.norm(b-a), np.linalg.norm(c-d)); h = max(np.linalg.norm(d-a), np.linalg.norm(c-b)); uv = [(0, 0), (w, 0), (w, h), (0, h)]
        return s.chart([a, b, c, d], [[0, 1, 2, 3]], uv, **k)
    def rect(s, x0, y0, x1, y1, z=0, **k): return s.quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), uv=[(x0, y0), (x1, y0), (x1, y1), (x0, y1)], **k)
    def box(s, w, h, d, faces='fblrtu', b=0., hole=None, **k):
        """standing on y = 0; b = real chamfer of the top edges (the small round of every other edge comes from the bake)"""
        a, c = w/2, d/2; e = min(b, a*.9, c*.9, h*.9); H = h-e; i, j = a-e, c-e
        if 'f' in faces: s.quad((-a, 0, c), (a, 0, c), (a, H, c), (-a, H, c), **k)
        if 'r' in faces: s.quad((a, 0, c), (a, 0, -c), (a, H, -c), (a, H, c), **k)
        if 'b' in faces: s.quad((a, 0, -c), (-a, 0, -c), (-a, H, -c), (a, H, -c), **k)
        if 'l' in faces: s.quad((-a, 0, -c), (-a, 0, c), (-a, H, c), (-a, H, -c), **k)
        if 't' in faces:
            if hole:  # something stands on it: only the ledge around shows
                p, q = hole; s.quad((-i, h, j), (i, h, j), (p, h, q), (-p, h, q), **k); s.quad((i, h, j), (i, h, -j), (p, h, -q), (p, h, q), **k); s.quad((i, h, -j), (-i, h, -j), (-p, h, -q), (p, h, -q), **k); s.quad((-i, h, -j), (-i, h, j), (-p, h, q), (-p, h, -q), **k)
            else: s.quad((-i, h, j), (i, h, j), (i, h, -j), (-i, h, -j), **k)
            if e: s.quad((-a, H, c), (a, H, c), (i, h, j), (-i, h, j), **k); s.quad((a, H, c), (a, H, -c), (i, h, -j), (i, h, j), **k); s.quad((a, H, -c), (-a, H, -c), (-i, h, -j), (i, h, -j), **k); s.quad((-a, H, -c), (-a, H, c), (-i, h, j), (-i, h, -j), **k)
        if 'u' in faces: s.quad((-a, 0, -c), (a, 0, -c), (a, 0, c), (-a, 0, c), **k)
    def plate(s, shape, z=0, **k):
        """flat shape with holes, facing +z"""
        for g in (shape.geoms if hasattr(shape, 'geoms') else [shape]):
            if g.is_empty or g.area < 1e-7: continue
            v, f, ix = [], [], {}
            for t in shapely.constrained_delaunay_triangles(g).geoms:
                q = []
                for p in list(t.exterior.coords)[:3]:
                    key = (round(p[0], 6), round(p[1], 6))
                    if key not in ix: ix[key] = len(v); v.append((p[0], p[1], z))
                    q.append(ix[key])
                a, b, c = (np.array(v[i]) for i in q); f.append(q if np.cross(b-a, c-a)[2] > 0 else q[::-1])
            s.chart(v, f, [(p[0], p[1]) for p in v], **k)
    def rim(s, line, z0, z1, closed=False, smooth=True, inside=True, **k):
        """wall that follows an outline in the xy plane, from depth z0 (back) to z1 (front)"""
        P = [tuple(p) for p in line]; P = P+[P[0]] if closed else P; L = [0]
        for a, b in zip(P, P[1:]): L.append(L[-1]+math.dist(a, b))
        n = len(P); v = [(x, y, z1) for x, y in P]+[(x, y, z0) for x, y in P]; uv = [(l, abs(z1-z0)) for l in L]+[(l, 0) for l in L]; f = [[i+1, i, n+i, n+i+1] if inside else [i, i+1, n+i+1, n+i] for i in range(n-1)]; s.chart(v, f, uv, smooth, **k)
    def ribbon(s, inner, outer, z, **k):
        n = len(inner); L = [0]
        for a, b in zip(outer, outer[1:]): L.append(L[-1]+math.dist(a, b))
        w = max(math.dist(a, b) for a, b in zip(inner, outer)); s.chart([(x, y, z) for x, y in inner]+[(x, y, z) for x, y in outer], [[i, i+1, n+i+1, n+i] for i in range(n-1)], [(l, 0) for l in L]+[(l, w) for l in L], **k)
    def lathe(s, prof, n=16, a0=0, a1=2*pi, flute=None, smooth=True, cuts=1, **k):
        """prof: (radius, height) from the bottom up. flute(angle, i) scales the radius"""
        L = [0]
        for a, b in zip(prof, prof[1:]): L.append(L[-1]+math.dist(a, b))
        R_ = max(p[0] for p in prof); m = len(prof); per = n//cuts
        for c in range(cuts):
            v, uv, f = [], [], []
            for i in range(per+1):
                a = a0+(a1-a0)*(c*per+i)/n
                for j, (r, h) in enumerate(prof): q = r*(flute(a, j) if flute else 1); v.append((math.sin(a)*q, h, math.cos(a)*q)); uv.append(((a-a0)*R_, L[j]))
            for i in range(per):
                for j in range(m-1):
                    q = [i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1]
                    if prof[j][0] < 1e-5: q = [q[0], q[2], q[3]]
                    elif prof[j+1][0] < 1e-5: q = [q[0], q[1], q[2]]
                    f.append(q)
            s.chart(v, f, uv, smooth, **k)
    def ball(s, r, n=14, m=8, **k): s.lathe([(max(1e-6, r*math.sin(pi*j/m)), r-r*math.cos(pi*j/m)) for j in range(m+1)], n, **k)
    def sweep(s, prof, half_w, half_d, **k):
        """moulding around a rectangle: prof (out, height) from the bottom to the top, mitred corners"""
        L = [0]
        for a, b in zip(prof, prof[1:]): L.append(L[-1]+math.dist(a, b))
        for i, (w, d) in enumerate(((half_w, half_d), (half_d, half_w), (half_w, half_d), (half_d, half_w))):
            with s.at(ry=i*pi/2):
                v = [(-w-o, h, d+o) for o, h in prof]+[(w+o, h, d+o) for o, h in prof]; n = len(prof); uv = [(-w-o, L[j]) for j, (o, h) in enumerate(prof)]+[(w+o, L[j]) for j, (o, h) in enumerate(prof)]
                s.chart(v, [[j, n+j, n+j+1, j+1] for j in range(n-1)], uv, k.get('smooth', False), dens=k.get('dens', 1.))
    def tiles(s, w, run, rise, z=0, y=0, hip=(0, 0), pitch=.050, long=.115, seg=5, kinds=10, lift=.006, seed=3):
        """roof of half round glazed tiles: eave along x at (y, z), going up `rise` over `run` towards -z. hip: how much each end moves in at the top"""
        slope = math.hypot(run, rise); n = max(2, round(w/pitch)); p = w/n; ca, sa = run/slope, rise/slope; R = random.Random(seed); m = max(1, round(slope/long)); l = slope/m; r = p*.44
        T = lambda x, u, h: (x, y+u*sa+h*ca, z-u*ca+h*sa)  # u up the slope, h off it
        # the bed under the tiles, and the light of the slope (a flat proxy that must clear the top of the tiles, or it bakes black)
        P = [T(-w/2, 0, .002), T(w/2, 0, .002), T(w/2-hip[1], slope, .002), T(-w/2+hip[0], slope, .002)]; UV = [(-w/2, 0), (w/2, 0), (w/2-hip[1], slope), (-w/2+hip[0], slope)]
        g = len(s.proxies); r3, t3, c3 = s.M[-1]; s.proxies.append((np.array([T(a, b, r*1.11+lift+.003) for a, b in UV])@r3.T*c3+t3, np.array(UV)*c3))
        s.chart(P, [[0, 1, 2, 3]], UV, light=(g, np.array(UV)*c3), dens=.35)
        for i in range(n):
            x = -w/2+(i+.5)*p; top = slope
            if hip[0] > 0: top = min(top, (x+w/2)/hip[0]*slope)
            if hip[1] > 0: top = min(top, (w/2-x)/hip[1]*slope)
            for j in range(m):
                u0 = j*l; u1 = min(u0+l*1.10, top)
                if u1-u0 < l*.22: continue
                e = R.uniform(-.0015, .0015); r0, r1 = r*1.05, r*.90; k = R.randrange(kinds); key = (k, seg, s.tag); v, uv, uvl = [], [], []
                for q, (u, rr, hh) in enumerate(((u0, r0, lift), (u1, r1, 0.))):
                    for a in range(seg+1): t = pi*a/seg; v.append(T(x+e-rr*math.cos(t), u, rr*math.sin(t)*1.05+hh)); uv.append((rr*pi*a/seg, (u-u0))); uvl.append((x-rr*math.cos(t)*.9, min(max(u, 0), slope)))
                f = [[a, a+1, seg+2+a, seg+1+a] for a in range(seg)]; c = s.tile_chart(v, f, uv, uvl, key, g)
                if j == 0: q = [T(x+e-r0*math.cos(pi*a/seg), 0, r0*math.sin(pi*a/seg)*1.05+lift) for a in range(seg+1)]; s.tile_chart(q, [list(range(seg+1))[::-1]], [(-r0*math.cos(pi*a/seg)+r0, r0*math.sin(pi*a/seg)) for a in range(seg+1)], [(x, 0)]*(seg+1), ('cap', k % 3), g, flat=True)
    def tile_chart(s, v, f, uv, uvl, key, g, flat=False):
        r, t, c = s.M[-1]; P = np.asarray(v, float)@r.T*c+t; N = None
        if not flat:
            N = np.zeros_like(P)
            for q in f:
                n = np.cross(P[q[1]]-P[q[0]], P[q[2]]-P[q[0]])
                for i in q: N[i] += n
            N /= np.linalg.norm(N, axis=1, keepdims=True)
        pool = s.__dict__.setdefault('tilepool', {}); key = (key, s.tag); o = pool.get(key)
        if o is None:
            o = Chart(); o.mat, o.tint, o.f, o.uv, o.smooth, o.dens, o.am, o.lite = 'tile', (0, s.R.random(), s.R.random()), f, np.asarray(uv, float)*c, not flat, 1., (0, 0), 1.; o.places = []; o.n = len(v); o.tag, o.near = s.tag, s.near; pool[key] = o; s.small.append(o)
        o.places.append((P, N, (g, np.asarray(uvl, float)*c))); return o
    def crest(s, a, b, r=.026, long=.10, seg=6, up=(0, 1, 0)):
        """line of half round tiles that covers a ridge or a hip, from a up to b"""
        a, b, up = np.array(a, float), np.array(b, float), np.array(up, float); L = np.linalg.norm(b-a); t = (b-a)/L; n = max(1, round(L/long)); l = L/n; side = np.cross(t, up); side /= np.linalg.norm(side); h = np.cross(side, t); R_ = random.Random(9)
        for j in range(n):
            v, uv = [], []
            for u, rr, hh in ((j*l, r*1.08, .006), (j*l+l*1.08, r*.92, 0)):
                for i in range(seg+1): q = -.25+(pi+.5)*i/seg; v.append(a+t*u+side*(-rr*math.cos(q))*-1*-1+h*(rr*math.sin(q)+hh)); uv.append((rr*(pi+.5)*i/seg, u-j*l))
            f = [[i, i+1, seg+2+i, seg+1+i] for i in range(seg)]; A, B, C = (np.array(v[i]) for i in f[seg//2][:3])
            if np.cross(B-A, C-A).dot(h) < 0: f = [q[::-1] for q in f]
            c = np.array([v[i] for i in range(seg+1)]); s.chart_own('crest%d' % R_.randrange(6), v, f, uv)
            s.chart_own('crestcap', [v[i] for i in range(seg+1)], [list(range(seg+1))[::-1] if np.cross(c[seg//2]-c[0], c[seg]-c[0]).dot(-t) < 0 else list(range(seg+1))], [(x[0], 0) for x in uv[:seg+1]] and [(r-r*math.cos(pi*i/seg), r*math.sin(pi*i/seg)) for i in range(seg+1)], flat=True)
    def chart_own(s, key, v, f, uv, flat=False):
        """small shared piece with its own light"""
        o = s.tile_chart(v, f, uv, [(0, 0)]*len(v), key, None, flat); P, N, _ = o.places[-1]; o.places[-1] = (P, N, None); return o
    def hip(s, w, d, h, ridge=0., crests=True, **k):
        if crests:
            y = .022
            for sx in (1, -1):
                for sz in (1, -1): s.crest((sx*w/2, y, sz*d/2), (sx*ridge/2, h+y, 0))
            if ridge > .05: s.crest((-ridge/2-.02, h+y+.006, 0), (ridge/2+.02, h+y+.006, 0), r=.030)
        """four slopes; ridge = length left at the top along x"""
        over = (w-ridge)/2; s.tiles(w, d/2, h, z=d/2, hip=(over, over), **k)
        with s.at(ry=pi): s.tiles(w, d/2, h, z=d/2, hip=(over, over), **k)
        for sg in (1, -1):
            with s.at(ry=sg*pi/2): s.tiles(d, over, h, z=w/2, hip=(d/2, d/2), **k)
    @property
    def charts(s): return s.own+s.small  # pieces, then the small shared ones (roof tiles)
    @property
    def size(s): return sum(sum(len(q)-2 for q in c.f)*len(c.places) for c in s.charts)

# ---------- packing ----------
def pack(rects, size, pad):
    """skyline: rects [(w, h)] in pixels -> places [(x, y, turned)] or None"""
    sky = [[0, 0, size]]; out = [None]*len(rects)
    for i in sorted(range(len(rects)), key=lambda i: (-max(rects[i]), -min(rects[i]))):
        best = None
        for turn in (False, True):
            w, h = rects[i][::-1] if turn else rects[i]; w += pad; h += pad
            for a in range(len(sky)):
                x = sky[a][0]
                if x+w > size: break
                y, b, left = 0, a, w
                while left > 0: y = max(y, sky[b][1]); left -= sky[b][2]; b += 1
                if y+h > size: continue
                k = (y+h, x)
                if best is None or k < best[0]: best = (k, x, y, w, h, turn)
        if best is None: return None
        _, x, y, w, h, turn = best; out[i] = (x, y, turn); new = []
        for q in sky:
            if q[0]+q[2] <= x or q[0] >= x+w: new.append(q); continue
            if q[0] < x: new.append([q[0], q[1], x-q[0]])
            if q[0]+q[2] > x+w: new.append([x+w, q[1], q[0]+q[2]-x-w])
        new.append([x, y+h, w]); new.sort(); sky = []
        for q in new:
            if sky and sky[-1][1] == q[1] and sky[-1][0]+sky[-1][2] == q[0]: sky[-1][2] += q[2]
            else: sky.append(q)
    return out
def layout(items, size, pad, floor=2.):
    """items [(uv points, density)] -> uv in 0..1 for each, and pixels per unit"""
    B = [(uv.min(0), np.maximum(uv.max(0)-uv.min(0), 1e-4)) for uv, _ in items]; lo, hi, got = 1., 40000., None
    for _ in range(18):
        k = math.sqrt(lo*hi); r = [(min(size*.9, max(floor, math.ceil(b[1][0]*k*d))), min(size*.9, max(floor, math.ceil(b[1][1]*k*d)))) for b, (_, d) in zip(B, items)]; p = pack(r, size-pad, pad) if sum((a+pad)*(b+pad) for a, b in r) < size*size else None
        if p: lo, got = k, (k, r, p)
        else: hi = k
        if hi/lo < 1.006: break
    k, r, p = got; out = []
    for (uv, _), (o, e), (w, h), (x, y, t) in zip(items, B, r, p):
        q = (uv-o)/e; out.append(np.column_stack([x+pad+(q[:, 1]*(h) if t else q[:, 0]*w), y+pad+((1-q[:, 0])*w if t else q[:, 1]*h)])/size)
    return out, k
