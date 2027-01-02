# plays Boot.module.css offline (same numbers: perspective, delays, easings) -> frames, to look at it without a browser
import numpy as np, cv2, math, sys, os
W, H, D, OUT = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]; times = [float(t) for t in sys.argv[5].split(',')] if len(sys.argv) > 5 else None
img = lambda f: cv2.imread(f, -1).astype(np.float32)/255
def bez(x1, y1, x2, y2):
    def f(x):
        x = min(1, max(0, x)); lo, hi = 0, 1
        for _ in range(30):
            t = (lo+hi)/2; v = 3*(1-t)**2*t*x1+3*(1-t)*t*t*x2+t**3
            if v < x: lo = t
            else: hi = t
        return 3*(1-t)**2*t*y1+3*(1-t)*t*t*y2+t**3
    return f
E = dict(dawn=bez(.3, .1, .2, 1), rise=bez(.16, .84, .24, 1), land=bez(.16, 1, .3, 1), io=bez(.42, 0, .58, 1), out=bez(0, 0, .58, 1), wipe=bez(.5, 0, .2, 1), fl=bez(.55, 0, .8, .3), th=bez(.55, 0, .75, .2), inn=bez(.42, 0, 1, 1))
def Rm(ax, d):
    a = math.radians(d); c, s = math.cos(a), math.sin(a); M = np.eye(4)
    if ax == 'x': M[1, 1], M[1, 2], M[2, 1], M[2, 2] = c, -s, s, c
    if ax == 'y': M[0, 0], M[0, 2], M[2, 0], M[2, 2] = c, s, -s, c
    if ax == 'z': M[0, 0], M[0, 1], M[1, 0], M[1, 1] = c, -s, s, c
    return M
def Tm(x, y, z): M = np.eye(4); M[:3, 3] = x, y, z; return M
Sm = lambda k: np.diag([k, k, k, 1.])
r = min(.92*W, .58*H, 580); cx = W/2; bw = min(.76*W, .52*H, 400); bh = bw*.305; pad = min(34, max(14, .034*H)); free = H-r-(pad+bh+6+44); top = free*1.25/2.25; cy = top+r/2
bas = img('fin/basmala.png'); L = [('crown', 'chou3a3', 1.0, 0, -46, .95, 130, 1), ('belt', 'zennar', .6915, 36, 70, .6, 80, -1), ('heart', 'qalb', .383, 74, -120, .25, 44, 1)]
S = {n: img(f'fin/{f}.png') for n, f, *_ in L}; ray = cv2.imread('fin/rays.webp', -1).astype(np.float32)/255
def over(dst, src, M, op=1):  # src centred at the stage middle, M: 4x4 in css px (y down), perspective 1100
    h, w = src.shape[:2]
    if op <= .002: return dst
    P = np.eye(4); P[3, 2] = -1/1100; Q = P@M; Hm = Q[np.ix_([0, 1, 3], [0, 1, 3])]; K = np.array([[D, 0, cx*D], [0, D, cy*D], [0, 0, 1.]]); A = K@Hm
    im = cv2.warpPerspective(np.dstack([src[..., :3]*src[..., 3:], src[..., 3]]), A.astype(np.float64), (dst.shape[1], dst.shape[0]), flags=cv2.INTER_AREA); return dst*(1-im[..., 3:]*op)+im[..., :3]*op
def layer(src, size): h, w = src.shape[:2]; return Sm(1)@np.array([[size/w, 0, 0, -size/2], [0, size/w, 0, -size*h/w/2], [0, 0, 1, 0], [0, 0, 0, 1.]])
yy, xx = np.mgrid[0:int(H*D), 0:int(W*D)].astype(np.float32); X, Y = xx/D, yy/D
def radial(dst, x, y, R, stops, op=1):
    d = np.hypot(X-x, Y-y)/max(R, 1e-3); p = [s[0] for s in stops]; a = np.interp(d, p, [s[2] for s in stops])*op; a[d > 1] = 0; c = np.dstack([np.interp(d, p, [s[1][i]/255 for s in stops]) for i in (2, 1, 0)]); return dst*(1-a[..., None])+c*a[..., None]
def frame(t, OUTT=3.3):
    bg = np.dstack([np.full_like(X, v/255) for v in (8, 12, 2)]); bg = radial(bg, cx, .4*H, max(.7*W, .46*H), [(0, (6, 40, 28), 1), (.72, (2, 12, 8), 1), (1, (2, 12, 8), 1)]) if False else bg
    q = np.clip(np.hypot((X-cx)/(.7*W), (Y-.4*H)/(.46*H))/.72, 0, 1)[..., None]; bg = np.array([28, 40, 6])/255*(1-q)+np.array([8, 12, 2])/255*q; bg = bg.astype(np.float32)
    o = t-OUTT; k = min(1, t/3.1); sc = np.interp(E['dawn'](k), [0, 1], [0, 1]); ds = .07+(.12-.07)*E['dawn'](k/.22) if k < .22 else .12+.88*E['dawn']((k-.22)/.78)
    f = radial(bg, cx, cy, r*.96*ds, [(0, (255, 224, 150), .62), (.26, (233, 178, 84), .30), (.52, (38, 130, 88), .20), (1, (38, 130, 88), 0)], .75+.25*min(1, k/.22))
    if t < 2.7: e = E['rise'](t/2.7); Dm = Rm('x', 74+(7-74)*e)@Tm(0, .04*r*(1-e), 0)@Sm(.84+.16*e)
    else: p = ((t-2.7)/13)%1*4; ks = [(7, 0), (1, 9), (-6, 0), (1, -9), (7, 0)]; i = int(p); u = E['io'](p-i); Dm = Rm('x', ks[i][0]+(ks[i+1][0]-ks[i][0])*u)@Rm('y', ks[i][1]+(ks[i+1][1]-ks[i][1])*u)
    for sz, sp, de in ((1.4, 360/46, .7), (1.12, -360/34, 1.1)): f = over(f, ray, Dm@Tm(0, 0, -60)@Rm('z', sp*t)@layer(ray, r*sz), E['out'](max(0, min(1, (t-de)/1.6)))*(1-min(1, max(0, o/.5))))
    su = .12+.88*E['dawn'](min(1, t/2.4)); C = Dm@np.array([0, 0, 2, 1.]); w = 1-C[2]/1100
    items = []
    for n, _, sz, z, a, de, per, di in L:
        u = max(0, min(1, (t-de)/1.7)); e = E['land'](u); op = min(1, E['land'](min(1, u/.4))) if u < .4 else 1
        M = Tm(0, 0, z+190*(1-e))@Rm('z', a*(1-e))@Sm(.72+.28*e)
        if u <= 0: op = 0
        if o > 0: q = E['th'](min(1, o/.72)); M = Tm(0, 0, z+(z*6+560)*q)@Rm('z', a*q); op = 1-q
        items.append((n, sz, M@Rm('z', di*360/per*t), op))
    for j, (n, sz, M, op) in enumerate(items):
        if n == 'heart': f = radial(f, cx+C[0]/w, cy+C[1]/w, r*.13*su/w, [(0, (255, 253, 242), 1), (.30, (255, 238, 188), 1), (.52, (255, 212, 122), .62), (.76, (255, 190, 90), .16), (1, (255, 190, 90), 0)])
        f = over(f, S[n], Dm@M@layer(S[n], r*sz), op)
    # basmala wipe, right to left
    u = E['wipe'](max(0, min(1, (t-1.55)/1.5))); by = cy+r/2+pad; so = 1-(E['inn'](min(1, max(0, o/.34))))
    if u > 0 and so > 0:
        b = cv2.resize(bas, (int(bw*D), int(bw*D*bas.shape[0]/bas.shape[1])), interpolation=cv2.INTER_AREA); b = b.copy(); x0 = int((cx-bw/2)*D); y0 = int(by*D); b[:, :int(b.shape[1]*(1-u))] = 0; s = f[y0:y0+b.shape[0], x0:x0+b.shape[1]]; a = b[:s.shape[0], :s.shape[1], 3:]*so; s[:] = s*(1-a)+b[:s.shape[0], :s.shape[1], :3]*a
    if o > 0:
        q = E['fl'](min(1, o/.72)); R = .2*max(W, H)*(.05+4.15*q); f = radial(f, cx, .42*H, R, [(0, (255, 251, 232), 1), (.34, (255, 251, 232), 1), (.52, (255, 236, 178), .92), (.74, (244, 205, 122), .5), (1, (244, 205, 122), 0)], min(1, q/.3*.9 if q < .3 else .9+.1*(q-.3)/.7)); 
    return (np.clip(f, 0, 1)*255).astype(np.uint8)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if times: 
        for i, t in enumerate(times): cv2.imwrite(f'{OUT}/s{i}.png', frame(t))
    else:
        for i in range(int(4.0*30)): cv2.imwrite(f'{OUT}/f{i:03d}.png', frame(i/30))
