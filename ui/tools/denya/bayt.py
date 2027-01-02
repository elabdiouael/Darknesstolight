# The house of the Nawafil page: two floors of windows (one pair per prayer), porch, terraces for the plants, dome that opens. Sizes match src/lib/three/denya/bni.ts.
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import band, bracket, carved, lantern, merlon, shaft, shutter, mats as base_mats
from jami3 import block, flat, floor, prism
X, D, CW, F, Y1, Y2, YT, W, H, WX, WY, YD, HINGE, DOME, ZD, LOW, FRONT = 1.06, 1.0, .66, .68, .54, 1.22, 1.90, .205, .345, .145, .305, 2.14, .50, .74, -.5, -.42, .95
UP_ = [(-1.13, .52), (1.13, .52), (1.13, -1.10), (-1.13, -1.10)]; BASE = [(-1.0, FRONT), (1.0, FRONT), (1.13, .70), (1.13, -1.10), (-1.13, -1.10), (-1.13, .70)]; big = lambda P, k: [(x*k, z*k) for x, z in P]
def coping(m, P, y, h, out, inn=.05, **k):
    """marble edge along an outline: face, soft edge and top"""
    n = len(P); A = big(P, 1); Q = Polygon([(x, -z) for x, z in P]); O = list(Q.buffer(out, join_style=2).exterior.coords)[:-1]; I = list(Q.buffer(-inn, join_style=2).exterior.coords)[:-1]; E = list(Q.buffer(out-.008, join_style=2).exterior.coords)[:-1]
    if len(I) != len(O): return
    if not Polygon(O).exterior.is_ccw: O, I, E = O[::-1], I[::-1], E[::-1]
    a = max(range(len(I)), key=lambda q: -math.dist(I[q], O[0])); I = I[a:]+I[:a]; a = max(range(len(E)), key=lambda q: -math.dist(E[q], O[0])); E = E[a:]+E[:a]
    with m.use('white', **k):
        for i in range(len(O)):
            j = (i+1) % len(O); p = lambda q, yy: (q[0], yy, -q[1]); m.quad(p(O[i], y), p(O[j], y), p(O[j], y+h-.007), p(O[i], y+h-.007)); m.quad(p(O[i], y+h-.007), p(O[j], y+h-.007), p(E[j], y+h), p(E[i], y+h)); m.quad(p(E[i], y+h), p(E[j], y+h), p(I[j], y+h), p(I[i], y+h)); m.quad(p(O[j], y), p(O[i], y), p(I[i], y), p(I[j], y), dens=.3)
def ground(m):
    with m.use('dado', dens=.75): floor(m, -1.10, 0, -.075, .17); floor(m, .075, 0, 1.10, .17); floor(m, -.17, .17, -.075, .50); floor(m, .075, .17, .17, .50)
    with m.use('zellige2'): prism(m, [(x, z+.004*(z > 0)) for x, z in UP_], LOW, -.022)
    coping(m, UP_, -.022, .026, .012, .11)
    with m.use('pave', dens=.6):
        for s in (-1, 1): flat(m, [(s*x, z) for x, z in ((.044, .95), (1.0, .95), (1.13, .70), (1.13, .52), (.044, .52))][::s], LOW-.004)
    with m.use('rampart', dens=.6): prism(m, [(x, z) for x, z in BASE], -.90, -.655)
    with m.use('zellige'): prism(m, big(BASE, 1.004), -.655, LOW-.024)
    with m.use('frieze2'): prism(m, big(BASE, 1.010), -.768, -.668)
    with m.use('brass'): prism(m, big(BASE, 1.016), -.668, -.655); prism(m, big(BASE, 1.016), -.782, -.768)
    coping(m, BASE, LOW-.026, .042, .014, .045)
    def bed():
        w = .95
        with m.use('zellige2'): m.box(w, .136, .37, faces='fblr')
        with m.use('white'): m.sweep([(-.004, .128), (.012, .134), (.012, .150), (.004, .158), (-.026, .158), (-.026, .138)], w/2, .185)
        with m.use('soil', dens=.5): m.quad((-w/2+.02, .140, .165), (w/2-.02, .140, .165), (w/2-.02, .140, -.165), (-w/2+.02, .140, -.165))
    m.again([(.655, 0, .335), (-.655, 0, .335)], bed)
    # water: from the door to the pool, down to the lake
    with m.use('white'): m.again([(s*.058, 0, .345) for s in (1, -1)], lambda: m.box(.018, .016, .35, faces='fblrt', b=.004))
    with m.use('water'): m.quad((-.05, .010, .535), (.05, .010, .535), (.05, .010, .17), (-.05, .010, .17), uv=[(0, 0), (.1, 0), (.1, .36), (0, .36)]); m.quad((-.040, LOW+.018, .968), (.040, LOW+.018, .968), (.040, LOW+.018, .675), (-.040, LOW+.018, .675), uv=[(0, 0), (.08, 0), (.08, .3), (0, .3)])
    with m.use('fall'): m.quad((-.055, LOW, .542), (.055, LOW, .542), (.050, .010, .536), (-.050, .010, .536), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); m.quad((-.040, -.80, .982), (.040, -.80, .982), (.038, LOW+.018, .971), (-.038, LOW+.018, .971), uv=[(0, 0), (.8, 0), (.8, 1), (0, 1)])
    with m.at(0, LOW, .60):
        with m.use('white'): m.sweep([(0, 0), (.012, .004), (.012, .040), (.004, .046), (-.018, .046), (-.018, .010)], .085, .075)
        with m.use('water'): m.quad((-.072, .036, .062), (.072, .036, .062), (.072, .036, -.062), (-.072, .036, -.062), uv=[(0, 0), (.14, 0), (.14, .13), (0, .13)])
    with m.use('white'), m.at(0, LOW-.002, .82): m.again([(s*.050, 0, 0) for s in (1, -1)], lambda: m.box(.014, .024, .30, faces='flrt', b=.003))
    m.again([(s*.125, 0, .475) for s in (1, -1)], lambda: lantern(m, .62, 11))
def low(m):
    """ground floor: four lit arches and the porch"""
    for s in (-1, 1):
        c = s*.67; w = .78
        with m.at(c, 0, 0): carved(m, w, Y1, [(-.19, 0, .26, .40), (.19, 0, .26, .40)], wall=('plaster', .20), frame=(-.355, .165, .355, .450), panel='sebka', back=[1, 2] if s < 0 else [3, 4], deep=.08, ring=(.020, .011))
    with m.use('plaster', .15): m.rect(-.29, 0, -.195, Y1); m.rect(.195, 0, .29, Y1); m.rect(-.195, .50, .195, Y1)
    with m.at(0, 0, .006): band(m, -X, X, .468, .528, .002, 'frieze')
    with m.at(0, 0, .15):
        pw, ph = .42, .484; carved(m, pw, ph, [(0, .02, .27, .39)], wall=('plaster', .08), frame=(-.188, .165, .188, .448), panel='gebs', deep=.13, ring=(.024, .013))
        with m.use('plaster', .1, dens=.8):
            for s in (-1, 1): m.quad(*[(s*pw/2, y, z) for y, z in (((0, 0), (0, -.15), (ph, -.15), (ph, 0)) if s > 0 else ((0, -.15), (0, 0), (ph, 0), (ph, -.15)))])
        m.again([(s*.186, 0, .022) for s in (1, -1)], lambda: shaft(m, .0165, .452, 12)); band(m, -pw/2, pw/2, .454, .478, .010, 'zellige')
        with m.use('white'), m.at(0, 0, .020): m.box(.44, .022, .075, faces='flrt', b=.005)
        with m.use('wood'): m.quad((-pw/2-.05, ph, -.15), (pw/2+.05, ph, -.15), (pw/2+.05, ph, .055), (-pw/2-.05, ph, .055)); m.rect(-pw/2-.05, ph-.004, pw/2+.05, ph+.018, .055)
        with m.at(0, ph+.008, -.035): m.hip(pw+.12, .20, .052, .30, pitch=.034, long=.070, seg=4, seed=2)
def upper(m, n):
    """one bay: two arches"""
    carved(m, CW, F, [(s*WX, WY, W, H) for s in (-1, 1)], wall=('plaster', .06), frame=(-.262, .287, .262, .670), panel='gebs' if n % 2 else 'sebka', deep=.12, ring=(.021, .012), inner=('plaster', .04))
    m.again([(0, WY-.002, .012)]+[(s*(WX+W/2+.024), WY-.002, .012) for s in (-1, 1)], lambda: shaft(m, .0098, .218, 9))
    with m.at(0, WY-.017, .010), m.use('white'): m.box(.56, .016, .050, faces='flrtu', b=.004)
def awning(m, y, out, drop, seed=1):
    a = X+.015; k = (D+.03)/2; o = a+out
    with m.at(0, 0, -D/2):
        with m.use('wood'): m.sweep([(0, y-drop-.010), (out, y-drop-.010), (out, y-drop+.014)], a, k)
        with m.use('brass'): m.sweep([(out+.002, y-drop-.014), (out+.005, y-drop-.010), (out+.005, y-drop-.004)], a, k)
        for i, (hw, hd) in enumerate(((a, k), (k, a), (a, k), (k, a))):
            with m.at(ry=i*pi/2): m.tiles(2*(hw+out), out+.004, drop+.010, z=hd+out, y=y-drop+.012, hip=(out+.004, out+.004), pitch=.040, long=.075, seg=4, seed=seed+i)
    spots = [((i-7)*.143, y-drop-.052, out/2-.004) for i in sorted(range(15), key=lambda i: abs(i-7))]; back = [(s*(X+out/2-.004), y-drop-.052, -.10-i*.16, s*pi/2) for s in (1, -1) for i in range(6)]
    def end():
        P = [(-out*.46, .040), (-out*.46, 0), (0, .006), (out*.36, .024), (out*.36, .040)]
        with m.use('wood'), m.at(ry=-pi/2):
            m.plate(Polygon(P), .012)
            with m.at(ry=pi): m.plate(Polygon([(-x, yy) for x, yy in P]), .012)
            m.rim(P[1:][::-1], -.012, .012, smooth=False, inside=True)
    m.again(spots+back, end)
def flank(m, k):
    w = 2*X if k == 2 else D; n = 4 if k == 2 else 2; at = [(i-(n-1)/2)*(w/n) for i in range(n)]
    for j in range(2 if k == 2 else 1):
        with m.at((j-.5)*w/2 if k == 2 else 0):
            ww = w/2 if k == 2 else w; q = [-ww/4, ww/4]; carved(m, ww, Y1, [(a, 0, .27, .40) for a in q], wall=('plaster', .2), frame=(-ww/2+.06, .165, ww/2-.06, .450), panel='sebka', back=5, deep=.07, every=2, dens=.7, ring=(.020, .011))
            with m.at(0, Y1): carved(m, ww, F, [(a, .14, .24, .42) for a in q], wall=('plaster', .1), frame=(-ww/2+.06, .125, ww/2-.06, .640), panel='gebs', back=12, deep=.07, every=2, dens=.7, ring=(.020, .011))
            if k == 2:
                with m.at(0, Y2): carved(m, ww, F, [(a, .14, .24, .42) for a in q], wall=('plaster', .1), frame=(-ww/2+.06, .125, ww/2-.06, .640), panel='sebka', back=6, deep=.07, every=2, dens=.6, ring=(.020, .011))
    with m.fine(.8): band(m, -w/2, w/2, .462, .526, .006, 'frieze'); band(m, -w/2, w/2, Y2-.020, Y2+.030, .008, 'zellige')
    if k == 2: return
    with m.at(0, Y2):  # turned wood balcony
        with m.use('plaster', .06, dens=.6): m.rect(-w/2, 0, w/2, F)
        with m.at(0, .12, .085):
            with m.use('wood'):
                m.box(.53, .028, .20, faces='flru', b=0); m.again([(q*.18, -.075, -.03) for q in (0, -1, 1)], lambda: m.box(.030, .078, .12, faces='flru'))
                m.again([(e*.24, .028, .080) for e in (1, .34, -.34, -1)], lambda: m.box(.022, .340, .022, faces='flr'))
            with m.use('mesh', dens=1.1), m.at(0, .028): m.box(.48, .340, .165, faces='flr')
            with m.use('wood'), m.at(0, .368): m.box(.56, .026, .23, faces='flru')
            with m.at(0, .396, -.005): m.hip(.62, .27, .11, .38, pitch=.036, long=.075, seg=4, seed=8)
def corners(m):
    def one():
        with m.use('white'): m.box(.155, .045, .155, faces='fblrt', b=.010)
        with m.use('twist', dens=.8): m.lathe([(.061, .045), (.061, YT+.085)], 16)
        with m.use('brass'): [m.lathe([(.060, y-.014), (.072, y-.008), (.066, y), (.073, y+.010), (.060, y+.016)], 14) for y in (Y1, Y2)]
        with m.use('white'), m.at(0, YT+.085): m.lathe([(.061, 0), (.070, .010), (.066, .018), (.088, .040), (.094, .052), (.094, .060)], 16)
        with m.at(0, YT+.145):
            with m.use('scales'): m.lathe([(.092, 0), (.096, .020), (.088, .055), (.062, .090), (.030, .110), (.002, .118)], 16)
            with m.use('brass'), m.at(0, .112): m.lathe([(.010, 0), (.020, .012), (.018, .026), (.008, .036), (.004, .046), (.001, .080)], 8)
    m.again([(X, 0, 0), (-X, 0, 0), (X, 0, -D, pi/2), (-X, 0, -D, -pi/2)], one)
def roof(m):
    with m.at(0, 0, -D/2):
        with m.use('plaster', .08):
            for i, (hw, hd) in enumerate(((X, D/2), (D/2, X), (X, D/2), (D/2, X))):
                with m.at(ry=i*pi/2): m.rect(-hw, YT-.01, hw, YT+.125, hd); m.quad((-hw, YT+.125, hd), (hw, YT+.125, hd), (hw-.05, YT+.125, hd-.05), (-hw+.05, YT+.125, hd-.05)); m.quad((hw-.05, YT+.125, hd-.05), (-hw+.05, YT+.125, hd-.05), (-hw+.05, YT+.085, hd-.05), (hw-.05, YT+.085, hd-.05), dens=.5)
        with m.use('dado', dens=.5): floor(m, -X+.05, -D/2+.05, X-.05, D/2-.05, YT+.085)
    m.again([((i-6)*.151, YT+.125, -.025) for i in sorted(range(13), key=lambda i: abs(i-6))]+[((i-6)*.151, YT+.125, -D+.025, pi) for i in range(13)]+[(s*(X-.025), YT+.125, -.133-i*.147, s*pi/2) for s in (1, -1) for i in range(6)], lambda: merlon(m, .72))
    dr = HINGE*DOME
    with m.at(0, YT+.085, ZD):
        with m.use('white'): m.lathe([(dr+.100, 0), (dr+.100, .014), (dr+.086, .022)], 8, a0=pi/8, a1=pi/8+2*pi, smooth=False)
        with m.use('zellige2'): m.lathe([((dr+.066)/math.cos(pi/8), .012), ((dr+.058)/math.cos(pi/8), .125)], 8, a0=pi/8, a1=pi/8+2*pi, smooth=False)
        with m.use('brass'): m.lathe([((dr+.060)/math.cos(pi/8), .118), ((dr+.076)/math.cos(pi/8), .124), ((dr+.076)/math.cos(pi/8), .146), ((dr+.030)/math.cos(pi/8), .150)], 8, a0=pi/8, a1=pi/8+2*pi, smooth=False)
        with m.use('zellige2'), m.at(0, .146, 0, rx=-pi/2): m.plate(ngon(8, (dr+.034)/math.cos(pi/8), pi/8))
def ngon(n, r, rot): return Polygon([(r*math.cos(rot+2*pi*i/n), r*math.sin(rot+2*pi*i/n)) for i in range(n)])
def loose(m):
    """pieces the page moves: shutter, door leaf, dome petal"""
    with m.part('leaf', 0, 6, 0): shutter(m, W, H)
    with m.part('gate', 1, 6, 0): shutter(m, .27, .39, 'studs')
    with m.part('petal', 3, 6, 0): petal(m)
def petal(m):
    P = [(.50, 0), (.545, .05), (.572, .13), (.560, .23), (.500, .34), (.400, .44), (.285, .525), (.165, .60), (.070, .665), (.004, .74)]; n = 6
    with m.use('scales2', dens=.62): sector(m, P, n, 1)
    with m.use('zellige2', dens=.55): sector(m, [(r-.012 if r > .02 else r, y) for r, y in P], n, -1)
    with m.use('brass'):
        for s in (-1, 1): a = s*(pi/8-.012); v = []; [v.extend([(math.sin(a+d)*r*q, y, math.cos(a+d)*r*q) for d, q in ((-.022, 1.004), (0, 1.022), (.022, 1.004))]) for r, y in P]; m.chart(v, [[i*3+j, i*3+j+1, i*3+j+4, i*3+j+3] for i in range(len(P)-1) for j in range(2)], [(x, y) for x, y, _ in v], True)
def sector(m, P, n, side):
    L = [0]; [L.append(L[-1]+math.dist(a, b)) for a, b in zip(P, P[1:])]; v, uv, f = [], [], []; k = len(P)
    for i in range(n+1):
        a = -pi/8+pi/4*i/n
        for (r, y), l in zip(P, L): v.append((math.sin(a)*r, y, math.cos(a)*r)); uv.append((a*.572, l))
    for i in range(n):
        for j in range(k-1): q = [i*k+j, (i+1)*k+j, (i+1)*k+j+1, i*k+j+1]; f.append(q if side > 0 else q[::-1])
    m.chart(v, f, uv, True)
def house(moving=True):
    m = Model(5); ground(m); low(m)
    for n in range(6):
        with m.at(((n % 3)-1)*CW, Y2 if n < 3 else Y1, 0): upper(m, n)
    with m.use('plaster', .06): [m.rect(s*(1.5*CW+X)/2-(X-1.5*CW)/2, Y1, s*(1.5*CW+X)/2+(X-1.5*CW)/2, YT) for s in (-1, 1)]
    with m.at(0, 0, 0): band(m, -X, X, Y2-.020, Y2+.030, .010, 'zellige')
    m.again([(X, 0, -D/2, pi/2), (-X, 0, -D/2, -pi/2)], lambda: flank(m, 0))
    with m.at(0, 0, -D, pi), m.fine(.6): flank(m, 2)
    corners(m); awning(m, Y1+.012, .105, .058, 3); awning(m, YT+.080, .130, .075, 9); roof(m)
    if moving: loose(m)
    return m
def mats():
    import forn as f
    M = base_mats(); M.update({'pave': f.m_blocks('pave', 'sandstone_blocks_08', .70, (.60, .47, .31), deep=.008, gloss=.25), 'rampart': f.m_blocks('rampart', 'medieval_blocks_05', .55, (.56, .39, .24), deep=.024), 'frieze2': f.m_sheet('frieze2', 'frieze', .100), 'soil': f.m_blocks('soil', 'clay_plaster', .30, (.060, .034, .016), deep=.010, gloss=.03), 'mesh': f.m_sheet('mesh', 'lattice', .20), 'studs': f.m_sheet('studs', 'bab', .30, off=(-.41, -.05)), 'scales2': f.m_sheet('scales2', 'scales', .060, dirt=.5), 'zellige2': f.m_sheet('zellige2', 'zellige', .055)}); return M
BOARDS = [[(x-.28, y-.075, .034), (x+.28, y-.075, .034), (x+.28, y+.075, .034), (x-.28, y+.075, .034)] for x, y in ((-CW, Y2+.158), (CW/2, Y2+.158), (-CW, Y1+.158), (0, Y1+.158), (CW, Y1+.158))]
LAKE = [[(-6, -.95, 6), (6, -.95, 6), (6, -.95, -7), (-6, -.95, -7)]]
if __name__ == '__main__':
    import forn as f
    M = house(sys.argv[1] in ('bake', 'light')); print('triangles', M.size)
    if sys.argv[1] == 'look': f.look(sys.argv[2], M, mats, (1.0, 1.9, 6.6), (0, .80, 0), (1000, 1150), 32, around=LAKE, spp=16)
    elif sys.argv[1] == 'side': f.look(sys.argv[2], M, mats, (3.4, 2.0, 1.2), (1.1, 1.45, -.45), (900, 800), 60, around=LAKE, spp=16)
    else: f.cook('bayt', M, mats, sys.argv[2], sun=((-.75, .5, .45), (0, .8, .6), (.75, .5, .45)), around=LAKE, lightonly=sys.argv[1] == 'light')
