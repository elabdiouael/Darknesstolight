# The snowy range behind the lake: rivers carve it (stream power erosion), Blender renders it as a strip of 90 degrees that closes on itself.
# atlas.webp, three bands: colour; the same view under three suns (R left, G front, B right); R rock or sky, G how far. The page mixes the suns by the hour: src/lib/three/denya/ard.ts
#   python atlas.py carve        -> atlas.npz     python atlas.py render out [width]
import sys, math, numpy as np, heapq
from numba import njit
HERE = '/home/claude/blend'; R0, R1 = 30., 112.; U, V = 3072, 1024; EYE = 2.2; LAT = (-1.6, 11.2)
def noise(nu, nv, fu, fv, seed, octs=5, gain=.5, ridge=False):
    """value noise, periodic in u"""
    rng = np.random.default_rng(seed); out = np.zeros((nv, nu)); amp = 1; tot = 0
    for o in range(octs):
        a, b = fu << o, max(2, int(fv*2**o)); g = rng.random((b+2, a)); x = np.arange(nu)/nu*a; y = np.arange(nv)/nv*b; i = x.astype(int); j = y.astype(int); s = lambda t: t*t*t*(t*(t*6-15)+10); fx, fy = s(x-i), s(y-j)[:, None]
        q = (g[j][:, i % a]*(1-fx)+g[j][:, (i+1) % a]*fx)*(1-fy)+(g[j+1][:, i % a]*(1-fx)+g[j+1][:, (i+1) % a]*fx)*fy; q = 1-np.abs(2*q-1) if ridge else q; out += amp*q; tot += amp; amp *= gain
    return out/tot
@njit(cache=True)
def fill(h, eps):
    nv, nu = h.shape; f = np.full((nv, nu), 1e9); q = [(0., 0, 0)]; q.pop()
    for i in range(nu):
        for j in (0, nv-1): f[j, i] = h[j, i]; heapq.heappush(q, (h[j, i], j, i))
    while q:
        z, j, i = heapq.heappop(q)
        if z > f[j, i]: continue
        for dj in (-1, 0, 1):
            for di in (-1, 0, 1):
                a, b = j+dj, (i+di) % nu
                if (dj or di) and 0 <= a < nv and f[a, b] > 1e8: f[a, b] = max(h[a, b], z+eps); heapq.heappush(q, (f[a, b], a, b))
    return f
@njit(cache=True)
def carve(h, up, dx, dy, dt, K, m):
    nv, nu = h.shape; n = nv*nu; rec = np.arange(n); dist = np.ones(n); f = h.ravel().copy(); o = np.argsort(-f); A = np.full(n, dx*dy)
    for j in range(1, nv-1):
        for i in range(nu):
            k = j*nu+i; best = 0.
            for dj in (-1, 0, 1):
                for di in (-1, 0, 1):
                    if dj or di:
                        k2 = (j+dj)*nu+(i+di) % nu; d = math.sqrt((dj*dy)**2+(di*dx)**2); s = (f[k]-f[k2])/d
                        if s > best: best = s; rec[k] = k2; dist[k] = d
    for k in o:
        if rec[k] != k: A[rec[k]] += A[k]
    g = f+up.ravel()*dt
    for q in range(n-1, -1, -1):
        k = o[q]; r = rec[k]
        if r == k: g[k] = f[k]; continue
        c = K*dt*A[k]**m/dist[k]; g[k] = (g[k]+c*g[r])/(1+c)
    return g.reshape(nv, nu), A.reshape(nv, nu)
@njit(cache=True)
def slump(h, dx, dy, T, its):
    """scree: no slope steeper than T (in carved units)"""
    nv, nu = h.shape
    for k in range(its):
        g = h.copy()
        for j in range(1, nv-1):
            for i in range(nu):
                for a, b, d in ((j, (i+1) % nu, dx), (j+1, i, dy)):
                    e = h[j, i]-h[a, b]; x = abs(e)-T*d
                    if x > 0: q = .22*x*(1 if e > 0 else -1); g[j, i] -= q; g[a, b] += q
        h = g
    return h
def up2(a, nu, nv):
    import cv2
    b = np.concatenate([a[:, -4:], a, a[:, :4]], 1); k = nu//a.shape[1]; r = cv2.resize(b, (b.shape[1]*k, nv), interpolation=cv2.INTER_CUBIC); return r[:, 4*k:-4*k]
def blur(a, s):
    from scipy.ndimage import gaussian_filter
    return gaussian_filter(a, s, mode=('nearest', 'wrap'))
def terrain():
    def field(nu, nv):
        t = np.linspace(0, 1, nv)[:, None]; n1, n2 = noise(nu, nv, 5, 3, 3, 4), noise(nu, nv, 9, 5, 8, 4); bump = lambda c, w: np.exp(-((t-c)/w)**2)
        return .020+bump(.17+.10*(n1-.5), .075)*(.10+.50*n2**2)+bump(.44+.16*(n2-.5), .10)*(.30+.75*n1)+bump(.72+.12*(n1-.5), .13)*(.28+2.6*np.clip(n2-.18, 0, 1)**1.6+.5*n1)
    h = None
    for nu, nv, its, dt in ((384, 128, 90, 1.2), (768, 256, 40, .8), (1536, 512, 18, .5), (3072, 1024, 7, .30)):
        up = field(nu, nv); up[0] = up[-1] = 0; dx, dy = 2*math.pi/4*66/nu, (R1-R0)/nv; h = noise(nu, nv, 24, 12, 5, 5)*.4 if h is None else np.maximum(up2(h, nu, nv)+noise(nu, nv, nu//12, nv//10, 7, 3)*dx*1.2, 0); h[0] = h[-1] = 0
        for i in range(its): h = fill(h, 1e-4*dx); h, A = carve(h, up, dx, dy, dt, .115, .42); h = h+(blur(h, 1)-h)*.10; h = slump(h, dx, dy, 11.5, 4)
        print(nu, h.max().round(2), flush=True)
    t = np.linspace(0, 1, nv)[:, None]; big = noise(nu, nv, 4, 2, 31, 2); h = h*(.55+.95*big); return h*13.5/np.percentile(h, 99.97), A
def paint(h, A):
    nv, nu = h.shape; dx, dy = 2*math.pi/4*66/nu, (R1-R0)/nv; gy, gx = np.gradient(np.pad(h, ((0, 0), (1, 1)), mode='wrap')); gy, gx = gy[:, 1:-1]/dy, gx[:, 1:-1]/dx; slope = np.hypot(gx, gy); st = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
    n1, n2, n3 = noise(nu, nv, 14, 9, 21, 5), noise(nu, nv, 60, 40, 22, 4), noise(nu, nv, 200, 110, 23, 3); mix = lambda a, b, t: a+(b-a)*t[..., None]; C = lambda *c: np.array(c)
    layer = .5+.5*np.sin(h*3.4+n1*11+n2*3)
    rock = mix(C(.150, .088, .060), C(.310, .205, .135), layer*.35+n3*.45+n2*.2); rock = mix(rock, C(.205, .190, .172), st(4.5, 8.5, h+n1*4-2)*.75); scree = mix(C(.300, .225, .160), C(.235, .185, .140), n3)
    c = mix(rock, scree, st(.75, .40, slope)*st(-1.2, .8, np.log(A/(dx*dy)+1)/4-.4+n2-.5)*.7)
    wood = mix(C(.022, .050, .026), C(.060, .088, .036), n3); c = mix(c, wood, st(.47, .66, n2*.55+n1*.45+.24-h*.060-slope*.07+(np.log(A/(dx*dy)+1)/12)*.35)*.95)
    low = st(1.0, .25, h)*st(.45, .2, slope); c = mix(c, mix(C(.085, .115, .045), C(.190, .165, .085), n2), low*.9)
    gully = blur(h, 5)-h; snow = st(6.3, 8.0, h+(n1-.5)*3.0+gully*7-np.clip(slope-1.3, 0, 3)*1.25+gy*.25+(n3-.5)*.6); c = mix(c, mix(C(.78, .83, .87), C(.90, .92, .93), n3), snow); return np.clip(c, 0, 1)
def world():
    import bpy
    d = np.load(f'{HERE}/atlas.npz'); h, c = d['h'].astype(float), d['c']; nv, nu = h.shape; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    a = (np.arange(nu+1)/nu-.5)*math.pi/2; r = np.linspace(R0, R1, nv)[:, None]; H = np.concatenate([h, h[:, :1]], 1); H[0] = -.6; P = np.stack([np.sin(a)*r, np.cos(a)*r, H], -1).reshape(-1, 3).astype(np.float32)
    i = np.arange((nv-1)*(nu+1)).reshape(nv-1, nu+1)[:, :-1].ravel(); F = np.stack([i, i+1, i+nu+2, i+nu+1], 1).astype(np.int32); me = bpy.data.meshes.new('a'); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); q = np.concatenate([c, c[:, :1]], 1).reshape(-1, 3); at.data.foreach_set('color', np.concatenate([q, np.ones((len(q), 1))], 1).astype(np.float32).ravel())
    for k in (-1, 0, 1): o = bpy.data.objects.new(f'a{k}', me); o.rotation_euler[2] = k*math.pi/2; s.collection.objects.link(o)
    return bpy, s, me
def render(out, width):
    import cv2
    bpy, s, me = world(); C = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', C); s.collection.objects.link(cam); s.camera = cam; cam.location = (0, 0, EYE); cam.rotation_euler = (math.pi/2, 0, 0); C.type = 'PANO'; C.panorama_type = 'EQUIRECTANGULAR'; C.longitude_min, C.longitude_max = -math.pi/4, math.pi/4; C.latitude_min, C.latitude_max = (math.radians(x) for x in LAT); C.clip_end = 1000
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = False; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = width, width//8; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'; W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1)
    def mat(build): m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(build(t), o.inputs[0]); me.materials.clear(); me.materials.append(m)
    def shot(name, spp): s.cycles.samples = spp; s.render.filepath = f'{HERE}/{name}.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(s.render.filepath); a = np.empty(width*(width//8)*4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(width//8, width, 4)
    def glow(t): e = t.nodes.new('ShaderNodeEmission'); n = t.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'c'; t.links.new(n.outputs[0], e.inputs[0]); return e.outputs[0]
    def far(t): e = t.nodes.new('ShaderNodeEmission'); n = t.nodes.new('ShaderNodeCameraData'); q = t.nodes.new('ShaderNodeMath'); q.operation = 'DIVIDE'; q.inputs[1].default_value = R1; t.links.new(n.outputs['View Distance'], q.inputs[0]); t.links.new(q.outputs[0], e.inputs[0]); return e.outputs[0]
    bg.inputs[1].default_value = 0; mat(glow); col = shot('atlas-col', 24); mat(far); dep = shot('atlas-far', 12)
    mat(lambda t: t.nodes.new('ShaderNodeBsdfDiffuse').outputs[0]); bg.inputs[1].default_value = 1.; s.cycles.max_bounces = 1; sky = shot('atlas-sky', 64); bg.inputs[1].default_value = 0
    L = bpy.data.lights.new('s', 'SUN'); L.angle = math.radians(1.2); L.energy = math.pi; lo = bpy.data.objects.new('s', L); s.collection.objects.link(lo); suns = []
    from mathutils import Vector
    for k, (az, el) in enumerate(((-78, 24), (-178, 46), (78, 24))): a, e = math.radians(az), math.radians(el); lo.rotation_euler = Vector((math.sin(a)*math.cos(e), math.cos(a)*math.cos(e), math.sin(e))).to_track_quat('Z', 'Y').to_euler(); suns.append(shot(f'atlas-sun{k}', 24))
    np.savez_compressed(f'{HERE}/atlas-raw.npz', col=col.astype(np.float16), far=dep.astype(np.float16), sky=sky.astype(np.float16), suns=np.stack(suns).astype(np.float16)); pack(out)
def pack(out):
    from PIL import Image
    import cv2
    d = np.load(f'{HERE}/atlas-raw.npz'); col, far, sky, suns = (d[k].astype(np.float32)[..., ::-1, :, :] for k in ('col', 'far', 'sky', 'suns')); a = col[..., 3:4]
    def bleed(x):  # carry the rock past the ridge, so that no dark line shows against the sky
        y, w = x*1., a*1.
        for k in (1, 2, 4, 8, 16, 32): yb, wb = cv2.blur(y, (2*k+1, 2*k+1)), cv2.blur(w, (2*k+1, 2*k+1)); wb = wb.reshape(w.shape); t = np.maximum(w, 1e-4); y = np.where(w > .5, y, yb); w = np.where(w > .5, w, wb)
        return y/np.maximum(w, 1e-4)
    ao = np.clip(bleed(sky[..., :3])[..., :1]/1., 0, 1); alb = np.clip(bleed(col[..., :3])*(.35+.65*ao), 0, 1); lit = np.clip(np.concatenate([bleed(x[..., :3])[..., :1] for x in suns], -1), 0, 1); z = np.clip((bleed(far[..., :3])[..., :1]-.25)/.75, 0, 1)
    for tag, w in (('', col.shape[1]), ('-s', col.shape[1]//2)):  # three bands, no alpha channel (phones spoil colours under it): colour, suns, (rock or sky, distance)
        f = lambda x: cv2.resize(x, (w, w//8), interpolation=cv2.INTER_AREA).reshape(w//8, w, -1); x = np.concatenate([np.sqrt(f(alb)), np.sqrt(f(lit)), np.concatenate([f(a), f(z), f(ao)], -1)], 0); Image.fromarray((np.clip(x, 0, 1)*255+.5).astype(np.uint8)).save(f'{out}/atlas{tag}.webp', quality=76, method=6)
if __name__ == '__main__':
    if sys.argv[1] == 'carve': h, A = terrain(); np.savez_compressed(f'{HERE}/atlas.npz', h=h.astype(np.float32), A=A.astype(np.float32), c=paint(h, A).astype(np.float32))
    elif sys.argv[1] == 'paint': d = np.load(f'{HERE}/atlas.npz'); np.savez_compressed(f'{HERE}/atlas.npz', h=d['h'], A=d['A'], c=paint(d['h'].astype(float), d['A'].astype(float)).astype(np.float32))
    elif sys.argv[1] == 'pack': pack(sys.argv[2])
    else: render(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 4096)
