import numpy as np, cv2, json, struct, sys, os
O='out/'; T='tex/'; PUB=sys.argv[1]; os.makedirs(PUB, exist_ok=True)
TYM=2.36; SA, SB = 2.6, 3.0   # light scales, matched in khizana.ts
enc=lambda x,k: np.sqrt(np.clip(x/k,0,1))
def cav(c): # ao, bevel dot, pointiness -> .5 neutral, <.5 dirt, >.5 worn edge
    ao, d, p = c[...,0], c[...,1], c[...,2]; edge=np.clip((1-d)*2.2,0,1); convex=np.clip((p-.505)*14,0,1) if p.max()>.52 else (ao>.72).astype(np.float32); convex=np.maximum(convex*(ao>.55), (ao>.80)*1.0)
    return np.clip(.5-.5*(1-np.clip(ao*1.12,0,1))**.85+.5*edge*convex,0,1)
def smooth(x, n=2, sig=.035):
    x=x.astype(np.float32)
    for _ in range(n): x=cv2.bilateralFilter(x,7,sig,2.2)
    return x
def three(d, n=2): return np.dstack([smooth(enc(d['a'],SA),n), smooth(enc(d['b'],SB),n), smooth(cav(d['c']),1,.05)])
def save(name, rgb, q=88):
    im=np.clip(rgb*255+.5,0,255).astype(np.uint8)[...,::-1]; cv2.imwrite(PUB+name, im, [cv2.IMWRITE_WEBP_QUALITY, q]); print(name, im.shape, os.path.getsize(PUB+name)//1024,'KB')
flip=lambda a: a[::-1]
c=three(np.load(O+'case.npz')); L=2048 if c.shape[0]>1200 else 1024; c=cv2.resize(c,(L,L),interpolation=cv2.INTER_CUBIC); save('dow.webp', flip(c), 90); save('dow-s.webp', flip(cv2.resize(c,(1024,1024),interpolation=cv2.INTER_AREA)), 90)
b=three(np.load(O+'book.npz')); o=three(np.load(O+'bookopen.npz')); H,W_=b.shape[:2]; cx,cy=30%8,30//8; ys=slice(cy*H//4,(cy+1)*H//4); xs=slice(cx*W_//8,(cx+1)*W_//8); b[ys,xs]=o[ys,xs]; save('dow-ktoub.webp', flip(b), 90)
f=np.load(O+'floor.npz'); a=f['a']; e=np.percentile(a,99); sh=np.clip(1-a/e,0,1); gy,gx=np.mgrid[-1:1:a.shape[0]*1j,-1:1:a.shape[1]*1j]; fade=np.clip(1.25-np.hypot(gx,gy)*1.25,0,1)**1.0; sh=cv2.GaussianBlur((sh*fade).astype(np.float32),(0,0),2); g=np.clip(cv2.GaussianBlur((f['b']/SB).astype(np.float32),(0,0),3),0,1)
save('dell.webp', flip(np.dstack([sh,g*0,g])), 88)
rd=lambda n,flag=1: cv2.imread(T+n,flag).astype(np.float32)[...,::-1]/255
sz=lambda a,n: cv2.resize(a,(n,n),interpolation=cv2.INTER_AREA)
save('khcheb.webp', sz(rd('rosewood_veneer1_diff.jpg'),1024), 84)
def detail(n, name, N, lum=True):
    nr=sz(rd(n+'_nor_gl.jpg'),N); x=sz(rd(n+('_diff.jpg' if lum else '_rough.jpg')),N).mean(2); x=(x-x.min())/(x.max()-x.min()) if lum else x; print(name,'mean',x.mean(),x.std()); save(name, np.dstack([nr[...,0],nr[...,1],x]), 88)
detail('rosewood_veneer1','khcheb-n.webp',1024,False); detail('leather_white','jeld.webp',512); detail('velour_velvet','thoub.webp',512)
h=cv2.imread(T+'room.hdr',cv2.IMREAD_ANYDEPTH|cv2.IMREAD_COLOR)[...,::-1]; h=cv2.resize(h,(512,256),interpolation=cv2.INTER_AREA); print('hdr max',h.max(),'mean',h.mean((0,1))); save('bit.webp', np.clip(h/12,0,1)**(1/2.6), 90)
# ---- GLB
def weld(d):
    keys=[k for k in ('P','N','uv0','lm','a','b','c','zone') if k in d]; m=np.concatenate([np.round(d[k].reshape(len(d['P']),-1).astype(np.float64),{'P':5,'N':2,'uv0':4,'lm':5}.get(k,3)) for k in keys],1); _,i,j=np.unique(m,axis=0,return_index=True,return_inverse=True); r={k:d[k][i] for k in keys}; r['idx']=j.reshape(-1)[d['tri']].astype(np.uint32)
    t=r['idx'].reshape(-1,3); P=r['P']; ar=np.linalg.norm(np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]),axis=1); r['idx']=t[ar>1e-9].reshape(-1); return r
buf=b''; js=dict(asset=dict(version='2.0',generator='khizana'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[])
def acc(a, typ, comp, norm=False, target=34962):
    global buf; buf+=b'\0'*(-len(buf)%4); js['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes,target=target)); buf+=a.tobytes(); x=dict(bufferView=len(js['bufferViews'])-1,componentType=comp,count=len(a),type=typ)
    if norm: x['normalized']=True
    if typ=='VEC3' and comp==5126: x['min']=a.min(0).tolist(); x['max']=a.max(0).tolist()
    js['accessors'].append(x); return len(js['accessors'])-1
for n in ('wood','cloth','relief','door','brass','dbrass','book'):
    raw=dict(np.load(O+f'g_{n}.npz'))
    if n=='wood': # slivers on top of the crown are too small for the lightmap: they borrow the light of the front next to them
        t=raw['tri'].reshape(-1,3); P=raw['P']; fn=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]); ar=np.linalg.norm(fn,axis=1); fn/=np.maximum(ar,1e-12)[:,None]; c=P[t].mean(1); u=raw['lm'][t]; px=np.abs((u[:,1]-u[:,0])[:,0]*(u[:,2]-u[:,0])[:,1]-(u[:,1]-u[:,0])[:,1]*(u[:,2]-u[:,0])[:,0])/2*1448**2
        g=t[(fn[:,2]>.9995)&(c[:,1]>2.3)&(c[:,2]>.52)]; gc=P[g].mean(1); gl=raw['lm'][g].mean(1); badt=np.where((fn[:,1]>.2)&(fn[:,2]<.9995)&(c[:,1]>TYM)&(c[:,2]>.4))[0]; print('borrowed',len(badt))
        for i in badt: raw['lm'][t[i]]=gl[np.argmin(((gc-c[i])**2).sum(1))]
    r=weld(raw); at=dict(POSITION=acc(r['P'].astype(np.float32),'VEC3',5126),NORMAL=acc((r['N']/np.maximum(1e-6,np.linalg.norm(r['N'],axis=1,keepdims=True))).astype(np.float32),'VEC3',5126),TEXCOORD_0=acc((r['uv0'] if n=='book' else (r['uv0']+3)/18).astype(np.float32),'VEC2',5126))
    if 'lm' in r: at['TEXCOORD_1']=acc(r['lm'].astype(np.float32),'VEC2',5126)
    if 'a' in r:
        k=np.stack([enc(r['a'],SA),enc(r['b'],SB),cav(r['c']),np.ones(len(r['a']))],1); at['COLOR_0']=acc((k*255+.5).astype(np.uint8),'VEC4',5121,True)
    if 'zone' in r: k=np.zeros((len(r['zone']),4),np.uint8); k[:,0]=r['zone']*85; k[:,3]=255; at['COLOR_0']=acc(k,'VEC4',5121,True)
    js['meshes'].append(dict(name=n,primitives=[dict(attributes=at,indices=acc(r['idx'],'SCALAR',5125,target=34963))])); js['nodes'].append(dict(name=n,mesh=len(js['meshes'])-1)); js['scenes'][0]['nodes'].append(len(js['nodes'])-1); print(n,'uv',r['uv0'].min(0),r['uv0'].max(0),'verts',len(r['P']),'tris',len(r['idx'])//3)
js['buffers']=[dict(byteLength=len(buf))]; j=json.dumps(js).encode(); j+=b' '*(-len(j)%4); buf+=b'\0'*(-len(buf)%4)
open('raw.glb','wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+buf)
