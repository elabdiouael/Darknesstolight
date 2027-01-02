// Li mechtarek bin l-9eta3 d "L-yawm": l-mi7rab (l-khlwa f l-7it: jidar, ard, najmat d-dow), w l-modadat (n7as, lacquer).
import { DoubleSide, IUniform, Matrix3, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";
import { GLSL_TEX, GOLD, VERT, newBin, noiseTex } from "../kit";
import { Env } from "../atelier";
import { pic } from "./assets";

export type U = Record<string, IUniform>;
export const toolbox = (env: Env) => {
  const bin = newBin(), time = { value: 0 };
  const mat = (fragmentShader: string, uniforms: U = {}, o: { vert?: string; defines?: Record<string, string>; [k: string]: unknown } = {}) => {
    const { vert, defines, ...extra } = o;
    return bin.keep(new ShaderMaterial({ vertexShader: vert ?? VERT, fragmentShader: GLSL_TEX + fragmentShader, uniforms: { uTime: time, uNz: { value: noiseTex() }, ...uniforms }, defines: { ...defines }, ...extra }));
  };
  /** Zellij d l-7it (GLSL: MOSAIC) */
  const wall = () => ({ uZn: { value: pic(env.renderer, "jidar") }, uZm: { value: pic(env.renderer, "jidar-m") } });
  return { ...bin, time, mat, wall, two: { side: DoubleSide }, soft: { transparent: true, premultipliedAlpha: true, depthWrite: false }, env };
};
export type Tools = ReturnType<typeof toolbox>;

/** Zellij 7a9i9i mn Blender: kol 9et3a b mayla w lon dyalha. g = khana wa7da (najma), `rich` = l-lwan kamlin (l-ard), n = normale f had l-wejh, k.x = l-7ofra, k.y = dhab */
export const MOSAIC = /* glsl */ `uniform sampler2D uZn, uZm;
vec3 mosaic(vec2 g, float rich, out vec3 n, out vec2 k) {
  vec2 u = g * 0.25, dx = dFdx(u), dy = dFdy(u); dx *= min(1.0, 0.03 / max(length(dx), 1e-6)); dy *= min(1.0, 0.03 / max(length(dy), 1e-6));
  vec3 a = textureGrad(uZn, u, dx, dy).rgb, m = textureGrad(uZm, u, dx, dy).rgb; n = vec3(a.xy * 2.0 - 1.0, 0.0); n.z = sqrt(max(0.05, 1.0 - dot(n.xy, n.xy)));
  float star = smoothstep(0.66, 0.88, m.r), arm = smoothstep(0.20, 0.36, m.r) * (1.0 - star), dot_ = smoothstep(0.72, 0.90, m.b), jir = smoothstep(0.25, 0.42, m.b) * (1.0 - dot_);
  vec3 c = mix(mix(vec3(0.010, 0.088, 0.060), vec3(0.020, 0.200, 0.136), m.g), mix(vec3(0.005, 0.050, 0.036), vec3(0.011, 0.098, 0.070), m.g), arm);
  c = mix(c, mix(vec3(0.046, 0.205, 0.140), vec3(0.46, 0.41, 0.28), rich) * (0.8 + 0.4 * m.g), star); c = mix(c, vec3(0.60, 0.40, 0.14) * mix(0.62, 1.0, rich), dot_); c = mix(c, mix(vec3(0.060, 0.075, 0.042), vec3(0.14, 0.12, 0.066), rich), jir);
  k = vec2(mix(0.30, 1.0, smoothstep(0.25, 0.95, a.b)), dot_); return c * k.x; }
/** Lem3a d zzaj fo9 z-zellij */
vec3 glaze(vec3 rd, vec3 n, float e) { float f = 0.045 + 0.55 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0); return env(reflect(rd, n), e) * f; }`;
/** N7as: uHot = d-dow li fih (najma / ma7ed m-che3oul) */
export const BRASS_FRAG = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform vec3 uL; uniform float uE, uHot;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N;
  N = normalize(N + 0.04 * vec3(sin(vO.y * 0.31 + sin(vO.x * 0.2)), sin(vO.x * 0.27 + sin(vO.y * 0.23)), 0.0));
  vec3 R = reflect(-V, N), Ld = uL - vP; float r = length(Ld); Ld /= r; R.x = min(R.x, 0.62);
  vec3 col = env(R, 0.45 + 0.4 * uE) * BRASS + ${GOLD} * uE * (0.35 * max(dot(N, Ld), 0.0) + 0.7 * pow(max(dot(N, normalize(Ld + V)), 0.0), 26.0));
  col += vec3(1.0, 0.68, 0.28) * uHot;
  gl_FragColor = vec4(ton(col), 1.0);
}`;

/** T-t9abi d l-fanous 3la 7sab l-jiha (3 stoura d njoum): nefs-ha 3la l-jism w 3la l-7it */
export const HOLES = /* glsl */ `
float holes(vec3 d, float soft) {
  float az = atan(d.z, d.x) / 6.2831853, el = asin(clamp(d.y, -1.0, 1.0)), s = 0.0;
  for (int i = -1; i <= 1; i++) { float e = float(i) * 0.52, n = i == 0 ? 10.0 : 9.0, c = cos(e); vec2 q = vec2((fract(az * n + (i == 0 ? 0.0 : 0.5)) - 0.5) * 6.2831853 / n * c, el - e); s = max(s, smoothstep(soft, -soft, star8(q, i == 0 ? 0.17 : 0.13))); }
  return s;
}`;

/** Khlwa f l-7it: chou3a3 l-3in kay-t9ate3 m3a l-khams wjouh f l-pixel (quad wa7ed, 0 geometrie), w d-dow mn fanous b t9abi */
const NICHE_FRAG = HOLES + MOSAIC + /* glsl */ `
varying vec3 vP; uniform vec2 uBox; uniform float uDeep, uE, uTile, uStars, uDado; uniform vec3 uL, uTint; uniform vec4 uShade; uniform mat3 uInv;
void main() {
  vec3 rd = normalize(vP - cameraPosition), p = vP, X = vec3(1.0, 0.0, 0.0), Y = vec3(0.0, 1.0, 0.0), n; vec2 h = uBox * 0.5, zk;
  float tz = (-uDeep - p.z) / rd.z, tx = rd.x == 0.0 ? 1e9 : ((rd.x > 0.0 ? h.x : -h.x) - p.x) / rd.x, ty = rd.y == 0.0 ? 1e9 : ((rd.y > 0.0 ? h.y : -h.y) - p.y) / rd.y;
  float t = min(tz, min(tx, ty)); vec3 q = p + rd * t, N; vec2 g; float floor_ = 0.0;
  if (t == tz) { N = vec3(0.0, 0.0, 1.0); g = q.xy; } else if (t == tx) { N = vec3(-sign(rd.x), 0.0, 0.0); X = vec3(0.0, 0.0, 1.0); g = vec2(q.z + uDeep + h.x * sign(rd.x), q.y); }
  else { N = vec3(0.0, -sign(rd.y), 0.0); Y = vec3(0.0, 0.0, -1.0); g = vec2(q.x, -q.z - uDeep - h.y); floor_ = step(rd.y, 0.0); }
  g.y += h.y;
  // T7t (dado) w l-ard: l-lwan kamlin; l-fo9: khder hadi
  float low = max(floor_, step(g.y, uDado)), band = smoothstep(2.6, 1.2, abs(g.y - uDado)) * (1.0 - floor_) * step(1.0, uDado);
  vec3 col = mosaic(g / uTile, low, n, zk); n = normalize(X * n.x + Y * n.y + N * n.z);
  vec3 L = uL - q; float r = length(L); L /= r;
  float lam = max(dot(n, L), 0.0), fall = 1.0 / (1.0 + r * r / (uBox.y * uBox.y * 0.30)), hs = uStars > 0.0 ? holes(uInv * -L, 0.010 + r / uBox.y * 0.022) : 1.0, star = mix(1.0, 0.16 + 1.25 * hs, uStars);
  vec3 gold = vec3(0.86, 0.60, 0.25);
  col = mix(col, gold * 0.62, band);
  col = mix(col, vec3(0.42, 0.27, 0.085), uStars * hs * 0.6 * step(floor_, 2.0));
  vec3 lit = col * (0.30 + uTint * uE * (2.6 * lam * fall * star + 0.25 * fall)) + ${GOLD} * uE * lam * fall * star * mix(0.05, 0.22, uStars);
  vec3 H = normalize(L - rd); lit += ${GOLD} * uE * fall * pow(max(dot(n, H), 0.0), 70.0) * (0.55 + 0.5 * floor_ + 1.2 * zk.y) * star; lit += glaze(rd, n, 0.5) * uTint * (0.35 + 0.65 * fall * star * min(uE, 1.2)) * zk.x;
  // Zwaya kay-ghem9ou (AO) + dell d l-7aja li fo9 l-ard
  vec3 e = vec3(h.x - abs(q.x), h.y - abs(q.y), q.z + uDeep); float ao = (t == tx ? 1.0 : smoothstep(-6.0, uDeep * 0.55, e.x)) * (t == ty ? 1.0 : smoothstep(-6.0, uDeep * 0.55, e.y)) * (t == tz ? 1.0 : smoothstep(-8.0, uDeep * 0.5, e.z));
  lit *= mix(0.42, 1.0, ao);
  if (floor_ > 0.5 && uShade.z > 0.0) { vec2 s = (q.xz - uShade.xy) / uShade.zw; lit *= 1.0 - 0.72 * exp(-dot(s, s) * 1.6); }
  lit *= mix(0.55, 1.0, smoothstep(0.0, 0.16, min(vP.x / uBox.x + 0.5, 0.5 - vP.x / uBox.x)));
  gl_FragColor = vec4(ton(lit) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
export const niche = (T: Tools) => {
  const u = { uBox: { value: new Vector2(1, 1) }, uDeep: { value: 90 }, uE: { value: 1 }, uTile: { value: 46 }, uStars: { value: 0 }, uDado: { value: 0 }, uL: { value: new Vector3() }, uTint: { value: new Vector3(0.84, 0.94, 0.82) }, uShade: { value: new Vector4(0, 0, 0, 1) }, uInv: { value: new Matrix3() } };
  const mesh = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(NICHE_FRAG, { ...T.wall(), ...u }, { depthWrite: false })); mesh.renderOrder = -10; mesh.frustumCulled = false;
  return { mesh, u, size: (w: number, h: number) => { mesh.scale.set(w, h, 1); u.uBox.value.set(w, h); } };
};

/** Dell rtab (quad f l-hwa) */
export const SHADOW_FRAG = `varying vec2 vUv; uniform float uDark; void main() { vec2 q = (vUv - 0.5) * 2.0; float a = exp(-dot(q, q) * 3.2) * smoothstep(1.0, 0.6, length(q)) * uDark; gl_FragColor = vec4(0.0, 0.012, 0.007, 1.0) * a; }`;
/** Hala d dow */
export const GLOW_FRAG = `varying vec2 vUv; uniform float uE; uniform vec3 uTint; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q); gl_FragColor = vec4(uTint * uE * (exp(-d * d * 5.0) * 0.55 + exp(-d * 4.0) * 0.4) * smoothstep(1.0, 0.55, d), 0.0); }`;
