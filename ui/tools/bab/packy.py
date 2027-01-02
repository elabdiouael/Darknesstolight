# yw/*.png, yw/g_*.npz -> ui/public/khizana: jidar.webp + jidar-m.webp (wall), sekka.webp (coin), najma.webp (24 turns of the star), zina.webp (6 buttons), rawy.glb
import numpy as np, json, struct, sys, os; from PIL import Image
W='/root/bab/yw/'; PUB=sys.argv[1]
def save(im, n, q, **k): im.save(PUB+n, quality=q, method=6, **k); print(n, im.size, os.path.getsize(PUB+n)//1024, 'KB')
save(Image.open(W+'wall-n.png').convert('RGB'), 'jidar.webp', 86); save(Image.open(W+'wall-m.png').convert('RGB'), 'jidar-m.webp', 86); save(Image.open(W+'coin-n.png').convert('RGB'), 'sekka.webp', 88)
o=Image.new('RGBA',(24*128,128)); [o.paste(Image.open(W+f'star{i:02d}.png'),(i*128,0)) for i in range(24)]; save(o,'najma.webp',86,alpha_quality=90); save(o.crop((0,0,128,128)),'najma-1.webp',86)
o=Image.new('RGBA',(6*192,192)); [o.paste(Image.open(W+f'zina-{n}.png'),(i*192,0)) for i,n in enumerate(['emerald','sky','honey','gold','orbg','orbe'])]; save(o,'zina.webp',88,alpha_quality=92)
buf=b''; js=dict(asset=dict(version='2.0',generator='yawm'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[])
def acc(a, typ, comp, target=34962):
    global buf; buf+=b'\0'*(-len(buf)%4); js['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes,target=target)); buf+=a.tobytes(); x=dict(bufferView=len(js['bufferViews'])-1,componentType=comp,count=len(a),type=typ)
    if typ=='VEC3': x['min']=a.min(0).tolist(); x['max']=a.max(0).tolist()
    js['accessors'].append(x); return len(js['accessors'])-1
for n in ('ywood','ybrass','yclay','ymed','yenam'):
    r=np.load(W+f'g_{n}.npz'); f=lambda k: r[k].astype(np.float32); at=dict(POSITION=acc(f('P'),'VEC3',5126),NORMAL=acc(f('N'),'VEC3',5126))
    if n in ('ywood','yclay'): at['TEXCOORD_0']=acc(f('uv'),'VEC2',5126)
    js['meshes'].append(dict(name=n,primitives=[dict(attributes=at,indices=acc(r['idx'].astype(np.uint32),'SCALAR',5125,34963))])); js['nodes'].append(dict(name=n,mesh=len(js['meshes'])-1)); js['scenes'][0]['nodes'].append(len(js['nodes'])-1)
js['buffers']=[dict(byteLength=len(buf))]; j=json.dumps(js).encode(); j+=b' '*(-len(j)%4); buf+=b'\0'*(-len(buf)%4)
open('/root/bab/rawy.glb','wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+buf)
