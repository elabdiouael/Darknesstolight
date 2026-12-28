# Blender objects for the pages

How the 30 juz bookcase (`khizana`) and the turning showcase of the khatmas (`qoubba`) are made, and how to make another object the same way. Everything is scripted: no Blender window, no browser.

**The idea.** Model in Python, compute light, shadow, dirt and worn edges once in Blender, pack them small, and let the page only mix them with wood, leather and brass. No shadow maps and no real-time bounce light: that is why it looks real and stays cheap.

## 1. Setup

- Python 3.13 venv: `pip install bpy shapely numpy opencv-python-headless` (bpy 5.3 is about 400 MB).
- Work folder `/root/khz` (the scripts expect that path): copy this folder there, and put the 2K Poly Haven maps in `tex/` as `<name>_diff.jpg`, `<name>_nor_gl.jpg`, `<name>_rough.jpg`, the room light as `room.hdr`.
- Node packages for packing: `@gltf-transform/core`, `extensions`, `functions`, `meshoptimizer`.

## 2. Model (`model.py`, `modelq.py`)

- Sizes are in three.js axes (x right, y up, z to the viewer). `T()` turns a point into Blender's axes.
- `Build(name)` collects one part per material (wood, relief, brass, cloth...) and gives every plank its own grain direction. Tools: `rbox` (rounded box), `sweep` / `frame` (mouldings), `lathe`, `torus`, `slab` (cut-out shape with rounded front edge), `strap(girih(...))` (interlaced star carving).
- Round every edge a little: a sharp edge is what gives a computer model away.
- Model a repeated thing once: the kiosk is one side drawn six times, the volumes one book drawn 30 times.
- Check face directions before baking (cast rays from the camera and count faces that look away). A flipped face is invisible on the page but fine in a Blender render.
- Aim for under 130,000 triangles on screen. `strap` is the expensive one.

## 3. Bake (`bake.py`, `bakeq.py`)

`Q=.5 python bake.py` takes about 10 minutes on 4 cores, `bakeq.py` about 8. Three channels:

| Channel | What | On the page |
| --- | --- | --- |
| R | daylight of the room | always on |
| G | the object's own lamps | can be dimmed (a shelf, a side) |
| B | dirt in the corners (< .5), worn edges (> .5) | colour and roughness |

- Large flat parts (`bake_img`) go into one light texture. Dense carving (`bake_vert`) keeps its light in the vertices, with no texture at all.
- An object that turns needs a room that is the same from every side (see `bakeq.py`), plus one real directional light on the page.
- Bake with the other objects in place, or their shadows are missing.

## 4. Pack

1. `python pack.py ../../public/khizana/` (or `packq.py`): light as square root in WebP, scales 2.6 (R) and 3.0 (G), matched in the page code. Writes `raw.glb` / `rawq.glb`.
2. `node pack-glb.mjs <out.glb> <raw.glb>`: meshopt compression.

Sizes reached: bookcase 1.24 MB model, 130,000 triangles, 13 draw calls. Kiosk 0.64 MB, 176,000 triangles, 15 draw calls. Textures of both together about 0.75 MB of WebP. The material maps (`khcheb`, `jeld`, `thoub`, `bit`) are shared: reuse them, don't add your own wood.

## 5. On the page

- `src/lib/three/dow.ts` holds the shared part: `photo`, `model`, `room` (reflections), `geoOf`, `texOf`, `litKit` (puts the baked light in a standard material), `woodOf`, `brassOf`, `velvetOf`. Start from `qoubba.ts`, the shorter example.
- Host: `components/three/Table3D` with a `TableMake` (`tawla.ts`). It loads the scene only near the screen, draws only when something moves, and keeps full resolution at rest.
- `keep(x)` registers everything to free; `dispose` runs it. A texture made in `size` or `set` must be freed by hand when it is replaced.
- meshopt positions are 16-bit integers: turn them into floats before `applyMatrix4` (`settle` in `qoubba.ts`), otherwise the object falls apart.
- Reflections must be half float: iPhones can't filter full float.
- Sizes in `model.py` must match the constants at the top of `khizana.ts`, those of `modelq.py` the ones of `qoubba.ts`.

## 6. Memory, the part that can make an iPhone reload the page

A file size says nothing: a texture takes width x height x 4 bytes, plus a third for its smaller copies, however small the WebP is.

- 2048 x 2048 = 21 MB, 1024 = 5.3 MB, 512 = 1.3 MB.
- A drawn canvas counts twice: once on the graphics side, once in the page for as long as the canvas is kept.
- The drawing surface itself costs about 44 bytes per pixel (4x smoothing): a 390 x 550 box at 3x is about 80 MB, more than all its textures.

So, for every object:

1. Masks (gold, ink, writing) as one channel, not four: `sheet(..., { mask: true })`.
2. Empty the canvas once it is uploaded (`sheet` does it).
3. One upload per picture: `texOf` clones the texture to change its repeat, never `new Texture` again.
4. On a phone, light textures of 1024 at most.
5. Shrink the drawing surface to nothing when the object leaves the screen (`tawla.ts` does it, and rebuilds the scene if the phone drops its context).
6. Drop the decoded pictures once they are uploaded: `settled: () => forget(pics)`.
7. On a touch screen at 3x, no edge smoothing (`antialias: false`): 12 bytes a pixel instead of 44, and the stairs are smaller than the eye sees.
8. No two objects drawing at the same time if one screen can't show both.

With these rules the bookcase went from 68 to 28 MB of textures and the kiosk from 64 to 25, with no visible change.

## The board of the Hifd page

`modell.py` (model), `clay.py` (painted clay skin), `bakel.py` (light), `packl.py` (GLB `lou7.glb`, `ldow-b.webp`, `ldow-t.webp`, `ldell.webp`). The board turns, so the light is baked twice: board facing us (red) and turned (green). `lou7a.ts` mixes the two with the angle. The writing stays live: one two-channel canvas per side, and the moment each word appears is worked out from the lines. No cracks inside the painted border, since one could be read as a mark of the text. `mini.py` renders the two small pictures of the board used on the wall of 114 surahs.

## The page stand of the Quran reader

`modelh.py`, `bakeh.py`, `packh.py` make `kersi.glb`: one carved rail panel (repeated along the width), two end pieces, a juz tab and a tassel, all with light per vertex. The pages themselves stay live in `harf.ts`, because they bend under the finger; their edge carries a gilt pattern that breaks up when the book opens.

## Credits (all CC0, from Poly Haven)

- Rosewood Veneer 1, Jenelle van Heerden
- Leather White, Rob Tuytel
- Velour Velvet, colormass and Rico Cilliers
- Lythwood Room (room light), Greg Zaal
