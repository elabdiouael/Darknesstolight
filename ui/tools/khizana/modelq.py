# L-qoubba: a six sided kiosk that turns, one khatma per side. One side is modelled (facing +z) and repeated six times.
from model import *
A = 1.06; T30 = math.tan(pi/6); HW = A*T30; RR = A/math.cos(pi/6); TOP = 1.76; BAND = 1.93; CORN = 2.11; BASE = -.44; QFLOOR = BASE-.17
def rot6(p, k): a = k*pi/3; return (p[0]*math.cos(a)+p[2]*math.sin(a), p[1], -p[0]*math.sin(a)+p[2]*math.cos(a))
BOOK = dict(s=(.66/.66, 1.06, .165/.31), lean=math.radians(7), at=(0, .186, .955))
def side():
    wood, relief, brass, cloth, dome = (Build(n) for n in ('qwood', 'qrelief', 'qbrass', 'qcloth', 'qdome'))
    def ring(b, prof, y, a=A):
        h = a*T30; b.sweep(prof, [((-h, y, a), (-T30, 0, 1)), ((h, y, a), (T30, 0, 1))])
    # plinth
    ring(wood, [(.03, 0), (.03, -.34)], -.06)
    ring(wood, [(-.10, .0), (.074, 0), (.088, -.006), (.094, -.018), (.088, -.030), (.074, -.035), (.062, -.038), (.050, -.050), (.044, -.066), (.030, -.080), (.030, -.092)], 0)
    ring(wood, [(.028, .10), (.036, .086), (.044, .070), (.062, .060), (.078, .048), (.086, .032), (.086, .020), (.100, .012), (.112, 0), (.112, -.040), (.100, -.052), (-.1, -.052)], BASE+.05)
    w, h, y = 2*HW-.13, .20, -.215; wood.frame(w, h, [(u*.8, v*.8) for u, v in OVOLO], (0, y, A+.030))
    relief.strap(girih(-w/2+.034, y-h/2+.034, w/2-.034, y+h/2-.034, .135), .0075, [(1.35, 0), (1.05, .011), (.7, .015)], A+.031, dome=.0015)
    brass.slab(star(0, y, .052), A+.042, A+.056, .004); brass.lathe([(.028, 0), (.024, .007), (.013, .010), (.012, .02), (.018, .027), (.016, .035), (0, .039)], (0, y, A+.054), 24, 'z')
    foot = [(.0, 0), (.046, 0), (.052, .009), (.046, .020), (.036, .026), (.050, .050), (.066, .078), (.070, .102), (.058, .126), (.044, .138), (.054, .148), (.058, .162), (0, .168)]
    wood.lathe(foot, (-HW*.97, QFLOOR, A*.97), 28)
    # niche: floor, velvet walls, ceiling
    zb = .36; wb = zb*T30; wf = HW-.02; zf = A-.03
    wood.add([(-HW, .0, A), (HW, .0, A), (wb, .0, zb), (-wb, .0, zb)], [[0, 1, 2, 3]], grain=(1, 0, 0))
    wood.add([(-HW, TOP+.02, A-.05), (HW, TOP+.02, A-.05), (wb, TOP+.02, zb), (-wb, TOP+.02, zb)], [[3, 2, 1, 0]], grain=(1, 0, 0))
    H = TOP+.02; L = math.hypot(wf-wb, zf-zb); cloth.add([(-wb, 0, zb), (wb, 0, zb), (wb, H, zb), (-wb, H, zb)], [[0, 1, 2, 3]], uv=[(L, 0), (L+2*wb, 0), (L+2*wb, H), (L, H)])
    cloth.add([(-wf, 0, zf), (-wb, 0, zb), (-wb, H, zb), (-wf, H, zf)], [[0, 1, 2, 3]], uv=[(0, 0), (L, 0), (L, H), (0, H)])
    cloth.add([(wb, 0, zb), (wf, 0, zf), (wf, H, zf), (wb, H, zb)], [[0, 1, 2, 3]], uv=[(L+2*wb, 0), (2*L+2*wb, 0), (2*L+2*wb, H), (L+2*wb, H)])
    # arch screen
    ow = HW-.035; ap = .455; opening = Polygon([(-ap, -.1), (ap, -.1)]+foils(-ap, ap, 1.13, .44, 7, 8)).buffer(0); pan = sbox(-ow, .001, ow, TOP).difference(opening); pan = pan if pan.geom_type == 'Polygon' else max(pan.geoms, key=lambda g: g.area)
    cc = lambda P: [(x, y) for x, y in (list(P.exterior.coords)[:-1] if P.exterior.is_ccw else list(P.exterior.coords)[:-1][::-1])]
    wood.slab(cc(pan), A-.062, A-.004, .007, grain=(0, 1, 0), seg=2); wood.slab(cc(pan)[::-1], -(A-.03), -(A-.062), 0, grain=(0, 1, 0)) if False else None
    trim = opening.buffer(.024, join_style=1).difference(opening).intersection(sbox(-ow, .012, ow, TOP)).simplify(.0015); trim = trim if trim.geom_type == 'Polygon' else max(trim.geoms, key=lambda g: g.area); brass.slab(cc(trim), A-.012, A+.008, .005, seg=2)
    span = sbox(-ow+.03, 1.02, ow-.03, TOP-.03).difference(opening.buffer(.052)); keep = [g for g in (span.geoms if hasattr(span, 'geoms') else [span]) if g.area > .01]
    for g in keep:
        relief.strap(clip_to(girih(-.55, 1.0, .55, 1.75, .125), g), .0070, [(1.35, 0), (1.05, .011), (.7, .015)], A-.004, dome=.0015)
        fr = g.buffer(.012).difference(g.buffer(-.001)); relief.strap([list(g.exterior.simplify(.002).coords)], .0065, [(1.2, 0), (1.05, .012), (.6, .016)], A-.004, dome=.001)
    # title band and cornice
    ring(wood, [(-.004, .36), (-.004, 0)], TOP-.005); brass.frame(1.10, .262, [(0, 0), (0, .013), (.004, .018), (.010, .019), (.015, .014), (.020, .010), (.020, .002)], (0, BAND, A-.004))
    ring(wood, [(-.02, .012), (.014, .012), (.020, .004), (.014, -.006), (-.004, -.010)], TOP+.008)
    n = 13
    for i in range(n): x = (i+.5)/n*2*HW-HW; wood.slab([(x-.030, CORN-.030), (x-.030, CORN-.062), (x-.018, CORN-.084), (x, CORN-.094), (x+.018, CORN-.084), (x+.030, CORN-.062), (x+.030, CORN-.030)], A-.01, A+.040, .006, grain=(0, 1, 0))
    ring(wood, [(-.25, .085), (.105, .085), (.118, .078), (.122, .066), (.116, .054), (.100, .048), (.088, .036), (.080, .018), (.066, .004), (.052, -.004), (.048, -.016), (.048, -.032), (-.02, -.032)], CORN)
    # the small crest above the cornice
    for i in range(9): x = (i+.5)/9*2*(HW+.03)-HW-.03; brass.slab([(x-.036, CORN+.080), (x+.036, CORN+.080), (x+.030, CORN+.108), (x+.012, CORN+.122), (x, CORN+.152), (x-.012, CORN+.122), (x-.030, CORN+.108)], A+.070, A+.082, .004)
    # corner column (left corner of the side), twisted
    cx, cz = -HW, A; y0, y1 = .115, 1.60; N, M = 72, 44; v, f = [], []
    for j in range(M+1):
        k = j/M; yy = y0+(y1-y0)*k; r = .046-.006*k
        for i in range(N): a = i/N*2*pi; g = abs(math.sin(3*(a-yy*4.6))); q = r*(.80+.26*g**.6); v.append((cx+math.cos(a)*q, yy, cz-math.sin(a)*q))
    for j in range(M):
        for i in range(N): a, b = j*N+i, j*N+(i+1) % N; f.append([a, b, b+N, a+N])
    wood.add(v, f, grain=(0, 1, 0))
    brass.lathe([(.0, .0), (.076, 0), (.078, .010), (.072, .022), (.060, .028), (.066, .040), (.066, .052), (.054, .062), (.050, .080), (.058, .092), (.056, .104), (.044, .118)], (cx, .001, cz), 40)
    brass.lathe([(.040, 0), (.054, .010), (.054, .022), (.044, .032), (.046, .052), (.062, .088), (.084, .116), (.086, .128), (.082, .140), (.082, .168), (0, .170)], (cx, 1.592, cz), 40)
    # stand for the book
    pz, pd, pw, ph = .835, .30, .76, .165; wood.rbox(pw, ph-.03, pd, 0, (ph-.03)/2, pz, .008, 2); wood.rbox(pw+.03, .034, pd+.03, 0, .017, pz, .010, 3); wood.rbox(pw+.02, .024, pd+.02, 0, ph-.016, pz, .008, 3)
    brass.rbox(pw-.06, .034, .012, 0, ph+.012, pz+pd/2+.004, .005, 2); brass.frame(.36, .104, [(0, 0), (0, .009), (.004, .013), (.009, .012), (.013, .007), (.013, .001)], (0, .086, pz+pd/2-.001))
    for s in (-1, 1): relief.strap(girih(s*.285-.075, .046, s*.285+.075, .126, .08), .0045, [(1.35, 0), (1.05, .007), (.7, .010)], pz+pd/2, dome=.001)
    # fluted dome with brass ribs
    ring(wood, [(-.02, .075), (.0, .075), (.012, .066), (.012, .040), (.022, .028), (.022, 0)], CORN+.085, A-.06)
    C = [(.985, 2.27), (1.10, 2.44), (1.01, 2.70), (.60, 2.90), (.22, 3.02), (.085, 3.16)]
    def spline(t):
        t *= len(C)-1; i = min(int(t), len(C)-2); u = t-i; P = [np.array(C[max(0, min(len(C)-1, j))]) for j in (i-1, i, i+1, i+2)]; return .5*((2*P[1])+(-P[0]+P[2])*u+(2*P[0]-5*P[1]+4*P[2]-P[3])*u*u+(-P[0]+3*P[1]-3*P[2]+P[3])*u**3)
    J, I = 34, 36; v, uv, f = [], [], []; arc = 0; last = None
    for j in range(J+1):
        r, yy = spline(j/J); arc += 0 if last is None else math.dist((r, yy), last); last = (r, yy)
        for i in range(I+1):
            u = i/I; th = (u-.5)*pi/3; hexr = r*math.cos(0)/math.cos(th)*1.0; kk = min(1, j/J*2.2); q = hexr*(1-kk)+r*1.06*kk; q *= 1+.050*(abs(math.sin(3*pi*u))**.7)-.03; v.append((math.sin(th)*q, yy, math.cos(th)*q)); uv.append((u*3, arc*2.6))
    for j in range(J):
        for i in range(I): a = j*(I+1)+i; f.append([a, a+1, a+I+2, a+I+1])
    dome.add(v, f, uv=uv)
    v, f = [], []; m = 10
    for j in range(J+1):
        r, yy = spline(j/J); kk = min(1, j/J*2.2); q = r/math.cos(pi/6)*(1-kk)+r*1.06*kk; q *= .975; t = .016*(1-.45*j/J)
        for i in range(m): b = i/m*2*pi; o = q+math.cos(b)*t; s2 = math.sin(b)*t; d = (-.5, math.cos(pi/6)); v.append((d[0]*o+d[1]*s2, yy, d[1]*o-d[0]*s2))
    for j in range(J):
        for i in range(m): a, b = j*m+i, j*m+(i+1) % m; f.append([a, b, b+m, a+m])
    brass.add(v, f, grain=(0, 1, 0))
    return wood, relief, brass, cloth, dome
def finial():
    b = Build('qfinial'); b.lathe([(.125, 0), (.128, .012), (.110, .026), (.070, .036), (.040, .056), (.030, .080), (.050, .098), (.078, .130), (.084, .160), (.070, .194), (.040, .214), (.022, .226), (.018, .250), (.036, .264), (.046, .288), (.036, .312), (.016, .326), (.011, .350), (.008, .385), (0, .386)], (0, 3.135, 0), 48)
    out = Polygon([(math.cos(a)*.115, math.sin(a)*.115) for a in np.linspace(0, 2*pi, 65)[:-1]]).difference(Polygon([(math.cos(a)*.094, .040+math.sin(a)*.094) for a in np.linspace(0, 2*pi, 65)[:-1]])).buffer(0); P = list(out.exterior.coords)[:-1]; P = P if out.exterior.is_ccw else P[::-1]; P = [(x, y+3.62) for x, y in P]
    b.slab(P, 0, .014, .006); n = len(b.v); q = Build('t'); q.slab(P, 0, .014, .006); b.add([(p[0], p[1], -p[2]) for p in q.v], [f[::-1] for f in q.f]); return b
