# The street of the Nawafil page: 16 small houses, one for each prayer, with as many lit windows as rak'at. Same plans as PLANS in src/lib/three/nawafil/derb.ts (kept in step by hand).
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from som3a import band, bracket, carved, dome, finial, lantern, merlon, shaft, mats as base_mats
from jami3 import block, fountain, starry
from dyour import opening, mats as town_mats, DU
D, G, F, DEEP, STEP, DW, DH = .82, .47, .37, .055, 4.0, .27, .37
P_ = lambda floors, roof, tint, w, lit=2, doors=1, extra='': dict(floors=floors, roof=roof, tint=tint, w=w, lit=lit, doors=doors, extra=extra)
PLANS = {
    'rawatib': P_([4, 4, 4], 'dome', 0, 1.34, 12), 'fajr': P_([2], 'hip', 1, .92), 'asr': P_([2, 2], 'flat', 2, .92), 'duha': P_([4, 4], 'hip', 0, 1.30), 'witr': P_([2, 1], 'dome', 3, .94, 3), 'qiyam': P_([2, 2, 2], 'flat', 1, .90),
    'wudu': P_([2], 'flat', 3, .94, extra='khessa'), 'masjid': P_([2], 'hip', 0, .98, extra='som3a'), 'jumua': P_([2, 2], 'dome', 0, .96, 4, extra='som3a'), 'istikhara': P_([2], 'flat', 2, 1.10, doors=2), 'tawba': P_([2], 'dome', 1, .92),
    'safar': P_([2], 'flat', 1, .96, extra='khayma'), 'kusuf': P_([2], 'dome', 3, 1.04, extra='9obba'), 'istisqa': P_([2], 'hip', 2, .96, extra='khessa'), 'tarawih': P_([2, 2, 2], 'dome', 0, .98, extra='som3a'), 'eid': P_([2], 'hip', 3, 1.02, extra='rayat')}
TINT = ('cream', 'ochre', 'mint', 'blue')
def merlons(m, w, n, z=0):
    k = w/n/.140
    m.again([((i-(n-1)/2)*w/n, 0, z) for i in range(n)], lambda: merlon(m, k))
def jamour(m, k):
    with m.use('brass'): m.lathe([(.004*k, 0), (.024*k, .010*k), (.030*k, .024*k), (.022*k, .040*k), (.006*k, .050*k), (.018*k, .062*k), (.018*k, .076*k), (.005*k, .086*k), (.011*k, .096*k), (.004*k, .106*k), (.001*k, .150*k)], 10)
def wall_lamp(m):
    with m.use('brass'): m.lathe([(.003, .125), (.006, .118), (.030, .098), (.036, .092), (.034, .088)], 8); m.lathe([(.001, -.014), (.012, .004), (.028, .016), (.030, .022)], 8); m.quad((-.004, .112, -.034), (.004, .112, -.034), (.004, .120, 0), (-.004, .120, 0))
    with m.use('glow', glow=2): m.lathe([(.026, .020), (.034, .055), (.030, .092)], 8)
def house(m, p):
    W, wall = p['w'], TINT[p['tint']]; y = .05; lit = p['lit']; doors = (-.25, .25) if p['doors'] == 2 else (0,)
    with m.use('white', dens=.8), m.at(0, 0, -D/2+.03): m.box(W+.12, .05, D+.16, faces='flrt', b=.008)
    def side(y0, h, deco=0):
        for s in (1, -1):
            with m.at(s*W/2, y0, -D/2, s*pi/2):
                with m.use(wall, .1, dens=.62): m.rect(-D/2, 0, D/2, h)
                if deco == 1:
                    with m.use('gebs', dens=.6): m.rect(-.20, .115, .20, .285, .004)
                    with m.use('white', dens=.6): [m.rect(a, b, c, d, .010) for a, b, c, d in ((-.215, .100, .215, .115), (-.215, .285, .215, .300), (-.215, .115, -.200, .285), (.200, .115, .215, .285))]
                if deco == 2:
                    with m.use('zellige2', dens=.6): m.rect(-D/2, 0, D/2, .145, .006)
                    with m.use('brass'): m.quad((-D/2, .145, .009), (D/2, .145, .009), (D/2, .158, .009), (-D/2, .158, .009))
    # ---- ground floor: carved door, mosaic foot, lamps
    with m.at(0, y):
        fr = None if p['doors'] == 2 else (-.225, .01, .225, .455)
        carved(m, W, G, [(x, 0, DW, DH) for x in doors], wall=(wall, .2), frame=fr, panel='gebs', deep=DEEP, ring=(.026, .013), inner=('plaster', .1))
        for x in doors:
            with m.at(x, .0, -DEEP+.004), m.use('bab', dens=1.2): opening(m, len(p['floors']) % 3 if p['doors'] == 1 else (1 if x < 0 else 2), DU, 1.80, [(.06, 0), (.94, 0), (.94, 1.18), (.06, 1.18)])
            with m.at(x, -.004, .070), m.use('white'): m.box(DW+.12, .030, .15, faces='flrt', b=.006)
        edges = [-W/2]+[q for x in doors for q in (x-DW/2-(.092 if fr else .030), x+DW/2+(.092 if fr else .030))]+[W/2]
        for a, b in zip(edges[::2], edges[1::2]):
            if b-a > .03:
                with m.use('zellige2'): m.rect(a, 0, b, .145, .006)
                with m.use('brass'): m.quad((a, .145, .009), (b, .145, .009), (b, .157, .009), (a, .157, .009))
        m.again([(0, .24, .036)] if p['doors'] == 2 else [(s*(W/2-.115), .24, .036) for s in (1, -1)], lambda: wall_lamp(m))
    side(y, G, 2); y += G
    # ---- one window for each rak'a
    for j, n in enumerate(p['floors']):
        bd = .055; ww = min(.20, ((W-.12)/n)*.66); st = min(.32, (W-.12)/n); wh = .235; X = [(i-(n-1)/2)*st for i in range(n)]
        with m.at(0, y):
            band(m, -W/2, W/2, .010, bd-.004, .008, 'frieze' if j % 2 == 0 else 'zellige2')
            for s in (1, -1):
                with m.at(s*W/2, 0, -D/2, s*pi/2), m.fine(.6): band(m, -D/2, D/2, .010, bd-.004, .006, 'frieze' if j % 2 == 0 else 'zellige2')
            with m.at(0, bd):
                carved(m, W, F-bd, [(x, .030, ww, wh) for x in X], wall=(wall, .06), deep=DEEP, ring=(.015, .008), inner=('plaster', .1))
                order = sorted(range(n), key=lambda i: abs(X[i]))
                def sill():
                    with m.use('white'): m.box(ww+.050, .013, .042, faces='flrtu', b=.003)
                m.again([(X[i], .016, .014) for i in order], sill)
                for i, x in enumerate(X):
                    on = 1 if lit > 0 else 0; lit -= 1
                    with m.use('glow', glow=on), m.at(x, .030, -DEEP+.004): m.quad((-ww/2, 0, 0), (ww/2, 0, 0), (ww/2, wh, 0), (-ww/2, wh, 0), uv=[(-.5, 0), (.5, 0), (.5, wh/ww), (-.5, wh/ww)])
        side(y+bd, F-bd, 1); y += F
    # ---- roof
    if p['roof'] == 'hip':
        with m.at(0, y, -D/2):
            with m.use('wood', dens=.7): m.box(W+.17, .022, D+.17, faces='flru')
            with m.at(0, .020): m.hip(W+.19, D+.19, .30, W*.45, pitch=.050, long=.100, seg=3, seed=5)
            m.again([(((i-(n-1)/2))*.12, -.045, D/2+.035) for n in (int(W/.12),) for i in sorted(range(n), key=lambda i: abs(i-(n-1)/2))], lambda: bracket(m))
            with m.at(0, .335): jamour(m, .9)
    else:
        with m.at(0, y, -D/2):
            with m.use('roofing', dens=.35), m.at(0, .004, 0, rx=-pi/2): m.plate(sbox(-W/2+.04, -D/2, W/2-.04, D/2-.04))
        with m.at(0, y), m.use(wall, .05, dens=.6):
            m.rect(-W/2, 0, W/2, .030); m.quad((-W/2, .030, 0), (W/2, .030, 0), (W/2-.045, .030, -.045), (-W/2+.045, .030, -.045))
            for s in (1, -1):
                with m.at(s*W/2, 0, -D/2, s*pi/2): m.rect(-D/2, 0, D/2, .030); m.quad((-D/2, .030, 0), (D/2, .030, 0), (D/2-.045, .030, -.045), (-D/2+.045, .030, -.045))
        with m.at(0, y+.030): merlons(m, W, round(W/.150), -.023)
        for s in (1, -1):
            with m.at(s*(W/2-.023), y+.030, -D/2-.02, s*pi/2): merlons(m, D-.10, 5)
        if p['roof'] == 'dome':
            r = min(.30, W*.30)
            with m.at(0, y+.004, -D*.52):
                with m.use(wall, .04, dens=.8): m.box(r*2.14, .105, r*2.14, faces='flrt')
                with m.at(0, .105): dome(m, r*.94, r*1.18, 12, tip=.45)
        else:
            with m.at(W*.18, y+.004, -D*.62):
                with m.use(wall, .04, dens=.6): m.box(.34, .155, .32, faces='flr')
                with m.at(0, .155): m.hip(.42, .40, .13, 0, pitch=.045, long=.09, seg=3, seed=8)
    x = p['extra']
    if x == 'som3a':
        H = y+(.62 if p['roof'] == 'hip' else .52); a = .23
        with m.at(W/2-.13, .03, -D+.10):
            def f(): 
                with m.at(0, 0, a/2):
                    with m.use(wall, .1, dens=.7): m.rect(-a/2, 0, a/2, H)
                    with m.use('sebka', dens=.8): m.rect(-a/2+.030, H*.40, a/2-.030, H*.66, .004); m.rect(-a/2+.030, H*.68, a/2-.030, H-.115, .004)
                    band(m, -a/2, a/2, H-.095, H-.020, .007, 'zellige2')
            m.again([(0, 0, 0, k*pi/2) for k in (0, 1, 3, 2)], f)
            with m.at(0, H):
                with m.use(wall, dens=.4): m.quad((-a/2, 0, a/2), (a/2, 0, a/2), (a/2, 0, -a/2), (-a/2, 0, -a/2))
                m.again([(c*.075+e*(a/2-.018), 0, -c*0+(a/2-.018)*g, r) for g, e, r in ((1, 0, 0), (-1, 0, pi)) for c in (0, -1, 1)]+[(g*(a/2-.018), 0, c*.075, g*pi/2) for g in (1, -1) for c in (0, -1, 1)], lambda: merlon(m, .52))
                with m.use(wall, .03): m.box(.125, .13, .125, faces='flrb')
                with m.at(0, .13): dome(m, .070, .092, 8, tip=.75)
    if x == 'khessa':
        with m.at(-W/2+.15, .012, .235, k=.30): fountain(m)
    if x == 'khayma':
        w, d, h, n = W*.98, .25, .10, 8
        with m.at(0, .05+G-.030, .014):
            for i in range(n):
                q = -w/2+w*i/n; b = q+w/n; mid = (q+b)/2
                with m.use('cloth' if i % 2 else 'green', dens=.7): m.quad((q, -h, d), (b, -h, d), (b, 0, 0), (q, 0, 0)); m.quad((b, -h-.002, d), (q, -h-.002, d), (q, -.002, 0), (b, -.002, 0), dens=.4); m.chart([(q, -h, d), (q, -h-.024, d+.004), (q+w/n*.2, -h-.038, d+.005), (mid, -h-.044, d+.006), (b-w/n*.2, -h-.038, d+.005), (b, -h-.024, d+.004), (b, -h, d)], [[0, 1, 2, 3, 4, 5, 6]], [(q, -h), (q, -h-.024), (q+w/n*.2, -h-.038), (mid, -h-.044), (b-w/n*.2, -h-.038), (b, -h-.024), (b, -h)])
            with m.use('brass'): m.again([(s*w/2.04, -G+.03, d-.012) for s in (1, -1)], lambda: m.lathe([(.016, 0), (.016, .010), (.009, .014), (.009, G-.03-h)], 7))
    if x == 'rayat':
        pt = lambda k: ((k/10-.5)*(W-.04), .05+G-.015-math.sin(k/10*pi)*.06)
        for i in range(11):
            a, b = pt(i)
            with m.at(a, b, .058, rx=.10):
                with m.use(('green', 'cloth', 'gold')[i % 3], dens=.8): m.chart([(-.027, 0, 0), (0, -.080, 0), (.027, 0, 0)], [[0, 1, 2]], [(-.027, 0), (0, -.080), (.027, 0)]); m.chart([(.027, 0, -.001), (0, -.080, -.001), (-.027, 0, -.001)], [[0, 1, 2]], [(-.027, 0), (0, -.080), (.027, 0)], dens=.4)
            if i < 10:
                c, d_ = pt(i+1)
                with m.use('wood', dens=.4): m.quad((a, b-.003, .056), (c, d_-.003, .056), (c, d_+.004, .056), (a, b+.004, .056))
    if x == '9obba':
        for s in (-1, 1):
            with m.at(s*W*.36, y+.030, -D*.24):
                with m.use(wall, .03, dens=.6): m.box(.17, .040, .17, faces='flrt')
                with m.at(0, .040): dome(m, .078, .100, 8, tip=.70)
def street():
    m = Model(21)
    for i, (n, p) in enumerate(PLANS.items()):
        with m.part(n, i*STEP, 0, 0): house(m, p)
    return m
def mats():
    import forn as f
    B, T = base_mats(), town_mats(); M = {k: B[k] for k in ('plaster', 'white', 'zellige2', 'sebka', 'gebs', 'frieze', 'wood', 'voussoir', 'scales', 'tile') if k in B}; M.update({k: T[k] for k in ('bab', 'roofing')})
    M.update({'cream': f.m_plaster('cream', a=(.84, .72, .52), b=(.60, .42, .25)), 'ochre': f.m_plaster('ochre', 'rough_plaster_broken', (.72, .50, .29), (.55, .34, .18), .80, .012), 'mint': f.m_plaster('mint', 'rough_plaster_broken', (.52, .64, .47), (.55, .48, .33), .80, .010), 'blue': f.m_plaster('blue', 'rough_plaster_broken', (.50, .64, .64), (.52, .50, .40), .80, .010), 'zellige2': f.m_sheet('zellige2', 'zellige', .050), 'cloth': f.m_plain('cloth', (.78, .69, .52)), 'green': f.m_plain('green', (.014, .150, .090)), 'gold': f.m_plain('gold', (.66, .38, .08)), 'scales': f.m_sheet('scales', 'scales', .040, dirt=.5)}); return M
FLOOR = [[(i*STEP-1.4, -.002, 1.2), (i*STEP+1.4, -.002, 1.2), (i*STEP+1.4, -.002, -1.4), (i*STEP-1.4, -.002, -1.4)] for i in range(16)]
SUN = (-.52, .62, .66)
if __name__ == '__main__':
    import forn as f
    M = street(); T_ = lambda t: sum(sum(len(a)-2 for a in c.f)*len(c.places) for c in M.charts if c.tag == t); print('triangles', M.size, {t: T_(t) for t in M.origin}); print('materials', sorted({c.mat for c in M.charts}))
    if sys.argv[1] == 'look':
        ids = list(PLANS)
        for c in M.charts: k = ids.index(c.tag); o = np.array([(k % 6)*1.62-4.05-k*STEP, 0, -2.0*(k//6)]); c.places = [(p+o, n, l) for p, n, l in c.places]
        f.look(sys.argv[2], M, mats, (1.0, 5.2, 9.0), (0, .55, -1.6), (1800, 1200), 36, sun=SUN, around=[[(-7, -.002, 6), (7, -.002, 6), (7, -.002, -8), (-7, -.002, -8)]], spp=16)
    else: f.cook('derb', M, mats, sys.argv[2], size=2048, light=1024, direct=SUN, around=FLOOR, lightonly=sys.argv[1] == 'light')
