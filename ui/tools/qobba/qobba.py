# The wall of the dome of the 99 names, one repeat (star niche + cross), rendered straight on by Cycles. Unit = one cell.
#   python qobba.py wall glow glass lit dome dhab
import sys; sys.argv, A_ = sys.argv[:1], sys.argv[1:]
from dua import *
S8 = .330*math.sqrt(2); PXQ = 512
def many(k, f, n=1):
    for y in range(-n, n+1):
        for x in range(-n, n+1): k.begin(x, y); f(k); k.end()
def cross_at(g): return [translate(rotate(g, 90*q, origin=(0, 0)), .5, .5) for q in range(4)]
def plaster(k):
        # carved cross: centre on the corner (.5, .5), drawn once
    c = lambda g: translate(g, .5, .5); cross = sbox(0, 0, 1, 1).difference(U([translate(star(S8), x, y) for x in (0, 1) for y in (0, 1)])); inn = cross.buffer(-.022, join_style=2)
    pass
    k.cut('gold', c(ring(Point(0, 0).buffer(.108), .010)), 0, .026, .004); [k.cut('cream', c(f), 0, .024, .007) for f in flower(8, .026, .070, .036)]; [k.cut('gold', c(rotate(translate(petal(.030, .015), .070, 0), a+22.5, origin=(0, 0))), 0, .018, .004) for a in range(0, 360, 45)]; k.dome('gold', .5, .5, .004, .024, .9)
    [k.cut('gold', c(rotate(translate(Point(0, 0).buffer(.0065), .124, 0), a, origin=(0, 0))), 0, .012, .003) for a in np.arange(0, 360, 22.5)]
    for q in range(4): # leaves running into the four arms and the four points
        r = lambda g: c(rotate(g, 90*q, origin=(0, 0)))
        for l, w, x, a in ((.105, .050, .150, 0), (.070, .026, .150, 34), (.070, .026, .150, -34)):
            g = translate(rotate(petal(l, w), a, origin=(0, 0)), x, 0)
            if inn.contains(r(g).buffer(-.004)) or a == 0: k.cut('cream' if a == 0 else 'leaf2', r(g).intersection(inn), 0, .020, .006)
        k.cut('gold', r(translate(Point(0, 0).buffer(.012), .275, 0)), 0, .018, .005)
        d = rotate(translate(petal(.080, .034), .132, 0), 45, origin=(0, 0)); k.cut('leaf2', r(d).intersection(inn), 0, .018, .006)
def ground(k, h, m='stucco'): k.cut(m, sbox(-1.6, -1.6, 1.6, 1.6).difference(U([translate(h, x, y) for x in range(-1, 2) for y in range(-1, 2)])), -.02, 0, 0)
def net(k): # what crosses from one cell to the next is cut in one piece
    big = sbox(-2, -2, 2, 2).difference(U([translate(star(S8), x, y) for x in range(-2, 3) for y in range(-2, 3)])); k.cut('stucco', ring(big.buffer(-.012, join_style=2), .012).intersection(sbox(-1.6, -1.6, 1.6, 1.6)), 0, .020, .005); inn = big.buffer(-.038, join_style=2); dx, dy = 1/34, 1/40
    [k.cut('stucco', Point((x+.5*(y % 2)+.25)*dx, (y+.5)*dy).buffer(.0085), 0, .010, .004) for x in range(-34, 34) for y in range(-40, 40) if inn.contains(Point((x+.5*(y % 2)+.25)*dx, (y+.5)*dy)) and min(math.hypot((x+.5*(y % 2)+.25)*dx-a, (y+.5)*dy-b) for a in (-.5, .5, 1.5, -1.5) for b in (-.5, .5, 1.5, -1.5)) > .15]
def reveal(k): # the deep side of the niche and its brass frame
    st = star(S8); D_ = -.115; e = list(star(S8*.985).exterior.coords)[:-1]; b = k.get('stucco'); n = len(e)
    for i in range(n): p, q = e[i], e[(i+1) % n]; b.add([(*p, D_), (*q, D_), (*q, .0), (*p, .0)], [[3, 2, 1, 0]], smooth=False)
    k.cut('gold', ring(st.buffer(.004, join_style=2), .030), 0, .040, .010, seg=3); k.cut('gold', ring(st.buffer(-.024, join_style=2), .008), -.02, .014, .003)
def pane(k, lit): # leaded glass: 16 rays, a ring, a clear middle for the name
    st = star(S8*1.01); r0 = .235; lead = 'lead'; z = -.115
    for i in range(16):
        w = Polygon([(0, 0)]+[(.7*math.cos(a), .7*math.sin(a)) for a in ((i)*pi/8, (i+1)*pi/8)]).intersection(st).difference(Point(0, 0).buffer(r0)).buffer(-.0045, join_style=2)
        if w.is_empty: continue
        o = Build('g'); p = polys(w)[0]; ex = list(p.exterior.coords)[:-1]; ex = ex if p.exterior.is_ccw else ex[::-1]; o.slab(ex, z-.012, z, .004, seg=2); rr = random.Random(i); cx, cy = p.centroid.x, p.centroid.y; ax, ay = rr.uniform(-.09, .09), rr.uniform(-.09, .09); m = f'glass{(i*5+i//4) % 3}'; t = k.get(m); n0 = len(t.v); [t.v.append((v[0], v[1], v[2]+(v[0]-cx)*ax+(v[1]-cy)*ay)) for v in o.v]; [t.f.append([n0+j for j in f]) for f in o.f]; t.uv += o.uv; t.sm += o.sm
    k.cut('glassM', Point(0, 0).buffer(r0-.006), z-.012, z, .004, seg=2)
    L_ = U([LineString([(r0*math.cos(a), r0*math.sin(a)), (.7*math.cos(a), .7*math.sin(a))]).buffer(.0045) for a in np.arange(16)*pi/8]+[ring(Point(0, 0).buffer(r0), .011)]).intersection(st); k.cut(lead, L_, z-.01, z+.009, .003)
def glassy(n, col, lit):
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 7; t.inputs['Detail'].default_value = 5; c = N.new('ShaderNodeTexCoord'); L.new(c.outputs['Object'], t.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .02; L.new(t.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = .08; b.inputs['Coat Weight'].default_value = .6
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68; k0, k1 = (.62, 1.30) if lit else (.55, 1.5); r.color_ramp.elements[0].color = (*[x*k0 for x in col], 1); r.color_ramp.elements[1].color = (*[min(1, x*k1) for x in col], 1); L.new(t.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
    if lit: L.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.0
    return m
def mats2(lit=False):
    M = mats(); M['stucco'] = paint('stucco', (.012, .125, .080), .62); M['cream'] = paint('cream', (.50, .40, .22), .55); M['leaf2'] = paint('leaf2', (.060, .28, .17), .55); M['lead'] = leaf('lead', (.42, .27, .10), .38)
    cols = dict(glass0=(1.0, .52, .12), glass1=(1.0, .36, .06), glass2=(1.0, .66, .22), glassM=(1.0, .74, .34)) if lit else dict(glass0=(.004, .085, .070), glass1=(.006, .13, .085), glass2=(.004, .055, .075), glassM=(.004, .060, .046)); M.update({k: glassy(k, v, lit) for k, v in cols.items()}); return M
def top_light(s, k=1): world(.30*k, 2.3); l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3.4*k; l.angle = .30; l.color = (1, .92, .76); o = bpy.data.objects.new('sun', l); s.collection.objects.link(o); o.rotation_euler = (Vector((0, 0, 0))-T((-.8, 3.4, 2.6))).to_track_quat('-Z', 'Y').to_euler()
def do_wall(): s = reset(); k = Kit(); ground(k, star(S8)); net(k); many(k, plaster); many(k, reveal); k.cut('dark', sbox(-1.5, -1.5, 1.5, 1.5), -.14, -.12, 0); realize(k, mats2()); top_light(s); shoot(s, 'q_wall', 0, 0, 1, 1, PXQ, 200, alpha=False)
def do_glow(): # only the light that a lit star throws on the plaster around it
    s = reset(); k = Kit(); ground(k, star(S8)); net(k); many(k, plaster); many(k, reveal); realize(k, mats2()); st = star(S8*.98); e = bpy.data.materials.new('em'); e.use_nodes = True; N, L = e.node_tree.nodes, e.node_tree.links; em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (1, .60, .24, 1); em.inputs[1].default_value = 9; L.new(em.outputs[0], next(q for q in N if q.type == 'OUTPUT_MATERIAL').inputs[0]); b = Build('em'); b.slab(list(st.exterior.coords)[:-1], -.13, -.112, 0); o = b.mesh(); o.data.materials.append(e)
    # haze in front of the glass: a weak warm lamp so the light also grazes the carving
    l = bpy.data.lights.new('p', 'POINT'); l.energy = 5; l.color = (1, .62, .26); l.shadow_soft_size = .16; q = bpy.data.objects.new('p', l); s.collection.objects.link(q); q.location = T((0, 0, .34)); shoot(s, 'q_glow', 0, 0, 2, 2, PXQ//2, 260, alpha=False)
def do_glass(): s = reset(); k = Kit(); pane(k, 0); k.cut('dark', sbox(-1, -1, 1, 1), -.16, -.135, 0); realize(k, mats2()); top_light(s, 1.2); shoot(s, 'q_glass', 0, 0, 1, 1, PXQ, 160, alpha=False)
def do_lit(): s = reset(); k = Kit(); pane(k, 1); k.cut('dark', sbox(-1, -1, 1, 1), -.16, -.135, 0); realize(k, mats2(True)); top_light(s, .25); shoot(s, 'q_lit', 0, 0, 1, 1, PXQ, 160, alpha=False)
def do_dome(): # one lozenge of the dome, as a square
    s = reset(); k = Kit()
    def f(k):
        c = sbox(-.5, -.5, .5, .5); h = star(.16*math.sqrt(2)); k.cut('gold', c.difference(sbox(-.472, -.472, .472, .472)), 0, .034, .008); k.cut('cream', ring(sbox(-.415, -.415, .415, .415), .016), 0, .016, .004); k.cut('gold', ring(h.buffer(.012), .022), 0, .030, .007)
        for q in range(4): r = lambda g: rotate(g, 90*q, origin=(0, 0)); [k.cut(m, r(rotate(translate(petal(l, w), x, 0), a, origin=(0, 0))), 0, .020, .006) for l, w, x, a, m in ((.20, .085, .262, 45, 'cream'), (.11, .050, .262, 14, 'leaf2'), (.11, .050, .262, 76, 'leaf2'))]; k.dome('gold', *[v for v in ((.40, .40), (-.40, .40), (-.40, -.40), (.40, -.40))[q]], .002, .022, .9)
    ground(k, star(.16*math.sqrt(2))); many(k, f); k.cut('dark', sbox(-1.5, -1.5, 1.5, 1.5), -.12, -.10, 0); realize(k, mats2()); top_light(s); shoot(s, 'q_dome', 0, 0, 1, 1, PXQ, 160, alpha=False)
def do_dhab(): # a gold ball in the room: any shape on the page can borrow its reflections
    s = reset(); b = Build('b'); b.lathe([(math.sin(t), -math.cos(t)) for t in np.linspace(0, pi, 90)], (0, 0, 0), 180); o = b.mesh(); o.data.materials.append(leaf('g', (.95, .60, .21), .24)); world(.55, 2.3); lights(s); shoot(s, 'q_dhab', 0, 0, 2.02, 2.02, 128, 200)
def do_muq(): # muqarnas: three rows of niches, one repeat, same shape as `surface` in qobba.ts
    s = reset(); k = Kit(); CELL = 3*2*pi/33; tall = (2.98-2.16)/3/CELL; dR = .17/CELL; hgt = 3*tall
    arch = lambda l: .06+.72*max(0, 1-l**2.3)**.62; es = lambda t: (lambda t: t*t*(3-2*t))(min(1, max(0, t)))
    for t in range(3):
        nx, ny = 360, 150; X = np.linspace(-1.5, 1.5, nx+1); V = []
        def pt(x, y):
            c = x+.5+(t % 2)*.5; l = abs((c-math.floor(c))*2-1); ar = arch(l); h = y/.35*ar if y < .35 else ar+(y-.35)/.4*.15 if y < .75 else ar+.15+(y-.75)/.25*(.85-ar); a = es((h-ar)/.15); bow = (1-a)*math.sqrt(max(0, 1-l*l))*.075/CELL; return x, (t+h)*tall, (t+a)*dR-bow
        for j in range(ny+1): V += [pt(x, j/ny) for x in X]
        F = [[j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i] for j in range(ny) for i in range(nx)]; b = k.get('stucco' if t != 1 else 'ivory2'); b.add(V, F, smooth=True)
        for c0 in range(-2, 3): # gilded edge along every arch, a flower and a drop inside
            x0 = c0+(0 if t % 2 == 0 else .5); P = []
            for i in range(41): l = -1+2*i/40; P.append(np.array([x0+l*.5, (t+arch(abs(l))+.10)*tall, (t+1)*dR-.004]))
            for i in range(40):
                a, q = P[i], P[i+1]; n = np.array([-(q-a)[1], (q-a)[0], 0]); n /= np.linalg.norm(n)+1e-9; w = .020; g = k.get('gold'); v = []
                for p_, in ((a,), (q,)): v += [tuple(p_+n*w*math.cos(u)+np.array([0, 0, w*.9*math.sin(u)])) for u in np.linspace(0, pi, 7)]
                g.add(v, [[j, j+1, 7+j+1, 7+j][::-1] for j in range(6)], smooth=True)
            z = t*dR-.075/CELL+.004; [k.cut('cream' if t != 1 else 'leaf2', translate(f, x0, (t+.36)*tall), z, z+.05, .008) for f in flower(8, .016, .092, .042, pi/8)]; k.dome('gold', x0, (t+.36)*tall, z+.02, .028, .9); k.cut('gold', translate(rotate(petal(.10, .036), 90, origin=(0, 0)), x0, (t+.06)*tall), z, z+.045, .006)
        k.get('gold').rbox(3.2, .030, .040, 0, (t+.985)*tall, (t+1)*dR+.004, .010, 2)
    M = mats2(); M['ivory2'] = paint('ivory2', (.42, .31, .155), .6); realize(k, M); top_light(s, .9); l = bpy.data.lights.new('b', 'SUN'); l.energy = 1.2; l.color = (1, .72, .42); l.angle = .6; o = bpy.data.objects.new('b', l); s.collection.objects.link(o); o.rotation_euler = (Vector((0, 0, 0))-T((.4, -2.2, 2.6))).to_track_quat('-Z', 'Y').to_euler(); shoot(s, 'q_muq', 0, hgt/2, 1, hgt, 512, 180, alpha=False)
if __name__ == '__main__':
    for p in A_: t0 = time.time(); globals()['do_'+p](); print(p, round(time.time()-t0), 's', flush=True)
