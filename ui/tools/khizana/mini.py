# two small pictures of the board for the wall of 114: bare wood, and covered with clay (with its cord)
import sys; sys.path.insert(0, '/root/khz')
from scene import *; from modell import *
s = reset(); O = {b.name: b.mesh() for b in GROUPS['board']()}; PUB = sys.argv[1]
WOOD = mat('wood', 'rosewood_veneer1', hue=(.5, .92, 1.15), rough=(.30, .62)); BR = mat('brass', color=(.80, .53, .20), rough=(.26, 0), metal=1); SI = mat('silk', color=(.01, .16, .08), rough=(.6, 0)); CL = mat('clay', color=(.7, .6, .4), rough=(.85, 0))
N, L = CL.node_tree.nodes, CL.node_tree.links; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(PUB+'selsal.webp'); u = N.new('ShaderNodeUVMap'); u.uv_map = 'uv0'; L.new(u.outputs[0], t.inputs[0]); L.new(t.outputs[0], next(n for n in N if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
me = O['bclay'].data
for l in me.loops: p = me.vertices[l.vertex_index].co; me.uv_layers['uv0'].data[l.index].uv = (p.x/FW+.5, (p.z-.05)/FH)
for n, m in dict(bwood=WOOD, bcarv=WOOD, bbrass=BR, bsilk=SI, bclay=CL).items(): O[n].data.materials.append(m)
world(.55, 2.2); light('k', (-2.4, 4.4, 4.6), (0, 1.2, 0), (1.4, 1.4), 420, (1, .93, .82))
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; c.type = 'ORTHO'; c.sensor_fit = 'VERTICAL'; c.ortho_scale = 2.835; co.location = T((0, 1.3175, 6)); co.rotation_euler = (T((0, 1.3175, 0))-co.location).to_track_quat('-Z', 'Y').to_euler()
s.render.resolution_x, s.render.resolution_y = 480, 820; s.render.film_transparent = True; s.cycles.samples = 64; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = -.15
for n, hide in (('a', True), ('b', False)): O['bclay'].hide_render = O['bsilk'].hide_render = hide; s.render.filepath = f'/root/khz/mini_{n}.png'; bpy.ops.render.render(write_still=True)
