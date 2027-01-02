# Small jewels. `boussole`: the qibla compass (base, ring, bowl, dial, needle, Kaaba). `hilya`: test star and its gem, tray and dates of the fasting page.
# Faces lie flat here (y up); the page turns them to the reader: src/lib/three/salat/hilya.ts.   python hilya.py <model> look a.png | python hilya.py <model> bake out
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from triya import tube, torus, spline
from shapely.ops import unary_union
from shapely.affinity import rotate as turn
def star(n, r, k, rot=pi/2): return Polygon([((r if i % 2 == 0 else r*k)*math.cos(rot+i*pi/n), (r if i % 2 == 0 else r*k)*math.sin(rot+i*pi/n)) for i in range(2*n)])
def disc(r, n=72): return Polygon([(r*math.cos(2*pi*i/n), r*math.sin(2*pi*i/n)) for i in range(n)])
ring_ = lambda a, b, n=96: disc(b, n).difference(disc(a, n))
def raised(m, P, y0, y1, smooth=False):
    """flat shape with upright sides, lying at height y1"""
    for q in (P.geoms if hasattr(P, 'geoms') else [P]):
        if q.is_empty or q.area < 1e-6: continue
        with m.at(0, 0, 0, rx=-pi/2):
            m.plate(q, y1)
            for c, inside in [(q.exterior, False)]+[(i, True) for i in q.interiors]: p = list(c.coords); p = p if c.is_ccw else p[::-1]; m.rim(p, y0, y1, smooth=smooth, inside=inside)
# ---- compass: the radius of the dial is 1
def base(m):
    K = .7654; out = star(8, 1.867, K); d = .035
    with m.use('gold'):
        raised(m, out.difference(out.buffer(-.115, join_style=2)), -.62, -.49); raised(m, out.buffer(-.145, join_style=2).difference(out.buffer(-.165, join_style=2)), -.515, -.497)
        raised(m, out.buffer(.030, join_style=2).difference(out.buffer(-.02, join_style=2)), -.655, -.600)
    with m.use('zellige', dens=1.1), m.at(0, 0, 0, rx=-pi/2): m.plate(out.buffer(-.11, join_style=2), -.512)
    with m.use('gold'):
        for i in range(8):
            a = i*pi/4
            with m.at(math.sin(a)*1.735, -.478, math.cos(a)*1.735): m.ball(.040, 14, 8)
            with m.at(math.sin(a)*1.5, -.66, math.cos(a)*1.5): m.lathe([(.085, -.06), (.100, -.045), (.090, -.01), (.060, .01)], 20)
        m.lathe([(.62, -.505), (.70, -.480), (.74, -.455), (.72, -.44), (.62, -.43), (.40, -.43)], 64)
    for s in (1, -1):
        with m.at(0, 0, s*1.56):
            with m.use('gold'): m.lathe([(.120, -.50), (.128, -.480), (.112, -.455), (.070, -.440), (.052, -.400), (.044, -.34), (.060, -.315), (.060, -.295), (.040, -.275), (.036, -.20), (.050, -.12), (.070, -.06), (.082, -.01), (.078, .03), (.052, .062), (.030, .078), (.036, .095), (.030, .115), (.001, .128)], 28, flute=lambda a, j: 1+(.07*math.cos(8*a) if 6 <= j <= 11 else 0))
            with m.use('gold'), m.at(0, 0, -s*.10, 0, rx=pi/2): m.lathe([(.030, -.09), (.030, .09)], 14)
def gimbal(m):
    R = 1.36; prof = [(.050*math.cos(t), .068*math.sin(t)) for t in np.linspace(0, 2*pi, 17)]
    with m.use('gold2', dens=1.1): m.lathe([(R+.050*math.cos(t), .068*math.sin(t)) for t in np.linspace(-.9, .9, 9)], 120, cuts=4)
    with m.use('gold'):
        m.lathe([(R+.050*math.cos(t), .068*math.sin(t)) for t in np.linspace(.9, 2*pi-.9, 13)], 120, cuts=4)
        for s in (1, -1):
            with m.at(s*1.265, 0, 0, pi/2*s, rx=pi/2): m.lathe([(.030, -.10), (.030, .07)], 14)
            with m.at(s*1.415, 0, 0, pi/2*s, rx=pi/2): m.lathe([(.050, -.01), (.064, .004), (.064, .040), (.046, .056), (.020, .060), (.001, .062)], 20, flute=lambda a, j: 1+(.08*math.cos(12*a) if 1 <= j <= 2 else 0))
def bowl(m):
    with m.use('gold'):
        m.lathe([(.001, -.44), (.20, -.438), (.52, -.42), (.88, -.33), (1.08, -.21)], 120, cuts=3); m.lathe([(1.08, -.21), (1.105, -.195), (1.110, -.180), (1.100, -.165)], 120, cuts=3)
        m.lathe([(1.100, -.165), (1.160, -.13), (1.178, -.10)], 120, cuts=3); m.lathe([(1.178, .03), (1.150, .075), (1.128, .092), (1.100, .100), (1.050, .100), (1.020, .082), (1.012, .060), (1.0, .02), (1.0, -.03)], 120, cuts=3)
    n = 132
    with m.use('gold', dens=.8): m.lathe([(1.178, -.10), (1.178, .03)], n*3, cuts=6, flute=lambda a, j: 1+.0085*math.cos(n*a))  # knurled edge
    with m.use('gold2', dens=1.): m.lathe([(1.050, .1012), (1.100, .1012)][::-1], 120, cuts=3)
def dial(m):
    with m.use('enamel', dens=1.), m.at(0, 0, 0, rx=-pi/2): m.plate(disc(1.004, 110), 0)
    tick = lambda a, r0, r1, w: turn(Polygon([(-w, r0), (w, r0), (w*.7, r1), (-w*.7, r1)]), a, origin=(0, 0))
    G = [ring_(.968, .982), ring_(.838, .846), ring_(.596, .603)]+[tick(i*5, .915, .970, .0042) for i in range(72) if i % 6]+[tick(i*30, .870, .970, .0105) for i in range(12)]
    with m.use('gold', dens=.9): raised(m, unary_union(G), 0, .010)
    # rose of the winds: each petal has a light and a dark side
    for k, (L, w) in enumerate(((.560, .105), (.400, .075))):
        for i in range(4):
            a = (i*90+k*45)*pi/180
            for s in (1, -1):
                q = [(0, .004, 0), (s*w*math.cos(pi/8)*1.0, .004, -w*2.2), (0, .004, -L)]; h = (0, .034 if k == 0 else .026, -w*1.5); P = [np.array(p, float) for p in q]; T = np.array(h, float)
                with m.at(0, .002 if k else .004, 0, -a), m.use('gold' if s > 0 else 'enamel2', dens=1.):
                    for u, v in ((P[0], P[1]), (P[1], P[2])): f = [u, v, T] if s > 0 else [v, u, T]; m.chart(f, [[0, 1, 2]], [(x[0], x[2]) for x in f])
                    e = [P[2], P[0]] ; f = [P[1]*0+P[2], P[0], T] if s > 0 else [P[0], P[2], T]
def needle(m):
    def blade(L, w, h, y): return [np.array(p, float) for p in ((0, y, -L), (w, y, -L*.20), (0, y, 0), (-w, y, -L*.20))], np.array((0, y+h, -L*.20), float)
    for L, w, mat, s in ((.640, .074, 'gold', 0), (.430, .062, 'enamel', pi)):
        with m.at(0, 0, 0, s), m.use(mat, dens=1.4):
            P, T = blade(L, w, .030, .046)
            for i in range(4): f = [P[(i+1) % 4], P[i], T]; m.chart(f, [[0, 1, 2]], [(x[0], x[2]) for x in f])
            f = [P[0], P[1], P[2], P[3]]; m.chart([np.array((x[0], .040, x[2])) for x in f], [[0, 1, 2, 3]], [(x[0], x[2]) for x in f])
    with m.use('gold'):
        raised(m, star(8, .085, .72), .030, .070)
        m.lathe([(.056, .068), (.058, .080), (.040, .092), (.020, .104), (.001, .108)], 24)
def kaaba(m):
    a, h = .150, .320
    with m.use('marbre'): m.box(.40, .024, .40, faces='fblrt', b=.008)
    with m.use('gold'), m.at(0, .024): m.box(.350, .012, .350, faces='fblrt', b=.004)
    with m.at(0, .036):
        with m.use('kiswa', dens=1.6): m.box(2*a, h, 2*a, faces='fblrt', b=.006)
        for i in range(4):
            with m.at(0, 0, 0, i*pi/2):
                with m.use('hizam', dens=1.9), m.at(0, 0, a): m.rect(-a+.001, h*.640, a-.001, h*.795, .0016)
                with m.use('gold', dens=1.4), m.at(0, 0, a): [m.rect(-a+.001, y, a-.001, y+.0035, .0022) for y in (h*.630, h*.795)]
        with m.at(.045, 0, a), m.use('hizam', dens=1.9): m.rect(-.034, .030, .034, h*.60, .0022)
        with m.at(.045, 0, a), m.use('gold', dens=1.4): raised_frame = sbox(-.038, .026, .038, h*.61).difference(sbox(-.033, .031, .033, h*.595)); m.plate(raised_frame, .0030)
def boussole():
    m = Model(3)
    with m.part('base'): base(m)
    with m.part('ring', 5, 0, 0): gimbal(m)
    with m.part('bowl', 9, 0, 0): bowl(m)
    with m.part('dial', 12, 0, 0): dial(m)
    with m.part('needle', 15, 0, 0): needle(m)
    with m.part('kaaba', 17, 0, 0): kaaba(m)
    return m
# ---- test star: outer radius .512
ANG, IN, TIP, SIDE = math.radians(19), .215, .485, .325
def kite(g=0.):
    P = [(0, IN), (math.sin(ANG)*SIDE, math.cos(ANG)*SIDE), (0, TIP), (-math.sin(ANG)*SIDE, math.cos(ANG)*SIDE)]; return Polygon(P).buffer(g, join_style=2) if g else Polygon(P)
def gem(m):
    P = list(kite(-.006).exterior.coords)[:-1]; P = P if Polygon(P).exterior.is_ccw else P[::-1]; c = np.array([0, .318]); G = []
    for i in range(4): p, q = np.array(P[i]), np.array(P[(i+1) % 4]); G += [p, (p+q)/2+((p+q)/2-c)*.02]
    T = [c+(np.array(p)-c)*.50 for p in P]; U = lambda p, y: np.array((p[0], y, -p[1]))
    with m.use('gem', dens=2.2):
        for i in range(4):
            a, b, d = G[2*i], G[2*i+1], G[(2*i+2) % 8]; t, u = T[i], T[(i+1) % 4]
            for f in ([U(a, .030), U(b, .030), U(t, .088)], [U(b, .030), U(u, .088), U(t, .088)], [U(b, .030), U(d, .030), U(u, .088)]): m.chart(f, [[0, 1, 2]], [(x[0], x[2]) for x in f])
        f = [U(t, .088) for t in T]; m.chart(f, [[0, 1, 2, 3]], [(x[0], x[2]) for x in f])
        for i in range(8): a, b = G[i], G[(i+1) % 8]; f = [U(a, -.01), U(b, -.01), U(b, .030), U(a, .030)]; m.chart(f, [[0, 1, 2, 3]], [(j % 3 and .1, j//2*.04) for j in range(4)])
def mount(m):
    body = star(8, .520, .6875); holes = unary_union([turn(kite(-.002), 45*i, origin=(0, 0)) for i in range(8)]); rim = unary_union([turn(kite(.018).difference(kite(.002)), 45*i, origin=(0, 0)) for i in range(8)])
    with m.use('gold'):
        raised(m, body.difference(holes).difference(disc(.190)), -.050, .020); raised(m, rim.difference(disc(.205)), .018, .040)
        m.lathe([(.222, .018), (.226, .050), (.216, .068), (.204, .072), (.194, .064), (.188, .040), (.186, .010)], 72)
        for i in range(8):
            a = i*pi/4; b = a+pi/8
            with m.at(math.sin(a)*.497, .034, -math.cos(a)*.497): m.ball(.015, 12, 7)
            with m.at(math.sin(b)*.345, .040, -math.cos(b)*.345): m.ball(.013, 12, 7)
    with m.use('enamel2'), m.at(0, 0, 0, rx=-pi/2): m.plate(body.buffer(-.004), -.036)  # floor under the gems
    with m.use('enamel', dens=1.6): m.lathe([(.188, .014), (.12, .030), (.05, .037), (.001, .039)], 56)
# ---- tray and date of the fasting page
def tray(m):
    K = .7654
    with m.use('gold'):
        m.lathe([(1.160, .006), (1.26, .006), (1.34, .025), (1.40, .075), (1.425, .084), (1.445, .078), (1.440, .060), (1.36, -.01), (1.20, -.024), (.001, -.024)], 120, cuts=4)
        net = unary_union([star(8, .56, K).buffer(.012, join_style=2).difference(star(8, .56, K).buffer(-.012, join_style=2)), ring_(.700, .722), ring_(1.150, 1.172), ring_(.300, .312)]+[turn(ring_(.175, .195, 40), 0).buffer(0) if False else Polygon([(x+.96*math.cos(i*pi/8), y+.96*math.sin(i*pi/8)) for x, y in disc(.190, 40).exterior.coords]).difference(Polygon([(x+.96*math.cos(i*pi/8), y+.96*math.sin(i*pi/8)) for x, y in disc(.172, 40).exterior.coords])) for i in range(16)])
        raised(m, net, .006, .016)
    with m.use('gold3', dens=.9), m.at(0, 0, 0, rx=-pi/2): m.plate(ring_(.711, 1.161, 120), .006)
    with m.use('gold2', dens=.9), m.at(0, 0, 0, rx=-pi/2): m.plate(disc(.711, 120), .006)
def date(m):
    """wrinkled, one end keeps its cap"""
    n, k = 56, 40; rng = np.random.default_rng(4); ph = rng.random(6)*6.28; v, uv, f = [], [], []
    for i in range(k+1):
        t = i/k; x = -math.cos(pi*t); r = math.sin(pi*t)**.62*(.94+.06*math.cos(3*x))
        for j in range(n+1):
            a = 2*pi*j/n; w = 0
            for q, c in enumerate((7, 9, 12)): w += (1-abs(math.sin(c*a/2+ph[q]+1.3*math.sin(2.2*x+ph[q+3])+.5*math.sin(3*a+q))))**2.2*(.5, .35, .25)[q]
            s = r*(1+.19*(w-.55)*min(1, 4*t*(1-t)*1.6)); v.append((x, s*math.cos(a), s*math.sin(a))); uv.append((a*.9, t*2))
    for i in range(k):
        for j in range(n): p = i*(n+1)+j; f.append([p, p+1, p+n+2, p+n+1])
    with m.use('tmar', dens=.20): m.chart(v, f, uv, True)
    with m.at(.985, 0, 0, rx=0), m.use('cap', dens=.25):
        q = [(.0, .30), (.05, .32), (.09, .22), (.13, .10), (.16, .05), (.17, .001)]; N = 18
        vv = [(x, r*math.cos(2*pi*j/N), r*math.sin(2*pi*j/N)) for x, r in q for j in range(N+1)]; m.chart(vv, [[i*(N+1)+j, i*(N+1)+j+1, (i+1)*(N+1)+j+1, (i+1)*(N+1)+j] for i in range(len(q)-1) for j in range(N)], [(j*.1, i*.1) for i in range(len(q)) for j in range(N+1)], True)
def hilya():
    m = Model(4)
    with m.part('najma'): mount(m)
    with m.part('gem', 2, 0, 0): gem(m)
    with m.part('siniya', 5, 0, 0): tray(m)
    with m.part('tmra', 9, 0, 0): date(m)
    return m
def mats():
    import forn as f
    def tmar():
        g = f.base('tmar'); w = g.noise(g.map(g.pos, (.7, 1, 1)), 3.2, 6, .6); q = g.noise(g.pos, 14, 4); col = g.mix(g.step(w, .30, .70), (.085, .026, .009), (.300, .118, .034)); col = g.mix(1, col, g.new_grey(g.lerp(q, .8, 1.25)), 'MULTIPLY'); return g, g.done(col, g.lerp(q, .42, .70), g.bump(q, .010, g.nb), None, dirt=.75, reach=.14, grime=.10)
    return {'gold': f.m_gold(), 'gold2': f.m_gold('gold2', 'dado', .0712*1.6, .7), 'gold3': f.m_gold('gold3', 'gebs', .115, .9), 'zellige': f.m_sheet('zellige', 'zellige', .245/2), 'enamel': f.m_tadelakt('enamel', (.006, .075, .050), (.014, .155, .102)), 'enamel2': f.m_tadelakt('enamel2', (.004, .045, .030), (.008, .090, .060)), 'kiswa': f.m_sheet('kiswa', 'stars', .030, (.050, .050, .048), .5), 'hizam': f.m_gold('hizam', 'frieze', .050, .8), 'marbre': f.m_white('marbre'), 'gem': f.m_plain('gem', (.8, .9, .85), .9), 'tmar': tmar(), 'cap': f.m_plain('cap', (.46, .30, .13), .1)}
if __name__ == '__main__':
    import forn as f
    what, cmd = sys.argv[1:3]; M = {'boussole': boussole, 'hilya': hilya}[what](); print('triangles', M.size)
    if cmd == 'look' and what == 'boussole': f.look(sys.argv[3], M, mats, (8, 9, 11), (8, 0, 0), (1900, 620), 30, spp=16, sun=(-.4, .8, .5), world=.9)
    elif cmd == 'look': f.look(sys.argv[3], M, mats, (4.6, 6, 7), (4.6, 0, 0), (1900, 620), 30, spp=16, sun=(-.4, .8, .5), world=.9)
    else: f.cook(what, M, mats, sys.argv[3], size=1536 if what == 'boussole' else 1024, light=512, spp=(12, 6, 64), q=(70, 66, 68))
