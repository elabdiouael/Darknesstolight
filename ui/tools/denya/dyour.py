# The houses of the old town on the Salat page: 7 shapes that the page draws hundreds of times (instances). Ground is y = 0, the wall goes down to PIT for the slopes.
# Pieces marked only_near are skipped for the houses far away.
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import dome, finial, merlon
from jami3 import block
PIT, WU, DU, STEP = -.50, .088, .175, 4.0
def ring(w, d, c=.022): a, b = w/2, d/2; return [(-a+c, b), (a-c, b), (a, b-c), (a, -b+c), (a-c, -b), (-a+c, -b), (-a, -b+c), (-a, b-c)]
def walls(m, w, d, y0, y1, warm=.2, c=.022, side=None, dens=1., top=True, t=.036, up=.075, floor='roofing', lean=.0):
    """mud walls with soft corners, a parapet and a flat roof. side(k, wide) decorates each face"""
    P = ring(w, d, c); Q = ring(w*(1-lean), d*(1-lean), c); H = y1-y0
    with m.use('house', warm, dens=dens):
        for i in range(8): (a, b), (e, f), (g, h), (k, l) = P[i], P[(i+1) % 8], Q[(i+1) % 8], Q[i]; L = math.dist((a, b), (e, f)); m.quad((a, y0, b), (e, y0, f), (g, y1, h), (k, y1, l), uv=[(0, 0), (L, 0), (L, H), (0, H)], dens=1. if i == 0 else .8 if i % 2 == 0 else .7)
        if top:
            I = [(x*(1-2*t/w), z*(1-2*t/d)) for x, z in Q]; r = .010; O = [(x*(1-2*r/w), z*(1-2*r/d)) for x, z in Q]
            for i in range(8):
                j = (i+1) % 8; m.quad((Q[i][0], y1, Q[i][1]), (Q[j][0], y1, Q[j][1]), (O[j][0], y1+r, O[j][1]), (O[i][0], y1+r, O[i][1]), dens=.7); m.quad((O[i][0], y1+r, O[i][1]), (O[j][0], y1+r, O[j][1]), (I[j][0], y1+r*.6, I[j][1]), (I[i][0], y1+r*.6, I[i][1]), dens=.7)
                if i % 2 == 0: m.quad((I[j][0], y1-up, I[j][1]), (I[i][0], y1-up, I[i][1]), (I[i][0], y1+r*.6, I[i][1]), (I[j][0], y1+r*.6, I[j][1]), dens=.45)
                else: m.quad((I[j][0], y1-up, I[j][1]), (I[i][0], y1-up, I[i][1]), (I[i][0], y1+r*.6, I[i][1]), (I[j][0], y1+r*.6, I[j][1]), dens=.3)
    if top:
        with m.use(floor, dens=.5), m.at(0, y1-up, 0, rx=-pi/2): m.plate(Polygon([(x, -z) for x, z in I]))
    if side:
        for k, (x, z, r, l) in enumerate(((0, d/2, 0, w), (w/2, 0, pi/2, d), (0, -d/2, pi, w), (-w/2, 0, -pi/2, d))):
            with m.at(x, 0, z, r): side(k, l)
def opening(m, kind, unit, k, P):
    """one drawing of the sheet, cut along its own outline"""
    P = P[:2]+P[2:]; n = len(P); v = [((x-.5)*unit*k, y*unit*k, 0) for x, y in P]; f = [[0, 1, i] for i in ()]; a, b = 0, 1; hi = 2; lo = n-1; order = [0, 1]
    while hi <= lo: (f.append([a, b, hi, lo]) if hi < lo else f.append([a, b, hi])); a, b = lo, hi; hi += 1; lo -= 1
    m.chart(v, f, [((x+kind)*unit, y*unit) for x, y in P])
def window(m, x, y, kind=0, k=1., sill=True):
    w, h = WU*k, WU*1.5*k
    with m.at(x, y, .0035), m.use('taqa', dens=1.5): opening(m, kind, WU, k, [(.02, .02), (.98, .02), (.98, 1.485), (.02, 1.485)] if kind % 2 == 0 else [(.03, .02), (.97, .02)]+[(.5+.46*math.cos(t), (.90 if kind == 1 else .96)+(.565 if kind == 1 else .465)*math.sin(t)) for t in np.linspace(.02, pi-.02, 7)])
    if sill:
        with m.only_near(), m.use('beam' if kind % 2 == 0 else 'house', 0, dens=.6), m.at(x, y-.008, .008): m.box(w*1.05, .014, .030, faces='flrt')
        if kind % 2 == 0:
            with m.only_near(), m.use('beam', dens=.6), m.at(x, y+h-.004, .006): m.box(w*1.12, .016, .022, faces='flru')
def door(m, x, kind=0, k=1.):
    w, h = DU*k, DU*1.8*k
    with m.at(x, 0, .0035), m.use('bab', dens=1.4): opening(m, kind, DU, k, [(.05, 0), (.95, 0), (.925, .06)]+[(.5+.425*math.cos(t), 1.08+(.51, .61, .47)[kind]*math.sin(t)) for t in np.linspace(.02, pi-.02, 9)]+[(.075, .06)])
    with m.only_near(), m.use('house', 0, dens=.5), m.at(x, -.012, .03): m.box(w*1.05, .022, .070, faces='flrt')
def beams(m, w, y, n, out=.035):
    with m.only_near(), m.use('beam', dens=.8): m.again([((i-(n-1)/2)*w/n, y, out/2) for i in range(n)], lambda: m.box(.018, .018, out, faces='flru'))
def spout(m, x, y):
    with m.only_near(), m.use('beam', dens=.8), m.at(x, y, .035): m.box(.024, .018, .07, faces='flrut')
def slope(m, w, run, rise, z, y, hip=(0, 0), over=.012):
    s = math.hypot(run, rise)
    with m.use('qermoud', dens=1.): m.quad((-w/2, y, z), (w/2, y, z), (w/2-hip[1], y+rise, z-run), (-w/2+hip[0], y+rise, z-run), uv=[(-w/2, 0), (w/2, 0), (w/2-hip[1], s), (-w/2+hip[0], s)])
def hip_roof(m, w, d, h, y, ridge=0.):
    o = (w-ridge)/2
    with m.use('beam', dens=.5), m.at(0, y-.020, 0): m.box(w-.02, .020, d-.02, faces='fblru')
    for r in (0, pi):
        with m.at(ry=r): slope(m, w, d/2, h, d/2, y, (o, o))
    for r in (pi/2, -pi/2):
        with m.at(ry=r): slope(m, d, o, h, w/2, y, (d/2, d/2))
    with m.only_near():
        for sx in (1, -1):
            for sz in (1, -1): m.crest((sx*w/2, y+.004, sz*d/2), (sx*ridge/2, y+h+.004, 0), r=.017, long=.16, seg=3)
        if ridge > .05: m.crest((-ridge/2-.01, y+h+.006, 0), (ridge/2+.01, y+h+.006, 0), r=.018, long=.16, seg=3)
def rug(m, x, y, kind=0, h=.24):
    with m.only_near(), m.use(('rug', 'rug2')[kind], dens=.8), m.at(x, y): m.quad((-.085, -h, .012), (.085, -h, .010), (.088, .012, .010), (-.088, .012, .012), uv=[(0, 0), (.17, 0), (.17, h), (0, h)]); m.quad((-.088, .012, .012), (.088, .012, .010), (.088, .014, -.040), (-.088, .014, -.040), uv=[(0, h), (.17, h), (.17, h+.05), (0, h+.05)])
def pot(m, x, y, z, k=1., plant=False):
    with m.only_near(), m.at(x, y, z), m.use('clay', dens=.6): m.lathe([(.022*k, 0), (.038*k, .022*k), (.040*k, .040*k), (.026*k, .062*k), (.030*k, .070*k)], 7)
    if plant:
        with m.only_near(), m.at(x, y+.060*k, z), m.use('bush', dens=.7): m.ball(.052*k, 6, 4)
def pergola(m, x, y, z, w, d, h=.20):
    with m.use('beam', dens=.6), m.at(x, y, z):
        with m.only_near():
            for a in (-1, 1):
                for b in (-1, 1):
                    with m.at(a*(w/2-.012), 0, b*(d/2-.012)): m.box(.016, h, .016, faces='fblr')
        for i in range(5):
            with m.at((i-2)*(w/4.4), h, 0): m.box(.016, .016, d+.05, faces='flrtb' if i in (0, 4) else 'ft')
    with m.use('reed', dens=.6), m.at(x, y+h+.017, z): m.quad((-w/2-.02, 0, d/2), (w/2+.02, 0, d/2), (w/2+.02, .004, -d/2), (-w/2-.02, .004, -d/2)); m.quad((w/2+.02, -.001, d/2), (-w/2-.02, -.001, d/2), (-w/2-.02, .003, -d/2), (w/2+.02, .003, -d/2), dens=.4)
def hut(m, x, y, z, w, d, h, r=0, warm=.1, kinds=(1, 0)):
    with m.at(x, y, z, r): walls(m, w, d, 0, h, warm, up=.035, t=.026, side=lambda k, l: (door(m, 0, 0, .62) if k == 0 else window(m, 0, h*.36, kinds[k % 2], .8)))
def plain(m, x, y, z, t=.6):
    pass
KINDS = []
def kind(f): KINDS.append(f); return f
@kind
def k0(m):  # flat roof with a room on top
    def s(k, l):
        if k == 0: door(m, .17, 0); window(m, -.22, .10, 3, .85)
        for i, x in enumerate((-.26, 0, .26) if k else (-.24, .02, .27)): window(m, x*l/.9, .42, (0, 1, 2)[(i+k) % 3])
        beams(m, l*.92, .612, 9); spout(m, .33*(1 if k % 2 else -1), .66)
    walls(m, .92, .86, PIT, .76, .25, side=s); hut(m, -.20, .685, -.17, .44, .42, .36); rug(m, .25, .765, 0) if False else None
    with m.at(.24, .762, .43): rug(m, 0, .005, 0)
    pot(m, .32, .685, -.25, 1.1); pot(m, .22, .685, -.30, .8, True); pot(m, .34, .685, .02, 1., True)
@kind
def k1(m):  # house around a small garden, green eaves inside
    h = .82; i = .235
    def s(k, l):
        if k == 0: door(m, 0, 1, 1.1)
        for j, x in enumerate((-.32, .32)): window(m, x, .47, (1, 0)[(j+k) % 2])
        if k: window(m, 0, .47, 3); 
        if k: window(m, -.18, .10, 3, .8)
        spout(m, .24, .70)
    walls(m, .97, .97, PIT, h, .10, side=s, top=False, c=.010)
    P = .485
    with m.use('house', .05, dens=.7):
        for k in range(4):
            with m.at(ry=k*pi/2): m.quad((-P+.02, h, P-.0), (P-.02, h, P-.0), (P-.045, h+.016, P-.03), (-P+.045, h+.016, P-.03))
    for k in range(4):
        with m.at(ry=k*pi/2): slope(m, 2*(P-.02), P-.02-i, -.115, P-.02, h+.012, (P-.02-i, P-.02-i))
    with m.use('house', .02, dens=.4):
        for k in range(4):
            with m.at(ry=k*pi/2): m.quad((i, .02, -i), (-i, .02, -i), (-i, h-.10, -i), (i, h-.10, -i))
    with m.use('dado', dens=.6), m.at(0, .02, 0): m.quad((-i, 0, i), (i, 0, i), (i, 0, -i), (-i, 0, -i))
    with m.use('bush', dens=.6), m.at(0, .42, 0): m.ball(.165, 9, 5)
@kind
def k2(m):  # square shrine-like house with a pointed green roof
    def s(k, l):
        if k == 0: door(m, 0, 2, 1.05)
        for x in (-.22, .22): window(m, x, .42, 1)
        if k: window(m, 0, .42, 0)
        beams(m, l*.95, .725, 8, .05)
    walls(m, .80, .80, PIT, .765, .06, side=s, top=False); hip_roof(m, .95, .95, .38, .785)
    with m.use('brassy'), m.at(0, 1.155): m.lathe([(.014, 0), (.030, .016), (.030, .034), (.010, .052), (.018, .066), (.012, .082), (.001, .150)], 7)
@kind
def k3(m):  # tall house on two levels, pergola
    def s(k, l):
        if k == 0: door(m, -.20, 1)
        for i, x in enumerate((-.26, .24)): window(m, x*l/.9, .34, (2, 0)[(i+k) % 2])
        if k: window(m, .02, .08, 3, .8)
        beams(m, l*.9, .505, 8)
    walls(m, .88, .92, PIT, .64, .45, side=s)
    def u(k, l):
        for i, x in enumerate((-.16, .16)): window(m, x, .28, (1, 2)[(i+k) % 2], .95)
        if k == 0: door(m, .0, 0, .72)
        beams(m, l*.9, .520, 6)
    with m.at(-.11, .565, -.15): walls(m, .62, .60, 0, .64, .28, side=u)
    pergola(m, .06, .565, .29, .60, .22); pot(m, .33, .565, -.10, 1.1, True); pot(m, .33, .565, -.22, .9)
    with m.at(-.34, .642, .46): rug(m, 0, .004, 1)
@kind
def k4(m):  # white dome
    def s(k, l):
        if k == 0: door(m, 0, 2, 1.05)
        else: window(m, -.18, .24, 1); window(m, .18, .24, 1)
    walls(m, .84, .84, PIT, .58, .0, side=s, up=.05)
    with m.use('house', 0, dens=.8), m.at(0, .53): m.lathe([(.325, 0), (.325, .10), (.335, .105), (.335, .125), (.318, .13)], 16); m.lathe([(.318, .13), (.322, .19), (.300, .27), (.245, .35), (.160, .415), (.07, .448), (.001, .456)], 16)
    with m.use('brassy'), m.at(0, .980): m.lathe([(.012, 0), (.028, .014), (.028, .032), (.010, .048), (.016, .060), (.010, .074), (.001, .140)], 7)
    with m.only_near(): m.again([(a*.385, .588, b*.385) for a in (-1, 1) for b in (-1, 1)], lambda: merlon(m, .62))
@kind
def k5(m):  # wide house with a turned wood balcony
    def s(k, l):
        if k == 0: door(m, .30, 1); window(m, -.33, .08, 3, .85); window(m, .02, .12, 3, .7)
        for i, x in enumerate((-.32, .32)): window(m, x*l/.98, (.60 if k == 0 else .52), (2, 1)[(i+k) % 2])
        if k: window(m, 0, .52, 0)
        beams(m, l*.92, .775, 9); spout(m, .10, .82)
    walls(m, 1.0, .74, PIT, .92, .16, side=s)
    with m.at(-.16, .42, .37):
        with m.use('mesh', dens=1.1), m.at(0, 0, .055): m.box(.34, .25, .11, faces='flr')
        with m.use('beam', dens=.7):
            m.at(0, 0, 0); 
            with m.at(0, -.020, .055): m.box(.37, .022, .13, faces='flru')
            with m.at(0, .245, .055): m.box(.37, .020, .13, faces='flru')
        with m.only_near(), m.use('beam', dens=.6): m.again([(x, -.075, .045) for x in (-.13, 0, .13)], lambda: m.box(.022, .060, .085, faces='flru'))
        slope(m, .42, .15, .070, .145, .262, (.03, .03))
    hut(m, .25, .845, -.10, .36, .38, .25, kinds=(1, 1)); pot(m, -.30, .845, .16, 1.1, True); pot(m, -.18, .845, .18, .8); pot(m, -.36, .845, -.15, 1., True)
    with m.at(-.05, .845, -.12):  # washing line
        with m.only_near(), m.use('beam', dens=.5):
            for x in (-.30, .10):
                with m.at(x): m.box(.010, .22, .010, faces='fblr')
        for i, (x, c) in enumerate(((-.23, 'cloth'), (-.12, 'cloth2'), (0, 'cloth'))):
            with m.only_near(), m.use(c, dens=.5), m.at(x, .205): m.quad((-.045, -.13, .006), (.045, -.12, .012), (.045, 0, 0), (-.045, 0, 0)); m.quad((.045, -.12, .011), (-.045, -.13, .005), (-.045, 0, -.001), (.045, 0, -.001), dens=.6)
@kind
def k6(m):  # neighbourhood minaret
    def s(k, l):
        if k == 0: door(m, 0, 1, .95)
        for y, q in ((.62, 1), (1.14, 1)): window(m, 0, y, q, 1.15)
        with m.use('merlon', dens=.9), m.at(0, 0, .003): m.rect(-l/2+.02, 1.50, l/2-.02, 1.565)
        with m.use('sebka', dens=.9), m.at(0, 0, .0025): m.rect(-l/2+.07, 1.36, l/2-.07, 1.485) if False else m.rect(-l/2+.07, .88, l/2-.07, 1.08)
    walls(m, .56, .56, PIT, 1.60, .12, side=s, up=.05)
    m.again([(math.cos(g)*x+math.sin(g)*.262, 1.605, -math.sin(g)*x+math.cos(g)*.262, g) for g in (0, pi/2, pi, -pi/2) for x in (0, -.17, .17)], lambda: merlon(m, .95))
    with m.at(0, 1.55):
        def t(k, l):
            window(m, 0, .10, 1, 1.35)
        walls(m, .30, .30, 0, .36, .06, side=t, top=False)
        with m.use('house', 0): m.sweep([(0, .355), (.022, .365), (.022, .380), (-.05, .384)], .15, .15)
        with m.use('scales', dens=.9), m.at(0, .38): m.lathe([(.140, 0), (.150, .04), (.142, .09), (.108, .15), (.055, .19), (.002, .205)], 14)
        with m.use('brassy'), m.at(0, .575): m.lathe([(.012, 0), (.030, .018), (.030, .036), (.010, .054), (.022, .068), (.022, .082), (.008, .096), (.001, .19)], 7)
def town():
    m = Model(11)
    for i, f in enumerate(KINDS):
        with m.part(f'd{i}', i*STEP, 0, 0): f(m)
    return m
def mats():
    import forn as f
    return {'house': f.m_plaster('house', 'rough_plaster_broken', f.HOUSE, (.60, .43, .27), .80, .012, .55, .58), 'taqa': f.m_opening('taqa', 'taqa', WU), 'bab': f.m_opening('bab', 'bab', DU), 'beam': f.m_wood('beam', (.17, .085, .036)), 'roofing': f.m_blocks('roofing', 'clay_plaster', .5, (.52, .40, .27), deep=.004), 'qermoud': f.m_sheet('qermoud', 'qermoud', .046, dirt=.45), 'dado': f.m_sheet('dado', 'dado', .08), 'rug': f.m_rug('rug'), 'rug2': f.m_rug('rug2', (.012, .075, .11), (.62, .30, .06)), 'clay': f.m_plain('clay', (.42, .19, .085)), 'bush': f.m_leafy('bush'), 'reed': f.m_wood('reed', (.42, .30, .15)), 'mesh': f.m_sheet('mesh', 'lattice', .20), 'merlon': f.m_sheet('merlon', 'merlon', .062), 'sebka': f.m_sheet('sebka', 'sebka', .10), 'scales': f.m_sheet('scales', 'scales', .036), 'brassy': f.m_plain('brassy', (.62, .36, .10), .85), 'cloth': f.m_plain('cloth', (.74, .69, .60)), 'cloth2': f.m_plain('cloth2', (.50, .12, .06)), 'plaster': f.m_plaster(), 'tile': f.m_tile()}
GROUNDS = [[(-3+i*STEP-1+3, -.02, 1.9), (-3+i*STEP+1+3, -.02, 1.9), (-3+i*STEP+1+3, -.02, -1.9), (-3+i*STEP-1+3, -.02, -1.9)] for i in range(7)]
def neighbours():
    """a house on each side, so the light at the foot of the walls is the light of a narrow street"""
    out = []
    for i in range(7):
        for dx, dz in ((1.15, 0), (-1.15, 0), (0, 1.35), (0, -1.15)): out += block(i*STEP+dx-.40, i*STEP+dx+.40, -.02, .52, dz-.40, dz+.40)
    return out
if __name__ == '__main__':
    import forn as f
    M = town(); T_ = lambda q: sum(sum(len(a)-2 for a in c.f)*len(c.places) for c in M.charts if q(c)); print('triangles', {t: (T_(lambda c: c.tag == t), T_(lambda c: c.tag == t and not c.near)) for t in sorted(M.origin)})
    if sys.argv[1] == 'look':
        for c in M.charts: k = int(c.tag[1]); o = np.array([(k % 4)*1.55-2.3-k*STEP, 0, -1.7*(k//4)+.0]); c.places = [(p+o, n, l) for p, n, l in c.places]
        f.look(sys.argv[2], M, mats, (1.5, 3.3, 6.5), (0, .35, -.8), (1700, 1000), 30, around=[[(-6, -.02, 6), (6, -.02, 6), (6, -.02, -7), (-6, -.02, -7)]], spp=32)
    else: f.cook('dyour', M, mats, sys.argv[2], size=2048, light=1024, sun=((-.75, .5, .45), (.75, .5, .45), (0, .7, -.7), (0, .7, .7)), around=GROUNDS+neighbours())
