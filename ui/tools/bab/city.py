# The medina behind the door: two layers, rendered once. R = low sun from behind on the left, G = open sky, B = lamps, A = where it is solid.
import sys; from scene import *; import numpy as np, cv2
which = sys.argv[1]; SM = int(sys.argv[2]) if len(sys.argv) > 2 else 64; r = random.Random(3); s = reset(); D_ = bpy.data; b, lampb, palm = Build('b'), Build('l'), Build('p')
def boxw(x, z, w, h, d, y=0): b.rbox(w, h, d, x, y+h/2, z, .012, 1)
def merlons(x, z, w, d, y, n, h=.055):
    for i in range(n):
        q = -w/2+(i+.5)*w/n
        for zz in (d/2-.02, -d/2+.02): b.rbox(w/n*.55, h, .035, x+q, y+h/2, z+zz, .004, 1)
    m = max(2, round(d/(w/n)))
    for i in range(m):
        for sx in (-1, 1): b.rbox(.035, h, d/m*.55, x+sx*(w/2-.02), y+h/2, z-d/2+(i+.5)*d/m, .004, 1)
def win(x, y, z, w, h, lit=.5):
    P = [(x-w/2, y), (x+w/2, y), (x+w/2, y+h*.6)]+[(x+math.cos(t)*w/2, y+h*.6+math.sin(t)*h*.4) for t in np.linspace(.3, pi-.3, 6)]+[(x-w/2, y+h*.6)]
    (lampb if r.random() < lit else dark).slab(P, z-.004, z+.004, 0)
    Q = [(x+(p-x)*1.35, y+(q-y)*1.12-.004) for p, q in P]; b.slab(Q, z-.02, z+.012, .003, holes=[P[::-1]], seg=1)
dark = Build('d')
def house(x, z, w, h, d, lit=.45):
    boxw(x, z, w, h, d); b.rbox(w+.03, .03, d+.03, x, h-.01, z, .006, 1)
    if r.random() < .6: merlons(x, z, w, d, h, max(3, round(w/.09)))
    else: b.rbox(w*.35, .16, d*.4, x+w*.2*r.choice((-1, 1)), h+.08, z, .01, 1)
    n = max(1, round(w/.17)); m = max(1, int(h/.30))
    for i in range(n):
        for j in range(m):
            if r.random() < .72: win(x-w/2+(i+.5)*w/n, .10+j*.30, z+d/2, .05, .11, lit)
def dome(x, z, y, R, ribs=16):
    b.lathe([(R*1.10, 0), (R*1.10, R*.22), (R*1.02, R*.28)][::-1], (x, y, z), 32); v = []; f = []; prof = [(1.0, .28), (1.04, .50), (1.0, .78), (.88, 1.05), (.68, 1.30), (.42, 1.50), (.16, 1.62), (0, 1.66)]; N = ribs*4
    for i in range(N):
        a = i/N*2*pi; k = 1-.05*abs(math.cos(a*ribs/2))**.5
        for q, h in prof: v.append((x+math.cos(a)*q*R*k, y+h*R, z-math.sin(a)*q*R*k))
    for i in range(N):
        for j in range(7): f.append([i*8+j, ((i+1) % N)*8+j, ((i+1) % N)*8+j+1, i*8+j+1])
    b.add(v, f); balls(x, z, y+1.64*R, R*.30)
def balls(x, z, y, k):
    b.lathe([(.10*k, 0), (.10*k, 2.6*k)], (x, y, z), 8)
    for h, q in ((.35, .34), (1.0, .25), (1.55, .16)): b.lathe([(math.sin(t)*q*k, (h-math.cos(t)*q)*k) for t in np.linspace(0, pi, 9)], (x, y, z), 14)
def minaret(x, z, w, h):
    boxw(x, z, w, h, w); merlons(x, z, w+.03, w+.03, h, 6, .07); b.rbox(w+.05, .035, w+.05, x, h-.01, z, .006, 1); t = w*.52; boxw(x, z, t, h*.17, t, h); merlons(x, z, t+.02, t+.02, h*1.17, 4, .05); dome(x, z, h*1.17+.04, t*.40, 10)
    for fz, rot in ((w/2, 0),):
        for y0, hh in ((h*.76, h*.18), (h*.47, h*.22), (h*.20, h*.20)):
            b.frame(w*.78, hh, [(0, 0), (0, .018), (.014, .018), (.014, 0)], (x, y0+hh/2, z+fz)); q = Build('t'); q.strap(girih(x-w*.36, y0+.02, x+w*.36, y0+hh-.02, w*.20), .0065, [(1.3, 0), (.8, .016)], z+fz); b.v += q.v if False else []; n = len(b.v); b.v += q.v; b.f += [[i+n for i in f] for f in q.f]; b.uv += q.uv; b.sm += q.sm
        win(x, h*.70, z+fz, w*.16, h*.05, 1); win(x, h*.43, z+fz, w*.16, h*.035, 1)
    b.frame(w*1.02, h*.035, [(0, 0), (0, .02), (.01, .02), (.01, 0)], (x, h*.955, z+w/2))
def palmtree(x, z, h, R=.42):
    q = random.Random(int(x*99)); c = np.array([x+q.uniform(-.06, .06), h, z]); P = [np.array([x, 0, z])*(1-t)+c*t+np.array([.05*math.sin(t*3), 0, 0]) for t in np.linspace(0, 1, 7)]
    for i in range(6): A, B_ = P[i], P[i+1]; palm.lathe([(.032-.002*i, 0), (.024-.002*i, (B_-A)[1])], tuple(A), 8)
    for i in range(22):
        a = i*2.399; el = .95-1.5*(i/22); d = np.array([math.cos(a), 0, math.sin(a)*.8]); L_ = R*q.uniform(.8, 1.1); pts = []
        for t in np.linspace(0, 1, 9): pts.append(c+d*L_*t*math.cos(el*.5)+np.array([0, L_*(math.sin(el)*t-.85*t*t), 0]))
        sd = np.cross(d, [0, 1, 0])
        for k in range(1, 9):
            for sg in (-1, 1):
                for m in (0, .5): p = pts[k-1]*(1-m)+pts[k]*m; l = .11*(1-(k+m-1)/9)**.6; e = p+sd*sg*l+d*l*.5-np.array([0, l*.55, 0]); u = d*.010; palm.add([tuple(p-u), tuple(p+u), tuple(e)], [[0, 1, 2]])
        for k in range(8): u = sd*.007; palm.add([tuple(pts[k]-u), tuple(pts[k]+u), tuple(pts[k+1]+u*.7), tuple(pts[k+1]-u*.7)], [[0, 1, 2, 3]])
if which == 'near':
    WX, HT, RES = 6.4, 2.6, (1024, 416)
    x = -3.5
    while x < 3.6:
        w = r.uniform(.45, .85); c = abs(x+w/2); h = r.uniform(.42, .72)*(1+.10*c); house(x+w/2, r.uniform(-.3, .1), w*1.04, h, .6); x += w
    x = -3.6
    while x < 3.6:
        w = r.uniform(.5, .9); house(x+w/2, -1.0+r.uniform(-.2, .1), w*1.04, r.uniform(.70, 1.0), .7); x += w
    minaret(-1.30, -.55, .46, 1.88); boxw(.95, -.55, 1.0, .82, .8); merlons(.95, -.55, 1.0, .8, .82, 12); dome(.95, -.55, .84, .37); [win(.95+q, .40, -.15, .10, .24, 1) for q in (-.3, 0, .3)]
    for q in ((-2.35, .25, 1.12), (-.42, .42, .78), (.10, .30, .98), (1.95, .32, 1.10), (2.55, .20, .92), (-2.95, .3, .86)): palmtree(*q)
else:
    WX, HT, RES = 8.0, 2.4, (1024, 308)
    for k, (z, hh, seed) in enumerate(((-9, 1.12, 5), (-6, .74, 9))): # hills
        n, m = 150, 14; v = []
        for j in range(m):
            for i in range(n): X_ = -8+16*i/(n-1); t = j/(m-1); ridge = hh*(.62+.24*math.sin(X_*.9+seed)+.16*math.sin(X_*2.1+seed*2)+.09*math.sin(X_*4.7+seed)+.05*math.sin(X_*9.1+seed*3)); v.append((X_, ridge*(1-(1-t)**1.6)+.05*math.sin(X_*7+t*9)*t*(1-t)+.03*math.sin(X_*17+t*14)*t*(1-t), z-(1-t)*-1.6))
        b.add(v, [[j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i] for j in range(m-1) for i in range(n-1)])
    for row, (z, a, c_) in enumerate(((-2.6, .34, .62), (-1.4, .24, .46), (-.4, .16, .34))):
        x = -4.6
        while x < 4.6: w = r.uniform(.28, .62); house(x+w/2, z+r.uniform(-.2, .2), w*1.03, r.uniform(a, c_), .5, .3); x += w
    minaret(1.55, -1.7, .26, 1.18); minaret(-2.9, -2.0, .22, .92); dome(.75, -1.6, .50, .24); boxw(.75, -1.6, .62, .50, .6); dome(-1.7, -1.9, .46, .20); boxw(-1.7, -1.9, .5, .46, .5)
O = {k.name: k.mesh() for k in (b, lampb, dark, palm) if k.f}
def em(c): m = D_.materials.new('e'); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); o = n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0], o.inputs[0]); return m
G_ = mat('g', color=(.62,)*3, rough=(.9, 0)); K = mat('k', color=(.10,)*3, rough=(.9, 0)); Pm = mat('p', color=(.22,)*3, rough=(.8, 0)); BL = em((0, 0, 0)); WH = em((1, 1, 1))
for n, m in dict(b=G_, l=K, d=K, p=Pm).items():
    if n in O: O[n].data.materials.append(m)
c = D_.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = WX; co = D_.objects.new('c', c); s.collection.objects.link(co); s.camera = co; co.location = T((0, HT/2+.7, 9)); co.rotation_euler = (T((0, HT/2, 0))-co.location).to_track_quat('-Z', 'Y').to_euler(); c.clip_end = 60
s.render.resolution_x, s.render.resolution_y = RES; s.render.film_transparent = True; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.cycles.samples = SM
w = D_.worlds.new('w'); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); sun = D_.lights.new('s', 'SUN'); so = D_.objects.new('s', sun); s.collection.objects.link(so); sun.angle = .05; so.rotation_euler = (T((0, 0, 0))-T((-.9, .75, -.42))).to_track_quat('-Z', 'Y').to_euler()
def shot(n):
    s.render.filepath = f'/root/bab/out/{which}_{n}.exr'; bpy.ops.render.render(write_still=True); i = D_.images.load(s.render.filepath); a = np.empty(RES[0]*RES[1]*4, np.float32); i.pixels.foreach_get(a); return a.reshape(RES[1], RES[0], 4)[::-1]
bg.inputs[1].default_value = 0; sun.energy = 3.0; A = shot('sun'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1; sun.energy = 0; B = shot('sky')
bg.inputs[1].default_value = 0
for n, o in O.items(): o.data.materials[0] = WH if n == 'l' else BL
s.cycles.use_denoising = False; C = shot('lamp'); np.savez_compressed(f'/root/bab/out/{which}.npz', sun=A[..., 0], sky=B[..., 0], lamp=C[..., 0], a=B[..., 3])
al = B[..., 3]; day = (A[..., :1]*np.array([1.0, .80, .46])+B[..., :1]*np.array([.20, .42, .30]))+(1-al[..., None])*np.array([.75, .82, .56]); nig = B[..., :1]*np.array([.03, .11, .08])+C[..., :1]*np.array([1, .7, .3])+(1-al[..., None])*np.array([.03, .16, .11])
cv2.imwrite(f'/root/bab/fin/{which}.png', (np.clip(np.vstack([day, nig]), 0, 1)**(1/2.2)*255)[..., ::-1])
print(which, [round(float(x.max()), 2) for x in (A, B, C)])
