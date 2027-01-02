# The Quran stand of the home page and the star table under it. Same units as mushaf3d.ts: a page is 1 wide, 1.42 high; y = 0 is the hinge.
from modelb import *
A, UP, DN, DZ, TB = .36, 1.1, -.98, .735, .046; FLY = DN*math.sin(A)-.075; TOPY = FLY-.040
def tilt(b, q, s, dy=-.014):
    """flat board (x along, y = -z of the page, z up) turned onto its slope; s = 1 right hand top, -1 the other one"""
    n = len(b.v); c, k = math.cos(A), math.sin(A)
    for x, y, z in q.v: X, Y, Z_ = x*c-z*k, x*k+z*c, -y; b.v.append((s*X, Y+dy, s*Z_))
    b.f += [[i+n for i in f] for f in q.f]; b.uv += q.uv; b.sm += q.sm
def stand():
    wood, carv, gold = Build('rwood'), Build('rcarv'), Build('rgold')
    n = 7; arc = []
    for i in range(n):
        a, c = -DZ+.10+(2*DZ-.20)*i/n, -DZ+.10+(2*DZ-.20)*(i+1)/n; arc += [(UP+math.sin(t)*.060, (a+c)/2-math.cos(t)*(c-a)/2) for t in np.linspace(0, pi, 12)[:-1]]
    foot = [(DN, DZ), (DN, .50)]+cub((DN, .50), (DN+.26, .50), (DN+.30, .30), (DN+.36, .22), 10)+cub((DN+.36, .22), (DN+.40, .15), (DN+.47, .10), (DN+.56, 0), 8); foot += [(x, -y) for x, y in foot[::-1][1:]]
    P = Polygon([(UP-.02, -DZ)]+[(UP, -DZ+.03), (UP, -DZ+.10)]+arc+[(UP, DZ-.10), (UP, DZ-.03), (UP-.02, DZ)]+foot).buffer(0); P = big(P)
    # the two boards are cut from one plank: fingers that pass through each other at the hinge
    F = 7; w = 2*DZ/F; cut = [sbox(-.030, -DZ+(i+.0)*w+.004, .030, -DZ+(i+1)*w-.004) for i in range(F)]
    for s in (1, -1):
        shape = P.difference(unary_union([c.buffer(.004) for i, c in enumerate(cut) if i % 2 == (0 if s > 0 else 1)])); shape = big(shape); q = Build('t'); q.slab(ring(shape), -TB, 0, .009, grain=(1, 0, 0), seg=3); tilt(wood, q, s)
        leg = big(P.intersection(sbox(-9, -9, -.085, 9)).buffer(-.050, join_style=2)); q = Build('t'); q.strap(clip_to(girih(DN, -DZ+.05, -.085, DZ-.05, .205), leg), .0082, [(1.45, 0), (1.05, .012), (.7, .017)], 0, dome=.002); q.strap([list(leg.exterior.simplify(.004).coords)], .0095, [(1.4, 0), (1.0, .014), (.6, .019)], 0, dome=.002); tilt(carv, q, s)
        top = big(P.intersection(sbox(.05, -9, 9, 9)).buffer(-.028, join_style=1)).simplify(.003); q = Build('t'); q.strap([list(top.exterior.coords)], .0062, [(1.4, 0), (1.0, .009), (.6, .012)], 0, dome=.0015); tilt(carv, q, s)
        q = Build('t')
        for i in range(n): y = -DZ+.10+(2*DZ-.20)*(i+.5)/n; q.slab(st8(UP+.012, y, .026), -.002, .010, .003, seg=1); q.lathe([(.009, 0), (.007, .004), (0, .006)], (UP+.012, y, .009), 10, 'z')
        for y in (-DZ+.055, DZ-.055): q.slab(st8(DN+.055, y, .030), -.002, .011, .003, seg=1); q.lathe([(.011, 0), (.008, .005), (0, .007)], (DN+.055, y, .010), 12, 'z')
        tilt(gold, q, s)
        # a lip that keeps the book from sliding, and carving on the front edge
        q = Build('t'); E = [(x, 0) for x in np.linspace(DN+.03, UP-.05, 40)]
        for k in range(26): x = DN+.06+k*(UP-DN-.12)/25; q.lathe([(.011, 0), (.009, .005), (0, .008)], (x, -TB/2, 0), 8, 'z')
        for zz in (DZ, -DZ): sg = 1 if zz > 0 else -1; r = Build('t'); r.v = [(x, -sg*(DZ+z), y) for x, y, z in q.v]; r.f = [f[::-1] if sg < 0 else f for f in q.f]; r.uv = q.uv; r.sm = q.sm; tilt(carv, r, s)
    tube(wood, [(0, -.014-TB*.42, z) for z in np.linspace(-DZ+.002, DZ-.002, 12)], .017, 10)
    return wood, carv, gold
S8 = lambda r, k=.765: Polygon([(math.cos(i*pi/8)*(r if i % 2 == 0 else r*k), math.sin(i*pi/8)*(r if i % 2 == 0 else r*k)) for i in range(16)])
def table():
    wood, gold, tile = Build('rtab'), Build('rtgold'), Build('rtile'); tile.tone = []
    lay = lambda b, q, y: (b.v.extend((x, y+z, -yy) for x, yy, z in q.v), b.f.extend([[i+len(b.v)-len(q.v) for i in f] for f in q.f]), b.uv.extend(q.uv), b.sm.extend(q.sm))
    def moul(b, prof, R0, y):
        P = ring(S8(R0)); path = []
        for i in range(16):
            a, c, d = (np.array(P[(i+j) % 16]) for j in (-1, 0, 1)); e1, e2 = (c-a)/np.linalg.norm(c-a), (d-c)/np.linalg.norm(d-c); n1, n2 = np.array([e1[1], -e1[0]]), np.array([e2[1], -e2[0]]); m = (n1+n2)/(1+n1.dot(n2)); path.append(((c[0], y, -c[1]), (m[0], 0, -m[1])))
        b.sweep(prof[::-1], path, True)
    q = Build('t'); q.slab(ring(S8(1.225)), -.02, -.004, 0); lay(wood, q, TOPY)
    moul(wood, [(-.02, -.004), (0, .004), (.012, .010), (.050, .010), (.066, .004), (.074, -.010), (.072, -.026), (.060, -.036), (.052, -.040), (.052, -.075)], 1.245, TOPY)
    moul(gold, [(-.022, -.004), (-.020, .004), (-.012, .008), (-.004, .004), (-.002, -.004)], 1.245, TOPY); moul(gold, [(.050, -.074), (.060, -.076), (.066, -.084), (.060, -.092), (.050, -.094)], 1.245, TOPY)
    moul(wood, [(.050, -.092), (.050, -.150), (.060, -.156), (.120, -.162), (.150, -.170), (.160, -.186), (.156, -.204), (.140, -.214), (.120, -.220), (.120, -.30)], 1.245, TOPY); moul(gold, [(.118, -.226), (.130, -.228), (.136, -.236), (.130, -.244), (.118, -.246)], 1.245, TOPY)
    # carved band on the riser
    P = ring(S8(1.245+.050/ (math.cos(pi/8)*1.0+.0)*.96))
    q = Build('t')
    c = .172; t = tiles(-7*c, 7*c, -7*c, 7*c, c, g=.0016, h=.010, bev=.0024, clip=S8(1.218).difference(sbox(-.74, -.52, .74, .52))); n = len(tile.v); tile.v += [(x, TOPY-.002+z, -y) for x, y, z in t.v]; tile.f += [[i+n for i in f] for f in t.f]; tile.uv += t.uv; tile.sm += t.sm; tile.tone += t.tone
    # a tasbih left on the corner of the table
    beads, silk = Build('rbead'), Build('rsilk'); y = TOPY+.010; r = .0235; Lp = spline([(-.47, y+r, .81), (-.30, y+r, .79), (-.15, y+r, .81), (-.08, y+r, .89), (-.10, y+r, 1.01), (-.18, y+r, .98), (-.26, y+r, .89), (-.38, y+r, .87)], 400, True); ln = np.cumsum([0]+[np.linalg.norm(Lp[(i+1) % 400]-Lp[i]) for i in range(400)])
    at = lambda s: Lp[min(399, int(np.searchsorted(ln, (s % 1)*ln[-1])))]; tube(silk, Lp[::5], .0045, 6, True); nb = 33; rr = ln[-1]/nb*.49
    for i in range(nb):
        s = i/nb; p = at(s); t_ = at(s+.006)-at(s-.006); t_ /= np.linalg.norm(t_); a = np.cross(t_, [0, 1, 0]); b_ = np.cross(a, t_); pr = [(.18, -.96), (.55, -.84), (.86, -.52), (1, 0), (.86, .52), (.55, .84), (.18, .96)]; m = 14; v, f = [], []
        for k in range(m):
            w = k/m*2*pi
            for rad, h in pr: v.append(tuple(p+(a*math.cos(w)+b_*math.sin(w))*rad*rr*.98+t_*h*rr))
        for k in range(m):
            for j in range(6): f.append([k*7+j, k*7+j+1, ((k+1) % m)*7+j+1, ((k+1) % m)*7+j])
        beads.add(v, f, grain=tuple(t_))
    q = Build('t'); tassel(q, 0, 0, 0, .13, .022); p = at(.0); dr = np.array([-.80, 0, .60]); sd = np.array([.60, 0, .80]); silk.add([tuple(np.array([p[0]-.02, y+.018, p[2]+.012])+dr*(-yy)+sd*x+np.array([0, 1, 0])*z*.75) for x, yy, z in q.v], q.f, grain=(0, 1, 0))
    return wood, gold, tile, beads, silk
GROUPS = {k: (lambda g=g: tuple(outward(b) for b in g())) for k, g in dict(stand=stand, table=table).items()}
if __name__ == '__main__':
    t = 0
    for k, g in GROUPS.items():
        for b in g(): m = b.mesh(); m.data.calc_loop_triangles(); n = len(m.data.loop_triangles); t += n; print(k, b.name, 'tris', n, 'tone', len(getattr(b, 'tone', [])), len(b.f), np.array(b.v).min(0).round(2), np.array(b.v).max(0).round(2), flush=True)
    print('total', t)
