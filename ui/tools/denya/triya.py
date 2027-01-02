# The great chandelier of the Salat page. Sizes match src/lib/three/salat/triya.ts.
#   taj: gilt crown, pierced with a star net, ten ribs over a star lamp; qendil: one glass lamp in its mounts, with the plate that carries the prayer's name and time
#   vase, kewkeb: the glass of the lamp and of the star; link, drop, bead: pieces the page repeats (chains, crystals)
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bni import *
from zowaq import hankin, t488, star
RING, CELLS = 1.02, 24; C = 2*pi*RING/CELLS; HB = C; STAR = .395  # ring radius, star cells around it, height of the pierced band

def tube(m, path, rad, n=8, **k):
    """round bar along a path (points), radius per point"""
    P = np.array(path, float); N = len(P); rad = [rad]*N if np.isscalar(rad) else rad; T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); up = np.array([0, 1., 0]) if abs(T[0][1]) < .9 else np.array([1., 0, 0]); a = np.cross(T[0], up); a /= np.linalg.norm(a); v, uv, L = [], [], 0
    for i in range(N):
        a = a-T[i]*a.dot(T[i]); a /= np.linalg.norm(a); b = np.cross(T[i], a); L += np.linalg.norm(P[i]-P[i-1]) if i else 0
        for j in range(n+1): q = 2*pi*j/n; v.append(P[i]+(a*math.cos(q)+b*math.sin(q))*rad[i]); uv.append((q*max(rad), L))
    m.chart(v, [[i*(n+1)+j+1, (i+1)*(n+1)+j+1, (i+1)*(n+1)+j, i*(n+1)+j] for i in range(N-1) for j in range(n)], uv, True, **k)
def spline(P, n=6):
    """Catmull-Rom through the points"""
    P = [np.array(p, float) for p in P]; P = [2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; out = []
    for i in range(1, len(P)-2):
        for j in range(n): t = j/n; a, b, c, d = P[i-1:i+3]; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[P[-2]]
def wrap(m, shape, R, t, edge=None, step=.05, **k):
    """flat pierced shape (arc length, height) bent round a drum: outside, inside and the cut edges"""
    x0, y0, x1, y1 = shape.bounds; n = max(1, math.ceil((x1-x0)/step)); cut = [shape.intersection(sbox(x0+(x1-x0)*i/n, y0-1, x0+(x1-x0)*(i+1)/n, y1+1)) for i in range(n)]; on = lambda s, y, r: (r*math.sin(s/R), y, r*math.cos(s/R))
    for r, out in ((R+t, True), (R, False)):
        v, uv, f, ix = [], [], [], {}
        for g in cut:
            for p in (g.geoms if hasattr(g, 'geoms') else [g]):
                if p.geom_type != 'Polygon' or p.area < 1e-8: continue
                for q in shapely.constrained_delaunay_triangles(p).geoms:
                    c = [tuple(round(a, 6) for a in z[:2]) for z in list(q.exterior.coords)[:3]]; area = (c[1][0]-c[0][0])*(c[2][1]-c[0][1])-(c[2][0]-c[0][0])*(c[1][1]-c[0][1])
                    if abs(area) < 1e-10: continue
                    for z in c:
                        if z not in ix: ix[z] = len(v); v.append(on(*z, r)); uv.append(z)
                    i = [ix[z] for z in c]; f.append(i if (area > 0) == out else i[::-1])
        m.chart(v, f, uv, True, **k)
    for g in (shape.geoms if hasattr(shape, 'geoms') else [shape]):
        for ring in [g.exterior, *g.interiors]:
            c = list(ring.coords); c = c if ring.is_ccw == (ring is g.exterior) else c[::-1]; v, uv, f, L = [], [], [], 0
            for a, b in zip(c, c[1:]):
                if (abs(a[0]-x0) < 1e-5 and abs(b[0]-x0) < 1e-5) or (abs(a[0]-x1) < 1e-5 and abs(b[0]-x1) < 1e-5): continue
                l = math.dist(a, b); o = len(v); v += [on(*a[:2], R), on(*b[:2], R), on(*b[:2], R+t), on(*a[:2], R+t)]; uv += [(L, 0), (L+l, 0), (L+l, t), (L, t)]; f.append([o, o+1, o+2, o+3]); L += l
            if f: m.chart(v, f, uv, False, **{**k, 'dens': k.get('dens', 1)*.6})
def torus(m, r, t, n=16, k=6, a0=0, a1=2*pi, sy=1., **q):
    """ring in the xy plane (sy stretches it)"""
    N = n+1; v, uv, f = [], [], []
    for i in range(N):
        a = a0+(a1-a0)*i/n
        for j in range(k+1): b = 2*pi*j/k; v.append(((r+t*math.cos(b))*math.cos(a), (r+t*math.cos(b))*math.sin(a)*sy, t*math.sin(b))); uv.append((a*r, b*t))
    f = [[i*(k+1)+j, (i+1)*(k+1)+j, (i+1)*(k+1)+j+1, i*(k+1)+j+1] for i in range(n) for j in range(k)]; m.chart(v, f, uv, True, **q)

def taj(m):
    net = unary_union(hankin(t488(3, 3), 67.5)); cell = net.buffer(.036, join_style=2).intersection(sbox(1, 1, 2, 2)); cell = shapely.affinity.scale(shapely.affinity.translate(unary_union([cell]), -1, -1.5), C, HB, origin=(0, 0))
    with m.use('gold', dens=1.5): m.again([(0, 0, 0, 2*pi*i/CELLS) for i in range(CELLS)], lambda: wrap(m, cell, RING, .012))
    h = HB/2
    with m.use('gold'):
        # mouldings over and under the net, a rope between them
        m.lathe([(RING-.020, h-.014), (RING+.010, h-.016), (RING+.030, h-.006), (RING+.034, h+.008), (RING+.022, h+.016), (RING+.022, h+.028), (RING+.040, h+.040), (RING+.044, h+.052), (RING+.030, h+.062), (RING-.004, h+.064), (RING-.030, h+.056), (RING-.032, h-.010), (RING-.020, h-.014)], 72, cuts=4)
        m.lathe([(RING-.020, -h+.014), (RING-.034, -h+.004), (RING-.034, -h-.050), (RING-.010, -h-.062), (RING+.022, -h-.060), (RING+.040, -h-.048), (RING+.040, -h-.034), (RING+.022, -h-.024), (RING+.022, -h-.012), (RING+.034, -h-.002), (RING+.028, -h+.010), (RING+.008, -h+.016), (RING-.020, -h+.014)], 72, cuts=4)
    with m.use('gold2'): m.lathe([(RING+.0235, h+.0165), (RING+.0265, h+.022), (RING+.0235, h+.0275)], 72, cuts=4, dens=1.3)
    # crest of leaves
    leaf = Polygon([(-.030, 0), (.030, 0), (.034, .018), (.022, .034), (.026, .050), (.014, .066), (0, .098), (-.014, .066), (-.026, .050), (-.022, .034), (-.034, .018)]).buffer(.004).buffer(-.002); hole = Polygon([(0, .020), (.011, .040), (0, .064), (-.011, .040)])
    def crest():
        with m.at(0, h+.058, RING+.006), m.use('gold'):
            g = leaf.difference(hole); m.plate(g, .007)
            with m.at(ry=pi): m.plate(g, .007)
            for r in [g.exterior, *g.interiors]: c = list(r.coords); c = c if r.is_ccw else c[::-1]; m.rim(c if r is not g.exterior else c[::-1], -.007, .007, smooth=False, inside=r is not g.exterior)
    m.again([(0, 0, 0, 2*pi*i/40) for i in range(40)], crest)
    # ten ribs that close over the star, each with a curl at its foot and a pearl on its back
    rib = spline([(0, h+.050, RING-.012), (0, h+.130, RING+.018), (0, h+.235, RING-.060), (0, h+.315, RING-.270), (0, h+.370, RING-.520), (0, h+.440, RING-.740), (0, h+.560, RING-.880), (0, h+.680, .085)], 5)
    def ribs():
        with m.use('gold'):
            tube(m, rib, [.019-.006*i/len(rib) for i in range(len(rib))], 8)
            curl = [(0, h+.245+.052*(1-t)*math.cos(-pi/2+2.6*pi*t)+.020, RING-.085-.052*(1-t)*math.sin(-pi/2+2.6*pi*t)-.030) for t in np.linspace(0, .86, 18)]; tube(m, curl, [.011-.005*i/18 for i in range(18)], 6)
            for i, r in ((9, .024), (15, .020), (21, .017)):
                with m.at(rib[i][0], rib[i][1]+.010, rib[i][2]): m.ball(r, 10, 6)
    m.again([(0, 0, 0, 2*pi*i/10) for i in range(10)], ribs)
    # hub over the ribs, ribbed onion, eye of the chain
    y = h+.655
    with m.use('gold'):
        m.lathe([(.030, y-.030), (.085, y-.026), (.112, y-.006), (.112, y+.014), (.088, y+.030), (.070, y+.038)], 32)
        m.lathe([(.064, y+.036), (.094, y+.062), (.104, y+.096), (.092, y+.136), (.062, y+.172), (.030, y+.198), (.016, y+.222), (.026, y+.232), (.016, y+.242), (.010, y+.256)], 40, flute=lambda a, j: 1+(.050*math.cos(10*a) if 0 < j < 5 else 0))
    with m.at(0, y+.284), m.use('gold'): torus(m, .026, .0075, 18, 8)
    # baluster under the star
    with m.use('gold'):
        P = [(.010, .190), (.016, .170), (.016, .080), (.050, .066), (.058, .050), (.034, .034), (.026, .010), (.066, -.020), (.082, -.052), (.070, -.086), (.032, -.120), (.024, -.170), (.040, -.190), (.040, -.204), (.026, -.222), (.062, -.262), (.100, -.318), (.106, -.362), (.084, -.408), (.040, -.440), (.022, -.466), (.034, -.482), (.030, -.500), (.012, -.520), (.008, -.546)]; m.lathe(P[::-1], 32, flute=lambda a, j: 1+(.030*math.cos(16*a) if 3 <= j <= 6 else 0))
    # five S arms carry the small ring and reach the hooks
    arm = spline([(0, -.300, .085), (0, -.395, .230), (0, -.380, .400), (0, -.270, .560), (0, -.215, .740), (0, -.245, .900), (0, -.205, RING+.004)], 6)
    def arms():
        with m.use('gold'):
            tube(m, arm, [.021-.005*abs(2*i/len(arm)-1) for i in range(len(arm))], 8)
            for c, r, s, a0, turns in (((-.330, .330), .070, 1, -.2, 1.25), ((-.160, .700), .055, -1, 2.9, 1.2)):
                q = [(0, c[0]+r*(1-.80*t)*math.sin(a0+s*2*pi*turns*t), c[1]+r*(1-.80*t)*math.cos(a0+s*2*pi*turns*t)) for t in np.linspace(0, 1, 22)]; tube(m, q, [.012-.005*i/22 for i in range(22)], 6)
            with m.at(0, -.236, RING+.006): torus(m, .022, .0075, 14, 7, sy=1.2)
            with m.at(0, -.196, RING+.006): m.ball(.022, 12, 7)
    m.again([(0, 0, 0, 2*pi*i/5) for i in range(5)], arms)
    with m.at(0, -.275), m.use('gold3'): m.lathe([(.410, -.030), (.424, -.030), (.424, .030), (.410, .030)], 48, cuts=2, smooth=False)
    with m.at(0, -.275), m.use('gold'):
        for s in (-1, 1): m.lathe([(.404, s*.030-.010), (.430, s*.030-.008), (.436, s*.030), (.430, s*.030+.008), (.404, s*.030+.010)], 48)
def moravian(m, R=.235, r=.118):
    """star lamp: 26 points, glass between gilt bars"""
    d = r; a = d*(math.sqrt(2)-1); faces = []
    for ax in range(3):
        for s in (1, -1):
            o = [(ax+1) % 3, (ax+2) % 3]; c = np.zeros(3); c[ax] = s*d; q = []
            for u, v in ((1, 1), (-1, 1), (-1, -1), (1, -1)): p = c.copy(); p[o[0]] = u*a; p[o[1]] = v*a; q.append(p)
            faces.append(q)
    for i in range(3):
        for j in range(i+1, 3):
            k = 3-i-j
            for s in (1, -1):
                for t in (1, -1):
                    q = []
                    for e, w in ((0, 1), (0, -1), (1, -1), (1, 1)): p = np.zeros(3); p[i], p[j] = (s*d, t*a) if e == 0 else (s*a, t*d); p[k] = w*a; q.append(p)
                    faces.append(q)
    for s in (1, -1):
        for t in (1, -1):
            for w in (1, -1): faces.append([np.array([s*d, t*a, w*a]), np.array([s*a, t*d, w*a]), np.array([s*a, t*a, w*d])])
    return [(q, np.mean(q, 0)/np.linalg.norm(np.mean(q, 0))*(R if len(q) == 4 else R*.86)) for q in faces]
def kewkeb(m, metal):
    with m.at(0, STAR, 0):
        seen = set()
        for q, tip in moravian(m):
            n = len(q)
            for i in range(n):
                a, b = q[i], q[(i+1) % n]
                if np.cross(b-a, tip-a).dot(np.mean(q, 0)) < 0: a, b = b, a
                if not metal:
                    with m.use('clear'): l = np.linalg.norm(b-a); h = np.linalg.norm(tip-(a+b)/2); m.chart([a, b, tip], [[0, 1, 2]], [(0, 0), (l, 0), (l/2, h)], dens=.5)
                else:
                    with m.use('gold'):
                        tube(m, [q[i], tip], [.0042, .0026], 5, dens=.5); k = tuple(sorted((tuple(np.round(a, 4)), tuple(np.round(b, 4)))))
                        if k not in seen: seen.add(k); tube(m, [a, b], .0042, 5, dens=.5)

# ---- one lamp. y = 0 is its foot; HOOK: the ring at the top
VASE = [(.126, .012), (.100, .030), (.079, .052), (.073, .072), (.090, .096), (.140, .128), (.196, .170), (.236, .222), (.252, .280), (.246, .336), (.218, .392), (.176, .440), (.142, .476), (.130, .504), (.135, .540), (.155, .600), (.184, .668), (.218, .738), (.250, .798), (.262, .822)]
HOOK, PW, PH, PY = 1.370, .88, .375, -.305
def vase(m):
    cut = lambda a, b: [(r, y) for r, y in VASE if a-1e-6 <= y <= b+1e-6]; L = 2*pi*.252
    with m.use('clear'): m.lathe(cut(.012, .096), 40)
    with m.use('gilt', dens=1.5): m.lathe(cut(.096, .440), 48, cuts=2)
    with m.use('clear'): m.lathe(cut(.440, .600), 48)
    with m.use('gilt2', dens=1.5): m.lathe(cut(.600, .822), 48, cuts=2)
def qendil(m):
    band = lambda r, y, w=.012, t=.006, n=48: m.lathe([(r-.002, y-w), (r+t*.7, y-w*.8), (r+t, y-w*.35), (r+t, y+w*.35), (r+t*.7, y+w*.8), (r-.002, y+w)], n)
    with m.use('gold'):
        band(.092, .096, .010, .008); band(.175, .440, .009, .007); band(.130, .508, .014, .010); band(.155, .600, .008, .006)
        # foot
        m.lathe([(.060, -.020), (.108, -.018), (.136, -.010), (.142, .004), (.132, .016), (.118, .022), (.100, .024)], 40)
        # rim
        m.lathe([(.256, .806), (.268, .808), (.274, .818), (.274, .830), (.266, .840), (.254, .840), (.250, .828), (.254, .812)], 56)
    # handles and the chains that gather in the cap
    def handle():
        with m.use('gold'):
            with m.at(0, .372, .236, pi/2): torus(m, .034, .0085, 14, 6, a0=-.3, a1=pi+.9, sy=1.1)
            with m.at(0, .352, .248): m.ball(.014, 8, 5)
            a, b = np.array([0, .402, .270]), np.array([0, 1.196, .078]); n = 15
            for i in range(n):  # fine links
                p = a+(b-a)*(i+.5)/n
                with m.at(*p, pi/2 if i % 2 else 0, rx=-math.atan2(a[2]-b[2], b[1]-a[1])): torus(m, .0135, .0036, 10, 4, sy=2.0, dens=.35)
    m.again([(0, 0, 0, 2*pi*i/6) for i in range(6)], handle)
    with m.use('gold'):
        m.lathe([(.030, 1.176), (.086, 1.180), (.096, 1.192), (.092, 1.204), (.076, 1.212)], 32); m.lathe([(.072, 1.210), (.078, 1.232), (.068, 1.262), (.042, 1.290), (.020, 1.306), (.014, 1.320), (.022, 1.328), (.012, 1.338)], 32, flute=lambda a, j: 1+(.05*math.cos(8*a) if 0 < j < 4 else 0))
        with m.at(0, HOOK-.010): torus(m, .022, .0065, 16, 7)
        # cup and wick holder
        m.lathe([(.001, .300), (.050, .306), (.064, .322), (.066, .345), (.058, .348), (.050, .330)], 24); m.lathe([(.006, .340), (.006, .390), (.001, .392)], 8)
    # plate: gilt frame round the enamel, hung from the foot by two links
    a, b, r = PW/2, PH/2, .046; arc_ = lambda cx, cy, t0, t1: [(cx+r*math.cos(t), cy+r*math.sin(t)) for t in np.linspace(t0, t1, 7)]; O = Polygon(arc_(a, b, -pi/2, -pi)+arc_(-a, b, 0, -pi/2)+arc_(-a, -b, pi/2, 0)+arc_(a, -b, pi, pi/2)); I = sbox(-a+.050, -b+.050, a-.050, b-.050)
    with m.at(0, PY):
        with m.use('gold'):
            m.plate(O.difference(I.buffer(.012, join_style=2)), .017); c = list(O.exterior.coords); c = c if O.exterior.is_ccw else c[::-1]; m.rim(c, -.017, .017, smooth=False, inside=False)
            i2 = I.buffer(.012, join_style=2); x, y = a-.038, b-.038; q = a-.050, b-.050
            for (sx, sy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if sx: m.quad(*[(sx*u, v*w, z) for (u, v, z), w in zip(((x, -y, .017), (x, y, .017), (q[0], q[1], .006), (q[0], -q[1], .006)) if sx > 0 else ((x, y, .017), (x, -y, .017), (q[0], -q[1], .006), (q[0], q[1], .006)), (1,)*4)])
                else: m.quad(*(((x, sy*y, .017), (-x, sy*y, .017), (-q[0], sy*q[1], .006), (q[0], sy*q[1], .006)) if sy > 0 else ((-x, sy*y, .017), (x, sy*y, .017), (q[0], sy*q[1], .006), (-q[0], sy*q[1], .006))))
            for s in (-1, 1):
                with m.at(0, s*(b-.003), .004): m.ball(.021, 12, 7)
                with m.at(s*(a-.003), -.021, .004): m.ball(.021, 12, 7)
            line = I.buffer(.030, join_style=2).difference(I.buffer(.025, join_style=2)); m.plate(line, .0205)
        with m.use('gold3', dens=.7), m.at(ry=pi): m.plate(O, .017)
        for s in (-1, 1):
            with m.use('gold'):
                p0, p1 = np.array([s*.055, b+.004, 0]), np.array([s*.070, -PY-.030, 0]); n = 3
                for i in range(n):
                    with m.at(*(p0+(p1-p0)*(i+.5)/n), pi/2 if i % 2 else 0): torus(m, .0125, .0036, 10, 4, sy=2.1, dens=.35)

def small(m):
    with m.part('link', 9, 0, 0), m.use('gold'): torus(m, .0165, .0052, 10, 5, sy=2.0, dens=.6)
    with m.part('drop', 10, 0, 0), m.use('clear', dens=.5):
        Y = [(0, .0), (.013, -.012), (.0225, -.046), (.0165, -.084), (0, -.125)]; n = 8
        for j in range(4):
            for i in range(n):
                a, b = 2*pi*i/n, 2*pi*(i+1)/n; (r0, y0), (r1, y1) = Y[j], Y[j+1]; q = [(r1*math.sin(a), y1, r1*math.cos(a)), (r1*math.sin(b), y1, r1*math.cos(b)), (r0*math.sin(b), y0, r0*math.cos(b)), (r0*math.sin(a), y0, r0*math.cos(a))]; q = q[2:]+q[:1] if r1 == 0 else q[:3] if r0 == 0 else q; m.chart(q, [list(range(len(q)))], [(p[0], p[1]) for p in q])
    with m.part('bead', 11, 0, 0), m.use('clear', dens=.5):
        n = 7; Y = [(0, .0165), (.0125, .0095), (.0165, 0), (.0125, -.0095), (0, -.0165)]
        for j in range(4):
            for i in range(n):
                a, b = 2*pi*i/n, 2*pi*(i+1)/n; (r0, y0), (r1, y1) = Y[j], Y[j+1]; q = [(r1*math.sin(a), y1, r1*math.cos(a)), (r1*math.sin(b), y1, r1*math.cos(b)), (r0*math.sin(b), y0, r0*math.cos(b)), (r0*math.sin(a), y0, r0*math.cos(a))]; q = q[2:]+q[:1] if r1 == 0 else q[:3] if r0 == 0 else q; m.chart(q, [list(range(len(q)))], [(p[0], p[1]) for p in q])
def chandelier():
    m = Model(5)
    with m.part('taj'): taj(m); kewkeb(m, True)
    with m.part('kewkeb'): kewkeb(m, False)
    with m.part('qendil', 4, 0, 0): qendil(m)
    with m.part('vase', 4, 0, 0): vase(m)
    small(m); return m
def mats():
    import forn as f
    u = 2*pi*.252/8; return {'gold': f.m_gold(), 'gold2': f.m_gold('gold2', 'merlon', .0111*2, .5), 'gold3': f.m_gold('gold3', 'gebs', .060, .9), 'clear': f.m_clear(), 'gilt': f.m_gilt('gilt', 'gebs', u, (0, .30)), 'gilt2': f.m_gilt('gilt2', 'frieze', 2*pi*.252/6, (0, .06), .30, .46)}
if __name__ == '__main__':
    import forn as f
    M = chandelier(); print('triangles', M.size, {t: sum(sum(len(q)-2 for q in c.f)*len(c.places) for c in M.charts if c.tag == t) for t in {c.tag for c in M.charts}})
    if sys.argv[1] == 'taj': f.look(sys.argv[2], M, mats, (0, -.35, 4.2), (0, .20, 0), (1300, 1000), 30, spp=24, sun=(-.4, .6, .8), world=.8)
    elif sys.argv[1] == 'qendil': f.look(sys.argv[2], M, mats, (4.3, .25, 4.2), (4, .44, 0), (800, 1300), 30, spp=24, sun=(-.4, .6, .8), world=.8)
    else: f.cook('triya', M, mats, sys.argv[2], size=2048, light=1024, spp=(12, 6, 64), q=(62, 62, 64))
