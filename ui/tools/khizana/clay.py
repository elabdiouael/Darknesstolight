# the clay skin of the board: colour with its painted border (face units 1080 x 1374)
import numpy as np, cv2, math, sys, os
W, H, S = 832, 1072, 3; w, h = W*S, H*S; ux, uy = w/1080, h/1374; rng = np.random.default_rng(7)
def fbm(fx, fy, o=4, seed=0):
    r = np.random.default_rng(seed); out = 0; a = 1; t = 0
    for i in range(o): g = r.random((max(2, int(fy*2**i))+2, max(2, int(fx*2**i))+2)).astype(np.float32); out = out+a*cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC); t += a; a *= .5
    return out/t
n1, n2, n3 = fbm(3, 4, 5, 1), fbm(5, 60, 4, 2), fbm(60, 5, 3, 3); fine = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), .8)
c = np.array([.815, .715, .535], np.float32)[None, None]*(1+(n1-.5)*.26+(n2-.5)*.16+(fine-.5)*.10)[..., None]
run = np.clip((n3-.56)*3.2, 0, 1)*np.linspace(.25, 1, H, dtype=np.float32)[:, None]; c = c*(1-run[..., None]*np.array([.05, .075, .11], np.float32)) # old ink, washed off many times
warm = np.clip((fbm(4, 5, 3, 9)-.55)*3, 0, 1); c = c*(1-warm[..., None]*np.array([.03, .06, .12], np.float32))
# hairline cracks
cr = np.zeros((h, w), np.uint8)
for i in range(70):
    x, y = rng.random()*w, rng.random()*h; e = rng.random() < .6
    if e: x, y = (rng.choice([0, w]), y) if rng.random() < .6 else (x, rng.choice([0, h]))
    a = math.atan2(h/2-y, w/2-x)+rng.normal(0, .8)
    for k in range(int(rng.integers(8, 26))): nx, ny = x+math.cos(a)*22, y+math.sin(a)*22; cv2.line(cr, (int(x), int(y)), (int(nx), int(ny)), 255, 2 if k < 6 else 1, cv2.LINE_AA); x, y = nx, ny; a += rng.normal(0, .38)
ins = np.zeros_like(cr); cv2.rectangle(ins, (int(46*ux), int(46*uy)), (int(1034*ux), int(1328*uy)), 255, -1); cr[ins > 0] = 0 # never a crack where the text goes: it could be read as a mark
cr = cv2.resize(cr, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)/255; c *= (1-.55*cr)[..., None]
# painted border
P = np.zeros((h, w, 3), np.uint8); A = np.zeros((h, w), np.uint8); X = lambda v: v*ux; Y = lambda v: v*uy
def poly(pts, col, wd=0):
    p = np.array([[X(a)*16, Y(b)*16] for a, b in pts], np.int32)
    if wd: cv2.polylines(P, [p], True, col, int(wd*ux), cv2.LINE_AA, 4); cv2.polylines(A, [p], True, 255, int(wd*ux), cv2.LINE_AA, 4)
    else: cv2.fillPoly(P, [p], col, cv2.LINE_AA, 4); cv2.fillPoly(A, [p], 255, cv2.LINE_AA, 4)
star = lambda x, y, r, k=.765, t=0: [(x+math.cos(i*math.pi/8+t)*(r if i % 2 == 0 else r*k), y+math.sin(i*math.pi/8+t)*(r if i % 2 == 0 else r*k)) for i in range(16)]
rect = lambda d: [(d, d), (1080-d, d), (1080-d, 1374-d), (d, 1374-d)]; loz = lambda x, y, r, q=1: [(x-r, y), (x, y-r*q), (x+r, y), (x, y+r*q)]
RED, GREEN, OCH, BLUE, CREAM, DARK = (112, 36, 16), (16, 84, 58), (196, 128, 40), (26, 66, 112), (226, 206, 160), (52, 22, 10)
poly(rect(52), RED, 5); poly(rect(61), DARK, 2); poly(rect(104), RED, 4); poly(rect(96), DARK, 2)
def motif(x, y, i):
    if i % 2 == 0: poly(star(x, y, 15.5), GREEN); poly(star(x, y, 9.5), CREAM); poly(star(x, y, 6), OCH if i % 4 else RED)
    else: poly(loz(x, y, 9.5), BLUE if i % 4 == 1 else RED); poly(loz(x, y, 4.2), CREAM)
for n, L, v in ((26, 1080-160, 0), (34, 1374-160, 1)):
    for i in range(1, n):
        t = 80+L*i/n
        for q in (78.5, (1374 if not v else 1080)-78.5): motif(*((t, q) if not v else (q, t)), i)
for x in (78.5, 1080-78.5):
    for y in (78.5, 1374-78.5): poly(star(x, y, 34), CREAM); poly(star(x, y, 34), RED, 3); poly(star(x, y, 27), GREEN); poly(star(x, y, 19, .765, math.pi/8), CREAM); poly(star(x, y, 15), OCH); poly(star(x, y, 7), RED)
# small khatem rosettes in the inner corners
p = cv2.resize(P, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)/255; a = cv2.resize(A, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)/255; p = p/np.maximum(a, 1e-3)[..., None]*(a > 1e-3)[..., None]
wear = np.clip(1.12-1.9*np.clip(fbm(30, 38, 4, 21)-.50, 0, 1)-.9*np.clip(fbm(150, 190, 2, 22)-.60, 0, 1)*2, .25, 1)*(1-.5*cr); a = a*wear*.92
c = c*(1-a[..., None])+(p*(.85+.3*n2[..., None]))*a[..., None]
gx = np.minimum(np.linspace(0, 1, W), np.linspace(1, 0, W))[None]*1.52; gy = np.minimum(np.linspace(0, 1, H), np.linspace(1, 0, H))[:, None]*1.96; e = np.minimum(gx, gy); c *= (1-.30*np.exp(-e/.018))[..., None].astype(np.float32)
im = np.clip(c*255+.5, 0, 255).astype(np.uint8); cv2.imwrite(sys.argv[1], im[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 86]); print(im.shape, os.path.getsize(sys.argv[1])//1024, 'KB')
