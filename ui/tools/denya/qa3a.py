# The hall the chandelier hangs in: twelve bays of lacquered star panels under carved arches, marble columns, a marble floor. Sizes match src/lib/three/salat/qa3a.ts.
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import band, shaft
N, AP = 12, 4.60; BW = 2*AP*math.tan(pi/N); TOP = 7.60  # bays, distance from the middle to a wall, width of a bay, height of the walls
SEEN = (0, 1, -1, 2, -2, 3, -3, 4, -4)
AW, AH, A0 = 1.66, 2.95, 1.62  # arch: width, height, foot
def column(m):
    """marble column with a gilt ring at its foot and under its capital"""
    with m.use('white'):
        m.box(.40, .13, .40, faces='fblrt', b=.014)
        with m.at(0, .13): m.lathe([(.180, 0), (.190, .018), (.184, .044), (.156, .058), (.150, .078), (.168, .100), (.160, .124), (.126, .136)], 28)
    with m.use('twist', dens=.9): m.lathe([(.116, .27), (.112, 3.55)], 28, cuts=2)
    with m.use('gold'):
        for y in (.262, 3.552): m.lathe([(.116, y), (.134, y+.010), (.138, y+.024), (.134, y+.038), (.114, y+.048)], 28)
    with m.at(0, 3.60), m.use('white'):
        m.lathe([(.112, 0), (.118, .07), (.140, .17), (.176, .27), (.200, .33), (.196, .35)], 32, flute=lambda a, j: 1+(.07*math.cos(8*a) if j in (2, 3, 4) else .03*math.cos(16*a) if j == 1 else 0)); m.lathe([(.120, .02), (.150, .06), (.172, .14), (.158, .15)], 32, flute=lambda a, j: 1+(.10*math.cos(8*a+pi) if j in (1, 2) else 0))
        with m.at(0, .35): m.box(.44, .075, .44, faces='fblrtu', b=.016)
def bay(m):
    w = BW
    with m.at(0, 0, -AP):
        # foot: marble, zellige, a line of merlons
        with m.use('white'): m.box(w, .16, .10, faces='ft', b=.016)
        with m.use('zellige', dens=.75): m.rect(-w/2, .16, w/2, 1.20, .010)
        with m.use('gold'): m.rect(-w/2, 1.196, w/2, 1.212, .018)
        with m.use('merlon', dens=.9): m.rect(-w/2, 1.212, w/2, 1.392, .012)
        with m.at(0, 1.392), m.use('white'): m.box(w, .066, .14, faces='ftu', b=.016)
        # lacquered panel in its recess
        A = arch(AW, AH, 1, 0, A0); deep = .17
        with m.use('stars', dens=1.05): m.plate(Polygon(arch(AW+.02, AH+.01, 2, 0, A0-.01)), -deep)
        with m.use('plaster'): m.rim(A, -deep, .022, inside=True)
        with m.at(0, A0-.002, -deep/2), m.use('white'): m.box(AW, .002, deep, faces='t')
        with m.use('white'), m.at(0, 1.458): m.box(AW+.30, .158, .075, faces='ftlr', b=.014)
        R = lambda k: [(x*(1+2*k/AW), A0+(y-A0)*(1+k/AH)) for x, y in A]
        with m.use('gold'): m.ribbon(A, R(.030), .022); m.rim(R(.030), .012, .022, inside=False)
        with m.use('dentil', dens=1.1): m.ribbon(R(.030), R(.115), .014)
        with m.use('gold'): m.ribbon(R(.115), R(.128), .020)
        # carved plaster field around the arch
        x1, y1 = w/2, 4.86; O = Polygon(R(.120)+[]); field = sbox(-x1, 1.458, x1, y1).difference(O).difference(sbox(-AW/2-.12, 1, AW/2+.12, A0))
        with m.use('sebka', dens=.95): m.plate(field, .008)
        # friezes and mouldings
        band(m, -w/2, w/2, 4.875, 5.155, .020, 'frieze', dens=1.)
        with m.use('white'), m.at(0, 5.175): m.chart([(s*(w/2+o*math.tan(pi/N)*-1), h, o) for o, h in ((.02, 0), (.05, .012), (.06, .036), (.10, .060), (.155, .078), (.170, .104), (.160, .124), (.02, .140)) for s in (-1, 1)], [[2*i, 2*i+1, 2*i+3, 2*i+2] for i in range(7)], [(s*w/2, j*.045) for j in range(8) for s in (-1, 1)], False)
        # upper wall: polished emerald in a gilt line
        with m.use('tadelakt', dens=.42): m.rect(-w/2, 5.315, w/2, 7.02, 0)
        a, b, c, d = -w/2+.26, 5.56, w/2-.26, 6.78; T = .016
        with m.use('gold'), m.at(0, 0, .006): m.plate(sbox(a, b, c, d).difference(sbox(a+T, b+T, c-T, d-T)))
        with m.use('gold'), m.at(0, 0, .006): m.plate(sbox(a+.05, b+.05, c-.05, d-.05).difference(sbox(a+.056, b+.056, c-.056, d-.056)))
        band(m, -w/2, w/2, 7.035, 7.325, .020, 'frieze', dens=.7)
        with m.use('white', dens=.7), m.at(0, 7.34): m.chart([(s*(w/2-o*math.tan(pi/N)), h, o) for o, h in ((.02, 0), (.08, .02), (.11, .06), (.20, .10), (.30, .13), (.33, .18), (.30, .22)) for s in (-1, 1)], [[2*i, 2*i+1, 2*i+3, 2*i+2] for i in range(6)], [(s*w/2, j*.06) for j in range(7) for s in (-1, 1)], False)
def corner(m):
    r = AP/math.cos(pi/N)
    with m.at(0, 0, -r+.235): column(m)
    # pier behind the column, up to the cornice
    with m.at(0, 4.02, -r+.235), m.use('sebka', dens=.8): m.box(.34, .84, .36, faces='flr')
def floor_(m):
    ring = lambda a, b, n=72, c=6: m.lathe([(b, 0), (a, 0)], n, cuts=c, smooth=False)
    with m.use('marble', dens=.52): ring(1.55, AP/math.cos(pi/N), 72, 6)
    with m.use('gold'): ring(1.535, 1.55); ring(1.235, 1.25)
    with m.use('dado', dens=.8): ring(1.25, 1.535)
    with m.use('marble2', dens=.5): ring(.02, 1.235, 72, 4)
def dome(m):
    r = AP/math.cos(pi/N); P = [(r*math.cos(a)+.0, 7.56+3.3*math.sin(a)) for a in np.linspace(0, pi/2-.02, 11)]
    with m.use('tadelakt', dens=.16): m.lathe(P[::-1], 48, cuts=8)
    q = P[:-1]
    def rib():
        with m.use('gold', dens=.4): m.chart([(s*.030, y, x-.03) for x, y in q for s in (-1, 1)], [[2*i+1, 2*i, 2*i+2, 2*i+3] for i in range(len(q)-1)], [(s*.03, i*.5) for i in range(len(q)) for s in (-1, 1)], False)
    m.again([(0, 0, 0, 2*pi*(i+.5)/N) for i in range(N)], rib)
def hall(bake=False):
    m = Model(3)
    m.again([(0, 0, 0, 2*pi*i/N) for i in SEEN], lambda: bay(m)); m.again([(0, 0, 0, 2*pi*(i+.5)/N) for i in (0, -1, 1, -2, 2, -3, 3, -4)], lambda: corner(m)); floor_(m); dome(m)
    with m.part('lampes'), m.at(0, 3.15), m.use('glow', glow=1): m.ball(.50, 14, 8)
    return m
def mats():
    import forn as f
    from som3a import mats as base
    b = base(); return {'plaster': f.m_plaster(a=(.84, .74, .56), b=(.74, .60, .40), deep=.003, streak=.0, dirt=.7), 'white': f.m_white(), 'twist': f.m_twist(girth=2*pi*.114, strands=10, pitch=.9), 'gold': f.m_gold(), 'stars': f.m_sheet('stars', 'stars', .2075*.5, None, .8, dirt=.62), 'zellige': f.m_sheet('zellige', 'zellige', .260/2), 'merlon': f.m_sheet('merlon', 'merlon', .180), 'dentil': f.m_sheet('dentil', 'gebs', .0425), 'sebka': f.m_sheet('sebka', 'sebka', .1535, (1.12, 1.10, 1.02), dirt=.7), 'frieze': f.m_sheet('frieze', 'frieze', .280, dirt=.7), 'tadelakt': f.m_tadelakt(), 'dado': f.m_sheet('dado', 'dado', .0712), 'marble': f.m_marble('marble'), 'marble2': f.m_marble('marble2', (.012, .105, .070), (.025, .190, .120), .035)}
if __name__ == '__main__':
    import forn as f
    M = hall(); print('triangles', M.size)
    if sys.argv[1] == 'look': f.look(sys.argv[2], M, mats, (0, 2.9, 11.2), (0, 3.25, 0), (760, 1500), 34, spp=16, sun=(-.35, .5, .9), world=.9)
    elif sys.argv[1] == 'wide': f.look(sys.argv[2], M, mats, (0, 2.9, 9.0), (0, 3.0, 0), (1500, 940), 34, spp=16, sun=(-.35, .5, .9), world=.9)
    else: f.cook('qa3a', M, mats, sys.argv[2], size=2048, light=1024, spp=(10, 6, 96), q=(60, 60, 68))
