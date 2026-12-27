// L-ghers d l-jnan: 8 nabtat (3ibada = nebta), kol wa7da b 2 7alat: nebta sghira, w nebta kamla li kat-tla3 mn l-ard. Geometrie wa7da + shader wa7ed
// (l-kobr f l-GPU: uGrow). Kay-sta3melha l-bayt (bayt.ts).
import { BufferAttribute, BufferGeometry } from "three";
import { Mason, MAT } from "../mason";
import { PLANT_ORDER } from "./faces";

const N = 8;
const { wood, leaf } = MAT;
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

export const plantsGeometry = (lite: boolean) => {
  const seg = lite ? 9 : 13, list = [...PLANT_ORDER.map((id, i) => ({ id: i, f: PLANTS[id](seg) })), ...PLANT_ORDER.map((_, i) => ({ id: i + N, f: sprout }))].map(({ id, f }) => { const m = new Mason(); f(m); return { id, g: m.build() }; });
  const out = new BufferGeometry(), idx: number[] = []; let base = 0; const parts: Record<string, Float32Array[]> = { position: [], normal: [], uv: [], aM: [], aP: [] };
  list.forEach(({ id, g }) => { const n = g.attributes.position.count; (["position", "normal", "uv", "aM"] as const).forEach((k) => parts[k].push(g.attributes[k].array as Float32Array)); parts.aP.push(new Float32Array(n).fill(id)); const ix = g.index!.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base); base += n; g.dispose(); });
  Object.entries(parts).forEach(([k, arr]) => { const all = new Float32Array(arr.reduce((s, x) => s + x.length, 0)); let at = 0; arr.forEach((x) => { all.set(x, at); at += x.length; }); out.setAttribute(k, new BufferAttribute(all, k === "uv" ? 2 : k === "aM" ? 4 : k === "aP" ? 1 : 3)); }); out.setIndex(idx); return out;
};
export const PLANT_V = /* glsl */ `
attribute vec4 aM; attribute float aP; uniform vec4 uAt[8]; uniform vec3 uGrow[8]; uniform float uTime, uSway; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM;
void main() {
  bool young = aP > 7.5; int i = int(aP - (young ? 8.0 : 0.0) + 0.5); vec3 g = uGrow[i]; float s = young ? g.y : g.x; vM = aM; vUv = uv; vO = position; vec3 p = position;
  p.xz *= young ? 1.0 : 0.55 + 0.45 * min(s * s, 1.2); p *= s; float w = p.y * p.y * uSway; p.x += (sin(uTime * 1.15 + float(i) * 1.7) + 0.5 * sin(uTime * 2.7 + position.y * 3.0 + float(i))) * w * 0.030 + (young ? g.z * sin(uTime * 3.0 + float(i)) * p.y * 0.5 : 0.0); p.z += sin(uTime * 0.9 + float(i)) * w * 0.014;
  vec4 q = modelMatrix * vec4(p * uAt[i].w + uAt[i].xyz, 1.0); vP = q.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * q;
}`;
export const HUES = /* glsl */ `else if (id > 20.5) {
  float h = floor(vM.y + 0.5), g = vnoise(vO.xy * 40.0); col = h < 0.5 ? mix(vec3(0.95, 0.46, 0.04), vec3(1.0, 0.74, 0.10), p.y) : h < 1.5 ? mix(vec3(0.10, 0.045, 0.012), vec3(0.26, 0.12, 0.03), step(0.5, fract(p.x * 26.0 + floor(p.y * 60.0) * 0.5))) : h < 2.5 ? vec3(0.92, 0.90, 0.78) : h < 3.5 ? mix(vec3(0.95, 0.72, 0.66), vec3(0.80, 0.26, 0.34), smoothstep(0.1, 1.0, p.y) * (1.0 - 0.5 * vM.z))
    : h < 4.5 ? mix(vec3(0.72, 0.42, 0.10), vec3(0.95, 0.66, 0.22), g) : h < 5.5 ? mix(vec3(0.90, 0.60, 0.04), vec3(1.0, 0.80, 0.16), g) : h < 6.5 ? vec3(0.13, 0.30, 0.08) : vec3(0.10, 0.12, 0.05);
  spec = h > 4.5 && h < 5.5 ? 0.5 : h > 6.5 ? 0.7 : 0.08; if (h > 1.5 && h < 3.5) e = col * 0.42; }`;
/** Dell t7t kol nebta + dayra d dhab l li we9tha daba */
export const SPOT_V = "attribute vec2 aS; varying vec2 vUv, vS; void main() { vUv = uv; vS = aS; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }";
export const SPOT_F = /* glsl */ `
varying vec2 vUv, vS; uniform float uTime; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q), a = exp(-dot((q - vec2(0.10, 0.05)) * 1.25, (q - vec2(0.10, 0.05)) * 1.25) * 3.4) * 0.72 * vS.x * smoothstep(1.0, 0.7, d); float t = fract(uTime * 0.45), r = smoothstep(0.05, 0.0, abs(d - 0.30 - 0.60 * t)) * (1.0 - t) + smoothstep(0.035, 0.0, abs(d - 0.52)) * 0.5; gl_FragColor = vec4(vec3(0.0, 0.012, 0.006) * a + vec3(1.0, 0.74, 0.34) * r * vS.y * 0.8, a); }`;
export const DUST_V = "attribute vec4 aR; uniform vec4 uBurst; uniform float uAge, uPt; varying float vA; void main() { float t = clamp(uAge - aR.x * 0.25, 0.0, 1.5) / 1.2, e = 1.0 - exp(-t * 3.2), a = aR.y * 6.2831853; vec3 p = uBurst.xyz + uBurst.w * vec3(cos(a) * e * (0.25 + 0.45 * aR.w), 0.25 + 0.85 * aR.z + e * 0.35 - t * t * 0.45, sin(a) * e * (0.25 + 0.45 * aR.w)); vA = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.4, 1.0, t)); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); gl_PointSize = uPt * (0.5 + aR.w); }";
export const DUST_F = "varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * vA * smoothstep(0.5, 0.05, d), 0.0); }";

