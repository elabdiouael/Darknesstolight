# Bab n-nhar (home page): Fes style door. Units: 1 = 100 px of a 304 px wide arch. three.js axes, z = 0 is the wall.
from model import *
from modell import tube, spline, st8, circ, big, ring, outward, tassel
W, H = 3.04, 3.04/.72; HW, HH = W/2, H/2; J = .50; OPEN = 1.36
def cub(a, b, c, d, n): return [tuple((1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*c[k]+t**3*d[k] for k in (0, 1)) for t in [(i+1)/n for i in range(n)]]
_q = [(0, 1), (0, .5)]+cub((0, .5), (0, .2), (.24, .07), (.5, 0), 160); C_ = np.array([((x-.5)*W, (.5-y)*H) for x, y in _q]); _d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C_, axis=0), axis=1))]; L = _d[-1]
SPR = HH  # length of the straight part
_t = np.gradient(C_, _d, axis=0); _t[0] = (0, 1); _t[1] = (0, 1); _t /= np.linalg.norm(_t, axis=1, keepdims=True); TIP = _t[-1]; TAN = TIP[1]/TIP[0]
def arc(s, u):
    """point at length s of the left half, u outwards (left / up); the two halves meet in the plane x = 0"""
    s = s+u*TAN*min(1, max(0, (s-L+.9)/.9))
    if s >= L: p, t = C_[-1]+TIP*(s-L), TIP
    else: p = np.array([np.interp(s, _d, C_[:, k]) for k in (0, 1)]); t = np.array([np.interp(s, _d, _t[:, k]) for k in (0, 1)]); t /= np.linalg.norm(t)
    if s < 0: p = C_[0]+np.array([0, s]); t = np.array([0, 1.])
    return p[0]-t[1]*u, p[1]+t[0]*u
def bend(b, q, fn, both=True):
    """copy pieces modelled flat (x = along the arch, y = across, z = height) onto the arch, and mirror them on the right"""
    if getattr(q, 'sheet', False):  # an open sheet: turn it to the side its height grows towards
        f = q.f[len(q.f)//2]; P = [np.array(fn(*q.v[i])) for i in f]; up = np.array(fn(q.v[f[0]][0], q.v[f[0]][1], q.v[f[0]][2]+.01))-P[0]
        if np.cross(P[1]-P[0], P[2]-P[0]).dot(up) < 0: q.f = [g[::-1] for g in q.f]; q.uv = [u[::-1] for u in q.uv]
        b.sure = getattr(b, 'sure', set()) | set(range(len(b.f), len(b.f)+len(q.f)*(2 if both else 1)))
    n = len(b.v); v = [fn(*p) for p in q.v]; b.v += v; b.f += [[i+n for i in f] for f in q.f]; b.uv += q.uv; b.sm += q.sm
    if hasattr(q, 'tone'): b.tone = getattr(b, 'tone', [])+q.tone
    if both:
        n = len(b.v); b.v += [(-x, y, z) for x, y, z in v]; b.f += [[i+n for i in f][::-1] for f in q.f]; b.uv += [u[::-1] for u in q.uv]; b.sm += q.sm
        if hasattr(q, 'tone'): b.tone = b.tone+q.tone
front = lambda z0: (lambda x, y, z: (*arc(x, y), z0+z))   # on the wall face
reveal = lambda h0: (lambda x, y, z: (*arc(x, -(h0+z)), -y))  # inside the opening: y = depth, z = towards the middle
def along(b, prof, z0=0, step=.05, s0=0, uv=False):
    """moulding that follows the whole arch. prof: [(u, z)]"""
    S = list(np.arange(s0, L-.02, step))+[L]; m = len(prof); v = [(*arc(s, u), z0+z) for s in S for u, z in prof]; f = [[i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1] for i in range(len(S)-1) for j in range(m-1)]
    run = np.r_[0, np.cumsum([math.dist(a, c) for a, c in zip(prof, prof[1:])])]
    k0 = len(b.f)
    for sg in (1, -1):
        vv = [(sg*x, y, z) for x, y, z in v]; U = [((s/L*.5 if sg > 0 else 1-s/L*.5), run[j]/run[-1]) for s in S for j in range(m)]
        b.add(vv, [q if sg > 0 else q[::-1] for q in f], uv=U if uv else [(s*.8, run[j]) for s in S for j in range(m)])
    b.sure = getattr(b, 'sure', set()) | set(range(k0, len(b.f)))
def rope(b, u, z, r, turns, step=.0185, m=12, amp=.34):
    S = np.linspace(0, L, int(L/step)); v = []
    for s in S:
        for j in range(m): a = j/m*2*pi; rr = r*(1-amp+amp*abs(math.cos(1.5*a+s*turns))**.8); v.append((*arc(s, u+math.cos(a)*rr), z+math.sin(a)*rr))
    f = [[i*m+j, i*m+(j+1) % m, (i+1)*m+(j+1) % m, (i+1)*m+j] for i in range(len(S)-1) for j in range(m)]
    for sg in (1, -1): b.add([(sg*x, y, zz) for x, y, zz in v], f if sg > 0 else [q[::-1] for q in f], grain=(0, 1, 0))
RB = random.Random(7)
def cap(P, h, bev):
    """one tile: a flat top and one sloping edge, nothing below (the bed hides it)"""
    t = Build('q'); I = P.buffer(-bev, join_style=2, mitre_limit=8); bm = bmesh.new(); I = I if I.geom_type == 'Polygon' and not I.is_empty and len(I.interiors) == len(P.interiors) else P.buffer(-bev*.3, join_style=2)
    for A, B in [(P.exterior, I.exterior)]+list(zip(P.interiors, I.interiors)):
        A, B = list(A.coords)[:-1], list(B.coords)[:-1]; n = len(A)
        if n != len(B): B = [tuple(np.array(p)*.96+np.array((P.centroid.x, P.centroid.y))*.04) for p in A]
        else: k = min(range(n), key=lambda k: math.dist(A[0], B[k])); B = B[k:]+B[:k]
        lo = [bm.verts.new((*p, h*.35)) for p in A]; hi = [bm.verts.new((*p, h)) for p in B]
        for i in range(n): j = (i+1) % n; bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
        for i in range(n): bm.edges.get((hi[i], hi[(i+1) % n])).tag = True
    r = bmesh.ops.triangle_fill(bm, edges=[e for e in bm.edges if e.tag], use_beauty=True, use_dissolve=False, normal=(0, 0, 1)); bm.normal_update()
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    bm.verts.index_update(); t.add([tuple(v.co) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], grain=(1, 0, 0)); bm.free(); return t
def tiles(x0, x1, y0, y1, c, g=.0022, h=.016, clip=None, bev=.0035, cols=(1, 0, 3, 2)):
    """zellij laid flat: green star with a cream heart, gold middle, dark crosses. Every tile a little off level"""
    b = Build('t'); b.tone = []; box_ = clip or sbox(x0, y0, x1, y1); nx, ny = round((x1-x0)/c), max(1, round((y1-y0)/c)); cx, cy = (x1-x0)/nx, (y1-y0)/ny
    def put(P, col):
        P = P.intersection(box_).buffer(-g, join_style=2)
        for q in (P.geoms if hasattr(P, 'geoms') else [P]):
            if q.is_empty or q.geom_type != 'Polygon' or q.area < 1.2e-4*c: continue
            t = cap(q.simplify(.0003), h, bev); ax, ay = RB.gauss(0, .020), RB.gauss(0, .020); mx, my = q.centroid.x, q.centroid.y; n0 = len(b.f)
            b.add([(x, y, z+(x-mx)*ax+(y-my)*ay if z > h*.5 else z) for x, y, z in t.v], t.f, grain=(1, 0, 0), smooth=False); b.tone += [(col+RB.random()*.8+.1)/8]*(len(b.f)-n0)
    sc = lambda P, i, j: [(x0+(i+.5+x)*cx, y0+(j+.5+y)*cy) for x, y in P]; K = 1/math.cos(pi/8)*.5  # star of two squares that touches its neighbours
    st = [(math.cos(k*pi/8)*(.5 if k % 2 == 0 else .5*.765), math.sin(k*pi/8)*(.5 if k % 2 == 0 else .5*.765)) for k in range(16)]; at = lambda r: [(x*r, y*r) for x, y in st]
    for i in range(nx):
        for j in range(ny):
            odd = (i+j) % 2; put(Polygon(sc(at(1), i, j)).difference(Polygon(sc(at(.56), i, j))), cols[0] if not odd or ny == 1 else cols[3]); put(Polygon(sc(at(.56), i, j)).difference(Polygon(sc(at(.22), i, j))), cols[1]); put(Polygon(sc(at(.22), i, j)), cols[2])
    for i in range(nx+1):
        for j in range(ny+1):
            sq = Polygon(sc([(0, 0), (1, 0), (1, 1), (0, 1)], i-1, j-1)).difference(unary_union([Polygon(sc(at(1), i-1+a, j-1+d)) for a in (0, 1) for d in (0, 1)])); put(sq, cols[3] if ny == 1 else cols[0])
    return b
def flat(b, x0, x1, y0, y1, nx, ny, z=0):
    v = [(x0+(x1-x0)*i/nx, y0+(y1-y0)*j/ny, z) for j in range(ny+1) for i in range(nx+1)]; b.add(v, [[j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i] for j in range(ny) for i in range(nx)], grain=(1, 0, 0)); b.sheet = True
DADO = -HH+1.16; SD = 1.16
def frame():
    rail, gold, tile, stuc, base = (Build(n) for n in ('frail', 'fgold', 'ftile', 'fstuc', 'fbase')); tile.tone = []; base.tone = []
    along(rail, [(-.018, -.07), (-.018, .018), (-.012, .040), (.004, .058), (.026, .068), (.048, .062), (.064, .044), (.070, .020), (.074, .002)], step=.04, uv=True)
    n = round(L/.17); bend(tile, tiles(0, L, .075, .245, L/n), front(-.004))
    along(gold, [(.245, .0), (.246, .026), (.252, .036), (.262, .040), (.272, .034), (.276, .022)], step=.06); rope(gold, .303, .036, .040, 34)
    along(gold, [(.330, .022), (.334, .040), (.344, .046), (.354, .036), (.358, .010), (.358, -.28)], step=.06)
    # reveal: a plaster bed with carved star work above, zellij below
    q = Build('t'); flat(q, SD+.05, L, 0, J+.02, 44, 5); bend(base, q, reveal(0)); q = Build('t'); q.strap(clip_to(girih(SD+.075, .05, L, J-.05, .205), sbox(SD+.07, .045, L+.01, J-.045)), .0085, [(1.45, 0), (.85, .020)], .0, dome=.003); bend(stuc, q, reveal(0))
    for y in (.0, J-.045): q = Build('t'); q.sweep([(0, 0), (0, .018), (.008, .028), (.022, .030), (.036, .022), (.045, 0)], [((s, y, 0), (0, 1, 0)) for s in np.linspace(L, SD+.05, 46)], up=(0, 0, 1)); bend(base, q, reveal(0))
    bend(tile, tiles(0, SD, .0, J, .25, h=.018), reveal(-.004)); q = Build('t'); q.rbox(.05, J+.01, .050, SD+.025, J/2, .014, .012, 3); bend(base, q, reveal(0))
    # lobed plaster fringe that cuts the sky
    lob = []; s0, s1, nn = SPR-.10, L, 9; dep = .115
    for i in range(nn):
        a, b_ = s0+(s1-s0)*i/nn, s0+(s1-s0)*(i+1)/nn; lob += [((a+b_)/2-math.cos(t)*(b_-a)/2*.96, dep-math.sin(t)*.082) for t in np.linspace(0, pi, 13)]
    P = Polygon([(s0-.10, -.02), (s0-.10, .02), (s0-.03, .055)]+lob+[(L, dep), (L, -.02)]).buffer(0).segmentize(.05); q = Build('t'); P = big(P); q.slab(ring(P), 0, .10, .012, seg=2); fr = lambda x, y, z: (*arc(x, -y), -.30+z); bend(base, q, fr)
    q = Build('t'); E = [(x, y-.020) for x, y in lob]; q.strap([E], .0055, [(1.4, 0), (.8, .010)], .100, dome=.002); q.strap(clip_to(girih(s0, .0, L, .08, .08), P.buffer(-.048)), .004, [(1.4, 0), (.8, .008)], .100, dome=.002); bend(stuc, q, fr)
    # dark bed under the tiles
    def bed(q, fn, both=True): q.tone = [2.5/8]*len(q.f); bend(tile, q, fn, both)
    q = Build('t'); flat(q, 0, L, .068, .250, 60, 1); bed(q, front(.0015)); q = Build('t'); flat(q, 0, SD, 0, J, 5, 3); bed(q, reveal(.0015)); q = Build('t'); flat(q, -(W+.78)/2, (W+.78)/2, -HH-.24, -HH-.062, 24, 1); bed(q, lambda x, y, z: (x, y, .2515+z), False)
    # plinth stones and step
    for s in (-1, 1): base.rbox(.42, .30, .12, s*(HW+.170), -HH+.15, .030, .022, 3); gold.lathe([(.055, 0), (.052, .010), (.034, .016), (.026, .030), (0, .036)], (s*(HW+.170), -HH+.15, .090), 24, 'z')
    base.rbox(W+.84, .058, .56, 0, -HH-.029, .02, .020, 4, div=24); base.rbox(W+.80, .19, .40, 0, -HH-.15, .05, .010, 2); base.rbox(W+.92, .040, .52, 0, -HH-.262, .045, .014, 3, div=12)
    q = tiles(-(W+.74)/2, (W+.74)/2, -HH-.234, -HH-.068, .168); bend(tile, q, lambda x, y, z: (x, y, .246+z), False)
    for b in (base,): b.tone = [0]*len(b.f)
    return rail, gold, tile, stuc, base
def leaf():
    """left leaf, hinge at x = 0, front face +z"""
    wood, carv, gold, enam = (Build(n) for n in ('lwood', 'lcarv', 'lgold', 'lenam')); g = .010
    half = Polygon([(x+HW, y) for x, y in C_]+[(HW, -HH)]).buffer(-g, join_style=2); T_ = .085; S0, S1 = .150, .130
    edge = half.exterior.simplify(.003); half = Polygon(edge); wood.slab(ring(half), -T_, 0, .008, grain=(0, 1, 0), seg=2)
    inner = half.buffer(-S0, join_style=2).simplify(.003); inner = big(inner); mid = -HH+1.40; lo = big(inner.intersection(sbox(-1, -9, 9, mid-.075))); up = big(inner.intersection(sbox(-1, mid+.075, 9, 9)))
    wood.slab(ring(half), 0, .042, .012, grain=(0, 1, 0), holes=[ring(up)[::-1], ring(lo)[::-1]], seg=3)
    enam.slab(ring(up.buffer(.004)), -.01, .004, 0, grain=(0, 1, 0)); enam.slab(ring(lo.buffer(.004)), -.01, .004, 0, grain=(0, 1, 0))
    def bead(P, b, z):  # moulding round a panel
        R_ = ring(Polygon(P).segmentize(.4)); n = len(R_); pr = [(0, .0), (.002, .020), (.010, .028), (.020, .026), (.028, .014), (.034, .0)]; path = []
        for i in range(n):
            a, c, d = np.array(R_[i-1]), np.array(R_[i]), np.array(R_[(i+1) % n]); e1 = (c-a)/np.linalg.norm(c-a); e2 = (d-c)/np.linalg.norm(d-c); n1, n2 = np.array([-e1[1], e1[0]]), np.array([-e2[1], e2[0]]); m = (n1+n2)/max(.3, 1+n1.dot(n2)); path.append(((*c, z), (*m, 0)))
        b.sweep(pr[::-1], path, True, (0, 0, 1))
    for P in (up, lo): bead(P.exterior.simplify(.004).coords[:-1], gold, .006)
    pr = [(1.5, 0), (1.1, .020), (.7, .028)]; ux0, uy0, ux1, uy1 = up.bounds; cell = (ux1-ux0)/3; ny = math.ceil((uy1-uy0)/cell); carv.strap(clip_to(girih(ux0, uy0, ux1, uy0+ny*cell, cell), up.buffer(-.030)), .0135, pr, .004, dome=.003)
    lx0, ly0, lx1, ly1 = lo.bounds; carv.strap(clip_to(girih(lx0, ly0, lx1, ly1, cell), lo.buffer(-.030)), .0135, pr, .004, dome=.003)
    for (x0, y0, P, nx, m) in ((ux0, uy0, up, 3, ny), (lx0, ly0, lo, 3, round((ly1-ly0)/cell))):
        cy = cell if P is up else (ly1-ly0)/m
        for i in range(nx+1):
            for j in range(m+1):
                p = (x0+i*cell, y0+j*cy)
                if P.buffer(-.10).contains(Polygon(st8(*p, .02))): gold.slab(st8(*p, .056, .765), .010, .030, .005, seg=2); gold.lathe([(.022, 0), (.020, .008), (.010, .015), (0, .017)], (*p, .029), 12, 'z')
    # nails along the stiles, a knocker, strap hinges
    line = half.buffer(-.062, join_style=2).exterior; n = round(line.length/.128)
    for i in range(n): p = line.interpolate(i/n, normalized=True); gold.lathe([(.026, 0), (.0245, .008), (.018, .015), (.009, .0185), (0, .0195)], (p.x, p.y, .041), 12, 'z')
    kx, ky = HW-.105, mid; gold.slab(st8(kx, ky, .088, .765, pi/8), .040, .056, .006, seg=2); gold.lathe([(.040, 0), (.036, .010), (.020, .016), (.018, .034), (.026, .042), (.024, .056), (0, .062)], (kx, ky, .054), 20, 'z'); gold.torus(.072, .0125, (kx, ky-.066, .092), 32, 10, tilt=.12)
    for y in (-HH+.42, mid+.0, .52):
        P = Polygon([(.0, y-.034), (.30, y-.026), (.33, y-.055), (.385, y-.034), (.43, y), (.385, y+.034), (.33, y+.055), (.30, y+.026), (.0, y+.034)]); gold.slab(ring(P), .040, .052, .004, seg=2)
        for x in (.06, .17, .28, .36): gold.lathe([(.015, 0), (.013, .006), (0, .010)], (x, y, .051), 10, 'z')
    gold.rbox(.022, 2*HH-.36, .05, HW-.004, -.16, .012, .008, 3, div=30)
    return wood, carv, gold, enam
def lamp():
    """small brass lantern under the tip of the arch: hangs from the origin"""
    gold, glass = Build('ogold'), Build('oglass'); y0 = -.62; r = .135
    for i in range(9): q = Build('t'); q.torus(.013, .0036, (0, 0, 0), 14, 6); a = i % 2; gold.add([((x if not a else z), y*1.35-.02-i*.030, (z if not a else -x)) for x, y, z in q.v], q.f, grain=(0, 1, 0))
    gold.lathe([(0, .335), (.014, .33), (.020, .315), (.012, .300), (.016, .290), (.030, .275), (.026, .262), (.050, .240), (.100, .205), (r+.028, .176), (r+.032, .168), (r+.026, .160), (r, .157)][::-1], (0, y0, 0), 24)
    gold.lathe([(r, .004), (r+.024, .0), (r+.026, -.010), (r+.012, -.022), (.085, -.050), (.040, -.074), (.022, -.080), (.026, -.094), (.016, -.110), (.006, -.120), (0, -.140)][::-1], (0, y0, 0), 24)
    for i in range(8): a = (i+.5)*pi/4; gold.lathe([(.0085, 0), (.0085, .16)], (math.cos(a)*r*1.02, y0, math.sin(a)*r*1.02), 8)
    q = Build('t'); q.strap(clip_to(girih(0, 0, 16*.0545, .157, .109), sbox(0, 0, 16*.0545, .157)), .0036, [(1, 0), (.8, .006)], 0, dome=.001); P = 16*.0545; gold.add([(math.cos(-x/P*2*pi)*(r+z), y0+y, math.sin(-x/P*2*pi)*(r+z)) for x, y, z in q.v], q.f, grain=(0, 1, 0), smooth=False)
    glass.lathe([(r*.94, .0), (r*.94, .157)], (0, y0, 0), 24); return gold, glass
FZ, FY = -2.0, -HH
def fount():
    """star basin with a cup in the middle"""
    ston, tile, wat = Build('nston'), Build('ntile'), Build('nwat'); tile.tone = []; R0 = .74
    st = lambda r, k=.82: Polygon([(math.cos(i*pi/8)*(r if i % 2 == 0 else r*k), math.sin(i*pi/8)*(r if i % 2 == 0 else r*k)) for i in range(16)])
    up = lambda b, q, y: b.add([(x, FY+y+z, FZ-yy) for x, yy, z in q.v], q.f, grain=(1, 0, 0))
    q = Build('t'); q.slab(ring(st(R0*1.10)), 0, .05, .012, seg=2); up(ston, q, 0); q = Build('t'); q.slab(ring(st(R0*1.06)), 0, .062, .018, holes=[ring(st(R0*.84))[::-1]], seg=3); up(ston, q, .30); q = Build('t'); q.slab(ring(st(R0*.98)), 0, .27, .004, seg=1); up(ston, q, .045)
    P = ring(st(R0*.98))
    for i in range(16):
        a, b = np.array(P[i]), np.array(P[(i+1) % 16]); d = (b-a); l = np.linalg.norm(d); d /= l; nrm = np.array([d[1], -d[0]]); m = (a+b)/2
        if -m[1] < -.45: continue
        t = tiles(-l/2+.004, l/2-.004, .056, .300, l); n = len(tile.v); tile.v += [(m[0]+d[0]*x+nrm[0]*z, FY+y, FZ-(m[1]+d[1]*x+nrm[1]*z)) for x, y, z in t.v]; tile.f += [[j+n for j in f] for f in t.f]; tile.uv += t.uv; tile.sm += t.sm; tile.tone += t.tone
    ston.lathe([(.13, .30), (.12, .34), (.075, .38), (.055, .46), (.06, .56), (.085, .585), (.075, .61), (.10, .63), (.20, .665), (.265, .705), (.285, .73), (.280, .742), (.262, .735), (.20, .70), (.06, .685), (0, .685)], (0, FY, FZ), 40)
    ston.lathe([(.030, .68), (.026, .74), (.040, .76), (.028, .785), (.018, .80), (0, .802)], (0, FY, FZ), 20)
    q = Build('t'); q.slab(ring(st(R0*.86)), 0, .001, 0); up(wat, q, .338); wat.lathe([(.262, .728), (0, .728)], (0, FY, FZ), 32); return ston, tile, wat
_out = outward
def outward(b):
    sure = getattr(b, 'sure', None)
    if not sure: return _out(b)
    f, uv = list(b.f), list(b.uv); _out(b)
    for i in sure: b.f[i], b.uv[i] = f[i], uv[i]
    return b
GROUPS = {k: (lambda g=g: tuple(outward(b) for b in g())) for k, g in dict(frame=frame, leaf=leaf, lamp=lamp, fount=fount).items()}
if __name__ == '__main__':
    t = 0
    for k, g in GROUPS.items():
        for b in g(): m = b.mesh(); m.data.calc_loop_triangles(); n = len(m.data.loop_triangles); t += n; print(k, b.name, 'tris', n, 'verts', len(m.data.vertices), 'tone', len(getattr(b, 'tone', [])), len(b.f), np.array(b.v).min(0).round(2), np.array(b.v).max(0).round(2), flush=True)
    print('total', t, 'L', L)
