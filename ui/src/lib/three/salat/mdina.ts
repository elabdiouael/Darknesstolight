// 9yasat d som3a w l-jami3: khasshom y-b9aw nefs li f tools/denya/som3a.py w jami3.py (l-mjessmat d Blender), 7it l-lou7at, d-dow d l-bit w s-sba3 kay-t-7etto b hom.
/** Nos 3erd d s-som3a, 3louw d kol tab9a, awwel tab9a, sat7. WW x WH: ch-chrajem; WX: b3d binathom */
export const TX = 0.66, TF = 0.66, T0 = 0.22, TT = T0 + 5 * TF, WW = 0.250, WH = 0.350, WX = 0.390, WY = 0.262, BY = 0.128, LY = TT + 0.20;
export const tierY = (i: number) => T0 + i * TF;
/** 7doud d l-jami3 (bla dyour): iser, imin, l-lour, 9eddam */
export const YARD = { l: -3.55, r: 3.55, b: -4.15, f: 1.25 } as const;
