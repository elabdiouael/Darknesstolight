# The door of the home page, in Blender

`src/lib/three/bab.ts` shows what these scripts make. The common tools (`model.py`, `modell.py`, `scene.py`, `pack-glb.mjs`) are in `../khizana`: copy both folders into one work folder (`/root/bab`), with the Poly Haven maps in `tex/`. See `../khizana/README.md` for the setup.

1. `modelb.py` models it: frame with zellij and rope, plaster reveal, one leaf (the page mirrors it), lantern, fountain. 1 unit = 100 px of a 304 px wide door. The arch is the `gate` curve of `src/lib/arches.ts`.
2. `Q=2 python bakeb.py` computes the light. R = the room in front, doors shut for the leaves. G = the sky through the open door. B = dirt and wear. `ONLY=ftile python bakeb.py vert` redoes one part.
3. `python city.py near 160` and `python city.py far 160` render the medina behind the door in two layers: low sun, sky, lamps.
4. `python packb.py ../../public/khizana/` then `node pack-glb.mjs ../../public/khizana/bab.glb rawb.glb`.
5. `python prev.py out.png 1.36` renders a preview (1.36 = doors open, 0 = shut).

An open sheet (a moulding, a flat bed) has no inside, so its faces can end up turned away and bake black: `along` and `flat` mark theirs as `sure`.

# The Quran stand of the home page (`rehal.glb`, `kdow.webp`)

`modelr.py` models the stand, the star table and the beads, `baker.py` bakes the light twice (book closed in R, book open in G, dirt in B), `packr.py <out>/` then `node pack-glb.mjs <out>/rehal.glb rawr.glb` pack it. The page side is `src/lib/three/rehal.ts`; the book itself stays live in `mushaf3d.ts`.

# The small things of the home page and of the bars

`yawm.py <wall|coin|star|zina|glb>` models and renders, `packy.py <out>/` then `node pack-glb.mjs <out>/yawm.glb rawy.glb` pack:

- `jidar.webp` (normal + openness) and `jidar-m.webp` (which piece, its tint, gold and grout): the mosaic behind the "today" cards, 4 by 4 stars, repeats.
- `sekka.webp`: face of the level coin. The number is added by the page.
- `yawm.glb`: school board, prayer medallion of the door.
- `najma.webp`: the gold star of the header, 24 frames of half a turn. `najma-1.webp` is its first frame.
- `zina.webp`: six glazed buttons (emerald, sky, honey, gold, gold disc, emerald disc) for the menu and the bottom bar.
