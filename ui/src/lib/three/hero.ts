// L-hero d l'accueil b Three.js: s-salam m-n9ouch b d-dhab (kay-t-kteb mn l-imin l l-iser), w bab n-nhar b deffatayn b s-se7.
//  - S-salam w s-smiya: l-navigateur kay-rsem l-ktaba (nefs l-font, nefs l-khett: 0 7erf m-beddel), n-7esbo mnha SDF, w shader wa7ed
//    kay-tella3ha relief 3D (ray marching sghir, ghir f l-morebba3 dyal l-ktaba). Curseur / sba3 = l-7rof kay-ntafkho w kay-dwiw.
//  - L-bab: 9ews d n-n7as, chrit m-zelle9, jouj deffat m-n9ouchin, w dakhel sma b 3om9 7a9i9i (mdina b jouj tabaqat, njoum, ard d zellige).
//    D-dow kay-khrej mn l-bab 3la l-ard b chkel l-9ews. L-aw9at w l-3addad kay-b9aw DOM: z = 0 tabet (WindowCamera) -> dima lass9in.
//  - Canvas wa7ed, ~20 draw calls. Barra l-écran / t7t l-overlays: 0 khdma. Mli ma kayn 7ta 7araka: 30 fps.
import {
  AlwaysStencilFunc, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, EqualStencilFunc, ExtrudeGeometry, Group, IUniform, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points,
  ReplaceStencilOp, Scene, ShaderMaterial, Shape, Vector2, Vector3,
} from "three";
import { ARCH } from "@/lib/arches";
import { tilt } from "@/lib/motion/tilt";
import { reportSlowFrames } from "@/lib/perf";
import { createFrameGovernor, fullDpr } from "./frameGovernor";
import { GLSL, P2, Relief, Spring, VERT, WindowCamera, bakeRelief, clamp, damp, ease, fontsReady, newBin, newRenderer, paint, plate, spring, sweep } from "./kit";
import { nap } from "./nap";
import { isNourHeld, onNourStill } from "./nourMood";

export type Phase = "dawn" | "day" | "dusk" | "night";
export interface HeroState { phase: Phase; /** ch-chems / l-9mar: 0..1 f l-bab (y l-ta7t) */ here: P2; /** ch7al mn n-nhar daz (3la l-9ews), 0 f l-lil */ done: number; rtl: boolean; stops: { at: P2; state: "past" | "next" | "later" }[] }
/** Dekhla mn l-bab (PC): `s` = ch7al 9errebna, (x, y) = ch7al t7erket no9tat l-bab f l-écran (px) */
export interface HeroWalk { s: number; x: number; y: number }
/** No9tat d-dekhla: 56% mn toul l-bab */
export const DOOR_AT = 0.56;
export interface HeroSlots { salam: HTMLElement; name: HTMLElement; door: HTMLElement }
export interface Hero { set: (s: HeroState) => void; /** L-ktaba tbeddlat (smiya, lougha) */ retext: () => void; open: () => void; hover: (on: boolean) => void; /** L-blassa tbeddlat bla ma l-9yas y-tbeddel (scroll d tilifoun) */ refit: () => void; /** Journey: l-bab kay-kber b CSS -> l-GPU kaml l l-7araka. `gone`: fatna l-bab, l-hero mkhebbi -> 0 rasm */ hush: (on: boolean, gone?: boolean) => void; /** PC: l-kamira kat-dkhol mn l-bab (null = f blassto). false = jihaz d3if: s-sora n-na9iya kat-kber b CSS, bla rasm */ walk: (w: HeroWalk | null) => boolean; dispose: () => void }

/* ---------- Relief d l-ktaba ---------- */
const TEXT_F = /* glsl */ `
${GLSL}
varying vec3 vP;
uniform sampler2D uMap; uniform vec2 uSize, uMid; uniform vec3 uHand, uL; uniform float uDepth, uBevel, uWrite, uTime, uPx, uDir, uFlare, uPale;
float sd(vec2 p) { vec2 q = p - uMid, h = q - uHand.xy; float s = texture2D(uMap, q / uSize + 0.5).r; return s + uHand.z * 2.6 * exp(-dot(h, h) / 5200.0) * smoothstep(-9.0, 0.0, s); }
void main() {
  vec3 rd = normalize(vP - cameraPosition), p = vP; float s = -9.0, near = -99.0, side = max(length(rd.xy), 0.03); bool hit = false;
  for (int i = 0; i < 12; i++) {
    s = sd(p.xy); near = max(near, s);
    if (s > 0.0) { float k = 1.0 - min(s / uBevel, 1.0), gap = p.z - (uDepth - uBevel * (1.0 - sqrt(1.0 - k * k))); if (gap < 0.3) { hit = true; break; } p += rd * (gap * 0.85 / -rd.z); }
    else p += rd * (max(-s, 0.35) / side);
    if (p.z < 0.0) break;
  }
  vec2 q = vP.xy - uMid; float u = q.x / uSize.x * uDir + 0.5, edge = (uWrite * 1.35 - 0.12) - u - 0.03 * sin(q.y * 0.09 + u * 9.0);
  float shown = smoothstep(0.0, 0.02, edge), heat = exp(-max(edge, 0.0) * 9.0) * shown * (1.0 - smoothstep(0.92, 1.0, uWrite));
  // Dell na3em t7t l-7rof: kay-fre9hom 3la z-zellige
  float sh = exp(-max(-sd(vP.xy + vec2(2.0, 5.0)), 0.0) / (2.0 + uBevel)) * mix(0.60, 0.42, uPale) * shown;
  float a = hit ? 1.0 : clamp(1.0 + near * uPx, 0.0, 1.0); a *= shown;
  vec3 col = vec3(0.0);
  if (a > 0.0) {
    vec2 e = vec2(min(1.4, uBevel * 0.45), 0.0), g = vec2(sd(p.xy + e.xy) - sd(p.xy - e.xy), sd(p.xy + e.yx) - sd(p.xy - e.yx)) / (2.0 * e.x);
    float k = 1.0 - clamp(s / uBevel, 0.03, 1.0), slope = k / sqrt(max(1.0 - k * k, 0.05));
    vec3 N = normalize(vec3(-g * slope, 1.0)), V = -rd, Ld = uL - p; float ld = length(Ld); Ld /= ld;
    N = normalize(N + 0.10 * vec3(sin(p.x * 0.021 + p.y * 0.013), sin(p.y * 0.031 - p.x * 0.009), 0.0));
    vec3 R = reflect(-V, N); R.x = min(R.x + 0.25 * sin(uTime * 0.23), 0.62);
    col = env(R, 0.55) * BRASS * 1.15 + vec3(0.20, 0.15, 0.07);
    col += vec3(1.0, 0.80, 0.48) * uFlare * (0.30 * max(dot(N, Ld), 0.0) + 0.9 * pow(max(dot(N, normalize(Ld + V)), 0.0), 22.0)) * smoothstep(1100.0, 180.0, ld);
    float sweep_ = fract(uTime * 0.055) * 2.6 - 0.8 - (u + q.y / uSize.y * 0.22); col += vec3(1.0, 0.86, 0.58) * exp(-sweep_ * sweep_ * 90.0) * (0.25 + 0.75 * pow(N.z, 3.0)) * 0.75;
    vec2 h = q - uHand.xy; col += vec3(1.0, 0.78, 0.42) * uHand.z * exp(-dot(h, h) / 6000.0) * 0.55;
    col = mix(col * 1.2, vec3(1.50, 1.40, 1.16) * (0.35 + 0.75 * N.z), uPale);
    col += vec3(1.0, 0.72, 0.34) * heat * 2.4;
    col = ton(col);
  }
  float A = a + sh * (1.0 - a);
  float halo = heat * exp(-max(-near, 0.0) / 10.0) * 0.8;
  gl_FragColor = vec4(col * a + vec3(1.0, 0.72, 0.36) * halo * (1.0 - a), A * (1.0 - halo * 0.5));
}`;

/** Ghobra d d-dow: katkhrej mn l-bab w kat-7ett 3la l-7rof 9bel ma l-khett y-ban */
const DUST_V = /* glsl */ `
attribute vec3 aTo; attribute vec4 aR; uniform vec3 uFrom; uniform float uWrite, uTime, uPt, uDir, uW, uIdle; varying float vA;
void main() {
  float when = (0.5 - aTo.x / uW * uDir) , t = clamp((uWrite * 1.5 - (1.0 - when) * 0.95 - aR.x * 0.18) / 0.36, 0.0, 1.0), e = t * t * (3.0 - 2.0 * t);
  vec3 p = mix(uFrom + vec3((aR.y - 0.5) * 60.0, (aR.z - 0.5) * 120.0, 0.0), aTo + vec3(0.0, 0.0, 20.0), e);
  float arc = sin(e * 3.14159); p.y += arc * (60.0 + 150.0 * (aR.w - 0.35)); p.z += arc * 130.0 * aR.y; p.x += arc * sin(aR.z * 20.0 + uTime * 2.0) * 26.0;
  float life = fract(uTime * (0.05 + 0.06 * aR.y) + aR.w * 7.0), idle = step(0.72, aR.x) * uIdle;          // mn ba3d: chi 7ebbat kay-tal3ou b chwiya
  p += idle * vec3(sin(life * 6.0 + aR.z * 30.0) * 9.0, life * 58.0, life * 40.0);
  vA = mix(smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.90, 1.0, t)), sin(life * 3.14159) * 0.85, idle) * (0.45 + 0.55 * aR.w);
  vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = uPt * (1.6 + 3.6 * aR.w * aR.w);
}`;
const DUST_F = `varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.82, 0.48) * vA * smoothstep(0.5, 0.05, d), 0.0); }`;

/* ---------- L-bab ---------- */
/** N-n7as; uDone: d-dow li daz 3la l-9ews (aS) */
const BRASS_F = /* glsl */ `
${GLSL}
varying vec3 vP, vN, vO; varying vec2 vUv; varying float vS; uniform float uDone, uFlare, uDir; uniform vec3 uSunCol, uL;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N;
  N = normalize(N + 0.045 * vec3(sin(vUv.x * 0.21 + sin(vUv.y)), sin(vUv.y * 0.9 + sin(vUv.x * 0.13)), 0.0));
  vec3 R = reflect(-V, N); R.x = min(R.x, 0.62); vec3 Ld = normalize(uL - vP);
  vec3 col = env(R, 0.6) * BRASS + vec3(1.0, 0.72, 0.34) * uFlare * 0.40 * max(dot(N, Ld), 0.0);
#ifdef RAIL
  float s = uDir > 0.0 ? vS : 1.0 - vS, on = smoothstep(uDone + 0.004, uDone - 0.004, s) * step(0.002, uDone);
  col = mix(col * 0.5, col * 0.55 + vec3(1.0, 0.74, 0.34) * 0.85, on) + uSunCol * exp(-abs(s - uDone) * 70.0) * 0.8 * step(0.002, uDone);
#endif
  gl_FragColor = vec4(ton(col), 1.0);
}`;
/** Chrit m-zelle9 (khder + khyout d dhab) bin jouj 7wafi */
const BAND_F = /* glsl */ `
${GLSL}
varying vec3 vP, vN; varying vec2 vUv; uniform float uFlare, uBand; uniform vec3 uL;
void main() {
  vec3 N = normalize(vN); vec2 p = vec2(vUv.x, vUv.y - uBand * 0.5) / uBand; float n = p.x, aa = fwidth(vUv.y) / uBand * 1.3;
  vec2 q = vec2(fract(n) - 0.5, p.y); float st = star8(q, 0.27), st2 = star8(q, 0.13), lz = abs(q.x) + abs(q.y) * 0.9 - 0.62;
  float line = max(max(1.0 - smoothstep(0.02, 0.02 + aa, abs(st)), 1.0 - smoothstep(0.012, 0.012 + aa, abs(lz))), 1.0 - smoothstep(0.0, aa, st2));
  vec3 col = mix(vec3(0.010, 0.125, 0.086), vec3(0.016, 0.205, 0.140), step(st, 0.0)) * (0.75 + 0.5 * hash21(vec2(floor(n), 2.0)));
  vec3 Ld = uL - vP; float r = length(Ld); Ld /= r;
  col += vec3(0.95, 0.66, 0.27) * line * 0.62;
  vec3 V = normalize(cameraPosition - vP), Hh = normalize(vec3(-0.35, 0.55, 0.75)); col += vec3(0.8, 0.75, 0.6) * pow(max(dot(N, Hh), 0.0), 9.0) * 0.10 + env(reflect(-V, N), 0.4) * 0.05;
  gl_FragColor = vec4(ton(col), 1.0);
}`;
/** Jidar l-bab mn dakhel + l-3tba */
const JAMB_F = /* glsl */ `
${GLSL}
varying vec3 vP, vN, vO; varying vec2 vUv; uniform vec3 uGlow; uniform float uOpen, uJamb;
void main() {
  float z = clamp(vUv.y / uJamb, 0.0, 1.0); vec4 zg = zellige(vec2(vUv.x / 26.0, (vUv.y - uJamb * 0.5) / 26.0));
  float aa = fwidth(vUv.y) / 26.0, line = 1.0 - smoothstep(0.03, 0.03 + aa * 1.6, zg.x);
  vec3 col = mix(vec3(0.012, 0.13, 0.09), vec3(0.020, 0.21, 0.145), zg.y);
  col = mix(col, vec3(0.80, 0.55, 0.22), line * 0.85) * (0.16 + (0.30 + 1.2 * z) * uOpen * (0.35 + uGlow));
  gl_FragColor = vec4(ton(col), 1.0);
}`;
/** S-sma w l-mdina: chou3a3 l-3in kay-t9ate3 m3a kol tabaqa f 3om9ha -> parallax s7i7, draw call wa7ed */
const SKY_F = /* glsl */ `
${GLSL}
varying vec3 vP; uniform sampler2D uCity; uniform vec3 uC0, uC1, uC2, uC3, uAt, uSunCol; uniform vec2 uDoor, uSun; uniform float uNight, uTime, uOpen;
vec3 E; vec3 P; vec2 at(float z) { return E.xy + (P.xy - E.xy) * ((E.z - z) / (E.z - P.z)); }
void main() {
  E = cameraPosition - uAt; P = vP - uAt; vec2 far = at(-1500.0) * 0.62; float y = far.y / uDoor.y + 0.5;
  vec3 col = y > 0.55 ? mix(uC1, uC0, smoothstep(0.55, 1.05, y)) : y > 0.24 ? mix(uC2, uC1, smoothstep(0.24, 0.55, y)) : mix(uC3, uC2, smoothstep(0.02, 0.24, y));
  // Njoum + hilal
  vec2 g = far / 17.0, id = floor(g); float r = hash21(id + 3.0); vec2 o = fract(g) - 0.5 - (vec2(hash21(id + 9.0), hash21(id + 5.0)) - 0.5) * 0.7;
  col += vec3(1.0, 0.95, 0.8) * step(0.72, r) * smoothstep(0.10, 0.0, length(o)) * (0.5 + 0.5 * sin(uTime * (0.6 + r) + r * 40.0)) * smoothstep(0.3, 0.6, y) * uNight;
  vec2 m = far - vec2(0.10, 0.375) * uDoor; float moon = smoothstep(13.5, 12.3, length(m)) * smoothstep(11.2, 12.8, length(m - vec2(5.5, 3.5)));
  col += vec3(1.0, 0.95, 0.80) * (moon + 0.16 * exp(-length(m) / 20.0)) * uNight;
  // S7ab rqi9 (kay-dwi mn l-ta7t)
  vec2 c = at(-900.0); float n = vnoise(vec2(c.x * 0.006 + uTime * 0.012, c.y * 0.022)) * 0.6 + vnoise(vec2(c.x * 0.014 - uTime * 0.017, c.y * 0.05)) * 0.4;
  col += mix(uC3, uSunCol, 0.5) * smoothstep(0.52, 0.85, n) * 0.22 * (1.0 - 0.6 * uNight);
  // Dow ch-chems li 3la l-9ews
  vec2 s = P.xy - uSun; float d = length(s); col += uSunCol * (0.42 * exp(-d / 62.0) + 0.16 * exp(-d / 190.0));
  float ray = vnoise(vec2(atan(s.y, s.x) * 7.0, uTime * 0.12)) * vnoise(vec2(atan(s.y, s.x) * 15.0 + 4.0, uTime * 0.09)); col += uSunCol * ray * 0.34 * exp(-d / 230.0);
  // Jouj tabaqat d l-mdina (R = b3ida, G = 9riba, B = chrajem)
  vec2 a = at(-430.0), b = at(-190.0); float fl = -uDoor.y * 0.5;
  vec4 f = texture2D(uCity, vec2(a.x / (uDoor.x * 1.55) + 0.53, (a.y - fl) / (uDoor.y * 0.40) + 0.02)), k = texture2D(uCity, vec2(b.x / (uDoor.x * 1.22) + 0.5, (b.y - fl) / (uDoor.y * 0.42) + 0.02));
  float ya = step((a.y - fl) / (uDoor.y * 0.40), 0.98), yb = step((b.y - fl) / (uDoor.y * 0.42), 0.98);
  col = mix(col, mix(uC2 * 0.34, uC3, 0.12), f.r * ya * 0.92);
  col += uC3 * exp(-abs((a.y - fl) / uDoor.y) * 9.0) * 0.16;
  col = mix(col, vec3(0.010, 0.075, 0.050) + uSunCol * 0.03, k.g * yb);
  col += vec3(1.0, 0.76, 0.36) * k.b * yb * uNight * (0.8 + 0.2 * sin(uTime * 1.3 + b.x));
  gl_FragColor = vec4(col * (0.25 + 0.75 * uOpen), 1.0);
}`;
/** Ard dakhel l-bab (zellige) */
const FLOOR_F = /* glsl */ `
${GLSL}
varying vec3 vP; uniform vec3 uAt, uSunCol, uC3; uniform vec2 uDoor, uSun; uniform float uOpen;
void main() {
  vec3 p = vP - uAt; vec4 z = zellige(p.xz / 44.0); float aa = (fwidth(p.x) + fwidth(p.z)) / 44.0, line = 1.0 - smoothstep(0.02, 0.02 + aa, z.x);
  vec3 col = mix(vec3(0.012, 0.115, 0.080), vec3(0.022, 0.200, 0.135), z.y) * (0.7 + 0.6 * hash21(z.zw)); col = mix(col, vec3(0.72, 0.50, 0.20), line * 0.8);
  float g = exp(-abs(p.x - uSun.x * 0.5) / (uDoor.x * 0.30)); col *= 0.35 + uOpen * (0.8 + 1.1 * g); col += (uC3 * 0.20 + uSunCol * 0.16 * g) * uOpen;
  gl_FragColor = vec4(ton(col), 1.0);
}`;
/** Deffa: najma + salib b dlou3 n-n7as tal3in */
const LEAF_F = /* glsl */ `
${GLSL}
varying vec3 vP, vN, vO; uniform vec3 uL, uSunCol; uniform float uOpen, uTile;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N;
  vec2 g = vO.xy / uTile + vec2(0.0, 0.5); vec4 z = zellige(g); vec2 q0 = g - floor(g + 0.5), q = abs(q0);
  float aa = (fwidth(g.x) + fwidth(g.y)) * 0.7, rib = 1.0 - smoothstep(0.055, 0.055 + aa, z.x), in8 = star8(q0, 0.17), inn = 1.0 - smoothstep(0.0, aa, in8);
  vec2 gr = (max(q.x, q.y) < (q.x + q.y) * 0.70710678 ? sign(q0) * 0.7071 : (q.x > q.y ? vec2(sign(q0.x), 0.0) : vec2(0.0, sign(q0.y)))) * (1.0 - 2.0 * z.y);
  float bev = smoothstep(0.03, 0.06, z.x) * (1.0 - smoothstep(0.06, 0.10, z.x));
  vec3 T = vec3(1.0, 0.0, 0.0) * sign(N.z + 1e-4), M = normalize(N + (T * gr.x + vec3(0.0, gr.y, 0.0)) * bev * -0.8);
  vec3 en = mix(vec3(0.010, 0.120, 0.082), vec3(0.018, 0.225, 0.152), z.y) * (0.8 + 0.4 * hash21(z.zw + 4.0));
  vec3 R = reflect(-V, M); R.x = min(R.x, 0.62); vec3 brass = env(R, 0.5) * BRASS;
  vec3 Ld = uL - vP; float r = length(Ld); Ld /= r;
  vec3 col = mix(en * (0.55 + 0.9 * max(dot(M, normalize(vec3(-0.4, 0.5, 0.8))), 0.0)), brass, max(rib, inn * 0.9));
  col += uSunCol * uOpen * (max(dot(M, Ld), 0.0) * 0.55 + pow(max(dot(M, normalize(Ld + V)), 0.0), 20.0) * 0.6) * mix(0.5, 1.0, rib);
  gl_FragColor = vec4(ton(col), 1.0);
}`;
/** Hala 3la l-7it + dell l-bab */
const HALO_F = /* glsl */ `
varying vec2 vUv; uniform sampler2D uArch; uniform vec2 uDoor, uQuad; uniform vec3 uSunCol; uniform float uFlare;
void main() {
  vec2 p = (vUv - 0.5) * uQuad; float o = -texture2D(uArch, p / (uDoor + 160.0) + 0.5).r, fade = smoothstep(uQuad.x * 0.5, uQuad.x * 0.28, abs(p.x)) * smoothstep(uQuad.y * 0.5, uQuad.y * 0.36, abs(p.y));
  float e = max(o - 36.0, 0.0), glow = (0.20 * exp(-e / 22.0) + 0.09 * exp(-e / 80.0)) * uFlare * fade, sh = 0.62 * exp(-e / 34.0) * fade;
  gl_FragColor = vec4(uSunCol * glow, sh * (1.0 - glow));
}`;
/** D-dow li kay-khrej 3la l-ard: kol no9ta kat-chouf wach l-chou3a3 dyal ch-chems kay-douz mn l-9ews */
const SPILL_F = /* glsl */ `
${GLSL}
varying vec3 vP; uniform sampler2D uArch; uniform vec3 uAt, uSunCol; uniform vec2 uDoor, uSun; uniform float uFlare, uSwing;
void main() {
  vec3 p = vP - uAt, L = vec3(uSun.x * 0.45, uDoor.y * 0.62, -300.0); float t = -p.z / (L.z - p.z); vec2 q = mix(p.xy, L.xy, t);
  float s = texture2D(uArch, q / (uDoor + 160.0) + 0.5).r, pen = 5.0 + p.z * 0.10, in1 = smoothstep(-pen, pen, s) * smoothstep(uSwing, uSwing - 0.12, abs(q.x) / uDoor.x * 2.0 - 0.02);
  vec4 z = zellige(p.xz / 44.0); float line = 1.0 - smoothstep(0.02, 0.05 + p.z * 0.0004, z.x), f = exp(-p.z / 150.0) * smoothstep(290.0, 200.0, p.z);
  float a = in1 * f * uFlare; gl_FragColor = vec4(uSunCol * a * (0.44 + 0.30 * line + 0.10 * z.y), a * 0.10);
}`;
const ORB_F = /* glsl */ `
varying vec2 vUv; uniform vec3 uSunCol; uniform float uTime, uNight;
void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q); vec3 c = vec3(1.0, 0.97, 0.88) * smoothstep(0.155, 0.125, d) + uSunCol * (0.75 * exp(-d * 7.5) + 0.22 * exp(-d * 2.8) * (0.85 + 0.15 * sin(uTime * 1.6)));
  gl_FragColor = vec4(c * smoothstep(1.0, 0.7, d), smoothstep(0.155, 0.125, d)); }`;
const RING_V = /* glsl */ `
attribute float aOn; varying vec3 vP, vN; varying float vOn;
void main() { vOn = aOn; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const RING_F = /* glsl */ `
${GLSL}
varying vec3 vP, vN; varying float vOn; uniform vec3 uSunCol; uniform float uTime;
void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec3 R = reflect(-V, N); R.x = min(R.x, 0.62);
  vec3 col = env(R, 0.6) * BRASS * (0.55 + 0.5 * min(vOn, 1.0)) + uSunCol * step(1.5, vOn) * (0.65 + 0.35 * sin(uTime * 2.2)); gl_FragColor = vec4(ton(col), 1.0); }`;

const FAR = "M0 120V84h34v-9h22v9h30V70h12v-7h14v7h12v20h34V76c0-14 12-22 24-24 12 2 24 10 24 24v14h30V72h16v-8h18v8h14v14h32V74h24v10h30v36z";
const NEAR = "M0 120V98h26v-6h18v6h24V44h3v-5h24v5h3v54h10V28h5v-6h5V12h2V4h2v8h2v10h5v6h5v70h16V92c0-16 15-26 30-28V56h2v8c15 2 30 12 30 28v6h34v-8h20v8h26V86h28v12h30v22z";
const LIGHTS: P2[] = [[78, 60], [86, 74], [111, 42], [111, 62], [170, 92], [184, 92], [262, 104]];
const hex = (h: string) => new Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]);
/** L-alwan dyal s-sma (l-fo9 -> l-ofo9), nefs l-CSS dyal l-bab */
const SKIES: Record<Phase, { c: [string, string, string, string]; sun: string }> = {
  dawn: { c: ["#06281c", "#0f5139", "#6d9a63", "#f3dda0"], sun: "#ffdf9a" }, day: { c: ["#0a4431", "#14694a", "#58a07a", "#f3e3b0"], sun: "#ffe9ae" },
  dusk: { c: ["#05231a", "#0f4b35", "#8d8a45", "#efc673"], sun: "#ffd488" }, night: { c: ["#03150d", "#083222", "#11573e", "#2b7d5c"], sun: "#f2e4b8" },
};

/** Kol kelma f blassto nichan kif 7ettha l-navigateur (kay-khdem 7ta m3a l-ktaba li kat-nzel l str jdid) */
const wordsOf = (el: HTMLElement, base: DOMRect) => {
  const out: { text: string; x: number; y: number; h: number }[] = [], range = document.createRange(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const m of (n.nodeValue ?? "").matchAll(/\S+/g)) {
    range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
    for (const r of [...range.getClientRects()].slice(0, 1)) out.push({ text: m[0], x: r.left - base.left, y: r.top - base.top, h: r.height });
  }
  return out;
};

export interface HeroOptions { lite: boolean; reduced: boolean; coarse: boolean; slots: HeroSlots; onReady: () => void }

export const mountHero = (mount: HTMLElement, { lite, reduced, coarse, slots, onReady }: HeroOptions): Hero | null => {
  let renderer: ReturnType<typeof newRenderer>;
  try { renderer = newRenderer({ alpha: true, antialias: true, stencil: true }); } catch { return null; }
  const el = renderer.domElement; el.style.cssText = "display:block;width:100%;height:100%"; mount.appendChild(el);
  renderer.sortObjects = true;
  const scene = new Scene(), cam = new WindowCamera(), bin = newBin(), { keep } = bin;

  type U = Record<string, IUniform>;
  const G = {
    uTime: { value: 0 }, uL: { value: new Vector3() }, uFlare: { value: 0 }, uOpen: { value: 0 }, uSunCol: { value: new Vector3(1, 0.85, 0.55) }, uGlow: { value: new Vector3() }, uDone: { value: 0 }, uDir: { value: 1 },
    uC0: { value: new Vector3() }, uC1: { value: new Vector3() }, uC2: { value: new Vector3() }, uC3: { value: new Vector3() }, uAt: { value: new Vector3() }, uDoor: { value: new Vector2(1, 1) }, uSun: { value: new Vector2() }, uNight: { value: 0 },
    uArch: { value: null as unknown }, uCity: { value: null as unknown }, uTile: { value: 40 }, uBand: { value: 18 }, uJamb: { value: 50 }, uSwing: { value: 0 }, uQuad: { value: new Vector2(1, 1) },
  } satisfies U;
  const mat = (fragmentShader: string, o: { own?: U; vert?: string; extra?: object; defines?: Record<string, string> } = {}) =>
    keep(new ShaderMaterial({ vertexShader: o.vert ?? VERT, fragmentShader, uniforms: { ...G, ...o.own }, defines: { ...o.defines }, ...o.extra }));
  const S = { HAS_S: "" }, two = { side: DoubleSide };
  // L-mdina f texture wa7da (R = b3ida, G = 9riba, B = chrajem)
  const city = keep(paint(lite ? 720 : 1080, lite ? 240 : 360, (c) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, 9999, 9999); c.scale(lite ? 2 : 3, lite ? 2 : 3); c.globalCompositeOperation = "lighter";
    c.fillStyle = "#f00"; c.fill(new Path2D(FAR)); c.fillStyle = "#0f0"; c.fill(new Path2D(NEAR));
    c.fillStyle = "#00f"; LIGHTS.forEach(([x, y]) => { c.beginPath(); c.roundRect(x, y, 4, 8, 2); c.fill(); });
  }));
  G.uCity.value = city;

  /* ---- L-ktaba ---- */
  type Line = { mesh: Mesh; u: { [k: string]: IUniform }; relief: Relief | null; geo: PlaneGeometry };
  const line = (depth: number, bevel: number, pale: number): Line => {
    const u = { uMap: { value: null as unknown }, uSize: { value: new Vector2(1, 1) }, uMid: { value: new Vector2() }, uHand: { value: new Vector3(0, 0, 0) }, uDepth: { value: depth }, uBevel: { value: bevel }, uWrite: { value: 0 }, uPx: { value: 1 }, uPale: { value: pale }, uDir: { value: -1 } };
    const geo = keep(new PlaneGeometry(1, 1)), mesh = new Mesh(geo, mat(TEXT_F, { own: u, extra: { transparent: true, premultipliedAlpha: true, depthWrite: false } }));
    mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.visible = false; scene.add(mesh);
    return { mesh, u, relief: null, geo };
  };
  const salam = line(15, 7.5, 0), name = line(6, 2.6, 0.55);
  const DUST = lite ? 260 : 620, dust = { uFrom: { value: new Vector3() }, uWrite: salam.u.uWrite, uPt: { value: 1 }, uW: { value: 1 }, uIdle: { value: 0 }, uDir: { value: -1 } };
  const dustGeo = keep(new BufferGeometry()), to = new Float32Array(DUST * 3), rnd = new Float32Array(DUST * 4).map(() => Math.random());
  dustGeo.setAttribute("position", new BufferAttribute(to, 3)); dustGeo.setAttribute("aTo", new BufferAttribute(to, 3)); dustGeo.setAttribute("aR", new BufferAttribute(rnd, 4));
  const motes = new Points(dustGeo, mat(DUST_F, { vert: DUST_V, own: dust, extra: { transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false } }));
  motes.frustumCulled = false; motes.renderOrder = 30; motes.visible = !reduced; scene.add(motes);

  /* ---- L-bab ---- */
  const door = new Group(), leafL = new Group(), leafR = new Group();
  scene.add(door); door.add(leafL, leafR);
  const inside = { stencilWrite: true, stencilRef: 1, stencilFunc: EqualStencilFunc }, glowMix = { transparent: true, premultipliedAlpha: true, depthWrite: false };
  const M = {
    mask: mat("void main() { gl_FragColor = vec4(0.0); }", { extra: { colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: AlwaysStencilFunc, stencilZPass: ReplaceStencilOp } }),
    // L-hala l-lowla (mor kolchi): blending bla `transparent` -> kat-b9a f l-liste d l-opaques, 9bel l-bab
    halo: mat(HALO_F, { extra: { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, depthWrite: false, depthTest: false } }), sky: mat(SKY_F, { extra: { ...inside, depthWrite: false } }), floor: mat(FLOOR_F, { extra: { ...inside, ...two } }),
    leaf: mat(LEAF_F, { extra: { ...inside, ...two } }), leafRim: mat(BRASS_F, { defines: S, extra: { ...inside, ...two } }), jamb: mat(JAMB_F, { defines: S, extra: { ...inside, ...two } }),
    brass: mat(BRASS_F, { defines: S, extra: two }), rail: mat(BRASS_F, { defines: { ...S, RAIL: "" }, extra: two }), band: mat(BAND_F, { defines: S, extra: two }),
    spill: mat(SPILL_F, { extra: { ...glowMix, ...two, depthTest: false } }), orb: mat(ORB_F, { extra: { ...glowMix, depthTest: false } }), ring: mat(RING_F, { vert: RING_V, extra: two }),
  };
  const orb = new Mesh(keep(new PlaneGeometry(1, 1)), M.orb); orb.renderOrder = 12; orb.frustumCulled = false; door.add(orb);
  const ringGeo = keep(new LatheGeometry([[13.4, 5], [14.2, 8], [16.4, 9], [18.6, 7], [19.6, 2], [19.6, -4]].map(([x, y]) => new Vector2(x, y)), lite ? 28 : 44));
  ringGeo.rotateX(Math.PI / 2);
  const rings = new InstancedMesh(ringGeo, M.ring, 6), ringOn = new InstancedBufferAttribute(new Float32Array(6), 1);
  ringGeo.setAttribute("aOn", ringOn); rings.frustumCulled = false; rings.count = 0; door.add(rings);
  let geos: BufferGeometry[] = [], parts: Mesh[] = [], archTex: Relief | null = null;
  let W = 1, H = 1, dw = 1, dh = 1, state: HeroState | null = null;

  const buildDoor = () => {
    parts.forEach((x) => x.removeFromParent()); geos.forEach((x) => x.dispose()); parts = []; geos = []; archTex?.tex.dispose();
    const k = dw / 304, P: P2[] = ARCH.gate.pts.map(([x, y]) => [(x - 0.5) * dw, (0.5 - y) * dh]), band = 17 * k, J = 50 * k;
    const add = (g: BufferGeometry, m: ShaderMaterial, order = 0, into: Group = door) => { const x = new Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; geos.push(g); parts.push(x); into.add(x); return x; };
    const pr = (p: readonly P2[], o = 0): P2[] => p.map(([a, b]) => [a * k + o, b * k]);
    G.uBand.value = band; G.uJamb.value = J; G.uDoor.value.set(dw, dh); G.uTile.value = dw / 6;
    archTex = bakeRelief(dw + 160, dh + 160, 0.5, (c) => { c.beginPath(); P.forEach(([x, y]) => c.lineTo(x + dw / 2 + 80, 80 + dh / 2 - y)); c.closePath(); c.fill(); });
    G.uArch.value = archTex.tex;

    const quad = new PlaneGeometry(1, 1), q = add(quad, M.halo, -5); q.scale.set(dw + 230 * k, dh + 190 * k, 1); q.position.z = -8; G.uQuad.value.set(dw + 230 * k, dh + 190 * k);
    add(plate(P), M.mask, 0);
    const sky = add(new PlaneGeometry(dw * 1.6, dh * 1.4), M.sky, 1); sky.position.z = -J;
    const ground = new PlaneGeometry(dw * 2, 240); ground.rotateX(-Math.PI / 2); add(ground, M.floor, 2).position.set(0, -dh / 2, -J - 105);
    // L-jidar d dakhel + 3tba dyal l-bab
    add(sweep(P, [[0, -4 * k], [0, -J]]), M.jamb, 3);
    const sill = new PlaneGeometry(dw, J); sill.rotateX(-Math.PI / 2); add(sill, M.floor, 3).position.set(0, -dh / 2, -J / 2);
    // Deffat: nos 9ews b ghold, w 7achiya d n-n7as
    const mid = P.findIndex(([x]) => x >= 0), top: P2 = [0, P[mid][1]], half: P2[] = [...P.slice(0, mid), top, [0, -dh / 2]];
    const L: P2[] = half.map(([x, y]) => [x + dw / 2, y]), R: P2[] = L.map(([x, y]) => [-x, y] as const);
    ([[L, leafL, 1], [R, leafR, -1]] as const).forEach(([pts, g, sg]) => {
      const e = new ExtrudeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x * 0.985 + sg * dw * 0.004, y))), { depth: 9 * k, bevelEnabled: false }); add(e, M.leaf, 4, g);
      add(sweep(pts, pr([[-9, 9], [-8.4, 12.5], [-5, 13.4], [-1.6, 12.5], [-1, 9]]), true), M.leafRim, 4, g);
      g.position.set(-sg * dw / 2, 0, -J * 0.9);
    });
    // Itar: mouloura (l-khett dyal n-nhar), chrit m-zelle9, mouloura berraniya
    add(sweep(P, pr([[-1.5, -6], [-1.5, 2], [0, 6], [3.5, 7.4], [6.5, 5], [7.5, 0.5]])), M.rail, 6);
    add(sweep(P, [[7.5 * k, 1], [7.5 * k + band, 1]]), M.band, 6);
    add(sweep(P, pr([[0, 0], [1, 7], [4.5, 11], [8.5, 9.5], [11, 4], [11.5, -2], [11.5, -26]], 7.5 * k + band)), M.brass, 6);
    // Derja d l-bab
    // Kol wejh d d-derja = quad: [x, y, z] x 4 + normale; l-wejh l-9eddami fih nefs ch-chrit m-zelle9
    const face = (v: number[][], n: number[], uv: number[][], m: ShaderMaterial) => {
      const f = new BufferGeometry(); f.setAttribute("position", new BufferAttribute(new Float32Array(v.flat()), 3)); f.setAttribute("normal", new BufferAttribute(new Float32Array([n, n, n, n].flat()), 3));
      f.setAttribute("uv", new BufferAttribute(new Float32Array(uv.flat()), 2)); f.setAttribute("aS", new BufferAttribute(new Float32Array(4), 1)); f.setIndex([0, 2, 1, 0, 3, 2]); add(f, m, 5);
    };
    ([[80, 0, 24]] as const).forEach(([w, y, d]) => {
      const x = (dw + w * k) / 2, yy = -dh / 2 - y * k, dd = d * k, e = 2.6 * k, lo = yy - e - band, u = (a: number, b: number) => [[-x, a], [x, a], [x, b], [-x, b]];
      face([[-x, yy, -10], [x, yy, -10], [x, yy, dd - e], [-x, yy, dd - e]], [0, 1, 0], u(0, 20), M.brass);
      face([[-x, yy, dd - e], [x, yy, dd - e], [x, yy - e, dd], [-x, yy - e, dd]], [0, 0.7, 0.7], u(0, 4), M.brass);
      face([[-x, yy - e, dd], [x, yy - e, dd], [x, lo, dd], [-x, lo, dd]], [0, 0, 1], u(band, 0), M.band);
      face([[-x - e, lo, dd + e], [x + e, lo, dd + e], [x + e, lo - e, dd + e], [-x - e, lo - e, dd + e]], [0, 0.35, 0.93], u(0, 4), M.brass);
    });
    const spill = new PlaneGeometry(dw * 2.6, 320); spill.rotateX(-Math.PI / 2); add(spill, M.spill, 8).position.set(0, -dh / 2 - 22 * k, 160);
  };
  const m4 = new Matrix4();
  const applyState = () => {
    if (!state) return;
    const { phase, here, done, stops, rtl } = state, sk = SKIES[phase], k = dw / 304;
    [G.uC0, G.uC1, G.uC2, G.uC3].forEach((u, i) => u.value.copy(hex(sk.c[i]))); G.uSunCol.value.copy(hex(sk.sun)); G.uGlow.value.copy(hex(sk.c[2])).add(hex(sk.c[3])).multiplyScalar(0.7);
    G.uNight.value = phase === "night" ? 1 : phase === "dusk" ? 0.35 : 0; G.uDone.value = done; G.uDir.value = rtl ? -1 : 1;
    const x = (here[0] - 0.5) * dw, y = (0.5 - here[1]) * dh; G.uSun.value.set(x, y); orb.position.set(x, y, 12); orb.scale.setScalar(150 * k);
    const s = clamp(k * 1.02, 0.78, 1.05);
    rings.count = stops.length;
    stops.forEach((p, i) => { m4.makeScale(s, s, s); m4.setPosition((p.at[0] - 0.5) * dw, (0.5 - p.at[1]) * dh, 6); rings.setMatrixAt(i, m4); ringOn.setX(i, p.state === "past" ? 1 : p.state === "next" ? 2 : 0.2); });
    rings.instanceMatrix.needsUpdate = true; ringOn.needsUpdate = true;
  };

  /* ---- 9yassat ---- */
  const native = window.devicePixelRatio || 1, dprMax = fullDpr(mount.clientWidth, mount.clientHeight, coarse ? 4.2e6 : lite ? 3.6e6 : 5.2e6, lite || coarse ? 0 : 2);
  let dpr = dprMax;
  const bakeLine = (l: Line, node: HTMLElement, samples: number) => {
    const base = mount.getBoundingClientRect(), r = node.getBoundingClientRect(), words = wordsOf(node, r); l.relief?.tex.dispose(); l.relief = null; l.mesh.visible = false;
    if (!words.length || r.width < 4) return;
    const cs = getComputedStyle(node), pad = 26, w = Math.ceil(r.width + pad * 2), h = Math.ceil(r.height + pad * 2);
    l.relief = bakeRelief(w, h, Math.max(2, Math.min(coarse ? 2.5 : 3, native * 1.5)), (c) => {
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; c.direction = cs.direction as CanvasDirection; c.textAlign = "left"; c.textBaseline = "alphabetic";
      for (const x of words) { const m = c.measureText(x.text); c.fillText(x.text, x.x + pad, x.y + pad + (x.h - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent); }
    }, samples);
    const cx = r.left - base.left + r.width / 2 - W / 2, cy = H / 2 - (r.top - base.top + r.height / 2), D = l.u.uDepth.value as number;
    l.u.uMap.value = l.relief.tex; (l.u.uSize.value as Vector2).set(w, h); (l.u.uMid.value as Vector2).set(cx, cy);
    // F r-ruq3a / t-tilifoun l-7rof sghar -> relief 9ell
    const fs = parseFloat(cs.fontSize); l.u.uBevel.value = clamp(fs * (l === salam ? 0.05 : 0.045), 1.3, 6); l.u.uDepth.value = clamp(fs * (l === salam ? 0.145 : 0.13), 4, 16);
    l.mesh.scale.set(w, h, 1); l.mesh.position.set(cx, cy, D); l.mesh.visible = true;
    l.u.uDir.value = l === salam || cs.direction === "rtl" ? -1 : 1;
    if (samples) {
      for (let i = 0; i < DUST; i++) { to[i * 3] = l.relief.inside[i * 2]; to[i * 3 + 1] = l.relief.inside[i * 2 + 1]; }
      motes.position.set(cx, cy, 0); dust.uW.value = w; dustGeo.attributes.aTo.needsUpdate = true;
    }
  };
  let textReady = false;
  const retext = () => { if (!textReady) return; bakeLine(salam, slots.salam, DUST); bakeLine(name, slots.name, 0); wake(1); };
  const spotOf = (n: HTMLElement) => { let x = 0, y = 0; for (let e: HTMLElement | null = n; e; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; } return [x, y] as const; };
  const spot = () => { const a = spotOf(slots.door), b = spotOf(mount), c = spotOf(slots.salam); return `${a[0] - b[0]},${a[1] - b[1]},${c[0] - b[0]},${c[1] - b[1]}`; };
  let at = "";
  // Fetna l-bab (wla l-hero b3id): l-canvas kay-rejje3 l-mémoire dyalo l l-mushaf li ghadi y-ban. Kay-rje3 m-rsoum f nefs l-frame.
  const surface = nap(() => renderer.setSize(1, 1, false), () => { renderer.setSize(W, H, false); must = true; if (shown && !still) frame(0); }, 900);
  const resize = () => {
    if (!mount.clientWidth || !slots.door.offsetWidth) return; // l-page mkhebbya (navigation): l-9yasat 0 -> n-khelliw l-bab kima houwa
    at = spot();
    W = Math.max(1, mount.clientWidth); H = Math.max(1, mount.clientHeight);
    if (!surface.slept()) renderer.setSize(W, H, false); cam.size(W, H, Math.max(1500, H * 1.9)); must = true; // canvas khawi: rasm f nefs l-frame, 7ta f west s-scroll
    const o = mount.getBoundingClientRect(), r = slots.door.getBoundingClientRect(), nw = Math.round(r.width), nh = Math.round(r.height);
    door.position.set(r.left - o.left + r.width / 2 - W / 2, H / 2 - (r.top - o.top + r.height / 2), 0); G.uAt.value.copy(door.position);
    if (nw !== dw || nh !== dh) { dw = nw; dh = nh; buildDoor(); }
    applyState(); retext();
  };

  /* ---- L-7araka ---- */
  let raf = 0, acc = 0, seen = true, shown = false, still = false, hushed = false, gone = false, scrolled = -1e9, was = 0;
  let t = 0, mx = 0, my = 0, ex = 0, ey = 0, hx = 0, hy = 0, hs = 0, hot = false, over = false, opened = false, write = reduced ? 1 : 0, awake = 4, trip: HeroWalk | null = null, solid: boolean | null = null, must = false;
  const swing: Spring = { x: 0, v: 0 };
  const wake = (s: number) => { awake = Math.max(awake, s); };
  let close = true;
  const place = () => { if (close && !gone) surface.show(); else surface.hide(); };
  let box = mount.getBoundingClientRect(), boxAt = 0;
  const point = (x: number, y: number) => {
    const n = performance.now(); if (n - boxAt > 200) { box = mount.getBoundingClientRect(); boxAt = n; }
    hx = x - box.left - W / 2; hy = H / 2 - (y - box.top); mx = clamp(hx / (W / 2), -1.4, 1.4); my = clamp(hy / (H / 2), -1.4, 1.4); hot = Math.abs(my) < 1.15; if (hot) wake(1.2);
  };
  let atX = -1, atY = -1; // pointermove dyal s-scroll (souris wa9fa): machi 7araka
  const onMove = (e: PointerEvent) => { if (e.pointerType === "touch" || (e.clientX === atX && e.clientY === atY)) return; atX = e.clientX; atY = e.clientY; point(atX, atY); };
  // Sba3: n-tsennaw chwiya 9bel ma n-7errkou l-mechhed -> ila kan scroll / dekhla mn l-bab, s-sora kat-b9a b r-résolution l-kamla
  let pend = 0; const spotAt = { x: 0, y: 0 };
  const onTouch = (e: TouchEvent) => {
    const p = e.touches[0]; if (!p) return;
    spotAt.x = p.clientX; spotAt.y = p.clientY;
    if (hot && !hushed) point(spotAt.x, spotAt.y);
    else if (!pend) pend = window.setTimeout(() => { pend = 0; if (!hushed && performance.now() - scrolled > 150) point(spotAt.x, spotAt.y); }, 150);
  };
  const onEnd = () => { clearTimeout(pend); pend = 0; hot = false; if (coarse) { mx *= 0.3; my *= 0.3; } };

  const frame = (dt: number) => {
    const d = Math.min(dt, 0.05); if (!reduced) t += dt; G.uTime.value = t;
    ex = damp(ex, coarse ? tilt.x * 1.1 + mx * 0.5 : mx, 3, dt); ey = damp(ey, coarse ? tilt.y * -0.8 + my * 0.4 : my, 3, dt);
    const lookX = door.position.x * 0.42 + ex * (coarse ? 190 : 300), lookY = ey * 130 + H * 0.06;
    if (trip) cam.dolly(door.position.x, door.position.y + (0.5 - DOOR_AT) * dh, trip.s, trip.x, -trip.y, lookX, lookY); else cam.eye(lookX, lookY);
    const want = opened ? 1.36 + (over ? 0.14 : 0) + clamp((ex * W * 0.5 - door.position.x) / W, -0.4, 0.4) * 0.22 : 0;
    if (reduced) swing.x = want; else if (spring(swing, want, over || swing.x > 0.9 ? 30 : 9, over ? 7.5 : 5.2, d)) wake(0.2);
    leafL.rotation.y = swing.x; leafR.rotation.y = -swing.x;
    const op = clamp(swing.x / 1.1); G.uOpen.value = 0.06 + 0.94 * ease(op); G.uSwing.value = 1 - Math.cos(Math.min(swing.x, 1.5)) + 0.03;
    G.uFlare.value = damp(G.uFlare.value, opened ? (over ? 1.25 : 1) * (0.25 + 0.75 * op) : 0.05, 3, dt);
    G.uL.value.set(door.position.x + G.uSun.value.x * 0.4, door.position.y + 20, -60);
    dust.uFrom.value.set(door.position.x - motes.position.x, door.position.y - motes.position.y, 0);
    if (opened && textReady && write < 1) { write = Math.min(1, write + dt / 3.0); wake(0.5); }
    if (reduced) write = 1;
    salam.u.uWrite.value = write; name.u.uWrite.value = clamp(write * 1.5 - 0.42);
    dust.uIdle.value = write >= 1 ? 1 : 0;
    hs = damp(hs, hot && !reduced ? 1 : 0, 5, dt);
    for (const l of [salam, name]) { const u = l.u, m = u.uMid.value as Vector2, h = u.uHand.value as Vector3; h.set(damp(h.x, hx - m.x, 14, dt), damp(h.y, hy - m.y, 14, dt), hs * (l === salam ? 1 : 0.35)); u.uPx.value = dpr * (trip?.s ?? 1); }
    renderer.render(scene, cam);
  };

  const gov = createFrameGovernor({
    maxFps: lite ? 60 : 120, dprMax, dprMin: Math.min(dprMax, 0.75), start: Math.min(dprMax, coarse ? 1.5 : native), memoKey: "ltd.gov.hero",
    setDpr: (x) => { must = true; dpr = x; dust.uPt.value = x; renderer.setPixelRatio(x); }, onSlow: () => reportSlowFrames(),
  });
  renderer.setPixelRatio(dprMax); dust.uPt.value = dprMax;
  const onScroll = () => { scrolled = performance.now(); };
  window.addEventListener("scroll", onScroll, { passive: true });
  // L-bab t-7errek f la page bla ma kobro y-tbeddel (ktaba fo9o twalet...): ResizeObserver ma kay-choufhach -> kan-9arnou l-blassa (offset*: bla transform)
  let looked = 0;
  const follow = (now: number) => {
    if (now - looked < 350) return;
    looked = now;
    const s = spot(); if (s === at) return;
    if (Math.abs(slots.door.getBoundingClientRect().width - slots.door.offsetWidth) > 0.5) return; // m-kebber b s-scroll (Journey): mn ba3d
    resize();
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const slow = now - was; was = now; // jihaz t9il: "scroll daba" = f had l-frame wla li 9bel
    if (gone) { gov.reset(now); return; }
    follow(now);
    const g = gov.tick(now); if (!g) return;
    acc += g; awake -= g;
    const rolling = now - scrolled < 160 + slow, wait = hushed || (rolling && !trip && !gov.able); // s-sora n-na9iya kat-b9a, l-GPU kaml l l-page
    gov.rest(awake <= 0 || wait, now, hushed || rolling);
    if (!must && (wait || (awake <= 0 && (acc < gov.pause * 0.9 || rolling)))) return; // kolchi hani: 30 fps kafyin
    must = false;
    const dt = Math.min(acc, 0.12); acc = 0; frame(dt);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const sync = () => {
    stop();
    if (document.hidden || isNourHeld() || !seen || !textReady) return;
    if (!shown) { shown = true; onReady(); }
    if (reduced) { frame(4); return; }
    gov.reset(); acc = 0; raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(([e]) => { if (seen !== e.isIntersecting) { seen = e.isIntersecting; sync(); } }, { rootMargin: "40px" });
  io.observe(mount);
  const near = new IntersectionObserver(([e]) => { close = e.isIntersecting; place(); }, { rootMargin: "60% 0px" });
  near.observe(mount);
  const ro = new ResizeObserver(() => { if (still) return; resize(); if (reduced && shown) frame(4); });
  ro.observe(mount); ro.observe(slots.door); ro.observe(slots.salam); ro.observe(slots.name);
  window.addEventListener("pointermove", onMove, { passive: true });
  if (coarse) { window.addEventListener("touchstart", onTouch, { passive: true }); window.addEventListener("touchmove", onTouch, { passive: true }); window.addEventListener("touchend", onEnd, { passive: true }); }
  document.documentElement.addEventListener("pointerleave", onEnd);
  document.addEventListener("visibilitychange", sync);
  const offHold = onNourStill(sync);
  const onLost = (e: Event) => { e.preventDefault(); stop(); }, onBack = () => { resize(); sync(); };
  el.addEventListener("webglcontextlost", onLost); el.addEventListener("webglcontextrestored", onBack);
  resize();
  const font = (n: HTMLElement): [string, string] => { const c = getComputedStyle(n); return [`${c.fontWeight} ${c.fontSize} ${c.fontFamily}`, n.textContent || "a"]; };
  void fontsReady([font(slots.salam), font(slots.name)]).then(() => { if (still) return; textReady = true; retext(); frame(0); sync(); });

  return {
    set: (s) => { state = s; applyState(); wake(0.4); if (reduced && shown) frame(4); },
    retext: () => { void fontsReady([font(slots.name)]).then(() => { if (!still) { retext(); if (reduced && shown) frame(4); } }); },
    open: () => { opened = true; wake(3); if (reduced && shown) frame(4); },
    hover: (on) => { over = on; wake(1.5); },
    refit: () => { if (!still) { resize(); wake(0.4); if (reduced && shown) frame(4); } },
    hush: (on, off = false) => { hushed = on; if (gone !== off) { gone = off; place(); } },
    walk: (w) => {
      if (!w) { solid = null; if (trip) { trip = null; wake(0.2); } return true; }
      solid ??= shown && gov.able; // l-9arar f l-bdya d d-dekhla: ma kan-bedlouch tari9a f l-west
      if (solid) { trip = w; wake(0.2); }
      return solid;
    },
    dispose: () => {
      still = true; stop(); clearTimeout(pend); surface.end(); offHold(); io.disconnect(); near.disconnect(); ro.disconnect();
      window.removeEventListener("pointermove", onMove); window.removeEventListener("touchstart", onTouch); window.removeEventListener("touchmove", onTouch); window.removeEventListener("touchend", onEnd);
      document.documentElement.removeEventListener("pointerleave", onEnd); document.removeEventListener("visibilitychange", sync); window.removeEventListener("scroll", onScroll);
      el.removeEventListener("webglcontextlost", onLost); el.removeEventListener("webglcontextrestored", onBack);
      geos.forEach((x) => x.dispose()); archTex?.tex.dispose(); salam.relief?.tex.dispose(); name.relief?.tex.dispose(); rings.dispose(); bin.empty();
      renderer.dispose(); renderer.forceContextLoss(); el.remove();
    },
  };
};
