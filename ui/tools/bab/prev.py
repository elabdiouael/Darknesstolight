import sys, os; from scene import *; from modelb import *
OUT_ = sys.argv[1]; op = float(sys.argv[2]) if len(sys.argv) > 2 else OPEN; W_ = int(sys.argv[3]) if len(sys.argv) > 3 else 700; smp = int(sys.argv[4]) if len(sys.argv) > 4 else 48; crop = [float(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else None
s = reset(); D_ = bpy.data
def M(n, c, r=.5, m=0): x = mat(n, color=c, rough=(r, 0), metal=m); return x
wood = mat('wood', 'rosewood_veneer1', 1.0, hue=(.5, .9, 1.1), nor=.5); G_ = M('gold', (.78, .50, .16), .24, 1); E_ = M('en', (.006, .085, .045), .30); P_ = M('pl', (.62, .55, .42), .8); ST = M('st', (.60, .55, .45), .35); GL = M('gl', (1, .7, .3), .3); WA = M('wa', (.01, .10, .07), .04)
tm = mat('tile', color=(.5, .5, .5), rough=(.12, 0)); N, L_ = tm.node_tree.nodes, tm.node_tree.links; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'tcol'; b_ = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); L_.new(at.outputs[0], b_.inputs['Base Color'])
MM = dict(frail=G_, fgold=G_, ftile=tm, fstuc=P_, fbase=P_, lwood=wood, lcarv=wood, lgold=G_, lenam=E_, ogold=G_, oglass=GL, nston=ST, ntile=tm, nwat=WA)
COL = [(.62, .56, .42), (.012, .16, .09), (.004, .035, .024), (.72, .46, .13)]
O = {}
for k, g in GROUPS.items():
    for b in g():
        m = b.mesh(); m.data.materials.append(MM[b.name]); O[b.name] = m
        if getattr(b, 'tone', None) and b.name.endswith('tile'):
            a = m.data.attributes.new('tcol', 'FLOAT_COLOR', 'FACE')
            for i, t in enumerate(b.tone): c = COL[int(t*8) % 4]; q = .72+.56*(t*8 % 1); a.data[i].color = (*[x*q for x in c], 1)
        if k == 'leaf':
            for sg in (1, -1):
                o = m if sg > 0 else D_.objects.new(b.name+'R', m.data); 
                if sg < 0: s.collection.objects.link(o); o.scale = (-1, 1, 1)
                o.location = T((-sg*HW, 0, -J*.9)); o.rotation_euler = (0, 0, sg*op)
        if k == 'lamp': m.location = T((0, 1.93, -.25))
def plane(n, v, m): me = D_.meshes.new(n); me.from_pydata([T(p) for p in v], [], [[0, 1, 2, 3]]); o = D_.objects.new(n, me); s.collection.objects.link(o); me.materials.append(m); return o
wall = Polygon([(-9, -HH-.3), (9, -HH-.3), (9, 6), (-9, 6)]); q = Build('wall'); hole = [(x, y) for x, y in C_]+[(-x, y) for x, y in C_[::-1][1:]]; q.slab(ring(wall), -.02, 0, 0, holes=[ring(Polygon(hole))[::-1]]); m = q.mesh(); m.data.materials.append(M('wallm', (.012, .05, .035), .9))
plane('fl', [(-4, -HH, -.5), (4, -HH, -.5), (4, -HH, -4.5), (-4, -HH, -4.5)], M('flm', (.03, .12, .08), .25)); plane('fl2', [(-9, -HH-.28, 6), (9, -HH-.28, 6), (9, -HH-.28, -.1), (-9, -HH-.28, -.1)], M('fl2m', (.02, .07, .05), .4))
sk = D_.materials.new('sky'); sk.use_nodes = True; n = sk.node_tree.nodes; n.clear(); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (.75, .85, .55, 1); e.inputs[1].default_value = 2.4; ou = n.new('ShaderNodeOutputMaterial'); sk.node_tree.links.new(e.outputs[0], ou.inputs[0]); plane('sk', [(-5, -HH, -4.6), (5, -HH, -4.6), (5, 6, -4.6), (-5, 6, -4.6)], sk)
world(.25); light('k', (-3.2, 4.2, 6), (0, 0, 0), (1.6, 1.6), 420, (1, .86, .66)); light('f', (4, 1, 6), (0, 0, 0), (3, 3), 90, (.8, 1, .9))
c = D_.cameras.new('c'); co = D_.objects.new('c', c); s.collection.objects.link(co); s.camera = co; co.location = T((0, .9, 20)); co.rotation_euler = (T((0, -.02, 0))-co.location).to_track_quat('-Z', 'Y').to_euler(); c.lens = 36*20/5.4/1.0; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36*20/4.9
s.render.resolution_x, s.render.resolution_y = W_, int(W_*1.12); s.cycles.samples = smp; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.render.filepath = OUT_
if crop: s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = crop
bpy.ops.render.render(write_still=True)
