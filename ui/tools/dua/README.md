# The dua cabinet

A cedar cabinet modelled in Python and lit by Blender (Cycles). Every part is rendered straight on, and `src/lib/three/dua/khizana.ts` puts the picture back on the real shape: the texture position is simply the x and y of the point. Light, shadow and gold leaf are therefore path traced and cost nothing on the page. The words on the brass plates stay live text.

1. Copy this folder and `tools/khizana/{model,scene}.py` to a work folder. `pip install bpy shapely numpy opencv-python-headless`.
2. In `tex/`: `sapele_veneer`, `rosewood_veneer1` (`_diff`, `_nor_gl`, `_rough`) and `room.hdr` from Poly Haven (CC0).
3. `Q=.4 python dua.py drawers zellij case3 case4 case6 mesh3 mesh4 mesh6` (about 15 minutes on 4 cores). 3, 4 and 6 are the numbers of columns: phone, tablet, PC.
4. `python pack.py ../../public/dua/`. The page loads the drawers, the floor and one cabinet: 0.5 MB, 22 MB on the GPU.
