// R-riad (3D): 8 nabtat f 4 ahwad, sa9yat l-ma b chkel salib, khessa f l-west, w riwaq b 9ermoud khder mn l-lour. T-dir 3ibada: n-nebta dyalha
// kat-tla3 mn l-ard b ressort w kat-newwer. L-blassa d kol nebta kat-t-9ra mn DOM ([data-plot]): tilifoun / PC / 3arbiya bla 7sab zayed.
//  - Ga3 n-nabat = geometrie wa7da + shader wa7ed (l-kobr f l-GPU: uGrow), 5 draw calls kolchi.
import { BufferAttribute, BufferGeometry, DataTexture, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Points, Scene, Vector2, Vector3, Vector4 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { Spring, WindowCamera, clamp, damp, newBin, spring } from "../kit";
import { Mason, MAT, masonMaterial } from "../mason";
import { spotsIn } from "../place";
import { toolbox } from "../today/studio";

/** 0 = mazal, 1 = tdarat, 2 = we9tha daba, 3 = mazal ma wsel we9tha. T-tertib = PLANT_ORDER */
export interface RiadData { plots: number[]; dir: string }
export const PLANT_ORDER = ["duha", "asr", "witr", "qiyam", "wudu", "masjid", "sadaqa", "quran"] as const;
const N = 8, PITCH = 0.74;
const { plaster, tile, zellige, brass, wood, water, leaf, stone, soil, sebka } = MAT;
/** Alwan zaydin (id 21): 0 chems, 1 zerri3a, 2 byed, 3 wardi, 4 sboul, 5 utrujja, 6 lme3za, 7 zitoun */
const HUE = 21;

type Draw = (m: Mason) => void;
const petal = (m: Mason, len: number, wide: number, lift: number) => m.tri([-wide / 2, 0.0, len * 0.35], [wide / 2, 0.0, len * 0.35], [0, lift, len], [[0, 0.4], [1, 0.4], [0.5, 1]]).tri([0, -lift * 0.1, 0], [wide / 2, 0, len * 0.35], [-wide / 2, 0, len * 0.35], [[0.5, 0], [1, 0.4], [0, 0.4]]);
const blade = (m: Mason, x: number, y: number, z: number, ry: number, len: number, wide: number, up: number) => m.in(x, y, z, ry, () => petal(m, len, wide, up));
const crown = (m: Mason, balls: [number, number, number, number][], seg: number) => { m.use(leaf, 0.7); balls.forEach(([x, y, z, r]) => m.in(x, y, z, x * 9 + z * 5, () => m.ball(r, seg))); };

const PLANTS: Record<(typeof PLANT_ORDER)[number], (seg: number) => Draw> = {
  duha: () => (m) => {
    m.use(HUE, 6).lathe([[0.022, 0], [0.018, 0.5], [0.014, 0.92]], 7); m.use(leaf, 0.9); [[0.25, 0.4], [0.40, 2.5], [0.55, 4.6], [0.68, 1.2]].forEach(([y, a]) => blade(m, 0, y, 0, a, 0.30, 0.15, 0.10));
    m.down(0, 0.93, 0.02, 0.12, 1, 1.02); for (let k = 0; k < 2; k++) for (let i = 0; i < 15; i++) { m.use(HUE, 0, k); m.in(0, 0.012 * k, 0, ((i + k * 0.5) / 15) * Math.PI * 2, () => { m.tri([-0.045, 0, 0.12], [0.045, 0, 0.12], [0, 0.03, 0.29 - k * 0.03], [[0, 0], [1, 0], [0.5, 1]]); }); }
    m.use(HUE, 1).lathe([[0.135, 0.0], [0.125, 0.035], [0.06, 0.052], [0, 0.050]], 18); m.up();
  },
  asr: (seg) => (m) => {
    m.use(wood, 0).lathe([[0.10, 0], [0.065, 0.10], [0.052, 0.26], [0.070, 0.40]], 9, { flute: 2.2 }); [[0.7, 0.14], [-0.8, 0.16]].forEach(([rz, l]) => { m.down(0, 0.34, 0, 0, 1, 0, rz); m.lathe([[0.034, 0], [0.018, l + 0.08]], 6); m.up(); });
    crown(m, [[0, 0.46, 0, 0.20], [-0.21, 0.40, 0.04, 0.155], [0.21, 0.42, -0.02, 0.16], [0.08, 0.62, 0.05, 0.15], [-0.10, 0.60, -0.08, 0.14], [0.05, 0.40, 0.16, 0.12]], seg);
    m.use(HUE, 7); [[-0.24, 0.45, 0.17], [0.05, 0.50, 0.26], [0.26, 0.50, 0.12], [0.12, 0.72, 0.18], [-0.12, 0.62, 0.10], [-0.06, 0.52, 0.19]].forEach(([x, y, z]) => m.in(x, y, z, 0, () => m.ball(0.024, 6)));
  },
  witr: () => (m) => { m.use(wood).box(0.06, 0.12, 0.06, { top: false }); m.in(0, 0.08, 0, 0, () => m.use(leaf, 0.35).lathe([[0.004, 0], [0.13, 0.14], [0.165, 0.40], [0.15, 0.74], [0.095, 1.08], [0.035, 1.34], [0.002, 1.46]], 14, { ao: 0.8, flute: 1.2 })); },
  qiyam: (seg) => (m) => {
    m.use(wood); [[-0.05, 0.3], [0.05, -0.3], [0, 0.05]].forEach(([x, rz]) => { m.down(x, 0, 0, 0, 1, 0, rz); m.lathe([[0.022, 0], [0.014, 0.42]], 6); m.up(); }); crown(m, [[0, 0.30, 0, 0.21], [-0.20, 0.24, 0.05, 0.16], [0.20, 0.26, 0.03, 0.165], [0.04, 0.50, 0, 0.15]], seg);
    [[-0.22, 0.42, 0.18, 0.5], [0.02, 0.46, 0.24, 0.1], [0.24, 0.46, 0.17, -0.5], [0.12, 0.70, 0.13, -0.2], [-0.07, 0.68, 0.12, 0.3], [-0.31, 0.30, 0.14, 0.8], [0.13, 0.32, 0.22, -0.2], [0.33, 0.32, 0.12, -0.8], [-0.10, 0.28, 0.23, 0.3]].forEach(([x, y, z, a], j) => { m.use(HUE, 2); m.down(x, y, z, a, 1, 1.15); for (let i = 0; i < 5; i++) m.in(0, 0, 0, (i / 5) * Math.PI * 2 + j, () => m.tri([-0.020, 0, 0.012], [0.020, 0, 0.012], [0, 0.012, 0.072], [[0, 0], [1, 0], [0.5, 1]])); m.use(HUE, 0).in(0, 0.004, 0, 0, () => m.ball(0.010, 5)); m.up(); });
  },
  wudu: () => (m) => {
    m.use(leaf, 1); [[0.25, 0.5, 0.11], [0.24, 2.7, 0.12], [0.26, 4.4, 0.10]].forEach(([d, a, r]) => m.in(Math.sin(a) * d, 0.118, Math.cos(a) * d, a, () => m.disc(r, 0, 14)));
    ([[8, 0.25, 0.05, 1.0, 3], [8, 0.215, 0.12, 0.62, 3], [6, 0.17, 0.17, 0.30, 2]] as const).forEach(([n, len, up, rx, hue], k) => { for (let i = 0; i < n; i++) { m.use(HUE, hue, k * 0.5); m.down(0, 0.125, 0, ((i + k * 0.5) / n) * Math.PI * 2, 1, -(1.2 - rx)); m.quad([-0.030, 0, 0.02], [0.030, 0, 0.02], [0.058, up * 0.3, len * 0.6], [-0.058, up * 0.3, len * 0.6], [[0.2, 0], [0.8, 0], [1, 0.6], [0, 0.6]]).tri([-0.058, up * 0.3, len * 0.6], [0.058, up * 0.3, len * 0.6], [0, up, len], [[0, 0.6], [1, 0.6], [0.5, 1]]); m.up(); } });
    m.use(HUE, 0).in(0, 0.14, 0, 0, () => m.lathe([[0.030, 0], [0.045, 0.05], [0, 0.06]], 10));
  },
  masjid: () => (m) => {
    m.use(wood); let x = 0, y = 0; for (let i = 0; i < 9; i++) { m.in(x, y, 0, i * 0.7, () => m.lathe([[0.052 - i * 0.002, 0], [0.066 - i * 0.002, 0.075], [0.050 - i * 0.002, 0.098]], 8)); y += 0.098; x += 0.004 * i; }
    for (let k = 0; k < 13; k++) { const a = (k / 13) * Math.PI * 2 + (k % 2) * 0.2, up = k % 3 === 0 ? 0.55 : k % 3 === 1 ? 0.25 : -0.05, L = 0.46; m.use(leaf, 0.5 + 0.4 * (k % 2)); m.in(x, y, 0, a, () => { let pz = 0, py = 0, pw = 0.02; for (let j = 1; j <= 7; j++) { const t = j / 7, z = L * (t - 0.12 * t * t), h = up * L * t * 1.3 - 0.62 * L * t * t, wd = 0.105 * Math.sin(Math.PI * (0.15 + 0.80 * t)); m.quad([-pw, py - pw * 0.4, pz], [0, py, pz], [0, h, z], [-wd, h - wd * 0.7, z - 0.015]).quad([0, py, pz], [pw, py - pw * 0.4, pz], [wd, h - wd * 0.7, z - 0.015], [0, h, z]); pz = z; py = h; pw = wd * 0.72; } }); }
    m.use(HUE, 4); [0.6, 2.4, 4.4].forEach((a) => m.in(x + Math.sin(a) * 0.08, y - 0.15, Math.cos(a) * 0.08, 0, () => { [[0, 0, 0], [0.03, 0.04, 0.01], [-0.03, 0.05, 0], [0, 0.08, 0.02]].forEach(([p, q, r]) => m.in(p, q, r, 0, () => m.ball(0.028, 6))); }));
  },
  sadaqa: () => (m) => {
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, out = k === 3 ? 0 : 0.20, h = 0.62 + 0.10 * ((k * 3) % 4) * 0.8; m.down(Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05, a, 1, out); m.use(HUE, 6).lathe([[0.010, 0], [0.007, h]], 5); m.use(HUE, 6); blade(m, 0, h * 0.35, 0, k * 1.9, 0.20, 0.035, 0.16); m.use(HUE, 4); for (let j = 0; j < 6; j++) for (let s = 0; s < 3; s++) m.in(0, h + j * 0.036, 0, (s / 3) * Math.PI * 2 + (j % 2) * 1.05, () => m.in(0, 0, 0.017, 0, () => m.lathe([[0.002, 0], [0.018, 0.022], [0.001, 0.056]], 5))); for (let s = 0; s < 5; s++) m.in(0, h + 0.10, 0, s * 1.26, () => m.tri([-0.003, 0, 0.012], [0.003, 0, 0.012], [0, 0.26, 0.055], [[0, 0], [1, 0], [0.5, 1]])); m.up(); }
  },
  quran: (seg) => (m) => {
    m.use(wood).lathe([[0.050, 0], [0.036, 0.18], [0.040, 0.36]], 8); crown(m, [[0, 0.32, 0, 0.23], [-0.20, 0.32, 0.03, 0.15], [0.20, 0.34, 0, 0.155], [0, 0.56, 0, 0.17]], seg);
    m.use(HUE, 5); [[-0.23, 0.38, 0.17], [0.02, 0.40, 0.25], [0.24, 0.42, 0.15], [0.10, 0.66, 0.15], [-0.10, 0.60, 0.16], [0.13, 0.30, 0.20]].forEach(([x, y, z]) => m.in(x, y - 0.05, z, 0, () => m.lathe([[0.004, 0], [0.034, 0.018], [0.046, 0.050], [0.036, 0.084], [0.012, 0.102], [0.002, 0.114]], 9)));
  },
};
/** Nebta sghira (9bel ma t-dar l-3ibada) */
const sprout: Draw = (m) => { m.use(HUE, 6).lathe([[0.012, 0], [0.009, 0.13]], 5); m.use(leaf, 1); [0.4, 3.6].forEach((a) => blade(m, 0, 0.12, 0, a, 0.16, 0.09, 0.09)); };

const plantsGeometry = (lite: boolean) => {
  const seg = lite ? 9 : 13, list = [...PLANT_ORDER.map((id, i) => ({ id: i, f: PLANTS[id](seg) })), ...PLANT_ORDER.map((_, i) => ({ id: i + N, f: sprout }))].map(({ id, f }) => { const m = new Mason(); f(m); return { id, g: m.build() }; });
  const out = new BufferGeometry(), idx: number[] = []; let base = 0; const parts: Record<string, Float32Array[]> = { position: [], normal: [], uv: [], aM: [], aP: [] };
  list.forEach(({ id, g }) => { const n = g.attributes.position.count; (["position", "normal", "uv", "aM"] as const).forEach((k) => parts[k].push(g.attributes[k].array as Float32Array)); parts.aP.push(new Float32Array(n).fill(id)); const ix = g.index!.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base); base += n; g.dispose(); });
  Object.entries(parts).forEach(([k, arr]) => { const all = new Float32Array(arr.reduce((s, x) => s + x.length, 0)); let at = 0; arr.forEach((x) => { all.set(x, at); at += x.length; }); out.setAttribute(k, new BufferAttribute(all, k === "uv" ? 2 : k === "aM" ? 4 : k === "aP" ? 1 : 3)); }); out.setIndex(idx); return out;
};
const PLANT_V = /* glsl */ `
attribute vec4 aM; attribute float aP; uniform vec4 uAt[8]; uniform vec3 uGrow[8]; uniform float uTime, uSway; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM;
void main() {
  bool young = aP > 7.5; int i = int(aP - (young ? 8.0 : 0.0) + 0.5); vec3 g = uGrow[i]; float s = young ? g.y : g.x; vM = aM; vUv = uv; vO = position; vec3 p = position;
  p.xz *= young ? 1.0 : 0.55 + 0.45 * min(s * s, 1.2); p *= s; float w = p.y * p.y * uSway; p.x += (sin(uTime * 1.15 + float(i) * 1.7) + 0.5 * sin(uTime * 2.7 + position.y * 3.0 + float(i))) * w * 0.030 + (young ? g.z * sin(uTime * 3.0 + float(i)) * p.y * 0.5 : 0.0); p.z += sin(uTime * 0.9 + float(i)) * w * 0.014;
  vec4 q = modelMatrix * vec4(p * uAt[i].w + uAt[i].xyz, 1.0); vP = q.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * q;
}`;
const HUES = /* glsl */ `else if (id > 20.5) {
  float h = floor(vM.y + 0.5), g = vnoise(vO.xy * 40.0); col = h < 0.5 ? mix(vec3(0.95, 0.46, 0.04), vec3(1.0, 0.74, 0.10), p.y) : h < 1.5 ? mix(vec3(0.10, 0.045, 0.012), vec3(0.26, 0.12, 0.03), step(0.5, fract(p.x * 26.0 + floor(p.y * 60.0) * 0.5))) : h < 2.5 ? vec3(0.92, 0.90, 0.78) : h < 3.5 ? mix(vec3(0.95, 0.72, 0.66), vec3(0.80, 0.26, 0.34), smoothstep(0.1, 1.0, p.y) * (1.0 - 0.5 * vM.z))
    : h < 4.5 ? mix(vec3(0.72, 0.42, 0.10), vec3(0.95, 0.66, 0.22), g) : h < 5.5 ? mix(vec3(0.90, 0.60, 0.04), vec3(1.0, 0.80, 0.16), g) : h < 6.5 ? vec3(0.13, 0.30, 0.08) : vec3(0.10, 0.12, 0.05);
  spec = h > 4.5 && h < 5.5 ? 0.5 : h > 6.5 ? 0.7 : 0.08; if (h > 1.5 && h < 3.5) e = col * 0.42; }`;
/** Dell t7t kol nebta + dayra d dhab l li we9tha daba */
const SPOT_V = "attribute vec2 aS; varying vec2 vUv, vS; void main() { vUv = uv; vS = aS; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }";
const SPOT_F = /* glsl */ `
varying vec2 vUv, vS; uniform float uTime; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q), a = exp(-dot((q - vec2(0.10, 0.05)) * 1.25, (q - vec2(0.10, 0.05)) * 1.25) * 3.4) * 0.72 * vS.x * smoothstep(1.0, 0.7, d); float t = fract(uTime * 0.45), r = smoothstep(0.05, 0.0, abs(d - 0.30 - 0.60 * t)) * (1.0 - t) + smoothstep(0.035, 0.0, abs(d - 0.52)) * 0.5; gl_FragColor = vec4(vec3(0.0, 0.012, 0.006) * a + vec3(1.0, 0.74, 0.34) * r * vS.y * 0.8, a); }`;
const DUST_V = "attribute vec4 aR; uniform vec4 uBurst; uniform float uAge, uPt; varying float vA; void main() { float t = clamp(uAge - aR.x * 0.25, 0.0, 1.5) / 1.2, e = 1.0 - exp(-t * 3.2), a = aR.y * 6.2831853; vec3 p = uBurst.xyz + uBurst.w * vec3(cos(a) * e * (0.25 + 0.45 * aR.w), 0.25 + 0.85 * aR.z + e * 0.35 - t * t * 0.45, sin(a) * e * (0.25 + 0.45 * aR.w)); vA = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.4, 1.0, t)); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); gl_PointSize = uPt * (0.5 + aR.w); }";
const DUST_F = "varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * vA * smoothstep(0.5, 0.05, d), 0.0); }";

export const makeRiad: Make<RiadData> = (env: Env): Piece<RiadData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), yard = new Group(), lite = env.lite; scene.add(yard); yard.rotation.x = PITCH;
  const none = bin.keep(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); none.needsUpdate = true;
  const G = { uTime: T.time, uSun: { value: new Vector3(-0.52, 0.72, 0.62).normalize() }, uSunCol: { value: new Vector3(1.40, 1.12, 0.72) }, uSky: { value: new Vector3(0.34, 0.44, 0.35) }, uFloor: { value: new Vector3(0.17, 0.20, 0.12) }, uShade: { value: none }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1, 0) }, uScale: { value: 1 }, uNight: { value: 0 }, uLit: { value: new Array<number>(16).fill(0.5) }, uPlaster: { value: new Vector3(0.86, 0.74, 0.52) }, uPlasterB: { value: new Vector3(0.72, 0.55, 0.33) }, uSway: { value: env.reduced ? 0.3 : 1 },
    uAt: { value: Array.from({ length: N }, () => new Vector4(0, 0, 0, 1)) }, uGrow: { value: Array.from({ length: N }, () => new Vector3()) } };
  const ground = new Mesh(new BufferGeometry(), bin.keep(masonMaterial(G, { fine: false }))); ground.frustumCulled = false; yard.add(ground);
  const plants = new Mesh(bin.keep(plantsGeometry(lite)), bin.keep(masonMaterial(G, { fine: false, vert: PLANT_V, extra: HUES }))); plants.frustumCulled = false; plants.renderOrder = 3; yard.add(plants);
  const flat = bin.keep(new PlaneGeometry(1, 1)); flat.rotateX(-Math.PI / 2); const spotA = new InstancedBufferAttribute(new Float32Array(N * 2), 2); flat.setAttribute("aS", spotA); const spots = bin.keep(new InstancedMesh(flat, T.mat(SPOT_F, {}, { vert: SPOT_V, ...T.soft }), N)); spots.frustumCulled = false; spots.renderOrder = 1; yard.add(spots);
  const D = lite ? 34 : 70, dg = bin.keep(new BufferGeometry()); dg.setAttribute("position", new BufferAttribute(new Float32Array(D * 3), 3)); dg.setAttribute("aR", new BufferAttribute(new Float32Array(D * 4).map(() => Math.random()), 4)); const uBurst = { value: new Vector4() }, uAge = { value: 9 }, uPt = { value: 5 }, dust = new Points(dg, T.mat(DUST_F, { uBurst, uAge, uPt }, { vert: DUST_V, ...T.soft })); dust.frustumCulled = false; dust.renderOrder = 9; yard.add(dust);

  let data: RiadData = { plots: [], dir: "" }, w = 1, h = 1, S = 90, first = true, clock = 0; const grow: Spring[] = Array.from({ length: N }, () => ({ x: 0, v: 0 })), young = new Float32Array(N), call = new Float32Array(N), m4 = new Matrix4(), e = new Vector3(), n = new Vector3(), v = new Vector3(), O = new Vector3();
  /** N9ta f l-écran (px mn l-west) -> blassa 3la l-ard (local) */
  const onFloor = (sx: number, sy: number) => { e.set(0, 0, cam.dist); n.set(0, Math.cos(PITCH), Math.sin(PITCH)); v.set(sx, sy, 0).sub(e); const t = (n.dot(O) - n.dot(e)) / n.dot(v); return yard.worldToLocal(v.multiplyScalar(t).add(e)); };
  const build = () => {
    const els = spotsIn(env.host, "[data-plot]"); if (els.length < N || w < 2) return;
    const sx = els.map((x) => x.x + x.w / 2 - w / 2), sy = els.map((x) => h / 2 - x.y - x.h * 0.94); S = els[0].w;
    cam.size(w, h, Math.max(1100, w * 3)); const mid = (sy[0] + sy[4]) / 2 - S * 0.05; O.set(0, mid, 0); yard.position.copy(O); yard.updateMatrixWorld(true);
    const at = els.map((_, i) => onFloor(sx[i], sy[i]).clone()); at.forEach((p, i) => { G.uAt.value[i].set(p.x, 0.03 * S, p.z, S * (sy[i] > mid ? 1.04 : 0.98)); });
    const back = at[0].z, front = at[4].z, U = S, m = new Mason(), Z = (z: number) => z / U, X = (x: number) => x / U, row = (r: number) => { const q = at.slice(r * 4, r * 4 + 4).map((p) => X(p.x)).sort((a, b) => a - b); return q; };
    const zB = Z(back), zF = Z(front), hw = Math.max(...row(0), ...row(1)) + 0.53, z1 = zF + 0.80, z0 = zB - 0.62;
    // L-ard: rkham b zellige, 7afa d n7as
    m.use(zellige, 3.0, -1).quad([-hw, 0, z1], [hw, 0, z1], [hw, 0, z0], [-hw, 0, z0], [[-hw, -z1], [hw, -z1], [hw, -z0], [-hw, -z0]], [0.6, 0.45]);
    m.use(zellige, 6).quad([-hw, -0.17, z1], [hw, -0.17, z1], [hw, 0, z1], [-hw, 0, z1]); m.use(brass).in(0, -0.012, z1, 0, () => m.box(hw * 2 + 0.03, 0.03, 0.05, { ao: 1 })); m.in(0, -0.19, z1, 0, () => m.box(hw * 2 + 0.03, 0.03, 0.05, { ao: 1 })); [-1, 1].forEach((s) => m.in(s * hw, -0.012, (z0 + z1) / 2, 0, () => m.box(0.05, 0.03, z1 - z0, { ao: 1 })));
    // Ahwad: jouj f kol saff, m-9ssoumin b sa9ya
    [0, 1].forEach((r) => { const q = row(r), z = r ? zF : zB, d = 0.92; [[q[0], q[1]], [q[2], q[3]]].forEach(([a, b]) => { const cx = (a + b) / 2, bw = b - a + 0.90; m.in(cx, 0, z + 0.02, 0, () => { m.use(stone, 0.6).box(bw, 0.055, d); m.use(zellige, 8).quad([-bw / 2 + 0.03, 0.056, d / 2 - 0.03], [bw / 2 - 0.03, 0.056, d / 2 - 0.03], [bw / 2 - 0.03, 0.056, -d / 2 + 0.03], [-bw / 2 + 0.03, 0.056, -d / 2 + 0.03]); m.use(leaf, 0.25).quad([-bw / 2 + 0.09, 0.060, d / 2 - 0.09], [bw / 2 - 0.09, 0.060, d / 2 - 0.09], [bw / 2 - 0.09, 0.060, -d / 2 + 0.09], [-bw / 2 + 0.09, 0.060, -d / 2 + 0.09]); }); }); });
    at.forEach((p, i) => m.in(X(p.x), 0.055, Z(p.z), 0, () => { if (PLANT_ORDER[i] === "wudu") { m.use(stone).star(0.40, 0.055); m.use(zellige, 14).star(0.375, 0.057); m.in(0, 0.058, 0, 0, () => m.use(water).star(0.335, 0.002)); } else { m.use(stone, 0.8).lathe([[0.20, 0], [0.20, 0.025], [0.175, 0.025]], 18); m.use(soil).disc(0.176, 0.018, 18); } }));
    // Sa9ya b chkel salib + khessa f l-west
    const zm = Z(onFloor(0, mid).z), chan = (x0: number, x1: number, za: number, zb: number) => { m.use(stone).quad([x0 - 0.05, 0.012, zb + 0.05], [x1 + 0.05, 0.012, zb + 0.05], [x1 + 0.05, 0.012, za - 0.05], [x0 - 0.05, 0.012, za - 0.05]); m.use(water).quad([x0, 0.016, zb], [x1, 0.016, zb], [x1, 0.016, za], [x0, 0.016, za], [[x0, zb], [x1, zb], [x1, za], [x0, za]]); };
    chan(-hw + 0.06, hw - 0.06, zm - 0.055, zm + 0.055); chan(-0.055, 0.055, z0 + 0.12, z1 - 0.06);
    m.in(0, 0, zm, 0, () => { m.use(stone).star(0.46, 0.09); m.use(zellige, 8).star(0.425, 0.094); m.in(0, 0.096, 0, 0, () => m.use(water).star(0.37, 0.002)); });
    // Riwaq mn l-lour: 9was w 9ermoud
    const aw = hw * 2 - 0.10, cnt = 9, st = aw / cnt; m.in(0, 0, z0 + 0.02, 0, () => { m.arcade(aw, 0.74, Array.from({ length: cnt }, (_, i) => ({ x: (i - (cnt - 1) / 2) * st, w: st * 0.70, h: 0.56, lit: i % 2 ? 1 : 2 })), { deep: 0.12, every: lite ? 5 : 3, wall: [plaster, 0.1] }); m.use(sebka, 9).quad([-aw / 2, 0.62, 0.004], [aw / 2, 0.62, 0.004], [aw / 2, 0.73, 0.004], [-aw / 2, 0.73, 0.004]); m.in(0, 0, -0.15, 0, () => m.use(plaster, 0.4).box(aw, 0.74, 0.29, { faces: "lr" })); m.in(0, 0.74, -0.08, 0, () => { m.use(wood).box(aw + 0.08, 0.022, 0.42); m.in(0, 0.022, 0, 0, () => m.use(tile).hip(aw + 0.14, 0.50, 0.19, aw - 0.3)); }); });
    ground.geometry.dispose(); ground.geometry = m.build(); ground.scale.setScalar(U); G.uScale.value = U; uPt.value = S * 0.11 * (cam.w ? w / cam.w : 1);
  };
  return {
    scene, cam,
    set: (d) => { const turned = d.dir !== data.dir; if (!first) d.plots.forEach((s, i) => { if (s === 1 && data.plots[i] !== 1) { const p = G.uAt.value[i]; uBurst.value.set(p.x, p.y, p.z, p.w); uAge.value = 0; } }); data = d; if (turned && !first) requestAnimationFrame(() => { build(); env.wake(0.6); }); },
    size: (a, b) => { w = a; h = b; build(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 2.2; cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.55 + (env.reduced ? 0 : Math.sin(t * 0.25) * S * 0.16), hand.on * clamp(hand.y, -h / 2, h / 2) * 0.30);
      for (let i = 0; i < N; i++) {
        const s = data.plots[i] ?? 0, wait = first || (!env.reduced && clock < 0.35 + (i % 4) * 0.12 + (i > 3 ? 0.25 : 0)), q = grow[i]; if (env.reduced) q.x = s === 1 ? 1 : 0; else if (spring(q, s === 1 && !wait ? 1 : 0, s === 1 ? 24 : 60, s === 1 ? 4.6 : 13, dt)) live = true;
        young[i] = damp(young[i], s === 1 ? 0 : s === 3 ? 1.0 : s === 2 ? 1.9 : 1.5, env.reduced ? 1e3 : 5, dt); call[i] = damp(call[i], s === 2 ? 1 : 0, 5, dt); G.uGrow.value[i].set(Math.max(0, q.x), young[i], call[i]);
        const p = G.uAt.value[i], z = S * (0.42 + 0.62 * clamp(q.x)); m4.makeScale(z, 1, z); m4.setPosition(p.x + S * 0.05 * q.x, 0.066 * S, p.z); spots.setMatrixAt(i, m4); spotA.setXY(i, 0.35 + 0.65 * clamp(q.x), call[i]);
      }
      if (uAge.value < 2) { uAge.value += dt; live = true; } first = false; spots.instanceMatrix.needsUpdate = spotA.needsUpdate = true; return live;
    },
    dispose: () => { ground.geometry.dispose(); bin.empty(); T.empty(); },
  };
};
