# the room that the glass reflects: a dark green hall with a ring of lit horseshoe arches, lanterns and a gold-lit marble floor
import numpy as np, bpy, os, cv2
W, H = 2048, 1024; az, el = np.meshgrid(np.linspace(0, 2*np.pi, W, endpoint=False), np.linspace(-np.pi/2, np.pi/2, H)); im = np.zeros((H, W, 3), np.float32)
C = lambda *c: np.array(c, np.float32)
sm = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
im += C(.010, .050, .036)*(.4+.9*sm(-.2, 1.2, el))[..., None]                                              # green room
im += (sm(-.05, -1.2, el)*(.10+.05*np.cos(az*16)*sm(-1.3, -.4, el)))[..., None]*C(1, .62, .28)               # floor
n = 9; u = ((az/(2*np.pi)*n) % 1-.5)*2*np.pi/n; k = np.floor(az/(2*np.pi)*n); y = el+.12
r = .205; c = .40; d = np.where(y > c-.05, np.hypot(u, y-c)-r, np.maximum(np.abs(u)-.175, -.02-y)); inside = sm(.006, -.006, d)*(y > -.02)
lat = np.minimum(np.abs(((u*14+y*14) % 1)-.5), np.abs(((u*14-y*14) % 1)-.5)); bars = 1-.55*sm(.10, .04, lat); grad = .45+.9*sm(-.1, .6, y)
lum = np.array([3.2, .5, 1.5, .35, 2.4, .5, .9, .3, 1.6])[k.astype(int) % n]; im += (inside*bars*grad*lum)[..., None]*C(1, .86, .62)
im += (np.exp(-(np.abs(d)/.012)**2)*.8*(y > -.02))[..., None]*C(1, .66, .26)                               # gold frame
im += (np.exp(-np.clip(d, 0, 1)/.10)*.10*lum)[..., None]*C(1, .72, .40)
for i in range(14): a, e, p = i*2*np.pi/14+.2, .75+.12*np.sin(i*2.7), 38 if i % 2 else 16; da = (az-a+np.pi) % (2*np.pi)-np.pi; q = np.hypot(da*np.cos(e), el-e); im += (p*sm(.020, .010, q)+.25*np.exp(-q/.06))[..., None]*C(1, .74, .36)
rgba = np.dstack([im, np.ones((H, W), np.float32)]); i = bpy.data.images.new('hall', W, H, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(rgba.astype(np.float32).ravel()); i.filepath_raw = os.path.dirname(os.path.abspath(__file__))+'/tex/hall.exr'; i.file_format = 'OPEN_EXR'; i.save()
