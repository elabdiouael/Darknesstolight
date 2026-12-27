// "L-bayt" (3D 7orr): dar m-tmmna fo9 jazira d najma. L-wajiha fiha l-6 rawatib KAMLIN (3 wjouh x 2 tab9at, faces.ts): kol wa7da = jouj chrajem = 2 rak3at,
// w kaybano mn l-9eddam bla ma t-dewwer walou. 8 nabtat dayrin b d-dar. L-9obba m-sawba mn 8 wr9at: f 12 kat-t-7ell b7al l-werda w l-kewkeb kay-tla3.
//  - Maquette f l-yed: hiya li kat-dour, d-dow w l-3in wa9fin -> d-dell kay-jri 3la l-7ijara. Mli l-yed kat-khelliha kat-rje3 bo7dha l l-9eddam
//  - D-dell m-7sob f l-monde d l-maquette (local): kay-t-3awd t-trsem ghir kol 1-2 daraja
//  - Lamsa (bla jerr) 3la cherjem / nebta / bab -> pick() -> React
import { BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Points, Raycaster, Scene, Shape, Vector2, Vector3, Vector4 } from "three";
import { ARCH } from "@/lib/arches";
import { Spring, clamp, damp, ease, mix, newBin, spring } from "../kit";
import { Mason, MAT, SUNLIGHT, masonMaterial } from "../mason";
import type { StageHand, StageMake, StagePiece } from "../stage";
import { hourAt, lightFrom, newShade, nightAt } from "../sunlight";
import { toolbox } from "../today/studio";
import { PLANT_AT, PLANT_ORDER } from "./faces";
import { DUST_F, DUST_V, HUES, PLANT_V, SPOT_F, SPOT_V, plantsGeometry } from "./plants";
import { SIDE, STAR_F, T8, band, each, kewkebGeometry, lid } from "./qaida";

export interface BaytData {
  /** 6 rawatib (t-tertib d RAWATIB): 0 mazal, 1 t-sella, 2 we9to daba, 3 mazal ma wsel */ bays: number[]; /** 8 nabtat (PLANT_ORDER), nefs l-7alat */ plants: number[]; count: number;
  /** 3lach n-chofo: 0..5 = sala, 10..17 = nebta, 20 = l-bab. `go` kay-tzad b 1 kol merra. zoom: n-9erbou */ aim: number; go: number; zoom: boolean; dir: string;
  /** Ch-chems: angle (0 = d-dohr) w 3louw */ angle: number; alt: number; phase: number; knock: number;
}
const RAD = Math.PI / 180, R = 1.74, IN = 0.90, PR = 1.36, A1 = 0.92, H1 = 0.58, A2 = 0.80, Y2 = 0.70, F = 0.60, W = 0.225, H = 0.375, WX = 0.150, WY = 0.115, YF = Y2 + 2 * F, YD = YF + 0.27, HINGE = 0.50, DOME = 0.88;
/** Khana = saff (0 l-fo9) x 3 + 3amoud (iser, west, imin): l-wjeh w l-3low dyalha */
const FACE = [7, 0, 1], floorOf = (slot: number) => (slot < 3 ? Y2 + F : Y2), faceOf = (slot: number) => FACE[slot % 3];
const { plaster, tile, zellige, brass, wood, water, leaf, stone, sebka, soil, glow } = MAT;
/** 24 jidar b dow mn ch-chrajem, 25 ard, 26 machrabiya */
const WALL = 24, FLOOR = 25, LATTICE = 26;
const spot = PLANT_ORDER.map((id) => { const a = PLANT_AT[id] * RAD, r_ = id === "wudu" ? 1.36 : PR; return { a, x: Math.sin(a) * r_, z: Math.cos(a) * r_ }; });

const lantern = (m: Mason, k: number) => { m.use(stone).box(0.10 * k, 0.12 * k, 0.10 * k); m.in(0, 0.12 * k, 0, 0, () => { m.use(glow, 11).box(0.075 * k, 0.13 * k, 0.075 * k, { ao: 1 }); m.use(brass); [-1, 1].forEach((x) => [-1, 1].forEach((z) => m.in(x * 0.04 * k, 0, z * 0.04 * k, 0, () => m.box(0.012 * k, 0.13 * k, 0.012 * k, { ao: 1 })))); m.in(0, 0.13 * k, 0, 0, () => { m.hip(0.13 * k, 0.13 * k, 0.09 * k); m.in(0, 0.08 * k, 0, 0, () => m.ball(0.014 * k, 6)); }); }); };

const baytGeometry = (lite: boolean) => {
  const m = new Mason(), ev = lite ? 5 : 3, w1 = 2 * T8 * A1, w2 = 2 * T8 * A2;
  // ---- Jazira: najma d tmenya b 7afat d n7as, w l-9etra t7tha
  m.use(brass); m.in(0, -0.045, 0, 0, () => m.star(R + 0.035, 0.03, IN)); m.use(zellige, 6.5); m.in(0, -0.19, 0, 0, () => m.star(R, 0.16, IN)); m.use(brass); m.in(0, -0.225, 0, 0, () => m.star(R + 0.045, 0.035, IN)); m.use(plaster, 0.7); m.in(0, -0.28, 0, 0, () => m.star(R - 0.10, 0.06, IN));
  m.use(FLOOR); m.in(0, -0.02, 0, 0, () => m.star(R - 0.03, 0.02, IN)); m.use(plaster, 0.75).lathe([[0.10, -0.52], [0.55, -0.50], [1.10, -0.40], [1.50, -0.27]], 32); m.use(brass).lathe([[1.10, -0.415], [1.13, -0.39], [1.10, -0.37]], 32); m.lathe([[0.002, -0.62], [0.05, -0.56], [0.12, -0.52]], 12);
  // ---- Jnan: 7awd m-9ewwes mn kol jiha d l-bab, 7 blayes d n-nabat w fanous kbir
  [-1, 1].forEach((s) => { const n = 16, a = (i: number) => s * (24 + (92 * i) / n) * RAD, P = (i: number, r: number, y: number): [number, number, number] => [Math.sin(a(i)) * r, y, Math.cos(a(i)) * r], r0 = 1.17, r1 = 1.53; for (let i = 0; i < n; i++) { const u = i * 0.13, v = u + 0.13; m.use(leaf, 0.3).quad(P(i, r1, 0.05), P(i + 1, r1, 0.05), P(i + 1, r0, 0.05), P(i, r0, 0.05), [[u, 0], [v, 0], [v, 0.36], [u, 0.36]]); m.use(stone, 0.85); [[r1, 0.03], [r0, -0.03]].forEach(([r, d]) => { m.quad(P(i, r + d, 0), P(i + 1, r + d, 0), P(i + 1, r + d, 0.058), P(i, r + d, 0.058)); m.quad(P(i, r + d, 0.058), P(i + 1, r + d, 0.058), P(i + 1, r, 0.058), P(i, r, 0.058)); }); } });
  PLANT_ORDER.forEach((id, i) => { if (id === "wudu") return; m.in(spot[i].x, 0.045, spot[i].z, 0, () => { m.use(stone, 0.9).lathe([[0.150, 0], [0.150, 0.035], [0.126, 0.035]], 18); m.use(soil).disc(0.128, 0.028, 16); }); });
  m.in(Math.sin(102 * RAD) * PR, 0.05, Math.cos(102 * RAD) * PR, 0, () => lantern(m, 1.8));
  m.in(0, 0, spot[4].z, 0, () => { m.use(stone).star(0.31, 0.07); m.use(zellige, 13).star(0.288, 0.073); m.in(0, 0.074, 0, 0, () => m.use(water).star(0.252, 0.002)); }); m.in(0, 0.004, 1.09, 0, () => { m.use(stone).box(0.16, 0.014, 0.14); m.use(water).quad([-0.045, 0.017, 0.07], [0.045, 0.017, 0.07], [0.045, 0.017, -0.07], [-0.045, 0.017, -0.07], [[0, 0], [0.09, 0], [0.09, 0.14], [0, 0.14]]); });
  [-1, 1].forEach((s) => m.in(s * 0.47, 0, 1.44, 0, () => lantern(m, 1)));
  // ---- Tab9a ta7tia: 9ews f kol wjeh, sariyat f z-zwaya, w 9ermoud dayer
  m.use(stone, 0.7); band(m, A1 + 0.07, 0, A1 + 0.07, 0.035); lid(m, A1 + 0.07, 0.035);
  each(m, (k) => { if (k) m.in(0, 0.035, A1, 0, () => { m.arcade(w1, H1 - 0.035, [{ x: 0, w: 0.40, h: 0.42, lit: k }], { deep: 0.09, every: ev, wall: [WALL, 9, 0.3] }); m.use(zellige, 13).quad([-w1 / 2, 0, 0.004], [-0.23, 0, 0.004], [-0.23, 0.15, 0.004], [-w1 / 2, 0.15, 0.004]).quad([0.23, 0, 0.004], [w1 / 2, 0, 0.004], [w1 / 2, 0.15, 0.004], [0.23, 0.15, 0.004]); m.use(brass); m.quad([-w1 / 2, 0.47, 0.007], [w1 / 2, 0.47, 0.007], [w1 / 2, 0.482, 0.007], [-w1 / 2, 0.482, 0.007]); }); });
  each(m, () => m.in(0, 0.035, A1 / Math.cos(SIDE / 2) + 0.004, 0, () => m.use(stone, 0.9).lathe([[0.040, 0], [0.040, 0.03], [0.026, 0.045], [0.024, 0.44], [0.042, 0.50], [0.042, H1 - 0.03]], lite ? 8 : 12)), true);
  m.use(wood); band(m, A1, H1 - 0.005, A1 + 0.13, H1 - 0.02); m.use(tile); band(m, A1 + 0.15, H1 - 0.02, A2 + 0.01, Y2 + 0.01); m.use(brass); band(m, A1 + 0.152, H1 - 0.035, A1 + 0.152, H1 - 0.015);
  // ---- Jouj tab9at: l-wajiha (3 wjouh) = 6 rawatib, l-wjouh lakhrin = 9was w machrabiyat
  const floor = (y: number, up: boolean) => each(m, (k) => m.in(0, y, A2, 0, () => {
    const col = FACE.indexOf(k);
    if (col >= 0) {
      m.arcade(w2, F, [-1, 1].map((s) => ({ x: s * WX, w: W, h: H, y: WY, back: false })), { deep: 0.12, every: ev, wall: [WALL, (up ? 0 : 3) + col, 0.05] });
      const fr = (x: number, q: number, w: number, h: number, z = 0.005) => m.quad([x, q, z], [x + w, q, z], [x + w, q + h, z], [x, q + h, z]); m.use(zellige, 17); fr(-0.300, 0.050, 0.60, 0.042); fr(-0.300, 0.508, 0.60, 0.042); fr(-0.300, 0.092, 0.030, 0.416); fr(0.270, 0.092, 0.030, 0.416); fr(-0.015, 0.092, 0.030, 0.416);
      m.use(brass); fr(-0.305, 0.045, 0.61, 0.007, 0.009); fr(-0.305, 0.550, 0.61, 0.007, 0.009); fr(-0.305, 0.045, 0.007, 0.512, 0.009); fr(0.298, 0.045, 0.007, 0.512, 0.009);
    } else if (up && (k === 2 || k === 6)) { // Machrabiya: cherjem kharej mn khcheb m-chebbek
      m.use(WALL, 9, 0.05).quad([-w2 / 2, 0, 0], [w2 / 2, 0, 0], [w2 / 2, F, 0], [-w2 / 2, F, 0]);
      m.in(0, 0.10, 0.075, 0, () => { m.use(wood).box(0.42, 0.03, 0.17); m.in(0, 0.03, 0, 0, () => { m.use(LATTICE).box(0.38, 0.32, 0.15); m.use(wood); [-1, 1].forEach((x) => m.in(x * 0.19, 0, 0.075, 0, () => m.box(0.022, 0.32, 0.022, { ao: 1 }))); m.in(0, 0.32, 0, 0, () => { m.use(wood).box(0.43, 0.025, 0.18); m.in(0, 0.025, 0, 0, () => m.use(tile).hip(0.47, 0.23, 0.09, 0.28)); }); }); m.use(wood); [-0.13, 0.13].forEach((x) => m.in(x, -0.07, -0.035, 0, () => m.box(0.03, 0.075, 0.08, { taper: 1 }))); });
    } else m.arcade(w2, F, [{ x: 0, w: 0.30, h: 0.40, y: 0.08, lit: 12 }], { deep: 0.06, every: ev + 1, wall: [WALL, 9, 0.1] });
  }));
  floor(Y2, false); floor(Y2 + F, true);
  m.use(sebka, 10); band(m, A2 + 0.010, Y2 + F - 0.032, A2 + 0.010, Y2 + F + 0.028); m.use(brass); [-0.036, 0.026].forEach((d) => band(m, A2 + 0.020, Y2 + F + d, A2 + 0.020, Y2 + F + d + 0.012));
  each(m, () => m.in(0, Y2, A2 / Math.cos(SIDE / 2) + 0.002, 0, () => m.use(stone, 0.9).lathe([[0.030, 0], [0.018, 0.03], [0.018, F - 0.07], [0.032, F - 0.03], [0.032, F + 0.03], [0.018, F + 0.06], [0.018, 2 * F - 0.09], [0.034, 2 * F - 0.03], [0.034, 2 * F]], lite ? 6 : 10)), true);
  // ---- Chrit d gebs m-n9och, chrarif, w ras l-bni d l-9obba
  m.use(sebka, 9); band(m, A2 + 0.012, YF - 0.005, A2 + 0.012, YF + 0.09); m.use(brass); band(m, A2 + 0.022, YF - 0.012, A2 + 0.022, YF + 0.004); band(m, A2 + 0.030, YF + 0.085, A2 + 0.030, YF + 0.105); m.use(stone, 0.8); lid(m, A2 + 0.03, YF + 0.105);
  each(m, () => m.in(0, YF + 0.105, A2 - 0.015, 0, () => m.use(plaster, 0.1).merlons(w2, 0.078, 5)));
  const dr = HINGE * DOME; m.use(zellige, 12); band(m, dr + 0.075, YF + 0.105, dr + 0.06, YD - 0.02); m.use(brass); band(m, dr + 0.085, YD - 0.035, dr + 0.085, YD - 0.005); band(m, dr + 0.09, YF + 0.105, dr + 0.09, YF + 0.13); m.use(FLOOR, 1); lid(m, dr + 0.08, YD - 0.012);
  // ---- L-bab: riwaq sghir kharej, t7t t-tab9a l-lewla (bach ma y-ghetti 7ta cherjem)
  m.in(0, 0, A1 + 0.13, 0, () => {
    const pw = 0.66, ph = 0.60; m.arcade(pw, ph, [{ x: 0, w: 0.38, h: 0.47, y: 0.045, back: false }], { deep: 0.16, every: lite ? 3 : 2, wall: [WALL, 9, 0.1] }); m.in(0, 0, -0.10, 0, () => m.use(plaster, 0.2).box(pw, ph, 0.20, { faces: "lr" }));
    m.use(zellige, 13).quad([-0.31, 0, 0.005], [-0.225, 0, 0.005], [-0.225, 0.30, 0.005], [-0.31, 0.30, 0.005]).quad([0.225, 0, 0.005], [0.31, 0, 0.005], [0.31, 0.30, 0.005], [0.225, 0.30, 0.005]).quad([-0.31, 0.535, 0.005], [0.31, 0.535, 0.005], [0.31, 0.585, 0.005], [-0.31, 0.585, 0.005]);
    m.use(brass); [[-0.32, 0, 0.011, 0.595], [0.309, 0, 0.011, 0.595], [-0.32, 0.525, 0.64, 0.010], [-0.32, 0.588, 0.64, 0.010]].forEach(([x, y, w, h]) => m.quad([x, y, 0.010], [x + w, y, 0.010], [x + w, y + h, 0.010], [x, y + h, 0.010]));
    m.in(0, ph, -0.09, 0, () => { m.use(wood).box(pw + 0.09, 0.024, 0.28); m.in(0, 0.024, 0, 0, () => m.use(tile).hip(pw + 0.14, 0.34, 0.11, 0.5)); }); [0.055, 0.028].forEach((h, i) => m.in(0, 0, 0.035 + i * 0.05, 0, () => m.use(stone, 0.7).box(0.46 + i * 0.10, h, 0.07)));
  });
  return m.build();
};
/** Nos dyal deffa b 9ews: l-mfasel f x = 0 */
const leafGeometry = (w: number, h: number, d: number) => { const half = ARCH.horseshoe.pts.filter(([x]) => x <= 0.5001).map(([x, y]) => new Vector2(x * w, (1 - y) * h)); return new ExtrudeGeometry(new Shape([...half, new Vector2(w / 2, h), new Vector2(w / 2, 0)]), { depth: d, bevelEnabled: false, curveSegments: 1 }); };
const petalGeometry = (lite: boolean) => new Mason().use(0).lathe([[0.50, 0], [0.545, 0.05], [0.572, 0.13], [0.560, 0.23], [0.500, 0.34], [0.400, 0.44], [0.285, 0.525], [0.165, 0.60], [0.070, 0.665], [0.004, 0.74]], lite ? 4 : 7, { from: -SIDE / 2, to: SIDE / 2 }).build();

const BUILD = "if (vO.y > uBuild) discard;", EDGE = "{ float d_ = uBuild - vO.y; e += vec3(1.0, 0.72, 0.30) * exp(-d_ * 26.0) * 2.2 * step(uBuild, 2.9); }";
const HEAD = "uniform float uBay[10], uBuild, uAmtDoor;";
const EXTRA = /* glsl */ `
else if (id > 23.5 && id < 24.5) { float g = vnoise(p * 34.0) * 0.6 + vnoise(p * 90.0) * 0.4; col = mix(uPlaster, uPlasterB, clamp(vM.z + 0.30 * smoothstep(0.35, 0.0, p.y), 0.0, 1.0)) * (0.90 + 0.16 * g); spec = 0.05; if (vM.y < 5.5) { vec2 a = vec2(abs(p.x) - ${WX.toFixed(3)}, p.y - ${(WY + 0.18).toFixed(3)}); e += col * vec3(1.0, 0.52, 0.17) * uBay[int(vM.y + 0.5)] * exp(-dot(a, a) * 15.0) * 1.25; } e += col * vec3(1.0, 0.50, 0.17) * uNight * (exp(-vO.y * 3.0) * 0.55 + 0.10); }
else if (id > 24.5 && id < 25.5) { vec2 q = vO.xz; vec4 z = zellige(q * 6.4); float w = (fwidth(q.x) + fwidth(q.y)) * 6.4, line = (1.0 - smoothstep(0.024, 0.024 + w * 1.4, z.x)) * smoothstep(1.1, 0.35, w), r = hash21(z.zw + 1.7), rad = length(q); col = mix(mix(vec3(0.46, 0.41, 0.28), vec3(0.012, 0.165, 0.112), smoothstep(0.1, 0.6, z.y)) * (0.80 + 0.35 * r), vec3(0.70, 0.50, 0.20), line * 0.85); spec = 0.4;
  if (vM.y > 0.5) { e = vec3(1.0, 0.58, 0.20) * (0.10 + 0.75 * uAmtDoor) * exp(-rad * 3.2); } else { float d = abs(atan(q.x, q.y)) / 0.78539816, on = uBay[9] * 0.8 + uBay[8] * exp(-d * d * 7.0); d = 0.0; e = col * vec3(1.0, 0.56, 0.20) * on * exp(-d * d * 14.0) * exp(-max(rad - 0.95, 0.0) * 3.4) * 1.5; } }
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
const MOTE_V = "attribute vec4 aR; uniform float uTime, uPt, uAmt; varying float vA; void main() { float t = uTime * (0.05 + 0.05 * aR.w) + aR.x * 6.2831853, r = 0.9 + 1.1 * aR.y; vec3 p = vec3(sin(t) * r, 0.15 + aR.z * 2.6 + 0.12 * sin(uTime * 0.7 + aR.x * 30.0), cos(t) * r); vA = (0.35 + 0.65 * sin(uTime * (0.8 + aR.w) + aR.x * 40.0)) * uAmt; vec4 w = modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = uPt * (0.5 + aR.w); }";
const MOTE_F = "varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.80, 0.42) * max(vA, 0.0) * (smoothstep(0.5, 0.0, d) * 0.4 + smoothstep(0.16, 0.05, d)), 0.0); }";

export const makeBayt: StageMake<BaytData> = (env): StagePiece<BaytData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new PerspectiveCamera(24, 1, 0.5, 60), root = new Group(), lite = env.lite, V3 = (x = 0, y = 0, z = 0) => ({ value: new Vector3(x, y, z) }); scene.add(root);
  const G = { uTime: T.time, uSunCol: V3(), uSky: V3(), uFloor: V3(), uNight: { value: 0 }, uScale: { value: 1.7 }, uLit: { value: new Array<number>(16).fill(0) }, uBay: { value: new Array<number>(10).fill(0) }, uBuild: { value: -2 }, uAmtDoor: { value: 0 }, uPlaster: V3(0.90, 0.80, 0.62), uPlasterB: V3(0.68, 0.51, 0.32), uSway: { value: 1 }, uAt: { value: Array.from({ length: 8 }, () => new Vector4(0, 0, 0, 1)) }, uGrow: { value: Array.from({ length: 8 }, () => new Vector3()) }, uE: { value: 0 }, uPhase: { value: 0 }, uPt: { value: 5 }, uAmt: { value: 0 } };
  const geo = bin.keep(baytGeometry(lite)), shade = bin.keep(newShade(env.renderer, [{ geo, like: root }], lite ? 768 : 1536)), U = { ...G, ...shade.uniforms }, add = <M extends Mesh>(m: M, to: Group | Scene = root, order = 0) => { m.frustumCulled = false; m.renderOrder = order; to.add(m); return m; };
  add(new Mesh(geo, bin.keep(masonMaterial(U, { fine: !lite, head: HEAD, extra: EXTRA, pre: BUILD, post: EDGE }))));
  const plants = add(new Mesh(bin.keep(plantsGeometry(lite)), bin.keep(masonMaterial(U, { fine: false, vert: PLANT_V, extra: HUES })))); const lit2 = (f: string, vert = LEAF_V) => T.mat(SUNLIGHT + f, U, { vert, side: DoubleSide });
  const inst = (g: BufferGeometry, f: string, n: number) => { const on = new InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute("aOn", on); const mesh = add(bin.keep(new InstancedMesh(bin.keep(g), lit2(f), n))); return { mesh, on }; };
  const leaves = inst(leafGeometry(W, H, 0.010), LEAF_F(false), 24), doors = inst(leafGeometry(0.38, 0.47, 0.016), LEAF_F(true), 2), petals = inst(petalGeometry(lite), PETAL_F, 8), room = new PlaneGeometry(1, 1); room.translate(0, 0.5, 0); const rooms = inst(room, ROOM_F, 13);
  const star = add(new Mesh(bin.keep(kewkebGeometry()), T.mat(STAR_F, { uE: G.uE }, { ...T.two })));
  const flat = bin.keep(new PlaneGeometry(1, 1)); flat.rotateX(-Math.PI / 2); const spotA = new InstancedBufferAttribute(new Float32Array(16), 2); flat.setAttribute("aS", spotA); const spots = add(bin.keep(new InstancedMesh(flat, T.mat(SPOT_F, {}, { vert: SPOT_V, ...T.soft }), 8)), root, 1);
  const pts = (n: number, vert: string, frag: string, u: Record<string, { value: unknown }>) => { const g = bin.keep(new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aR", new BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4)); const p = new Points(g, T.mat(frag, u, { vert, ...T.soft })); p.frustumCulled = false; p.renderOrder = 9; root.add(p); return p; };
  const uBurst = { value: new Vector4() }, uAge = { value: 9 }; pts(lite ? 22 : 46, MOTE_V, MOTE_F, { uPt: G.uPt, uAmt: G.uAmt }); pts(lite ? 34 : 70, DUST_V, DUST_F, { uBurst, uAge, uPt: G.uPt });
  const board = (f: string, order: number, u: Record<string, { value: unknown }>, o: object = {}) => add(new Mesh(bin.keep(new PlaneGeometry(1, 1)), T.mat(f, u, { ...T.soft, ...o })), scene, order);
  const aura = board(AURA_F, -10, { uNight: G.uNight }), disc = board(DISC_F, -9, { uNight: G.uNight, uPhase: G.uPhase }), beam = board(BEAM_F, 8, { uE: G.uE });

  // Blassat tabtin (f l-maquette)
  const m4 = new Matrix4(), r4 = new Matrix4(), face4 = Array.from({ length: 8 }, (_, k) => new Matrix4().makeRotationY(k * SIDE)), v = new Vector3(), q = new Vector3(), sun = new Vector3();
  const at = (k: number, x: number, y: number, z: number) => m4.copy(face4[k]).multiply(r4.makeTranslation(x, y, z));
  for (let b = 0; b < 6; b++) for (let j = 0; j < 2; j++) rooms.mesh.setMatrixAt(b * 2 + j, at(faceOf(b), (j ? 1 : -1) * WX, floorOf(b) + WY - 0.01, A2 - 0.128).multiply(r4.makeScale(W * 1.1, H * 1.05, 1)));
  rooms.mesh.setMatrixAt(12, at(0, 0, 0.04, A1 - 0.03).multiply(r4.makeScale(0.44, 0.52, 1))); rooms.on.setXY(12, 0, 1);
  PLANT_ORDER.forEach((id, i) => G.uAt.value[i].set(spot[i].x, id === "wudu" ? 0.0 : 0.072, spot[i].z, id === "wudu" ? 0.60 : id === "witr" ? 0.56 : id === "masjid" ? 0.66 : id === "duha" ? 0.52 : 0.54));

  let data: BaytData = { bays: [0, 0, 0, 0, 0, 0], plants: [0, 0, 0, 0, 0, 0, 0, 0], count: 0, aim: -1, go: 0, zoom: false, dir: "ltr", angle: 0, alt: 0.4, phase: 0.3, knock: 0 }, first = true, clock = 0, stamp = 9;
  let base = 0, vel = 0, goal = 0, hold = 0, swayK = 1, tx = 0, high = 1.25, zoomT = 0, zoom = 0, p = 0, shake = 0, angle = 0, alt = 0.4, dist = 12, aspect = 1, w = 1, dragging = false;
  const open: Spring[] = Array.from({ length: 12 }, () => ({ x: 0, v: 0 })), lit = new Float32Array(12), since = new Float32Array(6).fill(9), gate: Spring = { x: 0, v: 0 }, bloom: Spring = { x: 0, v: 0 }, grow: Spring[] = Array.from({ length: 8 }, () => ({ x: 0, v: 0 })), young = new Float32Array(8), call = new Float32Array(8), castM = new Matrix4(), castInv = new Matrix4(), ray = new Raycaster(), nd = new Vector2();
  /** S-sala d kol khana: f l-3arbiya kol saff m9loub (b7al les boutons) */
  const bayAt = (slot: number) => (data.dir === "rtl" ? Math.floor(slot / 3) * 3 + 2 - (slot % 3) : slot), clampA = (v: number, m: number) => Math.min(m, Math.max(-m, v));
  /** Mil khfif jihet li t-9as: l-wajiha dima bayna. N-nabat li f j-jnab kay-ji 9eddam */
  const lean = (aim: number) => { if (aim >= 10 && aim < 18) { const a = spot[aim - 10].a; return -(a - clampA(a, 0.7)) - clampA(a, 0.7) * 0.35; } if (aim >= 0 && aim < 6) return -((bayAt(aim) % 3) - 1) * 0.42; return 0; };
  return {
    scene, cam,
    set: (d) => {
      if (!first) { d.bays.forEach((b, i) => { if ((b === 1) !== (data.bays[i] === 1)) since[i] = 0; }); if (d.knock !== data.knock) shake = 1; d.plants.forEach((s, i) => { if (s === 1 && data.plants[i] !== 1) { const c = G.uAt.value[i]; uBurst.value.set(c.x, c.y, c.z, c.w); uAge.value = 0; } }); }
      const kick = !first && d.go !== data.go; data = d; if (kick) { goal = lean(d.aim); hold = 2.8; vel = 0; base -= Math.round(base / (Math.PI * 2)) * Math.PI * 2; if (d.zoom) zoomT = 2.6; }
      if (first) { p = d.count / 12; angle = d.angle; alt = d.alt; first = false; } G.uPhase.value = d.phase;
    },
    size: (a, b) => { w = a; aspect = a / b; cam.aspect = aspect; cam.updateProjectionMatrix(); const t = 2 * Math.tan((cam.fov * Math.PI) / 360); dist = Math.max(3.70 / (t * aspect), 4.04 / t); shade.stale(); stamp = 9; },
    pick: (x, y) => {
      ray.setFromCamera(nd.set(x, y), cam); root.updateMatrixWorld(true); const o = v.copy(ray.ray.origin).applyMatrix4(r4.copy(root.matrixWorld).invert()), dir = q.copy(ray.ray.direction).transformDirection(r4); let best = 1e9, hit: [string, number] | null = null;
      for (let i = 0; i < 8; i++) { const c = G.uAt.value[i], r = 0.27, ox = o.x - c.x, oy = o.y - 0.32, oz = o.z - c.z, b = ox * dir.x + oy * dir.y + oz * dir.z, dd = b * b - (ox * ox + oy * oy + oz * oz - r * r); if (dd > 0) { const t = -b - Math.sqrt(dd); if (t > 0 && t < best) { best = t; hit = ["plant", i]; } } }
      for (let n = 0; n < 7; n++) { const door = n === 6, k = door ? 0 : faceOf(n), nx = Math.sin(k * SIDE), nz = Math.cos(k * SIDE), den = nx * dir.x + nz * dir.z, A = door ? A1 + 0.13 : A2, y0 = door ? 0 : floorOf(n), y1 = door ? 0.62 : y0 + F; if (den >= -0.05) continue; const t = (A - (nx * o.x + nz * o.z)) / den, px = o.x + dir.x * t, py = o.y + dir.y * t, pz = o.z + dir.z * t, u = px * nz - pz * nx; if (t < best && Math.abs(u) < T8 * A && py > y0 && py < y1) { best = t; hit = door ? ["door", 0] : ["bay", bayAt(n)]; } }
      return hit;
    },
    frame: (dt, t, hand: StageHand) => {
      T.time.value = t; clock += dt; const calm = env.calm; let live = clock < 3.2;
      // ---- D-dawra: l-yed, mn b3d l-3otla (inertie), mn b3d kat-rje3 l l-9eddam bo7dha. Bla l-yed: ghir mil khfif (l-3om9 kay-ban, w ch-chrajem ma kay-hrbou-ch)
      if (hand.down && Math.abs(hand.pull) > 3) dragging = true; if (!hand.down) dragging = false;
      if (dragging) { const step = (hand.dx / Math.max(300, w)) * 4.6; base += step; vel = mix(vel, step / Math.max(dt, 0.004), 0.35); hold = 1.6; zoomT = 0; goal = base; live = true; }
      else if (Math.abs(vel) > 0.35) { base += vel * dt; vel = damp(vel, 0, 2.6, dt); goal = base; live = true; }
      else { vel = 0; hold -= dt; if (hold <= 0) goal = Math.round(base / (Math.PI * 2)) * Math.PI * 2; const was = base; base = damp(base, goal, calm ? 2.4 : 3.4, dt); if (Math.abs(base - was) > 4e-4) live = true; }
      swayK = damp(swayK, dragging || Math.abs(vel) > 0.1 ? 0 : 1, 2, dt); const intro = 1 - ease(clock / 2.3), scroll = clamp(hand.scroll), yaw = base + Math.sin(t * 0.55) * 0.20 * swayK * (calm ? 0.75 : 1) * (1 - 0.7 * zoom) + scroll * 0.5 + intro * (calm ? 0.5 : 2.5); root.rotation.y = yaw; root.position.y = Math.sin(t * 0.8) * 0.022; root.updateMatrixWorld(true);
      // ---- L-camera
      zoomT -= dt; zoom = damp(zoom, zoomT > 0 ? 1 : 0, zoomT > 0 ? 2.8 : 1.6, dt); if (zoom > 0.01 && zoom < 0.99) live = true; const bay = data.aim >= 0 && data.aim < 6 ? bayAt(data.aim) : -1; if (bay >= 0 && zoomT > 0) { tx = ((bay % 3) - 1) * 0.34; high = floorOf(bay) + 0.32; } const pitch = 0.235 + scroll * 0.42 + hand.lookY * 0.05, az = hand.lookX * 0.10, wide = w > 700, d = dist * mix(1, wide ? 0.88 : 0.70, zoom) * (1 + intro * 0.10), ty = mix(1.11, high, zoom * (wide ? 0.25 : 1)) + scroll * 0.1, cx = tx * zoom * (wide ? 0.3 : 1); cam.position.set(cx + Math.sin(az) * Math.cos(pitch) * d, ty + Math.sin(pitch) * d, Math.cos(az) * Math.cos(pitch) * d); cam.lookAt(cx, ty, 0); cam.updateMatrixWorld(true); G.uPt.value = (w * env.renderer.getPixelRatio() * 0.055) / Math.max(1, d * 0.09) * 0.5;
      // ---- D-dow d s-sa3a
      const was = alt; angle = damp(angle, data.angle, 3.2, dt); alt = damp(alt, data.alt, 3.2, dt); if (Math.abs(was - alt) > 4e-4) live = true; const power = lightFrom(sun, angle * 0.82, alt, 0.82), hour = hourAt(alt), night = nightAt(alt), boost = 1 + 0.75 * night; G.uNight.value = night; G.uSunCol.value.set(hour.sun[0], hour.sun[1], hour.sun[2]).multiplyScalar(hour.power * (0.25 + 0.75 * power) * boost); G.uSky.value.set(hour.sky[0], hour.sky[1], hour.sky[2]).multiplyScalar(1 + 0.45 * night); G.uFloor.value.set(hour.floor[0], hour.floor[1], hour.floor[2]).multiplyScalar(1 + 0.4 * night);
      const turnBy = lite ? 0.045 : 0.014, mark = Math.round(yaw / turnBy); if (mark !== stamp || clock < 0.1) { stamp = mark; v.set(0, 1.0 + root.position.y, 0); shade.cast(sun, v, 2.42, mark); castM.copy(shade.uniforms.uShadeM.value as Matrix4); castInv.copy(root.matrixWorld); }
      (shade.uniforms.uShadeM.value as Matrix4).copy(castM).multiply(castInv).multiply(r4.copy(root.matrixWorld).invert());
      // ---- L-bni kay-tla3 mn l-ard f d-dkhla
      const rise = calm ? ease(clock / 1.2) : ease((clock - 0.15) / 1.9); G.uBuild.value = mix(-1.2, 3.6, rise); const up = (y: number) => clamp((G.uBuild.value - y) * 4); G.uAmt.value = up(1) * (0.35 + 0.65 * night);
      // ---- Ch-chrajem
      const B = G.uBay.value, L = G.uLit.value; for (let i = 0; i < 6; i++) since[i] += dt;
      for (let n = 0; n < 6; n++) {
        const i = bayAt(n), s = data.bays[i], breathe = 0.5 + 0.5 * Math.sin(t * 2.1 + n), late = clock < 1.7 + n * 0.12, f = faceOf(n), y = floorOf(n), size = up(y + 0.2);
        for (let j = 0; j < 2; j++) {
          const q_ = n * 2 + j, o = open[q_], side = j ? 1 : -1, wait = late || since[i] < (zoomT > 0 ? 0.35 : 0) + j * 0.14; if (!wait || s !== 1) { if (spring(o, s === 1 ? 1.95 : s === 2 ? 0.30 + 0.16 * breathe : 0, s === 1 ? 30 : 46, s === 1 ? 5.2 : 9, dt)) live = true; } const to = s === 1 && !wait ? 1 : s === 2 ? 0.45 + 0.35 * breathe : s === 0 ? 0.05 : 0.015; lit[q_] = damp(lit[q_], to, 4, dt); rooms.on.setX(q_, lit[q_] * size);
          // L-warqa l-barraniya kat-t-lse9 m3a l-7it; d-dakhlaniya kat-dkhel l l-bit (bin jouj chrajem ma kaynach blassa l jouj wra9)
          for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, out = g === side, id = q_ * 2 + e; at(f, side * WX + g * (W / 2), y + WY, A2 + (out ? 0.008 : -0.004)).multiply(r4.makeRotationY(out ? g * o.x : -g * o.x * 0.78)).multiply(r4.makeScale(-g * size, size, size)); leaves.mesh.setMatrixAt(id, m4); leaves.on.setXY(id, lit[q_] * clamp(o.x), s === 2 ? lit[q_] : 0); }
        }
        B[n] = (lit[n * 2] + lit[n * 2 + 1]) * 0.5 * (0.45 + 0.55 * night);
      }
      for (let k = 1; k < 8; k++) L[k] = 0.12 + 0.75 * night + 0.35 * p; L[12] = 0.10 + 0.60 * night; B[9] = 0.10 + 0.75 * night; L[10] = 0.5 + night; L[11] = 0.25 + 1.2 * night;
      // ---- L-bab, l-9obba, l-kewkeb
      p = damp(p, data.count / 12, 1.8, dt); if (Math.abs(p - data.count / 12) > 0.002) live = true; const full = data.count >= 12 && clock > 2; shake = Math.max(0, shake - dt * 1.8); if (shake) live = true; if (spring(gate, p * p * 1.6 + shake * 0.07 * Math.sin(shake * 34), 22, 5, dt)) live = true; if (spring(bloom, full ? 1 : 0, full ? 9 : 26, full ? 3.3 : 9, dt)) live = true; rooms.on.setX(12, (0.12 + 0.95 * p) * up(0.3)); B[8] = 0.12 + 0.9 * p; G.uAmtDoor.value = Math.max(p * 0.5, bloom.x);
      for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, s = up(0.6); at(0, g * 0.19, 0.045, A1 + 0.02).multiply(r4.makeRotationY(-g * gate.x)).multiply(r4.makeScale(-g * s, s, s)); doors.mesh.setMatrixAt(e, m4); doors.on.setXY(e, clamp(gate.x) * 0.25, 0); }
      const crack = p * 0.13 + 0.012 * Math.sin(t * 1.3) * p, close = up(YD); for (let i = 0; i < 8; i++) { const o = crack + Math.max(0, bloom.x) * (1.12 + (i % 2) * 0.13); at(i, 0, YD - 0.01, HINGE * DOME).multiply(r4.makeRotationX(o)).multiply(r4.makeScale(DOME * close, DOME * close, DOME * close)).multiply(r4.makeTranslation(0, 0, -HINGE)); petals.mesh.setMatrixAt(i, m4); petals.on.setXY(i, 0.15 + 1.1 * Math.max(p * 0.6, clamp(bloom.x)), 0); }
      const b1 = clamp(bloom.x, 0, 1.2); star.position.set(0, YD + mix(0.77, 0.72 + 0.03 * Math.sin(t * 1.7), b1) + crack * 0.4, 0); star.rotation.y = t * 0.7; star.scale.setScalar(close * mix(0.56, 1.15, b1)); G.uE.value = damp(G.uE.value, 0.10 + 0.25 * p + 0.8 * b1, 3, dt);
      // ---- L-ghers
      for (let i = 0; i < 8; i++) { const s = data.plants[i], g = grow[i], late = clock < 1.5 + i * 0.09, h = up(0.1); if (spring(g, s === 1 && !late ? 1 : 0, s === 1 ? 24 : 60, s === 1 ? 4.6 : 13, dt)) live = true; young[i] = damp(young[i], s === 1 ? 0 : (s === 3 ? 1.0 : s === 2 ? 1.9 : 1.5) * h, 5, dt); call[i] = damp(call[i], s === 2 ? 1 : 0, 5, dt); G.uGrow.value[i].set(Math.max(0, g.x) * h, young[i], call[i]); const c = G.uAt.value[i], z = 0.24 + 0.42 * clamp(g.x); m4.makeScale(z, 1, z).setPosition(c.x, i === 4 ? 0.082 : 0.076, c.z); spots.setMatrixAt(i, m4); spotA.setXY(i, (0.35 + 0.55 * clamp(g.x)) * h * (i === 4 ? 0 : 1), call[i] * h); }
      if (uAge.value < 2) { uAge.value += dt; live = true; }
      // ---- Mora l-maquette
      const S = 6.0 * (1 + intro * 0.2); aura.position.copy(cam.position).setY(cam.position.y - ty).multiplyScalar(-2.6 / d); aura.position.y += ty; aura.scale.set(S, S, 1); aura.quaternion.copy(cam.quaternion); const orbit = clampA(angle, 1.75) * 0.8; disc.position.set(Math.sin(orbit) * 1.45, 0.85 + Math.cos(orbit) * 1.75, -1.5); if (night > 0.5) disc.position.set(-1.12, 2.62, -1.5); disc.scale.setScalar(night > 0.5 ? 1.4 : 1.25); disc.quaternion.copy(cam.quaternion); beam.position.set(0, YD + 0.70, 0); beam.scale.set(1.7, 1.40, 1); beam.visible = b1 > 0.02 || p > 0.05;
      [leaves, doors, petals, rooms].forEach((x) => { x.mesh.instanceMatrix.needsUpdate = x.on.needsUpdate = true; }); spots.instanceMatrix.needsUpdate = spotA.needsUpdate = true; plants.visible = clock > 0.3;
      return live;
    },
    dispose: () => { bin.empty(); T.empty(); },
  };
};
