// 5 sajjadat 3la dekkana d zellige: kol sala b sajjada dyalha. Mazal: melwiya. Sellitiha: kat-t-frech (dour 7a9i9i dyal toub: spirale f vertex shader),
// w d-dow dyal chrjem b 9ews kay-nzel 3liha b loun wa9tha. L-jaya: kat-7ell chwiya w kat-ndeh. Li mazal ma wsel we9tha: merbouta b 7zam d dhab.
// S-souf (kol 3e9da 7 khyout) w z-zellige mn Blender: tools/denya/wbar.py, tools/yawm. 7 draw calls (kolchi "instanced"). Sakna = ghir l-jaya li kat-tnefess.
import {
  BufferAttribute, BufferGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Mesh, LinearMipmapLinearFilter, PlaneGeometry, Points, RepeatWrapping, Scene, Texture, TorusGeometry, Vector2, Vector3, Vector4, Matrix4,
} from "three";
import { ARCH } from "@/lib/arches";
import type { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Spring, WindowCamera, clamp, damp, paint, spring } from "../kit";
import type { DoorState } from "../today/arcade";
import { MOSAIC, toolbox } from "../today/studio";

export interface RugsData { states: DoorState[]; /** 0..4 (fajr..isha), f t-tertib li kay-ban f l-écran */ designs: number[]; /** px: blasst l-ktaba t7t */ foot: number }
const N = 5;

/** N-n9ch f texture wa7da: R = khyout d dhab, G = l-loun t-tani (7achiya), B = l-mi7rab (l-west). Kol sajjada kat-khod alwanha f shader. */
const drawRug = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
  const u = W / 100, R = "#f00", G = "#0f0", B = "#00f", box = (x: number, y: number, col: string, fill = true, lw = 1) => { c.beginPath(); c.rect(x * u, y * u, W - 2 * x * u, H - 2 * y * u); if (fill) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = lw * u; c.stroke(); } };
  const Hh = H / u;
  // 7achiya: loun tani, khyout, w najmat d tmenya mselsla
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(19 * u, 21 * u, W - 38 * u, H - 42 * u); c.clip("evenodd"); box(0, 0, G); c.restore();
  [[2.2, 3.2, 1.3], [4.6, 5.8, 0.5], [16.2, 18, 0.5], [18.6, 20.6, 1.3]].forEach(([x, y, lw]) => box(x, y, R, false, lw));
  const star = (x: number, y: number, r: number, col: string, fill: boolean, lw = 0.7) => { c.beginPath(); for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, k = i % 2 ? r * 0.765 : r; c.lineTo((x + Math.sin(t) * k) * u, (y - Math.cos(t) * k) * u); } c.closePath(); if (fill) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = lw * u; c.stroke(); } };
  const nx = 8, ny = Math.round((Hh - 24) / 11.2);
  for (let i = 0; i <= nx; i++) for (const y of [12, Hh - 12]) { const x = 10.4 + (i / nx) * 79.2; star(x, y, 4.1, R, false); star(x, y, 1.7, R, true); }
  for (let i = 1; i < ny; i++) for (const x of [10.4, 89.6]) { const y = 12 + (i / ny) * (Hh - 24); star(x, y, 4.1, R, false); star(x, y, 1.7, R, true); }
  // L-mi7rab: 9ews b 3wamed, w 9endil m3elle9
  const pts = ARCH.ogee.pts, x0 = 24, w = 52, y0 = 40, h = Hh - y0 - 25, path = () => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo((x0 + x * w) * u, (y0 + Math.min(1, y * 1.0) * h) * u)); c.closePath(); };
  path(); c.fillStyle = B; c.fill(); path(); c.strokeStyle = R; c.lineWidth = 1.5 * u; c.stroke();
  c.save(); path(); c.clip(); c.translate(W * 0.05, 5.5 * u); c.scale(0.9, 0.965); path(); c.lineWidth = 0.7 * u; c.stroke(); c.restore();
  [x0 - 1.5, x0 + w + 1.5].forEach((x) => { c.fillStyle = R; [[0, h * 0.47, 0.9], [-1.1, h * 0.47, 0.35], [1.1, h * 0.47, 0.35]].forEach(([dx, top, lw]) => c.fillRect((x + dx - lw / 2) * u, (y0 + top) * u, lw * u, (h - top) * u)); star(x, y0 + h * 0.45, 2.6, R, true); star(x, y0 + h - 1, 2.6, R, true); });
  // Spandrels: 3erouch b nwawer
  c.strokeStyle = R; c.fillStyle = R;
  [1, -1].forEach((s) => { const X = (x: number) => (50 + s * x) * u; [[6, 27, 11, 0.9], [15, 31, 8, 0.7], [23, 28, 6.5, 0.6], [23, 40, 5.4, 0.5], [17, 41, 4, 0.5]].forEach(([x, y, r, lw]) => { c.lineWidth = lw * u; c.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * 7.4 + x, q = r * (1 - t * 0.86); c.lineTo(X(x + Math.cos(a) * q * 0.55), (y + Math.sin(a) * q * 0.55) * u); } c.stroke(); c.beginPath(); c.arc(X(x), y * u, r * 0.13 * u, 0, 7); c.fill(); }); });
  const lx = 50, ly = y0 + h * 0.36; c.lineWidth = 0.5 * u; c.beginPath(); c.moveTo(lx * u, (y0 + 3) * u); c.lineTo(lx * u, (ly - 7) * u); c.stroke();
  c.beginPath(); [[-3, -7], [-2.4, -3], [-6, 2], [-5, 6], [-2.2, 8], [-3.4, 10], [3.4, 10], [2.2, 8], [5, 6], [6, 2], [2.4, -3], [3, -7]].forEach(([x, y]) => c.lineTo((lx + x) * u, (ly + y) * u)); c.closePath(); c.fill();
  // Nwawer sghar f l-west, w chejra t7t
  for (let r = 0; r < 9; r++) for (let k = -2; k <= 2; k++) { const x = 50 + (k + (r % 2 ? 0.5 : 0)) * 9.2, y = y0 + h * 0.58 + r * 8.4; if (Math.abs(x - 50) > 22 || y > y0 + h - 5) continue; star(x, y, 1.6, R, true); }
};

const RUG_V = /* glsl */ `
attribute vec4 aI; attribute float aD; uniform vec2 uRug; uniform float uThick, uCore; varying vec2 vUv; varying vec3 vP, vN; varying vec4 vI; varying float vD, vRoll, vS;
void main() {
  vUv = uv; vI = aI; vD = aD; float L = uRug.y, s = uv.y * L, U = L * (1.0 - aI.y), M = max(L - U, 0.0), core = uCore * smoothstep(0.0, L * 0.12, M), Ro = sqrt(core * core + M * uThick / 3.14159);
  vec2 q = vec2(s, uThick * 0.6), n = vec2(0.0, 1.0); vRoll = 0.0; vS = U;
  if (s > U) { float r = sqrt(max(Ro * Ro - (s - U) * uThick / 3.14159, core * core * 0.7)), f = 6.2831853 * (Ro - r) / uThick; q = vec2(U, Ro + uThick * 0.4) + r * vec2(sin(f), -cos(f)); n = vec2(sin(f), -cos(f)); vRoll = 1.0; }
  else { float near = exp(-(U - s) / (Ro * 1.6 + 2.0)); q.y += near * Ro * 0.10 * step(0.01, M / L); }
  vec4 w = modelMatrix * vec4(aI.x + position.x * uRug.x, L * 0.5 - q.x, q.y, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * vec3(0.0, -n.x, n.y); gl_Position = projectionMatrix * viewMatrix * w;
}`;
/** Chrjem b 9ews (d-dow li kay-nzel): p = (x, y) mn l-west d s-sajjada, r = nos l-3ard */
const WINDOW = /* glsl */ `
float window(vec2 p, float r) {
  float d = min(length((p - vec2(0.0, r * 0.55)) * vec2(1.0, 0.9)) - r, max(abs(p.x) - r * 0.80, max(p.y - r * 0.4, -r * 2.3 - p.y))), soft = r * 0.16, k = smoothstep(soft, -soft, d);
  vec2 g = abs(fract(p / r * 1.9 + 0.5) - 0.5); return k * (0.72 + 0.28 * smoothstep(0.02, 0.10, min(g.x, g.y)));
}
vec3 hourTint(float d) { return d < 0.5 ? vec3(0.86, 0.92, 0.72) : d < 1.5 ? vec3(1.20, 1.02, 0.70) : d < 2.5 ? vec3(1.24, 0.92, 0.48) : d < 3.5 ? vec3(1.28, 0.68, 0.32) : vec3(0.72, 0.84, 0.76); }`;
const RUG_F = WINDOW + /* glsl */ `
varying vec2 vUv; varying vec3 vP, vN; varying vec4 vI; varying float vD, vRoll; uniform sampler2D uWool; uniform sampler2D uMap; uniform float uTime, uPx; uniform vec2 uRug;
void main() {
  float fr = min(vUv.y, 1.0 - vUv.y) * uRug.y / uRug.x; if (fr < 0.035 && abs(fract(vUv.x * 26.0) - 0.5) > 0.30) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float back = step(dot(N, V), 0.0); if (back > 0.5) N = -N;
  vec3 m = texture2D(uMap, vec2(vUv.x, 1.0 - vUv.y)).rgb; float d = vD;
  vec3 field = d < 0.5 ? vec3(0.018, 0.165, 0.128) : d < 1.5 ? vec3(0.018, 0.150, 0.080) : d < 2.5 ? vec3(0.100, 0.130, 0.034) : d < 3.5 ? vec3(0.200, 0.040, 0.026) : vec3(0.012, 0.078, 0.070);
  vec3 edge = d < 0.5 ? vec3(0.150, 0.042, 0.030) : d < 1.5 ? vec3(0.010, 0.085, 0.056) : d < 2.5 ? vec3(0.014, 0.100, 0.066) : d < 3.5 ? vec3(0.012, 0.085, 0.056) : vec3(0.125, 0.034, 0.030), gold = vec3(0.56, 0.37, 0.13);
  vec3 c = mix(mix(field * 0.62, field * 1.05, m.b), edge, m.g); c = mix(c, gold, clamp(m.r * 1.15, 0.0, 1.0));
  // Souf: kol 3e9da 3endha mayl w dell dyalha
  vec2 t = vUv * vec2(84.0, 84.0 * uRug.y / uRug.x) / 40.0, tx = dFdx(t), ty = dFdy(t); vec3 wl = texture2D(uWool, t).rgb, px = dFdx(vP), py = dFdy(vP), T = normalize(px * ty.y - py * tx.y + 1e-6), B = normalize(-px * ty.x + py * tx.x + 1e-6); vec2 sl = (wl.rg - vec2(0.494, 0.592)) * 2.3; N = normalize(N + T * sl.x - B * sl.y); c *= mix(0.22, 1.42, wl.b * wl.b) * (0.94 + 0.34 * (vnoise(vec2(vUv.x * 1.6 + d * 9.0, vUv.y * 34.0)) - 0.5) + 0.22 * (vnoise(vUv * vec2(84.0, 150.0)) - 0.5));
  if (fr < 0.035) c = vec3(0.78, 0.68, 0.46) * (0.7 + 0.3 * sin(vUv.x * 160.0));
  c = mix(c, c * 0.62 + 0.015, vRoll * (1.0 - back));                         // dher s-sajjada (mli melwiya)
  vec3 L = normalize(vec3(-0.25, 0.85, 0.45)); float nl = max(dot(N, L), 0.0), flat_ = 1.0 - vRoll;
  float lit = vI.z, w = window(vec2((vUv.x - 0.5) * uRug.x, (0.46 - vUv.y) * uRug.y), uRug.x * 0.40) * lit;
  vec3 light = vec3(0.34, 0.40, 0.33) * (0.45 + 0.55 * nl) + hourTint(d) * (w * 1.75 * nl + lit * 0.42 + vRoll * lit * nl * 0.7) + ${GOLD} * vI.w * 0.30;
  c = c * light * 1.25 + (c + 0.03) * pow(1.0 - max(dot(N, V), 0.0), 2.4) * (0.35 + 0.8 * lit) * 0.6; c += ${GOLD} * m.r * lit * w * 0.10;
  gl_FragColor = vec4(ton(c) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
const FLOOR_F = WINDOW + MOSAIC + /* glsl */ `
varying vec3 vP, vO; varying vec2 vUv; uniform vec4 uR[5]; uniform vec4 uS[5]; uniform vec2 uBox, uRug; uniform float uTile, uTime;
void main() {
  vec2 p = vO.xy, mk; vec3 mn, c = mosaic(p / uTile * 1.15, 1.0, mn, mk) * 1.15, light = vec3(0.50, 0.58, 0.48); float dark = 1.0;
  for (int i = 0; i < 5; i++) {
    vec2 q = p - vec2(uR[i].x, 0.0); float U = uR[i].y, Ro = uR[i].z, lit = uR[i].w;
    vec2 h = vec2(uRug.x * 0.5, U * 0.5), e = abs(q - vec2(0.0, uRug.y * 0.5 - U * 0.5)) - h; float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0); dark *= 1.0 - 0.62 * exp(-max(d, 0.0) / (3.0 + uRug.x * 0.03)) * smoothstep(0.0, 4.0, U);
    vec2 e2 = abs(q - vec2(Ro * 0.35, uRug.y * 0.5 - U - Ro * 0.75)) - vec2(uRug.x * 0.5, Ro * 0.9); d = length(max(e2, 0.0)) + min(max(e2.x, e2.y), 0.0); dark *= 1.0 - 0.72 * exp(-max(d, 0.0) / (Ro * 0.45 + 1.0)) * smoothstep(0.0, 6.0, Ro);
    light += hourTint(uS[i].x) * lit * (window(q - vec2(0.0, -uRug.y * 0.04), uRug.x * 0.40) * 1.7 + 0.42 * exp(-dot(q, q) / (uRug.x * uRug.x * 0.55)));
  }
  float side = smoothstep(0.5, 0.42, abs(p.x / uBox.x)); vec3 col = c * light * dark * mix(0.45, 1.0, side) * (0.80 + 0.35 * (0.5 - p.y / uBox.y)); vec3 V = normalize(cameraPosition - vP); col += vec3(0.10, 0.16, 0.11) * pow(1.0 - max(V.z * 0.6 + V.y * 0.6, 0.0), 3.0) * dark * 0.35;
  float b = min(uBox.x * 0.5 - abs(p.x), uBox.y * 0.5 - abs(p.y)); col = mix(col, vec3(0.95, 0.68, 0.30) * (0.55 + 0.25 * sin(p.x * 0.02)), smoothstep(5.2, 4.2, b) * smoothstep(2.0, 3.0, b));
  gl_FragColor = vec4(ton(col) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
const FRONT_F = MOSAIC + /* glsl */ `
varying vec2 vUv; varying vec3 vP; uniform vec2 uFace;
void main() {
  vec2 p = (vUv - 0.5) * uFace; float k = uFace.y; vec2 mk; vec3 mn, tile = mosaic(p / (k * 0.72), 1.0, mn, mk); float rim = smoothstep(0.36, 0.40, abs(p.y / k)), side = smoothstep(0.5, 0.40, abs(p.x / uFace.x));
  vec3 c = tile * 0.95, brass = env(normalize(vec3(p.x / uFace.x * 1.6, (vUv.y - 0.5) * 2.4, 1.0)), 0.6) * BRASS * 1.05;
  gl_FragColor = vec4(ton(mix(c, brass, rim) * mix(0.5, 1.0, side)), 1.0);
}`;
/** 7zam d dhab 3la li mazal ma wsel we9tha */
const CORD_F = /* glsl */ `
varying vec3 vP, vN; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; gl_FragColor = vec4(ton(env(reflect(-V, N), 0.4) * BRASS * 0.95 + 0.03), 1.0); }`;
/** Chou3a3 li nazel mn ch-chrjem */
const BEAM_V = /* glsl */ `
attribute vec4 aI; attribute float aD; varying vec2 vUv; varying vec4 vI; varying float vD; uniform vec2 uRug; uniform vec4 uBeam;
void main() { vUv = uv; vI = aI; vD = aD; float k = mix(uRug.x * 0.36, uRug.x * 0.20, uv.y); vec4 w = vec4(aI.x * mix(1.0, 0.92, uv.y) + position.x * 2.0 * k, mix(uBeam.x, uBeam.y, uv.y), mix(uBeam.z, uBeam.w, uv.y), 1.0); gl_Position = projectionMatrix * viewMatrix * w; }`;
const BEAM_F = WINDOW + /* glsl */ `
varying vec2 vUv; varying vec4 vI; varying float vD; uniform float uTime;
void main() { float x = abs(vUv.x - 0.5) * 2.0, s = 0.75 + 0.35 * vnoise(vec2(vUv.x * 7.0 + vD * 9.0, uTime * 0.12)); float a = smoothstep(1.0, 0.35, x) * smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.30, vUv.y) * s * vI.z; gl_FragColor = vec4(hourTint(vD) * a * 0.24, 0.0); }`;
const DUST_V = /* glsl */ `
attribute vec4 aR; uniform vec4 uBurst; uniform vec2 uRug; uniform float uPt; varying float vA;
void main() { float t = clamp(uBurst.y - aR.x * 0.35, 0.0, 1.6) / 1.25, e = 1.0 - exp(-t * 3.0); vec3 p = vec3(uBurst.x + (aR.y - 0.5) * uRug.x * (1.0 + e * 0.7), uRug.y * (0.5 - aR.z), 4.0 + e * (18.0 + 60.0 * aR.w) * uRug.x / 120.0); p.y -= e * 14.0 * (aR.w - 0.4); vA = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.35, 1.0, t)) * step(0.001, uBurst.y);
  vec4 w = modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = uPt * (1.4 + 3.0 * aR.w); }`;
const DUST_F = `varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.82, 0.48) * vA * smoothstep(0.5, 0.05, d), 0.0); }`;

export const makeRugs = (wool: HTMLImageElement): Make<RugsData> => (env: Env): Piece<RugsData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), floor = new Group(), lite = env.lite, RW = lite ? 512 : 1024; // 4K: kol khit f z-zerbiya kay-ban
  const map = T.keep(paint(RW, RW * 2, (c) => drawRug(c, RW, RW * 2), 8));
  const uWool = { value: T.keep(new Texture(wool)) }; { const t = uWool.value; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; }
  const uRug = { value: new Vector2(100, 200) }, uThick = { value: 3 }, uCore = { value: 6 }, uR = { value: Array.from({ length: N }, () => new Vector4()) }, uS = { value: Array.from({ length: N }, () => new Vector4()) }, uBox = { value: new Vector2() }, uFace = { value: new Vector2() }, uBeam = { value: new Vector4() }, uBurst = { value: new Vector4(0, 0, 0, 0) }, uTile = { value: 30 };
  const info = new InstancedBufferAttribute(new Float32Array(N * 4), 4), design = new InstancedBufferAttribute(new Float32Array(N), 1), one = new Matrix4();
  const instanced = (g: BufferGeometry, m: ConstructorParameters<typeof InstancedMesh>[1], into: Group | Scene) => { T.keep(g); g.setAttribute("aI", info); g.setAttribute("aD", design); const x = new InstancedMesh(g, m, N); for (let i = 0; i < N; i++) x.setMatrixAt(i, one); x.frustumCulled = false; into.add(x); T.keep(x); return x; };
  const strip = new PlaneGeometry(1, 1, 1, lite ? 56 : 90);
  const slab = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(FLOOR_F, { ...T.wall(), uR, uS, uBox, uRug, uTile })), front = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(FRONT_F, { ...T.wall(), uFace }));
  scene.add(floor, front); slab.frustumCulled = front.frustumCulled = false; floor.add(slab);
  instanced(strip, T.mat(RUG_F, { uMap: { value: map }, uWool, uRug, uThick, uCore }, { vert: RUG_V, ...T.two }), floor);
  const cordGeo = T.keep(new TorusGeometry(1, 0.10, 8, 26)); cordGeo.rotateY(Math.PI / 2); const cords = new InstancedMesh(cordGeo, T.mat(CORD_F, {}, { side: DoubleSide }), N); cords.frustumCulled = false; floor.add(cords); T.keep(cords);
  const beams = instanced(new PlaneGeometry(1, 1), T.mat(BEAM_F, { uRug, uBeam }, { vert: BEAM_V, ...T.soft, depthTest: false }), scene); beams.renderOrder = 10;
  const DUST = lite ? 40 : 90, dustGeo = T.keep(new BufferGeometry()); dustGeo.setAttribute("position", new BufferAttribute(new Float32Array(DUST * 3), 3)); dustGeo.setAttribute("aR", new BufferAttribute(new Float32Array(DUST * 4).map(() => Math.random()), 4));
  const dust = new Points(dustGeo, T.mat(DUST_F, { uBurst, uRug, uPt: { value: lite ? 1.4 : 2 } }, { vert: DUST_V, ...T.soft, depthTest: false })); dust.frustumCulled = false; dust.renderOrder = 12; floor.add(dust);

  let data: RugsData = { states: [], designs: [0, 1, 2, 3, 4], foot: 70 }, w = 1, h = 1, first = true, fresh = 0; const roll: Spring[] = Array.from({ length: N }, () => ({ x: 1, v: 0 })), lit = new Float32Array(N), call = new Float32Array(N), tie = new Float32Array(N), cx = new Float32Array(N);
  const place = () => {
    if (w < 2) return;
    const cell = w / N, free = h - data.foot, W = Math.min(cell * (w < 560 ? 0.84 : 0.80), free * 0.62), lean = w < 560 ? -0.60 : -0.86, L = Math.min(W * (w < 560 ? 2.15 : 2), (free - 26) / Math.cos(lean) - W * 0.3), box = [w - 4, L + Math.max(16, W * 0.30)], face = clamp(W * 0.13, 9, 20);
    uRug.value.set(W, L); uThick.value = clamp(W * 0.034, 1.8, 6); uCore.value = clamp(W * 0.075, 4, 13); uBox.value.set(box[0], box[1]); uFace.value.set(box[0] * 1.0, face); uTile.value = clamp(W * 0.30, 16, 46);
    slab.scale.set(box[0], box[1], 1); slab.geometry.dispose(); slab.geometry = new PlaneGeometry(1, 1); slab.geometry.scale(box[0], box[1], 1); slab.scale.setScalar(1);
    floor.rotation.x = lean; const half = (box[1] / 2) * Math.cos(lean), y = -h / 2 + data.foot + face + half; floor.position.set(0, y, (box[1] / 2) * Math.sin(lean) - 2);
    front.scale.set(box[0], face, 1); front.position.set(0, -h / 2 + data.foot + face / 2, -2);
    uBeam.value.set(y + half * 0.25, h / 2 + 10, floor.position.z + 10, floor.position.z - 60);
    for (let i = 0; i < N; i++) cx[i] = -w / 2 + cell * (i + 0.5);
  };
  const REST: Record<DoorState, number> = { done: 0.045, next: 0.80, past: 0.93, later: 0.97 }, zv = new Vector3(), m4 = new Matrix4();
  return {
    scene, cam,
    set: (d) => { d.states.forEach((s, i) => { if (!first && s === "done" && data.states[i] !== "done") uBurst.value.set(cx[i], 1e-3, 0, 0); }); data = d; d.designs.forEach((x, i) => { design.setX(i, x); uS.value[i].x = x; }); design.needsUpdate = true; place(); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(620, w * 1.7)); place(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; let live = false; fresh += dt; cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.32, h * 0.25 + hand.on * clamp(hand.y, -h / 2, h / 2) * 0.12);
      const cell = w / N;
      for (let i = 0; i < N; i++) {
        const s = data.states[i] ?? "later", over = s === "later" ? 0 : hand.on * Math.exp(-(((hand.x - cx[i]) / (cell * 0.45)) ** 4)), breathe = s === "next" && !env.reduced ? 0.035 * Math.sin(t * 1.9) : 0;
        const wait = first ? 0 : fresh < 0.5 + i * 0.16 ? 1 : 0; // f d-dkhla: wa7da mor wa7da
        const to = clamp((wait ? 1 : REST[s]) - over * (s === "done" ? -0.05 : 0.16) + breathe), sp = roll[i];
        if (env.reduced) sp.x = to; else if (spring(sp, to, s === "done" ? 13 : 24, s === "done" ? 5.6 : 8, dt)) live = true;
        const x = clamp(sp.x, 0, 1), goal = s === "done" ? 1 : s === "next" ? 0.42 + (env.reduced ? 0 : 0.14 * Math.sin(t * 1.9)) : s === "past" ? 0.10 : 0.03, was = lit[i]; lit[i] = damp(lit[i], goal * (1 - 0.7 * wait), env.reduced ? 1e3 : 2.6, dt); if (Math.abs(was - lit[i]) > 0.003) live = true;
        call[i] = damp(call[i], (s === "next" ? 0.5 + 0.5 * Math.sin(t * 1.9) : 0) + over * 0.8, 6, dt); tie[i] = damp(tie[i], s === "later" ? 1 : 0, env.reduced ? 1e3 : 6, dt);
        info.setXYZW(i, cx[i], x, lit[i], call[i]);
        const L = uRug.value.y, M = L * x, core = uCore.value * clamp(M / (L * 0.12)), Ro = Math.sqrt(core * core + (M * uThick.value) / Math.PI); uR.value[i].set(cx[i], L - M, Ro, lit[i]);
        const k = Math.max(1e-4, tie[i] * (Ro + uThick.value * 0.5)); m4.makeScale(k, k, k); m4.setPosition(zv.set(cx[i], L * 0.5 - (L - M), Ro + uThick.value * 0.4)); cords.setMatrixAt(i, m4);
      }
      if (uBurst.value.y > 0) { uBurst.value.y += dt; live = true; if (uBurst.value.y > 1.7) uBurst.value.y = 0; }
      first = false; info.needsUpdate = true; cords.instanceMatrix.needsUpdate = true;
      return live || fresh < 2;
    },
    dispose: () => { slab.geometry.dispose(); T.empty(); },
  };
};
