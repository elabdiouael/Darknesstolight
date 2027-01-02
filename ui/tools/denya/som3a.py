# The minaret of the Salat page: 5 floors, one per prayer. Sizes match src/lib/three/salat/mdina.ts (shutters, rooms and time boards are drawn by the page).
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
TX, TF, T0, WW, WH, WX, WY, BY = .66, .66, .22, .250, .350, .390, .262, .128; TT = T0+5*TF; LY = TT+.20; BOARD = (1.72, .262, TX+.082)
def poly(p): return Polygon(p)
def shaft(m, r, h, n=12, mat='white', twist=0):
    """column: foot, round shaft, capital with leaves"""
    with m.use(mat):
        m.box(r*3.1, r*.7, r*3.1, faces='fblrt', b=r*.12)
        m.lathe([(r*1.42, r*.7), (r*1.5, r*1.0), (r*1.36, r*1.35), (r*1.1, r*1.5), (r*1.18, r*1.75), (r, r*2.1)], n)
        m.lathe([(r, r*2.1), (r*.93, h-r*3.4)], n)
        m.lathe([(r*.93, h-r*3.4), (r*1.12, h-r*3.2), (r*.98, h-r*3.0), (r*1.10, h-r*2.3), (r*1.42, h-r*1.3), (r*1.62, h-r*.8)], n, flute=lambda a, j: 1+.10*(j/5)*math.cos(4*a))
        with m.at(0, h-r*.8, 0): m.box(r*3.5, r*.8, r*3.5, faces='fblru')
def carved(m, w, h, holes, wall=('plaster', .1), frame=None, panel='gebs', deep=.12, sunk=.014, ring=(.026, .014), back=None, every=1, step=None, dens=1., inner=('plaster', .16), proud=.012):
    """wall with horseshoe arches: sunk carved panel in a raised frame, a ring of stones round every arch, deep reveals. holes: (x, y, w, h)"""
    outer = sbox(-w/2, 0, w/2, h); A = [(arch(q[2], q[3], every, q[0], q[1]), arch(q[2]+2*ring[0], q[3]+ring[1]+ring[0]*.4, every, q[0], q[1])) for q in holes]; big = [Polygon(b+[(b[-1][0], -1), (b[0][0], -1)]) if holes[i][1] < 1e-6 else Polygon(b) for i, (a, b) in enumerate(A)]
    with m.fine(dens):
        if frame:
            F = sbox(*frame); t = .014
            x0, y0, x1, y1 = frame; cut = unary_union(big)
            with m.use(*wall):
                for q in (sbox(-w/2, 0, x0, h), sbox(x1, 0, w/2, h), sbox(x0, y1, x1, h), sbox(x0, 0, x1, y0)): m.plate(q.difference(cut)) if q.area > 1e-6 else None
            with m.use(panel): m.plate(F.buffer(-t, join_style=2).difference(unary_union(big)), -sunk)
            with m.use('white'):
                [m.plate(q.difference(cut), proud) for q in (sbox(x0, y0, x0+t, y1), sbox(x1-t, y0, x1, y1), sbox(x0+t, y1-t, x1-t, y1), sbox(x0+t, y0, x1-t, y0+t))]
                x0, y0, x1, y1 = frame
                for (a, b, z0, inn) in (((x0, y1), (x1, y1), 0, 0), ((x0, y0), (x0, y1), 0, 0), ((x1, y1), (x1, y0), 0, 0)): m.rim([a, b], 0, proud, smooth=False, inside=False)
                x0, y0, x1, y1 = x0+t, y0+t, x1-t, y1-t
                for a, b in (((x0, y1), (x1, y1)), ((x0, y0), (x0, y1)), ((x1, y1), (x1, y0))): m.rim([a, b], -sunk, proud, smooth=False, inside=True)
        else:
            with m.use(*wall): m.plate(outer.difference(unary_union(big)))
        for (x, y, aw, ah), (a, b) in zip(holes, A):
            z0 = -sunk if frame else 0
            with m.use('voussoir'): m.ribbon(a, b, .006)
            with m.use('white'): m.rim(b, z0, .006, inside=False)
            with m.use(*inner): m.rim(a, -deep, .006, inside=True); m.rim([a[-1], a[0]], -deep, .006, smooth=False, inside=True)
    for i, q in enumerate(holes):
        lit = back[i] if isinstance(back, (list, tuple)) else back
        if lit is not None:
            with m.use('glow', glow=lit): m.plate(Polygon(arch(q[2]*1.02, q[3]*1.01, 2, q[0], q[1])), -deep+.004)
        if step:
            with m.use('white'), m.at(q[0], q[1]-step[0], step[1]/2-.004): m.box(q[2]+.05, step[0], step[1], faces='flrt', b=.004)
def band(m, x0, x1, y0, y1, z, mat, ribs=True, **k):
    with m.use(mat, **k): m.rect(x0, y0, x1, y1, z)
    if ribs:
        with m.use('brass'):
            for y, a in ((y0-.007, .008), (y1-.001, .008)): m.quad((x0, y, z+.004), (x1, y, z+.004), (x1, y+a, z+.004), (x0, y+a, z+.004)); m.quad((x0, y+a, z+.004), (x1, y+a, z+.004), (x1, y+a, z), (x0, y+a, z)); m.quad((x0, y, z), (x1, y, z), (x1, y, z+.004), (x0, y, z+.004))
def merlon(m, k=1.):
    """stepped merlon, rounded"""
    P = [(-.066, 0), (.066, 0), (.066, .040), (.044, .040), (.044, .072), (.022, .072), (.022, .098), (-.022, .098), (-.022, .072), (-.044, .072), (-.044, .040), (-.066, .040)]; P = [(x*k, y*k) for x, y in P]; t = .024*k
    with m.use('plaster', .02):
        q = Polygon(P); m.plate(q, t)
        with m.at(ry=pi): m.plate(q, t)
        for a, b in zip(P[1:], P[2:]+P[:1]): m.rim([a, b], -t, t, smooth=False, inside=True) if a != P[0] else None
def lantern(m, k, lit=11):
    """brass lamp on a stone post"""
    with m.use('white'): m.box(.105*k, .020*k, .105*k, b=.004*k)
    with m.use('stone'), m.at(0, .020*k): m.box(.078*k, .085*k, .078*k, faces='fblr')
    with m.use('white'), m.at(0, .105*k): m.box(.110*k, .018*k, .110*k, b=.005*k)
    with m.at(0, .123*k):
        with m.use('glow', glow=lit): m.lathe([(.034*k, .012*k), (.047*k, .060*k), (.040*k, .118*k)], 6, a0=pi/6, a1=pi/6+2*pi, smooth=False)
        with m.use('brass'):
            m.lathe([(.040*k, 0), (.050*k, .004*k), (.050*k, .012*k), (.036*k, .016*k)], 12)
            for i in range(6):
                a = pi/6+i*pi/3
                with m.at(ry=a): m.quad((-.0035*k, .012*k, .037*k), (.0035*k, .012*k, .037*k), (.0035*k, .060*k, .0505*k), (-.0035*k, .060*k, .0505*k)); m.quad((-.0035*k, .060*k, .0505*k), (.0035*k, .060*k, .0505*k), (.0035*k, .118*k, .0430*k), (-.0035*k, .118*k, .0430*k))
            m.lathe([(.040*k, .116*k), (.060*k, .114*k), (.058*k, .124*k), (.034*k, .150*k), (.018*k, .172*k), (.006*k, .180*k), (.013*k, .190*k), (.010*k, .200*k), (.001*k, .222*k)], 12)

def shutter(m, w, h, mat='mesh2', t=.011):
    """half of an arched leaf, hinge at x = 0"""
    A = arch(w, h, 1); half = [(x+w/2, y) for x, y in A if x <= 1e-6]; P = half+[(w/2, 0)]; q = Polygon(P).buffer(0); f = .0125
    inner = q.buffer(-f, join_style=2); inner = max(inner.geoms, key=lambda g: g.area) if hasattr(inner, 'geoms') else inner
    with m.use('paint', dens=1.25): m.plate(q.difference(inner), t); m.rim(P+[P[0]], 0, t, smooth=False, inside=False)
    with m.use(mat, dens=1.25): m.plate(inner, t-.0035)
    with m.use('paint'): m.rim(list(inner.exterior.coords)[::1 if not inner.exterior.is_ccw else -1], t-.0035, t, smooth=False, inside=True)
    with m.at(w/2, 0, 0, ry=pi), m.use('paint', dens=1.0): R = Polygon([(w/2-x, y) for x, y in q.exterior.coords]); m.plate(R, 0)
def tower(moving=True):
    m = Model(3); X, W = TX, 2*TX
    # ---- foot: three marble steps, mosaic, brass
    with m.use('white'):
        m.box(W+.34, .040, W+.34, faces='fblrt', b=.008, hole=(X+.10, X+.10))
        with m.at(0, .040): m.box(W+.22, .036, W+.22, faces='fblrt', b=.008, hole=(X+.04, X+.04))
        with m.at(0, .076): m.box(W+.10, .030, W+.10, faces='fblrt', b=.008, hole=(X, X))
    m.again([(0, 0, 0, k*pi/2) for k in range(4)], lambda: foot(m))
    # ---- five floors
    for i in range(5):
        with m.at(0, T0+i*TF): front(m, i)
        with m.at(0, T0+i*TF): m.again([(0, 0, 0, k*pi/2) for k in (1, 3, 2)], lambda: side(m, i))
    # corner columns: twisted shafts between brass rings
    spots = [(a*X, T0+i*TF, b*X, r) for i in range(5) for a, b, r in ((1, 1, 0), (-1, 1, -pi/2), (1, -1, pi/2), (-1, -1, pi))]
    def col():
        with m.use('twist', dens=.8): m.lathe([(.061, 0), (.061, TF)], 16)
        with m.use('brass'): m.lathe([(.060, -.016), (.072, -.010), (.066, 0), (.074, .012), (.060, .020)], 14)
    m.again(spots, col)
    crown(m); top(m)
    if moving:
        with m.part('leaf', 0, 8, 0): shutter(m, WW, WH)  # half of a window shutter, moved by the page
    return m
def foot(m):
    with m.at(0, 0, TX+.012): band(m, -TX-.012, TX+.012, .106, T0-.018, 0, 'zellige2')
def front(m, i):
    X = TX
    with m.at(0, 0, X):
        carved(m, 2*X, TF, [(s*WX, WY, WW, WH) for s in (-1, 0, 1)], wall=('plaster', .10), frame=(-X+.072, WY-.030, X-.072, TF-.022), panel='sebka' if i % 2 else 'gebs', every=1, inner=('plaster', .05))
        with m.at(0, WY-.018, .010), m.use('white'): m.box(2*X-.10, .018, .060, faces='flrtu', b=.004)
        m.again([(s*WX, WY, .014) for s in (-.5, .5, -1.5, 1.5)], lambda: shaft(m, .0120, .222, 10))
        band(m, -X, X, TF-.018, TF+.028, .012, 'zellige')
def side(m, i):
    X = TX
    with m.at(0, 0, X):
        carved(m, 2*X, TF, [(s*.30, .112, .32, .42) for s in (-1, 1)], wall=('plaster', .14), frame=(-X+.072, .080, X-.072, TF-.022), panel='sebka' if i % 2 == 0 else 'gebs', every=2, back=i+1, deep=.075, dens=.62)
        with m.at(0, .094, .010), m.use('white'): m.box(2*X-.10, .018, .060, faces='flrtu', b=.004)
        m.again([(s*.30, .112, .014) for s in (0, -1.78, 1.78)], lambda: shaft(m, .0140, .250, 10))
        with m.fine(.62): band(m, -X, X, TF-.018, TF+.028, .012, 'zellige')
def crown(m):
    X = TX
    with m.at(0, TT):
        def face():
            with m.at(0, 0, X): band(m, -X, X, .037, .104, .008, 'gebs')
            o = X+.128
            with m.use('white'), m.at(X, -.004, X-.0): m.box(.150, .116, .150, faces='fr')
            with m.use('cedar'): m.quad((-o, .112, X), (o, .112, X), (o, .112, o), (-o, .112, o)[:3], uv=[(-o, 0), (o, 0), (o, .128), (-o, .128)])
            n = 15
            with m.use('wood'): m.again([((j-(n-1)/2)*.088, .062, X+.052) for j in sorted(range(n), key=lambda j: abs(j-(n-1)/2))], lambda: bracket(m))
            with m.use('wood'), m.at(0, 0, o): m.rect(-o, .106, o, .134)
            with m.use('brass'), m.at(0, 0, o+.003): m.rect(-o-.003, .103, o+.003, .110)
        m.again([(0, 0, 0, k*pi/2) for k in range(4)], face); o = X+.140
        for k in range(4):
            with m.at(ry=k*pi/2): m.tiles(2*o, o-X+.02, .088, z=o, y=.130, hip=(o-X+.02, o-X+.02), pitch=.041, long=.090, seg=5, seed=5+k)
        with m.use('plaster', .06):
            for k in range(4):
                with m.at(ry=k*pi/2): m.rect(-X, .15, X, LY-TT+.030, X); m.quad((X-.05, LY-TT+.030, X-.05), (-X+.05, LY-TT+.030, X-.05), (-X+.05, LY-TT, X-.05), (X-.05, LY-TT, X-.05), dens=.5); m.quad((-X, LY-TT+.030, X), (X, LY-TT+.030, X), (X-.05, LY-TT+.030, X-.05), (-X+.05, LY-TT+.030, X-.05))
        with m.use('dado'), m.at(0, LY-TT, 0): i = X-.05; m.quad((-i, 0, i), (i, 0, i), (i, 0, -i), (-i, 0, -i), dens=.45)
        m.again([(math.cos(g)*x+math.sin(g)*(X-.025), LY-TT+.030, -math.sin(g)*x+math.cos(g)*(X-.025), g) for g in (0, pi/2, pi, -pi/2) for x in [((j+3) % 7-3)*.196 for j in range(7)]], lambda: merlon(m, 1.0))
def bracket(m):
    """carved beam end"""
    P = [(-.052, .044), (-.052, -.012), (-.020, -.006), (.010, .010), (.034, .020), (.052, .036), (.052, .044)]
    with m.at(ry=-pi/2):
        m.plate(Polygon(P), .013)
        with m.at(ry=pi): m.plate(Polygon([(-x, y) for x, y in P]), .013)
        m.rim(P[1:][::-1], -.013, .013, smooth=False, inside=True)
def top(m):
    s = .62
    with m.at(0, LY):
        with m.use('zellige2'): m.box(s+.06, .045, s+.06, faces='fblr')
        with m.use('white'), m.at(0, .045): m.box(s+.085, .016, s+.085, faces='fblrt', b=.004, hole=(s/2, s/2))
        with m.at(0, .055):
            def wall():
                with m.at(0, 0, s/2):
                    carved(m, s, .56, [(0, .006, .33, .43)], wall=('plaster', .04), frame=(-.268, .012, .268, .482), panel='gebs2', back=6, deep=.05, every=1); band(m, -s/2, s/2, .496, .550, .008, 'frieze')
            m.again([(0, 0, 0, k*pi/2) for k in range(4)], wall); m.again([(a*s/2, 0, b*s/2) for a, b in ((1, 1), (-1, 1), (1, -1), (-1, -1))], lambda: shaft(m, .026, .56, 14))
            with m.at(0, .56), m.use('white'): m.sweep([(-.02, 0), (.016, 0), (.030, .010), (.022, .018), (.046, .030), (.046, .040), (-.05, .044)], s/2, s/2)
            with m.at(0, .60):
                with m.use('zellige2'): m.lathe([(.275, 0), (.275, .058)], 32)
                with m.use('brass'), m.at(0, .056): m.lathe([(.272, 0), (.286, .004), (.290, .010), (.284, .016), (.262, .018)], 40)
                with m.at(0, .070): dome(m, .262, .36)
def dome(m, r, h, gores=16, sharp=1., tip=1.):
    P = [(r*.985, 0), (r*1.035, .10*h), (r*1.055, .22*h), (r*1.02, .36*h), (r*.92, .50*h), (r*.76, .64*h), (r*.55, .77*h), (r*.33, .88*h), (r*.14, .96*h), (r*.03, h)]
    with m.use('scales'): m.lathe(P, gores*4, flute=lambda a, j: 1-.052*(abs(math.cos(a*gores/2))**4), cuts=4)
    with m.use('brass'):
        def rib():
            Q = [(a*1.0+.0015, b) for a, b in P]; v = []; w = r*.020
            for a, b in Q: v += [(-w, b, a*.955), (0, b, a*.955+w*1.3), (w, b, a*.955)]
            m.chart(v, [[i*3+j, i*3+j+1, i*3+j+4, i*3+j+3] for i in range(len(Q)-1) for j in range(2)], [(x, y) for x, y, _ in v], True)
        m.again([(0, 0, 0, i*2*pi/gores*2) for i in range(gores//2)], rib)
        k = r/.262 if r < .3 else 1.15+(r-.262)*.8
        with m.at(0, h-.006): finial(m, k*tip)
def finial(m, k=1.):
    """jamour: brass balls on a stem"""
    m.lathe([(.042*k, 0), (.034*k, .010*k), (.014*k, .024*k), (.012*k, .036*k)], 18)
    y = .034*k
    for r in (.066, .049, .034): m.lathe([(.012*k, y), (.020*k, y+.004*k), (.012*k, y+.008*k)], 12); r *= k; [m.lathe([(max(.010*k, r*math.sin(pi*(j+.6)/9.2))*(1.02 if j in (4,) else 1), y+.008*k+r-r*math.cos(pi*(j+.6)/9.2)) for j in range(9)], 22)]; y += 2*r+.012*k
    m.lathe([(.009*k, y-.004*k), (.007*k, y+.05*k), (.001*k, y+.14*k)], 8)

def mats():
    import forn as f
    return {'plaster': f.m_plaster(), 'white': f.m_white(), 'twist': f.m_twist(), 'stone': f.m_blocks('stone', 'sandstone_blocks_08', .55, (.56, .42, .27)), 'zellige': f.m_sheet('zellige', 'zellige', .046), 'zellige2': f.m_sheet('zellige2', 'zellige', .060), 'dado': f.m_sheet('dado', 'dado', .095), 'merlon': f.m_sheet('merlon', 'merlon', .06), 'mesh2': f.m_sheet('mesh2', 'lattice', .105, (.12, 1.65, 2.4)), 'paint': f.m_wood('paint', (.17, .075, .030), (.010, .150, .090)), 'sebka': f.m_sheet('sebka', 'sebka', .130, wear=(.90, .82, .66)), 'gebs': f.m_sheet('gebs', 'gebs', .160, wear=(.90, .82, .66)), 'gebs2': f.m_sheet('gebs2', 'gebs', .140), 'frieze': f.m_sheet('frieze', 'frieze', .054), 'cedar': f.m_sheet('cedar', 'cedar', .075), 'wood': f.m_wood(), 'tile': f.m_tile(), 'scales': f.m_sheet('scales', 'scales', .036, dirt=.5), 'voussoir': f.m_voussoir()}
def boards(): return [[(-BOARD[0]/2, T0+i*TF+BY-BOARD[1]/2, BOARD[2]), (BOARD[0]/2, T0+i*TF+BY-BOARD[1]/2, BOARD[2]), (BOARD[0]/2, T0+i*TF+BY+BOARD[1]/2, BOARD[2]), (-BOARD[0]/2, T0+i*TF+BY+BOARD[1]/2, BOARD[2])] for i in range(5)]
GROUND = [[(-6, -.002, 6), (6, -.002, 6), (6, -.002, -6), (-6, -.002, -6)]]
if __name__ == '__main__':
    import forn as f
    M = tower(sys.argv[1] == 'bake'); print('triangles', M.size)
    from collections import Counter; print(Counter({k: sum(sum(len(q)-2 for q in c.f)*len(c.places) for c in M.charts if c.mat == k) for k in {c.mat for c in M.charts}}))
    if sys.argv[1] == 'look': f.look(sys.argv[2], M, mats, (1.6, 2.9, 9.6), (0, 2.55, 0), (900, 1700), 31, around=GROUND)
    elif sys.argv[1] == 'near': f.look(sys.argv[2], M, mats, (.7, 3.6, 3.6), (0, 3.55, 0), (1300, 1300), 30, around=GROUND)
    else: f.cook('som3a', M, mats, sys.argv[2], sun=((-.75, .5, .45), (0, .8, .6), (.75, .5, .45)), around=GROUND+boards())
