# Light for the Quran stand (modelh.py): R = room, B = dirt and wear. The rail panel is baked between its neighbours, with the page block in place.
import sys; sys.path.insert(0, '/root/khz')
src = open('/root/khz/bakel.py').read(); a, b = src.index('import sys'), src.index("wd = D_.worlds.new('w')")
from modelh import *; from scene import *
import time, os
Q = 1; OUT = '/root/khz/out/'; s = reset(); D_ = bpy.data; C = bpy.context
def plain(n, c): m = mat(n, color=c, rough=(.6, 0)); t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = t; t.select = True; return m, t
M = {k: plain(k, c) for k, c in dict(wood=(.30, .11, .05), brass=(.55, .36, .14), page=(.62, .48, .26), silk=(.02, .16, .08)).items()}
def select(*o):
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; C.view_layer.objects.active = o[0]
O = {}; L = 9*PW
for x, m in zip(rail(), ('wood', 'brass')):
    o = outward(x).mesh() if x.name == 'hbrass' else x.mesh(); o.data.materials.append(M[m][0]); O[x.name] = (o, m)
    for k in range(-4, 5):
        if k: c = o.copy(); s.collection.objects.link(c); c.location.x = k*PW
for sd in (-1, 1):
    for x, m in zip(cheek(sd), ('wood', 'brass')): o = outward(x).mesh(); o.location.x = sd*(L/2+.055); o.data.materials.append(M[m][0]); O[x.name] = (o, m)
for x, m in ((tab(), 'wood'), (fringe(), 'silk')): t_ = x.tone; o = outward(x).mesh(); o.location = T((0, 0 if x.name == 'htab' else .30, 3 if x.name == 'htab' else HD/2+.16)); o.data.materials.append(M[m][0]); O[x.name] = (o, m); o['tone'] = [float(q) for q in t_]
bx = Build('page'); bx.rbox(L-.04, .98, HD, 0, .49, 0, .01); o = bx.mesh(); o.data.materials.append(M['page'][0])
wd = D_.worlds.new('w'); s.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .42
light('k', (-3.0, 4.6, 5.6), (0, .3, 0), (2.4, 2.4), 430, (1, 1, 1)); light('f', (3.6, 2.2, 5.0), (0, .3, 0), (2.5, 2.5), 110, (1, 1, 1))
def state(o, k): pass
i = src.index('# cavity'); j = src.index("what = sys.argv[1:]"); exec(src[i:j])
s.cycles.max_bounces = 5
for n, (o, m) in O.items():
    dump(o, bake_vert(o, m, 160))
    if 'tone' in o: d = dict(np.load(OUT+'g_'+n+'.npz')); lt = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('loop_total', lt); t = np.array(list(o['tone']), np.float32); assert len(t) == len(lt), n; d['tone'] = np.repeat(t, lt); np.savez_compressed(OUT+'g_'+n+'.npz', **d)
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; c.sensor_fit = 'VERTICAL'; c.angle = math.radians(13)
for n, m in dict(wood=mat('W', 'rosewood_veneer1', hue=(.5, .92, .9), rough=(.28, .62)), brass=mat('B', color=(.80, .53, .20), rough=(.26, 0), metal=1), page=mat('P', color=(.7, .5, .2), rough=(.4, 0)), silk=mat('S', color=(.01, .16, .08), rough=(.6, 0))).items():
    for o in s.objects:
        if o.type == 'MESH' and o.data.materials and o.data.materials[0].name == n: o.data.materials[0] = m
di = 2.2/2/math.tan(math.radians(6.5)); co.location = T((0, .47+math.sin(.44)*di, math.cos(.44)*di)); co.rotation_euler = (T((0, .47, 0))-co.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = 1500, 640; s.render.film_transparent = True; s.cycles.samples = 24; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.render.filepath = '/root/khz/h.png'; bpy.ops.render.render(write_still=True)
