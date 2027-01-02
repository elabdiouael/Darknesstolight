# Khizanat d-dou3a: carved, painted and gilded cedar cabinet. Cycles renders the front of every part (straight on), and the
# page puts those pictures back on the real shapes (uv = position), so light, shadow and gold leaf are path traced and cost nothing.
#   python dua.py drawers | case3 case4 case6 | zellij | mesh3 mesh4 mesh6        Q=quality
import sys, os, time; H = os.path.dirname(os.path.abspath(__file__)); os.chdir(H); sys.path.insert(0, H)
from scene import *; from shapely.geometry import Point; from shapely.affinity import rotate, translate, scale as sc_; from shapely.ops import unary_union as U
Q = float(os.environ.get('Q', 1)); CW, CH, GAP, EDGE, DEEP = 1, .70, .07, .17, .72; PX = 300; CROWN, FOOT, SIDE = .56, .28, .17
LAY = {3: (3, 4), 4: (4, 3), 6: (6, 2)}
def half(c, r): return (c*(CW+GAP)+GAP)/2+EDGE-GAP/2, (r*(CH+GAP)+GAP)/2+EDGE-GAP/2
# ---- shapes
def star(r, a=0, n=8):
    k = r*math.cos(math.pi/4)/math.cos(math.pi/8) if n == 8 else r*.78; return Polygon([((r if i % 2 == 0 else k)*math.cos(a+i*pi/n), (r if i % 2 == 0 else k)*math.sin(a+i*pi/n)) for i in range(2*n)])
def ring(p, w): return p.buffer(w/2, join_style=2).difference(p.buffer(-w/2, join_style=2))
def petal(l, w, n=14): return Polygon([(l*i/n, w/2*math.sin(pi*(i/n)**.75)) for i in range(n+1)]+[(l*i/n, -w/2*math.sin(pi*(i/n)**.75)) for i in range(n-1, 0, -1)])
def flower(n, r0, l, w, a=0): return [rotate(translate(petal(l, w), r0, 0), math.degrees(a+i*2*pi/n), origin=(0, 0)) for i in range(n)]
def horseshoe(w, h, n=22):
    r = w/2; cy = h-r; a0 = math.radians(24); q = r*math.cos(a0)*.93; return Polygon([(-q, 0), (q, 0), (q, cy-r*math.sin(a0))]+[(r*math.cos(t), cy+r*math.sin(t)) for t in np.linspace(-a0, pi+a0, n)]+[(-q, cy-r*math.sin(a0))])
def polys(g): return [g] if g.geom_type == 'Polygon' else [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']
class Kit:
    def __init__(s): s.b = {}; s.lo = Build('lo'); s.at = (0, 0); s.mark = {}
    def get(s, m): return s.b.setdefault(m, Build(m))
    def begin(s, x, y): s.at = (x, y); s.mark = {k: len(b.v) for k, b in s.b.items()}
    def end(s):
        for k, b in s.b.items():
            for i in range(s.mark.get(k, 0), len(b.v)): v = b.v[i]; b.v[i] = (v[0]+s.at[0], v[1]+s.at[1], v[2])
    def cut(s, m, g, z0, z1, b=.004, grain=(1, 0, 0), lo=False, seg=2):
        for p in polys(g):
            if p.area < 1e-5: continue
            p = p.simplify(.0004); ex = list(p.exterior.coords)[:-1]; ex = ex if p.exterior.is_ccw else ex[::-1]; ho = [list(h.coords)[:-1] for h in p.interiors]
            for B in ([s.get(m)]+([s.lo] if lo else [])): B.slab(ex, z0, z1, b, grain=grain, holes=ho, seg=seg if B is not s.lo else 1)
    def dome(s, m, x, y, z, r, h=.6): s.get(m).lathe([(r*math.sin(t), r*h*math.cos(t)) for t in np.linspace(pi/2, 0, 8)], (x, y, z), 20, 'z')
def paint(n, col, rough=.34):
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = .22; b.inputs['Coat Roughness'].default_value = .18
    t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 9; t.inputs['Detail'].default_value = 8; c = N.new('ShaderNodeTexCoord'); L.new(c.outputs['Object'], t.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = (*[x*.68 for x in col], 1); r.color_ramp.elements[1].color = (*[min(1, x*1.22) for x in col], 1); L.new(t.outputs[0], r.inputs[0])
    a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .035; a.samples = 8; x = N.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = .85; L.new(r.outputs[0], x.inputs[1]); L.new(a.outputs['Color'], x.inputs[2]); L.new(x.outputs[0], b.inputs['Base Color']); return m
def leaf(n='gold', col=(.90, .56, .19), rough=.27):
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = 1
    a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .03; a.samples = 8; r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .30; r.color_ramp.elements[0].color = (.20, .075, .015, 1); r.color_ramp.elements[1].position = .88; r.color_ramp.elements[1].color = (*col, 1); L.new(a.outputs['AO'], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
    t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 14; t.inputs['Detail'].default_value = 6; c = N.new('ShaderNodeTexCoord'); L.new(c.outputs['Object'], t.inputs['Vector']); k = N.new('ShaderNodeMapRange'); k.inputs[3].default_value = rough-.09; k.inputs[4].default_value = rough+.13; L.new(t.outputs[0], k.inputs[0]); L.new(k.outputs[0], b.inputs['Roughness']); return m
PAL = dict(green=(.003, .092, .050), blue=(.004, .058, .125), red=(.20, .010, .012), ochre=(.46, .20, .026), ivory=(.60, .46, .25), teal=(.004, .135, .115), mint=(.085, .30, .15), rose=(.38, .065, .040), night=(.006, .020, .052), dark=(.012, .006, .003), tile1=(.004, .110, .062), tile2=(.006, .070, .045), tile3=(.004, .125, .105), tile4=(.42, .31, .15), tile5=(.003, .030, .022))
def mats(): d = {k: paint(k, c) for k, c in PAL.items()}; d['wood'] = mat('wood', 'sapele_veneer', 1, (.56, .235, .105), (.30, .60), nor=.6); d['wood2'] = mat('wood2', 'rosewood_veneer1', 1, (.78, .30, .125), (.30, .58), nor=.6); d['gold'] = leaf(); d['brass'] = leaf('brass', (.86, .60, .26), .24); return d
def realize(k, M): return [(o := b.mesh(), o.data.materials.append(M[n]))[0] for n, b in k.b.items() if b.v]
def lights(s): world(.34, 2.3); l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3.3; l.angle = .22; l.color = (1, .87, .68); o = bpy.data.objects.new('sun', l); s.collection.objects.link(o); o.rotation_euler = (Vector((0, 0, 0))-T((-1.9, 3.0, 4.0))).to_track_quat('-Z', 'Y').to_euler(); l2 = bpy.data.lights.new('sun2', 'SUN'); l2.energy = .55; l2.angle = .6; l2.color = (.55, 1, .78); o2 = bpy.data.objects.new('sun2', l2); s.collection.objects.link(o2); o2.rotation_euler = (Vector((0, 0, 0))-T((3, 1.0, 3.0))).to_track_quat('-Z', 'Y').to_euler()
def shoot(s, name, cx, cy, w, h, px, smp, side=False, alpha=True):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = T((9, cy, cx)) if side else T((cx, cy, 9)); o.rotation_euler = (T((0, cy, cx) if side else (cx, cy, 0))-o.location).to_track_quat('-Z', 'Y').to_euler()
    s.render.resolution_x, s.render.resolution_y = round(w*px), round(h*px); s.cycles.samples = max(12, int(smp*Q)); s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.render.film_transparent = alpha; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'; s.render.filepath = H+'/out/'+name+'.exr'; bpy.ops.render.render(write_still=True)

# ---- one drawer, centred on 0
SETS = [('green', 'ivory', 'red', 'mint'), ('blue', 'ivory', 'red', 'ochre'), ('red', 'ivory', 'green', 'ochre'), ('teal', 'ivory', 'rose', 'mint'), ('night', 'ochre', 'teal', 'ivory'), ('green', 'ochre', 'blue', 'ivory')]
ORDER = [0, 1, 3, 4, 1, 0, 5, 3, 0, 4, 2, 3]; PAL2 = {10: ('red', 'ivory', 'green', 'ochre'), 11: ('ochre', 'ivory', 'green', 'red')}
FP = [(0, 0), (0, .030), (.006, .038), (.030, .041), (.035, .035), (.046, .035), (.052, .044), (.064, .050), (.078, .046), (.086, .034), (.095, .016)]
def drawer(k, i):
    A, B, C, D = PAL2.get(i, SETS[ORDER[i]]); cy, z = .075, .016; kind = i % 4
    k.get('wood').frame(CW, CH, FP, (0, 0, 0)); k.get('gold').frame(CW-.186, CH-.186, [(0, .012), (0, .024), (.004, .028), (.009, .028), (.013, .022), (.013, .012)], (0, 0, 0)); k.cut(A, sbox(-CW/2+.09, -CH/2+.09, CW/2-.09, CH/2-.09), 0, z, 0)
    inner = sbox(-CW/2+.115, -.138, CW/2-.115, CH/2-.115); mid = lambda g: translate(g, 0, cy)
    # painted ground: a net of little flowers under the carving
    big = star(.178) if kind in (0, 3) else Point(0, 0).buffer(.170) if kind == 1 else U([Point(.108*math.cos(a), .108*math.sin(a)).buffer(.068) for a in np.arange(8)*pi/4]+[Point(0, 0).buffer(.12)]); wide = mid(big.buffer(.020))
    sideX = .295; bud = [translate(star(.075, pi/8), sx*sideX, cy) for sx in (-1, 1)]; keep = inner.difference(U([wide]+[b.buffer(.014) for b in bud]))
    for yy in range(-3, 6):
        for xx in range(-9, 10):
            x, y = xx*.048+(.024 if yy % 2 else 0), cy+yy*.042
            for f in flower(4, .003, .0165, .0105, pi/4 if (xx+yy) % 2 else 0):
                f = translate(f, x, y)
                if keep.contains(f): k.cut(D if (xx+yy) % 3 else B, f, z, z+.0028, .0010, seg=1)
    # centre
    if kind == 0:
        k.cut(B, mid(big.buffer(-.006)), z, z+.007, .003); k.cut('gold', mid(ring(big, .015)), z, z+.017, .005); s2 = star(.112, pi/8); k.cut(C, mid(s2), z+.005, z+.011, .003); k.cut('gold', mid(ring(s2, .010)), z, z+.018, .004); [k.cut(D, mid(f), z+.009, z+.017, .003) for f in flower(8, .034, .052, .026, pi/8)]; [k.cut(A, mid(rotate(translate(petal(.036, .022), .118, 0), a, origin=(0, 0))), z+.006, z+.011, .002) for a in range(0, 360, 45)]
    elif kind == 1:
        k.cut(C, mid(big), z, z+.006, .003); [k.cut(B if j % 2 else D, mid(f), z+.004, z+.014, .004) for j, f in enumerate(flower(16, .070, .088, .030))]; k.cut('gold', mid(ring(big, .014)), z, z+.018, .005); [k.cut('gold', mid(rotate(translate(Point(0, 0).buffer(.0065), .1875, 0), a, origin=(0, 0))), z, z+.011, .003) for a in np.arange(0, 360, 11.25)]; k.cut(A, mid(Point(0, 0).buffer(.066)), z+.005, z+.012, .003); k.cut('gold', mid(ring(Point(0, 0).buffer(.066), .008)), z, z+.018, .003); [k.cut(B, mid(f), z+.010, z+.016, .002) for f in flower(8, .026, .034, .017)]
    elif kind == 2:
        k.cut(B, mid(big), z, z+.007, .003); k.cut('gold', mid(ring(big, .014)), z, z+.017, .005); a8 = star(.128, 0); k.cut(A, mid(a8), z+.005, z+.011, .003); k.cut('gold', mid(ring(a8, .010)), z, z+.019, .004); [k.cut(C, mid(rotate(translate(petal(.046, .030), .116, 0), a+22.5, origin=(0, 0))), z+.005, z+.013, .003) for a in range(0, 360, 45)]; [k.cut(D, mid(f), z+.009, z+.017, .003) for f in flower(12, .038, .046, .018)]
    else:
        k.cut(C, mid(big), z, z+.006, .003); q = Polygon([(.150*math.cos(a), .150*math.sin(a)) for a in np.arange(4)*pi/2]); r = rotate(q, 45, origin=(0, 0))
        for g, h in ((ring(q, .013), .018), (ring(r, .013), .015)): k.cut('gold', mid(g), z, z+h, .004)
        k.cut('gold', mid(ring(big, .011)), z, z+.014, .004); k.cut(B, mid(q.intersection(r).buffer(-.010)), z+.004, z+.010, .003); [k.cut(A, mid(f), z+.008, z+.016, .003) for f in flower(8, .036, .058, .027)]
    # side buds, arms and corner leaves
    for sx, b in zip((-1, 1), bud):
        k.cut(C if kind % 2 else B, b, z, z+.007, .003); k.cut('gold', ring(b, .010), z, z+.016, .004); [k.cut(D, translate(f, sx*sideX, cy), z+.006, z+.012, .002) for f in flower(6, .012, .034, .016, pi/6)]; k.dome('gold', sx*sideX, cy, z+.006, .012)
        x0, x1 = sorted((sx*.186, sx*.222)); k.cut('gold', sbox(x0, cy-.011, x1, cy+.011), z, z+.013, .004); k.cut('gold', sbox(*sorted((sx*.366, sx*.392)), cy+.008) if False else sbox(sorted((sx*.366, sx*.388))[0], cy-.008, sorted((sx*.366, sx*.388))[1], cy+.008), z, z+.012, .003)
        for sy in (-1, 1):
            cx_, cy_ = sx*(CW/2-.118), (CH/2-.118) if sy > 0 else -.134
            for a, l in ((45, .088), (14, .074), (76, .064)): g = rotate(petal(l, l*.34), a, origin=(0, 0)); g = sc_(g, -sx, -sy, origin=(0, 0)); k.cut('gold' if a == 45 else B, translate(g, cx_, cy_), z, z+(.012 if a == 45 else .009), .003)
    # brass label plate, left blank for the words
    e = .374; y0 = -.225; pl = U([sbox(-e, y0-.060, e, y0+.060), Point(-e, y0).buffer(.030), Point(e, y0).buffer(.030)]); k.cut('brass', pl, z, z+.020, .006, seg=3); k.cut('brass', ring(pl.buffer(-.012), .004), z, z+.0225, .001); [k.dome('gold', sx*(e+.008), y0, z+.019, .008, .5) for sx in (-1, 1)]
    # rosette, knob and ring
    [k.cut('brass', mid(translate(f, 0, .045)), z+.012, z+.026, .003) for f in flower(8, .004, .034, .019)]; k.get('brass').lathe([(.014, 0), (.011, .018), (.012, .026), (.022, .034), (.026, .044), (.023, .056), (.012, .064), (0, .066)], (0, cy+.045, .036), 26, 'z'); k.get('brass').torus(.066, .0100, (0, cy-.020, .072), 48, 14, -.20)
def do_drawers():
    s = reset(); k = Kit()
    for i in range(12): k.begin((i % 4)*CW*1.0, -(i//4)*CH); drawer(k, i); k.end()
    realize(k, mats()); lights(s); shoot(s, 'drawers', 1.5*CW, -CH, 4*CW, 3*CH, 512, 128)

# ---- the case
def case(k, c, r):
    hx, hy = half(c, r); W, L = k.get('wood'), k.lo; ins = (hx-EDGE, hy-EDGE)
    def bars(B, w):
        for i in range(c+1): x = -ins[0]+i*(CW+GAP)+(GAP/2 if False else 0); B.rbox(GAP+.004, 2*ins[1]+.02, .10, (i-c/2)*(CW+GAP), 0, -.05, .010, 2)
        for j in range(r+1): B.rbox(2*ins[0]+.02, GAP+.002, .096, 0, (j-r/2)*(CH+GAP), -.05, .010, 2)
    bars(W, 0); bars(L, 0)
    for i in range(1, c): k.get('gold').rbox(.010, 2*ins[1], .010, (i-c/2)*(CW+GAP), 0, .001, .004, 2)
    for j in range(1, r): k.get('gold').rbox(2*ins[0], .010, .010, 0, (j-r/2)*(CH+GAP), .000, .004, 2)
    # border: wood ground, inner bead, outer moulding, chain of stars
    band = sbox(-hx+.004, -hy+.004, hx-.004, hy-.004).difference(sbox(-ins[0]+.03, -ins[1]+.03, ins[0]-.03, ins[1]-.03)); k.cut('wood', band, -.09, .004, .004, lo=True)
    for B in (W, L): B.frame(2*hx, 2*hy, [(0, -.09), (0, .030), (.006, .038), (.020, .040), (.028, .030), (.032, .016), (.036, .004)], (0, 0, 0)); B.frame(2*ins[0]+.070, 2*ins[1]+.070, [(0, .002), (.002, .020), (.012, .026), (.022, .022), (.030, .006), (.034, -.03)], (0, 0, 0))
    G = k.get('gold'); G.frame(2*hx-.076, 2*hy-.076, [(0, .002), (0, .010), (.004, .013), (.008, .010), (.008, .002)], (0, 0, 0))
    w0 = .036+.012; wid = EDGE-.036-.035-.024; mx, my = hx-w0-wid/2, hy-w0-wid/2; R_ = wid*.47
    def tile(x, y, j):
        s8 = star(R_); k.cut('ivory' if j % 2 else 'green', translate(s8, x, y), .003, .009, .002); k.cut('gold', translate(ring(s8, .0075), x, y), .003, .015, .003); [k.cut('red' if j % 2 else 'mint', translate(f, x, y), .008, .014, .002) for f in flower(8, .010, .024, .011)]; k.dome('gold', x, y, .009, .008)
    def link(x, y, hz):
        g = Polygon([(-.030, 0), (0, .026), (.030, 0), (0, -.026)]); g = g if hz else rotate(g, 90, origin=(0, 0)); k.cut('red', translate(g, x, y), .003, .009, .002); k.cut('gold', translate(ring(g, .006), x, y), .003, .013, .002)
    nx = 2*round(mx*2/.158/2); ny = 2*round(my*2/.158/2); dx, dy = 2*mx/nx, 2*my/ny
    for j in range(nx+1):
        for sy in (-1, 1): tile(-mx+j*dx, sy*my, j); j < nx and link(-mx+(j+.5)*dx, sy*my, True)
    for j in range(1, ny):
        for sx in (-1, 1): tile(sx*mx, -my+j*dy, j)
    for j in range(ny):
        for sx in (-1, 1): link(sx*mx, -my+(j+.5)*dy, False)
    # sides and back
    for sx in (-1, 1):
        for B in (W, L): B.rbox(.03, 2*hy, DEEP, sx*(hx-.015), 0, -DEEP/2-.02, .006, 2, grain=(0, 1, 0))
        for zc in (-.09, -DEEP+.05): W.rbox(.022, 2*hy-.02, .10, sx*(hx+.006), 0, zc, .006, 2, grain=(0, 1, 0))
        for yc in np.linspace(-hy+.06, hy-.06, 3): W.rbox(.016, .11, DEEP-.10, sx*(hx+.006), yc, -DEEP/2, .006, 2, grain=(0, 0, 1))
    # ---- crown: architrave, frieze of horseshoe arches, cornice, merlons
    def round3(B, prof, y, o=0): # moulding on front and both sides
        P = [((-hx-o, y, -DEEP), (-1, 0, 0)), ((-hx-o, y, o), (-1, 0, 1)), ((hx+o, y, o), (1, 0, 1)), ((hx+o, y, -DEEP), (1, 0, 0))]; B.sweep(prof[::-1] if prof[-1][1] > prof[0][1] else prof, P)
    y0 = hy
    for B in (W, L): round3(B, [(-.02, -.01), (.030, -.01), (.036, .004), (.034, .018), (.046, .026), (.052, .040), (.048, .050), (.020, .052)], y0); B.rbox(2*hx+.04, .24, DEEP+.02, 0, y0+.17, -DEEP/2+.01, .004, 1)
    G and round3(G, [(.046, .046), (.056, .050), (.058, .058), (.050, .064), (.020, .064)], y0)
    na = round((2*hx)/.232); da = 2*hx/na; z = .020; fy = y0+.068; fr = sbox(-hx-.02, fy, hx+.02, fy+.204); ah = horseshoe(.150, .172); k.cut('wood2', fr.difference(U([translate(ah, -hx+(j+.5)*da, fy+.012) for j in range(na)])), z, z+.030, .004, lo=True)
    for j in range(na):
        x = -hx+(j+.5)*da; a = translate(ah, x, fy+.012); k.cut(('green', 'blue', 'green', 'red')[j % 4], a.buffer(.004), z-.004, z+.004, 0); k.cut('gold', ring(a, .010), z, z+.040, .004); [k.cut('ivory' if q % 2 else 'ochre', translate(f, x, fy+.108), z+.003, z+.012, .003) for q, f in enumerate(flower(8, .010, .040, .018))]; k.dome('gold', x, fy+.108, z+.005, .011); k.cut('gold', translate(rotate(petal(.048, .020), 90, origin=(0, 0)), x, fy+.016), z+.003, z+.012, .003)
        if j: [k.cut('gold', translate(rotate(petal(.040, .016), t, origin=(0, 0)), x-da/2, fy+.150), z+.030, z+.038, .002) for t in (30, 90, 150)]
    y1 = fy+.200
    for B in (W, L): round3(B, [(.018, -.004), (.050, 0), (.056, .012), (.050, .020), (.066, .030), (.092, .052), (.112, .080), (.118, .092), (.118, .108), (.104, .114), (-.10, .116)], y1)
    round3(G, [(.054, .012), (.064, .014), (.066, .022), (.058, .028), (.050, .026)], y1); round3(G, [(.116, .090), (.123, .094), (.123, .104), (.116, .108)], y1)
    nd = round(2*hx/.052); [G.rbox(.022, .020, .020, -hx+(j+.5)*2*hx/nd, y1+.036, .066, .004, 1) for j in range(nd)]
    y2 = y1+.114; nm = 2*round(hx*2/.170/2)+1; dm = (2*hx+.10)/nm; m_ = lambda s: Polygon([(x*s, y*s) for x, y in ((-.066, 0), (.066, 0), (.066, .030), (.044, .030), (.044, .058), (.022, .058), (.022, .086), (0, .106), (-.022, .086), (-.022, .058), (-.044, .058), (-.044, .030), (-.066, .030))])
    for j in range(nm):
        x = -hx-.05+(j+.5)*dm; s = 1.42 if j == nm//2 else 1; g = translate(m_(s), x, y2); k.cut('wood2', g, .030, .066, .005, lo=True); k.cut('gold', ring(g.buffer(-.008), .006), .060, .072, .002); k.dome('gold', x, y2+.030*s, .064, .013*s)
    # ---- base: moulding, apron cut in an ogee, bracket feet
    yb = -hy
    for B in (W, L): round3(B, [(-.02, .012), (.030, .010), (.040, 0), (.052, -.020), (.066, -.030), (.070, -.046), (.062, -.056), (.030, -.058)], yb); B.rbox(2*hx+.02, .03, DEEP, 0, yb-.05, -DEEP/2, .004, 1)
    round3(G, [(.068, -.030), (.075, -.034), (.075, -.044), (.068, -.048)], yb)
    B0 = FOOT-.055; X = hx+.045; og = [(-X, 0), (-X, -B0), (-X+.20, -B0), (-X+.235, -B0+.055), (-X+.30, -B0+.10), (-X+.40, -.075)]; ap = [(x, y) for x, y in og]+[(-.14, -.075), (-.07, -.105), (0, -.125), (.07, -.105), (.14, -.075)]+[(-x, y) for x, y in og[::-1]]; ap = Polygon(ap); k.cut('wood2', translate(ap, 0, yb-.055), .012, .050, .007, lo=True); line = ap.buffer(-.016); k.cut('gold', translate(ring(line, .006).intersection(sbox(-X, -B0, X, -.012)), 0, yb-.055), .046, .056, .002)
    for f in flower(8, .008, .034, .015): k.cut('gold', translate(f, 0, yb-.115), .046, .058, .002)
    for sx in (-1, 1):
        [k.cut('gold', translate(f, sx*(X-.10), yb-.055-B0*.52), .046, .057, .002) for f in flower(8, .008, .040, .018)]
        for B in (W, L): B.rbox(.05, B0, DEEP*.30, sx*(X-.03), yb-.055-B0/2, -.09, .006, 1); B.rbox(.05, B0, DEEP*.26, sx*(X-.03), yb-.055-B0/2, -DEEP+.10, .006, 1)
def do_case(c):
    s = reset(); cc, r = LAY[c]; k = Kit(); case(k, cc, r); hx, hy = half(cc, r); M = mats()
    for i in range(cc): [k.get('dark').rbox(CW, CH, .05, (i-(cc-1)/2)*(CW+GAP), (j-(r-1)/2)*(CH+GAP), .028, .01, 1) for j in range(r)]
    realize(k, M); lights(s); y = (CROWN-FOOT)/2; h = 2*hy+CROWN+FOOT; shoot(s, f'case{c}', 0, y, 2*(hx+SIDE), h, PX, 110); shoot(s, f'side{c}', -DEEP/2+.07, y, DEEP+.30, h, PX, 90, True)
def do_mesh(c):
    reset(); cc, r = LAY[c]; k = Kit(); case(k, cc, r); o = k.lo.mesh(); me = o.data; me.calc_loop_triangles(); n = len(me.loops); vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]; no = np.empty(n*3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); tri = np.empty(len(me.loop_triangles)*3, np.int32); me.loop_triangles.foreach_get('loops', tri)
    P = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); N = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1); a = np.concatenate([np.round(P*6000).astype(np.int16), np.round(N*127).astype(np.int16)], 1); T3 = tri.reshape(-1, 3)
    back = (N[T3].mean(1)[:, 2] < -.55); T3 = T3[~back]; u, inv = np.unique(a, axis=0, return_inverse=True); T3 = inv.reshape(-1)[T3]; T3 = T3[(T3[:, 0] != T3[:, 1]) & (T3[:, 1] != T3[:, 2]) & (T3[:, 0] != T3[:, 2])]; used, T4 = np.unique(T3, return_inverse=True); u = u[used]; T4 = T4.reshape(-1, 3); print(c, 'verts', len(u), 'tris', len(T4)); assert len(u) < 65536
    with open(f'{H}/out/case{c}.bin', 'wb') as f: f.write(np.array([len(u), T4.size], np.uint32).tobytes()); f.write(u[:, :3].astype(np.int16).tobytes()); f.write(b'\0'*((-f.tell()) % 4)); f.write(np.concatenate([u[:, 3:], np.zeros((len(u), 1))], 1).astype(np.int8).tobytes()); f.write(T4.astype(np.uint16).tobytes())
def do_zellij():
    """floor: 4 x 4 stars and crosses, each tile cut by hand, a little tilted and glazed; repeats"""
    s = reset(); k = Kit(); n = 4; rr = random.Random(5); r = .5*.5/math.cos(math.pi/4)/1*1.0; st = star(.5, 0)
    cells = sbox(-1, -1, n+1, n+1); stars = {(x, y): translate(star(.5*math.sqrt(2)*.7071, 0), x+.5, y+.5) for x in range(-1, n+1) for y in range(-1, n+1)}; cr = cells.difference(U([g.buffer(.0001) for g in stars.values()])); M = mats(); pick = {}
    def lay(g, col):
        for p in polys(g.buffer(-.012, join_style=2)):
            b = Build('t'); ex = list(p.exterior.coords)[:-1]; ex = ex if p.exterior.is_ccw else ex[::-1]; b.slab(ex, 0, .05, .010, seg=2); c = p.centroid; ax, ay = rr.uniform(-.010, .010), rr.uniform(-.010, .010); b.v = [(v[0], v[1], v[2]+((v[0]-c.x)*ax+(v[1]-c.y)*ay)) for v in b.v]; o = b.mesh(); o.data.materials.append(M[col])
    rr2 = random.Random(9); names = {(x, y): rr2.choice(['tile1', 'tile1', 'tile3', 'tile2', 'tile1', 'tile2', 'tile4']) for x in range(n) for y in range(n)}
    for (x, y), g in stars.items(): lay(g, names[(x % n, y % n)])
    for g in polys(cr): c = g.centroid; lay(g, 'tile5' if g.area < .6 else 'dark')
    fl = Build('g'); fl.slab([(-1, -1), (n+1, -1), (n+1, n+1), (-1, n+1)], -.02, .030, 0); o = fl.mesh(); o.data.materials.append(paint('grout', (.16, .13, .09), .9)); world(.8, 2.3); lights(s); shoot(s, 'zellij', n/2, n/2, n, n, 256, 110, alpha=False)
if __name__ == '__main__':
  for p in sys.argv[1:]: t0 = time.time(); (globals()['do_'+p]() if p in ('drawers', 'zellij') else globals()['do_'+p[:-1]](int(p[-1]))); print(p, round(time.time()-t0), 's', flush=True)
