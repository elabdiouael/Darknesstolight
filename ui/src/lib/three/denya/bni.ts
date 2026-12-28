// "L-bni": GEOMETRIE d d-denya. bayt() = d-dar (jouj tab9at, 6 khanat b 12 cherjem, bab, 9obba), jnan() = l-7wma dayra biha: rsif 3la l-ma b 9was,
// riwaq b 9nadel, jouj menzeh, som3a, jouj borkat. Nefs l-geometrie f kol jihaz: d-dow m7soub 9bel (tools/dow.ts) kay-t-7ett 3liha b d-di99a.
import { ExtrudeGeometry, Shape, Vector2 } from "three";
import { ARCH } from "@/lib/arches";
import { P2, clamp } from "../kit";
import { Mason, MAT, archPts } from "../mason";
import { SIDE, T8 } from "../nawafil/qaida";
import { minaret } from "../salat/masjid";
import { PLUS } from "./khebz";

/** X, D: nos l-3erd w l-3om9 d d-dar (l-wajiha f z = 0). CW x F = khana. Y1, Y2, YT = l-9i3an d t-tab9at w s-sat7. LOW = j-jnan t-ta7ti */
export const X = 1.06, D = 1.0, CW = 0.66, F = 0.68, Y1 = 0.54, Y2 = Y1 + F, YT = Y2 + F, W = 0.205, H = 0.345, WX = 0.145, WY = 0.305, PY = 0.158, YD = YT + 0.24, HINGE = 0.50, DOME = 0.74, ZD = -0.5, LOW = -0.42, FRONT = 0.95, REST = 0.17;
export const floorOf = (n: number) => (n < 3 ? Y2 : Y1), colX = (n: number) => ((n % 3) - 1) * CW;

const { plaster, tile, zellige, brass, wood, water, stone, sebka, soil, glow, leaf, brick } = MAT, { wall: WALL, floor: FLOOR, lattice: LATTICE, fall: FALL, gebs: GEBS, frieze: FRIEZE, white: WHITE } = PLUS;
/** Blassat n-nabat (LTR): x, y, z, kobr */
export const SPOT: readonly (readonly [number, number, number, number])[] = [[-0.88, 0.145, 0.34, 0.49], [-0.42, 0.145, 0.33, 0.39], [0.42, 0.145, 0.33, 0.48], [0.90, 0.145, 0.33, 0.42], [-0.76, LOW + 0.02, 0.76, 0.44], [-0.27, LOW + 0.02, 0.77, 0.47], [0.27, LOW + 0.02, 0.76, 0.40], [0.76, LOW + 0.02, 0.76, 0.42]];
export const TAGS: readonly (readonly [number, number, number, number])[] = [[-0.88, 0.052, 0.532, 0.45], [-0.42, 0.052, 0.532, 0.45], [0.42, 0.052, 0.532, 0.45], [0.88, 0.052, 0.532, 0.45], [-0.735, -0.535, FRONT + 0.012, 0.47], [-0.245, -0.535, FRONT + 0.012, 0.47], [0.245, -0.535, FRONT + 0.012, 0.47], [0.735, -0.535, FRONT + 0.012, 0.47]];


/** Fanous 3la 9a3ida: lit = nemrat d-dow */
export const lantern = (m: Mason, k: number, lit = 11) => { m.use(stone).box(0.10 * k, 0.12 * k, 0.10 * k); m.in(0, 0.12 * k, 0, 0, () => { m.use(glow, lit).box(0.075 * k, 0.13 * k, 0.075 * k, { ao: 1 }); m.use(brass); [-1, 1].forEach((x) => [-1, 1].forEach((z) => m.in(x * 0.04 * k, 0, z * 0.04 * k, 0, () => m.box(0.012 * k, 0.13 * k, 0.012 * k, { ao: 1 })))); m.in(0, 0.13 * k, 0, 0, () => { m.hip(0.13 * k, 0.13 * k, 0.09 * k); m.in(0, 0.08 * k, 0, 0, () => m.ball(0.014 * k, 6)); }); }); };
/** Mouchour 3la chkel 7orr (x, z): jnab mn y0 l y1, w sat7 */
export const prism = (m: Mason, out: readonly P2[], y0: number, y1: number, k = 1) => out.forEach(([x0, z0], i) => { const [x1, z1] = out[(i + 1) % out.length]; m.quad([x0, y0, z0], [x1, y0, z1], [x1 * k, y1, z1 * k], [x0 * k, y1, z0 * k], undefined, [0.62, 1]); });
export const slab = (m: Mason, out: readonly P2[], y: number) => { m.down(0, y, 0, 0, 1, -Math.PI / 2); m.plate(out.map(([x, z]) => [x, -z])); m.up(); };
/** S9ifa d 9ermoud dayra b d-dar */
const awning = (m: Mason, y: number, out: number, drop: number) => {
  const a = X + 0.015, o = a + out, z0 = -D - 0.015, z1 = 0.015, e = z1 + out, b = z0 - out, l = Math.hypot(out, drop), y0 = y - drop, T = (q: [number, number, number][], u0: number, u1: number) => m.quad(q[0], q[1], q[2], q[3], [[u0, 0], [u1, 0], [u1 - out, l], [u0 + out, l]]);
  m.use(tile); T([[-o, y0, e], [o, y0, e], [a, y, z1], [-a, y, z1]], -o, o); T([[o, y0, e], [o, y0, b], [a, y, z0], [a, y, z1]], b, e); T([[-o, y0, b], [-o, y0, e], [-a, y, z1], [-a, y, z0]], b, e); T([[o, y0, b], [-o, y0, b], [-a, y, z0], [a, y, z0]], -o, o);
  m.use(wood); prism(m, [[-o, e], [o, e], [o, b], [-o, b]], y0 - 0.016, y0); m.use(wood).quad([-o, y0 - 0.016, z1], [o, y0 - 0.016, z1], [o, y0 - 0.016, e], [-o, y0 - 0.016, e]); m.use(brass); prism(m, [[-o - 0.004, e + 0.004], [o + 0.004, e + 0.004], [o + 0.004, b - 0.004], [-o - 0.004, b - 0.004]], y0 - 0.004, y0 + 0.006);
};

/** 7it b 9was + gebs m-n9ouch dayer b l-9was (7ta l l-itar) */
export const carved = (m: Mason, w: number, h: number, list: { x: number; w: number; h: number; y?: number; lit?: number; back?: boolean }[], o: { deep: number; every?: number; wall: [number, number?, number?]; frame?: [number, number, number, number]; cell?: number; green?: boolean }) => {
  const ev = o.every ?? 2; m.arcade(w, h, list, { deep: o.deep, every: ev, wall: o.wall }); if (!o.frame) return; const [x0, y0, x1, y1] = o.frame, d = 0.004;
  m.use(GEBS, o.cell ?? 9, o.green ? 1 : 0).plate([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], list.map((q) => archPts("horseshoe", q.w + 0.020, q.h + 0.010, ev).map(([x, y]) => [x + q.x, clamp(y + (q.y ?? 0), y0 + 1e-4, y1 - 1e-4)] as P2)), d);
  m.use(brass); list.forEach((q) => { const a = archPts("horseshoe", q.w + 0.020, q.h + 0.010, ev), b = archPts("horseshoe", q.w + 0.034, q.h + 0.018, ev); for (let i = 0; i < a.length - 1; i++) { const P = (z: number, k: P2) => [k[0] + q.x, Math.max(k[1] + (q.y ?? 0), y0), z] as const; m.quad(P(d + 0.006, a[i]), P(d + 0.006, a[i + 1]), P(d + 0.006, b[i + 1]), P(d + 0.006, b[i])); } });
};
export const shaft = (m: Mason, r: number, h: number) => { m.use(WHITE).lathe([[r * 1.5, 0], [r * 1.5, r * 0.8], [r * 1.05, r * 1.5], [r, r * 2.2], [r * 0.92, h - r * 2.6], [r * 1.05, h - r * 2.2], [r * 1.7, h - r * 0.6], [r * 1.7, h]], 8); };

export const baytGeometry = () => {
  const m = new Mason(), up: P2[] = [[-1.13, 0.52], [1.13, 0.52], [1.13, -1.10], [-1.13, -1.10]], base: P2[] = [[-1.0, FRONT], [1.0, FRONT], [1.13, 0.70], [1.13, -1.10], [-1.13, -1.10], [-1.13, 0.70]], G = 1.012;
  // ---- L-9a3ida: jouj derjat f l-ma, 7zam d zellige, 7afat d n7as
  m.use(FLOOR); slab(m, up, 0); m.use(stone, 0.8); prism(m, up, LOW, 0); m.use(zellige, 9).quad([-1.13, LOW, 0.524], [1.13, LOW, 0.524], [1.13, -0.020, 0.524], [-1.13, -0.020, 0.524]); m.use(brass).quad([-1.13, -0.026, 0.528], [1.13, -0.026, 0.528], [1.13, -0.016, 0.528], [-1.13, -0.016, 0.528]); m.in(0, -0.016, 0.505, 0, () => m.use(WHITE).box(2.27, 0.018, 0.055));
  m.use(soil); slab(m, base, LOW); m.use(brick); prism(m, base, -0.90, LOW); m.use(zellige, 11); prism(m, base.map(([x, z]) => [x * 1.004, z * 1.004]), -0.655, LOW - 0.02); m.use(WHITE); prism(m, base.map(([x, z]) => [x * G, z * G]), LOW - 0.026, LOW + 0.014); slab(m, base.map(([x, z]) => [x * G, z * G]), LOW - 0.001);
  m.use(brass); prism(m, base.map(([x, z]) => [x * 1.018, z * 1.018]), -0.668, -0.650); m.use(FRIEZE, 0.10); prism(m, base.map(([x, z]) => [x * 1.010, z * 1.010]), -0.768, -0.668); m.use(brass); prism(m, base.map(([x, z]) => [x * 1.018, z * 1.018]), -0.780, -0.768);
  // 7yad l-3alyin (jouj jnab d t-tri9) w 7afathom d r-rkham
  [-1, 1].forEach((s) => { const c = s * 0.655, w = 0.95; m.in(c, 0, 0.335, 0, () => { m.use(zellige, 13).box(w, 0.140, 0.37, { top: false }); m.use(soil); m.quad([-w / 2, 0.140, 0.185], [w / 2, 0.140, 0.185], [w / 2, 0.140, -0.185], [-w / 2, 0.140, -0.185]); m.use(WHITE); [[0, 0.177, w + 0.012, 0.028], [0, -0.177, w, 0.022]].forEach(([x, z, a, d]) => m.in(x, 0.136, z, 0, () => m.box(a, 0.022, d))); [-1, 1].forEach((e) => m.in(e * (w / 2 - 0.011), 0.136, 0, 0, () => m.box(0.028, 0.022, 0.37))); }); });
  // Sa9iya: mn l-bab l l-bouhayra
  m.use(WHITE); [-1, 1].forEach((s) => m.in(s * 0.058, 0, 0.345, 0, () => m.box(0.016, 0.016, 0.35))); m.use(water).quad([-0.05, 0.010, 0.535], [0.05, 0.010, 0.535], [0.05, 0.010, 0.17], [-0.05, 0.010, 0.17], [[0, 0], [0.1, 0], [0.1, 0.36], [0, 0.36]]); m.use(FALL).quad([-0.055, LOW, 0.542], [0.055, LOW, 0.542], [0.050, 0.010, 0.536], [-0.050, 0.010, 0.536], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  m.in(0, LOW, 0.60, 0, () => { m.use(WHITE).box(0.18, 0.038, 0.16); m.use(water).quad([-0.072, 0.039, 0.065], [0.072, 0.039, 0.065], [0.072, 0.039, -0.065], [-0.072, 0.039, -0.065], [[0, 0], [0.14, 0], [0.14, 0.13], [0, 0.13]]); });
  m.use(water).quad([-0.040, LOW + 0.016, 0.968], [0.040, LOW + 0.016, 0.968], [0.040, LOW + 0.016, 0.675], [-0.040, LOW + 0.016, 0.675], [[0, 0], [0.08, 0], [0.08, 0.3], [0, 0.3]]); m.use(FALL).quad([-0.040, -0.80, 0.974], [0.040, -0.80, 0.974], [0.038, LOW + 0.016, 0.969], [-0.038, LOW + 0.016, 0.969], [[0, 0], [0.8, 0], [0.8, 1], [0, 1]]);
  m.again([[-0.125, 0, 0.475], [0.125, 0, 0.475]], () => lantern(m, 0.62));
  // ---- Tab9a ta7tia: 9was m-dwiyin, w l-bab b riwaq sghir
  carved(m, 2 * X, Y1, [-0.86, -0.48, 0.48, 0.86].map((x, i) => ({ x, w: 0.26, h: 0.40, lit: i + 1 })), { deep: 0.08, wall: [WALL, 9, 0.35], frame: [-1.02, 0.155, 1.02, 0.452], cell: 7.5 });
  m.use(brass).quad([-X, 0.452, 0.010], [X, 0.452, 0.010], [X, 0.462, 0.010], [-X, 0.462, 0.010]); m.use(FRIEZE, 0.070).quad([-X, 0.464, 0.006], [X, 0.464, 0.006], [X, 0.534, 0.006], [-X, 0.534, 0.006]);
  m.in(0, 0, 0.15, 0, () => { const pw = 0.42, ph = 0.49; carved(m, pw, ph, [{ x: 0, w: 0.27, h: 0.39, y: 0.02, back: false }], { deep: 0.13, every: 1, wall: [WALL, 9, 0.1], frame: [-0.185, 0.16, 0.185, 0.445], cell: 8, green: true }); m.in(0, 0, -0.075, 0, () => m.use(GEBS, 9).box(pw, ph, 0.15, { faces: "lr" })); m.use(tile); m.in(0, ph, -0.03, 0, () => m.hip(pw + 0.10, 0.22, 0.075, pw * 0.7)); m.use(brass); m.quad([-0.215, 0.452, 0.008], [0.215, 0.452, 0.008], [0.215, 0.462, 0.008], [-0.215, 0.462, 0.008]); m.again([[-0.185, 0, 0.026], [0.185, 0, 0.026]], () => shaft(m, 0.017, 0.452)); m.use(WHITE).in(0, 0, 0.02, 0, () => m.box(0.40, 0.022, 0.07)); });
  // ---- Jouj tab9at: 6 khanat f l-wajiha
  for (let n = 0; n < 6; n++) m.in(colX(n), floorOf(n), 0, 0, () => {
    carved(m, CW, F, [-1, 1].map((s) => ({ x: s * WX, w: W, h: H, y: WY, back: false })), { deep: 0.12, wall: [WALL, n, 0.05], frame: [-0.252, 0.307, 0.252, 0.668], cell: 10 });
    const fr = (x: number, q: number, w: number, h: number, z = 0.005) => m.quad([x, q, z], [x + w, q, z], [x + w, q + h, z], [x, q + h, z]); m.use(zellige, 17); fr(-0.286, 0.285, 0.034, 0.385); fr(0.252, 0.285, 0.034, 0.385); fr(-0.286, 0.285, 0.572, 0.020); m.use(brass); fr(-0.293, 0.285, 0.007, 0.385, 0.009); fr(0.286, 0.285, 0.007, 0.385, 0.009);
  });
  // Swari r9a9 d r-rkham bin ch-chrajem w 7afa ta7thom
  m.again(Array.from({ length: 6 }, (_, n) => [colX((n + 4) % 6), floorOf((n + 4) % 6) + 0.300, 0.014] as const), () => { m.use(WHITE).box(0.545, 0.014, 0.045); m.in(0, 0.012, 0.004, 0, () => shaft(m, 0.0105, 0.23)); });
  [-1, 1].forEach((s) => { m.in(s * (1.5 * CW + (X - 1.5 * CW) / 2), Y1, 0, 0, () => m.use(WALL, 9, 0.05).quad([-(X - 1.5 * CW) / 2, 0, 0], [(X - 1.5 * CW) / 2, 0, 0], [(X - 1.5 * CW) / 2, 2 * F, 0], [-(X - 1.5 * CW) / 2, 2 * F, 0])); });
  m.use(FRIEZE, 0.050).quad([-X, Y2 - 0.018, 0.011], [X, Y2 - 0.018, 0.011], [X, Y2 + 0.032, 0.011], [-X, Y2 + 0.032, 0.011]); m.use(brass); [Y2 - 0.024, Y2 + 0.032].forEach((y) => m.quad([-X, y, 0.015], [X, y, 0.015], [X, y + 0.007, 0.015], [-X, y + 0.007, 0.015]));
  // Jnab w l-mora: 9was m-dwiyin w machrabiya
  ([[X, -D / 2, Math.PI / 2, D], [-X, -D / 2, -Math.PI / 2, D], [0, -D, Math.PI, 2 * X]] as const).forEach(([x, z, r, w], k) => m.in(x, 0, z, r, () => {
    const n = k === 2 ? 4 : 2, at = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (w / n)), ev = k === 2 ? 5 : 3; carved(m, w, Y1, at.map((a) => ({ x: a, w: 0.27, h: 0.40, lit: 5 })), { deep: 0.07, every: ev, wall: [WALL, 9, 0.35], frame: k === 2 ? undefined : [-w / 2 + 0.06, 0.155, w / 2 - 0.06, 0.452], cell: 7.5 });
    m.in(0, Y1, 0, 0, () => carved(m, w, F, at.map((a) => ({ x: a, w: 0.24, h: 0.42, y: 0.14, lit: 12 })), { deep: 0.07, every: ev, wall: [WALL, 9, 0.1], frame: k === 2 ? undefined : [-w / 2 + 0.06, 0.30, w / 2 - 0.06, 0.62], cell: 9 }));
    if (k === 2) { m.in(0, Y2, 0, 0, () => m.arcade(w, F, at.map((a) => ({ x: a, w: 0.24, h: 0.42, y: 0.14, lit: 6 })), { deep: 0.06, every: ev, wall: [WALL, 9, 0.1] })); return; }
    m.use(FRIEZE, 0.050).quad([-w / 2, Y2 - 0.018, 0.011], [w / 2, Y2 - 0.018, 0.011], [w / 2, Y2 + 0.032, 0.011], [-w / 2, Y2 + 0.032, 0.011]);
    m.use(WALL, 9, 0.05); m.in(0, Y2, 0, 0, () => { m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, F, 0], [-w / 2, F, 0]); m.in(0, 0.12, 0.085, 0, () => { m.use(wood).box(0.52, 0.03, 0.19); m.in(0, 0.03, 0, 0, () => { m.use(LATTICE).box(0.48, 0.34, 0.17); m.use(wood); [-1, -0.33, 0.33, 1].forEach((e) => m.in(e * 0.24, 0, 0.085, 0, () => m.box(0.022, 0.34, 0.022, { ao: 1 }))); m.in(0, 0.34, 0, 0, () => { m.use(wood).box(0.55, 0.025, 0.22); m.in(0, 0.025, 0, 0, () => m.use(tile).hip(0.60, 0.27, 0.10, 0.36)); }); }); m.use(wood); [-0.18, 0.18].forEach((e) => m.in(e, -0.08, -0.035, 0, () => m.box(0.03, 0.085, 0.10))); }); });
  }));
  // Swari f l-9nat
  [-1, 1].forEach((s) => [0, -D].forEach((z) => m.in(s * X, 0, z, 0, () => { m.use(plaster, 0.12).lathe([[0.085, 0], [0.070, 0.05], [0.066, YT + 0.10]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 }); m.use(brass); [Y1, Y2, YT + 0.10].forEach((y) => m.lathe([[0.070, y - 0.010], [0.078, y], [0.070, y + 0.010]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 })); m.in(0, YT + 0.11, 0, 0, () => { m.use(tile).lathe([[0.110, 0], [0.004, 0.15]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 }); m.use(brass).in(0, 0.14, 0, 0, () => m.ball(0.016, 6)); }); })));
  awning(m, Y1 + 0.005, 0.105, 0.058); awning(m, YT + 0.075, 0.130, 0.075);
  // Khechbat li hazzin l-9ermoud
  ([[Y1 - 0.075, 0.085], [YT - 0.030, 0.105]] as const).forEach(([y, d]) => m.again([...Array.from({ length: 15 }, (_, i) => [(i - 7) * 0.143 || 0.0001, y, d / 2 + 0.004] as const).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0])), ...[-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => [s * (X + d / 2 + 0.004), y, -0.10 - i * 0.16, (s * Math.PI) / 2] as const))], () => m.use(wood).box(0.024, 0.030, d)));
  // ---- Sat7: chrarif, w ras l-bni d l-9obba
  const roof: P2[] = [[-X, 0], [X, 0], [X, -D], [-X, -D]]; m.use(plaster, 0.1); prism(m, roof, YT - 0.01, YT + 0.12); m.use(FLOOR, 1); slab(m, roof, YT + 0.085); m.use(plaster, 0.05); m.again([...Array.from({ length: 13 }, (_, i) => [((i + 6) % 13 - 6) * 0.151, YT + 0.12, -0.022] as const), ...Array.from({ length: 13 }, (_, i) => [(i - 6) * 0.151, YT + 0.12, -D + 0.022] as const), ...[-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => [s * (X - 0.022), YT + 0.12, -0.133 - i * 0.147, Math.PI / 2] as const))], () => { m.box(0.092, 0.040, 0.043, { top: false, ao: 0.9 }); m.in(0, 0.040, 0, 0, () => { m.box(0.060, 0.026, 0.040, { ao: 1 }); m.in(0, 0.026, 0, 0, () => m.box(0.030, 0.020, 0.036, { ao: 1 })); }); });
  const dr = HINGE * DOME, ring = (a: number): P2[] => Array.from({ length: 8 }, (_, i) => { const g = (i + 0.5) * SIDE, r = a / Math.cos(SIDE / 2); return [Math.sin(g) * r, Math.cos(g) * r + ZD]; }), oct = (a0: number, y0: number, a1: number, y1: number) => { const p = ring(a0), q = ring(a1); p.forEach(([x0, z0], i) => { const j = (i + 1) % 8; m.quad([x0, y0, z0], [p[j][0], y0, p[j][1]], [q[j][0], y1, q[j][1]], [q[i][0], y1, q[i][1]], [[-T8 * a0, 0], [T8 * a0, 0], [T8 * a1, y1 - y0], [-T8 * a1, y1 - y0]]); }); };
  m.use(zellige, 13); oct(dr + 0.065, YT + 0.08, dr + 0.055, YD - 0.02); m.use(brass); oct(dr + 0.078, YD - 0.035, dr + 0.078, YD - 0.005); m.use(FLOOR, 1); slab(m, ring(dr + 0.07), YD - 0.012);
  return m;
};
/** Di99a d kol jiha: l-wajiha kamla, j-jnab nos, l-mora 9lil */
export const baytWeight = (n: readonly [number, number, number], at: readonly [number, number, number]) => (at[1] < -0.79 ? 0.12 : n[1] < -0.5 ? 0.2 : n[2] < -0.3 ? 0.22 : n[2] > 0.5 || at[2] > 0.1 ? 1 : 0.5);

/* ---------- J-jnan: rsif, riwaq, menzeh, som3a, borkat ---------- */
/** Sat7 d r-rsif (l-ma f -0.70) */
export const Q = -0.30, QX = 4.35, QF = 0.34, QB = -3.02;
export const POOL: P2 = [2.55, -0.95];
export const jnanGeometry = () => {
  const m = new Mason(), both = (x: number, y: number, z: number, ry = 0) => [[x, y, z, ry], [-x, y, z, -ry]] as const, L = QX - 1.13, mid = 1.13 + L / 2;
  // R-rsif: ard, 7it 3la l-ma b 9was sghar, 7afa d r-rkham
  m.again(both(mid, Q, 0), () => { m.use(FLOOR, 2); m.quad([-L / 2, 0, QF], [L / 2, 0, QF], [L / 2, 0, -0.34], [-L / 2, 0, -0.34], [[0, 0], [L, 0], [L, 0.68], [0, 0.68]]); m.quad([-L / 2, 0, -1.56], [L / 2, 0, -1.56], [L / 2, 0, -3.60], [-L / 2, 0, -3.60], [[0, 0], [L, 0], [L, 2.04], [0, 2.04]]); [[-L / 2, -0.94], [0.94, L / 2]].forEach(([a, b]) => m.quad([a, 0, -0.34], [b, 0, -0.34], [b, 0, -1.56], [a, 0, -1.56], [[a, 0], [b, 0], [b, 1.22], [a, 1.22]])); });
  m.use(FLOOR, 2).quad([-1.13, Q, -1.10], [1.13, Q, -1.10], [1.13, Q, -3.60], [-1.13, Q, -3.60], [[0, 0], [2.26, 0], [2.26, 2.5], [0, 2.5]]);
  const g = L / 3; m.again([0, 1, 2].flatMap((i) => [[1.13 + g * ((i + 1) % 3 + 0.5), -0.80, QF], [-1.13 - g * ((i + 1) % 3 + 0.5), -0.80, QF]] as const), () => { m.arcade(g, 0.50, [-1, 1].map((s) => ({ x: (s * g) / 4, w: 0.30, h: 0.36, y: 0.02, lit: 8 })), { deep: 0.12, every: 2, wall: [brick] }); m.use(zellige, 12).quad([-g / 2, 0.415, 0.004], [g / 2, 0.415, 0.004], [g / 2, 0.478, 0.004], [-g / 2, 0.478, 0.004]); m.use(brass).quad([-g / 2, 0.408, 0.007], [g / 2, 0.408, 0.007], [g / 2, 0.416, 0.007], [-g / 2, 0.416, 0.007]); });
  m.again(both(QX, -0.80, (QF - 3.60) / 2, Math.PI / 2), () => m.use(brick).quad([-(QF + 3.60) / 2, 0, 0], [(QF + 3.60) / 2, 0, 0], [(QF + 3.60) / 2, 0.5, 0], [-(QF + 3.60) / 2, 0.5, 0]));
  m.use(WHITE); m.again(both(mid, Q - 0.026, QF - 0.02), () => m.box(L + 0.02, 0.034, 0.09)); m.again(both(QX - 0.02, Q - 0.026, (QF - 3.6) / 2, Math.PI / 2), () => m.box(QF + 3.6, 0.034, 0.09));
  // Darabzin d l-7jer m-n9ouch
  const rail = [0, 1, 2, 3, 4].flatMap((i) => { const x = 1.36 + 0.235 + i * 0.555 + (i > 1 ? 0.18 : 0); return [[x, Q, QF - 0.03], [-x, Q, QF - 0.03]] as const; }); m.again([rail[4], ...rail.filter((_, i) => i !== 4)], () => { m.in(0, 0.012, 0, 0, () => m.use(GEBS, 8).box(0.44, 0.115, 0.022, { top: false })); m.in(0, 0.125, 0, 0, () => m.use(WHITE).box(0.47, 0.018, 0.05)); [-1, 1].forEach((s) => m.in(s * 0.235, 0, 0, 0, () => { m.use(WHITE).box(0.040, 0.165, 0.040); m.use(brass).in(0, 0.165, 0, 0, () => m.ball(0.017, 8)); })); });
  // Borka f kol jiha: 7afa d r-rkham, ma, w tasa
  m.again(both(POOL[0] + 0.05, Q, POOL[1]), () => { const w = 1.72, d = 1.02; m.use(zellige, 9, 0).quad([-w / 2, -0.10, d / 2], [w / 2, -0.10, d / 2], [w / 2, -0.10, -d / 2], [-w / 2, -0.10, -d / 2]); m.use(WHITE); [[0, d / 2 + 0.05, w + 0.2, 0.10], [0, -d / 2 - 0.05, w + 0.2, 0.10]].forEach(([x, z, a, b]) => m.in(x, -0.06, z, 0, () => m.box(a, 0.105, b))); [-1, 1].forEach((s) => m.in(s * (w / 2 + 0.05), -0.06, 0, 0, () => m.box(0.10, 0.105, d))); m.use(water).quad([-w / 2, 0.012, d / 2], [w / 2, 0.012, d / 2], [w / 2, 0.012, -d / 2], [-w / 2, 0.012, -d / 2], [[0, 0], [w, 0], [w, d], [0, d]]); m.use(zellige, 14).star(0.17, 0.085); m.use(WHITE).lathe([[0.050, 0.08], [0.028, 0.12], [0.028, 0.20], [0.050, 0.235], [0.155, 0.285], [0.165, 0.300], [0.150, 0.298]], 20); m.use(water).lathe([[0.150, 0.292], [0.0001, 0.294]], 20); });
  // Riwaq l-lour: 13 khana b swari w fanous f wst kol wa7da
  const B = 0.66, n = 13; m.again([0, ...Array.from({ length: 6 }, (_, i) => [i + 1, -i - 1]).flat()].map((i) => [i * B, Q, QB] as const), () => {
    carved(m, B, 1.00, [{ x: 0, w: 0.46, h: 0.80, back: false }], { deep: 0.08, every: 1, wall: [plaster, 0.15], frame: [-0.29, 0.42, 0.29, 0.86], cell: 6 }); m.use(FRIEZE, 0.085).quad([-B / 2, 0.875, 0.006], [B / 2, 0.875, 0.006], [B / 2, 0.960, 0.006], [-B / 2, 0.960, 0.006]); m.use(brass).quad([-B / 2, 0.862, 0.010], [B / 2, 0.862, 0.010], [B / 2, 0.874, 0.010], [-B / 2, 0.874, 0.010]);
    m.in(-B / 2, 0, 0.012, 0, () => shaft(m, 0.030, 0.42)); m.in(0, 0, -0.62, 0, () => { m.use(zellige, 9).quad([-B / 2, 0, 0], [B / 2, 0, 0], [B / 2, 0.34, 0], [-B / 2, 0.34, 0]); m.use(brass).quad([-B / 2, 0.34, 0.004], [B / 2, 0.34, 0.004], [B / 2, 0.355, 0.004], [-B / 2, 0.355, 0.004]); m.use(plaster, 0.1).quad([-B / 2, 0.355, 0], [B / 2, 0.355, 0], [B / 2, 1.0, 0], [-B / 2, 1.0, 0]); }); m.use(wood).quad([-B / 2, 0.985, -0.62], [B / 2, 0.985, -0.62], [B / 2, 0.985, 0], [-B / 2, 0.985, 0]);
    m.in(0, 0.60, -0.31, 0, () => { m.use(brass).lathe([[0.004, 0.10], [0.004, 0.385]], 5); m.lathe([[0.070, 0.050], [0.012, 0.105]], 8); m.use(glow, 9).lathe([[0.040, -0.070], [0.062, 0.050]], 8); m.use(brass).lathe([[0.004, -0.110], [0.044, -0.068]], 8); });
    m.use(tile); const f = 0.13, e = Math.hypot(0.31 + f, 0.24); m.quad([-B / 2, 0.985, f], [B / 2, 0.985, f], [B / 2, 1.225, -0.31], [-B / 2, 1.225, -0.31], [[0, 0], [B, 0], [B, e], [0, e]]); m.quad([B / 2, 0.985, -0.75], [-B / 2, 0.985, -0.75], [-B / 2, 1.225, -0.31], [B / 2, 1.225, -0.31], [[0, 0], [B, 0], [B, e], [0, e]]); m.use(wood).quad([-B / 2, 0.968, f], [B / 2, 0.968, f], [B / 2, 0.986, f], [-B / 2, 0.986, f]);
  }); void n;
  // Jouj menzeh f l-9nat: 4 9was, 9ermoud khder, w fanous kbir
  m.again(both(3.62, Q, -2.06), () => {
    const A = 0.98; m.use(WHITE).in(0, 0, 0, 0, () => m.box(A + 0.24, 0.07, A + 0.24)); m.in(0, 0.07, 0, 0, () => {
      for (let k = 0; k < 4; k++) m.in(0, 0, 0, (k * Math.PI) / 2, () => { m.in(0, 0, A / 2, 0, () => { carved(m, A, 1.16, [{ x: 0, w: 0.62, h: 0.92, back: false }], { deep: 0.09, every: 1, wall: [plaster, 0.1], frame: [-0.41, 0.46, 0.41, 1.00], cell: 6, green: k % 2 === 1 }); m.use(FRIEZE, 0.10).quad([-A / 2, 1.03, 0.006], [A / 2, 1.03, 0.006], [A / 2, 1.13, 0.006], [-A / 2, 1.13, 0.006]); m.use(brass).quad([-A / 2, 1.012, 0.010], [A / 2, 1.012, 0.010], [A / 2, 1.026, 0.010], [-A / 2, 1.026, 0.010]); }); m.in(A / 2, 0, A / 2, 0, () => shaft(m, 0.048, 1.16)); });
      m.use(tile).in(0, 1.15, 0, 0, () => { m.hip(A + 0.40, A + 0.40, 0.52); m.use(wood).in(0, -0.03, 0, 0, () => m.box(A + 0.38, 0.032, A + 0.38, { top: false })); m.use(brass).in(0, 0.50, 0, 0, () => m.lathe([[0.012, 0], [0.050, 0.05], [0.012, 0.10], [0.034, 0.14], [0.002, 0.26]], 8)); });
      m.in(0, 0.66, 0, 0, () => { m.use(brass).lathe([[0.005, 0.12], [0.005, 0.5]], 5); m.lathe([[0.115, 0.070], [0.016, 0.150]], 8); m.use(glow, 9).lathe([[0.070, -0.110], [0.102, 0.070]], 8); m.use(brass).lathe([[0.004, -0.180], [0.074, -0.108]], 8); });
    });
  });
  // Som3a
  m.in(-1.34, Q - 0.05, -4.35, 0, () => minaret(m), 4.3); m.in(-1.34, Q - 0.5, -4.35, 0, () => m.use(brick).box(1.3, 0.5, 1.3));
  // Dhouj 3la l-ma (kol jiha)
  m.again(both(1.36 + 0.235 + 2 * 0.555 - 0.187, 0, QF), () => { for (let i = 0; i < 4; i++) m.in(0, -0.80, 0.045 + i * 0.09, 0, () => { m.use(zellige, 12).box(0.34, 0.376 - i * 0.10, 0.092, { top: false }); m.in(0, 0.376 - i * 0.10, 0.006, 0, () => m.use(WHITE).box(0.37, 0.024, 0.104)); }); });
  // Fnanes 3la r-rsif
  m.again([...both(1.27, Q, 0.20), ...both(4.22, Q, 0.20), ...both(1.62, Q, -1.50), ...both(3.52, Q, -1.50)], () => lantern(m, 1.35, 10));
  return m;
};
/** Som3a: l-geometrie sghira w m-kebbra 4.3 -> khass-ha ktar d d-di99a. L-ard: 9lil */
export const jnanWeight = (n: readonly [number, number, number], at: readonly [number, number, number]) => (at[2] < -3.62 ? (n[2] < -0.3 ? 0.4 : at[1] < Q ? 0.1 : 2.6) : n[2] < -0.3 ? 0.35 : n[1] > 0.7 ? (at[1] < Q + 0.02 ? 0.42 : 0.7) : n[1] < -0.5 ? 0.3 : at[1] < Q ? 0.6 : 1);
export { stone as STONE, leaf as LEAF, sebka as SEBKA };

/** Nos dyal deffa b 9ews: l-mfasel f x = 0 */
export const leafGeometry = (w: number, h: number, d: number) => { const half = ARCH.horseshoe.pts.filter(([x]) => x <= 0.5001).map(([x, y]) => new Vector2(x * w, (1 - y) * h)); return new ExtrudeGeometry(new Shape([...half, new Vector2(w / 2, h), new Vector2(w / 2, 0)]), { depth: d, bevelEnabled: false, curveSegments: 1 }); };
export const petalGeometry = (lite = false) => new Mason().use(0).lathe([[0.50, 0], [0.545, 0.05], [0.572, 0.13], [0.560, 0.23], [0.500, 0.34], [0.400, 0.44], [0.285, 0.525], [0.165, 0.60], [0.070, 0.665], [0.004, 0.74]], lite ? 4 : 7, { from: -SIDE / 2, to: SIDE / 2 }).build();