# L-kersi d l-mushaf (reader): a carved trough that holds the open page block. One rail panel (repeated along x), a cheek for each end, an index tab, a tassel.
from modell import *
HD = .62; PW = .50; ZF = HD/2+.105; Y0, Y1 = -.30, .075
def rail():
    wood, brass = Build('hwood'), Build('hbrass'); h = PW/2; line = lambda y=0: [((-h, y, ZF), (0, 0, 1)), ((h, y, ZF), (0, 0, 1))]
    wood.sweep([(-.095, Y1-.012), (-.090, Y1), (-.018, Y1), (.004, Y1-.004), (.014, Y1-.014), (.014, Y1-.026), (.004, Y1-.036), (-.006, Y1-.040), (-.012, Y1-.052), (-.022, Y1-.060), (-.022, Y0+.062), (-.012, Y0+.054), (-.006, Y0+.042), (.010, Y0+.034), (.022, Y0+.020), (.024, Y0+.004), (.016, Y0), (-.10, Y0)], line())
    ya, yb = Y0+.078, Y1-.074; ww = PW-.075; wood.strap(girih(-ww/2+.014, ya+.014, ww/2-.014, yb-.014, .104), .0056, [(1.35, 0), (1.05, .009), (.7, .013)], ZF-.022, dome=.0016); wood.frame(ww, yb-ya, [(0, 0), (.002, .010), (.009, .014), (.014, .009), (.016, 0)], (0, (ya+yb)/2, ZF-.0225))
    for s in (-1, 1): # half a pilaster on each edge, so that two panels make a whole one
        x0, x1 = (h-.024, h) if s > 0 else (-h, -h+.024); wood.slab([(x0, ya-.004), (x1, ya-.004), (x1, yb+.004), (x0, yb+.004)], ZF-.022, ZF-.008, 0, grain=(0, 1, 0))
    m = (ya+yb)/2; brass.slab(st8(-h, m, .034), ZF-.010, ZF+.004, .004, seg=2); brass.lathe([(.015, 0), (.013, .006), (.007, .011), (0, .012)], (-h, m, ZF+.003), 16, 'z')
    brass.sweep([(-.030, Y1-.001), (-.030, Y1+.0045), (-.026, Y1+.006), (-.020, Y1+.006), (-.016, Y1+.0045), (-.016, Y1-.001)], line())
    return wood, brass
def cut(b, ys, xs):
    """big flat faces get enough points to hold the light"""
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in b.v]
    for f in b.f:
        try: bm.faces.new([vs[j] for j in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    for co, no in [((0, y, 0), (0, 1, 0)) for y in ys]+[((x, 0, 0), (1, 0, 0)) for x in xs]: bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=co, plane_no=no)
    bm.verts.index_update(); q = Build('t'); q.add([tuple(v.co) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], grain=(0, 1, 0)); bm.free(); return q
def cheek(sd):
    """an end piece; sd = -1 left, 1 right. Its carved face looks at the pages"""
    n = 'l' if sd < 0 else 'r'; wood, brass = Build('hcheek'+n), Build('hcbrass'+n); t = .105; zb, zf = -.40, ZF+.030
    prof = [(zb, Y0), (zf, Y0), (zf, .98), (zf-.03, 1.02), (zf-.03, 1.045), (zf-.075, 1.075), (.17, 1.10), (.10, 1.155), (.03, 1.24), (0, 1.30), (-.03, 1.24), (-.10, 1.155), (-.17, 1.10), (zb+.05, 1.075), (zb+.02, 1.02), (zb, .98)]
    q = Build('t'); q.slab([(z, y) for z, y in prof], 0, t/2, .012, grain=(0, 1, 0), seg=3); q.slab([(z, y) for z, y in prof], 0, .001, 0) if False else None; q = cut(q, np.arange(-.22, 1.28, .10), np.arange(-.32, .42, .10))
    c = Polygon(prof).buffer(-.045); c = big(c.intersection(sbox(-9, .10, 9, 9))); q.strap([list(c.exterior.simplify(.002).coords)], .008, [(1.35, 0), (1.05, .009), (.7, .013)], t/2-.0005, dome=.0016)
    c2 = c.buffer(-.030); q.strap(clip_to(girih(-.42, .10, .42, 1.22, .21), c2.intersection(sbox(-9, .10, 9, 1.02))), 0.0085, [(1.35, 0), (1.05, .009), (.7, .013)], t/2-.0005, dome=.0016)
    def lay(b, src, x, s): # from (z, y, depth) to a face that looks along s
        k = len(b.v); b.v += [(x+s*d, y, (z if True else z)) for z, y, d in src.v]; fl = s > 0; b.f += [[j+k for j in (f[::-1] if fl else f)] for f in src.f]; b.uv += [u[::-1] if fl else u for u in src.uv]; b.sm += src.sm
    lay(wood, q, sd*0, -sd); q2 = Build('t'); q2.slab([(z, y) for z, y in prof], 0, t/2, .012, grain=(0, 1, 0), seg=3); q2 = cut(q2, np.arange(-.22, 1.28, .10), np.arange(-.32, .42, .10)); lay(wood, q2, 0, sd)
    # the narrow face that looks at us: a carved strip and brass
    wood.rbox(t+.050, .11, .09, 0, Y0+.055, zf-.030, .010, 3); wood.rbox(t+.030, .035, .08, 0, Y0+.125, zf-.030, .008, 3); wood.rbox(t+.030, .040, .075, 0, .985, zf-.030, .010, 3)
    wood.strap(clip_to(girih(-t/2+.018, -.13, t/2-.018, .94, .070), sbox(-t/2+.017, -.12, t/2-.017, .94)), .0042, [(1.35, 0), (1.05, .006), (.7, .009)], zf-.0005, dome=.001)
    brass.lathe([(0, 0), (.034, 0), (.036, .008), (.026, .016), (.018, .026), (.030, .042), (.041, .062), (.043, .080), (.034, .102), (.018, .122), (.009, .140), (.005, .160), (0, .162)], (0, 1.004, zf-.032), 32); brass.lathe([(.0, 0), (.026, 0), (.028, .008), (.019, .016), (.014, .026), (.025, .042), (.030, .060), (.022, .082), (.009, .104), (0, .118)], (0, 1.292, 0), 28)
    brass.slab(st8(0, Y0+.055, .036), zf+.012, zf+.024, .004, seg=2); brass.lathe([(.015, 0), (.012, .006), (0, .011)], (0, Y0+.055, zf+.023), 16, 'z')
    return wood, brass
def tab():
    """one index tab, 1 wide and 1 high in its own units (x and y are stretched on the page), 0.02 thick"""
    b = Build('htab'); P = [(-.5, -.10), (.5, -.10), (.5, .52)]+[(math.cos(a)*.5, .52+math.sin(a)*.42) for a in np.linspace(0, pi, 15)[1:-1]]+[(-.5, .52)]
    g = Polygon(P); i = big(g.buffer(-.075)); b.slab(ring(g), 0, .011, .010, holes=[ring(i)], seg=2); n0 = len(b.f); b.slab(ring(i.buffer(.004)), 0, .0075, .0, seg=1); b.tone = [1]*n0+[0]*(len(b.f)-n0); return b
def fringe():
    b = Build('htass'); b.lathe([(0, .008), (.010, .006), (.0135, 0), (.010, -.006), (0, -.008)], (0, 0, 0), 16); n0 = len(b.f); tassel(b, 0, -.004, 0, .15, .030); b.tone = [1]*n0+[0]*(len(b.f)-n0); return b
