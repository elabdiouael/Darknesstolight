// "L-mdina": GEOMETRIE d d-denya d Salat. som3a() = som3a b 5 tab9at (kol tab9a = sala), l-9obba d l-fanous fo9ha; jami3() = l-masjid dayer biha: s9ofa khodr mtwaliyin (iser),
// s7en b khessa w riwaq (imin), se7a 9eddam; dar(v) = 6 chkal d dyour (instances): mdina kamla dayra. Dow l-mkhebbi: tools/dow.ts.
import { P2 } from "../kit";
import { MAT, Mason } from "../mason";
import { PLUS } from "../denya/khebz";
import { SIDE } from "../nawafil/qaida";
import { carved, lantern, prism, shaft, slab } from "../denya/bni";

const { plaster, tile, zellige, brass, wood, water, stone, sebka, glow, leaf, brick } = MAT, { wall: WALL, floor: FLOOR, gebs: GEBS, frieze: FRIEZE, white: WHITE, lattice: LATTICE } = PLUS;
/** Nos 3erd d s-som3a, 3louw d kol tab9a, awwel tab9a, sat7. WW x WH: ch-chrajem; WX: b3d binathom */
export const TX = 0.66, TF = 0.66, T0 = 0.22, TT = T0 + 5 * TF, WW = 0.250, WH = 0.350, WX = 0.390, WY = 0.262, BY = 0.128, LY = TT + 0.20;
export const tierY = (i: number) => T0 + i * TF;
const q4 = (m: Mason, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
const sides = (m: Mason, z: number, f: (k: number) => void) => { for (let k = 0; k < 4; k++) m.in(0, 0, 0, (k * Math.PI) / 2, () => m.in(0, 0, z, 0, () => f(k))); };

export const som3aGeometry = () => {
  const m = new Mason(), X = TX, W = 2 * X;
  // ---- L-9a3ida: derja d r-rkham, 7zam d zellige
  m.use(WHITE).box(W + 0.30, 0.055, W + 0.30); m.in(0, 0.055, 0, 0, () => m.use(WHITE).box(W + 0.16, 0.030, W + 0.16)); sides(m, X + 0.012, () => { m.use(zellige, 10); q4(m, -X - 0.012, 0.08, X + 0.012, T0 - 0.018, 0); m.use(brass); q4(m, -X - 0.014, T0 - 0.018, X + 0.014, T0 - 0.004, 0.003); });
  // ---- 5 tab9at: l-wajiha b 3 chrajem w lou7a; j-jnab b jouj 9was m-dwiyin
  for (let i = 0; i < 5; i++) m.in(0, tierY(i), 0, 0, () => sides(m, X, (k) => {
    if (!k) {
      carved(m, W, TF, [-1, 0, 1].map((s) => ({ x: s * WX, w: WW, h: WH, y: WY, back: false })), { deep: 0.12, wall: [WALL, i, 0.05], frame: [-X + 0.075, WY - 0.004, X - 0.075, TF - 0.020], cell: 9.5, green: i % 2 === 1 });
      m.in(0, WY - 0.014, 0.020, 0, () => m.use(WHITE).box(W - 0.10, 0.016, 0.055)); [-1.5, -0.5, 0.5, 1.5].forEach((s) => m.in(s * WX, WY + 0.002, 0.012, 0, () => shaft(m, 0.0125, 0.225)));
      m.use(wood); [-1, -0.34, 0.34, 1].forEach((s) => m.in(s * (X - 0.10), 0.006, 0.030, 0, () => m.box(0.050, 0.020, 0.070))); // khechbat li hazzin l-lou7a
    } else {
      carved(m, W, TF, [-0.5, 0.5].map((s) => ({ x: s * 0.62, w: 0.34, h: 0.44, y: 0.10, lit: i + 1 })), { deep: 0.09, every: 2, wall: [WALL, 9, 0.12], frame: [-X + 0.075, 0.105, X - 0.075, TF - 0.020], cell: 8.5, green: i % 2 === 1 });
      m.in(0, 0.082, 0.020, 0, () => m.use(WHITE).box(W - 0.10, 0.016, 0.055));
    }
    // 7zam bin kol jouj tab9at
    m.use(zellige, 15); q4(m, -X, TF - 0.020, X, TF + 0.030, 0.010); m.use(brass); q4(m, -X, TF - 0.027, X, TF - 0.019, 0.014); q4(m, -X, TF + 0.029, X, TF + 0.037, 0.014);
  }));
  // 9nat: swari rtab b 7ala9i d n7as
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => m.in(a * X, T0, b * X, 0, () => { m.use(plaster, 0.10).lathe([[0.062, 0], [0.054, 0.03], [0.054, 5 * TF + 0.10]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 }); m.use(brass); for (let i = 0; i <= 5; i++) m.lathe([[0.056, i * TF - 0.012], [0.066, i * TF + 0.004], [0.056, i * TF + 0.020]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 }); })));
  // ---- L-9emma: chrit kbir m-n9ouch, s9ifa d 9ermoud, chrarif
  m.in(0, TT, 0, 0, () => {
    sides(m, X + 0.004, () => { m.use(GEBS, 10); q4(m, -X, 0.037, X, 0.130, 0.006); });
    const o = X + 0.115, e = Math.hypot(0.115, 0.070); sides(m, 0, () => { m.use(tile).quad([-o, 0.112, o], [o, 0.112, o], [X, 0.182, X], [-X, 0.182, X], [[-o, 0], [o, 0], [X, e], [-X, e]]); m.use(wood).quad([-o, 0.112, X], [o, 0.112, X], [o, 0.112, o], [-o, 0.112, o]); m.use(brass); q4(m, -o - 0.003, 0.104, o + 0.003, 0.114, o + 0.003); });
    m.use(plaster, 0.06); prism(m, [[-X, X], [X, X], [X, -X], [-X, -X]], 0.15, LY - TT + 0.02); m.use(FLOOR, 2); slab(m, [[-X, X], [X, X], [X, -X], [-X, -X]], LY - TT);
    m.use(plaster, 0.04); m.again([0, 1, 2, 3].flatMap((k) => Array.from({ length: 7 }, (_, j) => { const g = (k * Math.PI) / 2, x = ((j + 3) % 7 - 3) * 0.198, z = X - 0.026; return [Math.cos(g) * x + Math.sin(g) * z, LY - TT + 0.02, -Math.sin(g) * x + Math.cos(g) * z, g] as const; })), () => { m.box(0.125, 0.050, 0.050, { top: false, ao: 0.9 }); m.in(0, 0.050, 0, 0, () => { m.box(0.080, 0.034, 0.046, { ao: 1 }); m.in(0, 0.034, 0, 0, () => m.box(0.038, 0.026, 0.042, { ao: 1 })); }); });
  });
  // ---- L-3zri (l-fanous d s-som3a): 4 9was, 9obba m-dell3a khedra, jamour b 3 kwari
  m.in(0, LY, 0, 0, () => {
    const s = 0.62; m.use(zellige, 13).box(s + 0.05, 0.045, s + 0.05); m.in(0, 0.045, 0, 0, () => {
      sides(m, s / 2, () => { carved(m, s, 0.56, [{ x: 0, w: 0.34, h: 0.44, lit: 6 }], { deep: 0.06, every: 1, wall: [WALL, 9, 0.04], frame: [-0.262, 0.17, 0.262, 0.492], cell: 11 }); m.use(FRIEZE, 0.046); q4(m, -s / 2, 0.500, s / 2, 0.546, 0.005); m.use(brass); q4(m, -s / 2, 0.546, s / 2, 0.558, 0.009); q4(m, -s / 2, 0.490, s / 2, 0.499, 0.009); });
      [-1, 1].forEach((a) => [-1, 1].forEach((b) => m.in(a * s / 2, 0, b * s / 2, 0, () => { m.use(WHITE).lathe([[0.034, 0], [0.026, 0.02], [0.026, 0.57]], 8); m.use(brass).in(0, 0.57, 0, 0, () => m.ball(0.026, 8)); })));
      m.use(WHITE).in(0, 0.555, 0, 0, () => m.box(s + 0.06, 0.026, s + 0.06)); m.use(zellige, 18).in(0, 0.58, 0, 0, () => m.lathe([[0.262, 0], [0.262, 0.055]], 24)); m.use(brass).in(0, 0.632, 0, 0, () => m.lathe([[0.268, 0], [0.276, 0.008], [0.262, 0.016]], 24));
      m.in(0, 0.645, 0, 0, () => { m.use(tile).lathe([[0.250, 0], [0.272, 0.045], [0.262, 0.120], [0.205, 0.205], [0.110, 0.275], [0.004, 0.315]], 24, { flute: 0.55 }); m.use(brass); for (let k = 0; k < 8; k++) m.in(0, 0, 0, k * SIDE, () => { const P: P2[] = [[0.258, 0], [0.281, 0.045], [0.271, 0.122], [0.213, 0.210], [0.116, 0.282], [0.012, 0.324]]; for (let j = 0; j < P.length - 1; j++) m.quad([-0.007, P[j][1], P[j][0]], [0.007, P[j][1], P[j][0]], [0.007, P[j + 1][1], P[j + 1][0]], [-0.007, P[j + 1][1], P[j + 1][0]]); }); });
      m.use(brass).in(0, 0.955, 0, 0, () => { m.lathe([[0.016, 0], [0.034, 0.012], [0.014, 0.030]], 10); m.in(0, 0.026, 0, 0, () => m.ball(0.066, 14)); m.in(0, 0.155, 0, 0, () => m.ball(0.049, 14)); m.in(0, 0.250, 0, 0, () => m.ball(0.034, 12)); m.lathe([[0.009, 0.14], [0.009, 0.32], [0.001, 0.42]], 6); });
    });
  });
  return m;
};
export const som3aWeight = (n: readonly [number, number, number], at: readonly [number, number, number]) => (n[1] < -0.5 ? 0.2 : at[1] > LY + 0.05 ? 0.9 : n[2] > 0.5 ? 1 : n[2] < -0.5 ? 0.22 : 0.55);

/* ---------- L-jami3 ---------- */
/** 7doud d l-jami3 (bla dyour): iser, imin, l-lour, 9eddam */
export const YARD = { l: -3.55, r: 3.55, b: -4.15, f: 1.25 } as const;
export const jami3Geometry = () => {
  const m = new Mason(), { l, r, b, f } = YARD, H = 0.98;
  // Se7a w l-ard d s-s7en
  m.use(FLOOR, 2); const g = 4, gw = (r - l) / g; for (let i = 0; i < g; i++) m.quad([l + i * gw, 0, f], [l + (i + 1) * gw, 0, f], [l + (i + 1) * gw, 0, 0.42], [l + i * gw, 0, 0.42], [[0, 0], [gw, 0], [gw, f - 0.42], [0, f - 0.42]]); m.quad([TX, 0, 0.42], [r, 0, 0.42], [r, 0, b], [TX, 0, b], [[0, 0], [r - TX, 0], [r - TX, 0.42 - b], [0, 0.42 - b]]);
  // 7it d s-se7a m3a z-zen9a, w 7afa d r-rkham
  m.use(brick); prism(m, [[l, f], [r, f], [r, b], [l, b]], -1.3, 0); m.use(WHITE); m.in(0, -0.02, f - 0.03, 0, () => m.box(r - l + 0.04, 0.034, 0.08)); m.use(zellige, 12); q4(m, l, -0.115, r, -0.045, f + 0.004); m.use(brass); q4(m, l, -0.125, r, -0.115, f + 0.007);
  const rail = [2.95, 2.35, 1.75, 1.15].flatMap((x) => [[x, 0, f - 0.05], [-x, 0, f - 0.05]] as const); m.again(rail, () => { m.in(0, 0.012, 0, 0, () => m.use(GEBS, 8).box(0.47, 0.115, 0.022, { top: false })); m.in(0, 0.125, 0, 0, () => m.use(WHITE).box(0.50, 0.018, 0.05)); [-1, 1].forEach((s) => m.in(s * 0.25, 0, 0, 0, () => { m.use(WHITE).box(0.040, 0.165, 0.040); m.use(brass).in(0, 0.165, 0, 0, () => m.ball(0.017, 8)); })); });
  // ---- Bit s-sala (iser): wajiha b bab kbir, 6 s9ofa khodr mtwaliyin (b7al l-9arawiyin)
  const hw = -TX - l - 0.02, hx = l + hw / 2, z0 = 0.40; m.in(hx, 0, z0, 0, () => {
    carved(m, hw, H, [{ x: 0, w: 0.54, h: 0.74, lit: 11 }, { x: -1.02, w: 0.36, h: 0.56, lit: 8 }, { x: 1.02, w: 0.36, h: 0.56, lit: 8 }], { deep: 0.14, every: 1, wall: [WALL, 9, 0.18], frame: [-0.42, 0.34, 0.42, 0.86], cell: 7 }); m.use(FRIEZE, 0.080); q4(m, -hw / 2, 0.872, hw / 2, 0.950, 0.006); m.use(brass); q4(m, -hw / 2, 0.860, hw / 2, 0.871, 0.010); q4(m, -hw / 2, 0.950, hw / 2, 0.960, 0.010);
    [-1, 1].forEach((s) => { m.use(zellige, 11); q4(m, s * 1.02 - 0.26, 0, s * 1.02 + 0.26, 0.10, 0.012); m.in(s * 0.34, 0, 0.020, 0, () => shaft(m, 0.026, 0.56)); m.again([[s * 0.62, 0, 0.16]], () => lantern(m, 1.35, 10)); }); m.use(WHITE).in(0, 0, 0.10, 0, () => m.box(0.94, 0.045, 0.24));
    m.use(tile).in(0, H - 0.05, 0.085, 0, () => { const w = hw / 2 + 0.02; m.quad([-w, -0.055, 0.13], [w, -0.055, 0.13], [w, 0.045, -0.085], [-w, 0.045, -0.085], [[-w, 0], [w, 0], [w, 0.24], [-w, 0.24]]); m.use(wood).quad([-w, -0.070, 0.13], [w, -0.070, 0.13], [w, -0.055, 0.13], [-w, -0.055, 0.13]); });
  });
  m.use(WALL, 9, 0.15); m.in(l, 0, (z0 + b) / 2, -Math.PI / 2, () => q4(m, -(z0 - b) / 2, 0, (z0 - b) / 2, H, 0)); m.in(-TX - 0.02, 0, (z0 + b) / 2, Math.PI / 2, () => q4(m, -(z0 - b) / 2, 0, (z0 - b) / 2, H, 0)); m.in(hx, 0, b, Math.PI, () => q4(m, -hw / 2, 0, hw / 2, H, 0));
  const n = 6, d = (z0 - b) / n; m.again(Array.from({ length: n }, (_, i) => [hx, H - 0.01, z0 - d * (i + 0.5)] as const), () => { m.use(tile).hip(hw + 0.10, d + 0.02, 0.36, hw - 0.62); m.use(plaster, 0.05).in(0, 0.342, 0, 0, () => m.box(hw - 0.60, 0.030, 0.045)); m.use(brass); [-1, 1].forEach((s) => m.in(s * (hw - 0.62) / 2, 0.365, 0, 0, () => m.ball(0.024, 8))); });
  // 9obba d l-mihrab, fo9 s-s9ef l-akhor
  m.in(hx, H + 0.10, b + d * 0.9, 0, () => { m.use(WALL, 9, 0.05).in(0, 0, 0, 0, () => m.box(1.05, 0.42, 1.05, { top: false })); m.use(zellige, 12).in(0, 0.42, 0, 0, () => m.lathe([[0.50, 0], [0.50, 0.12]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 })); m.use(tile).in(0, 0.54, 0, 0, () => m.lathe([[0.50, 0], [0.54, 0.09], [0.50, 0.25], [0.37, 0.42], [0.18, 0.55], [0.004, 0.62]], 24, { flute: 0.5 })); m.use(brass).in(0, 1.14, 0, 0, () => { m.ball(0.065, 12); m.in(0, 0.12, 0, 0, () => m.ball(0.042, 10)); m.lathe([[0.007, 0.18], [0.001, 0.34]], 6); }); });
  // ---- S-s7en (imin): riwaq mn 3 jihat, khessa w menzeh sghir (b7al l-9arawiyin)
  const cx = (TX + r) / 2 + 0.02, B = 0.565, arch = () => { carved(m, B, 0.82, [{ x: 0, w: 0.40, h: 0.64, back: false }], { deep: 0.07, every: 1, wall: [plaster, 0.14], frame: [-0.245, 0.34, 0.245, 0.70], cell: 6.5 }); m.use(FRIEZE, 0.070); q4(m, -B / 2, 0.712, B / 2, 0.782, 0.005); m.in(-B / 2, 0, 0.010, 0, () => shaft(m, 0.026, 0.34)); m.use(tile).quad([-B / 2, 0.800, 0.11], [B / 2, 0.800, 0.11], [B / 2, 1.000, -0.27], [-B / 2, 1.000, -0.27], [[0, 0], [B, 0], [B, 0.43], [0, 0.43]]); m.quad([B / 2, 0.800, -0.62], [-B / 2, 0.800, -0.62], [-B / 2, 1.000, -0.27], [B / 2, 1.000, -0.27], [[0, 0], [B, 0], [B, 0.43], [0, 0.43]]); m.use(wood); q4(m, -B / 2, 0.784, B / 2, 0.801, 0.11); m.in(0, 0, -0.56, 0, () => { m.use(zellige, 10); q4(m, -B / 2, 0, B / 2, 0.28, 0); m.use(plaster, 0.1); q4(m, -B / 2, 0.28, B / 2, 0.80, 0); }); m.in(0, 0.52, -0.27, 0, () => { m.use(brass).lathe([[0.055, 0.045], [0.010, 0.090]], 8); m.use(glow, 9).lathe([[0.032, -0.055], [0.050, 0.045]], 8); }); };
  m.again([...[0, -1, 1, 2, -2].map((i) => [cx + i * B, 0, b + 0.62] as const), ...[0, 1, 2, 3, 4].map((i) => [r - 0.62, 0, -2.95 + i * B, -Math.PI / 2] as const)], arch);
  m.in(cx, 0, z0, 0, () => { const w = r - TX - 0.04; carved(m, w, 0.62, [{ x: 0, w: 0.50, h: 0.52, back: false }, { x: -0.86, w: 0.34, h: 0.44, lit: 8 }, { x: 0.86, w: 0.34, h: 0.44, lit: 8 }], { deep: 0.12, every: 1, wall: [WALL, 9, 0.2] }); m.use(FRIEZE, 0.055); q4(m, -w / 2, 0.555, w / 2, 0.610, 0.005); m.use(plaster, 0.05); m.again(Array.from({ length: 13 }, (_, i) => [((i + 6) % 13 - 6) * 0.215, 0.62, -0.05] as const), () => { m.box(0.125, 0.050, 0.060, { top: false }); m.in(0, 0.050, 0, 0, () => m.box(0.070, 0.036, 0.050)); }); });
  m.in(cx - 0.20, 0, -1.45, 0, () => { m.use(WHITE).star(0.62, 0.050); m.use(zellige, 11).star(0.56, 0.060); m.use(water).in(0, 0.050, 0, 0, () => m.star(0.50, 0.012)); m.use(WHITE).lathe([[0.075, 0.05], [0.040, 0.10], [0.040, 0.20], [0.070, 0.235], [0.215, 0.290], [0.225, 0.306], [0.205, 0.303]], 20); m.use(water).lathe([[0.205, 0.296], [0.0001, 0.298]], 20); });
  m.in(cx - 0.20, 0, -2.72, 0, () => { const A = 0.72; for (let k = 0; k < 4; k++) m.in(0, 0, 0, (k * Math.PI) / 2, () => { m.in(0, 0, A / 2, 0, () => carved(m, A, 0.82, [{ x: 0, w: 0.46, h: 0.64, back: false }], { deep: 0.06, every: 1, wall: [plaster, 0.1], frame: [-0.30, 0.34, 0.30, 0.74], cell: 7, green: true })); m.in(A / 2, 0, A / 2, 0, () => shaft(m, 0.034, 0.82)); }); m.use(tile).in(0, 0.82, 0, 0, () => { m.hip(A + 0.30, A + 0.30, 0.40); m.use(brass).in(0, 0.385, 0, 0, () => m.ball(0.030, 10)); }); });
  m.again([[-3.30, 0, 0.98], [3.30, 0, 0.98], [-0.98, 0, 0.98], [0.98, 0, 0.98]], () => lantern(m, 1.5, 10));
  return m;
};
export const jami3Weight = (n: readonly [number, number, number], at: readonly [number, number, number]) => (n[2] < -0.3 ? 0.3 : n[1] < -0.5 ? 0.2 : at[1] < -0.2 ? 0.25 : at[2] < -2 ? 0.7 : 1);

/* ---------- D-dyour: 6 chkal, kol wa7da ~100 moutallat. Ch-chrajem = glow (live), l-ba9i = 7ajar ---------- */
const window_ = (m: Mason, x: number, y: number, w = 0.075, h = 0.115) => { m.use(wood); q4(m, x - w / 2 - 0.014, y - 0.012, x + w / 2 + 0.014, y + h + 0.014, 0.004); m.use(glow, 1); q4(m, x - w / 2, y, x + w / 2, y + h, 0.008); };
const walls = (m: Mason, w: number, d: number, y0: number, y1: number, warm: number, f?: (k: number, wide: number) => void) => ([[0, d / 2, 0, w], [w / 2, 0, Math.PI / 2, d], [0, -d / 2, Math.PI, w], [-w / 2, 0, -Math.PI / 2, d]] as const).forEach(([x, z, r, l], k) => m.in(x, 0, z, r, () => { m.use(WALL, 9, warm).quad([-l / 2, y0, 0], [l / 2, y0, 0], [l / 2, y1, 0], [-l / 2, y1, 0], undefined, [0.55, 1]); f?.(k, l); }));
/** Sat7 b 7it sghir dayer (t = ghold) */
const terrace = (m: Mason, w: number, d: number, y: number, up = 0.075, warm = 0.05) => { const t = 0.030, a = w / 2, b = d / 2, i = a - t, j = b - t; m.use(stone, 0.6).quad([-i, y, j], [i, y, j], [i, y, -j], [-i, y, -j]); m.use(WALL, 9, warm); ([[0, -j, 0, i], [-i, 0, Math.PI / 2, j], [0, j, Math.PI, i], [i, 0, -Math.PI / 2, j]] as const).forEach(([x, z, r, l]) => m.in(x, 0, z, r, () => q4(m, -l, y, l, y + up, 0))); m.use(plaster, 0.02); [[0, b - t / 2, w, t], [0, -b + t / 2, w, t]].forEach(([x, z, p, q]) => m.quad([x - p / 2, y + up, z + q / 2], [x + p / 2, y + up, z + q / 2], [x + p / 2, y + up, z - q / 2], [x - p / 2, y + up, z - q / 2])); [-1, 1].forEach((s) => m.quad([s * (a - t / 2) - t / 2, y + up, j], [s * (a - t / 2) + t / 2, y + up, j], [s * (a - t / 2) + t / 2, y + up, -j], [s * (a - t / 2) - t / 2, y + up, -j])); };
const door_ = (m: Mason, x: number) => { m.use(zellige, 12, 1); q4(m, x - 0.085, 0, x + 0.085, 0.245, 0.004); m.use(wood); q4(m, x - 0.058, 0, x + 0.058, 0.205, 0.008); };
const rug = (m: Mason, x: number, y: number, z: number, r: number) => m.in(x, y, z, r, () => { m.use(FRIEZE, 0.10); q4(m, -0.095, -0.24, 0.095, 0.004, 0.008); });
const pit = -0.9;
/** Kol dar: 3erd ~0.9, west f 0, l-ard f y = 0 (l-7it hader l pit bach l-3a9ba ma tban-ch) */
export const DYOUR: readonly ((m: Mason) => void)[] = [
  // 0: sat7 w bit fo9o
  (m) => { walls(m, 0.90, 0.84, pit, 0.74, 0.28, (k, l) => { if (!k) door_(m, 0.18); for (const s of k ? [-0.26, 0, 0.26] : [-0.24, 0.24]) window_(m, s * (l / 0.9), 0.44); }); terrace(m, 0.90, 0.84, 0.66); m.in(-0.20, 0.66, -0.16, 0, () => { walls(m, 0.42, 0.44, 0, 0.34, 0.12, (k) => { if (k !== 2) window_(m, 0, 0.10, 0.08, 0.13); }); terrace(m, 0.42, 0.44, 0.30, 0.04); }); rug(m, 0.24, 0.742, 0.42, 0); },
  // 1: dar b west (riad): 9ermoud khder dayer, chejra
  (m) => { const h = 0.80; walls(m, 0.96, 0.96, pit, h, 0.10, (k) => { if (!k) door_(m, 0); [-0.32, 0.32].forEach((x) => window_(m, x, 0.50)); window_(m, 0, 0.52, 0.06, 0.09); }); const a = 0.48, i = 0.235, y = h; m.use(tile); for (let k = 0; k < 4; k++) m.in(0, 0, 0, (k * Math.PI) / 2, () => m.quad([-a, y, a], [a, y, a], [i, y - 0.10, i], [-i, y - 0.10, i], [[-a, 0.27], [a, 0.27], [i, 0], [-i, 0]])); for (let k = 0; k < 4; k++) m.in(0, 0, 0, (k * Math.PI) / 2, () => { m.use(plaster, 0.05).quad([i, 0.02, i], [-i, 0.02, i], [-i, y - 0.10, i], [i, y - 0.10, i]); m.use(plaster, 0.03).quad([-a, y, a + 0.001], [a, y, a + 0.001], [a, y + 0.022, a - 0.02], [-a, y + 0.022, a - 0.02]); }); m.use(zellige, 9, 0).quad([-i, 0.02, i], [i, 0.02, i], [i, 0.02, -i], [-i, 0.02, -i]); m.use(leaf, 0.7).in(0, 0.34, 0, 0, () => m.ball(0.17, 7)); },
  // 2: s9ef khder m-nchour (zawya)
  (m) => { walls(m, 0.78, 0.78, pit, 0.78, 0.06, (k) => { if (!k) door_(m, 0); [-0.20, 0.20].forEach((x) => window_(m, x, 0.46)); }); m.use(wood).in(0, 0.765, 0, 0, () => m.box(0.90, 0.022, 0.90)); m.use(tile).in(0, 0.787, 0, 0, () => m.hip(0.92, 0.92, 0.36)); m.use(brass).in(0, 1.12, 0, 0, () => { m.ball(0.030, 7); m.lathe([[0.005, 0.05], [0.001, 0.14]], 4); }); },
  // 3: dar 3alya b jouj stou7a
  (m) => { walls(m, 0.86, 0.90, pit, 0.62, 0.40, (k, l) => { if (!k) door_(m, -0.20); [-0.24, 0.24].forEach((x) => window_(m, x * (l / 0.9), 0.36)); }); terrace(m, 0.86, 0.90, 0.56); m.in(-0.12, 0.56, -0.14, 0, () => { walls(m, 0.62, 0.62, 0, 0.62, 0.22, (k) => { [-0.16, 0.16].forEach((x) => window_(m, x, 0.32)); if (!k) window_(m, 0, 0.06, 0.09, 0.15); }); terrace(m, 0.62, 0.62, 0.55); }); m.in(0.27, 0.56, 0.24, 0, () => { m.use(wood); [[-0.13, -0.15], [0.13, -0.15], [-0.13, 0.15], [0.13, 0.15]].forEach(([x, z]) => m.in(x, 0, z, 0, () => m.box(0.018, 0.26, 0.018, { top: false }))); [-1, -0.33, 0.33, 1].forEach((s) => m.in(s * 0.13, 0.26, 0, 0, () => m.box(0.018, 0.016, 0.38))); }); rug(m, -0.30, 0.637, 0.45, 0); },
  // 4: 9obba bayda (marabout)
  (m) => { walls(m, 0.80, 0.80, pit, 0.56, 0, (k) => { if (!k) door_(m, 0); else window_(m, 0, 0.26, 0.09, 0.15); }); terrace(m, 0.80, 0.80, 0.50, 0.06, 0); m.use(plaster, 0).in(0, 0.50, 0, 0, () => m.lathe([[0.30, 0], [0.30, 0.10], [0.285, 0.20], [0.215, 0.31], [0.11, 0.38], [0.003, 0.41]], 14)); m.use(brass).in(0, 0.905, 0, 0, () => { m.ball(0.026, 7); m.lathe([[0.004, 0.045], [0.001, 0.12]], 4); }); },
  // 5: dar twila b machrabiya w s9ifa khedra
  (m) => { walls(m, 0.98, 0.70, pit, 0.90, 0.18, (k, l) => { if (!k) { door_(m, 0.30); m.in(-0.16, 0.44, 0.05, 0, () => { m.use(LATTICE).box(0.34, 0.24, 0.10); m.use(tile).in(0, 0.24, 0.01, 0, () => m.hip(0.42, 0.20, 0.06, 0.28)); }); } [-0.30, 0.30].forEach((x) => window_(m, x * (l / 0.98), k ? 0.56 : 0.66, 0.07, 0.10)); }); terrace(m, 0.98, 0.70, 0.82); m.in(0.24, 0.82, -0.08, 0, () => { m.use(WALL, 9, 0.1).box(0.34, 0.22, 0.36); m.use(tile).in(0, 0.22, 0, 0, () => m.hip(0.42, 0.44, 0.12, 0.08)); }); },
];
/** Kolhom f atlas wa7ed, kol wa7da f blasst-ha (x = i * STEP) bach nweffro tsswira wa7da */
export const STEP = 2;
export const dyourGeometry = () => { const m = new Mason(), cut: number[] = [0]; DYOUR.forEach((f, i) => { m.in(i * STEP, 0, 0, 0, () => f(m)); cut.push(m.size); }); return { m, cut }; };
export { sebka as SEBKA };
