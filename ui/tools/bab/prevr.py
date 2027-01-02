import sys, os; from scene import *; from modelr import *
OUT_ = sys.argv[1]; op = float(sys.argv[2]) if len(sys.argv) > 2 else OPEN; W_ = int(sys.argv[3]) if len(sys.argv) > 3 else 700; smp = int(sys.argv[4]) if len(sys.argv) > 4 else 48; crop = [float(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else None
s = reset(); D_ = bpy.data
def M(n, c, r=.5, m=0): x = mat(n, color=c, rough=(r, 0), metal=m); return x
wood = mat('wood', 'rosewood_veneer1', 1.0, hue=(.5, .9, 1.1), nor=.5); G_ = M('gold', (.78, .50, .16), .24, 1); E_ = M('en', (.006, .085, .045), .30); P_ = M('pl', (.62, .55, .42), .8); ST = M('st', (.60, .55, .45), .35); GL = M('gl', (1, .7, .3), .3); WA = M('wa', (.01, .10, .07), .04)
tm = mat('tile', color=(.5, .5, .5), rough=(.12, 0)); N, L_ = tm.node_tree.nodes, tm.node_tree.links; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'tcol'; b_ = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); L_.new(at.outputs[0], b_.inputs['Base Color'])
MM = dict(frail=G_, fgold=G_, ftile=tm, fstuc=P_, fbase=P_, lwood=wood, lcarv=wood, lgold=G_, lenam=E_, ogold=G_, oglass=GL, nston=ST, ntile=tm, nwat=WA)
COL = [(.62, .56, .42), (.012, .16, .09), (.004, .035, .024), (.72, .46, .13)]
O = {}
MM = dict(rwood=wood, rcarv=wood, rgold=G_, rtab=wood, rtgold=G_, rtile=tm, rbead=M('bd', (.10, .02, .01), .2), rsilk=M('sk', (.004, .12, .06), .5))
for k, g in GROUPS.items():
    for b in g():
        m = b.mesh(); m.data.materials.append(MM[b.name])
        if getattr(b, 'tone', None):
            a = m.data.attributes.new('tcol', 'FLOAT_COLOR', 'FACE')
            for i, t in enumerate(b.tone): c = COL[int(t*8) % 4]; q = .72+.56*(t*8 % 1); a.data[i].color = (*[x*q for x in c], 1)
pg = M('pg', (.75, .66, .48), .8); lt = M('lt', (.01, .09, .05), .5)
for sg in (1, -1):
    for m_, w_, h_, y0, y1 in ((lt, 1.045, 1.495, 0, .02), (pg, 1, 1.42, .02, .11)):
        q = Build('bk'); q.rbox(w_, y1-y0, h_, sg*w_/2, (y0+y1)/2, 0, .006); c, k = math.cos(A), sg*math.sin(A); q.v = [(x*c-y*k, x*k+y*c, z) for x, y, z in q.v]; o = q.mesh(); o.data.materials.append(m_)
world(.35); light('k', (-1.8, 4.0, .9), (0, 0, 0), (.6, .6), 160, (1, .86, .66)); light('f', (2, 2, 3), (0, 0, 0), (2, 2), 40, (.8, 1, .9))
c = D_.cameras.new('c'); co = D_.objects.new('c', c); s.collection.objects.link(co); s.camera = co; e = 1.0 if op > .5 else .7; d = 3.9; co.location = T((0, .1+math.sin(e)*d, math.cos(e)*d)); co.rotation_euler = (T((0, .1, .04))-co.location).to_track_quat('-Z', 'Y').to_euler(); c.sensor_width = 36; c.lens = 36/2/math.tan(math.radians(17))
s.render.resolution_x, s.render.resolution_y = W_, int(W_*1.1); s.cycles.samples = smp; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.render.filepath = OUT_
bpy.ops.render.render(write_still=True)
