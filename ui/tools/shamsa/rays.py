# light shafts behind the pierced rings: soft, warm, no two alike
import numpy as np, sys; from PIL import Image, ImageFilter
n = 640; y, x = np.mgrid[0:n, 0:n]; u = (x+.5)/n*2-1; v = (y+.5)/n*2-1; r = np.hypot(u, v); a = np.arctan2(v, u); rng = np.random.default_rng(5)
s = np.zeros_like(r)
for k in range(46):
    c = rng.uniform(-np.pi, np.pi); w = rng.uniform(.012, .055); d = np.abs((a-c+np.pi) % (2*np.pi)-np.pi); s += rng.uniform(.25, 1)*np.exp(-(d/w)**2)
s = np.clip(s, 0, 1.25)/1.25; f = np.clip((1-r)/.86, 0, 1)**2.6*1.25*np.clip(r/.10, 0, 1)
al = np.clip(s*f*.85, 0, 1); t = np.clip(1-r, 0, 1)[..., None]; col = np.array([255, 214, 140])*(1-t)+np.array([255, 246, 214])*t
im = Image.fromarray(np.dstack([col, al*255]).astype('uint8'), 'RGBA').filter(ImageFilter.GaussianBlur(1.6)); im.save(sys.argv[1], quality=60, alpha_quality=100, method=6)
