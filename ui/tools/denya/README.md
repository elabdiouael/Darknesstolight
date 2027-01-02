# Blender models of the Salat and Nawafil worlds

Everything on `/salat` and `/nawafil` that is built (walls, tiles, carved plaster, shutters, domes, lamps) is modelled in Python and lit in Blender (Cycles). The page adds only what moves: the sun, its shadow, the night and the lit windows.

| File | What |
| --- | --- |
| `zowaq.py` | draws the pattern sheets (zellige, carved plaster, lattice, frieze): `python zowaq.py pat [names]` |
| `bni.py` | building kit: arches, carved walls, tiled roofs, domes, columns, lanterns, merlons |
| `forn.py` | materials, picture layout and the bake: colour and gloss, carving, light |
| `triya.py`, `qa3a.py` | Salat: the chandelier with its five lamps, and the hall it hangs in |
| `som3a.py` | pieces the other models share (bands, twisted columns); it was the minaret of an earlier Salat page |
| `bayt.py`, `jnan.py`, `derb.py`, `bab.py`, `tohaf.py`, `jbel.py` | Nawafil: the house, its garden, the street of 16 houses, the door, the five tab objects, the mountain of 30 days |
| `pack.mjs` | makes the `.glb` small (meshopt) |

## Make one again

1. Python 3.13 with `bpy`, `numpy`, `opencv-python-headless`, `pillow`. Work folder: `/home/claude/blend` (`HERE` in `forn.py`), with the 2K maps below in `tex/` and the pattern sheets in `pat/`.
2. `python triya.py bake out` writes `out/triya-c.webp` (colour), `-n.webp` (carving in RG, gloss in B), `-l.webp` (light) and `triya-raw.glb`. About 8 minutes on 4 cores.
3. `node pack.mjs triya-raw.glb out/triya.glb 0.0015`, then `gzip -9 -n -k`.
4. Copy the `.glb`, `.glb.gz` and the three pictures to `ui/public/salat` or `ui/public/nawafil`.

The page side is `src/lib/three/denya/mjessem.ts`. Light picture: R = open sky (square root, scale 1.15), G = lamps, B = light bounced from the sun; for models whose sun never moves, B is the sun itself with its shadows. `|tangent.w| = 0.5` marks walls whose colour changes from house to house.

## Sources

All pictures are CC0 from Poly Haven: Rough Plaster Broken, Medieval Blocks 05, Yellow Plaster and Sandstone Blocks 08 (Rob Tuytel), Clay Plaster (Amal Kumar), Sapele Veneer (Jenelle van Heerden). The patterns are drawn by `zowaq.py`.
