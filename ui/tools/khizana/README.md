# L-khizana w l-qoubba (page Khatma)

The bookcase of the 30 juz and the turning showcase of the khatmas are modelled in Blender by script; light, shadow, dirt and worn edges are baked, then packed for the page.

1. Python 3.13: `pip install bpy shapely numpy opencv-python-headless`
2. Put the 2K maps listed below in `tex/` (`<name>_diff.jpg`, `_nor_gl.jpg`, `_rough.jpg`, and the room light as `room.hdr`).
3. `Q=.5 python bake.py` writes `out/` (about 10 minutes on 4 cores).
4. `python pack.py ../../public/khizana/` writes the textures and `raw.glb`.
5. `node pack-glb.mjs ../../public/khizana/khizana.glb` (needs `@gltf-transform/core`, `extensions`, `functions` and `meshoptimizer`).

The showcase works the same way with `modelq.py`, `bakeq.py`, `packq.py` (writes `rawq.glb`), then `node pack-glb.mjs ../../public/khizana/qoubba.glb rawq.glb`; bake the bookcase first, its volume is shared. The scripts expect this folder at `/root/khz`.

Sizes in `model.py` must match the constants at the top of `src/lib/three/khizana.ts`, and `modelq.py` those of `qoubba.ts`.

## Credits (all CC0, from Poly Haven)

- Rosewood Veneer 1, Jenelle van Heerden
- Leather White, Rob Tuytel
- Velour Velvet, colormass and Rico Cilliers
- Lythwood Room (room light), Greg Zaal
