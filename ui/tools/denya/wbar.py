# The pile of a hand-knotted rug, seen from above: a tile of 40 x 40 knots that repeats without a seam. wbar.webp: RG = slope of the wool, B = light that reaches it.
#   python wbar.py out
import sys, math, numpy as np, bpy
from PIL import Image
HERE, N, S = '/home/claude/blend', 40, 512; rng = np.random.default_rng(3); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
V, F = [], []; K = 7  # strands per knot
def strand(x, y, lean, turn, L, r, sides=5, cuts=4):
    o = len(V); d = np.array([math.sin(turn), -math.cos(turn)])
    for i in range(cuts+1):
        t = i/cuts; h = L*t*(1-.25*t*lean); q = np.array([x, y])+d*lean*L*t*t; w = r*(1-.55*t**3)
        for k in range(sides): a = 2*math.pi*k/sides+x*50; V.append((q[0]+w*math.cos(a), q[1]+w*math.sin(a), h))
    for i in range(cuts):
        for k in range(sides): a, b = o+i*sides+k, o+i*sides+(k+1) % sides; F.append((a, b, b+sides, a+sides))
    F.append(tuple(o+cuts*sides+k for k in range(sides)))
P = {}
for j in range(N):
    for i in range(N):
        cx, cy = (i+.5+.10*rng.normal())/N, (j+.5+.10*rng.normal())/N; ln, tn, hh = .55+.25*rng.random(), rng.normal()*.35, .036*(.88+.24*rng.random()); P[i, j] = [(cx+math.cos(a)*q/N, cy+math.sin(a)*q/N, ln+.2*rng.normal(), tn+.5*rng.normal(), hh*(.92+.16*rng.random()), .0052*(.8+.4*rng.random())) for a, q in [(2*math.pi*k/K+rng.random(), .27*math.sqrt(rng.random())+.08) for k in range(K)]]
for j in range(-4, N+4):
    for i in range(-4, N+4):
        for x, y, *r in P[i % N, j % N]: strand(x+(i-i % N)/N, y+(j-j % N)/N, *r)
me = bpy.data.meshes.new('w'); me.from_pydata(V, [], F); me.polygons.foreach_set('use_smooth', [True]*len(F)); o = bpy.data.objects.new('w', me); s.collection.objects.link(o); fl = bpy.data.meshes.new('f'); fl.from_pydata([(-1, -1, 0), (2, -1, 0), (2, 2, 0), (-1, 2, 0)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('f', fl); s.collection.objects.link(g)
C = bpy.data.cameras.new('c'); C.type = 'ORTHO'; C.ortho_scale = 1; c = bpy.data.objects.new('c', C); c.location = (.5, .5, 2); s.collection.objects.link(c); s.camera = c; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = False; s.cycles.samples = 48; s.render.resolution_x = s.render.resolution_y = S; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'
W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1)
def shot(build, sky):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); q = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(build(t), q.inputs[0]); [(x.materials.clear(), x.materials.append(m)) for x in (me, fl)]; bg.inputs[1].default_value = sky; s.render.filepath = f'{HERE}/wbar.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(s.render.filepath); a = np.empty(S*S*4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(S, S, 4)[::-1, :, :3]
def normal(t): e = t.nodes.new('ShaderNodeEmission'); n = t.nodes.new('ShaderNodeNewGeometry'); k = t.nodes.new('ShaderNodeVectorMath'); k.operation = 'MULTIPLY_ADD'; k.inputs[1].default_value = k.inputs[2].default_value = (.5, .5, .5); t.links.new(n.outputs['Normal'], k.inputs[0]); t.links.new(k.outputs[0], e.inputs[0]); return e.outputs[0]
n = shot(normal, 0); a = shot(lambda t: t.nodes.new('ShaderNodeBsdfDiffuse').outputs[0], 1.)[..., 0]; a = np.clip(a/np.percentile(a, 97), 0, 1); print('mean', n.mean((0, 1)), a.mean())
Image.fromarray((np.stack([n[..., 0], n[..., 1], a], -1).clip(0, 1)*255+.5).astype(np.uint8)).save(f'{sys.argv[1]}/wbar.webp', quality=82, method=6)
