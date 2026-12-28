# Bake for the khatma kiosk (modelq.py): one side is baked with its five neighbours around it, so it can be repeated six times.
import sys, time, os; sys.path.insert(0, '/root/khz')
from scene import *; from modelq import *; from bookq import *
import bmesh
Q = float(os.environ.get('Q', 1)); OUT = '/root/khz/out/'; os.makedirs(OUT, exist_ok=True)
s = reset(); D = bpy.data; C = bpy.context; O = {b.name: b.mesh() for b in side()}; O['qfinial'] = finial().mesh()
def plain(n, c): m = mat(n, color=c, rough=(.6, 0)); t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = t; t.select = True; return m, t
M = {k: plain(k, c) for k, c in dict(wood=(.32, .12, .05), brass=(.55, .36, .14), cloth=(.02, .13, .075), book=(.10, .07, .035), dome=(.02, .12, .07), floor=(.05, .05, .05)).items()}
for n, m in dict(qwood='wood', qrelief='wood', qbrass='brass', qcloth='cloth', qdome='dome', qfinial='brass').items(): O[n].data.materials.append(M[m][0])
def select(*o):
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; C.view_layer.objects.active = o[0]
w = O['qwood']
for n in ('qwood', 'qcloth'): l = O[n].data.uv_layers.new(name='lm'); O[n].data.uv_layers.active = l
select(w, O['qcloth']); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.002, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
bk = D.objects.new('qbook', book_mesh()); s.collection.objects.link(bk); bk.data.materials.append(M['book'][0]); bk.matrix_world = qbook_matrix(); bk.data.uv_layers.active = bk.data.uv_layers['lm']; C.view_layer.update()
def six(o):
    for k in range(1, 6): c = o.copy(); s.collection.objects.link(c); c.matrix_world = Matrix.Rotation(k*pi/3, 4, 'Z') @ o.matrix_world
for n in ('qwood', 'qrelief', 'qbrass', 'qcloth', 'qdome'): six(O[n])
six(bk)
fl = D.objects.new('floor', D.meshes.new('floor')); s.collection.objects.link(fl); FX = 2.6; fl.data.from_pydata([T((-FX, QFLOOR, FX)), T((FX, QFLOOR, FX)), T((FX, QFLOOR, -FX)), T((-FX, QFLOOR, -FX))], [], [(0, 1, 2, 3)]); u = fl.data.uv_layers.new(name='lm')
for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = q
fl.data.materials.append(M['floor'][0])
# the room: the same from every side, because the kiosk turns under it
wd = D.worlds.new('w'); s.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1)
keys = [light('k', (math.sin((k+.5)*pi/3)*5.5, 4.6, math.cos((k+.5)*pi/3)*5.5), (0, .9, 0), (2.6, 2.6), 90, (1, 1, 1)) for k in range(6)]
strips = [light('s', (math.sin(k*pi/3)*.885, TOP-.01, math.cos(k*pi/3)*.885), (math.sin(k*pi/3)*.74, 0, math.cos(k*pi/3)*.74), (.62, .10), 15, (1, 1, 1)) for k in range(6)]
def lights(a, b): bg.inputs[1].default_value = .42 if a else 0; [setattr(k, 'hide_render', not a) for k in keys]; [setattr(k, 'hide_render', not b) for k in strips]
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
if 'case' in what: S1 = int(2048*(Q**.5 if Q < 1 else 1)); bake_img([w, O['qcloth']], (S1, S1), ['wood', 'cloth'], 160, 'qcase'); dump(w, lm=True); dump(O['qcloth'], lm=True)
if 'vert' in what:
    for n, m in (('qrelief', 'wood'), ('qbrass', 'brass'), ('qdome', 'dome'), ('qfinial', 'brass')): dump(O[n], bake_vert(O[n], m, 128))
if 'book' in what: bake_img([bk], (768, 768), ['book'], 200, 'qbook')
if 'floor' in what: bake_img([fl], (384, 384), ['floor'], 200, 'qfloor')
