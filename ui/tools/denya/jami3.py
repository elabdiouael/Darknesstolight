# The mosque around the minaret of the Salat page: prayer hall with six green roofs, courtyard with arcades, fountain and pavilion. Sizes match YARD in src/lib/three/salat/mdina.ts.
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import TX, GROUND, band, bracket, carved, dome, finial, lantern, merlon, shaft, mats as base_mats, tower
L_, R_, B_, F_ = -3.55, 3.55, -4.15, 1.25; H, Z0 = .98, .40; SEG = 4
def starry(n, r, k, rot=0): return [((r if i % 2 == 0 else r*k)*math.cos(rot+i*pi/n), (r if i % 2 == 0 else r*k)*math.sin(rot+i*pi/n)) for i in range(2*n)]
def prism(m, P, y0, y1, **k):
    """walls around an outline given in the xz plane"""
    for (a, b), (c, d) in zip(P, P[1:]+P[:1]): m.quad((a, y0, b), (c, y0, d), (c, y1, d), (a, y1, b), **k)
def floor(m, x0, z0, x1, z1, y=0, **k): m.quad((x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0), uv=[(x0, -z1), (x1, -z1), (x1, -z0), (x0, -z0)], **k)
def flat(m, P, y, **k):
    with m.at(0, y, 0, rx=-pi/2): m.plate(Polygon([(a, -b) for a, b in P]), 0, **k)

def terrace(m):
    w = R_-L_
    with m.use('pave', dens=.42):
        for i in range(4): floor(m, L_+i*w/4, .42, L_+(i+1)*w/4, F_)
        floor(m, TX, B_, (TX+R_)/2, .42); floor(m, (TX+R_)/2, B_, R_, .42)
    with m.use('dado', dens=.55): floor(m, -1.02, .92, 1.02, 1.14, .003); floor(m, -3.30, .92, -1.12, 1.14, .003); floor(m, 1.12, .92, 3.30, 1.14, .003)
    with m.use('rampart', dens=.55):
        for i in range(3): m.quad((L_+i*w/3, -1.3, F_), (L_+(i+1)*w/3, -1.3, F_), (L_+(i+1)*w/3, -.115, F_), (L_+i*w/3, -.115, F_), uv=[(i*w/3, -1.3), ((i+1)*w/3, -1.3), ((i+1)*w/3, -.115), (i*w/3, -.115)])
        for s in (-1, 1): m.quad((s*R_, -1.3, s*F_ if s > 0 else B_), (s*R_, -1.3, B_ if s > 0 else F_), (s*R_, 0, B_ if s > 0 else F_), (s*R_, 0, F_ if s > 0 else B_), dens=.5)
    with m.at(0, 0, F_), m.use('merlon', dens=.8): [m.rect(L_+i*w/3, -.118, L_+(i+1)*w/3, -.040, .004) for i in range(3)]
    with m.use('white'), m.at(0, -.040, F_-.035): m.again([(L_+(i+.5)*w/3, 0, 0) for i in (1, 0, 2)], lambda: m.box(w/3, .046, .115, faces='fbtu', b=.010))
    with m.use('brass'), m.at(0, 0, F_): m.rect(L_, -.127, R_, -.118, .008)
    spots = [(s*x, 0, F_-.05) for x in (1.15, 1.75, 2.35, 2.95) for s in (1, -1)]
    def rail():
        with m.at(0, .014), m.use('gebs'):
            for a in (0, pi):
                with m.at(ry=a): m.rect(-.235, 0, .235, .118, .012)
        with m.at(0, .130), m.use('white'): m.box(.50, .022, .058, faces='fbtu', b=.007)
        with m.use('white'): m.box(.47, .016, .040, faces='fbt')
        for s in (-1, 1):
            with m.at(s*.25), m.use('white'):
                m.box(.046, .172, .046, faces='fblr')
                with m.at(0, .172): m.box(.062, .012, .062, b=.004)
            with m.at(s*.25, .184), m.use('brass'): m.ball(.018, 10, 6)
    m.again(spots, rail)

def hall(m):
    w = -TX-L_-.02; x = L_+w/2; d = (Z0-B_)/6
    with m.at(x, 0, Z0):
        P = .46
        # wings of the front, then the gate that stands out of it
        for s in (-1, 1):
            ww = w/2-P
            with m.at(s*(P+ww/2), 0, 0):
                carved(m, ww, H, [(0, .10, .36, .56)], wall=('plaster', .16), frame=(-.34, .30, .34, .80), panel='sebka', back=8, deep=.10)
                with m.at(0, 0, 0): band(m, -ww/2, ww/2, 0, .096, .010, 'zellige2'); band(m, -ww/2, ww/2, .840, .905, .008, 'frieze')
                m.again([(a*.235, .10, .018) for a in (-1, 1)], lambda: shaft(m, .018, .30, 10))
        with m.at(0, 0, .13):
            g = 2*P; h = 1.10; carved(m, g, h, [(0, 0, .54, .76)], wall=('plaster', .10), frame=(-.40, .34, .40, .905), panel='gebs', back=11, deep=.17, ring=(.040, .020))
            band(m, -P, P, .935, 1.015, .010, 'frieze2'); band(m, -P, -.31, 0, .20, .010, 'zellige2'); band(m, .31, P, 0, .20, .010, 'zellige2')
            m.again([(s*.342, 0, .030) for s in (-1, 1)], lambda: shaft(m, .027, .52, 14)); m.again([(s*(P-.020), 0, .022) for s in (-1, 1)], lambda: shaft(m, .022, 1.02, 12))
            with m.use('plaster', .1):
                for s in (-1, 1): m.quad(*[(s*P, y, z) for y, z in (((0, 0), (0, -.20), (h+.1, -.20), (h+.1, 0)) if s > 0 else ((0, -.20), (0, 0), (h+.1, 0), (h+.1, -.20)))])
            with m.use('white'), m.at(0, 0, .10): m.box(g+.10, .028, .30, faces='flrt', b=.008)
            n = 9
            with m.use('wood'): m.again([((j-(n-1)/2)*.105, 1.045, .058) for j in (4, 0, 1, 2, 3, 5, 6, 7, 8)], lambda: bracket(m)); m.quad((-P-.10, 1.088, 0), (P+.10, 1.088, 0), (P+.10, 1.088, .145), (-P-.10, 1.088, .145), uv=[(0, 0), (1.1, 0), (1.1, .15), (0, .15)]); m.rect(-P-.10, 1.085, P+.10, 1.112, .145)
            with m.at(0, 1.105, -.05): m.hip(g+.26, .44, .20, .62, pitch=.055, long=.11, seg=SEG, seed=2)
        with m.at(0, H-.045, 0):
            for s in (-1, 1):
                ww = w/2-P+.02
                with m.at(s*(P+ww/2-.02), 0, 0):
                    m.tiles(ww, .235, .115, z=.150, y=-.035, pitch=.055, long=.11, seg=SEG, seed=6+s)
                    with m.use('wood'): m.rect(-ww/2, -.062, ww/2, -.032, .150); m.quad((-ww/2, -.062, 0), (ww/2, -.062, 0), (ww/2, -.062, .150), (-ww/2, -.062, .150)); k = 9; m.again([((j-(k-1)/2)*.105, -.105, .055) for j in (4, 0, 1, 2, 3, 5, 6, 7, 8)], lambda: bracket(m))
        m.again([(s*.66, 0, .22) for s in (-1, 1)], lambda: lantern(m, 1.35, 10))
    with m.use('plaster', .2, dens=.4):
        for a, r in ((L_, -pi/2), (-TX-.02, pi/2)):
            with m.at(a, 0, (Z0+B_)/2, r): l = (Z0-B_)/2; m.rect(-l, 0, l, H)
        with m.at(x, 0, B_, pi): m.rect(-w/2, 0, w/2, H, dens=.4)
    for i in range(6):
        with m.at(x, H-.012, Z0-d*(i+.5)): m.hip(w+.10, d+.02, .36, w-.62, pitch=.070, long=.145, seg=SEG, seed=20+i)
        with m.at(x, H, Z0-d*i), m.use('white', dens=.4): m.box(w+.04, .012, .05, faces='ft') if i else None
        for s in (-1, 1):
            with m.at(x+s*(w-.62)/2, H+.385, Z0-d*(i+.5)), m.use('brass'): m.ball(.026, 10, 6)
    with m.at(x, H+.02, B_+d*1.0):
        s = 1.05
        def side(): 
            with m.at(0, 0, s/2): carved(m, s, .48, [(q*.27, .12, .17, .27) for q in (-1, 0, 1)], wall=('plaster', .06), back=8, deep=.05, every=2, ring=(.016, .008), dens=.8); band(m, -s/2, s/2, .425, .475, .008, 'zellige2')
        m.again([(0, 0, 0, k*pi/2) for k in (0, 1, 3, 2)], side)
        with m.at(0, .48), m.use('white'): m.sweep([(-.02, 0), (.014, 0), (.026, .010), (.040, .024), (.040, .034), (-.08, .040)], s/2, s/2)
        with m.at(0, .515):
            with m.use('zellige2'): m.lathe([(.505, 0), (.505, .105)], 32, dens=.8)
            with m.use('brass'), m.at(0, .102): m.lathe([(.500, 0), (.522, .006), (.526, .014), (.516, .022), (.49, .026)], 40)
            with m.at(0, .120): dome(m, .485, .62, 16)

def court(m):
    cx = (TX+R_)/2+.02; B = .565
    def bay():
        carved(m, B, .80, [(0, 0, .40, .62)], wall=('plaster', .12), frame=(-.250, .33, .250, .690), panel='sebka', deep=.075, ring=(.022, .012)); band(m, -B/2, B/2, .708, .772, .008, 'frieze')
        with m.at(0, 0, -.075), m.at(ry=pi), m.use('plaster', .14, dens=.25): m.plate(sbox(-B/2, 0, B/2, .80).difference(Polygon(arch(.40, .62, 2))).difference(sbox(-.158, -1, .158, .01)))
        with m.at(-B/2, 0, .006): shaft(m, .026, .36, 12)
        m.tiles(B, .385, .195, z=.115, y=.800, pitch=.0565, long=.11, seg=SEG, seed=4)
        with m.at(0, 0, -.54), m.at(ry=pi): m.tiles(B, .350, .195, z=.080, y=.800, pitch=.0565, long=.11, seg=SEG, seed=5)
        m.crest((-B/2, 1.005, -.270), (B/2, 1.005, -.270), r=.030)
        with m.use('wood'): m.rect(-B/2, .775, B/2, .803, .112); m.quad((-B/2, .775, 0), (B/2, .775, 0), (B/2, .775, .112), (-B/2, .775, .112)); m.quad((-B/2, .79, -.56), (B/2, .79, -.56), (B/2, .79, -.075), (-B/2, .79, -.075), dens=.5)
        with m.at(0, 0, -.56):
            band(m, -B/2, B/2, 0, .28, 0, 'zellige2', dens=.7)
            with m.use('plaster', .1, dens=.5): m.rect(-B/2, .28, B/2, .80)
        with m.at(0, .50, -.29): hanging(m)
    m.again([(cx+i*B, 0, B_+.62) for i in (0, -1, 1, 2, -2)]+[(R_-.62, 0, -2.95+i*B, -pi/2) for i in range(5)], bay)
    w = R_-TX-.04
    with m.at(cx, 0, Z0):
        carved(m, w, .62, [(0, 0, .50, .52)], wall=('plaster', .18), frame=(-.33, .28, .33, .575), panel='gebs', deep=.12, ring=(.034, .016))
        for s in (-1, 1):
            with m.at(s*.86, .09, .004):
                A = arch(.34, .40, 1); O = arch(.40, .418, 1)
                with m.use('voussoir'): m.ribbon(A, O, .008)
                with m.use('white'): m.rim(O, 0, .008, inside=False)
                with m.use('glow', glow=8): m.plate(Polygon(arch(.345, .405, 2)), .002)
        band(m, -w/2, -.36, .545, .610, .008, 'merlon'); band(m, .36, w/2, .545, .610, .008, 'merlon')
        with m.use('plaster', .1, dens=.4), m.at(ry=pi): m.plate(sbox(-w/2, 0, w/2, .62).difference(sbox(-.17, -1, .17, .45)), .12)
        with m.at(0, .62, -.06), m.use('white'): m.box(w, .014, .15, faces='fbtu', b=.004)
        m.again([(((i+7) % 15-7)*.188, .634, -.06) for i in range(15)], lambda: merlon(m, .95))
    with m.at(cx-.20, 0, -1.45): fountain(m)
    with m.at(cx-.20, 0, -2.72):
        A = .72
        with m.use('white'): m.box(A+.20, .030, A+.20, faces='fblrt', b=.008)
        def side():
            with m.at(0, .03, A/2): carved(m, A, .80, [(0, 0, .46, .62)], wall=('plaster', .08), frame=(-.305, .33, .305, .720), panel='gebs', deep=.055, ring=(.026, .014)); band(m, -A/2, A/2, .738, .792, .008, 'frieze')
            with m.at(A/2, .03, A/2): shaft(m, .032, .80, 14)
        m.again([(0, 0, 0, k*pi/2) for k in (0, 1, 3, 2)], side)
        with m.at(0, .83):
            with m.use('wood'): m.box(A+.28, .026, A+.28, faces='fblru')
            with m.at(0, .024): m.hip(A+.32, A+.32, .42, 0, pitch=.055, long=.11, seg=SEG, seed=11)
            with m.at(0, .425), m.use('brass'): finial(m, .55)
        with m.at(0, .56): hanging(m, 1.5)
    m.again([(s*x, 0, .98) for x in (.98, 3.30) for s in (1, -1)], lambda: lantern(m, 1.5, 10))
def hanging(m, k=1.):
    """hanging lamp"""
    with m.use('brass'): m.lathe([(.003*k, .10*k), (.003*k, .30*k)], 5); m.lathe([(.052*k, .040*k), (.056*k, .048*k), (.030*k, .072*k), (.008*k, .098*k)], 12); m.lathe([(.001*k, -.080*k), (.010*k, -.070*k), (.034*k, -.050*k)], 12)
    with m.use('glow', glow=9): m.lathe([(.032*k, -.050*k), (.052*k, .010*k), (.050*k, .042*k)], 8)
def fountain(m):
    O, I = starry(8, .64, .78, pi/8), starry(8, .54, .78, pi/8); O2 = starry(8, .60, .78, pi/8); rev = lambda P: P[::-1]
    with m.use('white'):
        prism(m, rev(O), 0, .022); flat(m, O, .022, dens=.0+.5)
        ring = lambda A, B, y: [m.quad((A[i][0], y, A[i][1]), (B[i][0], y, B[i][1]), (B[(i+1) % 16][0], y, B[(i+1) % 16][1]), (A[(i+1) % 16][0], y, A[(i+1) % 16][1])) for i in range(16)]; ring(O2, I, .105); prism(m, rev(starry(8, .612, .78, pi/8)), .092, .105)
    with m.use('zellige2'): prism(m, rev(O2), .022, .092); prism(m, I, .03, .105, dens=.6)
    with m.use('water'): flat(m, I, .080)
    with m.use('white'), m.at(0, .06): m.lathe([(.110, 0), (.112, .02), (.080, .045), (.046, .080), (.040, .130), (.052, .165), (.044, .180)], 20); m.lathe([(.044, .180), (.110, .200), (.185, .232), (.226, .268), (.232, .280), (.218, .284), (.200, .272)], 32, flute=lambda a, j: 1+.035*math.cos(16*a)*(0 if j in (0, 5, 6) else 1))
    with m.use('water'), m.at(0, .06): m.lathe([(.205, .274), (.0001, .276)], 24)
    with m.use('white'), m.at(0, .33): m.lathe([(.030, 0), (.020, .03), (.024, .06), (.012, .075), (.0001, .085)], 12)
def mosque(): m = Model(7); terrace(m); hall(m); court(m); return m
def mats():
    import forn as f
    M = base_mats(); M.update({'pave': f.m_blocks('pave', 'sandstone_blocks_08', .95, (.60, .47, .31), deep=.008, gloss=.25), 'rampart': f.m_blocks('rampart', 'medieval_blocks_05', .62, (.56, .39, .24), deep=.030, wear=(.74, .58, .40)), 'frieze2': f.m_sheet('frieze2', 'frieze', .080)}); return M
AROUND = [[(-6, -.95, 6), (6, -.95, 6), (6, -.95, -7), (-6, -.95, -7)]]
def block(x0, x1, y0, y1, z0, z1): return [[(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)]]
TOWER = block(-TX, TX, 0, 3.72, -TX, TX)+block(-.36, .36, 3.72, 4.9, -.36, .36)
if __name__ == '__main__':
    import forn as f
    M = mosque(); print('triangles', M.size, {k: sum(sum(len(q)-2 for q in c.f)*len(c.places) for c in M.charts if c.mat == k) for k in {c.mat for c in M.charts}})
    if sys.argv[1] == 'look': f.look(sys.argv[2], M, mats, (1.0, 4.2, 10.5), (0, .55, -1.2), (1700, 1100), 28, around=AROUND+TOWER, spp=32)
    elif sys.argv[1] == 'left': f.look(sys.argv[2], M, mats, (-1.2, 1.9, 5.2), (-1.9, .75, 0), (1500, 1100), 30, around=AROUND+TOWER, spp=32)
    elif sys.argv[1] == 'right': f.look(sys.argv[2], M, mats, (1.5, 3.2, 4.2), (2.1, .3, -1.6), (1500, 1100), 34, around=AROUND+TOWER, spp=32)
    elif sys.argv[1] == 'bake': f.cook('jami3', M, mats, sys.argv[2], sun=((-.75, .5, .45), (0, .8, .6), (.75, .5, .45)), around=AROUND+TOWER)
