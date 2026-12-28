// "Khizanat d-dou3a": khizana d l-3ar3ar m-n9oucha w m-zow9a (zouaq fassi), 12 dorj: kol tasnif 3ndo dorj, + l-favoris + d-deftar.
//  - Lamsa 3la dorj: kay-t-7ell (geometrie dyal bes7: jnab, 9a3, w braouat mtwiyin fih), kay-khrej mno dow, w bra kat-tla3 w kat-t-fered 9eddamek
//  - L-bra fiha n-nass kif ma howa (canvas b l-font d l-mushaf); lamsa 3liha = khlwa, lamsa 3la dorj akhor = kat-rje3 l blassta
//  - 3 x 4 f tele, 4 x 3 wla 6 x 2 f PC. Jerra = l-khizana kat-dour chwiya
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Points, Scene, SphereGeometry, TorusGeometry, Vector3, Vector4 } from "three";
import { clamp, damp, ease, fontsReady, mix, paint } from "../kit";
import type { StageMake, StagePiece } from "../stage";
import { toolbox } from "../today/studio";
import { makeVeil } from "../veil";

export interface KhizanaData { labels: string[]; /** dorj m-7loul (-1: walou) */ open: number; /** n-nass d l-bra */ text: string; /** l-bra barra wla mkhebbya */ out: boolean; rtl: boolean; top: number; bottom: number }

const N = 12, CW = 1, CH = 0.70, GAP = 0.07, EDGE = 0.17, DEEP = 0.72, SLIDE = 0.60, LW = 2.42, LH = 1.86, PXW = 1180, PXH = Math.round((PXW * LH) / LW);

const LIGHT = /* glsl */ `
uniform vec4 uAct; uniform float uDim, uTime; uniform vec2 uHalf;
vec3 shade(vec3 a, vec3 N, vec3 P, float gloss, float metal) {
  vec3 Vw = normalize(cameraPosition - P); vec3 L1 = normalize(vec3(-1.9, 2.9, 4.4) - P), L2 = normalize(vec3(2.6, 2.0, 3.4) - P); float d1 = max(dot(N, L1), 0.0), d2 = max(dot(N, L2), 0.0);
  float pool = 0.62 + 0.52 * exp(-dot(P.xy - vec2(-0.3, 0.7), P.xy - vec2(-0.3, 0.7)) * 0.20);
  vec3 c = a * (vec3(1.0, 0.87, 0.64) * d1 * 1.62 + vec3(0.55, 0.85, 0.68) * d2 * 0.34 + vec3(0.13, 0.16, 0.125)) * pool;
  c += mix(vec3(1.0, 0.86, 0.6), a * 1.6, metal) * (pow(max(dot(N, normalize(L1 + Vw)), 0.0), mix(18.0, 60.0, gloss)) * gloss * 0.75) * pool; if (metal > 0.5) c += env(reflect(-Vw, N), 0.45) * a * 0.75;
  c *= uDim; vec3 G = vec3(uAct.xy + vec2(0.0, 0.30), 0.42) - P; float r2 = dot(G, G); c += a * vec3(1.0, 0.66, 0.28) * uAct.w * (0.20 + 0.80 * max(dot(N, G / sqrt(r2)), 0.0)) * 0.60 / (0.10 + r2); return c; }
float grainOf(vec2 p) { float w = vnoise(p * vec2(1.3, 6.0)); return 0.5 + 0.5 * sin((p.y * 26.0 + w * 7.0 + vnoise(p * vec2(4.0, 40.0)) * 2.0)); }
vec3 cedar(vec2 p) { float g = grainOf(p); return mix(vec3(0.150, 0.060, 0.022), vec3(0.330, 0.145, 0.055), g * 0.65 + 0.35 * vnoise(p * vec2(9.0, 70.0))); }
/** Dell d d-dorj l-m7loul 3la li t7to */
float under(vec2 p) { vec2 q = p - uAct.xy - vec2(0.05, -${(CH * 0.62).toFixed(3)}); return 1.0 - 0.62 * uAct.z * smoothstep(0.62, 0.40, abs(q.x)) * smoothstep(0.42, 0.0, abs(q.y)) * step(p.y, uAct.y - ${(CH * 0.42).toFixed(3)}); }`;

const DV = /* glsl */ `attribute vec4 aI; attribute float aS; attribute vec3 aN; varying vec3 vP, vN, vL; flat varying vec2 vI; varying float vS; void main() { vec3 p = position; p.z += aI.w * ${SLIDE.toFixed(3)}; p.xy += aI.xy; vL = position; vI = vec2(aI.z, aI.w); vS = aS; vP = p; vN = aN; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const DF = LIGHT + /* glsl */ `
varying vec3 vP, vN, vL; flat varying vec2 vI; varying float vS; uniform sampler2D uLabels;
const vec2 HS = vec2(${(CW / 2).toFixed(3)}, ${(CH / 2).toFixed(3)});
vec4 motif(vec2 p, float id) { float k = mod(id, 3.0); vec2 q = p - vec2(0.0, 0.085); vec2 r = vec2(q.x + q.y, q.y - q.x) * 0.70710678;
  float a = star8(q, 0.150), b = star8(r, 0.088), ring_ = abs(length(q) - 0.205), g; if (k < 0.5) g = min(abs(a), min(abs(b), abs(star8(q, 0.045)))); else if (k < 1.5) g = min(abs(length(q) - 0.150), min(abs(b), abs(a + 0.05))); else g = min(abs(a), abs(length(q) - 0.092));
  vec2 s = vec2(abs(q.x) - 0.335, q.y); float side = min(abs(star8(s, 0.078)), abs(length(s) - 0.040)); g = min(g, side); float arms = abs(abs(q.x) - 0.225) < 0.10 ? abs(abs(q.y) - 0.012) : 1.0; g = min(g, arms);
  return vec4(g, k > 0.5 && k < 1.5 ? step(length(q), 0.150) : step(a, 0.0), step(b, 0.0), step(star8(s, 0.078), 0.0)); }
float plateD(vec2 p) { vec2 q = abs(p - vec2(0.0, -0.225)) - vec2(0.375, 0.060); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.018; }
float high(vec2 p, float id) { vec2 e2 = HS - abs(p); float e = min(e2.x, e2.y); float h = smoothstep(0.0, 0.028, e) * 0.020 - 0.013 * smoothstep(0.052, 0.062, e) + 0.010 * smoothstep(0.062, 0.070, e) * smoothstep(0.092, 0.084, e); float m = motif(p, id).x; h += step(0.10, e) * 0.0065 * smoothstep(0.013, 0.004, m); h = mix(h, 0.026, smoothstep(0.006, -0.004, plateD(p))); return h; }
void main() {
  vec3 N = normalize(vN), c; float part = floor(vS + 0.5), id = vI.x;
  if (part < 0.5) {
    vec2 p = vL.xy, f = vec2(max(0.0022, fwidth(p.x)), 0.0); float h0 = high(p, id); N = normalize(vec3((h0 - high(p + f.xy, id)) / f.x, (h0 - high(p + f.yx, id)) / f.x, 1.0) * vec3(1.15, 1.15, 1.0));
    vec2 e2 = HS - abs(p); float e = min(e2.x, e2.y), px = f.x; vec4 m = motif(p, id); float pl = plateD(p), h = hash21(vec2(id, 7.0));
    vec3 g1 = mix(vec3(0.010, 0.125, 0.085), vec3(0.012, 0.105, 0.150), step(0.55, h)); if (id > 9.5 && id < 10.5) g1 = vec3(0.190, 0.018, 0.030); if (id > 10.5) g1 = vec3(0.170, 0.095, 0.020); if (id < 0.5) g1 = vec3(0.012, 0.160, 0.095);
    vec3 pan = g1 * (0.85 + 0.3 * vnoise(p * 60.0)); pan = mix(pan, vec3(0.70, 0.60, 0.40) * 0.62, m.y * (1.0 - m.z) * 0.85); pan = mix(pan, vec3(0.260, 0.030, 0.028), m.z * 0.9 * step(0.35, h)); pan = mix(pan, mix(g1 * 2.2, vec3(0.62, 0.50, 0.28), 0.25), m.w * 0.8);
    vec2 dg = p * 13.0; vec4 z = zellige(dg); pan = mix(pan, pan * 1.7 + vec3(0.02, 0.015, 0.0), (1.0 - m.y) * (1.0 - m.w) * smoothstep(0.05, 0.02, z.x) * 0.5);
    pan = mix(pan, vec3(0.86, 0.60, 0.24), smoothstep(0.0065 + px, 0.0045, m.x)); c = cedar(p + vec2(id * 3.1, id)); c = mix(c, pan, smoothstep(0.094, 0.100, e)); float line = smoothstep(0.006 + px, 0.003, abs(e - 0.095)); c = mix(c, vec3(0.86, 0.60, 0.24), line * 0.9);
    float gloss = 0.35, metal = max(line, step(0.1, e) * smoothstep(0.0065 + px, 0.0045, m.x)) * 0.6;
    if (pl < px) { float a = smoothstep(px, -px, pl); vec3 br = vec3(0.80, 0.56, 0.23) * (0.86 + 0.22 * vnoise(p * vec2(90.0, 7.0))); vec2 uv = (p - vec2(0.0, -0.225)) / vec2(0.762, 0.146) + 0.5; vec2 cell = vec2(mod(id, 3.0), floor(id / 3.0)); float ink = uv.y > 0.0 && uv.y < 1.0 && uv.x > 0.0 && uv.x < 1.0 ? texture2D(uLabels, vec2((cell.x + uv.x) / 3.0, 1.0 - (cell.y + 1.0 - uv.y) / 4.0)).a : 0.0; br = mix(br, vec3(0.055, 0.026, 0.006), ink * 0.96); br *= 1.0 - 0.45 * smoothstep(0.010, 0.0, abs(pl + 0.010)); c = mix(c, br, a); gloss = mix(gloss, 0.8 * (1.0 - ink), a); metal = mix(metal, 0.5 * (1.0 - ink), a); }
    c = shade(c, N, vP, gloss, metal) * mix(0.35, 1.0, smoothstep(0.0, 0.02, e)); float on = vI.y; c *= mix(under(vP.xy), 1.0, on); c += vec3(1.0, 0.62, 0.22) * 0.05 * on * smoothstep(0.2, 0.35, p.y);
  } else if (part < 2.5) { c = cedar(vL.zx * vec2(1.0, 1.0) + vL.y) * (part > 1.5 ? 0.8 : 1.0); vec3 k = shade(c, N, vP, 0.1, 0.0); float d = clamp(-vL.z / ${DEEP.toFixed(2)}, 0.0, 1.0); c = k * mix(1.0, 0.25, d * (1.0 - vI.y * 0.5)) + c * vec3(1.0, 0.62, 0.26) * uAct.w * 1.1 * (part > 1.5 ? 1.0 : 0.25); }
  else if (part < 3.5) { float s = 0.5 + 0.5 * sin(vL.y * 90.0); c = mix(vec3(0.80, 0.68, 0.44), vec3(0.93, 0.84, 0.62), s * 0.4 + 0.4); c = shade(c, N, vP, 0.1, 0.0) * 0.8 + c * vec3(1.0, 0.72, 0.36) * uAct.w * 0.35; }
  else if (part < 4.5) c = shade(vec3(0.02, 0.26, 0.15), N, vP, 0.5, 0.0);
  else c = shade(vec3(0.90, 0.63, 0.26), N, vP, 0.9, 1.0);
  gl_FragColor = vec4(ton(c), 1.0); }`;

const BV = `varying vec3 vP, vN, vL; void main() { vL = position; vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
/** Jism l-khizana: l-wjeh (b t-t9ab d d-drouj), j-jnab, t-taj w l-qa3ida */
const BF = LIGHT + /* glsl */ `varying vec3 vP, vN, vL; uniform float uKind, uMid;
void main() { vec3 N = normalize(vN); vec3 c; float gloss = 0.3, metal = 0.0; vec2 p = vP.xy;
  if (uKind < 0.5 && N.z > 0.5) {
    vec2 in_ = uHalf - ${EDGE.toFixed(3)}, g = (p + in_ - ${(GAP / 2).toFixed(4)}) / vec2(${(CW + GAP).toFixed(3)}, ${(CH + GAP).toFixed(3)}); vec2 f = (fract(g) - 0.5) * vec2(${(CW + GAP).toFixed(3)}, ${(CH + GAP).toFixed(3)}) + ${(GAP / 2).toFixed(4)} * 0.0; vec2 h = abs(f) - vec2(${(CW / 2).toFixed(3)}, ${(CH / 2).toFixed(3)}); bool inside = abs(p.x) < in_.x && abs(p.y) < in_.y; float hole = max(h.x, h.y);
    c = cedar(p.yx * 0.9 + 3.0) * 0.85; float e = min(uHalf.x - abs(p.x), uHalf.y - abs(p.y));
    if (inside && hole < 0.012) { c = vec3(0.012, 0.006, 0.003); vec2 cc = p - f; float mine = step(length(cc - uAct.xy), 0.2); c += vec3(0.75, 0.34, 0.10) * mine * uAct.w * 0.28 * smoothstep(-0.38, 0.35, f.y); gl_FragColor = vec4(ton(c * uDim), 1.0); return; }
    if (!inside) { bool hz = uHalf.y - abs(p.y) < uHalf.x - abs(p.x); float along = hz ? p.x : p.y, across = e - ${(EDGE / 2).toFixed(3)}; vec2 q = vec2(mod(along + 0.08, 0.16) - 0.08, across); float s = star8(q, 0.046), s2 = star8(vec2(q.x + q.y, q.y - q.x) * 0.70710678, 0.046), k = min(s, s2), px = fwidth(p.x); vec3 z = mix(vec3(0.012, 0.115, 0.080), vec3(0.72, 0.60, 0.36) * 0.7, step(k, 0.0)); z = mix(z, vec3(0.24, 0.028, 0.026), step(length(q), 0.022)); float gl = min(abs(k), abs(abs(across) - 0.058)); float ln = smoothstep(0.005 + px, 0.002, gl); z = mix(z, vec3(0.86, 0.60, 0.24), ln); c = mix(c, z, step(abs(across), 0.060)); metal = ln * 0.6; N = normalize(N + vec3(0.0, -0.35, 0.0) * smoothstep(0.02, 0.0, abs(abs(across) - 0.066)) * sign(across)); }
    c = shade(c, N, vP, gloss, metal) * under(p);
  } else if (uKind < 0.5) { c = shade(cedar(vP.zy + 5.0), N, vP, 0.2, 0.0) * 0.7; }
  else { float ly = vP.y - uMid; vec2 q = vec2(mod(p.x + 0.11, 0.22) - 0.11, ly); float hh = uKind > 1.5 ? 0.09 : 0.16; vec3 z = cedar(vP.xy * 0.8 + 8.0); float px = fwidth(p.x); if (N.z > 0.5 && uKind < 1.5) { float a = max(abs(q.x) - 0.082, q.y > 0.0 ? length(vec2(q.x, q.y)) - 0.082 : -q.y - 0.10); z = mix(z, vec3(0.012, 0.13, 0.09), step(a, 0.0)); float d = length(q - vec2(0.0, -0.01)) - 0.026; z = mix(z, vec3(0.80, 0.56, 0.24), step(d, 0.0)); float ln = smoothstep(0.005 + px, 0.002, min(abs(a), abs(hh - 0.022 - abs(ly)))); z = mix(z, vec3(0.86, 0.60, 0.24), ln); metal = ln * 0.6; N = normalize(N + vec3(q.x * 2.0, 0.6, 0.0) * smoothstep(0.03, 0.0, abs(a)) * 0.6); } c = shade(z, N, vP, 0.35, metal); }
  gl_FragColor = vec4(ton(c), 1.0); }`;

const WALL = LIGHT + /* glsl */ `varying vec3 vP, vN, vL; void main() { vec2 p = vP.xy; float n = vnoise(p * 2.1) * 0.5 + vnoise(p * 6.0) * 0.3 + vnoise(p * 19.0) * 0.2; vec3 c = mix(vec3(0.010, 0.080, 0.056), vec3(0.024, 0.150, 0.104), n);
  vec4 z = zellige(p * 2.4); c = mix(c, c * 1.35 + vec3(0.02, 0.014, 0.004), smoothstep(0.03, 0.012, z.x) * 0.45); float l = exp(-dot((p - vec2(-0.2, 1.3)) * vec2(0.34, 0.50), (p - vec2(-0.2, 1.3)) * vec2(0.34, 0.50))) * 1.55; vec2 q = abs(p - vec2(0.16, -0.20)) - uHalf - vec2(0.05, 0.10); float sh = smoothstep(0.55, -0.12, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
  c *= (0.20 + l * vec3(1.0, 0.92, 0.70)) * (1.0 - 0.68 * sh) * mix(0.75, 1.0, uDim); c += vec3(1.0, 0.60, 0.22) * 0.05 * uAct.w * exp(-dot(p - uAct.xy, p - uAct.xy) * 0.4); gl_FragColor = vec4(ton(c), 1.0); }`;
const FLOOR = LIGHT + /* glsl */ `varying vec3 vP, vN, vL; void main() { vec2 p = vP.xz; vec4 z = zellige(p * 2.6); float h = hash21(z.zw + 3.0); vec3 c = mix(vec3(0.010, 0.085, 0.060), vec3(0.030, 0.230, 0.155), z.y * 0.7 + h * 0.3); c = mix(c, vec3(0.58, 0.46, 0.26), step(0.78, h) * z.y * 0.6); c = mix(c, vec3(0.010, 0.030, 0.020), smoothstep(0.030, 0.016, z.x)); float sh = smoothstep(uHalf.x + 0.5, uHalf.x - 0.1, abs(p.x)) * smoothstep(1.1, -0.1, p.y); vec3 V = normalize(cameraPosition - vP); float fr = pow(1.0 - V.y, 3.0);
  c = c * (0.42 + 0.6 * exp(-dot(p, p) * 0.10)) * (1.0 - 0.62 * sh) * mix(0.7, 1.0, uDim) + vec3(0.30, 0.15, 0.06) * fr * 0.28 * smoothstep(uHalf.x + 0.1, uHalf.x - 0.1, abs(p.x)) * smoothstep(1.6, 0.0, p.y); c += vec3(1.0, 0.62, 0.25) * uAct.w * 0.05 * exp(-pow(p.x - uAct.x, 2.0) * 1.4 - p.y * p.y * 0.6); gl_FragColor = vec4(ton(c), 1.0); }`;

/** L-bra: kat-t-fered mn west l l-atraf, w l-atraf mtwiyin */
const LV = /* glsl */ `uniform float uP; varying vec2 vUv; varying vec3 vP, vN; varying float vR; void main() { vUv = uv; float half_ = ${(LH / 2).toFixed(3)} * mix(0.10, 1.0, uP), y = position.y / ${(LH / 2).toFixed(3)}, s = sign(y), a = abs(y) * ${(LH / 2).toFixed(3)}; float R = 0.060 + 0.035 * (1.0 - uP); vec3 p = vec3(position.x, 0.0, 0.0), n = vec3(0.0, 0.0, 1.0); vR = 0.0; float flat_ = half_ - 0.05;
  if (a < flat_) { p.y = s * a; p.z = 0.05 * cos(position.x * 1.1) + 0.02 * sin(a * 3.0); } else { float t = (a - flat_) / R; t = min(t, 6.6 + 0.0); float rr = R * (1.0 - 0.035 * t); p.y = s * (flat_ + rr * sin(t)); p.z = 0.05 * cos(position.x * 1.1) + 0.02 * sin(flat_ * 3.0) + rr * (1.0 - cos(t)); n = vec3(0.0, -s * sin(t), cos(t)); vR = min(t, 1.0); }
  vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`;
const LF = /* glsl */ `varying vec2 vUv; varying vec3 vP, vN; varying float vR; uniform sampler2D uText; uniform float uP, uTime; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); bool back = !gl_FrontFacing; if (dot(N, V) < 0.0) N = -N; vec4 t = texture2D(uText, vUv); float f = vnoise(vUv * vec2(320.0, 90.0)) * 0.05 + vnoise(vUv * 7.0) * 0.07; vec3 c = mix(vec3(0.90, 0.80, 0.56), vec3(0.965, 0.905, 0.735), 0.62 + f); vec2 e = min(vUv, 1.0 - vUv); c *= 1.0 - 0.22 * smoothstep(0.09, 0.0, min(e.x, e.y)); if (!back) c = mix(c, t.rgb / max(t.a, 0.001), t.a); else c *= 0.8;
  vec3 L = normalize(vec3(-0.5, 0.75, 0.85)); float l = 0.42 + 0.62 * max(dot(N, L), 0.0); c = pow(c, vec3(1.45, 1.5, 1.75)) * l * 1.42; c += vec3(1.0, 0.85, 0.55) * 0.05 * pow(max(0.0, 1.0 - abs(vUv.x * 0.8 + vUv.y * 0.6 - mod(uTime * 0.16, 3.0)) * 7.0), 2.0) * (1.0 - vR); gl_FragColor = vec4(1.0 - exp(-c * 1.9), 1.0) * smoothstep(0.0, 0.10, uP); }`;

/** N-nass 3la 9ed l-bra: akbar khatt li kay-dkhel, bla ma y-tbeddel 7ta 7erf */
const write = (c: CanvasRenderingContext2D, text: string) => {
  const W = PXW, H = PXH; c.clearRect(0, 0, W, H); const gold = "#a87420";
  c.strokeStyle = gold; c.lineWidth = 5; c.strokeRect(46, 92, W - 92, H - 184); c.lineWidth = 2; c.strokeRect(58, 104, W - 116, H - 208);
  c.fillStyle = "#0e5a40"; for (const [x, y] of [[52, 98], [W - 52, 98], [52, H - 98], [W - 52, H - 98]]) { c.save(); c.translate(x, y); for (let k = 0; k < 2; k++) { c.rotate((Math.PI / 4) * k); c.fillRect(-15, -15, 30, 30); } c.fillStyle = "#e0b45a"; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); c.restore(); }
  c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#2b1c06"; const words = text.split(" "), maxW = W - 190, maxH = H - 270;
  for (let px = 104; px >= 26; px -= 3) { c.font = `${px}px "Amiri Quran", "Amiri", serif`; const lines: string[] = []; let l = ""; for (const w of words) { const n = l ? `${l} ${w}` : w; if (l && c.measureText(n).width > maxW) { lines.push(l); l = w; } else l = n; } if (l) lines.push(l);
    const lh = px * 2.0; if ((lines.length * lh > maxH || lines.some((x) => c.measureText(x).width > maxW)) && px > 29) continue; const y0 = H / 2 - (lines.length * lh) / 2 + lh * 0.62; lines.forEach((x, i) => c.fillText(x, W / 2, y0 + i * lh)); break; }
};

export const makeKhizana: StageMake<KhizanaData> = (env): StagePiece<KhizanaData> => {
  const T = toolbox(env), scene = new Scene(), cam = new PerspectiveCamera(30, 1, 0.1, 60), act = new Vector4(0, 0, 0, 0), half = { x: 2, y: 2 };
  const labels = T.keep(paint(1536, 512, () => {}, 8)), letter = T.keep(paint(PXW, PXH, () => {}, 8));
  const u = { uAct: { value: act }, uDim: { value: 1 }, uHalf: { value: half }, uLabels: { value: labels }, uText: { value: letter }, uP: { value: 0 } };
  const mesh = (g: BufferGeometry, m: ReturnType<typeof T.mat>, order = 0) => { const x = new Mesh(T.keep(g), m); x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
  const wall = mesh(new PlaneGeometry(30, 16), T.mat(WALL, u, { vert: BV })); wall.position.z = -DEEP - 0.06; const ground = mesh(new PlaneGeometry(30, 9), T.mat(FLOOR, u, { vert: BV })); ground.rotation.x = -Math.PI / 2;
  const mid = [0, 0, 0].map((v) => ({ value: v })), kind = (k: number) => T.mat(BF, { ...u, uKind: { value: k }, uMid: mid[k] }, { vert: BV }), body = mesh(new BoxGeometry(1, 1, 1), kind(0)), crown = mesh(new BoxGeometry(1, 1, 1), kind(1)), foot = mesh(new BoxGeometry(1, 1, 1), kind(2));

  // ---- Dorj: wjeh + 3 jnab + 9a3 + braouat + 7al9a (rasma wa7da l 12) ----
  const G = T.keep(new InstancedBufferGeometry()), P: number[] = [], NN: number[] = [], S: number[] = [], I: number[] = [];
  const put = (g: BufferGeometry, s: number) => { const p = g.attributes.position, n = g.attributes.normal, o = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); NN.push(n.getX(i), n.getY(i), n.getZ(i)); S.push(s); } const ix = g.index!; for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + o); g.dispose(); };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, s: number) => put(new BoxGeometry(w, h, d).translate(x, y, z), s);
  put(new PlaneGeometry(CW, CH).translate(0, 0, 0.055), 0); box(CW, CH, 0.053, 0, 0, 0.027, 1);
  const bw = CW - 0.08, bh = CH * 0.72, by = -CH / 2 + bh / 2 + 0.03; box(0.03, bh, DEEP, -bw / 2, by, -DEEP / 2, 1); box(0.03, bh, DEEP, bw / 2, by, -DEEP / 2, 1); box(bw, 0.02, DEEP, 0, by - bh / 2, -DEEP / 2, 2); box(bw, bh, 0.02, 0, by, -DEEP, 2);
  for (let i = 0; i < 8; i++) { const x = -0.38 + (i % 4) * 0.25 + (i > 3 ? 0.09 : 0), z = -0.15 - (i > 3 ? 0.22 : 0) - 0.03 * (i % 2), t = ((i * 37) % 7) / 7 - 0.5, y = by + 0.05 + ((i * 13) % 5) * 0.012; put(new CylinderGeometry(0.062, 0.062, bh * 0.98, env.lite ? 9 : 14, 1).rotateZ(t * 0.22).translate(x, y, z), 3); put(new CylinderGeometry(0.0665, 0.0665, 0.045, env.lite ? 9 : 14, 1, true).rotateZ(t * 0.22).translate(x - t * 0.02, y + 0.10, z), 4); }
  put(new SphereGeometry(0.030, 10, 8).translate(0, 0.120, 0.080), 5); put(new TorusGeometry(0.066, 0.0105, 8, env.lite ? 18 : 26).rotateX(-0.22).translate(0, 0.055, 0.094), 5);
  G.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); G.setAttribute("aN", new BufferAttribute(new Float32Array(NN), 3)); G.setAttribute("aS", new BufferAttribute(new Float32Array(S), 1)); G.setIndex(I); G.instanceCount = N;
  const inst = new Float32Array(N * 4), aI = new InstancedBufferAttribute(inst, 4); aI.setUsage(DynamicDrawUsage); G.setAttribute("aI", aI); const drawers = new Mesh(G, T.mat(DF, u, { vert: DV })); drawers.frustumCulled = false; scene.add(drawers);

  const bra = mesh(new PlaneGeometry(LW, LH, 14, env.lite ? 70 : 120), T.mat(LF, u, { vert: LV, ...T.two, ...T.soft, depthWrite: true }), 5);
  // Dow tale3 mn d-dorj + ghobra
  const DUST = env.lite ? 40 : 80, dp = new Float32Array(DUST * 3); for (let i = 0; i < DUST * 3; i++) dp[i] = Math.random(); const dg = T.keep(new BufferGeometry()); dg.setAttribute("position", new BufferAttribute(dp, 3)); const du = { uPx: { value: 1 }, uAct: u.uAct };
  const dust = new Points(dg, T.mat(`varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.78, 0.40) * exp(-d * d * 3.5) * smoothstep(1.0, 0.6, d) * vA, 0.0); }`, du, { ...T.soft, depthTest: false, vert: `uniform float uTime, uPx; uniform vec4 uAct; varying float vA; void main() { float k = fract(position.y + uTime * (0.07 + 0.08 * position.x)); vec3 p = vec3(uAct.x + (position.x - 0.5) * (0.9 + k * 1.3) + 0.06 * sin(uTime + position.z * 20.0), uAct.y + 0.15 + k * 1.7, 0.15 + position.z * 0.7); vec4 v = viewMatrix * vec4(p, 1.0); vA = uAct.w * sin(k * 3.1416) * 0.9; gl_Position = projectionMatrix * v; gl_PointSize = uPx * (0.5 + position.x) / -v.z; }` })); dust.frustumCulled = false; dust.renderOrder = 9; scene.add(dust);
  const veil = T.keep(makeVeil(0.14)); scene.add(veil.mesh);

  let D: KhizanaData | null = null, W = 1, H = 1, cols = 3, tag = "", baked = "", from = -1, l = 0, yaw = 0, ready = false, first = true, scale = 1, fill = 0; const open = new Float32Array(N), pos = Array.from({ length: N }, () => ({ x: 0, y: 0 })), A = new Vector3(), B = new Vector3(), DIST = 8.6;
  void fontsReady([['60px "Amiri Quran"', "رَبَّنَا"], ['700 40px "Aref Ruqaa"', "الكل Aa"]]).then(() => { ready = true; tag = ""; if (D) draw(D); env.wake(1); });
  const ctx = (t: CanvasTexture) => (t.image as HTMLCanvasElement).getContext("2d")!;
  const draw = (d: KhizanaData) => { const k = d.labels.join("|"); if (k === tag) return; tag = k; const c = ctx(labels); c.clearRect(0, 0, 1536, 512); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#000"; d.labels.slice(0, N).forEach((s, i) => { let px = d.rtl ? 90 : 68; do { c.font = `700 ${px}px "Aref Ruqaa", "Amiri", serif`; px -= 2; } while (c.measureText(s).width > 480 && px > 30); c.fillText(s, (i % 3) * 512 + 256, Math.floor(i / 3) * 128 + (d.rtl ? 58 : 66)); }); labels.needsUpdate = true; };
  const room = () => Math.max(180, H - (D?.top ?? 0) - (D?.bottom ?? 0));
  const lay = () => {
    const r = W / room(); cols = r > 2.35 ? 6 : r > 1.25 ? 4 : 3; const rows = N / cols; half.x = (cols * (CW + GAP) + GAP) / 2 + EDGE - GAP / 2; half.y = (rows * (CH + GAP) + GAP) / 2 + EDGE - GAP / 2;
    for (let i = 0; i < N; i++) { const c = i % cols, q = D?.rtl ? cols - 1 - c : c; pos[i].x = (q - (cols - 1) / 2) * (CW + GAP); pos[i].y = ((rows - 1) / 2 - Math.floor(i / cols)) * (CH + GAP); }
    body.scale.set(half.x * 2, half.y * 2, DEEP); body.position.z = -DEEP / 2; crown.scale.set(half.x * 2 + 0.22, 0.32, DEEP + 0.16); crown.position.set(0, half.y + 0.16, -DEEP / 2 + 0.03); foot.scale.set(half.x * 2 + 0.14, 0.18, DEEP + 0.12); foot.position.set(0, -half.y - 0.09, -DEEP / 2 + 0.02); ground.position.set(0, -half.y - 0.18, 1.6); mid[1].value = crown.position.y; mid[2].value = foot.position.y;
    // L-khizana kamla f l-blassa l-khawya (bin l-3onwan w d-dekka)
    const tall = half.y * 2 + 0.62, wide = half.x * 2 + 0.34, px = Math.min(room() / tall, (W * 0.965) / wide, 260), t = H / px / 2 / DIST; cam.fov = (Math.atan(t) * 360) / Math.PI; cam.aspect = W / H; cam.setViewOffset(W, H, 0, Math.round(H / 2 - ((D?.top ?? 0) + room() / 2)), W, H); cam.updateProjectionMatrix(); fill = room() / px; scale = Math.min(1.16, (W / px) * 0.93 / LW / (DIST / (DIST - 1.9)), (fill * 0.97) / LH / (DIST / (DIST - 1.9)));
  };
  return {
    scene, cam,
    set: (d) => { D = d; if (ready) draw(d); if (first) { first = false; if (d.open >= 0) from = d.open; } lay(); env.wake(2); },
    size: (w, h) => { W = w; H = h; du.uPx.value = h * 0.05 * Math.min(2, window.devicePixelRatio || 1); lay(); },
    pick: (x, y) => {
      if (!D) return null; if (l > 0.6) { const p = bra.position.clone().project(cam), a = new Vector3((LW / 2) * scale, (LH / 2) * scale, 0).add(bra.position).project(cam); if (Math.abs(x - p.x) < Math.abs(a.x - p.x) && Math.abs(y - p.y) < Math.abs(a.y - p.y)) return ["bra", 0]; }
      const o = cam.position, q = new Vector3(x, y, 0.5).unproject(cam).sub(o).normalize(); let hit: [string, number] | null = null, z = 9; for (let i = 0; i < N; i++) { const pz = 0.05 + open[i] * SLIDE, t = (pz - o.z) / q.z, px = o.x + q.x * t, py = o.y + q.y * t; if (Math.abs(px - pos[i].x) < CW / 2 && Math.abs(py - pos[i].y) < CH / 2 && t < z + (hit ? 0 : 99)) { hit = ["dorj", i]; z = t; } } return hit;
    },
    frame: (dt, t, hand) => {
      if (!D) return false; T.time.value = t; let moving = false;
      // L-bra: l-9dima kat-rje3 l dorjha 9bel ma t-khrej jdida
      const same = baked === D.text && from === D.open, want = D.out && D.open >= 0 && ready && same && open[D.open] > 0.55 ? 1 : 0; if (Math.abs(l - want) > 0.001) { l = want ? Math.min(1, l + dt / 1.15) : Math.max(0, l - dt / 0.55); moving = true; }
      if (!same && l <= 0.02 && ready) { from = D.open; if (baked !== D.text) { baked = D.text; const c = ctx(letter); write(c, baked); letter.needsUpdate = true; } moving = true; }
      for (let i = 0; i < N; i++) { const g = i === D.open || (i === from && l > 0.05) ? 1 : 0; if (Math.abs(open[i] - g) > 0.0015) { open[i] = damp(open[i], g, g ? 5.2 : 6.5, dt); moving = true; } else open[i] = g; inst.set([pos[i].x, pos[i].y, i, open[i]], i * 4); } aI.needsUpdate = true;
      const f = Math.max(0, from), o = open[f]; act.set(pos[f].x, pos[f].y, o, o * (0.9 + 0.1 * Math.sin(t * 2.1) + 0.05 * Math.sin(t * 5.3)));
      const p = ease(l); u.uP.value = ease(clamp((l - 0.35) / 0.65)); u.uDim.value = mix(1, 0.50, p); bra.visible = l > 0.001; A.set(pos[f].x, pos[f].y + 0.15, SLIDE * 0.55); B.set(0, Math.sin(t * 0.8) * 0.018, 1.9); bra.position.lerpVectors(A, B, p); bra.position.y += Math.sin(p * Math.PI) * 0.55; bra.scale.setScalar(scale * mix(0.34, 1, p)); bra.rotation.set((1 - p) * -0.5 - hand.lookY * 0.03 + 0.02 * Math.sin(t * 0.7), (1 - p) * 0.8 + hand.lookX * 0.06 + yaw * 0.5, (1 - p) * -0.35 + 0.008 * Math.sin(t * 0.9));
      const g = hand.down ? clamp(hand.pull / Math.max(200, W * 0.6), -1, 1) * 0.42 : 0; if (Math.abs(yaw - g) > 0.001) { yaw = damp(yaw, g, hand.down ? 12 : 3.5, dt); moving = true; }
      const a = -yaw - hand.lookX * 0.045, e = 0.25 + hand.lookY * 0.02; cam.position.set(Math.sin(a) * DIST, Math.sin(e) * DIST, Math.cos(a) * Math.cos(e) * DIST); cam.lookAt(0, 0, 0); return moving;
    },
    restore: () => { labels.needsUpdate = letter.needsUpdate = true; },
    dispose: () => T.empty(),
  };
};
