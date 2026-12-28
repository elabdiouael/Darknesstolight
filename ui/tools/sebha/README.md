# Sebha: the gold, glass and silk of the adhkar beads

Pictures rendered with Blender (Cycles), used as sprites by `src/lib/three/adhkar/strand.ts`. The worlds inside the glass stay in the shader (`worlds.ts`).

1. `pip install bpy numpy opencv-python-headless` (Python 3.13). Put `lythwood_room_1k.hdr` (Poly Haven, CC0) in `tex/`.
2. `python hall.py` draws the hall with lit arches that the glass reflects (`tex/hall.exr`).
3. `ROT=.55 python sebha.py` renders the parts to `out/` (a few minutes; `Q=.3` for a quick look).
4. `python pack.py ../../public/sebha/` writes `dhab.webp` (caps at 0 to 105 degrees, spacers at 0 to 90, two pearls), `zjaj.webp` (glass) and `charraba.webp` (tassel). About 0.3 MB in all, 11 MB on the GPU.
