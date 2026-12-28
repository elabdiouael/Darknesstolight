# Bake for the memorisation board (modell.py). R = room with the board at rest, G = the same after it has turned (half a turn for the board, a quarter for the table), B = dirt and wear.
import sys, time, os; sys.path.insert(0, '/root/khz')
from scene import *; from modell import *
import bmesh
Q = float(os.environ.get('Q', 1)); OUT = '/root/khz/out/'; os.makedirs(OUT, exist_ok=True)
s = reset(); D_ = bpy.data; C = bpy.context; G = {k: f() for k, f in GROUPS.items()}; O = {b.name: b.mesh() for g in G.values() for b in g}; SPIN = [O[b.name] for k in ('board', 'cradle') for b in G[k]]; TONE = {b.name: b.tone for g in G.values() for b in g if hasattr(b, 'tone')}
def plain(n, c): m = mat(n, color=c, rough=(.6, 0)); t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = t; t.select = True; return m, t
M = {k: plain(k, c) for k, c in dict(wood=(.30, .11, .05), brass=(.55, .36, .14), silk=(.02, .16, .08), clay=(.62, .50, .32), tile=(.35, .36, .30), jar=(.7, .7, .62), bead=(.12, .03, .02), floor=(.05, .05, .05)).items()}
MM = dict(bwood='wood', bcarv='wood', bbrass='brass', bsilk='silk', bclay='clay', cwood='wood', cbrass='brass', twood='wood', tcarv='wood', tbrass='brass', ttile='tile', pjar='jar', pbead='bead', pbrass='brass', pcup='jar', psilk='silk')
for n, m in MM.items(): O[n].data.materials.append(M[m][0])
def select(*o):
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; C.view_layer.objects.active = o[0]
for n in ('bwood', 'twood'):
    l = O[n].data.uv_layers.new(name='lm'); O[n].data.uv_layers.active = l; select(O[n]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.004, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
for at, r in (((JAR[0]-.03, TT+.06, JAR[1]-.02), (.10, .07, 0)), ((JAR[0]-.045, TT+.06, JAR[1]+.022), (-.04, .36, .4))): p = pen().mesh(); p.name = 'pen_'; p.data.materials.append(M['bead'][0]); p.location = T(at); p.rotation_euler = r
fl = D_.objects.new('floor', D_.meshes.new('floor')); s.collection.objects.link(fl); FX = 2.3; fl.data.from_pydata([T((-FX, FL, FX)), T((FX, FL, FX)), T((FX, FL, -FX)), T((-FX, FL, -FX))], [], [(0, 1, 2, 3)]); u = fl.data.uv_layers.new(name='lm')
for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = q
fl.data.materials.append(M['floor'][0])
wd = D_.worlds.new('w'); s.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .40
light('k', (-3.0, 4.6, 5.6), (0, .9, 0), (1.7, 1.7), 430, (1, 1, 1)); light('f', (3.6, 2.2, 5.0), (0, .9, 0), (2.5, 2.5), 70, (1, 1, 1)); light('r', (2.8, 3.0, -3.0), (0, 1, 0), (1.2, 1.2), 150, (1, 1, 1))
def state(o, k):
    a = 0 if k != 1 else (pi if o in SPIN else pi/2)
    for x in SPIN: x.rotation_euler = (0, 0, a)
    C.view_layer.update()
# cavity (soft dirt) and worn edges as one signal: .5 neutral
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
        undo = [worn(M[m][0]) for m in mats] if k == 2 else []; state(objs[0], k); s.cycles.samples = 24 if k == 2 else max(8, int(smp*Q)); select(*objs)
        if k == 2: bpy.ops.object.bake(type='EMIT', margin=6, use_clear=True)
        else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True)
        [f() for f in undo]; res.append(grab(im)); print(tag, k, 'max', res[-1].max((0, 1)), f'{time.time()-t0:.0f}s', flush=True)
    np.savez_compressed(OUT+tag+'.npz', a=res[0][..., 0], b=res[1][..., 0], c=res[2])
def bake_vert(o, m, smp):
    cols = []
    for k in (0, 1, 2):
        a = o.data.color_attributes.new(f'c{k}', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = a; undo = worn(M[m][0]) if k == 2 else None; state(o, k); s.cycles.samples = 32 if k == 2 else max(8, int(smp*Q)); select(o); t0 = time.time()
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

what = sys.argv[1:] or ['map', 'vert', 'floor']; s.render.bake.margin_type = 'EXTEND'; s.cycles.max_bounces = 5
def tone(o):
    if o.name in TONE: d = dict(np.load(OUT+'g_'+o.name+'.npz')); lt = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('loop_total', lt); d['tone'] = np.repeat(np.array(TONE[o.name], np.float32), lt); np.savez_compressed(OUT+'g_'+o.name+'.npz', **d)
if 'vert' in what:
    for n in MM:
        if n not in ('bwood', 'twood'): dump(O[n], bake_vert(O[n], MM[n], 128)); tone(O[n])
if 'map' in what:
    for n, z in (('bwood', 1024), ('twood', 768)): bake_img([O[n]], (z, z), ['wood'], 160, 'l'+n); dump(O[n], lm=True)
if 'floor' in what: bake_img([fl], (320, 320), ['floor'], 160, 'lfloor')
p = pen().mesh(); p.name = 'pen'; dump(p)
for n, o in O.items():
    if len(o.data.polygons) and n in TONE: assert len(TONE[n]) == len(o.data.polygons), n
