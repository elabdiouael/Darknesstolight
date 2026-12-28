import sys, time, os; sys.path.insert(0, __import__('os').path.dirname(__file__))
from scene import *
Q = float(os.environ.get('Q', 1)); OUT = 'out/'; os.makedirs(OUT, exist_ok=True)
s = reset(); parts = make(); O = {b.name: b.mesh() for b in parts}; D = bpy.data; C = bpy.context
# simple materials: the wood colour matters for the light that bounces
def plain(n, c): m = mat(n, color=c, rough=(.6, 0)); t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = t; t.select = True; return m, t
M = {k: plain(k, c) for k, c in dict(wood=(.32, .12, .05), brass=(.55, .36, .14), cloth=(.02, .13, .075), book=(.10, .07, .035), floor=(.05, .05, .05)).items()}
for n in ('wood', 'relief', 'door'): O[n].data.materials.append(M['wood'][0])
for n in ('brass', 'dbrass'): O[n].data.materials.append(M['brass'][0])
O['cloth'].data.materials.append(M['cloth'][0]); SW = 2.35
twins = []
for a in (O['door'], O['dbrass']):
    a.location = T((-(W/2+.012), 0, OD/2+.012)); a.rotation_euler = (0, 0, -SW); b = a.copy(); s.collection.objects.link(b); b.location = T((W/2+.012, 0, OD/2+.012)); b.scale = (-1, 1, 1); b.rotation_euler = (0, 0, SW); twins.append(b)
def select(*o):
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; C.view_layer.objects.active = o[0]
# one lightmap for the still wood and the cloth
for n in ('wood', 'cloth'): l = O[n].data.uv_layers.new(name='lm'); O[n].data.uv_layers.active = l
w = O['wood']; select(w); me = w.data
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose(); bpy.ops.object.mode_set(mode='OBJECT')
import bmesh; bm = bmesh.new(); bm.from_mesh(me); back = [f for f in bm.faces if (f.normal.y > .9 and f.calc_center_median().y > OD/2-.12) or (f.normal.z > .5 and f.calc_center_median().z > TY+.38 and max(v.co.y for v in f.verts)-min(v.co.y for v in f.verts) > .3)]; bmesh.ops.delete(bm, geom=back, context='FACES'); bm.to_mesh(me); bm.free(); print('dropped', len(back))
select(w, O['cloth']); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0015, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
# volumes
bm0 = book_mesh(); cells = []
for i in range(31):
    o = D.objects.new('b', bm0.copy()); s.collection.objects.link(o); o.data.materials.append(M['book'][0]); place(o, i % 30 if i < 30 else 14, *((0, 0) if i < 30 else (1, 1))); l = o.data.uv_layers['lm'].data; cx, cy = i % 8, i//8
    for d in l: d.uv = ((d.uv[0]+cx)/8, (d.uv[1]+cy)/4)
    o.data.uv_layers.active = o.data.uv_layers['lm']; cells.append(o)
cells[30].hide_render = True
# floor
fl = D.objects.new('floor', D.meshes.new('floor')); s.collection.objects.link(fl); FX, FZ = 3.6, 2.2; fl.data.from_pydata([T((-FX, FLOOR, FZ)), T((FX, FLOOR, FZ)), T((FX, FLOOR, -FZ)), T((-FX, FLOOR, -FZ))], [], [(0, 1, 2, 3)]); u = fl.data.uv_layers.new(name='lm')
for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = q
fl.data.materials.append(M['floor'][0])
bg = world(.55, 2.2); keys = [light('k', (-3.4, 4.8, 6.0), (0, 0, 0), (2.4, 2.4), 560, (1, 1, 1)), light('f', (3.6, 1.2, 6.5), (0, 0, 0), (3, 3), 90, (1, 1, 1))]
strips = [light('s', (0, IH/2-r*SH-TK/2-.012, OD/2-.085), (0, IH/2-r*SH-1, OD/2-.02), (IW-.1, .03), 26, (1, 1, 1)) for r in range(ROWS)]
def lights(a, b): bg.inputs[1].default_value = .55 if a else 0; [setattr(k, 'hide_render', not a) for k in keys]; [setattr(k, 'hide_render', not b) for k in strips]
# cavity (soft dirt) and worn edges as one signal: .5 neutral
def worn(m):
    N, L = m.node_tree.nodes, m.node_tree.links; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); e = N.new('ShaderNodeEmission'); ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .09; ao.samples = 8; bv = N.new('ShaderNodeBevel'); bv.inputs[0].default_value = .012; bv.samples = 6; g = N.new('ShaderNodeNewGeometry'); d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'
    L.new(bv.outputs[0], d.inputs[0]); L.new(g.outputs['Normal'], d.inputs[1])
    c = N.new('ShaderNodeCombineColor'); L.new(ao.outputs['AO'], c.inputs[0]); L.new(d.outputs['Value'], c.inputs[1]); L.new(g.outputs['Pointiness'], c.inputs[2]); L.new(c.outputs[0], e.inputs[0]); old = out.inputs[0].links[0].from_socket; L.new(e.outputs[0], out.inputs[0]); return lambda: L.new(old, out.inputs[0])
def grab(im): a = np.empty(im.size[0]*im.size[1]*4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[..., :3].copy()
def bake_img(objs, size, mats, smp, tag):
    res = []
    for k in (0, 1, 2):
        t0 = time.time(); im = D.images.new(f'{tag}{k}', *size, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
        for m in mats: M[m][1].image = im
        undo = [worn(M[m][0]) for m in mats] if k == 2 else []; lights(k == 0, k == 1); s.cycles.samples = 24 if k == 2 else max(8, int(smp*Q)); select(*objs)
        if k == 2: bpy.ops.object.bake(type='EMIT', margin=6, use_clear=True)
        else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True)
        [f() for f in undo]; res.append(grab(im)); print(tag, k, 'max', res[-1].max((0, 1)), f'{time.time()-t0:.0f}s', flush=True)
    np.savez_compressed(OUT+tag+'.npz', a=res[0][..., 0], b=res[1][..., 0], c=res[2])
def bake_vert(o, m, smp):
    cols = []
    for k in (0, 1, 2):
        a = o.data.color_attributes.new(f'c{k}', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = a; undo = worn(M[m][0]) if k == 2 else None; lights(k == 0, k == 1); s.cycles.samples = 32 if k == 2 else max(8, int(smp*Q)); select(o); t0 = time.time()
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
what = sys.argv[1:] or ['vert', 'case', 'book', 'floor']; s.render.bake.margin_type = 'EXTEND'; s.cycles.max_bounces = 5
S1 = int(2048*(Q**.5 if Q < 1 else 1))
if 'case' in what: bake_img([w, O['cloth']], (S1, S1), ['wood', 'cloth'], 160, 'case'); dump(w, lm=True); dump(O['cloth'], lm=True)
if 'vert' in what:
    for n, m in (('relief', 'wood'), ('door', 'wood'), ('brass', 'brass'), ('dbrass', 'brass')): dump(O[n], bake_vert(O[n], m, 128))
if 'book' in what:
    bake_img(cells[:30], (1024, 1024), ['book'], 200, 'book'); cells[14].hide_render = True; cells[30].hide_render = False; bake_img([cells[30]], (1024, 1024), ['book'], 200, 'bookopen'); bm0.name = 'book'; o = D.objects.new('book', bm0); s.collection.objects.link(o); dump(o, lm=True, zone=True)
if 'floor' in what: bake_img([fl], (512, 312), ['floor'], 200, 'floor')
