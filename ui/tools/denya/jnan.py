# The garden around the house of the Nawafil page: stone quay on arches, two pools, arcade with lamps, two pavilions, minaret. Sizes match src/lib/three/denya/bni.ts (Q, QX, QF, QB, POOL).
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import band, bracket, carved, dome, finial, lantern, merlon, shaft, mats as base_mats
from jami3 import flat, floor, hanging, prism
Q, QX, QF, QB, POOL, W0, BACK, SEG = -.30, 4.35, .34, -3.02, (2.74, -.82), -.80, -3.60, 3
L = QX-1.13; MID = 1.13+L/2; both = lambda x, y, z, ry=0: [(x, y, z, ry), (-x, y, z, -ry)]
def quay(m):
    def ground():
        with m.use('pave', dens=.55): floor(m, -L/2, -.29, L/2, QF); floor(m, -L/2, -1.35, -.91, -.29); floor(m, .91, -1.35, L/2, -.29); floor(m, -L/2, BACK, 0, -1.35); floor(m, 0, BACK, L/2, -1.35)
    m.again(both(MID, Q, 0), ground)
    with m.use('pave', dens=.35): floor(m, -1.13, BACK, 1.13, -1.10, Q)
    g = L/3
    def arches():
        carved(m, g, .50, [(s*g/4, .02, .30, .36) for s in (-1, 1)], wall=('rampart', 0), back=8, deep=.12, every=2, ring=(.030, .014)); band(m, -g/2, g/2, .418, .470, .006, 'zellige2')
    m.again([p for i in (1, 2, 0) for p in ((1.13+g*(i+.5), W0, QF), (-1.13-g*(i+.5), W0, QF))], arches)
    d = QF-BACK
    def side():
        with m.use('rampart', dens=.5): m.rect(-d/2, 0, 0, .5); m.rect(0, 0, d/2, .5)
        with m.use('white', dens=.7), m.at(0, .472, -.035): m.box(d, .036, .10, faces='fbt', b=.008)
    m.again(both(QX, W0, (QF+BACK)/2, pi/2), side)
    with m.use('white'): m.again([p for i in (1, 2, 0) for p in ((1.13+g*(i+.5), Q-.028, QF-.028), (-1.13-g*(i+.5), Q-.028, QF-.028))], lambda: m.box(g, .036, .105, faces='fbtu', b=.008))
    xs = [1.36+.235+i*.555+(.18 if i > 1 else 0) for i in range(5)]; spots = [(s*xs[i], Q+.008, QF-.030) for i in (4, 0, 1, 2, 3) for s in (1, -1)]
    def rail():
        with m.at(0, .012), m.use('gebs2'):
            for a in (0, pi):
                with m.at(ry=a): m.rect(-.225, 0, .225, .115, .011)
        with m.use('white'): m.box(.46, .014, .038, faces='fbt')
        with m.at(0, .126), m.use('white'): m.box(.48, .020, .054, faces='fbtu', b=.006)
        for s in (-1, 1):
            with m.at(s*.238), m.use('white'):
                m.box(.042, .165, .042, faces='fblr')
                with m.at(0, .165): m.box(.056, .011, .056, b=.004)
            with m.at(s*.238, .176), m.use('brass'): m.ball(.016, 8, 5)
    m.again(spots, rail)
    def stairs():
        for i in range(4):
            with m.at(0, W0, .046+i*.09):
                h = .376-i*.10
                with m.use('zellige2'): m.box(.34, h, .092, faces='flr')
                with m.at(0, h, .006), m.use('white'): m.box(.37, .024, .104, faces='flrt', b=.006)
    m.again(both(1.36+.235+2*.555-.187, 0, QF), stairs)
    m.again(both(1.27, Q, .20)+both(4.22, Q, .20)+both(1.62, Q, -1.50)+both(3.52, Q, -1.50), lambda: lantern(m, 1.35, 10))
def pool(m):
    w, d = 1.72, .96
    with m.use('zellige2', dens=.7): floor(m, -w/2, -d/2, w/2, d/2, -.10); [m.quad(*q) for q in (((-w/2, -.10, -d/2), (w/2, -.10, -d/2), (w/2, .03, -d/2), (-w/2, .03, -d/2)), ((-w/2, -.10, d/2), (-w/2, -.10, -d/2), (-w/2, .03, -d/2), (-w/2, .03, d/2)), ((w/2, -.10, -d/2), (w/2, -.10, d/2), (w/2, .03, d/2), (w/2, .03, -d/2)))]
    with m.use('white'):
        for z in (1, -1):
            with m.at(0, 0, z*(d/2+.045)): m.box(w+.18, .042, .09, faces='fblrt', b=.008)
        for x in (1, -1):
            with m.at(x*(w/2+.045)): m.box(.09, .042, d, faces='lrt', b=.008)
    with m.use('water'): floor(m, -w/2, -d/2, w/2, d/2, .018)
    with m.at(0, -.02):
        with m.use('white'): m.lathe([(.085, 0), (.085, .055), (.060, .070), (.030, .095), (.026, .150), (.030, .205), (.062, .235), (.150, .275), (.172, .300), (.176, .310), (.168, .316), (.155, .308), (.10, .290)], 24)
        with m.use('water'): m.lathe([(.158, .304), (.001, .306)], 20)
def gallery(m):
    B = .66
    def bay():
        carved(m, B, 1.0, [(0, 0, .46, .80)], wall=('plaster', .12), frame=(-.300, .43, .300, .868), panel='sebka', deep=.085, ring=(.026, .014)); band(m, -B/2, B/2, .884, .960, .008, 'frieze')
        with m.at(-B/2, 0, .010): shaft(m, .030, .46, 12)
        m.tiles(B, .40, .225, z=.125, y=.990, pitch=.060, long=.12, seg=SEG, seed=4); m.crest((-B/2, 1.232, -.275), (B/2, 1.232, -.275), r=.032)
        with m.at(0, 0, -.60), m.at(ry=pi): m.tiles(B, .325, .225, z=.0, y=.990, pitch=.060, long=.12, seg=SEG, seed=5)
        with m.use('wood', dens=.6): m.rect(-B/2, .965, B/2, .993, .122); m.quad((-B/2, .965, 0), (B/2, .965, 0), (B/2, .965, .122), (-B/2, .965, .122)); m.quad((-B/2, .985, -.60), (B/2, .985, -.60), (B/2, .985, -.085), (-B/2, .985, -.085), dens=.6)
        with m.at(0, 0, -.60):
            band(m, -B/2, B/2, 0, .34, 0, 'dado', dens=.6)
            with m.use('plaster', .1, dens=.45): m.rect(-B/2, .34, B/2, 1.0)
        with m.at(0, .60, -.30): hanging(m, 1.15)
    m.again([(i*B, Q, QB) for i in [4, -4, 5, -5, 3, -3, 2, -2, 6, -6, 1, -1, 0]], bay)
def pavilion(m):
    A = .98
    with m.use('white'): m.box(A+.26, .036, A+.26, faces='fblrt', b=.008)
    with m.at(0, .036), m.use('white'): m.box(A+.12, .034, A+.12, faces='fblrt', b=.008)
    with m.at(0, .07):
        with m.use('dado', dens=.6): floor(m, -A/2+.04, -A/2+.04, A/2-.04, A/2-.04, .002)
        def one():
            with m.at(0, 0, A/2): carved(m, A, 1.14, [(0, 0, .62, .90)], wall=('plaster', .08), frame=(-.415, .47, .415, 1.000), panel='gebs', deep=.075, ring=(.036, .018)); band(m, -A/2, A/2, 1.028, 1.108, .008, 'frieze')
            with m.at(A/2, 0, A/2): shaft(m, .044, 1.14, 16)
            with m.at(0, 0, A/2+.02), m.use('wood'): m.again([((j-3)*.15, 1.072, .05) for j in (3, 0, 1, 2, 4, 5, 6)], lambda: bracket(m))
        m.again([(0, 0, 0, k*pi/2) for k in (0, 3, 1, 2)], one)
        with m.at(0, 1.140):
            with m.use('wood'): m.box(A+.34, .028, A+.34, faces='fblru')
            with m.use('brass'): m.sweep([(.001, .004), (.005, .010), (.005, .022)], A/2+.17, A/2+.17)
            with m.at(0, .026): m.hip(A+.40, A+.40, .56, 0, pitch=.062, long=.12, seg=SEG, seed=11)
            with m.at(0, .575), m.use('brass'): finial(m, .85)
        with m.at(0, .70): hanging(m, 2.0)
def minaret(m):
    """far behind the house"""
    w, h, x = .92, 3.42, .46
    with m.use('rampart', dens=.3), m.at(0, -.55): m.box(1.2, .60, 1.2, faces='flrt')
    def face():
        with m.at(0, 0, x):
            with m.at(0, .02): carved(m, w, 1.72, [(0, .12, .27, .52), (0, .86, .24, .48)], wall=('plaster', .22), frame=(-.24, .06, .24, 1.62), panel='gebs', back=6, deep=.06, every=2, ring=(.024, .012), dens=.75)
            with m.use('plaster', .14, dens=.7): m.rect(-x, 1.74, x, 1.80); m.rect(-x, 1.80, -.38, 2.90); m.rect(.38, 1.80, x, 2.90)
            with m.use('sebka', dens=.8): m.rect(-.38, 1.80, .38, 2.90, -.012)
            with m.use('white', dens=.7): [m.rim([a, b], -.012, .006, smooth=False, inside=True) for a, b in (((-.38, 2.90), (.38, 2.90)), ((-.38, 1.80), (-.38, 2.90)), ((.38, 2.90), (.38, 1.80)))]
            with m.fine(.8): band(m, -x, x, 2.90, 2.98, .008, 'frieze2'); band(m, -x, x, 2.98, 3.32, .006, 'zellige2')
            with m.use('plaster', .1, dens=.6): m.rect(-x, 3.32, x, h)
        with m.at(0, h, x-.05): m.again([((j-2)*.185, 0, 0) for j in (2, 0, 1, 3, 4)], lambda: merlon(m, 1.0))
    m.again([(0, 0, 0, k*pi/2) for k in (0, 1, 3, 2)], face)
    with m.use('white'), m.at(0, h-.10): m.sweep([(0, 0), (.02, .010), (.034, .030), (.034, .046), (0, .052)], x, x)
    with m.use('dado', dens=.3): floor(m, -x, -x, x, x, h-.005)
    with m.at(0, h-.02):
        s = .50
        def up():
            with m.at(0, 0, s/2): carved(m, s, .74, [(0, .10, .24, .44)], wall=('plaster', .06), frame=(-.19, .06, .19, .62), panel='gebs2', back=6, deep=.05, every=2, ring=(.022, .011), dens=.8); band(m, -s/2, s/2, .650, .710, .008, 'zellige2')
        m.again([(0, 0, 0, k*pi/2) for k in (0, 1, 3, 2)], up)
        with m.use('white'), m.at(0, .74): m.sweep([(-.02, 0), (.016, 0), (.036, .018), (.036, .030), (-.05, .034)], s/2, s/2)
        with m.at(0, .77): dome(m, .215, .30, 12)
def garden():
    m = Model(8); quay(m); m.again(both(POOL[0], Q, POOL[1]), lambda: pool(m)); gallery(m); m.again(both(3.62, Q, -2.06), lambda: pavilion(m))
    with m.at(-1.34, Q-.05, -4.35), m.fine(.72): minaret(m)
    return m
def mats():
    import forn as f
    M = base_mats(); M.update({'pave': f.m_blocks('pave', 'sandstone_blocks_08', .85, (.60, .47, .31), deep=.008, gloss=.25), 'rampart': f.m_blocks('rampart', 'medieval_blocks_05', .60, (.56, .39, .24), deep=.024), 'frieze2': f.m_sheet('frieze2', 'frieze', .100), 'zellige2': f.m_sheet('zellige2', 'zellige', .070)}); return M
LAKE = [[(-9, -.72, 6), (9, -.72, 6), (9, -.72, -9), (-9, -.72, -9)]]; HOUSE = [[(a, -.4, b), (c, -.4, d), (c, 1.9, d), (a, 1.9, b)] for a, b, c, d in ((-1.06, 0, 1.06, 0), (1.06, 0, 1.06, -1.1), (1.06, -1.1, -1.06, -1.1), (-1.06, -1.1, -1.06, 0))]
if __name__ == '__main__':
    import forn as f
    M = garden(); print('triangles', M.size)
    from collections import Counter; print(Counter({k: sum(sum(len(q)-2 for q in c.f)*len(c.places) for c in M.charts if c.mat == k) for k in {c.mat for c in M.charts}}))
    if sys.argv[1] == 'look': f.look(sys.argv[2], M, mats, (1.2, 2.6, 8.4), (0, .75, -1.6), (1500, 900), 44, around=LAKE+HOUSE, spp=16)
    elif sys.argv[1] == 'side': f.look(sys.argv[2], M, mats, (5.6, 1.7, 3.2), (2.6, .2, -1.4), (1200, 900), 42, around=LAKE+HOUSE, spp=16)
    else: f.cook('jnan', M, mats, sys.argv[2], sun=((-.75, .5, .45), (0, .8, .6), (.75, .5, .45)), around=LAKE+HOUSE, lightonly=sys.argv[1] == 'light')
