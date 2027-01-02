import numpy as np, cv2, json, struct, sys, os
O='/root/bab/out/'; T='/root/khz/tex/'; PUB=sys.argv[1]; os.makedirs(PUB, exist_ok=True)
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
# ---- what goes in: bake name -> mesh names (a tone splits one bake into two materials)
flip=lambda a: a[::-1]; GAIN=1.7
SPLIT=dict(lwood=('lwood','lenam'), fbase=('fbase','nston'))
for n,z in (('lwood',768),('fbase',1024)):
    d=np.load(O+f'l{n}.npz'); c=np.dstack([smooth(enc(d['a']*GAIN,SA),2),smooth(enc(d['b']*GAIN,SB),2),smooth(cav(d['c']),1,.05)]); save(f'bdow-{n[0]}.webp', flip(cv2.resize(c,(z,z),interpolation=cv2.INTER_AREA)), 88)
f=np.load(O+'lfloor.npz')['b']; e=np.percentile(f,99.5); g=cv2.GaussianBlur((f/e).astype(np.float32),(0,0),1.2); save('bdell.webp', flip(np.dstack([np.clip(g,0,1)**.5]*3)), 88)
# the two layers of the medina as grey panels, one under the other: sun, sky, solid + lamps
P=[]
for w in ('near','far'):
    d=np.load(O+w+'.npz'); a=np.clip(d['a'],0,1); hard=(a>.02); k=np.maximum(a,.02)
    def fill(x):  # colour goes on under the edge so no dark seam shows
        x=np.where(hard,np.clip(x/k,0,2),0).astype(np.float32); m=hard.astype(np.float32); bx=cv2.GaussianBlur(x,(0,0),3); bm=cv2.GaussianBlur(m,(0,0),3); return np.where(a>.98,x,np.where(bm>1e-3,bx/np.maximum(bm,1e-3),0))
    sun,sky=fill(d['sun']),fill(d['sky']); lamp=np.clip(d['lamp'],0,1); pad=lambda q: np.vstack([q,np.repeat(q[-1:],8,0)*0])
    P+= [pad(np.clip(sun/1.0,0,1)**.5),pad(np.clip(sky/1.0,0,1)**.5),pad(a*.5+lamp*.5)]
g=np.vstack(P); print('medina',g.shape); im=np.clip(g*255+.5,0,255).astype(np.uint8); cv2.imwrite(PUB+'mdina.webp', im, [cv2.IMWRITE_WEBP_QUALITY,86]); print(os.path.getsize(PUB+'mdina.webp')//1024,'KB')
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
def emit(n,raw):
    if n in ('ftile','ntile','fgold','lgold','ogold','oglass','lenam','fstuc','nwat'): raw['uv0']=raw['uv0']*0
    r=weld(raw); at=dict(POSITION=acc(r['P'].astype(np.float32),'VEC3',5126),NORMAL=acc((r['N']/np.maximum(1e-6,np.linalg.norm(r['N'],axis=1,keepdims=True))).astype(np.float32),'VEC3',5126))
    if np.abs(r['uv0']).max()>0: at['TEXCOORD_0']=acc((r['uv0'] if n=='frail' else (r['uv0']-r['uv0'].min(0))/18).astype(np.float32),'VEC2',5126)
    if 'lm' in r: at['TEXCOORD_1']=acc(r['lm'].astype(np.float32),'VEC2',5126)
    if 'a' in r and 'lm' not in r: k=np.stack([enc(r['a']*GAIN,SA),enc(r['b']*GAIN,SB),cav(r['c']),r.get('tone',np.ones(len(r['a'])))],1); at['COLOR_0']=acc((k*255+.5).astype(np.uint8),'VEC4',5121,True)
    js['meshes'].append(dict(name=n,primitives=[dict(attributes=at,indices=acc(r['idx'],'SCALAR',5125,target=34963))])); js['nodes'].append(dict(name=n,mesh=len(js['meshes'])-1)); js['scenes'][0]['nodes'].append(len(js['nodes'])-1); print(n,'verts',len(r['P']),'tris',len(r['idx'])//3)
TOT=0
for n in 'frail fgold ftile fstuc fbase lwood lcarv lgold ogold oglass ntile nwat'.split():
    raw=dict(np.load(O+f'g_{n}.npz'))
    if n in SPLIT:
        t=raw['tri'].reshape(-1,3); q=raw['tone'][t[:,0]]
        for i,m in enumerate(SPLIT[n]): emit(m,{**{k:v for k,v in raw.items() if k!='tone'},'tri':t[np.round(q)==i].reshape(-1)})
    else: emit(n,raw)
js['buffers']=[dict(byteLength=len(buf))]; j=json.dumps(js).encode(); j+=b' '*(-len(j)%4); buf+=b'\0'*(-len(buf)%4)
open('/root/bab/rawb.glb','wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+buf)
