# out/q_*.exr -> public/qobba
import sys; from sheet import *
D = sys.argv[1]; os.makedirs(D, exist_ok=True)
def clean(a): m = (a.min(2) > .20).astype(np.uint8); m = cv2.dilate(m, np.ones((5, 5), np.uint8)); x = (srgb(a)*255).round().astype(np.uint8); x = cv2.inpaint(x, m, 5, cv2.INPAINT_TELEA); return (x/255.)**2.2
def w(n, x, q=88): x = (srgb(np.clip(x, 0, 1)**1.06*1.02)*255).round().astype(np.uint8); cv2.imwrite(D+n+'.webp', x, [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, x.shape, os.path.getsize(D+n+'.webp')//1024, 'KB')
g = lambda n: rd('q_'+n)[..., :3]
w('7it', g('wall')); w('dow', g('glow'), 84); w('zjaj', np.hstack([g('glass'), g('lit')]), 90); w('qobba', g('dome')); w('dhab', g('dhab'), 92); w('m9arnas', cv2.resize(g('muq'), (512, 768), interpolation=cv2.INTER_AREA)); w('zellij', cv2.resize(clean(rd('zellij')[..., :3]), (512, 512), interpolation=cv2.INTER_AREA))
