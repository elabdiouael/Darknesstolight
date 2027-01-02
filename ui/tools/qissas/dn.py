# denoise a baked picture with Blender's own denoiser, guided by the colour picture
import bpy, numpy as np, os
def denoise(light, albedo):
    H, W = light.shape[:2]; s = bpy.data.scenes.new('dn'); s.render.resolution_x, s.render.resolution_y = W, H; s.render.resolution_percentage = 100
    ng = bpy.data.node_groups.new('dn', 'CompositorNodeTree'); s.compositing_node_group = ng
    def img(n, a): i = bpy.data.images.new(n, W, H, float_buffer=True, alpha=False); i.colorspace_settings.name = 'Non-Color'; b = np.ones((H, W, 4), np.float32); b[..., :3] = a; i.pixels.foreach_set(b.ravel()); i.update(); x = ng.nodes.new('CompositorNodeImage'); x.image = i; return x
    a, b = img('L', light), img('A', albedo); d = ng.nodes.new('CompositorNodeDenoise'); ng.links.new(a.outputs[0], d.inputs[0]); ng.links.new(b.outputs[0], d.inputs['Albedo']); ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); o = ng.nodes.new('NodeGroupOutput'); ng.links.new(d.outputs[0], o.inputs[0])
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; s.render.engine = 'BLENDER_WORKBENCH' if False else 'CYCLES'; s.cycles.samples = 1; s.render.use_compositing = True; s.render.compositor_device = 'CPU'; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; f = f'/tmp/dn{os.getpid()}.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True, scene=s.name); i = bpy.data.images.load(f); i.colorspace_settings.name = 'Non-Color'; r = np.empty(W*H*4, np.float32); i.pixels.foreach_get(r); os.remove(f); return r.reshape(H, W, 4)[..., :3]
if __name__ == '__main__':
    r = np.random.default_rng(1); g = np.linspace(0, 1, 256)[None, :, None]*np.ones((256, 256, 3)); n = np.clip(g+r.normal(0, .2, g.shape), 0, 9); d = denoise(n, np.ones_like(g)*.5); print('err before', np.abs(n-g).mean(), 'after', np.abs(d-g).mean())
