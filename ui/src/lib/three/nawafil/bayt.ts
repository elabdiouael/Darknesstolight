// "L-bayt" (3D 7orr): dar m-tmmna fo9 jazira d najma, kat-dour b l-yed. 8 wjouh = nhar kamel (faces.ts): 6 wjouh b jouj chrajem (= 2 rak3at), wjeh d l-bab,
// w wjeh d l-machrabiya. Kol ras d n-najma fih nebta. L-9obba m-sawba mn 8 wr9at: kat-chde9 chwiya b chwiya, w f 12 kat-t-7ell b7al l-werda w l-kewkeb kay-tla3.
//  - Maquette f l-yed: hiya li kat-dour, d-dow w l-3in wa9fin -> d-dell kay-jri 3la l-7ijara (hadchi li kay-khelliha tban 3D bla ma t-t9as)
//  - D-dell m-7sob f l-monde d l-maquette (local): mli kat-dour chwiya ma kay-n9ez-ch, w kay-t-3awd t-trsem ghir kol 1-2 daraja
//  - Lamsa (bla jerr) 3la cherjem / nebta / bab -> pick() -> React
import { BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Points, Raycaster, Scene, Shape, Vector2, Vector3, Vector4 } from "three";
import { ARCH } from "@/lib/arches";
import { Spring, clamp, damp, ease, mix, newBin, spring } from "../kit";
import { Mason, MAT, SUNLIGHT, masonMaterial } from "../mason";
import type { StageHand, StageMake, StagePiece } from "../stage";
import { hourAt, lightFrom, newShade, nightAt } from "../sunlight";
import { toolbox } from "../today/studio";
import { FACES, PLANT_ORDER } from "./faces";
import { DUST_F, DUST_V, HUES, PLANT_V, SPOT_F, SPOT_V, plantsGeometry } from "./plants";
import { SIDE, STAR_F, T8, band, drop, each, kewkebGeometry, lid } from "./qaida";

export interface BaytData {
  /** 6 rawatib (t-tertib d RAWATIB): 0 mazal, 1 t-sella, 2 we9to daba, 3 mazal ma wsel */ bays: number[]; /** 8 nabtat (PLANT_ORDER), nefs l-7alat */ plants: number[]; count: number;
  /** Wjeh li khass y-ban l-9eddam; `go` kay-tzad b 1 kol merra bghina n-dewwrouha liha. zoom: n-9erbou liha */ face: number; go: number; zoom: boolean;
  /** Ch-chems: angle (0 = d-dohr) w 3louw */ angle: number; alt: number; phase: number; knock: number;
}
const R = 1.86, PR = 1.44, A1 = 0.92, H1 = 0.60, A2 = 0.80, Y2 = 0.72, H2 = 0.66, W = 0.215, H = 0.365, WX = 0.145, WY = 0.15, YD = Y2 + H2 + 0.30, HINGE = 0.50;
const { plaster, tile, zellige, brass, wood, water, leaf, stone, sebka, soil, glow } = MAT;
/** 24 jidar b dow mn ch-chrajem, 25 ard, 26 machrabiya */
const WALL = 24, FLOOR = 25, LATTICE = 26;
const bayOf = FACES.map((f) => (f.bay ? (["fajr", "dhuhr1", "dhuhr2", "dhuhr3", "maghrib", "isha"] as const).indexOf(f.bay) : -1)), faceOfBay = [1, 2, 3, 4, 5, 6], faceOfPlant = PLANT_ORDER.map((id) => FACES.findIndex((f) => f.plant === id));

const lantern = (m: Mason, k: number) => { m.use(stone).box(0.10 * k, 0.12 * k, 0.10 * k); m.in(0, 0.12 * k, 0, 0, () => { m.use(glow, 11).box(0.075 * k, 0.13 * k, 0.075 * k, { ao: 1 }); m.use(brass); [-1, 1].forEach((x) => [-1, 1].forEach((z) => m.in(x * 0.04 * k, 0, z * 0.04 * k, 0, () => m.box(0.012 * k, 0.13 * k, 0.012 * k, { ao: 1 })))); m.in(0, 0.13 * k, 0, 0, () => { m.hip(0.13 * k, 0.13 * k, 0.09 * k); m.in(0, 0.08 * k, 0, 0, () => m.ball(0.014 * k, 6)); }); }); };

const baytGeometry = (lite: boolean) => {
  const m = new Mason(), ev = lite ? 5 : 3, w1 = 2 * T8 * A1, w2 = 2 * T8 * A2;
  // ---- Jazira: najma d tmenya b 7afat d n7as, w l-9etra t7tha
  m.use(brass); m.in(0, -0.045, 0, 0, () => m.star(R + 0.035, 0.03)); m.use(zellige, 6.5); m.in(0, -0.20, 0, 0, () => m.star(R, 0.17)); m.use(brass); m.in(0, -0.235, 0, 0, () => m.star(R + 0.045, 0.035)); m.use(plaster, 0.7); m.in(0, -0.30, 0, 0, () => m.star(R - 0.10, 0.07));
  m.use(FLOOR); m.in(0, -0.02, 0, 0, () => m.star(R - 0.03, 0.02)); drop(m, 1.30, -0.30, 1.05, 10);
  each(m, (k) => {
    // 7awd f kol ras d n-najma + blasst n-nebta
    if (k) {
      const tri = (g: number, y: number) => m.tri([-0.43 + g, y, 1.235 + g * 0.6], [0.43 - g, y, 1.235 + g * 0.6], [0, y, 1.74 - g * 1.7], [[-0.43, 1.2], [0.43, 1.2], [0, 1.7]]);
      m.use(stone, 0.8); ([[[-0.43, 1.235], [0.43, 1.235]], [[0.43, 1.235], [0, 1.74]], [[0, 1.74], [-0.43, 1.235]]] as const).forEach(([[x0, z0], [x1, z1]]) => m.quad([x0, 0, z0], [x1, 0, z1], [x1, 0.05, z1], [x0, 0.05, z0])); tri(0, 0.05); m.use(leaf, 0.3); tri(0.035, 0.056);
      m.in(0, 0.05, PR, 0, () => { m.use(stone, 0.9).lathe([[0.155, 0], [0.155, 0.03], [0.13, 0.03]], 18); m.use(soil).disc(0.132, 0.024, 16); });
    } else {
      m.in(0, 0, PR, 0, () => { m.use(stone).star(0.36, 0.07); m.use(zellige, 12).star(0.335, 0.073); m.in(0, 0.074, 0, 0, () => m.use(water).star(0.295, 0.002)); });
      m.in(0, 0.004, 1.14, 0, () => { m.use(stone).box(0.16, 0.014, 0.16); m.use(water).quad([-0.045, 0.017, 0.10], [0.045, 0.017, 0.10], [0.045, 0.017, -0.10], [-0.045, 0.017, -0.10], [[0, 0], [0.09, 0], [0.09, 0.2], [0, 0.2]]); });
    }
  });
  each(m, () => m.in(0, 0, 1.25, 0, () => lantern(m, 1)), true);
  // ---- Tab9a ta7tia: 9ews f kol wjeh, sariyat f z-zwaya, w 9ermoud dayer
  m.use(stone, 0.7); band(m, A1 + 0.07, 0, A1 + 0.07, 0.035); lid(m, A1 + 0.07, 0.035);
  each(m, (k) => { if (k) m.in(0, 0.035, A1, 0, () => { m.arcade(w1, H1 - 0.035, [{ x: 0, w: 0.40, h: 0.43, lit: k }], { deep: 0.09, every: ev, wall: [WALL, 9, 0.3] }); m.use(zellige, 13).quad([-w1 / 2, 0, 0.004], [-0.23, 0, 0.004], [-0.23, 0.15, 0.004], [-w1 / 2, 0.15, 0.004]).quad([0.23, 0, 0.004], [w1 / 2, 0, 0.004], [w1 / 2, 0.15, 0.004], [0.23, 0.15, 0.004]); m.use(brass); [0.15, 0.48].forEach((y) => m.quad([-w1 / 2, y, 0.007], [y > 0.3 ? w1 / 2 : -0.23, y, 0.007], [y > 0.3 ? w1 / 2 : -0.23, y + 0.012, 0.007], [-w1 / 2, y + 0.012, 0.007])); m.quad([0.23, 0.15, 0.007], [w1 / 2, 0.15, 0.007], [w1 / 2, 0.162, 0.007], [0.23, 0.162, 0.007]); }); });
  each(m, () => m.in(0, 0.035, A1 / Math.cos(SIDE / 2) + 0.004, 0, () => m.use(stone, 0.9).lathe([[0.040, 0], [0.040, 0.03], [0.026, 0.045], [0.024, 0.46], [0.042, 0.52], [0.042, H1 - 0.03]], lite ? 8 : 12)), true);
  // Wjeh d l-bab: l-9ermoud kay-w9ef 3nd l-iwan (0.35)
  const skirt = (a0: number, y0: number, a1: number, y1: number) => each(m, (k) => { const x0 = T8 * a0, x1 = T8 * a1; if (k) m.quad([-x0, y0, a0], [x0, y0, a0], [x1, y1, a1], [-x1, y1, a1]); else [-1, 1].forEach((s) => { const c = Math.min(0.345, x0), e = Math.max(c, x1); if (s < 0) m.quad([-x0, y0, a0], [-c, y0, a0], [-c, y1, a1], [-e, y1, a1]); else m.quad([c, y0, a0], [x0, y0, a0], [e, y1, a1], [c, y1, a1]); }); });
  m.use(wood); skirt(A1, H1 - 0.005, A1 + 0.15, H1 - 0.02); m.use(tile); skirt(A1 + 0.17, H1 - 0.02, A2 + 0.01, Y2 + 0.01); m.use(brass); skirt(A1 + 0.172, H1 - 0.035, A1 + 0.172, H1 - 0.015);
  // ---- Tab9a fo9ania: jouj chrajem f kol wjeh d sala
  each(m, (k) => m.in(0, Y2, A2, 0, () => {
    const b = bayOf[k]; if (!k) return;
    if (b >= 0) {
      m.arcade(w2, H2, [-1, 1].map((s) => ({ x: s * WX, w: W, h: H, y: WY, back: false })), { deep: 0.10, every: ev, wall: [WALL, b, 0.05] });
      const fr = (x: number, y: number, w: number, h: number) => m.quad([x, y, 0.005], [x + w, y, 0.005], [x + w, y + h, 0.005], [x, y + h, 0.005]); m.use(zellige, 17); fr(-0.295, 0.075, 0.59, 0.045); fr(-0.295, 0.545, 0.59, 0.045); fr(-0.295, 0.12, 0.030, 0.425); fr(0.265, 0.12, 0.030, 0.425); fr(-0.015, 0.12, 0.030, 0.425);
      m.use(brass); const br = (x: number, y: number, w: number, h: number) => m.quad([x, y, 0.009], [x + w, y, 0.009], [x + w, y + h, 0.009], [x, y + h, 0.009]); br(-0.300, 0.070, 0.60, 0.007); br(-0.300, 0.590, 0.60, 0.007); br(-0.300, 0.070, 0.007, 0.527); br(0.293, 0.070, 0.007, 0.527);
    } else { // Machrabiya: cherjem kharej mn khcheb m-chebbek
      m.use(WALL, 9, 0.05).quad([-w2 / 2, 0, 0], [w2 / 2, 0, 0], [w2 / 2, H2, 0], [-w2 / 2, H2, 0]);
      m.in(0, 0.12, 0.085, 0, () => { m.use(wood).box(0.44, 0.03, 0.19); m.in(0, 0.03, 0, 0, () => { m.use(LATTICE).box(0.40, 0.34, 0.17); m.use(wood); [-1, 1].forEach((x) => m.in(x * 0.2, 0, 0.085, 0, () => m.box(0.022, 0.34, 0.022, { ao: 1 }))); m.in(0, 0, 0.088, 0, () => m.box(0.016, 0.34, 0.012, { ao: 1 })); m.in(0, 0.34, 0, 0, () => { m.use(wood).box(0.45, 0.025, 0.20); m.in(0, 0.025, 0, 0, () => m.use(tile).hip(0.49, 0.25, 0.10, 0.30)); }); }); m.use(wood); [-0.14, 0.14].forEach((x) => m.in(x, -0.075, -0.04, 0, () => m.box(0.03, 0.08, 0.09, { taper: 1 }))); });
    }
  }));
  each(m, () => m.in(0, Y2, A2 / Math.cos(SIDE / 2) + 0.002, 0, () => m.use(stone, 0.9).lathe([[0.030, 0], [0.018, 0.03], [0.018, H2 - 0.09], [0.034, H2 - 0.03], [0.034, H2]], lite ? 6 : 10)), true);
  // ---- Chrit d gebs m-n9och, chrarif, w ras l-bni d l-9obba
  const yf = Y2 + H2; m.use(sebka, 9); band(m, A2 + 0.012, yf - 0.005, A2 + 0.012, yf + 0.10); m.use(brass); band(m, A2 + 0.022, yf - 0.012, A2 + 0.022, yf + 0.004); band(m, A2 + 0.030, yf + 0.095, A2 + 0.030, yf + 0.115); m.use(stone, 0.8); lid(m, A2 + 0.03, yf + 0.115);
  each(m, (k) => m.in(0, yf + 0.115, A2 - 0.015, 0, () => m.use(plaster, 0.1).merlons(w2 * (k ? 1 : 0.98), 0.082, 5)));
  m.use(zellige, 12); band(m, HINGE + 0.075, yf + 0.115, HINGE + 0.06, YD - 0.02); m.use(brass); band(m, HINGE + 0.085, YD - 0.035, HINGE + 0.085, YD - 0.005); band(m, HINGE + 0.09, yf + 0.115, HINGE + 0.09, yf + 0.14); m.use(FLOOR, 1); lid(m, HINGE + 0.08, YD - 0.012);
  // ---- L-bab l-kbir (iwan): 3ali b jouj tab9at, kharej 3la l-7it
  m.in(0, 0, A1 + 0.10, 0, () => {
    const pw = 0.70, ph = Y2 + H2 + 0.03; m.arcade(pw, ph, [{ x: 0, w: 0.42, h: 0.94, y: 0.045, back: false }], { deep: 0.13, every: lite ? 3 : 2, wall: [WALL, 9, 0.1] }); m.in(0, 0, -0.16, 0, () => m.use(plaster, 0.2).box(pw, ph, 0.32, { faces: "lr" }));
    m.use(zellige, 11).quad([-0.33, 0, 0.005], [-0.235, 0, 0.005], [-0.235, 0.42, 0.005], [-0.33, 0.42, 0.005]).quad([0.235, 0, 0.005], [0.33, 0, 0.005], [0.33, 0.42, 0.005], [0.235, 0.42, 0.005]).quad([-0.31, 1.03, 0.005], [0.31, 1.03, 0.005], [0.31, 1.11, 0.005], [-0.31, 1.11, 0.005]); m.use(sebka, 9).quad([-0.31, 1.13, 0.005], [0.31, 1.13, 0.005], [0.31, 1.34, 0.005], [-0.31, 1.34, 0.005]);
    m.use(brass); [[-0.34, 0, 0.012, 1.36], [0.328, 0, 0.012, 1.36], [-0.34, 1.015, 0.68, 0.012], [-0.34, 1.35, 0.68, 0.014]].forEach(([x, y, w, h]) => m.quad([x, y, 0.010], [x + w, y, 0.010], [x + w, y + h, 0.010], [x, y + h, 0.010]));
    m.in(0, ph, -0.15, 0, () => { m.use(wood).box(pw + 0.12, 0.03, 0.44); m.in(0, 0.03, 0, 0, () => m.use(tile).hip(pw + 0.18, 0.52, 0.16, 0.5)); }); [0.055, 0.028].forEach((h, i) => m.in(0, 0, 0.05 + i * 0.065, 0, () => m.use(stone, 0.7).box(0.52 + i * 0.12, h, 0.09)));
  });
  return m.build();
};
/** Nos dyal deffa b 9ews: l-mfasel f x = 0 */
const leafGeometry = (w: number, h: number, d: number) => { const half = ARCH.horseshoe.pts.filter(([x]) => x <= 0.5001).map(([x, y]) => new Vector2(x * w, (1 - y) * h)); return new ExtrudeGeometry(new Shape([...half, new Vector2(w / 2, h), new Vector2(w / 2, 0)]), { depth: d, bevelEnabled: false, curveSegments: 1 }); };
const petalGeometry = (lite: boolean) => new Mason().use(0).lathe([[0.50, 0], [0.545, 0.05], [0.572, 0.13], [0.560, 0.23], [0.500, 0.34], [0.400, 0.44], [0.285, 0.525], [0.165, 0.60], [0.070, 0.665], [0.004, 0.74]], lite ? 4 : 7, { from: -SIDE / 2, to: SIDE / 2 }).build();

const BUILD = "if (vO.y > uBuild) discard;", EDGE = "{ float d_ = uBuild - vO.y; e += vec3(1.0, 0.72, 0.30) * exp(-d_ * 26.0) * 2.2 * step(uBuild, 2.9); }";
const HEAD = "uniform float uBay[10], uBuild, uAmtDoor;";
const EXTRA = /* glsl */ `
else if (id > 23.5 && id < 24.5) { float g = vnoise(p * 34.0) * 0.6 + vnoise(p * 90.0) * 0.4; col = mix(uPlaster, uPlasterB, clamp(vM.z + 0.30 * smoothstep(0.35, 0.0, p.y), 0.0, 1.0)) * (0.90 + 0.16 * g); spec = 0.05; if (vM.y < 5.5) { vec2 a = vec2(abs(p.x) - ${WX.toFixed(3)}, p.y - ${(WY + 0.17).toFixed(3)}); e += col * vec3(1.0, 0.52, 0.17) * uBay[int(vM.y + 0.5)] * exp(-dot(a, a) * 15.0) * 1.25; } e += col * vec3(1.0, 0.50, 0.17) * uNight * (exp(-vO.y * 3.0) * 0.55 + 0.10); }
else if (id > 24.5 && id < 25.5) { vec2 q = vO.xz; vec4 z = zellige(q * 6.4); float w = (fwidth(q.x) + fwidth(q.y)) * 6.4, line = (1.0 - smoothstep(0.024, 0.024 + w * 1.4, z.x)) * smoothstep(1.1, 0.35, w), r = hash21(z.zw + 1.7), rad = length(q); col = mix(mix(vec3(0.46, 0.41, 0.28), vec3(0.012, 0.165, 0.112), smoothstep(0.1, 0.6, z.y)) * (0.80 + 0.35 * r), vec3(0.70, 0.50, 0.20), line * 0.85); spec = 0.4;
  if (vM.y > 0.5) { e = vec3(1.0, 0.58, 0.20) * (0.10 + 0.75 * uAmtDoor) * exp(-rad * 3.2); } else { float a = atan(q.x, q.y) / 0.78539816, k = floor(a + 0.5), d = a - k; int f = int(mod(k + 8.0, 8.0)); float on = f == 0 ? uBay[8] : f == 7 ? uBay[9] : max(uBay[f - 1], uBay[9]); e = col * vec3(1.0, 0.56, 0.20) * on * exp(-d * d * 14.0) * exp(-max(rad - 0.95, 0.0) * 3.4) * 1.5; } }
else if (id > 25.5) { vec2 d = vec2(p.x + p.y, p.x - p.y) * 15.0, f = abs(fract(d) - 0.5); float w = (fwidth(d.x) + fwidth(d.y)) * 0.7, net = smoothstep(0.20, 0.20 + w, max(f.x, f.y)); col = mix(vec3(0.02, 0.014, 0.008), vec3(0.23, 0.115, 0.042), net); e = (1.0 - net) * vec3(1.0, 0.54, 0.18) * (0.15 + 1.1 * uBay[9]); }`;
const LEAF_V = "attribute vec2 aOn; varying vec3 vP, vN, vO; varying vec2 vOn, vUv; void main() { vOn = aOn; vUv = uv; vO = position; mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }";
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
/** Hala mora l-maquette, chou3a3 mn l-9obba, w ch-chems / l-9mer li dayrin biha */
const AURA_F = "varying vec2 vUv; uniform float uNight, uTime; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q), a = atan(q.x, q.y), rays = 0.5 + 0.5 * sin(a * 16.0 + uTime * 0.05); vec3 c = mix(vec3(0.30, 0.26, 0.12), vec3(0.07, 0.24, 0.17), uNight) * exp(-d * d * 5.4) * smoothstep(0.95, 0.4, d) + vec3(0.9, 0.62, 0.26) * rays * exp(-pow((d - 0.42) * 5.0, 2.0)) * 0.035; gl_FragColor = vec4(c, 0.0); }";
const BEAM_F = "varying vec2 vUv; uniform float uE, uTime; void main() { float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y, w = mix(0.16, 0.95, y); float a = smoothstep(w, w * 0.1, x) * (1.0 - y) * (1.0 - y) * 1.3 * smoothstep(0.0, 0.05, y) * (0.8 + 0.2 * sin(x * 26.0 + uTime * 0.7)); gl_FragColor = vec4(vec3(1.0, 0.74, 0.34) * a * uE, 0.0); }";
const DISC_F = "varying vec2 vUv; uniform float uNight, uPhase; void main() { vec2 q = (vUv - 0.5) * 6.0; float r = length(q), on = smoothstep(1.04, 0.97, r), t = uPhase * 6.2831853; vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r))), L = normalize(vec3(sin(t), 0.12, -cos(t))); float cr = vnoise(q * 2.1 + 3.0) * 0.6 + vnoise(q * 4.6 + 7.0) * 0.4, l = smoothstep(-0.05, 0.25, dot(n, L)); vec3 moon = mix(vec3(0.62, 0.55, 0.36), vec3(1.1, 0.98, 0.72), smoothstep(0.3, 0.65, cr)) * l + vec3(0.012, 0.050, 0.036), sun = vec3(1.4, 1.05, 0.55) * (0.8 + 0.3 * n.z), c = mix(sun, moon, uNight); float g = exp(-max(r - 1.0, 0.0) * mix(1.9, 2.6, uNight)) * smoothstep(3.0, 1.4, r) * (1.0 - on); gl_FragColor = vec4(ton(c) * on + mix(vec3(1.0, 0.66, 0.26) * 0.75, vec3(0.70, 0.80, 0.55) * 0.28, uNight) * g, on); }";
const MOTE_V = "attribute vec4 aR; uniform float uTime, uPt, uAmt; varying float vA; void main() { float t = uTime * (0.05 + 0.05 * aR.w) + aR.x * 6.2831853, r = 0.9 + 1.1 * aR.y; vec3 p = vec3(sin(t) * r, 0.15 + aR.z * 2.2 + 0.12 * sin(uTime * 0.7 + aR.x * 30.0), cos(t) * r); vA = (0.35 + 0.65 * sin(uTime * (0.8 + aR.w) + aR.x * 40.0)) * uAmt; vec4 w = modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = uPt * (0.5 + aR.w); }";
const MOTE_F = "varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.80, 0.42) * max(vA, 0.0) * (smoothstep(0.5, 0.0, d) * 0.4 + smoothstep(0.16, 0.05, d)), 0.0); }";

export const makeBayt: StageMake<BaytData> = (env): StagePiece<BaytData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new PerspectiveCamera(24, 1, 0.5, 60), root = new Group(), lite = env.lite, V3 = (x = 0, y = 0, z = 0) => ({ value: new Vector3(x, y, z) }); scene.add(root);
  const G = { uTime: T.time, uSunCol: V3(), uSky: V3(), uFloor: V3(), uNight: { value: 0 }, uScale: { value: 1.7 }, uLit: { value: new Array<number>(16).fill(0) }, uBay: { value: new Array<number>(10).fill(0) }, uBuild: { value: -2 }, uAmtDoor: { value: 0 }, uPlaster: V3(0.90, 0.80, 0.62), uPlasterB: V3(0.68, 0.51, 0.32), uSway: { value: 1 }, uAt: { value: Array.from({ length: 8 }, () => new Vector4(0, 0, 0, 1)) }, uGrow: { value: Array.from({ length: 8 }, () => new Vector3()) }, uE: { value: 0 }, uPhase: { value: 0 }, uPt: { value: 5 }, uAmt: { value: 0 } };
  const geo = bin.keep(baytGeometry(lite)), shade = bin.keep(newShade(env.renderer, [{ geo, like: root }], lite ? 768 : 1536)), U = { ...G, ...shade.uniforms }, add = <M extends Mesh>(m: M, to: Group | Scene = root, order = 0) => { m.frustumCulled = false; m.renderOrder = order; to.add(m); return m; };
  add(new Mesh(geo, bin.keep(masonMaterial(U, { fine: !lite, head: HEAD, extra: EXTRA, pre: BUILD, post: EDGE }))));
  const plants = add(new Mesh(bin.keep(plantsGeometry(lite)), bin.keep(masonMaterial(U, { fine: false, vert: PLANT_V, extra: HUES })))); const lit2 = (f: string, vert = LEAF_V) => T.mat(SUNLIGHT + f, U, { vert, side: DoubleSide });
  const inst = (g: BufferGeometry, f: string, n: number) => { const on = new InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute("aOn", on); const mesh = add(bin.keep(new InstancedMesh(bin.keep(g), lit2(f), n))); return { mesh, on }; };
  const leaves = inst(leafGeometry(W, H, 0.010), LEAF_F(false), 24), doors = inst(leafGeometry(0.42, 0.94, 0.018), LEAF_F(true), 2), petals = inst(petalGeometry(lite), PETAL_F, 8), room = new PlaneGeometry(1, 1); room.translate(0, 0.5, 0); const rooms = inst(room, ROOM_F, 13);
  const star = add(new Mesh(bin.keep(kewkebGeometry()), T.mat(STAR_F, { uE: G.uE }, { ...T.two })));
  const flat = bin.keep(new PlaneGeometry(1, 1)); flat.rotateX(-Math.PI / 2); const spotA = new InstancedBufferAttribute(new Float32Array(16), 2); flat.setAttribute("aS", spotA); const spots = add(bin.keep(new InstancedMesh(flat, T.mat(SPOT_F, {}, { vert: SPOT_V, ...T.soft }), 8)), root, 1);
  const pts = (n: number, vert: string, frag: string, u: Record<string, { value: unknown }>) => { const g = bin.keep(new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aR", new BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4)); const p = new Points(g, T.mat(frag, u, { vert, ...T.soft })); p.frustumCulled = false; p.renderOrder = 9; root.add(p); return p; };
  const uBurst = { value: new Vector4() }, uAge = { value: 9 }; pts(lite ? 22 : 46, MOTE_V, MOTE_F, { uPt: G.uPt, uAmt: G.uAmt }); pts(lite ? 34 : 70, DUST_V, DUST_F, { uBurst, uAge, uPt: G.uPt });
  const board = (f: string, order: number, u: Record<string, { value: unknown }>, o: object = {}) => add(new Mesh(bin.keep(new PlaneGeometry(1, 1)), T.mat(f, u, { ...T.soft, ...o })), scene, order);
  const aura = board(AURA_F, -10, { uNight: G.uNight }), disc = board(DISC_F, -9, { uNight: G.uNight, uPhase: G.uPhase }), beam = board(BEAM_F, 8, { uE: G.uE });

  // Blassat tabtin (f l-maquette)
  const m4 = new Matrix4(), r4 = new Matrix4(), face4 = Array.from({ length: 8 }, (_, k) => new Matrix4().makeRotationY(k * SIDE)), v = new Vector3(), q = new Vector3(), sun = new Vector3();
  const at = (k: number, x: number, y: number, z: number) => m4.copy(face4[k]).multiply(r4.makeTranslation(x, y, z));
  for (let b = 0; b < 6; b++) for (let j = 0; j < 2; j++) rooms.mesh.setMatrixAt(b * 2 + j, at(faceOfBay[b], (j ? 1 : -1) * WX, Y2 + WY - 0.01, A2 - 0.10).multiply(r4.makeScale(W * 1.1, H * 1.05, 1)));
  rooms.mesh.setMatrixAt(12, at(0, 0, 0.04, A1 - 0.02).multiply(r4.makeScale(0.5, 1.0, 1))); rooms.on.setXY(12, 0, 1);
  PLANT_ORDER.forEach((id, i) => { const k = faceOfPlant[i], a = k * SIDE; G.uAt.value[i].set(Math.sin(a) * PR, id === "wudu" ? 0.0 : 0.07, Math.cos(a) * PR, id === "wudu" ? 0.66 : id === "witr" ? 0.52 : 0.58); });

  let data: BaytData = { bays: [0, 0, 0, 0, 0, 0], plants: [0, 0, 0, 0, 0, 0, 0, 0], count: 0, face: 1, go: 0, zoom: false, angle: 0, alt: 0.4, phase: 0.3, knock: 0 }, first = true, clock = 0, shown = -1, stamp = 9;
  let base = 0, vel = 0, goal = 0, hold = 6, swayK = 1, zoomT = 0, zoom = 0, p = 0, shake = 0, angle = 0, alt = 0.4, dist = 12, aspect = 1, w = 1, dragging = false;
  const open: Spring[] = Array.from({ length: 12 }, () => ({ x: 0, v: 0 })), lit = new Float32Array(12), since = new Float32Array(6).fill(9), gate: Spring = { x: 0, v: 0 }, bloom: Spring = { x: 0, v: 0 }, grow: Spring[] = Array.from({ length: 8 }, () => ({ x: 0, v: 0 })), young = new Float32Array(8), call = new Float32Array(8), castM = new Matrix4(), castInv = new Matrix4(), ray = new Raycaster(), nd = new Vector2();
  /** A9reb dawra li kat-7ett l-wjeh k 9eddam */
  const near = (k: number, from: number) => { const to = -k * SIDE, turn = Math.PI * 2; return to + Math.round((from - to) / turn) * turn; };
  return {
    scene, cam,
    set: (d) => {
      if (!first) { d.bays.forEach((b, i) => { if ((b === 1) !== (data.bays[i] === 1)) since[i] = 0; }); if (d.knock !== data.knock) shake = 1; d.plants.forEach((s, i) => { if (s === 1 && data.plants[i] !== 1) { const c = G.uAt.value[i]; uBurst.value.set(c.x, c.y, c.z, c.w); uAge.value = 0; } }); }
      if (first || d.go !== data.go) { goal = near(d.face, base); hold = d.zoom ? 9 : 7; if (d.zoom) zoomT = 2.6; }
      if (first) { base = goal; p = d.count / 12; angle = d.angle; alt = d.alt; first = false; } data = d; G.uPhase.value = d.phase;
    },
    size: (a, b) => { w = a; aspect = a / b; cam.aspect = aspect; cam.updateProjectionMatrix(); const t = 2 * Math.tan((cam.fov * Math.PI) / 360); dist = Math.max(4.05 / (t * aspect), 4.55 / t); shade.stale(); stamp = 9; },
    pick: (x, y) => {
      ray.setFromCamera(nd.set(x, y), cam); root.updateMatrixWorld(true); const o = v.copy(ray.ray.origin).applyMatrix4(r4.copy(root.matrixWorld).invert()), dir = q.copy(ray.ray.direction).transformDirection(r4); let best = 1e9, hit: [string, number] | null = null;
      for (let i = 0; i < 8; i++) { const c = G.uAt.value[i], r = 0.27, ox = o.x - c.x, oy = o.y - 0.32, oz = o.z - c.z, b = ox * dir.x + oy * dir.y + oz * dir.z, dd = b * b - (ox * ox + oy * oy + oz * oz - r * r); if (dd > 0) { const t = -b - Math.sqrt(dd); if (t > 0 && t < best) { best = t; hit = ["plant", i]; } } }
      for (let k = 0; k < 8; k++) { const nx = Math.sin(k * SIDE), nz = Math.cos(k * SIDE), den = nx * dir.x + nz * dir.z, A = k ? A2 : A1 + 0.1; if (den >= -0.05) continue; const t = (A - (nx * o.x + nz * o.z)) / den, px = o.x + dir.x * t, py = o.y + dir.y * t, pz = o.z + dir.z * t, u = px * nz - pz * nx; if (t < best && Math.abs(u) < T8 * A && py > (k ? Y2 : 0) && py < Y2 + H2 + 0.05) { best = t; hit = k === 0 ? ["door", 0] : bayOf[k] >= 0 ? ["bay", bayOf[k]] : null; } }
      return hit;
    },
    frame: (dt, t, hand: StageHand) => {
      T.time.value = t; clock += dt; const calm = env.calm; let live = clock < 3.2;
      // ---- D-dawra: l-yed, mn b3d l-3otla (inertie), mn b3d l-wjeh l-9rib; ila ma 9asha 7edd: kat-dour bo7dha b chwiya
      if (hand.down && Math.abs(hand.pull) > 3) dragging = true; if (!hand.down) dragging = false;
      if (dragging) { const step = (hand.dx / Math.max(300, w)) * 4.6; base += step; vel = mix(vel, step / Math.max(dt, 0.004), 0.35); hold = 8; goal = near(((Math.round(-base / SIDE) % 8) + 8) % 8, base); live = true; }
      else if (Math.abs(vel) > 0.5) { base += vel * dt; vel = damp(vel, 0, 2.6, dt); goal = near(((Math.round(-(base + vel * 0.12) / SIDE) % 8) + 8) % 8, base); live = true; }
      else { vel = 0; hold -= dt; if (hold > 0) { const was = base; base = damp(base, goal, calm ? 2.4 : 3.6, dt); if (Math.abs(base - was) > 4e-4) live = true; } else { const spin = calm ? 0.09 : 0.17; base -= spin * ease(Math.min(1, -hold / 1.5)) * dt; goal = base; if (!lite) live = true; } }
      swayK = damp(swayK, dragging ? 0 : hold > 0 ? 1 : 0.35, 2, dt); const intro = 1 - ease(clock / 2.3), scroll = clamp(hand.scroll), yaw = base + Math.sin(t * 0.62) * 0.17 * swayK * (calm ? 0.7 : 1) + scroll * 0.85 + intro * (calm ? 0.5 : 2.5); root.rotation.y = yaw; root.position.y = Math.sin(t * 0.8) * 0.030; root.updateMatrixWorld(true);
      const k = ((Math.round(-(hold > 0 && !dragging && !vel ? goal : base) / SIDE) % 8) + 8) % 8; if (k !== shown) { shown = k; env.emit("face", k); }
      // ---- L-camera
      zoomT -= dt; zoom = damp(zoom, zoomT > 0 ? 1 : 0, zoomT > 0 ? 2.8 : 1.6, dt); if (zoom > 0.01 && zoom < 0.99) live = true; const pitch = 0.36 + scroll * 0.42 - zoom * 0.12 + hand.lookY * 0.05, az = hand.lookX * 0.10, d = dist * mix(1, 0.52, zoom) * (1 + intro * 0.10), ty = mix(0.50, 0.95, zoom) + scroll * 0.1; cam.position.set(Math.sin(az) * Math.cos(pitch) * d, ty + Math.sin(pitch) * d, Math.cos(az) * Math.cos(pitch) * d); cam.lookAt(0, ty, 0); cam.updateMatrixWorld(true); G.uPt.value = (w * env.renderer.getPixelRatio() * 0.055) / Math.max(1, d * 0.09) * 0.5;
      // ---- D-dow d s-sa3a
      const was = alt; angle = damp(angle, data.angle, 3.2, dt); alt = damp(alt, data.alt, 3.2, dt); if (Math.abs(was - alt) > 4e-4) live = true; const power = lightFrom(sun, angle * 0.82, alt, 0.82), hour = hourAt(alt), night = nightAt(alt), boost = 1 + 0.75 * night; G.uNight.value = night; G.uSunCol.value.set(hour.sun[0], hour.sun[1], hour.sun[2]).multiplyScalar(hour.power * (0.25 + 0.75 * power) * boost); G.uSky.value.set(hour.sky[0], hour.sky[1], hour.sky[2]).multiplyScalar(1 + 0.45 * night); G.uFloor.value.set(hour.floor[0], hour.floor[1], hour.floor[2]).multiplyScalar(1 + 0.4 * night);
      const turnBy = lite ? 0.045 : 0.014, mark = Math.round(yaw / turnBy); if (mark !== stamp || clock < 0.1) { stamp = mark; v.set(0, 0.75 + root.position.y, 0); shade.cast(sun, v, 2.35, mark); castM.copy(shade.uniforms.uShadeM.value as Matrix4); castInv.copy(root.matrixWorld); }
      (shade.uniforms.uShadeM.value as Matrix4).copy(castM).multiply(castInv).multiply(r4.copy(root.matrixWorld).invert());
      // ---- L-bni kay-tla3 mn l-ard f d-dkhla
      const rise = calm ? ease(clock / 1.2) : ease((clock - 0.15) / 1.9); G.uBuild.value = mix(-1.9, 3.0, rise); const up = (y: number) => clamp((G.uBuild.value - y) * 4); G.uAmt.value = up(1) * (0.35 + 0.65 * night);
      // ---- Ch-chrajem
      const B = G.uBay.value, L = G.uLit.value; for (let i = 0; i < 6; i++) {
        since[i] += dt; const s = data.bays[i], breathe = 0.5 + 0.5 * Math.sin(t * 2.1 + i), late = clock < 1.7 + i * 0.12, f = faceOfBay[i], size = up(Y2 + 0.2);
        for (let j = 0; j < 2; j++) {
          const n = i * 2 + j, o = open[n], wait = late || since[i] < (zoomT > 0 ? 0.35 : 0) + j * 0.14; if (!wait || s !== 1) { if (spring(o, s === 1 ? 1.95 : s === 2 ? 0.30 + 0.16 * breathe : 0, s === 1 ? 30 : 46, s === 1 ? 5.2 : 9, dt)) live = true; } const to = s === 1 && !wait ? 1 : s === 2 ? 0.45 + 0.35 * breathe : s === 0 ? 0.05 : 0.015; lit[n] = damp(lit[n], to, 4, dt); rooms.on.setX(n, lit[n] * size);
          for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, id = n * 2 + e; at(f, (j ? 1 : -1) * WX + g * (W / 2), Y2 + WY, A2 + 0.008).multiply(r4.makeRotationY(g * o.x)).multiply(r4.makeScale(-g * size, size, size)); leaves.mesh.setMatrixAt(id, m4); leaves.on.setXY(id, lit[n] * clamp(o.x), s === 2 ? lit[n] : 0); }
        }
        B[i] = (lit[i * 2] + lit[i * 2 + 1]) * 0.5 * (0.45 + 0.55 * night); L[f] = 0.12 + 0.75 * night + 0.35 * lit[i * 2];
      }
      L[7] = 0.12 + 0.75 * night; B[9] = 0.10 + 0.75 * night; L[10] = 0.5 + night; L[11] = 0.25 + 1.2 * night;
      // ---- L-bab, l-9obba, l-kewkeb
      p = damp(p, data.count / 12, 1.8, dt); if (Math.abs(p - data.count / 12) > 0.002) live = true; const full = data.count >= 12 && clock > 2; shake = Math.max(0, shake - dt * 1.8); if (shake) live = true; if (spring(gate, p * p * 1.6 + shake * 0.07 * Math.sin(shake * 34), 22, 5, dt)) live = true; if (spring(bloom, full ? 1 : 0, full ? 9 : 26, full ? 3.3 : 9, dt)) live = true; rooms.on.setX(12, (0.12 + 0.95 * p) * up(0.5)); B[8] = 0.12 + 0.9 * p; G.uAmtDoor.value = Math.max(p * 0.5, bloom.x);
      for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, s = up(0.6); at(0, g * 0.21, 0.045, A1 + 0.03).multiply(r4.makeRotationY(-g * gate.x)).multiply(r4.makeScale(-g * s, s, s)); doors.mesh.setMatrixAt(e, m4); doors.on.setXY(e, clamp(gate.x) * 0.25, 0); }
      const crack = p * 0.13 + 0.012 * Math.sin(t * 1.3) * p, close = up(YD); for (let i = 0; i < 8; i++) { const o = crack + Math.max(0, bloom.x) * (1.12 + (i % 2) * 0.13); at(i, 0, YD - 0.01, HINGE).multiply(r4.makeRotationX(o)).multiply(r4.makeTranslation(0, 0, -HINGE)).multiply(r4.makeScale(close, close, close)); petals.mesh.setMatrixAt(i, m4); petals.on.setXY(i, 0.15 + 1.1 * Math.max(p * 0.6, clamp(bloom.x)), 0); }
      const b1 = clamp(bloom.x, 0, 1.2); star.position.set(0, YD + mix(0.86, 0.80 + 0.035 * Math.sin(t * 1.7), b1) + crack * 0.4, 0); star.rotation.y = t * 0.7; star.scale.setScalar(close * mix(0.62, 1.35, b1)); G.uE.value = damp(G.uE.value, 0.10 + 0.25 * p + 0.8 * b1, 3, dt);
      // ---- L-ghers
      for (let i = 0; i < 8; i++) { const s = data.plants[i], g = grow[i], late = clock < 1.5 + faceOfPlant[i] * 0.09, h = up(0.1); if (spring(g, s === 1 && !late ? 1 : 0, s === 1 ? 24 : 60, s === 1 ? 4.6 : 13, dt)) live = true; young[i] = damp(young[i], s === 1 ? 0 : (s === 3 ? 1.0 : s === 2 ? 1.9 : 1.5) * h, 5, dt); call[i] = damp(call[i], s === 2 ? 1 : 0, 5, dt); G.uGrow.value[i].set(Math.max(0, g.x) * h, young[i], call[i]); const c = G.uAt.value[i], z = 0.24 + 0.42 * clamp(g.x); m4.makeScale(z, 1, z).setPosition(c.x, i === 4 ? 0.082 : 0.076, c.z); spots.setMatrixAt(i, m4); spotA.setXY(i, (0.35 + 0.55 * clamp(g.x)) * h * (i === 4 ? 0 : 1), call[i] * h); }
      if (uAge.value < 2) { uAge.value += dt; live = true; }
      // ---- Mora l-maquette
      const S = 6.4 * (1 + intro * 0.2); aura.position.copy(cam.position).setY(cam.position.y - ty).multiplyScalar(-2.6 / d); aura.position.y += ty; aura.scale.set(S, S, 1); aura.quaternion.copy(cam.quaternion); const orbit = angle * 0.92; disc.position.set(Math.sin(orbit) * 1.95, 0.75 + Math.cos(orbit) * 1.75, -1.5); if (night > 0.5) disc.position.set(-1.25, 2.12, -1.5); disc.scale.setScalar(night > 0.5 ? 1.5 : 1.35); disc.quaternion.copy(cam.quaternion); beam.position.set(0, YD + 0.85, 0); beam.scale.set(1.9, 1.75, 1); beam.visible = b1 > 0.02 || p > 0.05;
      [leaves, doors, petals, rooms].forEach((x) => { x.mesh.instanceMatrix.needsUpdate = x.on.needsUpdate = true; }); spots.instanceMatrix.needsUpdate = spotA.needsUpdate = true; plants.visible = clock > 0.3;
      return live;
    },
    dispose: () => { bin.empty(); T.empty(); },
  };
};
