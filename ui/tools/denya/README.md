# Blender models of the Salat and Nawafil worlds

Everything on `/salat` and `/nawafil` that is built (walls, tiles, carved plaster, shutters, domes, lamps) is modelled in Python and lit in Blender (Cycles). The page adds only what moves: the sun, its shadow, the night and the lit windows.

| File | What |
| --- | --- |
| `zowaq.py` | draws the pattern sheets (zellige, carved plaster, lattice, frieze): `python zowaq.py pat [names]` |
| `bni.py` | building kit: arches, carved walls, tiled roofs, domes, columns, lanterns, merlons |
| `forn.py` | materials, picture layout and the bake: colour and gloss, carving, light |
| `triya.py`, `qa3a.py` | Salat: the chandelier with its five lamps, and the hall it hangs in |
| `som3a.py`, `jami3.py`, `dyour.py` | pieces the other models share (bands, columns, fountain, window openings); they were the minaret, mosque and town of an earlier Salat page |
| `bayt.py`, `jnan.py`, `derb.py`, `bab.py`, `tohaf.py`, `jbel.py` | Nawafil: the house, its garden, the street of 16 houses, the door, the five tab objects, the mountain of 30 days |
| `hilya.py` | small jewels: the qibla compass, the test star and its stones, the fasting tray and the date |
| `atlas.py` | the High Atlas behind the lake: a height map cut by water (stream erosion), lit by three suns. `public/nawafil/atlas*.webp` holds three bands: colour, the three suns, and rock or sky + distance |
| `wbar.py` | the wool of the prayer rugs: real strands seen from above, a tile of 40 x 40 knots (slope in RG, light in B) |
| `pack.mjs` | makes the `.glb` small (meshopt) |

## Make one again

1. Python 3.13 with `bpy`, `numpy`, `opencv-python-headless`, `pillow`. Work folder: `/home/claude/blend` (`HERE` in `forn.py`), with the 2K maps below in `tex/` and the pattern sheets in `pat/`.
2. `python triya.py bake out` writes `out/triya-c.webp` (colour), `-n.webp` (carving in RG, gloss in B), `-l.webp` (light) and `triya-raw.glb`. About 8 minutes on 4 cores.
3. `node pack.mjs triya-raw.glb out/triya.glb 0.0015`, then `gzip -9 -n -k`.
   Only the light changed (something moved, or a lamp was added)? `python derb.py light out` keeps the painted pictures and bakes the light again, in a third of the time.
4. Copy the `.glb`, `.glb.gz` and the three pictures to `ui/public/salat` or `ui/public/nawafil`.

The page side is `src/lib/three/denya/mjessem.ts`. Light picture: R = open sky (square root, scale 1.15), G = lamps, B = light bounced from the sun; for models whose sun never moves, B is the sun itself with its shadows. `|tangent.w| = 0.5` marks walls whose colour changes from house to house.

## Sources

All pictures are CC0 from Poly Haven: Rough Plaster Broken, Medieval Blocks 05, Yellow Plaster and Sandstone Blocks 08 (Rob Tuytel), Clay Plaster (Amal Kumar), Sapele Veneer (Jenelle van Heerden). The patterns are drawn by `zowaq.py`.
