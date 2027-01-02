import numpy as np, sys, os, cv2, bpy
O = os.path.dirname(os.path.abspath(__file__))+'/out/'
def rd(n):
    "linear premultiplied BGRA"
    i = bpy.data.images.load(O+n+'.exr'); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; a = np.empty(w*h*4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h, w, 4)[::-1][..., [2, 1, 0, 3]].copy()
def srgb(x): x = np.clip(x, 0, 1); return np.where(x < .0031308, x*12.92, 1.055*x**(1/2.4)-.055)
def on(a, bg=(.03, .06, .03)): return (srgb(a[..., :3]+np.array(bg)*(1-a[..., 3:4]))*255).astype(np.uint8)
