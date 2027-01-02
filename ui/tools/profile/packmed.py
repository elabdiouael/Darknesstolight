import sys; from sheet import *
D = sys.argv[1]; os.makedirs(D, exist_ok=True); n, a, g, t = (np.clip(rd('m_'+x)[..., :3], 0, 1) for x in ('nor', 'ao', 'green', 'satin')); q = lambda x: np.round(np.clip(x, 0, 1)*255).astype(np.uint8)
nx, ny = n[..., 0], n[..., 2]; A = a[..., 0]; L = np.dstack([A*0+.5, ny, nx]); R = np.dstack([t[..., 0], g[..., 0], A]) # cv order b, g, r
x = q(np.hstack([L, R])); cv2.imwrite(D+'/midalya.webp', x, [cv2.IMWRITE_WEBP_QUALITY, 97]); print(x.shape, os.path.getsize(D+'/midalya.webp')//1024, 'KB'); cv2.imwrite('out/med.png', x)
