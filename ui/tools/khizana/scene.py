import sys; sys.path.insert(0, __import__('os').path.dirname(__file__))
from model import *
S = 'tex/'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'AUTO'; return s
def img(n, data=False):
    i = bpy.data.images.load(S+n, check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
def mat(name, tex=None, scale=1, color=None, rough=(.3, .6), metal=0, hue=None, nor=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = metal
    if tex:
        u = N.new('ShaderNodeUVMap'); u.uv_map = 'uv0'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,)*3; L.new(u.outputs[0], mp.inputs[0])
        def t(f, d): n = N.new('ShaderNodeTexImage'); n.image = img(f, d); L.new(mp.outputs[0], n.inputs[0]); return n
        a = t(tex+'_diff.jpg', False); c = a.outputs[0]
        if color: # tint by luminance
            bw = N.new('ShaderNodeRGBToBW'); L.new(c, bw.inputs[0]); x = N.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L.new(bw.outputs[0], x.inputs[1]); x.inputs[2].default_value = (*color, 1); c = x.outputs[0]
        if hue: h = N.new('ShaderNodeHueSaturation'); h.inputs[0].default_value, h.inputs[1].default_value, h.inputs[2].default_value = hue; L.new(c, h.inputs[4]); c = h.outputs[0]
        L.new(c, b.inputs['Base Color']); r = t(tex+'_rough.jpg', True); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value, mr.inputs[4].default_value = rough; L.new(r.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], b.inputs['Roughness'])
        n = t(tex+'_nor_gl.jpg', True); nm = N.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = nor; nm.uv_map = 'uv0'; L.new(n.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], b.inputs['Normal'])
    else: b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough[0]
    return m
def book_mesh():
    v, f, uv, zone, lm = book(); me = bpy.data.meshes.new('book'); me.from_pydata([T(p) for p in v], [], f); l = me.uv_layers.new(name='uv0')
    for lp in me.loops: l.data[lp.index].uv = uv[lp.vertex_index]
    k = me.uv_layers.new(name='lm')
    for lp in me.loops: k.data[lp.index].uv = lm[lp.vertex_index]
    me.polygons.foreach_set('use_smooth', [True]*len(f)); a = me.attributes.new('zone', 'INT', 'FACE'); a.data.foreach_set('value', zone); me.update(); return me
def place(o, i, pull=0, turn=0):
    x, y = seat(i); rr = random.Random(i*37+5); s = .95+rr.random()*.075; mx = max(-IW/2+.55, min(IW/2-.55, x))
    o.location = T((x+(mx-x)*turn, y+pull*.05+turn*.05, OD/2-.10-rr.random()*.03+pull*.52+turn*.42)); o.scale = (1, 1, s); o.rotation_euler = (0, 0, -.95*turn+rr.uniform(-.02, .02)*(1-turn))
def light(kind, at, look, size, power, color, name='l'):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = color; l.shape = 'RECTANGLE'; l.size, l.size_y = size; o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = T(at); o.rotation_euler = (T(look)-T(at)).to_track_quat('-Z', 'Y').to_euler(); return o
def world(k=.6, rot=0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(S+'room.hdr'); b = next(n for n in N if n.type == 'BACKGROUND'); L.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = k; c = N.new('ShaderNodeTexCoord'); m = N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value[2] = rot; L.new(c.outputs[0], m.inputs[0]); L.new(m.outputs[0], e.inputs[0]); return b
