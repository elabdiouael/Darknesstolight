# out/*.exr -> public/dua: dorj.webp (12 drawers, alpha = gold), khizana3|4|6.webp (front + side), zellij.webp, khizana3|4|6.bin (shapes)
import sys, shutil; from sheet import *
D = sys.argv[1]; os.makedirs(D, exist_ok=True); G = 1.0
def clean(a): m = (a.min(2) > .20).astype(np.uint8); m = cv2.dilate(m, np.ones((5, 5), np.uint8)); x = (srgb(a)*255).round().astype(np.uint8); x = cv2.inpaint(x, m, 5, cv2.INPAINT_TELEA); return (x/255.)**2.2
def w(n, x, q): cv2.imwrite(D+n, x, [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, x.shape, os.path.getsize(D+n)//1024, 'KB')
deep = lambda x: np.clip(x, 0, 1)**1.14*1.05
def fill(a, k=6): # spread the edge colours outwards so the smaller copies stay clean
    c = a[..., :3].copy(); al = a[..., 3:4].copy(); c = np.where(al > .5, c/np.maximum(al, 1e-3), 0); al = (al > .5).astype(np.float32)
    for _ in range(k): cb = cv2.blur(c*al, (5, 5)); ab = cv2.blur(al, (5, 5))[..., None]; c = np.where(al > .5, c, cb/np.maximum(ab, 1e-4)); al = np.maximum(al, (ab > 1e-3).astype(np.float32))
    return c
what = sys.argv[2:] or ['dorj', '3', '4', '6', 'zellij']
if 'dorj' in what:
    a = rd('drawers')[..., :3]; r, g, b = a[..., 2], a[..., 1], a[..., 0]; gold = np.clip((r-.06)*4, 0, 1)*np.clip((g/np.maximum(r, 1e-3)-.42)*6, 0, 1)*np.clip((.52-b/np.maximum(g, 1e-3))*5, 0, 1); x = np.dstack([srgb(deep(a))*255, 255-90*cv2.GaussianBlur(gold.astype(np.float32), (0, 0), 1.2)]).round().astype(np.uint8); w('dorj.webp', cv2.resize(x[..., :3], (1536, 806), interpolation=cv2.INTER_AREA), 90)
for c in '346':
    if c in what: f, s = fill(rd('case'+c)), fill(rd('side'+c)); w(f'khizana{c}.webp', (srgb(deep(np.hstack([f, s])))*255).round().astype(np.uint8), 88); print(f.shape, s.shape); shutil.copy(O+f'case{c}.bin', D+f'khizana{c}.bin')
if 'zellij' in what: w('zellij.webp', (srgb(clean(rd('zellij')[..., :3]))*255).round().astype(np.uint8), 86)
