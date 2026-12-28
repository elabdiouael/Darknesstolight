# L-lou7 d l-msid: the memorisation board, its turning cradle, the zellij table and what lies on it.
from model import *
H, D, FW, FH = 2.06, .078, 1.52, 1.96; TT = -.19; X, Z, CH = 1.02, .80, .24; FL = -.555; HY = H+.315
RR = random.Random(5)
ring = lambda P: (lambda c: c if P.exterior.is_ccw else c[::-1])(list(P.exterior.coords)[:-1])
big = lambda g: g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda q: q.area)
def circ(x, y, r, n=64): return Polygon([(x+math.cos(a)*r, y+math.sin(a)*r) for a in np.linspace(0, 2*pi, n+1)[:-1]])
def st8(x, y, r, k=.765, t=0): return [(x+math.cos(i*pi/8+t)*(r if i % 2 == 0 else r*k), y+math.sin(i*pi/8+t)*(r if i % 2 == 0 else r*k)) for i in range(16)]
def mirror(b, n0, f0):
    """the same pieces on the back (z -> -z)"""
    n = len(b.v); b.v += [(x, y, -z) for x, y, z in b.v[n0:n]]; m = len(b.f)
    for i in range(f0, m): b.f.append([j-n0+n for j in b.f[i]][::-1]); b.uv.append(b.uv[i][::-1]); b.sm.append(b.sm[i])
def turned(b, n0, f0):
    """the same pieces on the back, turned half a turn"""
    n = len(b.v); b.v += [(-x, y, -z) for x, y, z in b.v[n0:n]]; m = len(b.f)
    for i in range(f0, m): b.f.append([j-n0+n for j in b.f[i]]); b.uv.append(b.uv[i]); b.sm.append(b.sm[i])
def tube(b, P, r, m=8, closed=False, wob=0):
    P = [np.array(p, float) for p in P]; n = len(P); v, f = [], []; up = np.array([0, 1., 0])
    for i, p in enumerate(P):
        t = (P[(i+1) % n]-P[i-1]) if closed or 0 < i < n-1 else (P[1]-P[0] if i == 0 else P[-1]-P[-2]); t /= np.linalg.norm(t); a = np.cross(t, up if abs(t[1]) < .9 else np.array([1., 0, 0])); a /= np.linalg.norm(a); c = np.cross(a, t)
        for j in range(m): q = j/m*2*pi; rr = r*(1+wob*math.sin(3*(q+i*.55))); v.append(tuple(p+a*math.cos(q)*rr+c*math.sin(q)*rr))
    for i in range(n if closed else n-1):
        k = (i+1) % n
        for j in range(m): f.append([i*m+j, i*m+(j+1) % m, k*m+(j+1) % m, k*m+j])
    b.add(v, f, grain=(0, 1, 0))
def spline(P, n, closed=False):
    P = [np.array(p, float) for p in P]; N = len(P); out = []; S = N if closed else N-1
    for q in range(n):
        t = q/(n if closed else n-1)*S; i = min(int(t), S-1); u = t-i; g = lambda j: P[j % N] if closed else P[max(0, min(N-1, j))]; a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        out.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return out
def tassel(b, x, y, z, l=.13, r=.030):
    n, prof = 40, [(0, 0), (.5, -.01), (.62, -.05), (.5, -.12), (.42, -.16), (.55, -.20), (.80, -.42), (.95, -.70), (1.0, -1), (.6, -1.01), (0, -.98)]; v, f = [], []
    for i in range(n):
        a = i/n*2*pi
        for q, h in prof: k = r*q*(1+(.16*math.sin(a*10)*(h < -.19))); v.append((x+math.cos(a)*k, y+h*l, z-math.sin(a)*k))
    m = len(prof)
    for i in range(n):
        for j in range(m-1): f.append([((i+1) % n)*m+j, i*m+j, i*m+j+1, ((i+1) % n)*m+j+1])
    b.add(v, f, grain=(0, 1, 0))
def board():
    wood, carv, brass, silk, clay = (Build(n) for n in ('bwood', 'bcarv', 'bbrass', 'bsilk', 'bclay'))
    body = sbox(-.81, -.09, .81, H+.030).difference(unary_union([circ(s*.838, H+.056, .072) for s in (-1, 1)]))
    r = .245; head = Polygon([(math.cos(a)*r*(1+.0*0), HY+math.sin(a)*r) for a in np.linspace(-.35*pi, 1.35*pi, 60)]).union(Polygon([(-.20, HY+.135), (.20, HY+.135), (.085, HY+.245), (.03, HY+.29), (0, HY+.345), (-.03, HY+.29), (-.085, HY+.245)]))
    foot = sbox(-.40, H-.01, .40, H+.066); neck = sbox(-.150, H-.05, .150, HY); sh = unary_union([body, neck, head, foot]); sh = sh.buffer(.022).buffer(-.044).buffer(.022)
    # hands and years: soft waves on the edge and a few chips
    P = [p for p in sh.segmentize(.035).exterior.coords][:-1]; c = np.array(P); w = lambda x, y: .0026*math.sin(x*7+y*3)+.0022*math.sin(y*11-x*5)+.0014*math.sin(x*23+y*31)
    P = [(x*(1+w(y, x)), y+(w(x, y) if y > -.05 else 0)) for x, y in P]; sh = Polygon(P).buffer(0)
    for x, y, q in ((.818, 1.18, .020), (-.822, .62, .024), (-.60, H+.012, .016), (.815, .20, .014), (.235, HY-.13, .012)):
        sh = sh.difference(Polygon([(x+math.cos(a)*q*RR.uniform(.7, 1.3), y+math.sin(a)*q*RR.uniform(.9, 2.0)) for a in np.linspace(0, 2*pi, 8)[:-1]]))
    sh = big(sh); hole = st8(0, HY, .088); n0, f0 = len(wood.v), len(wood.f)
    wood.slab(ring(sh), 0, D/2, .013, grain=(0, 1, 0), holes=[hole], seg=3); wood.frame(FW+.062, FH+.062, [(0, 0), (.003, .008), (.010, .013), (.018, .013), (.026, .007), (.030, .0)], (0, .05+FH/2, D/2-.0005)); mirror(wood, n0, f0)
    # carving on the head: a border that follows the edge, a rosette round the hole, a small girih on the shoulders
    z = D/2-.0005; rim = big(sh.buffer(-.030)).simplify(.003); L = clip_to([list(rim.exterior.coords)], sbox(-1, H+.0, 1, 4)); pr = [(1.35, 0), (1.05, .007), (.7, .010)]
    n0, f0 = len(carv.v), len(carv.f); carv.strap(L, .0060, pr, z, dome=.0014)
    R1 = [list(st8(0, HY, .150))+[st8(0, HY, .150)[0]], list(st8(0, HY, .150, .765, pi/8))+[st8(0, HY, .150, .765, pi/8)[0]]]; carv.strap(R1, .0052, pr, z, dome=.0012)
    for i in range(16): a = (i+.5)*pi/8; carv.slab([(math.cos(a+t)*.186*q, HY+math.sin(a+t)*.186*q) for t, q in ((-.07, .97), (0, .90), (.07, .97), (.045, 1.06), (0, 1.10), (-.045, 1.06))], z, z+.006, .002, seg=1) if HY+math.sin(a)*.186 > HY-.12 else None
    for s in (-1, 1): carv.strap(clip_to(girih(s*.44-.21, H-.10, s*.44+.21, H+.02, .06), big(sh.buffer(-.012)).intersection(sbox(s*.44-.2, H-.028+.048-.02, s*.44+.2, H+.0))), .003, pr, z, dome=.001) if False else None
    turned(carv, n0, f0)
    # brass: lining of the hole, caps on the corners, nails
    n0, f0 = len(brass.v), len(brass.f); hs = Polygon(hole); brass.slab(ring(hs.buffer(.016, join_style=2)), D/2-.004, D/2+.006, .003, holes=[ring(hs.buffer(-.004, join_style=2))], seg=2)
    for s in (-1, 1):
        cap = Polygon([(s*.80, -.086), (s*.80, .044), (s*.772, .044), (s*.758, .020), (s*.735, .036), (s*.712, .012), (s*.690, .030), (s*.668, .004), (s*.640, .016), (s*.618, -.020), (s*.590, -.030), (s*.578, -.086)]); brass.slab(ring(cap), D/2-.001, D/2+.0055, .0025, seg=2)
        for x, y in ((.785, -.045), (.780, .022), (.725, -.05), (.66, -.055), (.605, -.058)): brass.lathe([(.0085, 0), (.0075, .003), (.004, .005), (0, .0056)], (s*x, y, D/2+.005), 12, 'z')
    turned(brass, n0, f0)
    for s in (-1, 1): brass.rbox(.006, .128, D+.012, s*.8105, -.022, 0, .002, 2)
    # a silk cord tied round the neck, with a tassel on each side
    for k, yy in enumerate((H+.098, H+.116, H+.134)): tube(silk, [(math.copysign(abs(math.cos(a))**.45, math.cos(a))*.163, yy+.004*math.sin(a*2+k), -math.copysign(abs(math.sin(a))**.6, math.sin(a))*(D/2+.010)) for a in np.linspace(0, 2*pi, 57)[:-1]], .0092, 8, True, .14)
    n0, f0 = len(silk.v), len(silk.f); tube(silk, spline([(.088, H+.136, D/2+.016), (.105, H+.124, D/2+.030), (.120, H+.106, D/2+.024), (.100, H+.098, D/2+.014), (.088, H+.116, D/2+.028), (.106, H+.136, D/2+.022), (.122, H+.120, D/2+.018)], 40), .0095, 8, wob=.12)
    for x1, y1 in ((.150, H-.012), (.098, H-.030)): tube(silk, spline([(.108, H+.110, D/2+.024), ((.108+x1)/2+.008, H+.070, D/2+.022), (x1, y1, D/2+.020)], 14), .0068, 8, wob=.12); tassel(silk, x1, y1+.002, D/2+.026, .115, .025)
    turned(silk, n0, f0)
    for s in (0, 1):
        n = len(brass.v); q = Build('t')
        for x1, y1 in ((.150, H-.012), (.098, H-.030)): q.lathe([(0, .008), (.010, .006), (.0135, 0), (.010, -.006), (0, -.008)], (x1, y1+.004, D/2+.024), 14)
        brass.add([(-x, y, -z_) if s else (x, y, z_) for x, y, z_ in q.v], q.f, grain=(0, 1, 0))
    # clay: a skin with an uneven edge, a little swollen
    NX, NY = 40, 52; k = lambda t, e: .0045*math.sin(t*9+e)+.0035*math.sin(t*23+e*2.1)+.003*math.sin(t*51+e*3.3)
    v, f = [], []; gx = lambda i, j: (i/NX-.5)*FW; gy = lambda j: .05+j/NY*FH; top = D/2+.0055
    for j in range(NY+1):
        for i in range(NX+1):
            x, y = gx(i, j), gy(j); x += (k(j/NY, 1)-.008 if i == NX else -k(j/NY, 2)+.008 if i == 0 else 0); y += (k(i/NX, 3)-.008 if j == NY else -k(i/NX, 4)+.008 if j == 0 else 0); e = min(i, j, NX-i, NY-j); v.append((x, y, top-(.0022 if e == 0 else 0)+.0009*math.sin(x*9+y*4)*math.sin(y*7)))
    for j in range(NY):
        for i in range(NX): a = j*(NX+1)+i; f.append([a, a+1, a+NX+2, a+NX+1])
    E = [i for i in range(NX+1)]+[(j+1)*(NX+1)-1 for j in range(1, NY+1)]+[NY*(NX+1)+i for i in range(NX-1, -1, -1)]+[j*(NX+1) for j in range(NY-1, 0, -1)]; n = len(v); v += [(v[e][0]*1.0025, v[e][1]+(v[e][1]-1.03)*.0025, D/2-.002) for e in E]
    for i in range(len(E)): j = (i+1) % len(E); f.append([E[j], E[i], n+i, n+j])
    clay.add(v, f, grain=(0, 1, 0)); turned(clay, 0, 0)
    return wood, carv, brass, silk, clay
def cradle():
    wood, brass = Build('cwood'), Build('cbrass')
    wood.lathe([(0, .046), (.555, .046), (.572, .043), (.584, .034), (.588, .024), (.580, .015), (.572, .011), (.590, .006), (.602, 0)], (0, TT, 0), 96); brass.lathe([(.588, .010), (.600, .010), (.607, .006), (.610, 0)], (0, TT, 0), 96)
    y0 = TT+.045; brass.lathe([(.470, .0), (.473, .004), (.482, .004), (.485, 0)], (0, y0, 0), 80); wood.rbox(1.02, .026, .30, 0, y0+.013, 0, .008, 3, div=20)
    hw, y1 = .47, .040; top = [(hw, y0+.02), (hw, y1-.045), (hw-.02, y1-.030), (hw-.035, y1-.030)]
    n0, f0 = len(wood.v), len(wood.f); z0, z1 = D/2+.004, D/2+.052
    sc = [(hw-.035-(i/7)*(2*hw-.07), 0) for i in range(8)]; arc = []
    for (a, _), (b, _) in zip(sc, sc[1:]): arc += [((a+b)/2+math.cos(t)*(a-b)/2, y1-.030+math.sin(t)*.030) for t in np.linspace(0, pi, 9)[:-1]]
    pan = Polygon(top+arc+[(-x, y) for x, y in top[::-1]]).buffer(0); wood.slab(ring(big(pan)), z0, z1, .006, seg=2)
    lines = girih(-hw+.035, y0+.036, hw-.035, y1-.046, .078); wood.strap(lines, .0042, [(1.35, 0), (1.05, .007), (.7, .010)], z1, dome=.0012); wood.frame(2*hw-.03, y1-.046-y0-.036+.034, [(0, 0), (.002, .007), (.008, .010), (.013, .006), (.015, 0)], (0, (y1-.046+y0+.036)/2, z1-.0005))
    turned(wood, n0, f0); n0, f0 = len(brass.v), len(brass.f)
    for s in (-1, 1): brass.slab(st8(s*(hw+.0), y0+.052, .030), z1-.004, z1+.012, .003, seg=2); brass.lathe([(.011, 0), (.009, .005), (.004, .008), (0, .009)], (s*hw, y0+.052, z1+.011), 14, 'z')
    turned(brass, n0, f0)
    for s in (-1, 1): wood.rbox(.05, .075, D+.10, s*(hw-.02), y0+.058, 0, .008, 2)
    return wood, brass
FOOT = [(-X+CH, Z), (X-CH, Z), (X, Z-CH), (X, -Z+CH), (X-CH, -Z), (-X+CH, -Z), (-X, -Z+CH), (-X, Z-CH)]  # (x, z) left to right seen from outside
def loop(y):
    n = len(FOOT); out = []; nn = []
    for i in range(n): a, b = FOOT[i], FOOT[(i+1) % n]; dx, dz = b[0]-a[0], b[1]-a[1]; l = math.hypot(dx, dz); nn.append((-dz/l, dx/l))
    for i in range(n): p, q = nn[i-1], nn[i]; k = 1+p[0]*q[0]+p[1]*q[1]; out.append(((FOOT[i][0], y, FOOT[i][1]), ((p[0]+q[0])/k, 0, (p[1]+q[1])/k)))
    return out, nn
def table():
    wood, carv, brass, tile = (Build(n) for n in ('twood', 'tcarv', 'tbrass', 'ttile')); path, nn = loop(TT)
    wood.sweep([(-.098, -.012), (-.098, .001), (-.090, .005), (-.010, .005), (.004, .001), (.012, -.010), (.012, -.022), (.002, -.032), (-.010, -.036), (-.016, -.046), (-.026, -.052)], path, True); brass.sweep([(-.106, -.006), (-.106, .0045), (-.104, .0062), (-.099, .0062), (-.097, .0045), (-.097, .002)], path, True)
    lo = -.445; path2, _ = loop(lo); wood.sweep([(-.028, TT-.05-lo), (-.028, 0)], path2, True)
    wood.sweep([(-.028, .030), (-.020, .028), (-.012, .020), (-.010, .012), (0, .006), (.010, 0), (.012, -.014), (.004, -.024), (-.02, -.028), (-.20, -.028)], path2, True)
    # carved panels on the sides that show
    ya, yb = lo+.044, TT-.066
    def side(i, b, fn):
        a, c = FOOT[i], FOOT[(i+1) % 8]; nx, nz = nn[i]; m = ((a[0]+c[0])/2, (a[1]+c[1])/2); q = Build('t'); fn(q, math.dist(a, c)); b.add([(m[0]+nz*x+nx*z, y, m[1]-nx*x+nz*z) for x, y, z in q.v], q.f, uv=None, grain=(nz, 0, -nx), smooth=False) if False else None
        n = len(b.v); b.v += [(m[0]+nz*x+nx*z, y, m[1]-nx*x+nz*z) for x, y, z in q.v]; b.f += [[j+n for j in f] for f in q.f]; b.uv += q.uv; b.sm += q.sm
    for i in (0, 1, 7, 2, 6):
        def car(q, L):
            w = L-.10; N = max(1, round(w/.50)); pw = w/N
            for j in range(N): x = -w/2+(j+.5)*pw; ww = pw-.035; q.strap(girih(x-ww/2+.016, ya+.016, x+ww/2-.016, yb-.016, .095), .0052, [(1.35, 0), (1.05, .008), (.7, .012)], -.028, dome=.0015); q.frame(ww, yb-ya, [(0, 0), (.002, .009), (.009, .013), (.014, .008), (.016, 0)], (x, (ya+yb)/2, -.0285))
        side(i, carv, car)
        def bra(q, L):
            w = L-.10; N = max(1, round(w/.50)); pw = w/N
            for j in range(N+1): x = -w/2+j*pw; q.slab(st8(x, (ya+yb)/2, .020), -.030, -.018, .003, seg=2); q.lathe([(.009, 0), (.007, .004), (0, .007)], (x, (ya+yb)/2, -.018), 12, 'z')
        side(i, brass, bra)
    for i, (x, z) in enumerate(FOOT): px, pz = x*.94, z*.94; brass.lathe([(0, .082), (.030, .082), (.040, .076), (.034, .066), (.042, .052), (.046, .036), (.038, .018), (.026, .010), (.030, .003), (.028, 0)][::-1], (px, FL, pz), 24)
    # zellij: stars of eight, crosses between them, each tile set by hand (never quite level)
    c = .1635; inset = Polygon([(x, z) for x, z in FOOT]).buffer(-.106, join_style=2); tone = []; g = .0014
    def put(P, col, h=.0045, y=TT-.0035):
        P = P.intersection(inset).buffer(-g, join_style=2)
        for q in (P.geoms if hasattr(P, 'geoms') else [P]):
            if q.is_empty or q.area < 2e-5: continue
            b = Build('t'); b.slab(ring(q.simplify(.0002)), 0, h, .0016, seg=1); cx, cz = q.centroid.x, q.centroid.y; ax, az = RR.gauss(0, .008), RR.gauss(0, .008); dy = RR.uniform(-.0005, .0005); n0 = len(tile.f)
            tile.add([(x, y+z+dy+(x-cx)*ax+(yy-cz)*az, yy) for x, yy, z in b.v], [f[::-1] for f in b.f], grain=(1, 0, 0), smooth=False); tone.extend([(col+RR.random()*.8+.1)/8]*(len(tile.f)-n0))
    nx, nz = int(X/c)+1, int(Z/c)+1
    for i in range(-nx, nx+1):
        for j in range(-nz, nz+1):
            x, z = i*c, j*c; R0 = c/2; st = st8(x, z, R0); inner = st8(x, z, R0*.50); odd = (i+j) % 2; put(Polygon(inner), 3 if odd else 0)
            for k in range(8): put(Polygon([inner[2*k], st[(2*k-1) % 16], st[2*k], st[2*k+1]]), 2 if odd else 1)
            sq = sbox(x, z, x+c, z+c).difference(unary_union([Polygon(st8(x+a*c, z+b*c, R0)) for a in (0, 1) for b in (0, 1)])); d = st8(x+c/2, z+c/2, .021, .765, pi/8); put(sq.difference(Polygon(d)) if False else sq, 0); 
    tile.add([(x*.93, TT-.0032, z*.93) for x, z in FOOT], [[7, 6, 5, 4, 3, 2, 1, 0][::-1]], grain=(1, 0, 0), smooth=False); tone.append(7.5/8); tile.tone = tone
    return wood, carv, brass, tile
JAR = (.775, .585)
def props():
    jar, bead, bb, cup, silk = (Build(n) for n in ('pjar', 'pbead', 'pbrass', 'pcup', 'psilk'))
    prof = [(0, .004), (.074, .004), (.084, 0), (.090, .006), (.094, .018), (.112, .040), (.134, .072), (.143, .104), (.140, .134), (.124, .164), (.096, .188), (.074, .200), (.067, .212), (.068, .226), (.078, .238), (.084, .243), (.083, .249), (.074, .250), (.064, .243), (.058, .226), (.058, .205), (.05, .200)]
    N = 64; v, uv, f = [], [], []; m = len(prof)
    for i in range(N+1):
        a = i/N*2*pi
        for r, h in prof: v.append((JAR[0]+r*math.sin(a), TT+.002+h, JAR[1]+r*math.cos(a))); uv.append((i/N, h/.25))
    for i in range(N):
        for j in range(m-1): f.append([i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1])
    jar.add(v, f, uv=uv); jar.lathe([(0, .206), (.058, .206)], (JAR[0], TT+.002, JAR[1]), 32); jar.uv[-32:] = [[(.5, 1.2)]*4]*32
    L = spline([(-.90, TT+.024, .30), (-.70, TT+.024, .40), (-.52, TT+.024, .52), (-.50, TT+.024, .64), (-.66, TT+.024, .66), (-.84, TT+.024, .56), (-.95, TT+.024, .42)], 400, True); ln = np.cumsum([0]+[np.linalg.norm(L[(i+1) % 400]-L[i]) for i in range(400)]); at = lambda s: L[int(np.searchsorted(ln, (s % 1)*ln[-1])) % 400]
    tube(silk, L[::4], .0045, 6, True); nb = 33; step = ln[-1]/nb; rr = min(.0255, step*.47)
    for i in range(nb):
        s = i/nb; p = at(s); t = at(s+.004)-at(s-.004); t /= np.linalg.norm(t); a = np.cross(t, [0, 1, 0]); b = np.cross(a, t); B = bb if i % 11 == 0 else bead; pr = [(.18, -.96), (.55, -.84), (.86, -.52), (1, 0), (.86, .52), (.55, .84), (.18, .96)]; n = 16; v, f = [], []; j_ = rr*(1.12 if i % 11 == 0 else RR.uniform(.96, 1.03))
        for q in range(n):
            w = q/n*2*pi
            for r, h in pr: v.append(tuple(p+(a*math.cos(w)+b*math.sin(w))*r*j_+t*h*rr))
        for q in range(n):
            for k in range(len(pr)-1): f.append([q*7+k, q*7+k+1, ((q+1) % n)*7+k+1, ((q+1) % n)*7+k])
        B.add(v, f, grain=tuple(t))
    q = Build('t'); tassel(q, 0, 0, 0, .15, .026); p = at(17/33+.5/33); dr = np.array([.88, 0, .47]); sd = np.array([-.47, 0, .88]); silk.add([tuple(np.array([p[0]+.03, TT+.022, p[2]+.012])+dr*(-y)+sd*x+np.array([0, 1, 0])*z*.75) for x, y, z in q.v], q.f, grain=tuple(dr))
    c = (-.80, -.43); cup.lathe([(0, .012), (.050, .012), (.054, 0), (.066, 0), (.066, .012), (.094, .034), (.120, .070), (.130, .100), (.133, .104), (.129, .106), (.122, .100), (.110, .070), (.080, .034), (0, .022)], (c[0], TT+.002, c[1]), 48); n0 = len(cup.f)
    for i in range(7):  # lumps of white clay
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); a = i*2.4; rad = .058 if i else 0; o = (c[0]+math.cos(a)*rad, TT+.075+(.022 if i == 0 else 0)+RR.uniform(-.006, .008), c[1]+math.sin(a)*rad); s = RR.uniform(.034, .046); ph = [RR.random()*6 for _ in range(4)]
        for w in bm.verts: x, y, z = w.co; k = 1+.16*math.sin(x*3+ph[0])*math.sin(y*4+ph[1])+.09*math.sin(z*8+ph[2])+.05*math.sin(x*13+y*11+ph[3]); w.co = w.co*k
        bm.verts.index_update(); cup.add([(o[0]+w.co.x*s, o[1]+w.co.y*s*.8, o[2]+w.co.z*s) for w in bm.verts], [[w.index for w in fa.verts] for fa in bm.faces], grain=(1, 0, 0)); bm.free()
    cup.tone = [.1]*n0+[.9]*(len(cup.f)-n0)
    return jar, bead, bb, cup, silk
def pen():
    b = Build('pen'); prof = [(.0, .86), (.012, .86), (.0195, .857), (.0205, .85), (.0196, .70), (.0202, .655), (.0232, .647), (.0238, .640), (.0215, .632), (.0200, .60), (.0204, .36), (.0212, .325), (.0240, .317), (.0244, .310), (.0222, .302), (.0205, .27), (.0205, .16), (.0205, .125), (.0190, .095), (.0165, .065), (.0130, .035), (.0095, .010), (.0085, .0)]; n = 20; v, f = [], []; m = len(prof)
    for i in range(n):
        a = i/n*2*pi
        for r, h in prof:
            k = max(0, 1-h/.125); x, z = r*math.cos(a), r*math.sin(a); z = min(z, .0205*(1-k)**1.6-.006*k) if h < .125 else z; v.append((x, h, z))
    for i in range(n):
        for j in range(m-1): f.append([i*m+j, i*m+j+1, ((i+1) % n)*m+j+1, ((i+1) % n)*m+j])
    f.append([i*m+m-1 for i in range(n)]); b.add(v, f, grain=(0, 1, 0)); return b
def outward(b):
    """pieces modelled inside out are turned round"""
    V = np.array(b.v); par = list(range(len(V)))
    def fd(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for f in b.f:
        for q in f[1:]: par[fd(q)] = fd(f[0])
    vol = {}; root = [fd(f[0]) for f in b.f]
    for f, r in zip(b.f, root):
        for i in range(1, len(f)-1): o = V[r]; vol[r] = vol.get(r, 0)+np.dot(V[f[0]]-o, np.cross(V[f[i]]-o, V[f[i+1]]-o))
    for i, r in enumerate(root):
        if vol[r] < -1e-8: b.f[i] = b.f[i][::-1]; b.uv[i] = b.uv[i][::-1]
    return b
_pen = pen; pen = lambda: outward(_pen())
GROUPS = {k: (lambda g=g: tuple(outward(b) for b in g())) for k, g in dict(board=board, cradle=cradle, table=table, props=props).items()}
