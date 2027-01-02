// L-9yas d d-denya d Nawafil: fin kayn kol chrjem, kol tab9a, kol nebta. L-bni nefso m-sawb f Blender b nefs had l-9yas (tools/denya/bayt.py, jnan.py).
import type { P2 } from "../kit";

/** X, D: nos l-3erd w l-3om9 d d-dar (l-wajiha f z = 0). CW x F = khana. Y1, Y2, YT = l-9i3an d t-tab9at w s-sat7. LOW = j-jnan t-ta7ti */
export const X = 1.06, D = 1.0, CW = 0.66, F = 0.68, Y1 = 0.54, Y2 = Y1 + F, YT = Y2 + F, W = 0.205, H = 0.345, WX = 0.145, WY = 0.305, PY = 0.158, YD = YT + 0.24, HINGE = 0.50, DOME = 0.74, ZD = -0.5, LOW = -0.42, FRONT = 0.95, REST = 0.17;
export const floorOf = (n: number) => (n < 3 ? Y2 : Y1), colX = (n: number) => ((n % 3) - 1) * CW;
/** Blassat n-nabat (LTR): x, y, z, kobr */
export const SPOT: readonly (readonly [number, number, number, number])[] = [[-0.88, 0.145, 0.34, 0.49], [-0.42, 0.145, 0.33, 0.39], [0.42, 0.145, 0.33, 0.48], [0.90, 0.145, 0.33, 0.42], [-0.76, LOW + 0.02, 0.76, 0.44], [-0.27, LOW + 0.02, 0.77, 0.47], [0.27, LOW + 0.02, 0.76, 0.40], [0.76, LOW + 0.02, 0.76, 0.42]];
export const TAGS: readonly (readonly [number, number, number, number])[] = [[-0.88, 0.052, 0.532, 0.45], [-0.42, 0.052, 0.532, 0.45], [0.42, 0.052, 0.532, 0.45], [0.88, 0.052, 0.532, 0.45], [-0.735, -0.535, FRONT + 0.012, 0.47], [-0.245, -0.535, FRONT + 0.012, 0.47], [0.245, -0.535, FRONT + 0.012, 0.47], [0.735, -0.535, FRONT + 0.012, 0.47]];
/** Sat7 d r-rsif (l-ma f -0.70) */
export const Q = -0.30, QX = 4.35, QF = 0.34, QB = -3.02;
export const POOL: P2 = [2.55, -0.95];
