# "Z-zowaq": pattern sheets that repeat (carved stucco, zellige, cedar), drawn from geometry: colour + gloss (_c.png) and height (_h.png, 16 bit).
# Run: python zowaq.py <out dir>. Nothing here comes from a photo; the scans (plaster, stone) are listed in README.md.
import sys, math, random, numpy as np, cv2
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union, polygonize
from shapely import affinity as AF, set_precision
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'; pi = math.pi; R = random.Random(5); SS = 2

class Sheet:
    """one repeat, W x H units, N pixels wide; shapes are drawn with their wrapped copies"""
    def __init__(s, W, H, N):
        s.W, s.H, s.n = W, H, N*SS; s.k = s.n/W; s.m = round(H*s.k); s.c = np.zeros((s.m, s.n, 3), np.float32); s.g = np.zeros((s.m, s.n), np.float32); s.h = np.zeros((s.m, s.n), np.float32)
    def mask(s, geom, wrap=True):
        im = np.zeros((s.m, s.n), np.uint8)
        gs = [g for g in (geom.geoms if hasattr(geom, 'geoms') else [geom]) if g.geom_type == 'Polygon' and not g.is_empty]
        for g in gs:
            x0, y0, x1, y1 = g.bounds
            for dx in ((-1, 0, 1) if wrap else (0,)):
                for dy in ((-1, 0, 1) if wrap else (0,)):
                    if x1+dx*s.W < 0 or x0+dx*s.W > s.W or y1+dy*s.H < 0 or y0+dy*s.H > s.H: continue
                    P = [np.round((np.array(r.coords)+[dx*s.W, dy*s.H])*s.k*16).astype(np.int32) for r in [g.exterior, *g.interiors]]
                    one = np.zeros_like(im); cv2.fillPoly(one, P, 255, cv2.LINE_8, 4); im = np.maximum(im, one)
        return im
    def dist(s, im):
        big = np.tile(im, (3, 3)) if im.size < 5e6 else np.pad(im, 200, mode='wrap'); d = cv2.distanceTransform(big, cv2.DIST_L2, 5)/s.k
        return d[s.m:2*s.m, s.n:2*s.n] if im.size < 5e6 else d[200:200+s.m, 200:200+s.n]
    def save(s, name, extra=''):
        c = cv2.resize(s.c, (s.n//SS, s.m//SS), interpolation=cv2.INTER_AREA); g = cv2.resize(s.g, (s.n//SS, s.m//SS), interpolation=cv2.INTER_AREA); h = cv2.resize(s.h, (s.n//SS, s.m//SS), interpolation=cv2.INTER_AREA)
        lo, hi = float(h.min()), float(h.max()); im = np.dstack([np.power(np.clip(c, 0, 1), 1/2.2)[:, :, ::-1], g]); cv2.imwrite(f'{OUT}/{name}_c.png', (im[::-1]*255+.5).astype(np.uint8)); cv2.imwrite(f'{OUT}/{name}_h.png', ((h[::-1]-lo)/max(hi-lo, 1e-9)*65535).astype(np.uint16))
        with open(f'{OUT}/{name}.txt', 'w') as f: f.write(f'{s.W} {s.H} {hi-lo}')
        print(name, c.shape, round(hi-lo, 5))

def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def noise(m, n, f, seed, oct=4):
    r = np.random.default_rng(seed); out = np.zeros((m, n), np.float32); a = 1; tot = 0
    for o in range(oct):
        gy, gx = max(1, round(f*m/n)), f; g = r.random((gy, gx)).astype(np.float32); g = np.pad(g, 3, mode='wrap'); big = cv2.resize(g, None, fx=n/gx, fy=m/gy, interpolation=cv2.INTER_CUBIC); oy, ox = round(3*m/gy), round(3*n/gx); out += a*big[oy:oy+m, ox:ox+n]; tot += a; a *= .5; f *= 2
    return out/tot
def star(n, r, inner, x=0, y=0, rot=0): return Polygon([(x+(r if i % 2 == 0 else r*inner)*math.cos(rot+i*pi/n), y+(r if i % 2 == 0 else r*inner)*math.sin(rot+i*pi/n)) for i in range(2*n)])
def ngon(n, r, x=0, y=0, rot=0): return Polygon([(x+r*math.cos(rot+2*pi*i/n), y+r*math.sin(rot+2*pi*i/n)) for i in range(n)])

def hankin(polys, deg):
    """star lines from a tiling: two rays leave the middle of every edge at +-deg and stop where they meet the neighbour's"""
    L = []
    for p in polys:
        P = np.array(p.exterior.coords)[:-1]; n = len(P)
        if Polygon(P).exterior.is_ccw is False: P = P[::-1]
        ray = []
        for i in range(n):
            a, b = P[i], P[(i+1) % n]; m = (a+b)/2; d = (b-a)/np.linalg.norm(b-a); t = math.radians(deg); rot = lambda v, q: np.array([v[0]*math.cos(q)-v[1]*math.sin(q), v[0]*math.sin(q)+v[1]*math.cos(q)]); ray.append((m, rot(d, t), rot(-d, -t)))
        for i in range(n):
            m, r, _ = ray[i]; q, _, l = ray[(i+1) % n]; A = np.array([[r[0], -l[0]], [r[1], -l[1]]])
            if abs(np.linalg.det(A)) < 1e-9: L.append(LineString([m, q])); continue
            u = np.linalg.solve(A, q-m)
            if u[0] < 0 or u[1] < 0: continue
            x = m+r*u[0]; L += [LineString([m, x]), LineString([x, q])]
    return L
def t488(nx, ny):
    """octagons and squares; cell = 1"""
    s = 1/(1+math.sqrt(2)); r = s/(2*math.sin(pi/8)); out = []
    for i in range(-1, nx+1):
        for j in range(-1, ny+1): out += [ngon(8, r, i+.5, j+.5, pi/8), ngon(4, s/math.sqrt(2), i, j, 0)]
    return out

GREEN = [(.004, .105, .060), (.006, .150, .088), (.010, .200, .118), (.004, .080, .052)]; TEAL = (.008, .165, .150); IVORY = [(.74, .66, .49), (.80, .73, .57), (.68, .60, .44)]; HONEY = [(.56, .30, .062), (.48, .25, .055)]; NIGHT = (.004, .030, .026); LIME = (.60, .52, .38)
def tiles(s, polys, colour, gap, tilt=.10, gloss=.92, tall=.006):
    """cut glazed tiles: each has its own shade, tilt and chips; lime between them"""
    n = noise(s.m, s.n, 24, 3); n2 = noise(s.m, s.n, 90, 8, 3); s.c[:] = np.array(LIME)*(.55+.5*n2[..., None]); s.g[:] = .05; X, Y = np.meshgrid((np.arange(s.n)+.5)/s.k, (np.arange(s.m)+.5)/s.k); seen = {}
    for p in polys:
        c = p.representative_point(); key = (round((c.x % s.W)/s.W*4096) % 4096, round((c.y % s.H)/s.H*4096) % 4096)
        if key in seen or not (-.02 <= c.x < s.W+.02 and -.02 <= c.y < s.H+.02): continue
        seen[key] = 1; q = p.buffer(-gap, join_style=2)
        if q.is_empty: continue
        im = s.mask(q); d = s.dist(im) if im.size < 5e6 else cv2.distanceTransform(np.pad(im, 8, mode='wrap'), cv2.DIST_L2, 5)[8:-8, 8:-8]/s.k; on = im > 0; col = np.array(colour(p, c)); r = R.uniform(.72, 1.30); col = np.clip(col*r*np.array([R.uniform(.9, 1.1), 1, R.uniform(.88, 1.12)]), 0, 1); tx, ty = R.uniform(-tilt, tilt), R.uniform(-tilt, tilt); chip = ss(.74, .88, n+.30*np.clip(1-d/(gap*2.2+1e-6), 0, 1)*n2)
        dx = (X-c.x+s.W*1.5) % s.W-s.W/2; dy = (Y-c.y+s.H*1.5) % s.H-s.H/2
        cc = col*(.80+.36*n[on][:, None])*(1-.30*np.exp(-d[on]/(gap*1.1)))[:, None]; cc = cc*(1-chip[on][:, None]*.75)+np.array([.42, .25, .14])*chip[on][:, None]*.75
        s.c[on] = cc; s.g[on] = gloss*(1-.8*chip[on]); s.h[on] = tall*(ss(0, gap*1.6, d[on])+.35)+(dx[on]*tx+dy[on]*ty)*.5-.3*tall*chip[on]+.0004*n[on]
def zellige_a():
    """khatam: eight pointed stars and crosses with thin ivory straps"""
    N = 4; s = Sheet(N, N, 1536); L = hankin(t488(N, N), 67.5); net = set_precision(unary_union([set_precision(l, 1e-4) for l in L]), 1e-4); strap = net.buffer(.030, cap_style=2, join_style=2); faces = [f for f in polygonize(unary_union([net, box(-.9, -.9, N+.9, N+.9).exterior])) if f.area < 1.2]
    P = [f.difference(strap) for f in faces]; P = [g for f in P for g in (f.geoms if hasattr(f, 'geoms') else [f]) if g.area > 1e-3]; A = sorted({round(p.area, 2) for p in P})
    def col(p, c):
        a = round(p.area, 2); i = A.index(a) if a in A else 0
        if len(p.exterior.coords) > 14 and a > .12: return R.choice(GREEN)
        k = math.atan2((c.y % 1)-.5, (c.x % 1)-.5)
        if a < .05: return R.choice(HONEY)
        return R.choice(IVORY) if math.floor(k/(pi/4)+.5) % 2 == 0 else R.choice([TEAL, *GREEN])
    tiles(s, P, col, .010); im = s.mask(strap); on = im > 0; d = s.dist(im); n = noise(s.m, s.n, 40, 6); s.c[on] = (np.array(IVORY[1])*(.72+.42*n[on][:, None])); s.g[on] = .75; s.h[on] = .0085*ss(0, .018, d[on])+.0005*n[on]; s.save('zellige')
def zellige_b():
    """dado: squares on the point, green and ivory with honey dots, for floors and wall feet"""
    N = 4; s = Sheet(N, N, 1024); P = []; K = {}
    for i in range(-1, N*2+1):
        for j in range(-1, N*2+1):
            x, y = i*.5+.25, j*.5+.25; o = ngon(8, .5*.5/math.cos(pi/8)*.98, x, y, pi/8); P.append(o); K[id(o)] = (i+j) % 2; q = ngon(4, .5*.5*(math.sqrt(2)-1)*1.0, x+.25, y+.25, 0); P.append(q); K[id(q)] = 2
    tiles(s, P, lambda p, c: R.choice(GREEN) if K[id(p)] == 0 else R.choice(IVORY) if K[id(p)] == 1 else R.choice(HONEY), .008, tilt=.05, tall=.004); s.save('dado')
def merlons():
    """band of stepped merlons, green on ivory; 1 unit high"""
    s = Sheet(4, 1, 2048); P = []; K = {}
    for i in range(-1, 5):
        a = [(0, 0), (1, 0), (1, .30), (.84, .30), (.84, .52), (.68, .52), (.68, .74), (.58, .74), (.58, .90), (.42, .90), (.42, .74), (.32, .74), (.32, .52), (.16, .52), (.16, .30), (0, .30)]; m = AF.translate(Polygon([(x*.96+.02, y*.94+.03) for x, y in a]), i, 0); P.append(m); K[id(m)] = 0; st = star(8, .115, .62, i+.5, .36, pi/8); P[-1] = m.difference(st.buffer(.012)); K[id(P[-1])] = 0; P.append(st); K[id(st)] = 2
        up = box(i-.5, .03, i+.5, .97).difference(unary_union([AF.translate(Polygon([(x*.96+.02, y*.94+.03) for x, y in a]), i+k, 0).buffer(.022, join_style=2) for k in (-1, 0)]))
        for g in (up.geoms if hasattr(up, 'geoms') else [up]):
            if g.area > .02: P.append(g); K[id(g)] = 1
    tiles(s, P, lambda p, c: R.choice(GREEN) if K[id(p)] == 0 else R.choice(IVORY) if K[id(p)] == 1 else R.choice(HONEY), .010, tilt=.05, tall=.010); s.save('merlon')

PLAST = np.array([.84, .70, .48]); DEEP = np.array([.27, .150, .070])
def carve(s, layers, ground=0., rough=.0018, tint=None):
    """stucco: layers of (shape, height, edge width, dome); colour follows the depth"""
    h = np.full((s.m, s.n), ground, np.float32)
    for shape, top, edge, dome in layers:
        im = s.mask(shape); d = s.dist(im); on = im > 0; w = np.minimum(ss(0, edge, d), 1); h[on] = np.maximum(h[on], (ground+(top-ground)*w+dome*np.sqrt(np.clip(d/(edge*3), 0, 1)))[on])
    n = noise(s.m, s.n, 12, 2); n2 = noise(s.m, s.n, 130, 4, 3); h += rough*(n2-.5); hi = h.max(); t = np.clip((h-ground)/(hi-ground), 0, 1); blur = cv2.GaussianBlur(np.pad(h, 120, mode='wrap'), (0, 0), .030*s.k)[120:-120, 120:-120]; cav = np.clip(.5+(h-blur)/(hi-ground)*1.1, 0, 1)
    k = np.clip(.15+.85*ss(.05, .75, t)*(.45+.75*cav), 0, 1)[..., None]; base = DEEP if tint is None else np.array(tint); s.c = (base*(1-k)+PLAST*k)*(.86+.22*n[..., None])*(.90+.18*n2[..., None]); s.g = np.full_like(h, .10)+.06*t; s.h = h
def leaf(x, y, r, a, fat=.42):
    """split palmette"""
    P = [(0, 0)]+[(r*t, r*fat*math.sin(pi*t**.8)) for t in np.linspace(.08, .95, 9)]+[(r*1.02, -r*.10)]+[(r*t, -r*fat*.55*math.sin(pi*t**1.3)) for t in np.linspace(.92, .08, 9)]; return AF.translate(AF.rotate(Polygon(P).buffer(0), math.degrees(a), origin=(0, 0)), x, y)
def spiral(x, y, r, a, turns, hand, n=60): return [(x+r*(1-.86*t)*math.cos(a+hand*2*pi*turns*t), y+r*(1-.86*t)*math.sin(a+hand*2*pi*turns*t)) for t in np.linspace(0, 1, n)]
def sebka():
    """darj w ktaf: the stepped and lobed net of the Moroccan minarets, a palmette in every eye"""
    s = Sheet(2, 2.6, 1536); W, H = 1, 1.3; half = []
    # one side of the eye, from the bottom point to the top point: shoulder, step, lobe, point
    prof = [(0, 0), (.10, .10), (.155, .10), (.155, .175), (.235, .175)]; arc = [(.235+.150*math.sin(t), .335-.160*math.cos(t)) for t in np.linspace(0, pi*.92, 14)]; prof += arc+[(.255, .505), (.335, .56), (.335, .635), (.415, .65), (.5, .65)]; prof = [(x, y) for x, y in prof]; up = [(x, y) for x, y in prof]; dn = [(1-x, 1.3-y) for x, y in prof][::-1]
    net = []
    for i in range(-1, 4):
        for j in range(-1, 4):
            for off in ((0, 0), (.5, .65)):
                ox, oy = i*W+off[0], j*H+off[1]; net += [LineString([(ox+x, oy+y) for x, y in up]), LineString([(ox-x, oy+y) for x, y in up])]
    N = unary_union(net); band = N.buffer(.056, join_style=1); groove = N.buffer(.012, join_style=1); eyes = []; stems = []
    for i in range(-1, 4):
        for j in range(-1, 4):
            for off in ((.5, 0), (0, .65)):
                ox, oy = i*W+off[0], j*H+off[1]
                for sg in (-1, 1):
                    eyes += [leaf(ox, oy-.20, .20, pi/2-sg*.62, .5*sg), leaf(ox, oy-.02, .19, pi/2-sg*.70, .5*sg), leaf(ox, oy-.30, .15, -pi/2+sg*1.9, .45*-sg), leaf(ox, oy+.13, .15, pi/2-sg*.42, .5*sg)]; stems.append(LineString(spiral(ox+sg*.115, oy-.045, .050, pi/2, 1.2, sg)).buffer(.012))
                stems.append(LineString([(ox, oy-.36), (ox, oy+.24)]).buffer(.016)); eyes += [leaf(ox, oy+.16, .17, pi/2, .30), leaf(ox, oy+.16, .17, pi/2, -.30)]; eyes.append(Point(ox, oy-.38).buffer(.026))
    keep = unary_union(eyes).difference(N.buffer(.066)); carve(s, [(keep, .070, .022, .012), (unary_union(stems).difference(N.buffer(.06)), .060, .010, .008), (band.difference(groove), .100, .014, .004), (groove, .078, .01, 0)]); s.save('sebka')
def gebs():
    """arabesque: scrolling stems and split leaves around eight pointed stars"""
    s = Sheet(2, 2, 1536); stems, leaves, rose = [], [], []
    for i in range(-1, 3):
        for j in range(-1, 3):
            x, y = i+.5, j+.5; st = star(8, .20, .72, x, y, pi/8); rose += [st.buffer(.018).difference(st.buffer(-.012)), star(8, .115, .55, x, y, 0), Point(x, y).buffer(.028)]
            for q in range(4):
                a = q*pi/2+pi/4; cx, cy = x+.40*math.cos(a), y+.40*math.sin(a)
                for hand in (-1, 1):
                    sp = spiral(cx+hand*.095*math.cos(a+pi/2), cy+hand*.095*math.sin(a+pi/2), .115, a+hand*pi*.75, 1.35, hand); stems.append(LineString(sp).buffer(.013))
                    for t in (6, 16, 26, 37, 48): p, n = sp[t], sp[t+1]; d = math.atan2(n[1]-p[1], n[0]-p[0]); leaves.append(leaf(p[0], p[1], .085-.0008*t, d-hand*.75, .52*-hand))
                    e = sp[-1]; leaves.append(Point(e).buffer(.026))
                b = q*pi/2; stems.append(LineString([(x+.2*math.cos(b), y+.2*math.sin(b)), (x+.5*math.cos(b), y+.5*math.sin(b))]).buffer(.013))
                for hand in (-1, 1): leaves += [leaf(x+.24*math.cos(b), y+.24*math.sin(b), .16, b+hand*.62, .5*hand), leaf(x+.40*math.cos(b), y+.40*math.sin(b), .11, b+hand*.9, .5*hand)]
            for q in range(4):  # rosette at the corners of the cell
                b = q*pi/2+pi/4; rose += [leaf(i+.055*math.cos(b+w), j+.055*math.sin(b+w), .115, b+w, .30*sg).buffer(-.004) for w in (0, pi/4) for sg in (-1, 1)]
                for hand in (-1, 1): leaves += [leaf(i+.20*math.cos(b), j+.20*math.sin(b), .13, b+hand*1.05, .55*hand)]
            rose += [Point(i, j).buffer(.034), Point(i, j).buffer(.205).difference(Point(i, j).buffer(.183))]
            for q in range(4):
                b = q*pi/2; mx, my = x+.5*math.cos(b), y+.5*math.sin(b)
                for hand in (-1, 1):
                    P = [(mx+hand*t*.30*math.cos(b+pi/2)+.035*math.sin(t*pi*2)*math.cos(b), my+hand*t*.30*math.sin(b+pi/2)+.035*math.sin(t*pi*2)*math.sin(b)) for t in np.linspace(0, 1, 16)]; stems.append(LineString(P).buffer(.012))
                    for t in (4, 8, 12):
                        for g in (-1, 1): leaves.append(leaf(*P[t], .085, math.atan2(P[t+1][1]-P[t][1], P[t+1][0]-P[t][0])+g*.8, .55*g))
    carve(s, [(unary_union(stems), .058, .010, .010), (unary_union(leaves), .066, .020, .012), (unary_union(rose), .082, .012, .006)]); s.save('gebs')
def frieze():
    """band of interlaced arches with buds, 1 unit high"""
    s = Sheet(2, 1, 2048); A, B, L = [], [], []
    for i in range(-2, 5):
        P = [(i*.5+.5+.5*math.cos(t), .14+.60*math.sin(t)) for t in np.linspace(0, pi, 40)]; (A if i % 2 else B).append(LineString(P).buffer(.036)); x = i*.5+.25
        for sg in (-1, 1): L += [leaf(x, .20, .20, pi/2-sg*.55, .5*sg), leaf(x+.25, .40, .16, pi/2-sg*.5, .5*sg), leaf(x+.25, .82, .10, -pi/2+sg*1.2, .5*-sg)]
        L += [leaf(x, .22, .30, pi/2, .26), leaf(x, .22, .30, pi/2, -.26), Point(x+.25, .80).buffer(.03)]
    AB = unary_union(A+B); rim = unary_union([box(-1, 0, 3, .075), box(-1, .925, 3, 1)]); carve(s, [(unary_union(L).difference(AB.buffer(.02)), .062, .020, .010), (unary_union(B), .070, .014, .006), (unary_union(A), .088, .014, .006), (rim, .095, .015, 0)], tint=(.002, .070, .040)); s.save('frieze')
def cedar():
    """carved cedar: star net, deep"""
    s = Sheet(2, 2, 1024); L = hankin(t488(2, 2), 72); net = unary_union(L); b = net.buffer(.050, join_style=2); keep = unary_union([star(8, .12, .6, i+.5, j+.5, pi/8) for i in range(-1, 3) for j in range(-1, 3)]+[ngon(4, .06, i, j, 0) for i in range(-1, 4) for j in range(-1, 4)]); carve(s, [(b, .085, .014, .004), (keep, .060, .030, .01)]); t = ss(.02, .08, s.h); gr = noise(s.m, s.n, 160, 9, 2)*.5+cv2.resize(noise(s.m, 64, 60, 12, 3), (s.n, s.m))*.5; s.c = (np.array([.055, .020, .007])*(1-t[..., None])+np.array([.30, .135, .048])*t[..., None])*(.65+.7*gr[..., None]); s.g[:] = .30; s.save('cedar')
def stars():
    """green lacquered door field: star net with a brass thread, a gilt star in every eye"""
    s = Sheet(2, 2, 1024); net = unary_union(hankin(t488(2, 2), 67.5)); b = net.buffer(.046, join_style=2); line = net.buffer(.011, join_style=2); st = unary_union([star(8, .150, .70, i+.5, j+.5, pi/8) for i in range(-1, 3) for j in range(-1, 3)]); boss = unary_union([star(8, .080, .60, i+.5, j+.5, 0) for i in range(-1, 3) for j in range(-1, 3)]+[ngon(4, .050, i, j, 0) for i in range(-1, 4) for j in range(-1, 4)])
    carve(s, [(b, .070, .014, .004), (st, .045, .020, .010), (boss, .075, .026, .012)]); t = ss(.01, .07, s.h); gr = noise(s.m, s.n, 150, 9, 2)*.5+cv2.resize(noise(s.m, 64, 60, 12, 3), (s.n, s.m))*.5; s.c = (np.array([.003, .034, .022])*(1-t[..., None])+np.array([.014, .165, .098])*t[..., None])*(.60+.80*gr[..., None]); s.g[:] = .42
    for q in (line, boss): on = s.mask(q) > 0; s.c[on] = np.array([.70, .44, .14])*(.60+.65*gr[on][:, None]); s.g[on] = .85
    s.save('stars')
def lattice():
    """turned wood screen, open"""
    s = Sheet(1, 1, 1024); L = []; K = []
    for i in range(-1, 9):
        for j in range(-1, 9): x, y = i/6, j/6; K.append(Point(x, y).buffer(.034)); L += [box(x-.013, y, x+.013, y+1/6), box(x, y-.013, x+1/6, y+.013), Point(x+1/12, y).buffer(.022), Point(x, y+1/12).buffer(.022)]
    a = s.mask(unary_union(L)); b = s.mask(unary_union(K)); d = np.maximum(s.dist(a), s.dist(b)*1.15); on = np.maximum(a, b) > 0; n = noise(s.m, s.n, 60, 4, 3); s.h = np.where(on, .02+.04*np.sqrt(np.clip(d/.03, 0, 1)), 0).astype(np.float32); s.c = np.where(on[..., None], np.array([.27, .125, .045])*(.55+.6*np.sqrt(np.clip(d/.03, 0, 1))[..., None])*(.7+.6*n[..., None]), np.array([.006, .004, .003])).astype(np.float32); s.g = np.where(on, .35, 0.).astype(np.float32); s.save('lattice')
def scales():
    """dome tiles: rounded glazed scales, every row shifted by half, the upper row lies on the lower one"""
    s = Sheet(6, 4, 1536); X, Y = np.meshgrid((np.arange(s.n)+.5)/s.k, (np.arange(s.m)+.5)/s.k); n = noise(s.m, s.n, 40, 3); n2 = noise(s.m, s.n, 150, 8, 3); r = np.random.default_rng(4); K = r.random((8, 6, 3)); C = np.array(GREEN+[TEAL, (.05, .19, .05)]); done = np.zeros((s.m, s.n), bool); s.g[:] = .1
    for up in (1, 0):  # the scale hanging from the row above comes first, then the one of this row
        row = np.floor(Y*2).astype(int)+up; sh = (row % 2)*.5; col = np.floor(X+sh).astype(int); u = X+sh-col-.5; e = Y-(row*.5-.40*np.sqrt(np.clip(1-4*u*u, 0, 1))); on = (e >= 0) & ~done; k = K[row % 8, col % 6]
        c = C[(k[..., 0]*len(C)).astype(int)]*(.70+.65*k[..., 1])[..., None]; t = ss(0, .10, np.clip(e, 0, 1)); chip = ss(.72, .86, n+.35*(1-ss(0, .22, e))*n2); c = c*(.55+.70*t*(.5+n))[..., None]; c = c*(1-chip[..., None]*.8)+np.array([.36, .19, .09])*chip[..., None]*.8
        s.c[on] = c[on]; s.g[on] = (.92*(1-.8*chip))[on]; s.h[on] = (.075*(1-np.clip(e, 0, 1)*.9)*ss(0, .03, e)+.022*np.sqrt(np.clip(1-3.2*u*u, 0, 1)))[on]; done |= on
    s.save('scales')
WOODS = [(.20, .085, .030), (.010, .120, .085), (.150, .060, .024), (.012, .085, .120)]
def grain(s, seed=3): return noise(s.m, s.n, 150, seed, 2)*.4+cv2.resize(noise(s.m, 90, 40, seed+4, 3), (s.n, s.m))*.6
def layer(s, geom, col, top, edge, gloss, seed=1, wrap=False):
    im = s.mask(geom, wrap); on = im > 0; d = cv2.distanceTransform(im, cv2.DIST_L2, 5)/s.k; g = grain(s, seed); s.c[on] = (np.array(col)*(.62+.76*g[on][:, None]))*(.70+.30*ss(0, edge, d[on]))[:, None]; s.h[on] = top-edge*.5*(1-ss(0, edge, d[on]))+.004*g[on]; s.g[on] = gloss; return on
def shade(s, r=.05, k=.75):
    """soot where the relief is low"""
    b = cv2.GaussianBlur(s.h, (0, 0), r*s.k); s.c *= np.clip(1-(b-s.h)/.09*k, .25, 1.15)[..., None]
def taqa():
    """four house windows side by side, 1 x 1.5 each: deep opening, cedar frame, turned grille; alpha near 1 = open to the room"""
    s = Sheet(4, 1.5, 1024); s.c[:] = (.50, .38, .24); s.g[:] = 0
    for i in range(4):
        x = i; hole = [sbox_(x+.14, .10, x+.86, 1.40), Polygon(arc(x+.5, .92, .36, .46)+[(x+.14, .10), (x+.86, .10)]).buffer(0), sbox_(x+.14, .10, x+.86, 1.40), Polygon(arc(x+.5, .98, .36, .36)+[(x+.14, .10), (x+.86, .10)]).buffer(0)][i]
        layer(s, hole.buffer(.10, join_style=2 if i % 2 == 0 else 1).intersection(sbox_(x+.01, .02, x+.99, 1.49)), (.62, .49, .33) if i % 2 else WOODS[0], .06, .03, .1, i); layer(s, hole, (.012, .009, .006), -.13, .001, .98); layer(s, hole.difference(hole.buffer(-.070, join_style=2)), WOODS[i], -.02, .02, .3, 5+i)
        inside = hole.buffer(-.06, join_style=2); bars = []
        if i == 0: bars = [sbox_(x+.5-.03, .1, x+.5+.03, 1.4)]+[sbox_(x+.1, y-.022, x+.9, y+.022) for y in (.42, .75, 1.08)]
        if i == 1: bars = [LineString([(x+a, 0), (x+a+1.6, 1.6)]).buffer(.020) for a in np.arange(-1.6, 1, .165)]+[LineString([(x+a, 0), (x+a-1.6, 1.6)]).buffer(.020) for a in np.arange(0, 2.7, .165)]
        if i == 2: bars = [sbox_(x+.18, .14, x+.485, 1.36), sbox_(x+.515, .14, x+.82, 1.36)]
        if i == 3: bars = [LineString([(x+a, .1), (x+a, 1.4)]).buffer(.016) for a in (.26, .38, .5, .62, .74)]+[LineString([(x+.1, y), (x+.9, y)]).buffer(.014) for y in (.45, .80)]+[Point(x+a, y).buffer(.036) for a in (.26, .38, .5, .62, .74) for y in (.45, .80)]
        layer(s, unary_union(bars).intersection(inside), WOODS[i] if i < 3 else (.030, .026, .022), -.045, .02, .35, 9+i)
        if i == 2:
            for q in (.18, .515):
                for y in (.19, .60, 1.00): layer(s, sbox_(x+q+.045, y, x+q+.26, y+.32), WOODS[2], -.062, .02, .3, 12); layer(s, sbox_(x+q+.085, y+.05, x+q+.22, y+.27), WOODS[2], -.050, .02, .3, 13)
        layer(s, sbox_(x+.03, .015, x+.97, .075), (.60, .47, .31), .085, .02, .1, 7)
    shade(s); s.save('taqa')
def sbox_(a, b, c, d): return box(a, b, c, d)
def arc(x, y, r, h, n=24): return [(x+r*math.cos(t), y+h*math.sin(t)) for t in np.linspace(0, pi, n)]
def bab():
    """three doors, 1 x 1.8 each: arch, mosaic or lime surround, studded cedar leaves"""
    s = Sheet(3, 1.8, 1024); s.c[:] = (.52, .40, .25); s.g[:] = 0
    for i in range(3):
        x = i; o = Polygon(arc(x+.5, 1.08, .30, [.34, .44, .30][i])+[(x+.20, .06), (x+.80, .06)]).buffer(0); r = Polygon(arc(x+.5, 1.08, .42, [.50, .60, .46][i])+[(x+.08, .0), (x+.92, .0)]).buffer(0)
        layer(s, r, [(.66, .54, .37), (.010, .130, .078), (.012, .105, .130)][i], .05, .02, [.1, .85, .85][i], 3+i)
        if i: [layer(s, star(8, .034, .55, x+.5+.36*math.cos(t), 1.08+[.50, .60, .46][i]*.86*math.sin(t)), (.74, .62, .40), .056, .006, .8, 2) for t in np.linspace(.08, pi-.08, 13)]; [layer(s, star(8, .034, .55, x+.5+q*.36, y), (.74, .62, .40), .056, .006, .8, 2) for q in (-1, 1) for y in np.arange(.08, 1.05, .108)]
        layer(s, o, (.010, .007, .004), -.10, .001, .1); d = o.buffer(-.012); layer(s, d.intersection(sbox_(x, 0, x+.493, 2)), WOODS[[0, 1, 0][i]], -.030, .012, .35, 7); layer(s, d.intersection(sbox_(x+.507, 0, x+1, 2)), WOODS[[0, 1, 0][i]], -.030, .012, .35, 8)
        for q in (-1, 1):
            for a in (.05, .125, .20, .255):
                for y in np.arange(.14, 1.30, .115):
                    p = Point(x+.5+q*a, y).buffer(.014)
                    if d.contains(p): layer(s, p, (.42, .26, .085), -.010, .012, .8, 1)
        layer(s, sbox_(x+.05, 0, x+.95, .05), (.62, .52, .38), .10, .02, .1, 7)
    shade(s, .06); s.save('bab')
def qermoud():
    """roof slope for the houses: rows of half round glazed tiles"""
    s = Sheet(12, 6, 1536); X, Y = np.meshgrid((np.arange(s.n)+.5)/s.k, (np.arange(s.m)+.5)/s.k); r = np.random.default_rng(6); K = r.random((6, 12, 3)); i = np.floor(X).astype(int) % 12; u = X-np.floor(X)-.5; y = Y+.10*np.sin(i*2.4); j = np.floor(y).astype(int) % 6; v = y-np.floor(y); C = np.array(GREEN+[TEAL, (.05, .19, .05), (.012, .22, .13)]); k = K[j, i]; n = noise(s.m, s.n, 60, 3); n2 = noise(s.m, s.n, 200, 8, 3); up = np.sqrt(np.clip(1-(u/.43)**2, 0, 1)); on = np.abs(u) < .43; lip = ss(0, .05, v)
    c = C[(k[..., 0]*len(C)).astype(int)]*(.60+.80*k[..., 1])[..., None]*(.60+.75*n)[..., None]; chip = ss(.62, .80, n2*.7+.45*(1-ss(0, .16, v))); c = c*(1-chip[..., None]*.8)+np.array([.36, .18, .085])*chip[..., None]*.8; c = c*(.30+.70*up*(.35+.65*lip))[..., None]; bed = np.array([.17, .11, .065]); s.c[:] = np.where(on[..., None], c, bed*(.4+.6*n[..., None])); s.g[:] = np.where(on, .88*(1-.8*chip), .05); s.h[:] = np.where(on, .40*up+.12*(1-v)*lip, 0); s.save('qermoud')
if __name__ == '__main__':
    for f in (sys.argv[2].split(',') if len(sys.argv) > 2 else ['zellige_a', 'zellige_b', 'merlons', 'sebka', 'gebs', 'frieze', 'cedar', 'lattice', 'scales', 'taqa', 'bab', 'qermoud']): globals()[f]()
