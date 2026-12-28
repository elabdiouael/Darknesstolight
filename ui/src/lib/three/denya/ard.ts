// "D-denya": sma, jbal l-Atlas b telj, w bouhayra kat-3kess kolchi. 3 draw calls. L-9eta3 (dar, jbel, tou7af) kay-t7etto f-ha.
import { BufferAttribute, BufferGeometry, IUniform, Mesh, PlaneGeometry, ShaderMaterial, Texture, Vector2, Vector3 } from "three";
import { HGLSL } from "./glsl";
import { HEAVEN, noiseTexture } from "./glsl";

const SKY_V = "varying vec3 vDir; void main() { vec3 e = vec3((position.x + projectionMatrix[2][0]) / projectionMatrix[0][0], (position.y + projectionMatrix[2][1]) / projectionMatrix[1][1], -1.0); vDir = transpose(mat3(viewMatrix)) * e; gl_Position = vec4(position.xy, 0.999999, 1.0); }";
/** alpha = 0: l-film kay-3ref fin kayna s-sma (chou3a3 d ch-chems) */
const SKY_F = /* glsl */ `
${HGLSL}
${HEAVEN}
varying vec3 vDir; uniform float uPhase, uMoon;
float stars(vec3 d, float n, float dens) { vec2 q = d.xz / (1.0 + max(d.y, -0.5)) * n, i = floor(q), f = fract(q) - 0.5; float r = hash21(i), s = hash21(i + 17.3); vec2 o = (vec2(s, hash21(i + 41.7)) - 0.5) * 0.7; float l = length(f - o); return step(1.0 - dens, r) * smoothstep(0.085 + 0.06 * s, 0.0, l) * (0.35 + 1.4 * s * s) * (0.72 + 0.28 * sin(uClock * (1.0 + 3.0 * s) + r * 90.0)); }
void main() {
  vec3 d = normalize(vDir), c = veil(d); float up = smoothstep(0.0, 0.12, d.y);
  if (uDark > 0.02) {
    vec3 ax = normalize(vec3(0.55, 0.62, 0.56)); float band = dot(d, ax), mw = exp(-band * band * 26.0) * (0.35 + 0.95 * texture2D(uNz, d.xz * 1.1 + d.y).g) * smoothstep(0.35, 0.75, texture2D(uNz, d.xy * 1.7 + d.z * 0.4).r + 0.25);
    c += uDark * up * (vec3(0.80, 0.92, 1.0) * (stars(d, 95.0, 0.10) * 0.95 + stars(d, 190.0, 0.11 + 0.20 * mw) * 0.40) + vec3(0.050, 0.085, 0.082) * mw);
  }
  vec4 k = clouds(d); c = mix(c, k.rgb, k.a);
  // Ch-chems / l-9mar (b l-wejh d l-yum)
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), uOrb)), tp = cross(uOrb, rt); vec2 q = vec2(dot(d, rt), dot(d, tp)); float R = mix(0.026, 0.031, uMoon), r = length(q) / R, on = smoothstep(1.03, 0.97, r) * step(0.0, dot(d, uOrb));
  if (on > 0.0) { vec2 m = q / R; vec3 n = vec3(m, sqrt(max(0.0, 1.0 - r * r))); float t = uPhase * 6.2831853; vec3 L = normalize(vec3(sin(t), 0.12, -cos(t))); float cr = texture2D(uNz, m * 0.22 + 0.4).r * 0.6 + texture2D(uNz, m * 0.55 + 0.1).g * 0.4, lit = smoothstep(-0.05, 0.22, dot(n, L)); vec3 moon = mix(vec3(0.62, 0.62, 0.52), vec3(1.55, 1.48, 1.22), smoothstep(0.35, 0.62, cr)) * lit * 1.35 + vec3(0.010, 0.030, 0.032); vec3 sun = uGlow * 1.8 + vec3(5.0, 4.0, 2.4); c = mix(c, mix(sun, moon, uMoon), on * uDisc * (1.0 - k.a * 0.75)); }
  c += uGlow * exp(-max(r - 1.0, 0.0) * mix(0.34, 0.60, uMoon)) * mix(0.26, 0.42, uMoon) * uDisc * (1.0 - on) * (1.0 - k.a * 0.5);
  gl_FragColor = vec4(ton(c), 0.0);
}`;

/** Jbal: 3 selasel mora ba3diyat-hom (l-9rab ghame9, l-b3id b telj) */
const mountains = () => {
  const pos: number[] = [], nor: number[] = [], m: number[] = [], ix: number[] = [], h1 = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const noise = (x: number, per: number, s: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), w = (j: number) => ((j % per) + per) % per; return h1(w(i), s) * (1 - u) + h1(w(i + 1), s) * u; };
  ([[34, 2.3, 11, 1, 220, 0.0], [52, 6.4, 9, 2, 260, 0.45], [82, 13.5, 8, 3, 300, 1.0]] as const).forEach(([R, H, f, s, seg, far]) => {
    const rows = 9, base = pos.length / 3, P: Vector3[][] = [];
    const high = (t: number) => { let v = 0, a = 1, k = f; for (let o = 0; o < 5; o++) { v += a * (1 - Math.abs(noise(t * k, k, s * 10 + o) * 2 - 1)); a *= 0.5; k *= 2; } return Math.pow(v / 1.9, 1.75); };
    for (let j = 0; j <= rows; j++) { P[j] = []; for (let i = 0; i <= seg; i++) { const t = i / seg, a = t * Math.PI * 2, e = j / rows, crag = (noise(t * 64 + j * 0.37, 64, s * 31 + j) - 0.5) * 0.30 * H * Math.sin(e * Math.PI), r = R - e * H * 0.75 + (noise(t * 90, 90, s * 57 + j) - 0.5) * H * 0.55 * (1 - e * 0.6), y = -0.4 + (high(t) * H + 0.4) * Math.pow(e, 0.86) + crag; P[j][i] = new Vector3(Math.sin(a) * r, y, Math.cos(a) * r); } }
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { const l = P[j][i ? i - 1 : seg - 1], r = P[j][i < seg ? i + 1 : 1], u = P[Math.min(rows, j + 1)][i], d = P[Math.max(0, j - 1)][i], n = r.clone().sub(l).cross(u.clone().sub(d)).normalize(); if (n.dot(P[j][i]) > 0) n.negate(); const p = P[j][i]; pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); m.push(far, p.y / H); if (j < rows && i < seg) { const k = base + j * (seg + 1) + i; ix.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); } }
  });
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute("aH", new BufferAttribute(new Float32Array(m), 2)); g.setIndex(ix); return g;
};
const HILL_V = "attribute vec2 aH; varying vec3 vP, vN; varying vec2 vH; void main() { vH = aH; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
const HILL_F = /* glsl */ `
${HGLSL}
${HEAVEN}
varying vec3 vP, vN; varying vec2 vH; uniform vec3 uKeyD, uAmbC;
/** Tsswira dayra (k * 2pi = 3adad s7i7): l-mochta9 bla n-naqza d atan, bach ma y-ban-ch khett f j-jbel */
vec4 round_(float a, float k, float s) { vec2 d = vec2(dFdx(a), dFdy(a)), y = vec2(dFdx(vP.y), dFdy(vP.y)) * s; d -= sign(d) * step(vec2(3.0), abs(d)) * 6.2831853; return textureGrad(uNz, vec2(a * k, vP.y * s), vec2(d.x * k, y.x), vec2(d.y * k, y.y)); }
void main() {
  vec3 d = vP - cameraPosition; float dist = length(d), g = texture2D(uNz, vP.xz * 0.045 + vP.y * 0.09).r, g2 = texture2D(uNz, vP.xy * 0.13 + vP.z * 0.05).g; vec3 N = normalize(vN + vec3(g - 0.5, (g2 - 0.5) * 0.5, g2 - 0.5) * 1.5);
  float at_ = atan(vP.x, vP.z), d1 = round_(at_, 17.8254, 0.34).g, d2 = round_(at_, 35.6507, 0.71).r; N = normalize(N + vec3(d1 - 0.5, (d2 - 0.5) * 0.6, d2 - 0.5) * 0.75); float g3 = round_(at_, 8.9127, 0.16).r * 0.84 + d1 * 0.16, gully = abs(g3 - 0.5) * 2.0, snow = vH.x * smoothstep(0.40, 0.60, vH.y + (g - 0.5) * 0.30 + (N.y - 0.4) * 0.45 - gully * 0.10 + (d2 - 0.5) * 0.06); vec3 wood = mix(vec3(0.020, 0.060, 0.034), vec3(0.060, 0.105, 0.048), g2), rock = mix(vec3(0.115, 0.062, 0.042), vec3(0.255, 0.165, 0.105), g3 * 0.6 + g * 0.4), c = mix(mix(wood, rock, smoothstep(0.16, 0.48, vH.y * (0.5 + vH.x * 0.7) + (g2 - 0.5) * 0.35)), vec3(0.80, 0.85, 0.86), snow);
  c *= (0.55 + 0.75 * smoothstep(0.0, 0.35, gully)) * (0.86 + 0.28 * d2); vec3 side = normalize(vec3(uKeyD.x, uKeyD.y * 0.75, uKeyD.z) + vec3(uOrb.x, 0.0, 0.0) * 0.8); float lit = max(dot(N, side), 0.0); c = c * (uKeyC * (0.04 + 1.25 * lit) + uAmbC * (0.55 + 0.35 * N.y)); float low = exp(-max(vP.y, 0.0) * 0.75); c = haze(c, d / dist, dist, mix(0.0040, 0.0056, uDark)); c = mix(c, veil(normalize(vec3(d.x, 0.004, d.z))), low * 0.38);
  gl_FragColor = vec4(ton(c), 1.0);
}`;

const WATER_V = "varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
/** L-mouja d l-bouhayra (l-film kay-3awd y-7sebha bo7dha mli l-camera wa9fa) */
export const WAVES = "vec2 waves(vec2 p, float t, float near) { return (texture2D(uNz, p * 0.085 + t * vec2(0.0050, 0.0075)).ba - 0.5) * 1.15 + (texture2D(uNz, p * vec2(0.27, 0.36) + t * vec2(-0.011, 0.0085)).ba - 0.5) * 0.85 + (texture2D(uNz, p * 1.05 + t * vec2(0.019, -0.026)).ba - 0.5) * 0.42 * near; }";
const WATER_F = /* glsl */ `
${HGLSL}
${HEAVEN}
${WAVES}
varying vec3 vP; uniform sampler2D uMirror; uniform vec2 uRes; uniform vec3 uKeyD, uAmbC; uniform float uGlass; uniform vec4 uDrop;
void main() {
  vec3 V = cameraPosition - vP; float dist = length(V); V /= dist; vec2 p = vP.xz; float t = uClock, near = 1.0 / (1.0 + dist * 0.055);
  vec2 n = waves(p, t, near);
  // 7al9at mli kat-t-lmess l-ma
  { vec2 q = p - uDrop.xy; float r = length(q), a = uDrop.z, w = sin((r - a * 1.15) * 22.0) * exp(-abs(r - a * 1.15) * 3.6) * exp(-a * 0.85) * uDrop.w; n += normalize(q + 1e-4) * w * 0.9; }
  vec3 N = normalize(vec3(n.x * 0.115, 1.0, n.y * 0.115)), R = reflect(-V, N); R.y = abs(R.y); float f = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0); f = max(f, 0.30);
  vec3 sky = heaven(R), c; if (uGlass > 0.5) { vec2 uv = gl_FragCoord.xy * uRes + N.xz * vec2(0.42, 0.95) * (0.35 + 0.65 * near) * min(1.0, 5.0 / dist); vec4 m = texture2D(uMirror, clamp(uv, 0.002, 0.998)); sky = m.rgb; }
  vec3 deep = vec3(0.0035, 0.034, 0.028) * (uKeyC * 0.55 + uAmbC * 2.6) + uMid * 0.030; c = mix(deep, sky * vec3(0.90, 0.98, 0.93), f);
  vec3 H = normalize(uOrb + V); float gli = pow(max(dot(N, H), 0.0), 420.0) * 3.0 + pow(max(dot(N, normalize(uKeyD + V)), 0.0), 260.0) * 0.25; c += uGlow * gli * uDisc * (1.0 - 0.45 * uDark);
  c = haze(c, -V, dist, 0.010); gl_FragColor = vec4(ton(c), uHdr > 0.5 ? 0.6 : 1.0);
}`;

export type DU = Record<string, IUniform>;
/** Uniforms mechtarkin: kol modda f d-denya kat-akhod-hom mn hna (nefs l-objet) */
export const newAir = () => { const v = () => ({ value: new Vector3() }); const nz = noiseTexture(); return { nz, u: { uZen: v(), uMid: v(), uHor: v(), uGlow: v(), uOrb: { value: new Vector3(0, 0.3, -1) }, uKeyC: v(), uKeyD: { value: new Vector3(0, 1, 0) }, uAmbC: v(), uDark: { value: 0 }, uClock: { value: 0 }, uPhase: { value: 0.3 }, uMoon: { value: 0 }, uDisc: { value: 1 }, uNz: { value: nz as Texture }, uHdr: { value: 0 }, uMirror: { value: null as Texture | null }, uRes: { value: new Vector2(1, 1) }, uGlass: { value: 0 }, uDrop: { value: { x: 0, y: 0, z: 9, w: 0 } } } }; };
export type Air = ReturnType<typeof newAir>;
export const makeArd = (air: Air) => {
  const u = air.u as unknown as DU, tri = new BufferGeometry(); tri.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const sky = new Mesh(tri, new ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: u, depthWrite: false })), hills = new Mesh(mountains(), new ShaderMaterial({ vertexShader: HILL_V, fragmentShader: HILL_F, uniforms: u, side: 2 })), flat = new PlaneGeometry(260, 260); flat.rotateX(-Math.PI / 2);
  const water = new Mesh(flat, new ShaderMaterial({ vertexShader: WATER_V, fragmentShader: WATER_F, uniforms: u })); [sky, hills, water].forEach((x, i) => { x.frustumCulled = false; x.renderOrder = [60, 50, 40][i]; });
  return { sky, hills, water, all: [sky, hills, water], dispose: () => { [sky, hills, water].forEach((x) => { x.geometry.dispose(); x.material.dispose(); }); air.nz.dispose(); } };
};
