// The loom room and its shuttle, built from the page's own sculptor; exported by the rig and finished in Blender (../qissas/qis.py mensej nezg).
import { MAT } from "@/lib/three/mason";
import { INK, Sculpt, X, at } from "../qissas/sculpt";
const WEEKS = 16, CH = 0.158, FH = CH * WEEKS, Y0 = 0.46, YF = Y0 + 0.13, YT = YF + FH, TOP = 3.62;
export const room3 = (lite: boolean) => {
  const s = new Sculpt(lite), m = s.m, { plaster, wood, brass, zellige } = MAT; s.ground = () => 0;
  // L-7it, l-l3eb d zellige, w l-9a3
  m.use(plaster, 0.2).quad([-7, 0, -0.9], [7, 0, -0.9], [7, 7, -0.9], [-7, 7, -0.9], [[-7, 0], [7, 0], [7, 7], [-7, 7]]); m.use(zellige, 4.2).quad([-7, 0, -0.885], [7, 0, -0.885], [7, 0.98, -0.885], [-7, 0.98, -0.885], [[-7, 0], [7, 0], [7, 0.98], [-7, 0.98]]); m.use(brass).in(0, 0.98, -0.88, 0, () => m.box(14, 0.03, 0.03)); m.use(zellige, 2.7, -1).quad([-7, 0, 9], [7, 0, 9], [7, 0, -0.9], [-7, 0, -0.9], [[-7, -9], [7, -9], [7, 0.9], [-7, 0.9]]);
  // L-khcheb d l-mensej
  const px = 1.27; for (const e of [-1, 1]) { m.use(wood).in(e * px, 0, 0, 0, () => { m.box(0.60, 0.09, 0.80); m.in(0, 0.09, 0, 0, () => m.box(0.15, TOP + 0.10, 0.17)); m.in(0, 0.09, 0.20, 0, () => m.box(0.11, 0.26, 0.24, { taper: 0.4 })); }); m.use(brass).in(e * px, TOP + 0.19, 0, 0, () => { m.box(0.17, 0.03, 0.19); m.in(0, 0.03, 0, 0, () => m.lathe([[0.02, 0], [0.055, 0.05], [0.050, 0.09], [0.012, 0.15], [0.002, 0.19]], 16)); }); for (const y of [0.55, 3.40]) m.use(brass).in(e * px, y, 0, 0, () => m.box(0.165, 0.035, 0.185)); for (const y of [Y0 - 0.06, TOP - 0.06]) { s.tube([[e * (px + 0.06), y, 0], [e * (px + 0.17), y, 0]], 0.075, 0.075, [brass], undefined, 18); s.tube([[e * (px + 0.17), y, 0], [e * (px + 0.20), y, 0]], 0.10, 0.07, [wood], undefined, 14); } }
  s.tube([[-px, TOP - 0.06, 0], [px, TOP - 0.06, 0]], 0.072, 0.072, [wood], undefined, 20); s.tube(Array.from({ length: 2 }, (_, i) => [(-1 + 2 * i) * 1.08, TOP - 0.06, 0] as const), 0.105, 0.105, [40, INK.wheat], undefined, 26); s.tube([[-px, Y0 - 0.06, 0], [px, Y0 - 0.06, 0]], 0.07, 0.07, [wood], undefined, 20); s.tube([[-1.06, Y0 - 0.07, -0.02], [1.06, Y0 - 0.07, -0.02]], 0.155, 0.155, [40, INK.red], undefined, 30);
  // L-9esba d l-khyout + m-chet
  s.tube([[-1.16, YT + 0.21, 0.07], [1.16, YT + 0.21, 0.07]], 0.020, 0.020, [wood], undefined, 12); for (let i = 0; i < (lite ? 22 : 44); i++) { const x = -1.03 + (2.06 * i) / (lite ? 21 : 43); s.tube([[x, YT + 0.21, 0.09], [x, YT + 0.12, 0.03], [x, YT + 0.19, -0.01]], 0.0045, 0.0045, [40, INK.white], undefined, 4); }
  // S-sella d s-souf, l-koret, w l-kersi s-sghir
  const bx = 0.98, bz = 0.86; m.down(bx, 0, bz); m.use(X.trunk).lathe([[0.23, 0], [0.31, 0.13], [0.325, 0.25], [0.335, 0.27], [0.300, 0.265], [0.28, 0.12]], 30); m.up(); ([[0, 0.29, 0, 0.145, INK.red], [0.17, 0.27, 0.07, 0.115, INK.gold], [-0.16, 0.27, 0.05, 0.12, INK.green], [0.05, 0.26, 0.18, 0.105, INK.wheat], [0.05, 0.27, -0.16, 0.12, INK.slate], [0.03, 0.43, 0.06, 0.10, INK.wheat]] as const).forEach(([x, y, z, r, c], i) => s.blob(r, [40, c === INK.gold ? INK.date : c, i % 2], at(bx + x, y, bz + z, { ry: i * 2, rx: i }), { rough: 0.02, seg: 20 }));
  ([[-0.98, 0.10, 0.92, 0.10, INK.red], [-1.18, 0.085, 0.76, 0.085, INK.green], [0.52, 0.075, 1.02, 0.075, INK.wheat]] as const).forEach(([x, y, z, r, c], i) => s.blob(r, [40, c, i % 2], at(x, y, z, { ry: i, rx: 0.6 * i }), { rough: 0.02, seg: 18 })); s.tube([[0.52, 0.01, 1.09], [0.40, 0.008, 1.20], [0.20, 0.008, 1.12], [0.02, 0.008, 1.24], [-0.22, 0.008, 1.16]], 0.007, 0.007, [40, INK.wheat], undefined, 5);
  // Fnar 3la l-9a3
  m.down(-0.62, 0, 0.98); m.use(brass).lathe([[0.10, 0], [0.105, 0.02], [0.075, 0.035], [0.072, 0.05]], 8); m.lathe([[0.090, 0.215], [0.095, 0.23], [0.045, 0.29], [0.015, 0.32]], 8); m.in(0, 0.33, 0, 0, () => m.ball(0.018, 8)); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; m.in(Math.sin(a) * 0.080, 0.045, Math.cos(a) * 0.080, a, () => m.box(0.010, 0.175, 0.010)); } m.use(X.glow, 1.5).lathe([[0.060, 0.05], [0.072, 0.13], [0.062, 0.21]], 8); m.up();
  return s.build();
};


export const nezg = () => { const sh = new Sculpt(false); sh.sheet(12, 14, (u, v) => { const a = u * Math.PI * 2, r = 0.034 * Math.pow(Math.sin(Math.PI * (0.02 + 0.96 * v)), 0.6); return [(v - 0.5) * 0.36, Math.sin(a) * r, Math.cos(a) * r]; }, [MAT.wood], { close: true, scale: [0.1, 0.3] }); sh.sheet(10, 8, (u, v) => { const a = u * Math.PI * 2; return [(v - 0.5) * 0.15, Math.sin(a) * 0.037, Math.cos(a) * 0.037]; }, [40, INK.wheat], { close: true, scale: [0.3, 0.4] }); return sh.build(); };
