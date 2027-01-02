# Bake for the door of the home page (modelb.py). R = light of the room, doors closed for the leaves; G = the sky through the open door; B = dirt and wear.
import sys, time, os
from scene import *; from modelb import *
Q = float(os.environ.get('Q', 1)); OUT = '/root/bab/out/'; s = reset(); D_ = bpy.data; C = bpy.context; G = {k: g() for k, g in GROUPS.items()}
def merge(a, b, ta, tb):
    n = len(a.v); a.tone = [ta]*len(a.f)+[tb]*len(b.f); a.v += b.v; a.f += [[i+n for i in f] for f in b.f]; a.uv += b.uv; a.sm += b.sm
B_ = {b.name: b for g in G.values() for b in g}; merge(B_['lwood'], B_['lenam'], 0, 1); B_['fbase'].tone = None; merge(B_['fbase'], B_['nston'], 0, 1); del B_['lenam'], B_['nston']
O = {n: b.mesh() for n, b in B_.items()}; TONE = {n: b.tone for n, b in B_.items() if getattr(b, 'tone', None)}
def plain(n, c): m = mat(n, color=c, rough=(.6, 0)); t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = t; t.select = True; return m, t
M = {k: plain(k, c) for k, c in dict(wood=(.26, .11, .06), gold=(.55, .36, .14), tile=(.16, .26, .16), plas=(.60, .52, .38), glass=(.8, .6, .3), wat=(.1, .2, .16), dark=(.03, .10, .07)).items()}
MM = dict(frail='gold', fgold='gold', ftile='tile', fstuc='plas', fbase='plas', lwood='wood', lcarv='wood', lgold='gold', ogold='gold', oglass='glass', ntile='tile', nwat='wat')
for n, m in MM.items(): O[n].data.materials.append(M[m][0])
LEAF = [O[n] for n in ('lwood', 'lcarv', 'lgold')]; TW = []
for o in LEAF: t = D_.objects.new(o.name+'R', o.data); s.collection.objects.link(t); t.scale = (-1, 1, 1); TW.append(t)
for n in ('ogold', 'oglass'): O[n].location = T((0, 1.93, -.25))
def pose(op):
    for o in LEAF: o.location = T((-HW, 0, -J*.9)); o.rotation_euler = (0, 0, op)
    for o in TW: o.location = T((HW, 0, -J*.9)); o.rotation_euler = (0, 0, -op)
def select(*o):
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; C.view_layer.objects.active = o[0]
for n in ('lwood', 'fbase'):
    l = O[n].data.uv_layers.new(name='lm'); O[n].data.uv_layers.active = l; select(O[n]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.004, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
def plane(n, v, m): me = D_.meshes.new(n); me.from_pydata([T(p) for p in v], [], [[0, 1, 2, 3]]); o = D_.objects.new(n, me); s.collection.objects.link(o); me.materials.append(m); return o
wq = Build('wall'); hole = [(x, y) for x, y in C_]+[(-x, y) for x, y in C_[::-1][1:]]; wq.slab(ring(Polygon([(-9, -HH-3), (9, -HH-3), (9, 8), (-9, 8)])), -.06, -.004, 0, holes=[ring(Polygon(hole).buffer(.004))[::-1]]); wm = wq.mesh(); wm.data.materials.append(M['dark'][0])
fl = plane('fl', [(-3.6, -HH, -.5), (3.6, -HH, -.5), (3.6, -HH, -4.6), (-3.6, -HH, -4.6)], M['dark'][0]); u = fl.data.uv_layers.new(name='lm')
for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = q
sk = D_.materials.new('sky'); sk.use_nodes = True; n = sk.node_tree.nodes; n.clear(); em = n.new('ShaderNodeEmission'); ou = n.new('ShaderNodeOutputMaterial'); sk.node_tree.links.new(em.outputs[0], ou.inputs[0])
plane('s1', [(-6, -HH, -6), (6, -HH, -6), (6, 7, -6), (-6, 7, -6)], sk); plane('s2', [(-6, 7, -6), (6, 7, -6), (6, 7, -.1), (-6, 7, -.1)], sk)
wd = D_.worlds.new('w'); s.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1)
LT = [light('k', (-2.4, 4.4, 5.6), (0, 0, 0), (1.5, 1.5), 430, (1, 1, 1)), light('f', (3.2, .5, 6), (0, 0, 0), (2.5, 2.5), 60, (1, 1, 1))]
def state(o, k):
    pose(0 if o in LEAF and k != 1 else OPEN); bg.inputs[1].default_value = .30 if k == 0 else 0; em.inputs[1].default_value = 0 if k == 0 else 1.25
    for l in LT: l.hide_render = k == 1
    C.view_layer.update()
def worn(m):
    N, L = m.node_tree.nodes, m.node_tree.links; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); e = N.new('ShaderNodeEmission'); ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .09; ao.samples = 8; bv = N.new('ShaderNodeBevel'); bv.inputs[0].default_value = .012; bv.samples = 6; g = N.new('ShaderNodeNewGeometry'); d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'
    L.new(bv.outputs[0], d.inputs[0]); L.new(g.outputs['Normal'], d.inputs[1])
    c = N.new('ShaderNodeCombineColor'); L.new(ao.outputs['AO'], c.inputs[0]); L.new(d.outputs['Value'], c.inputs[1]); L.new(g.outputs['Pointiness'], c.inputs[2]); L.new(c.outputs[0], e.inputs[0]); old = out.inputs[0].links[0].from_socket; L.new(e.outputs[0], out.inputs[0]); return lambda: L.new(old, out.inputs[0])
def grab(im): a = np.empty(im.size[0]*im.size[1]*4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[..., :3].copy()
def bake_img(objs, size, mats, smp, tag):
    res = []
    for k in (0, 1, 2):
        t0 = time.time(); im = D_.images.new(f'{tag}{k}', *size, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
        for m in mats: M[m][1].image = im
        undo = [worn(M[m][0]) for m in mats] if k == 2 else []; state(objs[0], k); s.cycles.samples = 16 if k == 2 else max(8, int(smp*Q)); select(*objs)
        if k == 2: bpy.ops.object.bake(type='EMIT', margin=6, use_clear=True)
        else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True)
        [f() for f in undo]; res.append(grab(im)); print(tag, k, 'max', res[-1].max((0, 1)), f'{time.time()-t0:.0f}s', flush=True)
    np.savez_compressed(OUT+tag+'.npz', a=res[0][..., 0], b=res[1][..., 0], c=res[2])
def bake_vert(o, m, smp):
    cols = []
    for k in (0, 1, 2):
        a = o.data.color_attributes.new(f'c{k}', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = a; undo = worn(M[m][0]) if k == 2 else None; state(o, k); s.cycles.samples = 20 if k == 2 else max(8, int(smp*Q)); select(o); t0 = time.time()
        if k == 2: bpy.ops.object.bake(type='EMIT', target='VERTEX_COLORS', use_clear=True)
        else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True)
        if undo: undo()
        a = o.data.color_attributes[f'c{k}']; x = np.empty(len(a.data)*4, np.float32); a.data.foreach_get('color', x); cols.append(x.reshape(-1, 4)[:, :3]); print(o.name, k, cols[-1].mean(0), f'{time.time()-t0:.0f}s', flush=True)
    return cols
def dump(o, cols=None, lm=False, zone=False):
    me = o.data; me.calc_loop_triangles(); tri = np.empty(len(me.loop_triangles)*3, np.int32); me.loop_triangles.foreach_get('loops', tri); nl = len(me.loops); vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]; no = np.empty(nl*3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
    P = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); Nn = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1); d = dict(P=P, N=Nn, tri=tri)
    for k in ('uv0',)+(('lm',) if lm else ()): x = np.empty(nl*2, np.float32); me.uv_layers[k].data.foreach_get('uv', x); d[k] = x.reshape(-1, 2)
    if cols: d['a'], d['b'], d['c'] = cols[0][:, 0], cols[1][:, 0], cols[2]
    if zone: z = np.empty(len(me.polygons), np.int32); me.attributes['zone'].data.foreach_get('value', z); lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); d['zone'] = np.repeat(z, lt)
    np.savez_compressed(OUT+'g_'+o.name+'.npz', **d)


s.render.bake.margin_type = 'EXTEND'; s.cycles.max_bounces = 5; what = sys.argv[1:] or ['vert', 'map', 'floor']
def tone(o):
    if o.name in TONE: d = dict(np.load(OUT+'g_'+o.name+'.npz')); lt = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('loop_total', lt); assert len(TONE[o.name]) == len(lt), o.name; d['tone'] = np.repeat(np.array(TONE[o.name], np.float32), lt); np.savez_compressed(OUT+'g_'+o.name+'.npz', **d)
if 'vert' in what:
    for n in MM:
        if n not in ('lwood', 'fbase') and n in os.environ.get('ONLY', n).split(','): dump(O[n], bake_vert(O[n], MM[n], 96)); tone(O[n])
if 'map' in what:
    for n, z in [q for q in (('lwood', 1024), ('fbase', 1024)) if q[0] in os.environ.get('ONLY', q[0]).split(',')]: bake_img([O[n]], (z, z), [MM[n]], 128, 'l'+n); dump(O[n], lm=True); tone(O[n])
if 'floor' in what: bake_img([fl], (384, 216), ['dark'], 160, 'lfloor')
