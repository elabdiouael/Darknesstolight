// "L-bayt" (3D 7orr): KOLCHI F ESPACE WA7ED. Dar b jouj tab9at: ch-chrajem li kay-t-7ellou HOMA n-nawafil, w t7t kol wa7da mektoub 3adad d rak3at w smiya
// (louha.ts). L-fo9: fajr 2 + 9bel dhuhr 4. T7t: b3d dhuhr 2, maghrib 2, isha 2. 9eddam l-bab jnan f jouj derjat b 8 nabtat 7a9i9iyin (ghers.ts),
// sa9iya kat-khrej mn l-bab w kat-hbet, w jehnnamiya kat-tla3 3la d-dar m3a l-12 rak3a. F 12: l-9obba kat-t-7ell b7al l-werda.
//  - Bla ma t-dewwer walou: kolchi mktoub w kolchi bayn mn l-9eddam; d-dar ghir mayla chwiya bach l-3om9 yban. L-yed kat-dewwer-ha, w kat-rje3 bo7dha
//  - Lamsa (bla jerr) 3la cherjem / lou7a / nebta / bab -> pick() -> React
import { BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Points, Raycaster, Scene, Shape, Vector2, Vector3, Vector4 } from "three";
import { ARCH } from "@/lib/arches";
import { P2, Spring, clamp, damp, ease, mix, newBin, spring } from "../kit";
import { bakeMason, bakeShine, bakedMaterial, liveMaterial } from "../bake";
import { Mason, MAT, SUNLIGHT, masonMaterial } from "../mason";
import type { StageHand, StageMake, StagePiece } from "../stage";
import { hourAt, lightFrom, newShade, nightAt } from "../sunlight";
import { toolbox } from "../today/studio";
import { PLANT_ORDER } from "./faces";
import { ghersGeometry, ghersMaterial, loadGhers } from "./ghers";
import { BOARD, HOUR, LOUHA_F, TAG, Words, makeLouha } from "./louha";
import { DUST_F, DUST_V, SPOT_F, SPOT_V } from "./plants";
import { SIDE, STAR_F, T8, kewkebGeometry } from "./qaida";

export interface BaytData {
  /** 6 rawatib (t-tertib d RAWATIB): 0 mazal, 1 t-sella, 2 we9to daba, 3 mazal ma wsel */ bays: number[]; /** 8 nabtat (PLANT_ORDER), nefs l-7alat */ plants: number[]; count: number; words: Words;
  /** 3lach n-chofo: 0..5 = sala, 10..17 = nebta, 20 = l-bab. `go` kay-tzad b 1 kol merra. zoom: n-9erbou */ aim: number; go: number; zoom: boolean; dir: string;
  /** Ch-chems: angle (0 = d-dohr) w 3louw */ angle: number; alt: number; phase: number; knock: number;
}
/** X, D: nos l-3erd w l-3om9 d d-dar (l-wajiha f z = 0). CW x F = khana. Y1, Y2, YT = l-9i3an d t-tab9at w s-sat7. LOW = j-jnan t-ta7ti */
const X = 1.06, D = 1.0, CW = 0.66, F = 0.68, Y1 = 0.54, Y2 = Y1 + F, YT = Y2 + F, W = 0.205, H = 0.345, WX = 0.145, WY = 0.305, PY = 0.158, YD = YT + 0.24, HINGE = 0.50, DOME = 0.74, ZD = -0.5, LOW = -0.42, FRONT = 0.95, REST = 0.17;
const floorOf = (n: number) => (n < 3 ? Y2 : Y1), colX = (n: number) => ((n % 3) - 1) * CW;
const { plaster, tile, zellige, brass, wood, water, stone, sebka, soil, glow } = MAT;
/** 24 jidar b dow mn ch-chrajem, 25 ard, 26 machrabiya, 27 chellal */
const WALL = 24, FLOOR = 25, LATTICE = 26, FALL = 27;
/** Blassat n-nabat (LTR): x, y, z, kobr */
const SPOT: readonly (readonly [number, number, number, number])[] = [[-0.88, 0.145, 0.33, 0.57], [-0.42, 0.145, 0.33, 0.50], [0.42, 0.145, 0.33, 0.53], [0.88, 0.145, 0.33, 0.50], [-0.76, LOW + 0.02, 0.76, 0.44], [-0.27, LOW + 0.02, 0.77, 0.47], [0.27, LOW + 0.02, 0.76, 0.40], [0.76, LOW + 0.02, 0.76, 0.42]];
const TAGS: readonly (readonly [number, number, number, number])[] = [[-0.88, 0.052, 0.532, 0.45], [-0.42, 0.052, 0.532, 0.45], [0.42, 0.052, 0.532, 0.45], [0.88, 0.052, 0.532, 0.45], [-0.735, -0.535, FRONT + 0.012, 0.47], [-0.245, -0.535, FRONT + 0.012, 0.47], [0.245, -0.535, FRONT + 0.012, 0.47], [0.735, -0.535, FRONT + 0.012, 0.47]];

const lantern = (m: Mason, k: number) => { m.use(stone).box(0.10 * k, 0.12 * k, 0.10 * k); m.in(0, 0.12 * k, 0, 0, () => { m.use(glow, 11).box(0.075 * k, 0.13 * k, 0.075 * k, { ao: 1 }); m.use(brass); [-1, 1].forEach((x) => [-1, 1].forEach((z) => m.in(x * 0.04 * k, 0, z * 0.04 * k, 0, () => m.box(0.012 * k, 0.13 * k, 0.012 * k, { ao: 1 })))); m.in(0, 0.13 * k, 0, 0, () => { m.hip(0.13 * k, 0.13 * k, 0.09 * k); m.in(0, 0.08 * k, 0, 0, () => m.ball(0.014 * k, 6)); }); }); };
/** Mouchour 3la chkel 7orr (x, z): jnab mn y0 l y1, w sat7 */
const prism = (m: Mason, out: readonly P2[], y0: number, y1: number, k = 1) => out.forEach(([x0, z0], i) => { const [x1, z1] = out[(i + 1) % out.length]; m.quad([x0, y0, z0], [x1, y0, z1], [x1 * k, y1, z1 * k], [x0 * k, y1, z0 * k], undefined, [0.62, 1]); });
const slab = (m: Mason, out: readonly P2[], y: number) => { m.down(0, y, 0, 0, 1, -Math.PI / 2); m.plate(out.map(([x, z]) => [x, -z])); m.up(); };
/** S9ifa d 9ermoud dayra b d-dar */
const awning = (m: Mason, y: number, out: number, drop: number) => {
  const a = X + 0.015, o = a + out, z0 = -D - 0.015, z1 = 0.015, e = z1 + out, b = z0 - out, l = Math.hypot(out, drop), y0 = y - drop, T = (q: [number, number, number][], u0: number, u1: number) => m.quad(q[0], q[1], q[2], q[3], [[u0, 0], [u1, 0], [u1 - out, l], [u0 + out, l]]);
  m.use(tile); T([[-o, y0, e], [o, y0, e], [a, y, z1], [-a, y, z1]], -o, o); T([[o, y0, e], [o, y0, b], [a, y, z0], [a, y, z1]], b, e); T([[-o, y0, b], [-o, y0, e], [-a, y, z1], [-a, y, z0]], b, e); T([[o, y0, b], [-o, y0, b], [-a, y, z0], [a, y, z0]], -o, o);
  m.use(wood); prism(m, [[-o, e], [o, e], [o, b], [-o, b]], y0 - 0.016, y0); m.use(wood).quad([-o, y0 - 0.016, z1], [o, y0 - 0.016, z1], [o, y0 - 0.016, e], [-o, y0 - 0.016, e]); m.use(brass); prism(m, [[-o - 0.004, e + 0.004], [o + 0.004, e + 0.004], [o + 0.004, b - 0.004], [-o - 0.004, b - 0.004]], y0 - 0.004, y0 + 0.006);
};

const baytGeometry = (lite: boolean) => {
  const m = new Mason(), ev = lite ? 5 : 3, up: P2[] = [[-1.13, 0.52], [1.13, 0.52], [1.13, -1.10], [-1.13, -1.10]], base: P2[] = [[-1.0, FRONT], [1.0, FRONT], [1.13, 0.70], [1.13, -1.10], [-1.13, -1.10], [-1.13, 0.70]], G = 1.012;
  // ---- L-9a3ida: jouj derjat, 7zam d zellige, 7afat d n7as
  m.use(FLOOR); slab(m, up, 0); m.use(stone, 0.8); prism(m, up, LOW, 0); m.use(brass).quad([-1.13, -0.135, 0.526], [1.13, -0.135, 0.526], [1.13, -0.125, 0.526], [-1.13, -0.125, 0.526]); m.use(zellige, 9).quad([-1.13, LOW, 0.524], [1.13, LOW, 0.524], [1.13, -0.135, 0.524], [-1.13, -0.135, 0.524]); m.use(soil); slab(m, base, LOW); m.use(plaster, 0.55); prism(m, base, -0.655, LOW); m.use(zellige, 11); prism(m, base.map(([x, z]) => [x * 1.004, z * 1.004]), -0.645, LOW - 0.02); m.use(brass); prism(m, base.map(([x, z]) => [x * G, z * G]), LOW - 0.014, LOW + 0.012); slab(m, base.map(([x, z]) => [x * G, z * G]), LOW - 0.001);
  m.use(brass); prism(m, base.map(([x, z]) => [x * 1.018, z * 1.018]), -0.685, -0.650); m.use(sebka, 9, 1); prism(m, base.map(([x, z]) => [x * 0.95, z * 0.95]), -0.755, -0.685); m.use(brass); prism(m, base.map(([x, z]) => [x * 0.965, z * 0.965]), -0.772, -0.752);
  // 7yad l-3alyin (jouj jnab d t-tri9) w 7afathom
  [-1, 1].forEach((s) => { const c = s * 0.655, w = 0.95; m.in(c, 0, 0.335, 0, () => { m.use(stone, 0.95).box(w, 0.150, 0.37, { top: false }); m.use(soil); m.quad([-w / 2, 0.140, 0.185], [w / 2, 0.140, 0.185], [w / 2, 0.140, -0.185], [-w / 2, 0.140, -0.185]); m.use(stone, 1); [[0, 0.177, w, 0.022], [0, -0.177, w, 0.022]].forEach(([x, z, a, d]) => m.in(x, 0.138, z, 0, () => m.box(a, 0.020, d))); [-1, 1].forEach((e) => m.in(e * (w / 2 - 0.011), 0.138, 0, 0, () => m.box(0.022, 0.020, 0.37))); }); });
  // Sa9iya: mn l-bab l t-ta7t
  m.use(brass); [-1, 1].forEach((s) => m.in(s * 0.056, 0, 0.345, 0, () => m.box(0.012, 0.016, 0.35))); m.use(water).quad([-0.05, 0.010, 0.52], [0.05, 0.010, 0.52], [0.05, 0.010, 0.17], [-0.05, 0.010, 0.17], [[0, 0], [0.1, 0], [0.1, 0.35], [0, 0.35]]); m.use(FALL).quad([-0.055, LOW, 0.534], [0.055, LOW, 0.534], [0.050, 0.010, 0.524], [-0.050, 0.010, 0.524], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  m.in(0, LOW, 0.58, 0, () => { m.use(stone).box(0.17, 0.035, 0.14); m.use(water).quad([-0.068, 0.037, 0.055], [0.068, 0.037, 0.055], [0.068, 0.037, -0.055], [-0.068, 0.037, -0.055], [[0, 0], [0.14, 0], [0.14, 0.11], [0, 0.11]]); });
  [-1, 1].forEach((s) => m.in(s * 0.125, 0, 0.475, 0, () => lantern(m, 0.62)));
  // ---- Tab9a ta7tia: 9was m-dwiyin, w l-bab b riwaq sghir
  m.arcade(2 * X, Y1, [-0.86, -0.48, 0.48, 0.86].map((x, i) => ({ x, w: 0.26, h: 0.40, lit: i + 1 })), { deep: 0.07, every: ev, wall: [WALL, 9, 0.35] });
  m.use(brass).quad([-X, 0.452, 0.006], [X, 0.452, 0.006], [X, 0.462, 0.006], [-X, 0.462, 0.006]);
  m.in(0, 0, 0.15, 0, () => { const pw = 0.42, ph = 0.47; m.arcade(pw, ph, [{ x: 0, w: 0.27, h: 0.39, y: 0.02, back: false }], { deep: 0.13, every: lite ? 3 : 2, wall: [WALL, 9, 0.1] }); m.in(0, 0, -0.075, 0, () => m.use(plaster, 0.2).box(pw, ph, 0.15, { faces: "lr" })); m.use(brass); [[-0.205, 0, 0.009, ph], [0.196, 0, 0.009, ph], [-0.205, 0.435, 0.41, 0.009]].forEach(([x, y, w, h]) => m.quad([x, y, 0.006], [x + w, y, 0.006], [x + w, y + h, 0.006], [x, y + h, 0.006])); m.use(stone, 0.8).in(0, 0, 0.02, 0, () => m.box(0.34, 0.022, 0.05)); });
  // ---- Jouj tab9at: 6 khanat f l-wajiha
  for (let n = 0; n < 6; n++) m.in(colX(n), floorOf(n), 0, 0, () => {
    m.arcade(CW, F, [-1, 1].map((s) => ({ x: s * WX, w: W, h: H, y: WY, back: false })), { deep: 0.12, every: ev, wall: [WALL, n, 0.05] });
    const fr = (x: number, q: number, w: number, h: number, z = 0.004) => m.quad([x, q, z], [x + w, q, z], [x + w, q + h, z], [x, q + h, z]); m.use(zellige, 17); fr(-0.286, 0.285, 0.034, 0.385); fr(0.252, 0.285, 0.034, 0.385); fr(-0.017, 0.285, 0.034, 0.385); fr(-0.286, 0.285, 0.572, 0.018); m.use(brass); fr(-0.293, 0.285, 0.007, 0.385, 0.007); fr(0.286, 0.285, 0.007, 0.385, 0.007);
  });
  [-1, 1].forEach((s) => { m.in(s * (1.5 * CW + (X - 1.5 * CW) / 2), Y1, 0, 0, () => m.use(WALL, 9, 0.05).quad([-(X - 1.5 * CW) / 2, 0, 0], [(X - 1.5 * CW) / 2, 0, 0], [(X - 1.5 * CW) / 2, 2 * F, 0], [-(X - 1.5 * CW) / 2, 2 * F, 0])); });
  [Y1 + 0.004, Y2 - 0.004].forEach((y, i) => { m.use(sebka, 12); m.quad([-X, y, 0.010], [X, y, 0.010], [X, y + 0.030, 0.010], [-X, y + 0.030, 0.010]); m.use(brass); if (i) m.quad([-X, y - 0.006, 0.014], [X, y - 0.006, 0.014], [X, y + 0.004, 0.014], [-X, y + 0.004, 0.014]); });
  // Jnab w l-mora: 9was m-dwiyin w machrabiya
  ([[X, -D / 2, Math.PI / 2, D], [-X, -D / 2, -Math.PI / 2, D], [0, -D, Math.PI, 2 * X]] as const).forEach(([x, z, r, w], k) => m.in(x, 0, z, r, () => {
    const n = k === 2 ? 4 : 2, at = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (w / n)); m.arcade(w, Y1, at.map((a) => ({ x: a, w: 0.27, h: 0.40, lit: 5 })), { deep: 0.06, every: ev + 1, wall: [WALL, 9, 0.35] });
    m.in(0, Y1, 0, 0, () => m.arcade(w, F, at.map((a) => ({ x: a, w: 0.24, h: 0.42, y: 0.14, lit: 12 })), { deep: 0.06, every: ev + 1, wall: [WALL, 9, 0.1] }));
    if (k === 2) m.in(0, Y2, 0, 0, () => m.arcade(w, F, at.map((a) => ({ x: a, w: 0.24, h: 0.42, y: 0.14, lit: 6 })), { deep: 0.06, every: ev + 1, wall: [WALL, 9, 0.1] }));
    else { m.use(WALL, 9, 0.05); m.in(0, Y2, 0, 0, () => { m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, F, 0], [-w / 2, F, 0]); m.in(0, 0.12, 0.075, 0, () => { m.use(wood).box(0.52, 0.03, 0.17); m.in(0, 0.03, 0, 0, () => { m.use(LATTICE).box(0.48, 0.34, 0.15); m.use(wood); [-1, 1].forEach((e) => m.in(e * 0.24, 0, 0.075, 0, () => m.box(0.022, 0.34, 0.022, { ao: 1 }))); m.in(0, 0.34, 0, 0, () => { m.use(wood).box(0.53, 0.025, 0.18); m.in(0, 0.025, 0, 0, () => m.use(tile).hip(0.57, 0.23, 0.09, 0.36)); }); }); m.use(wood); [-0.18, 0.18].forEach((e) => m.in(e, -0.08, -0.035, 0, () => m.box(0.03, 0.085, 0.08))); }); }); }
  }));
  // Swari f l-9nat
  [-1, 1].forEach((s) => [0, -D].forEach((z) => m.in(s * X, 0, z, 0, () => { m.use(plaster, 0.12).lathe([[0.085, 0], [0.070, 0.05], [0.066, YT + 0.10]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 }); m.use(brass); [Y1, Y2, YT + 0.10].forEach((y) => m.lathe([[0.070, y - 0.010], [0.078, y], [0.070, y + 0.010]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 })); m.in(0, YT + 0.11, 0, 0, () => { m.use(tile).lathe([[0.110, 0], [0.004, 0.15]], 8, { from: SIDE / 2, to: Math.PI * 2 + SIDE / 2 }); m.use(brass).in(0, 0.14, 0, 0, () => m.ball(0.016, 6)); }); })));
  awning(m, Y1 + 0.005, 0.095, 0.055); awning(m, YT + 0.075, 0.115, 0.070);
  // ---- Sat7: chrarif, w ras l-bni d l-9obba
  const roof: P2[] = [[-X, 0], [X, 0], [X, -D], [-X, -D]]; m.use(plaster, 0.1); prism(m, roof, YT - 0.01, YT + 0.12); m.use(FLOOR, 1); slab(m, roof, YT + 0.085); m.in(0, YT + 0.12, -0.022, 0, () => m.use(plaster, 0.1).merlons(1.96, 0.078, 13)); m.in(0, YT + 0.12, -D + 0.022, 0, () => m.merlons(1.96, 0.078, 13)); [-1, 1].forEach((s) => m.in(s * (X - 0.022), YT + 0.12, -D / 2, Math.PI / 2, () => m.merlons(D - 0.12, 0.078, 6)));
  const dr = HINGE * DOME, ring = (a: number): P2[] => Array.from({ length: 8 }, (_, i) => { const g = (i + 0.5) * SIDE, r = a / Math.cos(SIDE / 2); return [Math.sin(g) * r, Math.cos(g) * r + ZD]; }), oct = (a0: number, y0: number, a1: number, y1: number) => { const p = ring(a0), q = ring(a1); p.forEach(([x0, z0], i) => { const j = (i + 1) % 8; m.quad([x0, y0, z0], [p[j][0], y0, p[j][1]], [q[j][0], y1, q[j][1]], [q[i][0], y1, q[i][1]], [[-T8 * a0, 0], [T8 * a0, 0], [T8 * a1, y1 - y0], [-T8 * a1, y1 - y0]]); }); };
  m.use(zellige, 13); oct(dr + 0.065, YT + 0.08, dr + 0.055, YD - 0.02); m.use(brass); oct(dr + 0.078, YD - 0.035, dr + 0.078, YD - 0.005); m.use(FLOOR, 1); slab(m, ring(dr + 0.07), YD - 0.012);
  return m.sortFront((_, y, z) => z + y * 0.2);
};
/** Nos dyal deffa b 9ews: l-mfasel f x = 0 */
const leafGeometry = (w: number, h: number, d: number) => { const half = ARCH.horseshoe.pts.filter(([x]) => x <= 0.5001).map(([x, y]) => new Vector2(x * w, (1 - y) * h)); return new ExtrudeGeometry(new Shape([...half, new Vector2(w / 2, h), new Vector2(w / 2, 0)]), { depth: d, bevelEnabled: false, curveSegments: 1 }); };
const petalGeometry = (lite: boolean) => new Mason().use(0).lathe([[0.50, 0], [0.545, 0.05], [0.572, 0.13], [0.560, 0.23], [0.500, 0.34], [0.400, 0.44], [0.285, 0.525], [0.165, 0.60], [0.070, 0.665], [0.004, 0.74]], lite ? 4 : 7, { from: -SIDE / 2, to: SIDE / 2 }).build();


const TEXT_V = "uniform float uBuild; varying vec3 vP, vN, vO; varying vec2 vUv; void main() { vUv = uv; vO = position; vec3 p = position; p.y = min(p.y, max(uBuild, -0.8)); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }";
/** L-bni kay-tla3 mn l-ard: li fo9 uBuild ma7tout 3lih (bla `discard`: l-GPU kay-b9a y-t-jnneb li mkhebbi) */
const RISE = "p.y = min(p.y, max(uBuild, -0.8));", RISE_V = `attribute vec4 aM; uniform float uBuild; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM; void main() { vM = aM; vUv = uv; vec3 p = position; ${RISE} vO = position; vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const EDGE = "if (uBuild < 2.9) { float d_ = max(uBuild - vO.y, 0.0); e += vec3(1.0, 0.72, 0.30) * exp(-d_ * 26.0) * 2.2; }";
/** Chellal f tilifoun */
const FALL_L = "else { float y = p.y, s = 0.5 + 0.25 * sin(p.x * 23.0 + sin(y * 9.0 + uTime * 5.0)) + 0.25 * sin(p.x * 41.0 + y * 5.0 + uTime * 9.0), foam = smoothstep(0.16, 0.0, y); c = mix(vec3(0.02, 0.16, 0.14), vec3(0.55, 0.78, 0.70), smoothstep(0.42, 0.80, s) + foam * 0.7) * (vDay + vAmb * 1.35); }";
/** L-modda matboukha (bake.ts), hna ghir d-dow li kay-t-beddel */
const GLOW = /* glsl */ `
  if (id > 23.5) {
    if (id < 24.5) { if (vM.y < 5.5) { vec2 a = vec2(abs(vUv.x) - WX_, vUv.y - WY_); float q = 1.0 / (1.0 + dot(a, a) * 14.0); q *= q; e += col * vec3(1.0, 0.52, 0.17) * uBay[int(vM.y + 0.5)] * q * q * 1.15; } if (uNight > 0.01) e += col * vec3(1.0, 0.50, 0.17) * uNight * (0.45 / (1.0 + max(vO.y, 0.0) * 4.6) + 0.07); }
    else if (id < 25.5) { vec2 q = vO.xz; if (vM.y > 0.5) e = vec3(1.0, 0.58, 0.20) * (0.05 + 0.75 * uAmtDoor) * exp(-length(q - vec2(0.0, ZD_)) * 3.2); else e = col * vec3(1.0, 0.56, 0.20) * uBay[8] * exp(-q.x * q.x * 9.0 - max(q.y - 0.12, 0.0) * 2.6) * 1.7; }
    else e = smoothstep(0.075, 0.03, col.r) * vec3(1.0, 0.54, 0.18) * (0.15 + 1.1 * uBay[9]);
  }
  ${EDGE}`.replace("WX_", WX.toFixed(3)).replace("WY_", (WY + 0.16).toFixed(3)).replace("ZD_", `(${ZD.toFixed(2)})`);
const HEAD = "uniform float uBay[10], uBuild, uAmtDoor;";
const EXTRA = /* glsl */ `
else if (id > 23.5 && id < 24.5) { float g = vnoise(p * 34.0) * 0.6 + vnoise(p * 90.0) * 0.4; col = mix(uPlaster, uPlasterB, clamp(vM.z + 0.30 * smoothstep(0.35, 0.0, p.y), 0.0, 1.0)) * (0.90 + 0.16 * g); spec = 0.05; if (vM.y < 5.5) { vec2 a = vec2(abs(p.x) - ${WX.toFixed(3)}, p.y - ${(WY + 0.16).toFixed(3)}); e += col * vec3(1.0, 0.52, 0.17) * uBay[int(vM.y + 0.5)] * exp(-dot(a, a) * 18.0) * 1.15; } e += col * vec3(1.0, 0.50, 0.17) * uNight * (exp(-vO.y * 3.0) * 0.45 + 0.09); }
else if (id > 24.5 && id < 25.5) { vec2 q = vO.xz; vec4 z = zellige(p * 7.0); float w = aa * 7.0, line = (1.0 - smoothstep(0.024, 0.024 + w * 1.4, z.x)) * smoothstep(1.1, 0.35, w), r = hash21(z.zw + 1.7); col = mix(mix(vec3(0.46, 0.41, 0.28), vec3(0.012, 0.165, 0.112), smoothstep(0.1, 0.6, z.y)) * (0.80 + 0.35 * r), vec3(0.70, 0.50, 0.20), line * 0.85); spec = 0.4;
  if (vM.y > 0.5) e = vec3(1.0, 0.58, 0.20) * (0.05 + 0.75 * uAmtDoor) * exp(-length(q - vec2(0.0, ${ZD.toFixed(2)})) * 3.2); else e = col * vec3(1.0, 0.56, 0.20) * uBay[8] * exp(-q.x * q.x * 9.0) * exp(-max(q.y - 0.12, 0.0) * 2.6) * 1.7; }
else if (id > 25.5 && id < 26.5) { vec2 d = vec2(p.x + p.y, p.x - p.y) * 15.0, f = abs(fract(d) - 0.5); float w = (fwidth(d.x) + fwidth(d.y)) * 0.7, net = smoothstep(0.20, 0.20 + w, max(f.x, f.y)); col = mix(vec3(0.02, 0.014, 0.008), vec3(0.23, 0.115, 0.042), net); e = (1.0 - net) * vec3(1.0, 0.54, 0.18) * (0.15 + 1.1 * uBay[9]); }
else if (id > 26.5) { float s = vnoise(vec2(p.x * 11.0, p.y * 3.2 + uTime * 2.6)) * 0.6 + vnoise(vec2(p.x * 26.0, p.y * 7.0 + uTime * 4.4)) * 0.4, foam = smoothstep(0.16, 0.0, p.y); col = mix(vec3(0.02, 0.16, 0.14), vec3(0.55, 0.78, 0.70), smoothstep(0.42, 0.75, s) + foam * 0.7); spec = 0.8; e = col * mix(uFloor, uSky, 0.7) * 0.35; }`;
const LEAF_V = "attribute vec2 aOn; uniform float uBuild; varying vec3 vP, vN, vO; varying vec2 vOn, vUv; void main() { vOn = aOn; vUv = uv; vO = position; vec4 p = instanceMatrix * vec4(position, 1.0); p.y = min(p.y, max(uBuild, -0.8)); vec4 w = modelMatrix * p; vP = w.xyz; vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }";
const LEAF_F = (door: boolean) => /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vOn;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec2 p = vO.xy; float aa = fwidth(p.x) + fwidth(p.y), g = 0.0, net = 0.0; vec3 c;
  ${door ? "vec4 z = zellige(p * 11.0); float line = 1.0 - smoothstep(0.04, 0.04 + aa * 16.0, z.x); c = mix(vec3(0.020, 0.200, 0.135), vec3(0.034, 0.300, 0.200), z.y); g = line * 0.9;" : "vec2 d = vec2(p.x + p.y, p.x - p.y) * 27.0, f = abs(fract(d) - 0.5); net = smoothstep(0.24, 0.24 + aa * 26.0, max(f.x, f.y)); c = mix(vec3(0.012, 0.080, 0.055), vec3(0.030, 0.230, 0.150), net); g = smoothstep(0.012, 0.006, p.x) * 0.8;"}
  float sh = shaded(vP, N); vec3 L = daylight(N, sh, 0.85), col = c * L * 1.25; col = mix(col, env(reflect(-V, N), 0.5) * BRASS * (0.35 + 0.6 * L.g), g); col += c * vec3(1.0, 0.62, 0.25) * vOn.x * 4.0 * (0.4 + 0.6 * abs(N.x)) + ${door ? "0.0" : "(1.0 - net) * vec3(1.0, 0.56, 0.18) * vOn.y * 0.9"}; gl_FragColor = vec4(ton(col), 1.0);
}`;
/** Dakhel l-bit: fanous m3elle9. aOn.y = 1: l-bab (kay-ban mno r-riad) */
const ROOM_F = /* glsl */ `
varying vec2 vUv, vOn; uniform float uTime;
void main() {
  vec2 p = vUv - vec2(0.5, 0.0); vec3 c;
  if (vOn.y < 0.5) { p.y *= 1.5; float on = vOn.x, d = length(p - vec2(0.0, 0.74)), k = smoothstep(0.085, 0.070, max(abs(p.x) * 1.15 + abs(p.y - 0.74) * 0.42, abs(p.y - 0.74) * 0.62)), rod = smoothstep(0.012, 0.006, abs(p.x)) * step(0.80, p.y); vec3 wall = mix(vec3(1.0, 0.56, 0.17), vec3(0.80, 0.34, 0.07), smoothstep(0.1, 0.75, d)); c = wall * (0.45 + 2.1 * exp(-d * d * 5.0)); c = mix(c, vec3(1.0, 0.86, 0.55) * 2.8, k); c = mix(c, vec3(0.20, 0.08, 0.01), rod); c *= on * (0.94 + 0.06 * sin(uTime * 3.1 + vUv.x)); c += vec3(0.010, 0.022, 0.016); }
  else { float on = vOn.x; p.y *= 2.0; vec3 s = mix(vec3(1.0, 0.66, 0.26), vec3(0.72, 0.52, 0.20), smoothstep(0.4, 2.0, p.y)) * (0.8 + 1.4 * exp(-length(p - vec2(0.0, 0.6)) * 2.0)); float tree = 1e3; for (int i = 0; i < 2; i++) tree = min(tree, abs(p.x - (i == 0 ? -0.30 : 0.30)) - 0.10 * smoothstep(1.25, 0.35, p.y)); c = mix(s, vec3(0.030, 0.190, 0.095), smoothstep(0.02, -0.02, min(tree, p.y - 0.34 - 0.06 * vnoise(vec2(p.x * 9.0, 1.0))))); c = mix(c, vec3(1.0, 0.84, 0.52), smoothstep(0.02, -0.02, abs(p.x) - 0.05 - (0.40 - p.y) * 0.5) * step(p.y, 0.40)); c = c * on + vec3(0.008, 0.020, 0.014); }
  gl_FragColor = vec4(ton(c), 1.0);
}`;
/** War9a d l-9obba: barra 9ermoud khder b 7afat d n7as, dakhel zellige d dhab b d-dow d l-kewkeb. aOn.x = ch7al m7loula */
const PETAL_F = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv, vOn; uniform float uTime;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); bool in_ = dot(N, V) < 0.0; if (in_) N = -N; float a = atan(vO.x, vO.z), aa = fwidth(a) * 1.3, rib = smoothstep(0.345 - aa, 0.355, abs(a)), y = vUv.y; vec3 c, e = vec3(0.0); float m = rib;
  if (!in_) { float rows = y * 21.0, row = floor(rows); vec2 q = vec2(fract(a * 7.6394 + 0.5 * mod(row, 2.0)) - 0.5, fract(rows)); float r = hash21(vec2(floor(a * 7.6394 + 0.5 * mod(row, 2.0)), row)), sc = 1.0 - smoothstep(0.30, 0.62, length(q * vec2(1.1, 0.8))); c = mix(vec3(0.010, 0.150, 0.098), vec3(0.030, 0.345, 0.215), 0.45 * r + 0.55 * sc) * (0.62 + 0.55 * q.y); m = max(m, smoothstep(0.018, 0.010, abs(y - 0.05))); }
  else { vec4 z = zellige(vec2(a * 7.0, y * 10.0)); float line = 1.0 - smoothstep(0.03, 0.06 + fwidth(y) * 9.0, z.x); c = mix(vec3(0.60, 0.40, 0.14), vec3(0.030, 0.260, 0.170), z.y); m = max(m, line * 0.9); e = c * vec3(1.0, 0.70, 0.32) * vOn.x * 0.95 + vec3(1.0, 0.60, 0.20) * vOn.x * exp(-y * 4.5) * 0.42; }
  float sh = in_ ? 0.6 : shaded(vP, N); vec3 L = daylight(N, sh, 0.95), H_ = normalize(uSun + V), col = c * L + uSunCol * sh * pow(max(dot(N, H_), 0.0), 40.0) * 0.45; col = mix(col, env(reflect(-V, N), 0.6) * BRASS * (0.45 + 0.6 * L.g) + e * 0.4, m); gl_FragColor = vec4(ton(col + e), 1.0);
}`;
const BEAM_F = "varying vec2 vUv; uniform float uE, uTime; void main() { float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y, w = mix(0.16, 0.95, y); float a = smoothstep(w, w * 0.1, x) * (1.0 - y) * (1.0 - y) * 1.3 * smoothstep(0.0, 0.05, y) * (0.8 + 0.2 * sin(x * 26.0 + uTime * 0.7)); gl_FragColor = vec4(vec3(1.0, 0.74, 0.34) * a * uE, 0.0); }";
const DISC_F = "varying vec2 vUv; uniform float uNight, uPhase; void main() { vec2 q = (vUv - 0.5) * 6.0; float r = length(q), on = smoothstep(1.04, 0.97, r), t = uPhase * 6.2831853; vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r))), L = normalize(vec3(sin(t), 0.12, -cos(t))); float cr = vnoise(q * 2.1 + 3.0) * 0.6 + vnoise(q * 4.6 + 7.0) * 0.4, l = smoothstep(-0.05, 0.25, dot(n, L)); vec3 moon = mix(vec3(0.62, 0.55, 0.36), vec3(1.1, 0.98, 0.72), smoothstep(0.3, 0.65, cr)) * l + vec3(0.012, 0.050, 0.036), sun = vec3(1.4, 1.05, 0.55) * (0.8 + 0.3 * n.z), c = mix(sun, moon, uNight); float g = exp(-max(r - 1.0, 0.0) * mix(1.9, 2.6, uNight)) * smoothstep(3.0, 1.4, r) * (1.0 - on); gl_FragColor = vec4(ton(c) * on + mix(vec3(1.0, 0.66, 0.26) * 0.75, vec3(0.70, 0.80, 0.55) * 0.28, uNight) * g, on); }";
const MOTE_V = "attribute vec4 aR; uniform float uTime, uPt, uAmt; varying float vA; void main() { float t = uTime * (0.05 + 0.05 * aR.w) + aR.x * 6.2831853, r = 0.9 + 1.1 * aR.y; vec3 p = vec3(sin(t) * r, 0.15 + aR.z * 2.6 + 0.12 * sin(uTime * 0.7 + aR.x * 30.0), cos(t) * r); vA = (0.35 + 0.65 * sin(uTime * (0.8 + aR.w) + aR.x * 40.0)) * uAmt; vec4 w = modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = uPt * (0.5 + aR.w); }";
const MOTE_F = "varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.80, 0.42) * max(vA, 0.0) * (smoothstep(0.5, 0.0, d) * 0.4 + smoothstep(0.16, 0.05, d)), 0.0); }";

export const makeBayt: StageMake<BaytData> = (env): StagePiece<BaytData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new PerspectiveCamera(24, 1, 0.5, 60), root = new Group(), lite = env.lite, V3 = (x = 0, y = 0, z = 0) => ({ value: new Vector3(x, y, z) }); scene.add(root);
  const G = { uTime: T.time, uSunCol: V3(), uSky: V3(), uFloor: V3(), uNight: { value: 0 }, uScale: { value: 1.7 }, uLit: { value: new Array<number>(16).fill(0) }, uBay: { value: new Array<number>(10).fill(0) }, uBuild: { value: -2 }, uAmtDoor: { value: 0 }, uPlaster: V3(0.90, 0.80, 0.62), uPlasterB: V3(0.68, 0.51, 0.32), uSway: { value: 1 }, uGust: { value: 0 }, uAt: { value: Array.from({ length: 10 }, () => new Vector4(0, 0, 0, 1)) }, uGrow: { value: Array.from({ length: 10 }, () => new Vector3()) }, uLamp: { value: [new Vector4(), new Vector4()] }, uTex: { value: null as unknown }, uText: { value: null as unknown }, uE: { value: 0 }, uPhase: { value: 0 }, uPt: { value: 5 }, uAmt: { value: 0 } };
  const m = baytGeometry(lite), geo = bin.keep(m.build()), shade = bin.keep(newShade(env.renderer, [{ geo, like: root }], lite ? 768 : 1536)), U = { ...G, ...shade.uniforms, uBake: { value: null as unknown }, uShine: { value: null as unknown } }, add = <M extends Mesh>(m: M, to: Group | Scene = root, order = 0) => { m.frustumCulled = false; m.renderOrder = order; to.add(m); return m; };
  // Di99a d t-tsswira: l-wajiha kamla, j-jnab nos, w l-mora 9lil
  const most = env.renderer.capabilities.maxTextureSize, b = bin.keep(bakeMason(env.renderer, m, geo, { size: most >= 8192 && !lite ? 4096 : most >= 2048 ? 2048 : 1024, uniforms: U, head: HEAD, extra: EXTRA, live: [FALL], weight: (n, at) => (n[1] < -0.5 ? 0.16 : n[2] < -0.3 ? 0.30 : n[2] > 0.5 || at[2] > 0.1 ? 1 : 0.42) })), shine = lite ? bin.keep(bakeShine(env.renderer)) : null; bin.keep(b.geo); bin.keep(b.live); U.uBake = b.uniform; if (shine) U.uShine = shine.uniform;
  add(new Mesh(b.geo, bin.keep(bakedMaterial(U, { fine: !lite, head: "uniform float uBay[10], uBuild, uAmtDoor, uNight;", glow: GLOW, vertHead: "uniform float uBuild;", vert: RISE }))));
  add(new Mesh(b.live, bin.keep(lite ? liveMaterial(U, { vertHead: "uniform float uBuild;", vert: RISE, head: "uniform float uBuild;", post: EDGE, extra: FALL_L }) : masonMaterial(U, { fine: true, head: HEAD, extra: EXTRA, vert: RISE_V, post: EDGE }))));
  const lit2 = (f: string, vert = LEAF_V) => T.mat(SUNLIGHT + f, U, { vert, side: DoubleSide });
  // L-lou7at (ktaba) w l-ghers
  const louha = bin.keep(makeLouha()), text = add(new Mesh(louha.geo, T.mat(SUNLIGHT + LOUHA_F, U, { vert: TEXT_V }))); G.uText.value = louha.tex;
  const grass: [number, number, number][] = []; { let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, n = lite ? 78 : 150; for (let i = 0; i < n; i++) { if (i % 2) { const side = i % 4 === 1 ? 1 : -1; grass.push([side * (0.21 + 0.88 * r()), 0.140, 0.19 + 0.29 * r()]); } else { const x = (r() * 2 - 1) * 1.0, z = 0.57 + 0.34 * r(); if (Math.abs(x) > 0.10 || z > 0.68) grass.push([x, LOW, z]); } } }
  const gl = env.renderer.getContext(), cover = (gl.getParameter(gl.SAMPLES) as number) > 0, plants = add(new Mesh(bin.keep(ghersGeometry(lite, { grass, vine: [[[1.10, 0.14, 0.10], [1.10, 0.42, 0.12], [1.13, 0.62, 0.10], [1.085, 0.95, 0.075], [1.10, 1.28, 0.075], [1.075, 1.62, 0.075], [1.12, 1.90, 0.13], [0.98, 2.03, 0.12], [0.74, 2.05, 0.09]], [[-1.10, 0.14, 0.10], [-1.09, 0.44, 0.12], [-1.13, 0.64, 0.10], [-1.09, 0.95, 0.075], [-1.10, 1.22, 0.075]]] })), bin.keep(ghersMaterial(U, { cover, lite })))); plants.visible = false;
  let leavesOn = false; const stop = loadGhers(lite, (t) => { G.uTex.value = bin.keep(t); leavesOn = true; env.wake(1.5); });
  const inst = (g: BufferGeometry, f: string, n: number) => { const on = new InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute("aOn", on); const mesh = add(bin.keep(new InstancedMesh(bin.keep(g), lit2(f), n))); return { mesh, on }; };
  const leaves = inst(leafGeometry(W, H, 0.010), LEAF_F(false), 24), doors = inst(leafGeometry(0.27, 0.39, 0.014), LEAF_F(true), 2), petals = inst(petalGeometry(lite), PETAL_F, 8), room = new PlaneGeometry(1, 1); room.translate(0, 0.5, 0); const rooms = inst(room, ROOM_F, 13);
  const star = add(new Mesh(bin.keep(kewkebGeometry()), T.mat(STAR_F, { uE: G.uE }, { ...T.two })));
  const flat = bin.keep(new PlaneGeometry(1, 1)); flat.rotateX(-Math.PI / 2); const spotA = new InstancedBufferAttribute(new Float32Array(16), 2); flat.setAttribute("aS", spotA); const spots = add(bin.keep(new InstancedMesh(flat, T.mat(SPOT_F, {}, { vert: SPOT_V, ...T.soft }), 8)), root, 1);
  const pts = (n: number, vert: string, frag: string, u: Record<string, { value: unknown }>) => { const g = bin.keep(new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aR", new BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4)); const p = new Points(g, T.mat(frag, u, { vert, ...T.soft })); p.frustumCulled = false; p.renderOrder = 9; root.add(p); return p; };
  const uBurst = { value: new Vector4() }, uAge = { value: 9 }; pts(lite ? 22 : 46, MOTE_V, MOTE_F, { uPt: G.uPt, uAmt: G.uAmt }); pts(lite ? 34 : 70, DUST_V, DUST_F, { uBurst, uAge, uPt: G.uPt });
  const board = (f: string, order: number, u: Record<string, { value: unknown }>, o: object = {}) => add(new Mesh(bin.keep(new PlaneGeometry(1, 1)), T.mat(f, u, { ...T.soft, ...o })), scene, order);
  const disc = board(DISC_F, -9, { uNight: G.uNight, uPhase: G.uPhase }), beam = board(BEAM_F, 8, { uE: G.uE });

  // N9at l-berraniya d l-maquette: l-camera kat-b3ed 3la 9edd l-7aja mli kat-dour, bach hta 9ent ma y-t9te3
  const hull: number[] = [0, 2.92, ZD, 1.24, 1.30, 0.10, -1.24, 1.30, 0.10, 1.24, 0.35, 0.10, -1.24, 0.35, 0.10], pos = geo.attributes.position; { const seen_ = new Set<number>(); for (let k = 0; k < 72; k++) { const a = ((k % 24) / 24) * Math.PI * 2, e = [-0.7, 0, 0.7][Math.floor(k / 24)], x = Math.sin(a) * Math.cos(e), y = Math.sin(e), z = Math.cos(a) * Math.cos(e); let best = -1e9, n = 0; for (let i = 0; i < pos.count; i++) { const d = pos.getX(i) * x + pos.getY(i) * y + pos.getZ(i) * z; if (d > best) { best = d; n = i; } } if (!seen_.has(n)) { seen_.add(n); hull.push(pos.getX(n), pos.getY(n), pos.getZ(n)); } } }
  const reach = (yaw: number, lift: number, az: number, pitch: number, ty: number) => { const c = Math.cos(yaw), s = Math.sin(yaw), ca = Math.cos(az), sa = Math.sin(az), cp = Math.cos(pitch), sp = Math.sin(pitch), tv = Math.tan((cam.fov * Math.PI) / 360) * 0.985, th = tv * aspect; let far = 0; for (let i = 0; i < hull.length; i += 3) { const x = hull[i] * c + hull[i + 2] * s, z = hull[i + 2] * c - hull[i] * s, y = hull[i + 1] + lift - ty, out = x * sa + z * ca, near = out * cp + y * sp, across = Math.abs(x * ca - z * sa), up = Math.abs(y * cp - out * sp); far = Math.max(far, near + across / th, near + up / tv); } return far; };
  const m4 = new Matrix4(), r4 = new Matrix4(), v = new Vector3(), q = new Vector3(), sun = new Vector3(), at = (x: number, y: number, z: number) => m4.makeTranslation(x, y, z);
  for (let n = 0; n < 6; n++) for (let j = 0; j < 2; j++) rooms.mesh.setMatrixAt(n * 2 + j, at(colX(n) + (j ? 1 : -1) * WX, floorOf(n) + WY - 0.01, -0.118).multiply(r4.makeScale(W * 1.1, H * 1.05, 1)));
  rooms.mesh.setMatrixAt(12, at(0, 0.015, 0.012).multiply(r4.makeScale(0.32, 0.42, 1))); rooms.on.setXY(12, 0, 1);

  let data: BaytData = { bays: [0, 0, 0, 0, 0, 0], plants: [0, 0, 0, 0, 0, 0, 0, 0], count: 0, words: { bays: ["", "", "", "", "", ""], plants: ["", "", "", "", "", "", "", ""], times: [] }, aim: -1, go: 0, zoom: false, dir: "ltr", angle: 0, alt: 0.4, phase: 0.3, knock: 0 }, first = true, clock = 0, stamp = 9, laid = "";
  let base = 0, vel = 0, goal = 0, hold = 0, swayK = 1, tx = 0, high = 1.25, zoomT = 0, zoom = 0, p = 0, shake = 0, angle = 0, alt = 0.4, dist = 12, fit = 0, aspect = 1, w = 1, dragging = false, gust = 0;
  const open: Spring[] = Array.from({ length: 12 }, () => ({ x: 0, v: 0 })), lit = new Float32Array(12), since = new Float32Array(6).fill(9), gate: Spring = { x: 0, v: 0 }, bloom: Spring = { x: 0, v: 0 }, grow: Spring[] = Array.from({ length: 8 }, () => ({ x: 0, v: 0 })), call = new Float32Array(8), castM = new Matrix4(), castInv = new Matrix4(), ray = new Raycaster(), nd = new Vector2();
  /** S-sala d kol khana: f l-3arbiya kol saff m9loub */
  const rtl = () => data.dir === "rtl", bayAt = (slot: number) => (rtl() ? Math.floor(slot / 3) * 3 + 2 - (slot % 3) : slot), clampA = (a: number, m: number) => Math.min(m, Math.max(-m, a)), front = () => Math.round(base / (Math.PI * 2)) * Math.PI * 2;
  const lean = (aim: number) => (aim >= 0 && aim < 6 ? -clampA(colX(bayAt(aim)), 0.7) * 0.28 : 0);
  /** Blassat l-lou7at w n-nabat: f l-3arbiya b7al f l-mraya */
  const lay = () => {
    const s = rtl() ? -1 : 1, key = data.dir + data.bays.map((b, i) => (b === 3 && data.words.times[i] ? 1 : 0)).join(""); if (key === laid) return; laid = key; const y = [Y2 + PY, Y2 + PY, Y1 + PY, Y1 + PY, Y1 + PY], x = [-CW, CW / 2, -CW, 0, CW], k = 0.560 / 320;
    louha.place([...BOARD.map((t, i) => [t, s * x[i], y[i], 0.030, t[2] * k, 0.028] as const), ...TAG.map((t, i) => [t, s * TAGS[i][0], TAGS[i][1], TAGS[i][2], TAGS[i][3], 0.014] as const), ...HOUR.flatMap((t, i) => { if (data.bays[i] !== 3 || !data.words.times[i]) return []; const n = bayAt(i); return [[t, colX(n), floorOf(n) + WY + H * 0.44, 0.020, 0.27, 0.008] as const]; })]);
    SPOT.forEach(([a, b, c, r], i) => G.uAt.value[i].set(s * a, b, c, r));
  };
  return {
    scene, cam, restore: () => { b.again(); shine?.again(); },
    set: (d) => {
      if (!first) { d.bays.forEach((b, i) => { if ((b === 1) !== (data.bays[i] === 1)) since[i] = 0; }); if (d.knock !== data.knock) shake = 1; d.plants.forEach((s, i) => { if (s === 1 && data.plants[i] !== 1) { const c = G.uAt.value[i]; uBurst.value.set(c.x, c.y, c.z, c.w); uAge.value = 0; gust = 1; } }); if (d.count > data.count) gust = 1; }
      const kick = !first && d.go !== data.go; data = d; if (kick) { goal = lean(d.aim); hold = 2.8; vel = 0; base -= front(); if (d.zoom) zoomT = 2.2; }
      if (first) { p = d.count / 12; angle = d.angle; alt = d.alt; first = false; } G.uPhase.value = d.phase; lay(); louha.draw(d.words, d.bays, d.plants, rtl());
    },
    size: (a, b) => { w = a; aspect = a / b; cam.aspect = aspect; cam.updateProjectionMatrix(); const t = 2 * Math.tan((cam.fov * Math.PI) / 360); dist = Math.max(2.74 / (t * aspect), 4.02 / t); fit = 0; shade.stale(); stamp = 9; },
    // L-9rab hiya li kat-rbe7: jnan t-ta7ti, l-fo9ani, l-bab, l-wajiha
    pick: (x, y) => {
      ray.setFromCamera(nd.set(x, y), cam); root.updateMatrixWorld(true); const o = v.copy(ray.ray.origin).applyMatrix4(r4.copy(root.matrixWorld).invert()), dir = q.copy(ray.ray.direction).transformDirection(r4); if (dir.z > -0.12) return null;
      const on = (z: number) => { const t = (z - o.z) / dir.z; return [o.x + dir.x * t, o.y + dir.y * t] as const; }, s = rtl() ? -1 : 1, near = (row: number, z: number, y0: number, y1: number, r: number) => { const [a, b] = on(z); if (b < y0 || b > y1) return -1; for (let i = row; i < row + 4; i++) if (Math.abs(a - s * TAGS[i][0]) < r) return i; return -1; };
      const low = near(4, 0.93, -0.70, -0.03, 0.25); if (low >= 0) return ["plant", low]; const top = near(0, 0.50, -0.09, 0.50, 0.23); if (top >= 0) return ["plant", top];
      const [dx, dy] = on(0.15); if (Math.abs(dx) < 0.19 && dy > -0.02 && dy < 0.50) return ["door", 0]; const [a, b] = on(0); if (Math.abs(a) > 1.5 * CW + 0.05 || b < Y1 - 0.01 || b > YT + 0.03) return null; const c = clamp(Math.floor(a / CW + 1.5), 0, 2); return ["bay", bayAt((b > Y2 ? 0 : 3) + c)];
    },
    frame: (dt, t, hand: StageHand) => {
      T.time.value = t; clock += dt; const calm = env.calm; let live = clock < 3.2;
      // ---- D-dawra: l-yed, mn b3d l-3otla (inertie), mn b3d kat-rje3 l l-9eddam bo7dha. Bla l-yed: mayla chwiya w kat-t7errek b chwiya
      if (hand.down && Math.abs(hand.pull) > 3) dragging = true; if (!hand.down) dragging = false;
      if (dragging) { const step = (hand.dx / Math.max(300, w)) * 4.6; base += step; vel = mix(vel, step / Math.max(dt, 0.004), 0.35); hold = 1.6; zoomT = 0; goal = base; live = true; }
      else if (Math.abs(vel) > 0.35) { base += vel * dt; vel = damp(vel, 0, 2.6, dt); goal = base; live = true; }
      else { vel = 0; hold -= dt; if (hold <= 0) goal = front(); const was = base; base = damp(base, goal, calm ? 2.4 : 3.4, dt); if (Math.abs(base - was) > 4e-4) live = true; }
      swayK = damp(swayK, dragging || Math.abs(vel) > 0.1 ? 0 : 1, 2, dt); const intro = 1 - ease(clock / 2.3), scroll = clamp(hand.scroll), rest = (rtl() ? REST : -REST) + Math.sin(t * 0.5) * 0.085, yaw = base + rest * swayK * (1 - 0.75 * zoom) + (rtl() ? 1 : -1) * scroll * 0.35 + intro * (calm ? 0.4 : 1.5); root.rotation.y = yaw; root.position.y = Math.sin(t * 0.8) * 0.014; root.updateMatrixWorld(true);
      // ---- L-camera
      zoomT -= dt; zoom = damp(zoom, zoomT > 0 ? 1 : 0, zoomT > 0 ? 2.8 : 1.6, dt); if (zoom > 0.01 && zoom < 0.99) live = true; if (data.aim >= 0 && data.aim < 6 && zoomT > 0) { const n = bayAt(data.aim); tx = colX(n) * 0.62; high = floorOf(n) + 0.34; }
      const pitch = 0.215 + scroll * 0.36 + hand.lookY * 0.05, az = hand.lookX * 0.10, wide = w > 700, eye = 0.945 + Math.max(0, hull[1] - 2.98) * 0.5, ty = mix(eye, high, zoom * (wide ? 0.25 : 0.85)) + scroll * 0.1, need = Math.max(dist, reach(yaw, root.position.y, az, pitch, eye + scroll * 0.1)); fit = fit ? damp(fit, need, need > fit ? 16 : 3, dt) : need; const d = mix(fit, dist * (wide ? 0.90 : 0.74), zoom) * (1 + intro * 0.10), cx = tx * zoom * (wide ? 0.3 : 1); cam.position.set(cx + Math.sin(az) * Math.cos(pitch) * d, ty + Math.sin(pitch) * d, Math.cos(az) * Math.cos(pitch) * d); cam.lookAt(cx, ty, 0); cam.updateMatrixWorld(true); G.uPt.value = (w * env.renderer.getPixelRatio() * 0.055) / Math.max(1, d * 0.09) * 0.5;
      // ---- D-dow d s-sa3a
      const was = alt; angle = damp(angle, data.angle, 3.2, dt); alt = damp(alt, data.alt, 3.2, dt); if (Math.abs(was - alt) > 4e-4) live = true; const power = lightFrom(sun, angle * 0.82, alt, 0.82), hour = hourAt(alt), night = nightAt(alt), boost = 1 + 0.75 * night; G.uNight.value = night; G.uSunCol.value.set(hour.sun[0], hour.sun[1], hour.sun[2]).multiplyScalar(hour.power * (0.25 + 0.75 * power) * boost); G.uSky.value.set(hour.sky[0], hour.sky[1], hour.sky[2]).multiplyScalar(1 + 0.45 * night); G.uFloor.value.set(hour.floor[0], hour.floor[1], hour.floor[2]).multiplyScalar(1 + 0.4 * night);
      const turnBy = lite ? 0.045 : 0.014, mark = Math.round(yaw / turnBy); if (mark !== stamp || clock < 0.1) { stamp = mark; v.set(0, 0.95 + root.position.y, 0); shade.cast(sun, v, 2.20, mark); castM.copy(shade.uniforms.uShadeM.value as Matrix4); castInv.copy(root.matrixWorld); }
      (shade.uniforms.uShadeM.value as Matrix4).copy(castM).multiply(castInv).multiply(r4.copy(root.matrixWorld).invert());
      // ---- L-bni kay-tla3 mn l-ard f d-dkhla
      const rise = calm ? ease(clock / 1.2) : ease((clock - 0.15) / 1.9); G.uBuild.value = mix(-1.2, 3.6, rise); const up = (y: number) => clamp((G.uBuild.value - y) * 4); G.uAmt.value = up(1) * (0.35 + 0.65 * night);
      // ---- Ch-chrajem
      const B = G.uBay.value, L = G.uLit.value; for (let i = 0; i < 6; i++) since[i] += dt;
      for (let n = 0; n < 6; n++) {
        const i = bayAt(n), s = data.bays[i], breathe = 0.5 + 0.5 * Math.sin(t * 2.1 + n), late = clock < 1.7 + n * 0.12, y = floorOf(n), size = up(y + 0.2);
        for (let j = 0; j < 2; j++) {
          const q_ = n * 2 + j, o = open[q_], side = j ? 1 : -1, wait = late || since[i] < (zoomT > 0 ? 0.35 : 0) + j * 0.14; if (!wait || s !== 1) { if (spring(o, s === 1 ? 1.95 : s === 2 ? 0.30 + 0.16 * breathe : 0, s === 1 ? 30 : 46, s === 1 ? 5.2 : 9, dt)) live = true; } const to = s === 1 && !wait ? 1 : s === 2 ? 0.45 + 0.35 * breathe : s === 0 ? 0.05 : 0.015; lit[q_] = damp(lit[q_], to, 4, dt); rooms.on.setX(q_, lit[q_] * size);
          // L-warqa l-barraniya kat-t-lse9 m3a l-7it; d-dakhlaniya kat-dkhel l l-bit (bin jouj chrajem ma kaynach blassa l jouj wra9)
          for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, out = g === side, id = q_ * 2 + e; at(colX(n) + side * WX + g * (W / 2), y + WY, out ? 0.008 : -0.004).multiply(r4.makeRotationY(out ? g * Math.min(o.x, 1.95) * 0.80 : -g * o.x * 0.78)).multiply(r4.makeScale(-g * size, size, size)); leaves.mesh.setMatrixAt(id, m4); leaves.on.setXY(id, lit[q_] * clamp(o.x), s === 2 ? lit[q_] : 0); }
        }
        B[n] = (lit[n * 2] + lit[n * 2 + 1]) * 0.5 * (0.45 + 0.55 * night);
      }
      for (let k = 1; k < 7; k++) L[k] = 0.12 + 0.75 * night + 0.35 * p; L[12] = 0.10 + 0.60 * night; B[9] = 0.10 + 0.75 * night; L[10] = 0.5 + night; L[11] = 0.25 + 1.2 * night;
      // ---- L-bab, l-9obba, l-kewkeb
      p = damp(p, data.count / 12, 1.8, dt); if (Math.abs(p - data.count / 12) > 0.002) live = true; const full = data.count >= 12 && clock > 2; shake = Math.max(0, shake - dt * 1.8); if (shake) live = true; if (spring(gate, p * p * 1.6 + shake * 0.07 * Math.sin(shake * 34), 22, 5, dt)) live = true; if (spring(bloom, full ? 1 : 0, full ? 9 : 26, full ? 3.3 : 9, dt)) live = true; rooms.on.setX(12, (0.12 + 0.95 * p) * up(0.3)); B[8] = 0.12 + 0.9 * p; G.uAmtDoor.value = Math.max(p * 0.5, bloom.x);
      for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, s = up(0.5); at(g * 0.135, 0.022, 0.030).multiply(r4.makeRotationY(-g * gate.x * 0.9)).multiply(r4.makeScale(-g * s, s, s)); doors.mesh.setMatrixAt(e, m4); doors.on.setXY(e, clamp(gate.x) * 0.25, 0); }
      const crack = p * 0.13 + 0.012 * Math.sin(t * 1.3) * p, close = up(YD); for (let i = 0; i < 8; i++) { const o = crack + Math.max(0, bloom.x) * (1.12 + (i % 2) * 0.13); at(0, 0, ZD).multiply(r4.makeRotationY(i * SIDE)).multiply(r4.makeTranslation(0, YD - 0.01, HINGE * DOME)).multiply(r4.makeRotationX(o)).multiply(r4.makeScale(DOME * close, DOME * close, DOME * close)).multiply(r4.makeTranslation(0, 0, -HINGE)); petals.mesh.setMatrixAt(i, m4); petals.on.setXY(i, 0.15 + 1.1 * Math.max(p * 0.6, clamp(bloom.x)), 0); }
      const b1 = clamp(bloom.x, 0, 1.2); star.position.set(0, YD + mix(0.655, 0.62 + 0.03 * Math.sin(t * 1.7), b1) + crack * 0.4, ZD); star.rotation.y = t * 0.7; star.scale.setScalar(close * mix(0.52, 1.1, b1)); hull[1] = star.position.y + 0.37 * mix(0.52, 1.1, b1); G.uE.value = damp(G.uE.value, 0.10 + 0.25 * p + 0.8 * b1, 3, dt);
      // ---- L-ghers: dima 7ay (sghir), w melli t-dar l-3ibada kay-kber w y-newwer. L-jehnnamiya kat-tla3 m3a l-12
      gust = Math.max(0, gust - dt * 0.7); G.uGust.value = 1.6 * gust * gust; if (gust) live = true; text.visible = clock > 0.2; plants.visible = leavesOn && clock > 0.3;
      for (let i = 0; i < 8; i++) { const s = data.plants[i], g = grow[i], h = up(SPOT[i][1] + 0.05); if (spring(g, clock < 1.1 + i * 0.09 || !leavesOn ? 0 : s === 1 ? 1 : s === 2 ? 0.56 : s === 3 ? 0.42 : 0.52, 13, 4.6, dt)) live = true; call[i] = damp(call[i], s === 2 ? 1 : 0, 5, dt); G.uGrow.value[i].set(Math.max(0, g.x), h * clamp(g.x * 5), call[i]); const c = G.uAt.value[i], z = 0.24 + 0.24 * clamp(g.x); m4.makeScale(z * 1.15, 1, z).setPosition(c.x, c.y + 0.004, c.z); spots.setMatrixAt(i, m4); spotA.setXY(i, (0.35 + 0.55 * clamp(g.x)) * h * (PLANT_ORDER[i] === "wudu" ? 0.4 : 1), call[i] * h); }
      G.uGrow.value[8].set(1, up(0.2), 0); G.uGrow.value[9].set((0.20 + 0.92 * p) * ease((clock - 1.2) / 1.6), up(0.4), 0); for (let i = 0; i < 2; i++) { v.set(i ? 0.125 : -0.125, 0.12, 0.475).applyMatrix4(root.matrixWorld); G.uLamp.value[i].set(v.x, v.y, v.z, 0.035 + 0.105 * night); }
      if (uAge.value < 2) { uAge.value += dt; live = true; }
      // ---- Mora l-maquette
      const orbit = clampA(angle, 1.75) * 0.8; disc.position.set(Math.sin(orbit) * 1.35, 0.85 + Math.cos(orbit) * 1.65, -1.9); if (night > 0.5) disc.position.set((rtl() ? 1 : -1) * 0.92, 2.78, -1.9); disc.scale.setScalar(night > 0.5 ? 1.15 : 1.1); disc.quaternion.copy(cam.quaternion); beam.position.set(Math.sin(yaw) * ZD, YD + 0.60, Math.cos(yaw) * ZD); beam.scale.set(1.5, 1.30, 1); beam.visible = b1 > 0.02 || p > 0.05;
      [leaves, doors, petals, rooms].forEach((x) => { x.mesh.instanceMatrix.needsUpdate = x.on.needsUpdate = true; }); spots.instanceMatrix.needsUpdate = spotA.needsUpdate = true;
      return live;
    },
    dispose: () => { stop(); bin.empty(); T.empty(); },
  };
};
