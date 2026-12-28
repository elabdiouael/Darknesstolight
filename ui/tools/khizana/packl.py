import numpy as np, cv2, json, struct, sys, os
O='/root/khz/out/'; T='/root/khz/tex/'; PUB=sys.argv[1]; os.makedirs(PUB, exist_ok=True)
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
for n,z in (('bwood',768),('twood',512)):
    d=np.load(O+f'l{n}.npz'); c=np.dstack([smooth(enc(d['a'],SA)),smooth(enc(d['b'],SA)),smooth(cav(d['c']),1,.05)]); save(f'ldow-{n[0]}.webp', flip(cv2.resize(c,(z,z),interpolation=cv2.INTER_AREA)), 90)
f=np.load(O+'lfloor.npz'); a=f['a']; e=np.percentile(a,99); sh=np.clip(1-a/e,0,1); gy,gx=np.mgrid[-1:1:a.shape[0]*1j,-1:1:a.shape[1]*1j]; fade=np.clip(1.3-np.hypot(gx,gy)*1.3,0,1); sh=cv2.GaussianBlur((sh*fade).astype(np.float32),(0,0),2); save('ldell.webp', flip(np.dstack([sh]*3)), 88)
# ---- GLB
def weld(d):
    keys=[k for k in ('P','N','uv0','lm','tone') if k in d]; m=np.concatenate([np.round(d[k].reshape(len(d['P']),-1).astype(np.float64),{'P':5,'N':1 if len(d['P'])<9e4 else 2,'uv0':3,'lm':4}.get(k,3)) for k in keys],1); _,i,j=np.unique(m,axis=0,return_index=True,return_inverse=True); j=j.reshape(-1); r={k:d[k][i] for k in keys}; w=np.bincount(j)
    for k in ('a','b'): 
        if k in d: r[k]=np.bincount(j,d[k])/w # the light of corners that meet is one light
    if 'c' in d: r['c']=np.stack([np.bincount(j,d['c'][:,q])/w for q in range(3)],1)
    r['idx']=j[d['tri']].astype(np.uint32)
    t=r['idx'].reshape(-1,3); P=r['P']; ar=np.linalg.norm(np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]),axis=1); t=t[ar>1e-9].reshape(-1); u,q=np.unique(t,return_inverse=True); r={k:v[u] for k,v in r.items() if k!='idx'}; r['idx']=q.reshape(-1).astype(np.uint32); return r
buf=b''; js=dict(asset=dict(version='2.0',generator='khizana'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[])
def acc(a, typ, comp, norm=False, target=34962):
    global buf; buf+=b'\0'*(-len(buf)%4); js['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes,target=target)); buf+=a.tobytes(); x=dict(bufferView=len(js['bufferViews'])-1,componentType=comp,count=len(a),type=typ)
    if norm: x['normalized']=True
    if typ=='VEC3' and comp==5126: x['min']=a.min(0).tolist(); x['max']=a.max(0).tolist()
    js['accessors'].append(x); return len(js['accessors'])-1
for n in 'bwood bcarv bbrass bsilk bclay cwood cbrass twood tcarv tbrass ttile pjar pbead pbrass pcup psilk pen'.split():
    raw=dict(np.load(O+f'g_{n}.npz'))
    if n=='bclay': f=raw['P'][:,2:]>0; x=raw['P'][:,:1]; raw['uv0']=np.concatenate([np.where(f,x,-x)/1.52+.5,(raw['P'][:,1:2]-.05)/1.96],1)
    if n in ('ttile','pbead','pbrass','pen','bbrass','cbrass','tbrass','bsilk','psilk','pcup'): raw['uv0']=raw['uv0']*0
    if n=='ttile': t=raw['tri'].reshape(-1,3); c=raw['P'][t].mean(1); raw['tri']=t[(np.hypot(c[:,0],c[:,2])>.565)&~((raw['N'][t].mean(1)[:,1]<-.5))].reshape(-1)
    if n=='pjar': q=raw['P']; raw['tone']=np.where((np.abs(q[:,1]-(-.19+.002+.206))<.0008)&(np.hypot(q[:,0]-.775,q[:,2]-.585)<.0582),0.,1.)
    r=weld(raw); at=dict(POSITION=acc(r['P'].astype(np.float32),'VEC3',5126),NORMAL=acc((r['N']/np.maximum(1e-6,np.linalg.norm(r['N'],axis=1,keepdims=True))).astype(np.float32),'VEC3',5126),TEXCOORD_0=acc((np.clip(r['uv0'],0,1) if n in ('pjar','bclay') else (r['uv0']+3)/18).astype(np.float32),'VEC2',5126))
    if 'lm' in r: at['TEXCOORD_1']=acc(r['lm'].astype(np.float32),'VEC2',5126)
    if 'a' in r:
        k=np.stack([enc(r['a'],SA),enc(r['b'],SA),cav(r['c']),r.get('tone',np.ones(len(r['a'])))],1); at['COLOR_0']=acc((k*255+.5).astype(np.uint8),'VEC4',5121,True)
    js['meshes'].append(dict(name=n,primitives=[dict(attributes=at,indices=acc(r['idx'],'SCALAR',5125,target=34963))])); js['nodes'].append(dict(name=n,mesh=len(js['meshes'])-1)); js['scenes'][0]['nodes'].append(len(js['nodes'])-1); print(n,'uv',r['uv0'].min(0),r['uv0'].max(0),'verts',len(r['P']),'tris',len(r['idx'])//3)
js['buffers']=[dict(byteLength=len(buf))]; j=json.dumps(js).encode(); j+=b' '*(-len(j)%4); buf+=b'\0'*(-len(buf)%4)
open('/root/khz/rawl.glb','wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+buf)
