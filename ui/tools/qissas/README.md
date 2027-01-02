# The 25 story models, finished in Blender

`maquettes.ts` describes each story (landscape, buildings, objects) with the page's own sculptor. Blender gives them real stone, sand, wood and grass, real leaves, and light that is traced for the sky of that story. No model shows a prophet or a person.

1. `export.mjs` writes the shapes to `in/`.
2. `python qis.py wra9 sniya adam idris ...` (bpy 5.x, numpy, opencv; `T` threads, `S` picture size, `Q` samples). Published with `S=1280 Q=.4`. Needs `tex/` with these 1k Poly Haven pictures (CC0): coast_sand_01, red_sand, aerial_rocks_02, cliff_side, leafy_grass, large_sandstone_blocks_01, bark_brown_02, palm_tree_bark, clay_plaster, sapele_veneer.
3. `python packm.py ../../public/qissas wra9 sniya adam ...` writes `<id>.bin` (shape) and `<id>.webp` (colour and light in one picture). `lib/three/qissas/nqel.ts` documents the file and draws it.

`wra9` is the leaves picture, `sniya` the golden dish. `../profile/room.ts` (the loom room) goes through the same steps: `python qis.py mensej nezg`, then `packm.py ../../public/profile mensej nezg`.
