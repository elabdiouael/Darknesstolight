# out/<id>.npz -> <dir>/<id>.bin + <id>.webp ; wra9 -> the leaves picture
import sys, numpy as np, cv2, os, json
D = sys.argv[1]; os.makedirs(D, exist_ok=True); H = os.path.dirname(os.path.abspath(__file__)); ton = lambda c: 1-np.exp(-1.5*np.maximum(c, 0)); pad = lambda b: b+b'\0'*(-len(b) % 4)
def img(n, a, q, size=None):
    if size: a = cv2.resize(a, (size, size), interpolation=cv2.INTER_AREA)
    x = np.round(np.clip(ton(a[::-1]), 0, 1)*255).astype(np.uint8); cv2.imwrite(f'{D}/{n}.webp', x[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q]); return os.path.getsize(f'{D}/{n}.webp')//1024
for id in sys.argv[2:]:
    if id == 'wra9':
        import bpy; i = bpy.data.images.load(H+'/out/wra9.exr'); a = np.empty(i.size[0]*i.size[1]*4, np.float32); i.pixels.foreach_get(a); a = a.reshape(i.size[1], i.size[0], 4); al = np.clip(a[..., 3], 0, 1); c = a[..., :3]/np.maximum(al, .02)[..., None]*(al > .02)[..., None]
        m = (al > .3).astype(np.float32); f = c*m[..., None]; w = m.copy() # colour runs out past the edge of each leaf
        F, W_ = f, w
        for k in (3, 7, 15, 31, 63): b, bw = cv2.blur(f, (k, k)), cv2.blur(w, (k, k)); fillm = (W_ < .5) & (bw > 1e-4); F = np.where(fillm[..., None], b/np.maximum(bw, 1e-4)[..., None], F); W_ = np.where(fillm, 1, W_)
        x = np.dstack([np.round(ton(F[::-1])*255), np.round(al[::-1]*255)]).astype(np.uint8); cv2.imwrite(f'{D}/wra9.webp', x[..., [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, 90]); print('wra9', os.path.getsize(f'{D}/wra9.webp')//1024, 'KB'); continue
    d = np.load(f'{H}/out/{id}.npz'); tri = d['tri']; SC = 6000 if np.abs(d['P']).max() < 5.4 else 3000; P = np.round(d['P']*SC).astype(np.int16); N = np.round(d['N']*127).astype(np.int8); uv = np.round(np.clip(d['uv'], 0, 1)*65535).astype(np.uint16); K = d['kind'].astype(np.int16)
    key = np.concatenate([P, N.astype(np.int16)//6, (uv.astype(np.int32)//8).astype(np.int16), K[:, None]], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); ix = inv.ravel()[tri].reshape(-1, 3); ix = ix[(ix[:, 0] != ix[:, 1]) & (ix[:, 1] != ix[:, 2]) & (ix[:, 0] != ix[:, 2])]; order = np.unique(ix.ravel(), return_index=True); rank = np.argsort(order[1]); new = np.zeros(len(first), int); new[order[0][rank]] = np.arange(len(rank)); keep = first[order[0][rank]]; ix = new[ix]; n = len(keep); assert n < 65536
    nt = json.load(open(f'{H}/in/{id}.json'))['night'] if id not in ('sniya', 'mensej', 'nezg') else None; EX = 1 if nt is None else 1.18+.17*nt
    fP, fUV, fC = d['fP'], d['fUV'], d['fC']; k = len(fP)
    b = np.array([n, ix.size, k, SC], np.uint32).tobytes()+pad(np.concatenate([P[keep], K[keep, None]], 1).astype(np.int16).tobytes())+pad(np.concatenate([N[keep], np.zeros((n, 1), np.int8)], 1).tobytes())+pad(uv[keep].tobytes())+pad(ix.astype(np.uint16).tobytes())
    if k: b += pad(np.concatenate([np.round(fP*SC), np.zeros((k, 1))], 1).astype(np.int16).tobytes())+pad(np.round(fUV*65535).astype(np.uint16).tobytes())+pad(np.concatenate([np.round(np.sqrt(np.clip(fC*EX/2.5, 0, 1))*255), np.full((k, 1), 255)], 1).astype(np.uint8).tobytes())
    open(f'{D}/{id}.bin', 'wb').write(b); q = img(id, d['img']*EX, 84); print(id, 'verts', n, 'tris', len(ix), 'cards', k//4, 'bin', len(b)//1024, 'KB', 'pic', q, 'KB')
for id in sys.argv[2:]:
    f = f'{H}/out/{id}_rug.npy'
    if os.path.exists(f): x = np.round(np.sqrt(np.clip(np.load(f)[::-1]/5, 0, 1))*255).astype(np.uint8); cv2.imwrite(f'{D}/{id}-dow.webp', x[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90]); print('rug light', x.shape, float(np.load(f).mean()), float(np.load(f).max()))
