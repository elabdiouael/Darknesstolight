# The basmala of the app's own opening screen, set in the app's own font, as gold relief. python basmala.py out/ px samples
import re, sys, math; import uharfbuzz as hb, numpy as np; from fontTools.ttLib import TTFont; from io import BytesIO
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon; from shapely.ops import unary_union; from shapely import affinity
sys.argv = [sys.argv[0], sys.argv[1], sys.argv[2], sys.argv[3]]; import bpy, shamsa as S; from khz import Build
UI = '/home/claude/darknesstolight/ui'; TEXT = re.search(r'alt="([^"]*ٱللَّهِ[^"]*)"', open(UI+'/src/components/common/Boot/Boot.tsx').read()).group(1)
import glob; f = [p for p in glob.glob(UI+'/node_modules/@fontsource/amiri-quran/files/*arabic*.woff2')][0]
tt = TTFont(f); tt.flavor = None; bio = BytesIO(); tt.save(bio); face = hb.Face(bio.getvalue()); font = hb.Font(face); upm = face.upem
buf = hb.Buffer(); buf.add_str(TEXT); buf.guess_segment_properties(); hb.shape(font, buf); gs = tt.getGlyphSet(); order = tt.getGlyphOrder(); x = 0; polys = []
missing = [g for g in buf.glyph_infos if g.codepoint == 0]; print('glyphs', len(buf.glyph_infos), 'missing', len(missing))
def flat(rec, ox, oy):
    out = []; cur = None
    for op, a in rec:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'curveTo': p0 = cur[-1]; p1, p2, p3 = a; cur += [tuple((1-t)**3*p0[k]+3*t*(1-t)**2*p1[k]+3*t*t*(1-t)*p2[k]+t**3*p3[k] for k in (0, 1)) for t in (i/10 for i in range(1, 11))]
        elif op == 'qCurveTo':
            pts = list(a); p0 = cur[-1]
            for i in range(len(pts)-1): c = pts[i]; e = pts[i+1] if i == len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2, (pts[i][1]+pts[i+1][1])/2); cur += [tuple((1-t)**2*p0[k]+2*t*(1-t)*c[k]+t*t*e[k] for k in (0, 1)) for t in (j/8 for j in range(1, 9))]; p0 = e
        elif op in ('closePath', 'endPath'): out.append([(p[0]+ox, p[1]+oy) for p in cur])
    return out
for i, p in zip(buf.glyph_infos, buf.glyph_positions):
    pen = DecomposingRecordingPen(gs); gs[order[i.codepoint]].draw(pen); g = None
    for c in flat(pen.value, x+p.x_offset, p.y_offset):
        q = Polygon(c).buffer(0); g = q if g is None else g.symmetric_difference(q)
    if g is not None and not g.is_empty: polys.append(g)
    x += p.x_advance
P = unary_union(polys); b = P.bounds; W = 2.0; k = W/(b[2]-b[0]); P = affinity.scale(affinity.translate(P, -(b[0]+b[2])/2, -(b[1]+b[3])/2), k, k, origin=(0, 0)); H = (b[3]-b[1])*k; print('box', W, round(H, 3), 'parts', len(P.geoms))
if __name__ == '__main__':
    sc, c, gold, enamel = S.scene(); g = Build('gold'); S.plate(g, P.simplify(.0006), -.004, .018, .0052, 4); o = g.mesh(); o.data.materials.append(gold)
    c.data.ortho_scale = W*1.02; sc.render.resolution_x = int(sys.argv[2]); sc.render.resolution_y = math.ceil(int(sys.argv[2])*(H+.04)/(W*1.02)); sc.render.filepath = sys.argv[1]+'/basmala.png'; bpy.ops.render.render(write_still=True); print(sc.render.resolution_x, sc.render.resolution_y)
