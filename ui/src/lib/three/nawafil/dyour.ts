// Dar we7da mn "l-mdina d 30 yum": 6 chrajem = 6 rawatib (bits), l-fanous fo9 s-sta7 = 12/12, n-nabat 7da l-bab = nawafil khrin. 3 nawa3, m-instanciyin.
// aI (kol dar): x = bits d ch-chrajem, y = ch7al mn nafila zayda, z = m-khtara (0..1), w = loun
import { Mason, MAT } from "../mason";

export const KINDS = 3;
const { tile, zellige, brass, wood, leaf } = MAT;
/** 22: cherjem, 23: fanous d s-sta7, 24: jidar (loun d d-dar + d-dow mn ch-chrajem) */
const PANE = 22, LAMP = 23, WALL = 24, WX = [-0.27, 0, 0.27], WY = [0.60, 0.34];

export const house = (kind: number, lite: boolean): Mason => {
  const m = new Mason(), D = 0.92, HH = kind === 1 ? 0.92 : 0.98, ev = lite ? 8 : 5;
  const wins = [0, 1, 2, 3, 4, 5].map((i) => ({ x: WX[i % 3], y: WY[Math.floor(i / 3)], w: 0.17, h: 0.20, back: false }));
  m.arcade(1, HH, [...wins, { x: 0, y: 0.004, w: 0.26, h: 0.29, back: false }], { deep: 0.05, every: ev, wall: [WALL] });
  wins.forEach((q, i) => m.use(PANE, i).quad([q.x - 0.1, q.y, -0.05], [q.x + 0.1, q.y, -0.05], [q.x + 0.1, q.y + 0.21, -0.05], [q.x - 0.1, q.y + 0.21, -0.05], [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]])); m.use(wood).quad([-0.14, 0, -0.05], [0.14, 0, -0.05], [0.14, 0.3, -0.05], [-0.14, 0.3, -0.05]);
  m.in(0, 0, -D / 2, 0, () => m.use(WALL, 1).box(1, HH, D, { faces: "blr", top: kind !== 1 }));
  m.use(zellige, 9).quad([-0.5, HH - 0.12, 0.004], [0.5, HH - 0.12, 0.004], [0.5, HH - 0.06, 0.004], [-0.5, HH - 0.06, 0.004]);
  if (kind === 0) { m.in(0, HH, -0.04, 0, () => m.use(WALL, 1).merlons(1, 0.13, 5)); [-1, 1].forEach((s) => m.in(s * 0.46, HH, -D / 2, Math.PI / 2, () => m.use(WALL, 1).merlons(D - 0.1, 0.13, 4))); }
  if (kind === 1) m.in(0, HH, -D / 2, 0, () => { m.use(wood).box(1.10, 0.02, D + 0.12); m.in(0, 0.02, 0, 0, () => m.use(tile).hip(1.12, D + 0.14, 0.26, 0.40)); });
  if (kind === 2) { m.in(0, HH, -0.02, 0, () => m.use(WALL, 1).box(1, 0.05, 0.04)); m.in(0, HH, -D * 0.52, 0, () => { m.use(WALL, 1).box(0.50, 0.10, 0.50); m.in(0, 0.10, 0, 0, () => { m.use(tile).dome(0.235, 0.23, lite ? 12 : 18, 5, 0.6); m.use(brass).in(0, 0.22, 0, 0, () => m.ball(0.022, 6)); }); }); }
  const ry = kind === 1 ? HH + 0.24 : kind === 2 ? HH + 0.32 : HH + 0.02; m.in(kind === 0 ? 0 : 0, ry, kind === 0 ? -0.28 : -D / 2, 0, () => { m.use(LAMP).lathe([[0.0, 0.02], [0.055, 0.05], [0.075, 0.13], [0.05, 0.20], [0.0, 0.27]], 8); });
  m.use(leaf, 0.8, 1).in(0.38, 0, 0.10, 0, () => { m.ball(0.085, 7); m.in(0.0, 0.10, 0, 0, () => m.ball(0.062, 7)); }); m.use(leaf, 0.8, 2).in(-0.38, 0, 0.10, 0, () => { m.ball(0.085, 7); m.in(0.0, 0.10, 0, 0, () => m.ball(0.066, 7)); });
  return m.sortFront((_, y, z) => z + y * 0.3);
};
export const HOUSE_V = /* glsl */ `
attribute vec4 aM, aI; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM, vI; flat varying float vT;
void main() {
  vM = aM; vUv = uv; vO = position; vI = aI; vT = mod(aI.w, 8.0); vec3 p = position; float id = floor(aM.x + 0.5);
  if (id == 7.0 && aI.y < (aM.z > 1.5 ? 3.5 : 0.5)) p = vec3(0.0, 0.1, -0.4); if (id == 23.0 && aI.x < 62.5) p = vec3(0.0, 0.5, -0.4);
  mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(p, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const HOUSE_HEAD = "varying vec4 vI; flat varying float vT; float bit(float m, float i) { return step(0.5, mod(floor(m / exp2(i) + 0.001), 2.0)); }";
export const HOUSE_X = /* glsl */ `
else if (id > 21.5 && id < 22.5) { float on = bit(vI.x, vM.y), d = length((p - vec2(0.0, 0.42)) * vec2(1.0, 0.8)); vec2 g = abs(fract(p * vec2(3.0, 3.0)) - 0.5); col = vec3(0.008, 0.026, 0.019); e = on * mix(vec3(1.0, 0.72, 0.30), vec3(1.0, 0.46, 0.10), smoothstep(0.05, 0.6, d)) * 1.75 * (0.75 + 0.25 * step(0.07, min(g.x, g.y))) * (0.95 + 0.05 * sin(uTime * 2.7 + vI.w * 3.0)); }
else if (id > 22.5 && id < 23.5) { col = vec3(0.0); e = vec3(1.0, 0.74, 0.34) * (1.5 + 0.9 * pow(max(dot(N, V), 0.0), 2.0)); }
else if (id > 23.5) {
  vec3 T = vT < 0.5 ? vec3(0.80, 0.68, 0.46) : vT < 1.5 ? vec3(0.150, 0.420, 0.300) : vT < 2.5 ? vec3(0.74, 0.60, 0.38) : vT < 3.5 ? vec3(0.090, 0.300, 0.210) : vT < 4.5 ? vec3(0.62, 0.70, 0.54) : vec3(0.86, 0.78, 0.58);
  col = T * (0.86 + 0.22 * vnoise(p * 26.0)); spec = 0.04; if (vM.y < 0.5) { float g = 0.0; for (int i = 0; i < 6; i++) { vec2 q = p - vec2(i == 0 || i == 3 ? -0.27 : i == 1 || i == 4 ? 0.0 : 0.27, i < 3 ? 0.70 : 0.44); g += bit(vI.x, float(i)) * exp(-dot(q, q) * 42.0); } e = T * vec3(1.0, 0.56, 0.20) * g * 0.95; } e += T * vec3(1.0, 0.58, 0.22) * vI.z * 0.34;
}`;
/** Li matboukh (bake.ts): j-jidar b lewn wa7ed (l-loun d kol dar kay-t-zad f l-pixel), l-bab, z-zellige, l-9ermoud, n-nabat */
export const HOUSE_LIVE = [PANE, LAMP];
export const HOUSE_BAKE = "else if (id > 23.5) { col = vec3(0.76 + 0.20 * vnoise(p * 26.0)); spec = 0.04; }";
export const HOUSE_BV = "vI = aI; float id = floor(aM.x + 0.5), k = mod(aI.w, 8.0); vT = k < 0.5 ? vec3(0.80, 0.68, 0.46) : k < 1.5 ? vec3(0.150, 0.420, 0.300) : k < 2.5 ? vec3(0.74, 0.60, 0.38) : k < 3.5 ? vec3(0.090, 0.300, 0.210) : k < 4.5 ? vec3(0.62, 0.70, 0.54) : vec3(0.86, 0.78, 0.58); if (id == 7.0 && aI.y < (aM.z > 1.5 ? 3.5 : 0.5)) p = vec3(0.0, 0.1, -0.4); vG = step(0.5, mod(floor(aI.x / vec3(1.0, 2.0, 4.0) + 0.001), 2.0)); vH = step(0.5, mod(floor(aI.x / vec3(8.0, 16.0, 32.0) + 0.001), 2.0));";
export const HOUSE_BVH = "attribute vec4 aI; varying vec4 vI; flat varying vec3 vT, vG, vH;";
export const HOUSE_BH = "varying vec4 vI; flat varying vec3 vT, vG, vH;";
/** D-dow mn ch-chrajem 3la j-jidar: 3 a3mida x 2 sfouf m-9soumin (bla boucle d exp) */
export const HOUSE_GLOW = /* glsl */ `if (id > 23.5) {
  col *= vT * 1.13; if (vM.y < 0.5) { vec3 x = vUv.x - vec3(-0.27, 0.0, 0.27); vec2 y = vUv.y - vec2(0.70, 0.44); vec3 a = 1.0 / (1.0 + x * x * 30.0); vec2 b = 1.0 / (1.0 + y * y * 30.0); a *= a; b *= b; e += vT * vec3(1.0, 0.56, 0.20) * (dot(vG, a) * b.x + dot(vH, a) * b.y) * 0.95; }
  e += vT * vec3(1.0, 0.58, 0.22) * vI.z * 0.34;
}`;
