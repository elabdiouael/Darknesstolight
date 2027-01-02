# The face of the profile medals: modelled, then rendered as relief (normals), shade and colour, so that the page can turn it in the light.
import sys; sys.argv, A_ = sys.argv[:1], sys.argv[1:]
from dua import *
def star16(r0, r1, a=0): return Polygon([(math.sin(i*pi/8+a)*(r0 if i % 2 == 0 else r1), math.cos(i*pi/8+a)*(r0 if i % 2 == 0 else r1)) for i in range(16)])
def build():
    k = Kit(); st = star16(1.0, .765); disc = Point(0, 0).buffer(.60, 64); hole = Point(0, .845).buffer(.066, 24)
    k.cut('gold', st.difference(hole), -.05, 0, 0); k.cut('gold', ring(st.buffer(-.030, join_style=2), .060).difference(hole), 0, .050, .020, seg=5); k.cut('gold', ring(st.buffer(-.092, join_style=2), .016), 0, .020, .007, seg=3)
    k.cut('gold', Point(0, .845).buffer(.098, 32).difference(hole), 0, .056, .018, seg=4)
    field = st.buffer(-.112, join_style=2).difference(Point(0, 0).buffer(.625, 64)).difference(Point(0, .845).buffer(.108, 24)); k.cut('green', field, 0, .010, .003)
    for i in range(8): # a small bouquet in each point
        r = lambda g: rotate(g, -45*i, origin=(0, 0)); up = lambda g: r(rotate(g, 90, origin=(0, 0)))
        if i: k.cut('gold', up(translate(petal(.150, .062), .690, 0)), 0, .034, .013, seg=4)
        for sg in (-1, 1): k.cut('gold', up(rotate(translate(petal(.105, .040), .655, 0), sg*12.5, origin=(0, 0))), 0, .030, .010, seg=4); k.cut('gold', up(rotate(translate(Point(0, 0).buffer(.014), .700, 0), sg*18.5, origin=(0, 0))), 0, .024, .008, seg=3)
    k.cut('gold', ring(Point(0, 0).buffer(.607, 64), .026), 0, .044, .012, seg=4)
    for i in range(56): a = i*2*pi/56; k.dome('gold', .572*math.cos(a), .572*math.sin(a), .004, .0215, .95)
    k.cut('gold', ring(Point(0, 0).buffer(.538, 64), .016), 0, .036, .007, seg=3)
    for i in range(48): k.cut('gold', rotate(translate(petal(.052, .024), .470, 0), i*7.5, origin=(0, 0)), 0, .016, .007, seg=3)
    b = k.get('satin'); n, m = 96, 14; R = .455 # the bed of the number: a shallow bowl with fine turned rings
    prof = [(R*j/220, -.004+.020*(1-(j/220)**2)*-1+.0016*math.sin(j*pi/4)) for j in range(1, 221)]; b.lathe([(r, z) for r, z in prof][::-1], (0, 0, 0), n, 'z'); return k
def look(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); L.new(e.outputs[0], o.inputs[0])
    if kind == 'nor': g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeVectorMath'); s.operation = 'MULTIPLY_ADD'; s.inputs[1].default_value = (.5,)*3; s.inputs[2].default_value = (.5,)*3; L.new(g.outputs['Normal'], s.inputs[0]); L.new(s.outputs[0], e.inputs[0])
    else: a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .10; a.samples = 16; L.new(a.outputs['AO'], e.inputs[0])
    return m
s = reset(); k = build(); M = {n: None for n in k.b}; obs = {n: b.mesh() for n, b in k.b.items() if b.v}
def flat(n, v): m = bpy.data.materials.new('f_'+n); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); e = N.new('ShaderNodeEmission'); u = N.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0], u.inputs[0]); e.inputs[0].default_value = (v, v, v, 1); return m
for kind in A_ or ('nor', 'ao', 'green', 'satin'):
    for n, o in obs.items(): o.data.materials.clear(); o.data.materials.append(flat(n, 1.0 if n == kind else 0.0) if kind in ('green', 'satin') else look(kind))
    for c in [x for x in s.collection.objects if x.type == 'CAMERA']: bpy.data.objects.remove(c)
    shoot(s, 'm_'+kind, 0, 0, 2.04, 2.04, 768/2.04, 48 if kind == 'ao' else 24, alpha=False)
