# The five objects of the Nawafil tabs (house, open book on its stand, crescent with a lantern, prayer beads, star) and the star-shaped island that carries them.
# One set of pictures for all: they show large on their island and small in the tab bar. Sizes match src/lib/three/denya/jazira.ts and nawafil/rff.ts.
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import band, lantern, mats as base_mats
from jami3 import flat, prism
from derb import P_, house, mats as street_mats
STEP = 6.0; K8 = math.cos(pi/4)/math.cos(pi/8)
def pts(r, k=K8, rot=0, n=8): return [((r if i % 2 == 0 else r*k)*math.sin(rot+i*pi/n), (r if i % 2 == 0 else r*k)*math.cos(rot+i*pi/n)) for i in range(2*n)]
def slab(m, r, y, h, side, top=None, rot=0, b=0., k=K8, hole=0, dens=1.):
    """eight pointed star: sides and a bevelled top"""
    P = pts(r, k, rot); Q = pts(r-b*1.4, k, rot) if b else P; n = len(P)
    with m.use(side, dens=dens): [m.quad((P[i][0], y, P[i][1]), (P[(i+1) % n][0], y, P[(i+1) % n][1]), (P[(i+1) % n][0], y+h-b, P[(i+1) % n][1]), (P[i][0], y+h-b, P[i][1])) for i in range(n)]
    with m.use(top or side, dens=dens):
        if b: [m.quad((P[i][0], y+h-b, P[i][1]), (P[(i+1) % n][0], y+h-b, P[(i+1) % n][1]), (Q[(i+1) % n][0], y+h, Q[(i+1) % n][1]), (Q[i][0], y+h, Q[i][1])) for i in range(n)]
        I = pts(hole, k, rot)[::-1] if hole else None
        if hole:
            J = pts(hole, k, rot); [m.quad((Q[i][0], y+h, Q[i][1]), (Q[(i+1) % n][0], y+h, Q[(i+1) % n][1]), (J[(i+1) % n][0], y+h, J[(i+1) % n][1]), (J[i][0], y+h, J[i][1])) for i in range(n)]
        else: flat(m, Q, y+h)
def ring_disc(m, r, y, mat, seg=48, **k):
    with m.use(mat, **k): flat(m, [(r*math.sin(2*pi*i/seg), r*math.cos(2*pi*i/seg)) for i in range(seg)], y)
def plinth(m):
    slab(m, 1.70, -.32, .34, 'rampart', dens=.6); slab(m, 1.74, .020, .036, 'white', b=.008, hole=1.55); slab(m, 1.60, .055, .130, 'zellige3', 'white'); slab(m, 1.62, .182, .020, 'white', 'white', b=.006, hole=1.12)
    with m.use('brass'):
        for r, y in ((1.606, .160), (1.066, .338)):
            P = pts(r, rot=0 if r > 1.2 else pi/8); n = len(P); [m.quad((P[i][0], y, P[i][1]), (P[(i+1) % n][0], y, P[(i+1) % n][1]), (P[(i+1) % n][0], y+.010, P[(i+1) % n][1]), (P[i][0], y+.010, P[i][1])) for i in range(n)]
    slab(m, 1.14, .200, .052, 'white', b=.008); slab(m, 1.04, .250, .100, 'zellige3', 'white', rot=pi/8); slab(m, 1.06, .350, .018, 'white', 'white', rot=pi/8, b=.006)
    ring_disc(m, .655, .371, 'dado')
    with m.use('brass'): m.lathe([(.700, .366), (.704, .378), (.690, .388), (.664, .388), (.655, .372)], 56)
    m.again([(math.sin(i*pi/4)*1.36, .202, math.cos(i*pi/4)*1.36, i*pi/4) for i in range(8)], lambda: lantern(m, 1.12, 10))
def book(m):
    """open book on a carved stand; the pages stay blank inside their gilt frame"""
    def board():
        w, h, t = 1.05, 1.04, .046; q = arch(.46, .44, 2)
        foot = Polygon([(x, y-.03) for x, y in q]); O = sbox(-w/2, 0, w/2, h).difference(foot); keep = O.buffer(-.055, join_style=2); eye = sbox(-w/2+.16, .60, w/2-.16, .93)
        for s in (1, -1):
            with m.at(0, -.46, 0, s*pi/2):
                with m.use('wood', dens=1.): m.plate(O.difference(eye), t/2)
                with m.use('stars', dens=1.2): m.plate(eye, t/2-.012)
                with m.use('wood'): m.rim(list(eye.exterior.coords)[::-1], t/2-.012, t/2, smooth=False, inside=True)
                with m.use('brass'): [m.rect(a, b, c, d, t/2+.003) for a, b, c, d in ((-w/2+.13, .575, w/2-.13, .585), (-w/2+.13, .945, w/2-.13, .955), (-w/2+.13, .585, -w/2+.14, .945), (w/2-.14, .585, w/2-.13, .945))]
        with m.at(0, -.46, 0, pi/2), m.use('wood', dens=.8): c = list(O.exterior.coords); m.rim(c if not O.exterior.is_ccw else c[::-1], -t/2, t/2, smooth=False, inside=False)
    with m.at(0, -.40, 0, rz=.72): board()
    with m.at(0, -.40, 0, rz=-.72): board()
    with m.use('brass'), m.at(0, -.40, -.56, rx=pi/2): m.lathe([(.001, 0), (.030, .004), (.034, .016), (.028, .030), (.028, 1.09), (.034, 1.104), (.030, 1.116), (.001, 1.12)], 14)
    with m.at(0, .10, k=1.18):
        n = 18; Y = lambda t: .115*math.sin(pi*t**.55)+.30*t; C = lambda t: Y(t)-.030-.090*math.sin(pi*t**.55)
        for s in (1, -1):
            T = [i/n for i in range(n+1)]; L = [0]; [L.append(L[-1]+math.hypot(.60*(b-a), Y(b)-Y(a))) for a, b in zip(T, T[1:])]
            def sheet(f, half, sx, mat, flip, dens=1., v0=0):
                v = [(s*sx*.60*t, f(t), z) for t in T for z in (half, -half)]; F = [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(n)]; F = F if (s > 0) != flip else [q[::-1] for q in F]
                with m.use(mat, dens=dens): m.chart(v, F, [(l*s, -z) for l in L for z in (half, -half)], True)
            sheet(Y, .42, 1, 'page', False, 1.3); sheet(lambda t: C(t)-.014, .46, 1.05, 'leather', True, .8)
            for z in (.42, -.42):
                v = [p for t in T for p in ((s*.60*t, C(t), z), (s*.60*t, Y(t), z))]; F = [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(n)]
                with m.use('leafs', dens=.8): m.chart(v, F if (s > 0) == (z > 0) else [q[::-1] for q in F], [(l, y) for l, t in zip(L, T) for y in (0, Y(t)-C(t))])
                v = [p for t in T for p in ((s*.63*t, C(t)-.030, z*1.095), (s*.63*t, C(t)+.004, z*1.095))]
                with m.use('leather', dens=.6): m.chart(v, F if (s > 0) == (z > 0) else [q[::-1] for q in F], [(l, y) for l in L for y in (0, .034)])
            for z0, z1, t0, t1 in ((.340, .349, .10, .92), (-.349, -.340, .10, .92), (.325, .329, .13, .89), (-.329, -.325, .13, .89), (-.349, .349, .10, .112), (-.349, .349, .908, .92)):
                q = [t0+(t1-t0)*i/(12 if t1-t0 > .1 else 1) for i in range(13 if t1-t0 > .1 else 2)]; v = [(s*.60*t, Y(t)+.0045, z) for t in q for z in (z1, z0)]; F = [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(len(q)-1)]
                with m.use('brass'): m.chart(v, F if s > 0 else [g[::-1] for g in F], [(x, z) for x, _, z in v], True)
            with m.use('leafs', dens=.8), m.at(s*.60, 0, 0, s*pi/2): m.rect(-.42, C(1), .42, Y(1))
            with m.use('leather', dens=.6), m.at(s*.63, 0, 0, s*pi/2): m.rect(-.46, C(1)-.030, .46, C(1)+.004)
        with m.use('silk'): v = [(-.018+a, y, z) for y, z in ((.030, .425), (.012, .455), (-.12, .478), (-.30, .492), (-.38, .500)) for a in (0, .036)]; m.chart(v, [[2*i+2, 2*i+3, 2*i+1, 2*i] for i in range(4)], [(x, y) for x, y, _ in v], True)
def crescent(m):
    n, R, op = 44, .84, 2.52
    def at(i): t = i/n*2-1; a = t*op+pi; w = .40*math.cos(t*pi/2)**.80+.004; return a, w
    with m.at(rz=-.62):
        rings = []; c = 16
        for i in range(n+1):
            a, w = at(i); mid = R-w/2; row = []
            for j in range(c):
                q = 2*pi*j/c; x = math.cos(q); z = math.sin(q); r = mid+w/2*x; zz = w*.40*z*(1-.25*x*x); row.append((math.cos(a)*r, math.sin(a)*r, zz))
            rings.append(row)
        # body in gilt metal, an enamel inlay on both faces
        with m.use('brass'):
            v = [p for row in rings for p in row]; F = [[i*c+j, i*c+(j+1) % c, (i+1)*c+(j+1) % c, (i+1)*c+j] for i in range(n) for j in range(c)]; m.chart(v, F, [(x, y) for x, y, _ in v], True)
        for s in (1, -1):
            v, uv = [], []; F = []; k0, k1 = 6, n-6; L = 0; last = None
            for i in range(k0, k1+1):
                a, w = at(i); mid = R-w/2; e = min(1, (i-k0)/4, (k1-i)/4); half = w*.30*math.sqrt(max(e, .02)); cen = mid; p = (math.cos(a)*cen, math.sin(a)*cen); L += math.dist(p, last) if last else 0; last = p
                for u in (-1, 0, 1): r = cen+half*u; x = (r-mid)/(w/2); v.append((math.cos(a)*r, math.sin(a)*r, s*(w*.40*math.sqrt(max(0, 1-x*x))*(1-.25*x*x)+.006))); uv.append((L*s, half*u))
            for i in range(k1-k0):
                for u in range(2): q = [i*3+u, i*3+u+1, (i+1)*3+u+1, (i+1)*3+u]; F.append(q if s > 0 else q[::-1])
            with m.use('stars', dens=1.2): m.chart(v, F, uv, True)
    with m.at(.20, -.02, 0, .3):
        with m.use('brass'):
            m.lathe([(.007, .24), (.007, .60)], 8); m.lathe([(.176, .130), (.184, .142), (.176, .158), (.150, .172), (.085, .232), (.030, .268), (.022, .284), (.030, .300), (.010, .318)], 24); m.lathe([(.002, -.400), (.012, -.386), (.026, -.350), (.022, -.318), (.036, -.290), (.090, -.225), (.160, -.176), (.182, -.158), (.176, -.140), (.150, -.134)], 24)
            m.again([(math.sin(i*pi/3)*.152, -.142, math.cos(i*pi/3)*.152, i*pi/3) for i in range(6)], lambda: m.lathe([(.013, 0), (.010, .02), (.007, .05), (.010, .14), (.007, .23), (.010, .26), (.013, .280)], 8)); m.lathe([(.150, -.012), (.156, -.004), (.156, .004), (.150, .012)], 24)
        with m.use('glow', glow=7): m.lathe([(.110, -.138), (.140, -.06), (.144, .05), (.118, .134)], 16)
    for x, y, r in ((.66, .16, .14), (.52, -.22, .07)):
        with m.at(x, y), m.use('brass'):
            for k in range(2):
                P = [((r if i % 2 == 0 else r*.40)*math.sin(i*pi/8), (r if i % 2 == 0 else r*.40)*math.cos(i*pi/8)) for i in range(16)]
                for i in range(16): a, b = P[i], P[(i+1) % 16]; q = [(a[0], a[1], 0), (b[0], b[1], 0), (0, 0, r*.30*(1 if k else -1))]; m.chart(q if not k else [q[1], q[0], q[2]], [[0, 1, 2]], [(0, 0), (.1, 0), (0, .1)])
def beads(m):
    n = 33; P = lambda t: (math.sin(t*2*pi)*(.60-.10*math.cos(t*2*pi)), .18+math.cos(t*2*pi)*.72, .16*math.sin(t*4*pi+.5)); spots, seps, small = [], [], []
    for i in range(1, n+1): p = P(.5+i/(n+1)); (seps if i in (12, 23) else spots).append((*p, i*1.7))
    for i in range(n*2):
        if i % 2: small.append(P((i+.5)/(n*2)))
    def bead():
        with m.use('jade', dens=1.4), m.at(0, -.066): m.lathe([(.012, .002), (.036, .010), (.056, .030), (.066, .060), (.064, .082), (.050, .108), (.028, .126), (.012, .130)], 20)
        with m.use('brass'): [m.lathe([(.016, y), (.021, y+.004), (.016, y+.009)], 12) for y in (-.070, .061)]
    m.again(spots, bead)
    def sep():
        with m.use('brass'): m.lathe([(.012, -.080), (.040, -.066), (.030, -.050), (.070, -.024), (.080, 0), (.070, .024), (.030, .050), (.040, .066), (.012, .080)], 20)
    m.again(seps, sep)
    with m.use('silk', dens=.4): Q = [P(i/120) for i in range(121)]; v = [(x+math.cos(a)*.007, y+math.sin(a)*.007, z) for x, y, z in Q for a in (0, 2*pi/3, 4*pi/3)]; m.chart(v, [[i*3+j, i*3+(j+1) % 3, i*3+3+(j+1) % 3, i*3+3+j] for i in range(120) for j in range(3)], [(i*.03, j*.01) for i in range(121) for j in range(3)], True)
    with m.at(*P(.5)):
        with m.use('brass'): m.lathe([(.030, -.300), (.052, -.286), (.036, -.268), (.030, -.250), (.050, -.236), (.042, -.200), (.066, -.120), (.076, -.060), (.052, .030), (.020, .078), (.002, .084)], 24)
        with m.use('silk', dens=1.3): m.lathe([(.001, -.665), (.112, -.655), (.110, -.620), (.092, -.520), (.070, -.420), (.056, -.330), (.034, -.298)], 48, flute=lambda a, j: 1+.055*math.cos(a*24)*(1 if j < 5 else .3))
        with m.use('brass'): m.lathe([(.062, -.392), (.072, -.384), (.072, -.352), (.062, -.344)], 24)
def star(m):
    for s in (1, -1):
        with m.at(rx=s*pi/2):
            slab(m, .96, 0, .070, 'zellige3', 'white', b=.010)
            with m.at(0, .001): slab(m, .90, .068, .020, 'brass', 'zellige3', b=.004)
            slab(m, .745, .088, .062, 'jade', 'jade', rot=pi/8, b=.020); slab(m, .640, .148, .022, 'brass', 'brass', rot=pi/8, b=.006); slab(m, .545, .168, .052, 'white', 'gebs', b=.010); slab(m, .400, .218, .026, 'brass', 'brass', b=.008); slab(m, .305, .242, .052, 'jade', 'jade', rot=pi/8, b=.018)
            with m.use('brass'): m.lathe([(.115, .290), (.122, .300), (.112, .312), (.090, .312)], 28); m.again([(math.sin(i*pi/4)*.80, .086, math.cos(i*pi/4)*.80) for i in range(8)], lambda: m.lathe([(.022, 0), (.020, .010), (.012, .018), (.001, .021)], 12))
            with m.use('glow', glow=7), m.at(0, .235): m.ball(.092, 20, 10)
def small_house(m):
    slab(m, .98, -.86, .032, 'white', b=.006); slab(m, .94, -.828, .10, 'zellige3', 'white'); slab(m, .97, -.728, .026, 'white', b=.006)
    with m.at(0, -.755, .40, k=.92): house(m, P_([2, 2], 'dome', 0, .98, 4))
ITEMS = [('plinth', plinth), ('liste', book), ('siyam', crescent), ('goul', beads), ('tests', star), ('suivi', small_house)]
def tohaf():
    m = Model(41)
    for i, (n, f) in enumerate(ITEMS):
        with m.part(n, i*STEP, 0, 0): f(m)
    return m
def mats():
    import forn as f
    B, S = base_mats(), street_mats(); M = {**S, **{k: B[k] for k in ('gebs', 'dado', 'white', 'wood', 'plaster', 'stone') if k in B}}
    M.update({'rampart': f.m_blocks('rampart', 'medieval_blocks_05', .60, (.56, .39, .24), deep=.024), 'zellige3': f.m_sheet('zellige3', 'zellige', .072), 'stars': f.m_sheet('stars', 'stars', .120, dirt=.3), 'page': f.m_plain('page', (.84, .75, .57), .08), 'leafs': f.m_plain('leafs', (.70, .55, .30), .12), 'leather': f.m_plain('leather', (.012, .085, .055), .35), 'silk': f.m_plain('silk', (.020, .165, .105), .20), 'jade': f.m_plain('jade', (.010, .190, .115), .95)}); return M
if __name__ == '__main__':
    import forn as f
    M = tohaf(); T_ = lambda t: sum(sum(len(a)-2 for a in c.f)*len(c.places) for c in M.charts if c.tag == t); print('triangles', M.size, {t: T_(t) for t in M.origin}); used = {c.mat for c in M.charts}; print(sorted(used))
    if sys.argv[1] == 'look':
        ids = [n for n, _ in ITEMS]
        for c in M.charts: k = ids.index(c.tag); o = np.array([(k % 3)*2.6-2.6-k*STEP if k else -2.6, (0 if k else -.8)-(k//3)*2.1, 0]); c.places = [(p+o, n, l) for p, n, l in c.places]
        f.look(sys.argv[2], M, lambda: {k: v for k, v in mats().items() if k in used}, (.6, 1.5, 11), (0, -1.0, 0), (1700, 1200), 26, spp=24)
    else: f.cook('tohaf', M, lambda: {k: v for k, v in mats().items() if k in used}, sys.argv[2], size=2048, light=1024, sun=((-.6, .5, .6), (.6, .5, .6)))
