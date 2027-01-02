# The carved doors of "Que dire" on the Nawafil page: one frame and one leaf (hinge at x = 0), drawn ten times. Sizes match src/lib/three/nawafil/biban.ts.
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import band, carved, shaft, mats as base_mats
W, H, TOP, DEEP = .74, 1.10, 1.40, .17
CX, CY, R = W*.4925, .60, .205  # middle of the closed door: the page puts its icon there
def frame(m):
    carved(m, 1.0, TOP, [(0, 0, W, H)], wall=('plaster', .06), frame=(-.455, .02, .455, 1.212), panel='gebs', deep=DEEP, ring=(.044, .020), every=1, proud=.016, inner=('wood', 0))
    with m.at(0, 0, .010): band(m, -.5, .5, 1.236, 1.352, .004, 'zellige2')
    with m.use('white'):
        with m.at(0, 1.366): m.sweep([(-.004, 0), (.014, .004), (.020, .014), (.030, .022), (.030, .034), (-.02, .036)], .5, .010)
        with m.at(0, -.055, .050): m.box(1.06, .055, .30, faces='flrt', b=.010)
        m.quad((-W/2, .002, .02), (W/2, .002, .02), (W/2, .002, -DEEP), (-W/2, .002, -DEEP), dens=.5)
    m.again([(s*.478, 0, .010) for s in (1, -1)], lambda: shaft(m, .020, 1.225, 14))
    with m.use('glow', glow=1): m.quad((-W/2, 0, -DEEP), (W/2, 0, -DEEP), (W/2, H, -DEEP), (-W/2, H, -DEEP), uv=[(-.5, 0), (.5, 0), (.5, 1.4), (-.5, 1.4)])
def leaf(m, t=.034):
    w, h = W*.985, H*.99; A = arch(w, h, 1); half = [(x+w/2, y) for x, y in A if x <= 1e-6]; edge = w/2-.003; half = [(min(x, edge), y) for x, y in half]; P = half+[(edge, 0)]; Q = Polygon(P).buffer(0)
    disc = Polygon([(CX+R*math.cos(a), CY+R*math.sin(a)) for a in np.linspace(0, 2*pi, 65)[:-1]]).intersection(Q)
    rails = [(.105, .185), (.905, .980)]; stile = Q.difference(Q.buffer(-.030, join_style=2)); solid = unary_union([stile]+[sbox(-1, a, 1, b).intersection(Q) for a, b in rails]+[Polygon([(CX+(R+.030)*math.cos(a), CY+(R+.030)*math.sin(a)) for a in np.linspace(0, 2*pi, 65)[:-1]]).intersection(Q)]); field = Q.difference(solid)
    with m.use('green', dens=1.): m.plate(solid.difference(disc), t); m.rim(P+[P[0]], 0, t, smooth=False, inside=False)
    with m.use('stars', dens=1.): m.plate(field, t-.010)
    with m.use('green', dens=.8):
        for g in (field.geoms if hasattr(field, 'geoms') else [field]):
            c = list(g.exterior.coords); m.rim(c if not g.exterior.is_ccw else c[::-1], t-.010, t, smooth=False, inside=True) if g.area > 1e-5 else None
    with m.use('night', dens=.7): m.plate(disc, t-.004)
    with m.use('green', dens=.6), m.at(w/2, 0, 0, ry=pi): m.plate(Polygon([(w/2-x, y) for x, y in P]).buffer(0), 0)
    # brass: two straps with nails, half a ring round the medallion, nails along the edge
    with m.use('brass'):
        for a, b in rails:
            x0 = .012 if a < .5 else max(.02, max(x for x, y in half if y <= b and y > .5 and x < w*.3)+.006)
            m.rect(x0, a+.012, edge-.004, b-.012, t+.004)
            for y in (a+.012, b-.012): m.quad((x0, y, t), (edge-.004, y, t), (edge-.004, y, t+.004), (x0, y, t+.004))
        n = 28; G = np.linspace(pi/2, 3*pi/2, n+1); O = [(CX+(R+.012)*math.cos(a), CY+(R+.012)*math.sin(a)) for a in G]; I = [(CX+(R-.008)*math.cos(a), CY+(R-.008)*math.sin(a)) for a in G]; T = [(CX+(R+.002)*math.cos(a), CY+(R+.002)*math.sin(a)) for a in G]; cut = lambda L_: [(min(x, edge), y) for x, y in L_]
        O, I, T = cut(O), cut(I), cut(T); v = [(x, y, t-.001) for x, y in O]+[(x, y, t+.012) for x, y in T]+[(x, y, t-.004) for x, y in I]; m.chart(v, [[k*(n+1)+i+1, k*(n+1)+i, (k+1)*(n+1)+i, (k+1)*(n+1)+i+1] for k in range(2) for i in range(n)], [(x, y) for x, y, _ in v], True)
        spots = [(x, (a+b)/2, t+.004) for a, b in rails for x in ((.055, .125, .195, .265, .335) if a < .5 else (.150, .205, .262, .318))]
        def nail():
            with m.at(rx=pi/2): m.lathe([(.017, 0), (.018, .003), (.014, .009), (.007, .013), (.0005, .014)], 12)
        m.again(spots, nail)
def door(moving=True):
    m = Model(33); frame(m)
    if moving:
        with m.part('leaf', 0, 4, 0): leaf(m)
    else:
        with m.at(-CX, 0, -.055): leaf(m)
    return m
def mats():
    import forn as f
    B = base_mats(); M = {k: B[k] for k in ('plaster', 'white', 'wood', 'voussoir')}
    M.update({'gebs': f.m_sheet('gebs', 'gebs', .240), 'zellige2': f.m_sheet('zellige2', 'zellige', .096), 'green': f.m_wood('green', (.17, .075, .030), (.010, .125, .078)), 'stars': f.m_sheet('stars', 'stars', .135, dirt=.35), 'night': f.m_plain('night', (.006, .042, .030), .25)}); return M
SUN = (-.50, .62, .72)
if __name__ == '__main__':
    import forn as f
    M = door(sys.argv[1] == 'bake'); print('triangles', M.size)
    if sys.argv[1] == 'look': f.look(sys.argv[2], M, mats, (-.25, .95, 4.4), (0, .68, 0), (900, 1200), 22, sun=SUN, spp=32)
    else: f.cook('bab', M, mats, sys.argv[2], size=1536, light=512, direct=SUN)
