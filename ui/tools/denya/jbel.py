# The mountain of 30 days on the Nawafil page: a road that climbs in 1.75 turns, a small mosque on top, and three kinds of houses with six windows (the six rawatib).
# Modelled for the right-to-left page (sign = +1); the page mirrors it for the other one. Same numbers as src/lib/three/denya/jbal.ts.
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import band, carved, dome, lantern, merlon, mats as base_mats
from jami3 import flat, prism
from jnan import minaret
from derb import jamour, merlons, mats as street_mats
from dyour import opening, DU
LAST, TURNS = 29, 1.75; A = 2*pi*TURNS/LAST; LOOP = LAST/TURNS; S = .36; STEP = 6.0
mix = lambda a, b, t: a+(b-a)*t
def ease(t): t = min(1, max(0, t)); return t*t*(3-2*t)
radius = lambda u: mix(1.74, .80, u/LAST); height = lambda u: mix(.02, 1.16, max(0, u)/LAST); lip = lambda u: radius(u)+.15; outer = lambda u: mix(lip(u), lip(u+LOOP), ease((-.4-u)/1.9)) if u < -.4 else lip(u)
def at(u, r, y): return (math.sin(u*A)*r, y, math.cos(u*A)*r)
def road(m):
    q = 4; group = 5; ks = list(range(round(-2.4*q), round((LAST+1.5)*q)))
    inner = lambda u: max(.50, .50 if u+LOOP > LAST+1.5 else outer(u+LOOP)); low = lambda u: -.02 if u < LOOP else height(u-LOOP)
    for g in range(0, len(ks), group):
        U = [k/q for k in ks[g:g+group]]+[(ks[min(g+group, len(ks))-1]+1)/q]; n = len(U); Ls = [0]
        for a, b in zip(U, U[1:]): Ls.append(Ls[-1]+(b-a)*A*outer(a))
        def strip(mat, P, Q, v0, v1, flip=False, dens=1., out=0):
            v = [p for u in U for p in (P(u), Q(u))]; F = [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(n-1)]
            with m.use(mat, dens=dens): m.chart(v, F, [(l, w) for l, u in zip(Ls, U) for w in (v0(u), v1(u))], True)
        zb = lambda u: min(.070, (height(u)-low(u))*.4)
        strip('pave', lambda u: at(u, outer(u)-.016, height(u)), lambda u: at(u, inner(u), height(u)), lambda u: 0, lambda u: outer(u)-inner(u), dens=.8)
        strip('rampart', lambda u: at(u, outer(u)+.010, low(u)), lambda u: at(u, outer(u), height(u)-zb(u)-.006), lambda u: 0, lambda u: height(u)-low(u)-zb(u), dens=.8)
        strip('zellige2', lambda u: at(u, outer(u)+.004, height(u)-zb(u)), lambda u: at(u, outer(u)+.004, height(u)-.010), lambda u: 0, lambda u: zb(u)-.01)
        # marble edge that carries the thread of light
        strip('white', lambda u: at(u, outer(u)+.018, height(u)-.012), lambda u: at(u, outer(u)+.018, height(u)+.014), lambda u: 0, lambda u: .026, dens=.7)
        strip('white', lambda u: at(u, outer(u)+.018, height(u)+.014), lambda u: at(u, outer(u)-.022, height(u)+.014), lambda u: 0, lambda u: .04, dens=.7)
        strip('white', lambda u: at(u, outer(u)-.022, height(u)+.014), lambda u: at(u, outer(u)-.022, height(u)), lambda u: 0, lambda u: .014, dens=.5)
    for k in ks:
        u0, u1 = k/q, (k+1)/q; day = min(LAST, max(0, round((u0+u1)/2)))
        with m.use('glow', glow=100+day): m.quad(at(u0, outer(u0)+.008, height(u0)+.0155), at(u1, outer(u1)+.008, height(u1)+.0155), at(u1, outer(u1)-.012, height(u1)+.0155), at(u0, outer(u0)-.012, height(u0)+.0155)); m.quad(at(u0, outer(u0)+.0195, height(u0)-.004), at(u1, outer(u1)+.0195, height(u1)-.004), at(u1, outer(u1)+.0195, height(u1)+.006), at(u0, outer(u0)+.0195, height(u0)+.006))
def planting(m):
    trees, lamps = [], []
    for i in range(LAST):
        u = i+.5; y = height(u)
        if (i*7) % 3 != 1: x, _, z = at(u, radius(u)-.20, 0); trees.append((x, y, z, i*1.3, .24+.05*((i*5) % 4)))
        if i % 2 == 0: x, _, z = at(u, outer(u)-.050, 0); lamps.append((x, y+.004, z, u*A))
    for h in sorted({t[4] for t in trees}):
        def tree():
            with m.use('sarw', dens=.8): m.lathe([(.012, 0), (.030, h*.05), (.043, h*.20), (.045, h*.40), (.036, h*.62), (.020, h*.82), (.002, h)], 14, flute=lambda a, j: 1+.10*math.sin(a*5+j*1.7))
        m.again([t[:4] for t in trees if t[4] == h], tree)
    def lamp():
        with m.use('brass'): m.lathe([(.014, 0), (.012, .008), (.005, .016), (.004, .070), (.010, .078), (.016, .084)], 8); m.lathe([(.020, .116), (.012, .128), (.003, .136), (.001, .146)], 8)
        with m.use('glow', glow=5): m.lathe([(.012, .084), (.018, .100), (.016, .117)], 8)
    m.again(lamps, lamp)
def summit(m):
    ys = height(LAST)+.17
    with m.use('rampart', dens=.8): m.lathe([(.545, height(LAST)-.42), (.505, ys-.062)], 40, cuts=4)
    with m.use('zellige2'): m.lathe([(.505, ys-.060), (.505, ys-.008)], 40, cuts=2)
    with m.use('white', dens=.7): m.lathe([(.506, ys-.012), (.526, ys-.008), (.528, ys+.008), (.520, ys+.013), (.470, ys+.013)], 40, cuts=2)
    with m.use('dado', dens=.8): flat(m, [(.475*math.sin(2*pi*i/40), .475*math.cos(2*pi*i/40)) for i in range(40)], ys+.012)
    with m.at(0, ys+.012, 0, .25):
        with m.at(-.02, 0, .02):
            for k, (w, d) in enumerate(((.52, .21), (.42, .26), (.52, .21), (.42, .26))):
                xs = (-.105, 0, .105) if k % 2 else (-.18, -.06, .06, .18)
                with m.at(ry=k*pi/2), m.at(0, 0, d):
                    carved(m, w, .25, [(x, 0, .072, .150) for x in xs], wall=('plaster', .08), back=6, deep=.018, every=3, ring=(.011, .006), dens=1.1); band(m, -w/2, w/2, .192, .222, .004, 'zellige2')
                    with m.at(0, .25, -.014): merlons(m, w, 9 if k % 2 == 0 else 7)
            with m.use('plaster', .1, dens=.5): m.quad((-.26, .25, .21), (.26, .25, .21), (.26, .25, -.21), (-.26, .25, -.21))
            with m.at(0, .25):
                with m.use('zellige2'): m.lathe([(.148, 0), (.148, .045)], 24)
                with m.at(0, .046): dome(m, .142, .185, 12, tip=.62)
        with m.at(.32, -.012, -.15, k=.205), m.fine(.9): minaret(m)
def base(m):
    n = 56; C = [(math.sin(2*pi*i/n), math.cos(2*pi*i/n)) for i in range(n)]
    with m.use('pave', dens=.5): [m.chart([(C[(g+i) % n][0]*r, -.022, C[(g+i) % n][1]*r) for i in range(8) for r in (2.02, 1.16)], [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(7)], [(i*.22, v) for i in range(8) for v in (0, .86)], True) for g in range(0, n, 7)]
    with m.use('white', dens=.7): m.lathe([(2.092, -.100), (2.108, -.094), (2.110, -.024), (2.102, -.012), (2.000, -.012), (1.992, -.024)], n, cuts=7)
    with m.use('zellige3'): m.lathe([(2.080, -.270), (2.080, -.100)], n, cuts=7)
    with m.use('white', dens=.6): m.lathe([(2.330, -.300), (2.350, -.290), (2.350, -.250), (2.340, -.238), (2.070, -.238)], n, cuts=7)
    with m.use('rampart', dens=.7): m.lathe([(2.33, -.62), (2.320, -.290)], n, cuts=7)
    m.again([(math.sin(i/12*2*pi+.13)*2.21, -.238, math.cos(i/12*2*pi+.13)*2.21, i/12*2*pi+.13) for i in range(12)], lambda: lantern(m, .92, 5))
def home(m, kind):
    """one unit wide, front on z = 0; windows carry the numbers 0 .. 5, the lamp on the roof 6"""
    D, H = .92, .92 if kind == 1 else .98; W_ = [(x, y, .17, .20) for y in (.60, .34) for x in (-.27, 0, .27)]
    carved(m, 1.0, H, [*W_, (0, .004, .25, .29)], wall=('taqa', 0), deep=.055, ring=(.022, .012), inner=('plaster', .1), every=2, dens=1.1)
    for i, (x, y, w, h) in enumerate(W_):
        with m.at(x, y, -.050), m.use('glow', glow=i): m.quad((-w/2-.01, 0, 0), (w/2+.01, 0, 0), (w/2+.01, h+.01, 0), (-w/2-.01, h+.01, 0), uv=[(-.5, 0), (.5, 0), (.5, 1), (-.5, 1)])
        with m.at(x, y-.018, .016), m.use('white', dens=.7): m.box(w+.07, .020, .050, faces='flrtu', b=.004)
    with m.at(0, .002, -.050), m.use('bab', dens=1.2): opening(m, kind, DU, .25*1.02/(DU*.86), [(.06, 0), (.94, 0), (.94, 1.05), (.06, 1.05)])
    with m.at(0, 0, .055), m.use('white', dens=.7): m.box(.40, .020, .11, faces='flrt', b=.005)
    with m.use('zellige2'): m.rect(-.5, .012, -.175, .118, .005); m.rect(.175, .012, .5, .118, .005)
    band(m, -.5, .5, H-.115, H-.055, .006, 'zellige2')
    for s in (1, -1):
        with m.at(s*.5, 0, -D/2, s*pi/2):
            with m.use('taqa', dens=.65): m.rect(-D/2, 0, D/2, H)
            with m.use('gebs', dens=.7): m.rect(-.20, .36, .20, .72, .004)
            with m.use('white', dens=.6): [m.rect(a, b, c, d, .010) for a, b, c, d in ((-.225, .335, .225, .36), (-.225, .72, .225, .745), (-.225, .36, -.20, .72), (.20, .36, .225, .72))]
            with m.fine(.7): band(m, -D/2, D/2, H-.115, H-.055, .006, 'zellige2')
    with m.at(0, 0, -D, pi), m.use('taqa', dens=.5): m.rect(-.5, 0, .5, H)
    if kind == 1:
        with m.at(0, H, -D/2):
            with m.use('wood', dens=.7): m.box(1.12, .022, D+.14, faces='fblru')
            with m.at(0, .020): m.hip(1.16, D+.18, .28, .42, pitch=.062, long=.12, seg=3, seed=4)
    else:
        with m.at(0, H, -D/2):
            with m.use('taqa', dens=.35): m.quad((-.5, .004, D/2), (.5, .004, D/2), (.5, .004, -D/2), (-.5, .004, -D/2))
        for w, x, z, r, n in ((1.0, 0, -.024, 0, 6), (D-.10, .476, -D/2, pi/2, 5), (D-.10, -.476, -D/2, -pi/2, 5), (1.0, 0, -D+.024, pi, 6)):
            with m.at(x, H, z, r): merlons(m, w, n)
        if kind == 2:
            with m.at(0, H, -D*.52):
                with m.use('taqa', dens=.7): m.box(.56, .105, .56, faces='flrbt')
                with m.at(0, .105): dome(m, .245, .30, 12, tip=.12)
        else:
            with m.at(.18, H, -D*.62):
                with m.use('taqa', dens=.6): m.box(.36, .16, .34, faces='flrb')
                with m.at(0, .16): m.hip(.44, .42, .13, 0, pitch=.055, long=.10, seg=3, seed=8)
    with m.at(0 if kind != 0 else -.12, H+.02 if kind == 0 else H+.33 if kind == 1 else H+.415, -.28 if kind == 0 else -D/2):
        with m.use('glow', glow=6): m.lathe([(.002, .02), (.055, .05), (.075, .13), (.050, .20), (.002, .27)], 8)
def pot(m):
    with m.use('clay'): m.lathe([(.048, 0), (.076, .030), (.084, .085), (.066, .108), (.074, .122), (.060, .122)], 14)
    with m.use('sarw'): m.lathe([(.040, .110), (.092, .150), (.104, .200), (.086, .255), (.045, .290), (.002, .300)], 12, flute=lambda a, j: 1+.12*math.sin(a*4+j*2.1))
def jbel():
    m = Model(51)
    with m.part('land', 0, 0, 0): road(m); planting(m); summit(m); base(m)
    for k in range(3):
        with m.part(f'k{k}', (k+1)*STEP, 0, 0), m.fine(.62): home(m, k)
    with m.part('pot', 4*STEP, 0, 0), m.fine(.6): pot(m)
    return m
def mats():
    import forn as f
    B, T = base_mats(), street_mats(); M = {**T, **B}
    M.update({'pave': f.m_blocks('pave', 'sandstone_blocks_08', .55, (.60, .47, .31), deep=.007, gloss=.2), 'rampart': f.m_blocks('rampart', 'medieval_blocks_05', .42, (.56, .39, .24), deep=.018), 'zellige2': f.m_sheet('zellige2', 'zellige', .042), 'zellige3': f.m_sheet('zellige3', 'zellige', .080), 'frieze2': f.m_sheet('frieze2', 'frieze', .020), 'sarw': f.m_leafy('sarw'), 'clay': f.m_plain('clay', (.42, .19, .085)), 'taqa': f.m_plaster('taqa', 'rough_plaster_broken', (.80, .77, .72), (.62, .55, .47), .80, .012)}); return M
LAKE = [[(-6, -.45, 6), (6, -.45, 6), (6, -.45, -6), (-6, -.45, -6)]]+[[(i*STEP-1.4, -.002, 1.2), (i*STEP+1.4, -.002, 1.2), (i*STEP+1.4, -.002, -1.4), (i*STEP-1.4, -.002, -1.4)] for i in (1, 2, 3, 4)]
def homes_around():
    """the houses stand on the road: they shade it in the bake"""
    out = []
    for u in range(30):
        a = u*A; r = radius(u)-S*.46; c, s = math.cos(a), math.sin(a); P = lambda x, y, z: (c*x+s*(z+r), y+height(u), -s*x+c*(z+r)); w, d, h = S/2, S*.45, S
        for p in (((-w, 0, d), (w, 0, d), (w, h, d), (-w, h, d)), ((w, 0, d), (w, 0, -d), (w, h, -d), (w, h, d)), ((w, 0, -d), (-w, 0, -d), (-w, h, -d), (w, h, -d)), ((-w, 0, -d), (-w, 0, d), (-w, h, d), (-w, h, -d)), ((-w, h, d), (w, h, d), (w, h, -d), (-w, h, -d))): out.append([P(*q) for q in p])
    return out
if __name__ == '__main__':
    import forn as f
    M = jbel(); T_ = lambda t: sum(sum(len(a)-2 for a in c.f)*len(c.places) for c in M.charts if c.tag == t); print('triangles', M.size, {t: T_(t) for t in M.origin}); used = {c.mat for c in M.charts}; print(sorted(used)); pick = lambda: {k: v for k, v in mats().items() if k in used}
    if sys.argv[1] == 'look':
        for c in M.charts:
            if c.tag != 'land': k = ['k0', 'k1', 'k2', 'pot'].index(c.tag); o = np.array([(k-1.5)*1.25-(k+1)*STEP, 0, 0]); c.places = [((p+o)*.62+np.array([0, -.40, 3.1]), n, l) for p, n, l in c.places]
        f.look(sys.argv[2], M, pick, (.5, 3.0, 10.5), (0, .45, .4), (1500, 1200), 24, around=LAKE[:1]+homes_around(), spp=24)
    else: f.cook('jbel', M, pick, sys.argv[2], size=2048, light=1024, sun=((-.75, .5, .45), (.75, .5, .45), (0, .7, -.7)), around=LAKE+homes_around(), lightonly=sys.argv[1] == 'light')
