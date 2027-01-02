# Qobbat l-asma: pictures rendered in Blender

`lib/three/asma/qobba.ts` builds the dome and puts these pictures on it (`public/qobba/*.webp`). They are rendered straight on with Cycles, light included, and shown as they are.

    # bpy 5.x, numpy, opencv-python-headless, shapely. Next to these scripts: ../dua/{dua,sheet}.py, ../khizana/{model,scene}.py,
    # and tex/ with Poly Haven sapele_veneer, rosewood_veneer1 (1k) and room.hdr (all CC0)
    python qobba.py wall glow glass lit dome muq dhab     # Q=.5 halves the samples
    python packq.py ../../public/qobba/

| file | what |
| --- | --- |
| 7it | one cell of the wall between the stars (repeats) |
| dow | the light a lit star throws on its neighbours |
| zjaj | the glass of a star: left unlit, right lit |
| zellij | tiles of the lower wall and floor (repeats) |
| qobba, m9arnas | dome shell and stalactite niches |
| dhab | gold sphere used for the star rims |
