// "S-sebha d l-3awalim": sebha dyal bes7 m7toutta 3la rkham khder, w kol 7ebba = kora d zjaj fiha denya (worlds.ts): sba7, mghreb, chta, medina...
//  - `s` = l-7ebba li 9eddamek. L-yed kat-dewwer s-sebha kamla, w kat-w9ef dima 3la 7ebba. Li 9eddam kat-kber.
//  - 33 lo2lo2a d dhab dayrin b l-7ebba = ch7al kemmelti mn dak l-werd l-yawm; w d-denya li dakhel kat-tbeddel m3ahom (chems kat-tla3...)
//  - Kol 7ebba = quad wa7ed 9bal l-camera, w l-kora m-7souba f l-pixel (chou3a3 / kora): 7afa n9iya f ay résolution, bla mesh
//  - Dow d kol 7ebba kay-ti7 mlewwen 3la r-rkham (b7al z-zjaj dyal bes7). Kolchi f jouj rasmat instancés.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Texture, Vector3, Vector4 } from "three";
import type { CategoryIcon } from "@/lib/adhkar";
import { clamp, damp, hash21, mix } from "../kit";
import type { StageMake, StagePiece } from "../stage";
import { toolbox } from "../today/studio";
import { makeVeil } from "../veil";
import { WORLDS, WORLD_GLSL, newAtlas } from "./worlds";

export interface StrandData { beads: { icon: CategoryIcon; pct: number }[]; at: number; /** kay-tzad kol merra bghina n-mchiw l `at` */ go: number; rtl: boolean; top: number; bottom: number }

const r0 = 0.40, FRONT = 0.86, GAP = 1.22, PUSH = 0.62, DIST = 4.5, UP = 2.35, MAX = 64;
const R33 = 1.17;

const V = /* glsl */ `
attribute vec4 aC, aK; attribute vec3 aB; varying vec3 vP; flat varying vec4 vC, vK; flat varying float vS; varying vec2 vQ;
void main() { vS = 0.0; vC = aC; vK = aK; vec3 f = normalize(aC.xyz - cameraPosition), x, y; float w = aC.w, h = aC.w;
  if (aK.x < 0.5) { w = h = aC.w * (abs(aK.w) < 0.95 || aK.z > 0.0 ? 1.32 : 1.05); x = normalize(cross(f, vec3(0.0, 1.0, 0.0))); y = cross(x, f); }
  else if (aK.x < 1.5 || aK.x > 2.5) { vec3 a = aB; float k = dot(a, f); if (aK.x < 1.5 && k > 0.0) a = -a; w = h = aC.w * (aK.x > 2.5 ? 0.56 : 1.12); vS = degrees(acos(clamp(-dot(a, f), -1.0, 1.0))); x = a - f * dot(a, f); x = length(x) < 1e-3 ? vec3(1.0, 0.0, 0.0) : normalize(x); y = cross(x, f); }
  else { y = aB; h = 1.0; x = normalize(cross(aB, f)); w = aC.w * 1.5; }
  vQ = position.xy; vec4 p = vec4(aC.xyz + x * position.x * w + y * position.y * h, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;

const F = WORLD_GLSL + /* glsl */ `
varying vec3 vP; flat varying vec4 vC, vK; flat varying float vS; varying vec2 vQ; uniform float uTime, uSpark; uniform vec3 uAmb; uniform sampler2D uDhab, uZjaj;
const vec2 SZ = vec2(1024.0, 768.0);
// Tswira d Blender (dhab.webp): 8 zawyat, kan-khelltou bin jouj. at = rken l-khana (px), n = 3erd l-khana, q = -1 .. 1
vec4 khana(vec2 at, float n, vec2 q, vec2 dx, vec2 dy) { vec2 p = at + (vec2(q.x, -q.y) * 0.5 + 0.5) * n; p = clamp(p, at + 1.0, at + n - 1.0); vec2 k = vec2(0.5 * n) / SZ; vec4 c = textureGrad(uDhab, vec2(p.x, SZ.y - p.y) / SZ, dx * k, dy * k); return c; }
void main() {
  vec3 rd = normalize(vP - cameraPosition), ro = cameraPosition; float px = fwidth(vQ.x);
  if (vK.x > 1.5 && vK.x < 2.5) { float a = smoothstep(1.0, 1.0 - px * 1.5, abs(vQ.x) * 1.5), n = vQ.x * 1.5; float tw = 0.75 + 0.35 * sin(vQ.y * 90.0 + n * 3.0); vec3 c = vec3(0.62, 0.43, 0.17) * (0.35 + 0.85 * sqrt(max(0.0, 1.0 - n * n))) * tw; gl_FragColor = vec4(ton(c), 1.0) * a; return; }
  vec3 oc = vC.xyz - ro; float b = dot(oc, rd), r = vC.w; vec3 near = ro + rd * b - vC.xyz; float d = length(near) / r, aa = fwidth(d);
  if (vK.x > 0.5) { vec2 dx = dFdx(vQ), dy = dFdy(vQ); bool top_ = vK.x > 2.5; float g = clamp(top_ ? vS / 15.0 : vS / 90.0 * 7.0, 0.0, 7.0), g0 = floor(g), g1 = min(g0 + 1.0, 7.0); vec4 c = top_ ? mix(khana(256.0 * vec2(mod(g0, 4.0), floor(g0 / 4.0)), 256.0, vQ, dx, dy), khana(256.0 * vec2(mod(g1, 4.0), floor(g1 / 4.0)), 256.0, vQ, dx, dy), smoothstep(0.25, 0.75, g - g0)) : mix(khana(vec2(128.0 * g0, 512.0), 128.0, vQ, dx, dy), khana(vec2(128.0 * g1, 512.0), 128.0, vQ, dx, dy), smoothstep(0.25, 0.75, g - g0)); if (c.a < 0.004) discard; c.rgb *= mix(vec3(1.0), vec3(0.75) + uAmb * 0.9, 0.35); gl_FragColor = c; return; }
  // ---- 7ebba d zjaj ----
  vec3 f = normalize(vec3(oc.x, 0.0, oc.z)), X = normalize(cross(f, vec3(0.0, 1.0, 0.0))), Y = vec3(0.0, 1.0, 0.0); vec3 fy = normalize(oc), Yy = cross(X, fy);
  vec2 s2 = vec2(dot(near, X), dot(near, Yy)) / r; vec4 o = vec4(0.0);
  float body = smoothstep(1.0, 1.0 - aa * 1.4, d);
  // 33 lo2lo2a
  float show = smoothstep(0.9, 0.25, abs(vK.w)); if (d > 1.0 - aa * 2.0) { float rr = length(s2), an = fract(atan(s2.x, s2.y) / 6.2831853 + 1.0) * 33.0, id = floor(an); float per = 6.2831853 * ${R33} / 33.0; vec2 q = vec2((an - id - 0.5) * per, rr - ${R33}) / (per * 0.40); float dq = length(q), e = fwidth(rr) / (per * 0.40); float lit = step(id + 0.5, vK.z * 33.0);
      vec2 tn = normalize(s2), tt = vec2(tn.y, -tn.x), n2 = (tt * q.x + tn * q.y) / 1.12, dx = dFdx(s2) / (per * 0.36), dy = dFdy(s2) / (per * 0.36); vec4 c = dq < 1.12 ? khana(vec2(lit > 0.5 ? 0.0 : 128.0, 640.0), 128.0, n2, dx, dy) : vec4(0.0);
      float line = smoothstep(fwidth(rr) + 0.020, 0.012, abs(rr - ${R33})) * step(fract(atan(s2.x, s2.y) / 6.2831853 + 1.0), vK.z) * step(0.001, vK.z); vec4 lo = vec4(vec3(0.95, 0.72, 0.32), 1.0) * line * 0.9; o = mix(lo, c + lo * (1.0 - c.a), show); }
  if (body > 0.0) {
    float z = sqrt(max(0.0, 1.0 - min(d * d, 1.0))); vec3 N = normalize(near / r - rd * z); float NV = max(dot(N, -rd), 0.0), fr = 0.04 + 0.96 * pow(1.0 - NV, 4.2);
    vec2 q = vec2(dot(N, X), dot(N, Yy)); float l = length(q); vec3 c;
    if (vK.y > -0.5) {
      vec2 w = q * (0.58 + 0.62 * pow(l, 5.0)); float yaw = vK.w * 0.55; vec3 dir = normalize(vec3(w.x, w.y + 0.16, -1.0)); dir = vec3(dir.x * cos(yaw) - dir.z * sin(yaw), dir.y, dir.x * sin(yaw) + dir.z * cos(yaw));
      Wd k = wd(int(vK.y + 0.5)); c = world(int(vK.y + 0.5), dir, uTime, 1.0) * 1.08;
      c *= 1.0 - 0.72 * smoothstep(0.62, 1.0, l); c += mix(k.hor, k.glow, 0.4) * 0.60 * smoothstep(0.80, 0.94, l) * smoothstep(1.02, 0.95, l) * pow(max(dot(q / max(l, 1e-3), normalize(vec2(0.45, -0.9))), 0.0), 1.6);
      c += k.glow * 0.10 * smoothstep(0.9, 0.2, l);
      if (vK.z > 0.999) c += vec3(1.0, 0.76, 0.34) * 0.16 * smoothstep(0.55, 1.0, l);
    } else {                                                     // 7ebba khawya: "zid werd dyalek"
      c = mix(vec3(0.020, 0.085, 0.062), uAmb * 0.22 + vec3(0.02, 0.10, 0.07), 0.5 + 0.5 * q.y) + vec3(0.10, 0.30, 0.22) * pow(l, 5.0) * 0.8; float pl = min(max(abs(q.x) - 0.24, abs(q.y) - 0.035), max(abs(q.y) - 0.24, abs(q.x) - 0.035)), e = fwidth(q.x); c = mix(c, vec3(1.0, 0.78, 0.38), smoothstep(e, -e, pl)); float g = abs(length(q) - 0.46) - 0.012; c = mix(c, vec3(1.0, 0.78, 0.38) * 0.8, smoothstep(e, -e, g)); }
    // L-3aks (zjaj.webp, Blender): qa3a b 9wasat m-dwwya m-3kousa f z-zjaj, mn barra w mn dakhel
    vec3 gl = textureGrad(uZjaj, s2 * 0.4902 + 0.5, dFdx(s2) * 0.4902, dFdy(s2) * 0.4902).rgb; gl *= gl; gl = max(gl - 0.035, 0.0) * mix(0.34, 0.90, smoothstep(0.55, 1.0, l)); c = c * (1.0 - 0.5 * fr) + gl;
    o = mix(o, vec4(ton(c), 1.0), body);
  }
  if (o.a < 0.003) discard; gl_FragColor = o;
}`;

/** Dow w dell d kol 7ebba 3la r-rkham */
const DV = /* glsl */ `attribute vec4 aC, aK; varying vec2 vQ; flat varying vec4 vC, vK; void main() { vC = aC; vK = aK; vQ = position.xy * 3.0; vec4 p = vec4(aC.x + position.x * aC.w * 3.0, 0.004, aC.z - position.y * aC.w * 3.0, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(p.xyz, 1.0); if (aK.x > 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const DF = WORLD_GLSL + /* glsl */ `varying vec2 vQ; flat varying vec4 vC, vK; void main() { float d = length(vQ), out_ = smoothstep(3.0, 1.2, d); vec2 s = (vQ - vec2(0.42, -0.34)) * vec2(0.86, 1.0); float sh = exp(-dot(s, s) * 0.95) * 0.62 + exp(-d * d * 2.4) * 0.45; vec3 c = vec3(0.0);
  if (vK.x < 0.5 && vK.y > -0.5) { Wd k = wd(int(vK.y + 0.5)); vec2 g = vQ - vec2(0.72, -0.62); float r = length(g * vec2(0.92, 1.0)); vec2 g2 = vec2(dot(g, vec2(0.76, -0.65)), dot(g, vec2(0.65, 0.76))) * vec2(0.80, 1.15); float r2 = length(g2); float caus = exp(-r * r * 2.6) * 0.8 + 0.9 * exp(-dot(g2 - vec2(0.34, 0.0), g2 - vec2(0.34, 0.0)) * 9.0) + 0.30 * smoothstep(0.13, 0.0, abs(r2 - 0.74)) * smoothstep(-0.1, 0.9, g2.x / max(r2, 1e-3)); c = (mix(k.hor, k.glow, 0.45) * caus * 0.85 + mix(k.mid, k.hor, 0.5) * 0.30 * exp(-d * d * 0.35)); }
  gl_FragColor = vec4(c * out_, clamp(sh * out_, 0.0, 0.8) * (vK.x < 0.5 ? 1.0 : 0.7)); }`;

const FLOOR = /* glsl */ `varying vec3 vP; uniform float uTime, uSpin, uRing; uniform vec3 uAmb, uAmb2;
void main() { vec2 p = vP.xz; float r = length(p), cs = cos(uSpin), sn = sin(uSpin); vec2 q = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs); vec3 Vw = normalize(cameraPosition - vP);
  float n = vnoise(p * 0.9) * 0.6 + vnoise(p * 2.1 + 4.0) * 0.3 + vnoise(p * 5.3) * 0.1, v = abs(vnoise(p * 1.15 + n * 2.6) - 0.5), v2 = abs(vnoise(p * 2.7 - n * 2.0 + 9.0) - 0.5);
  vec3 c = mix(vec3(0.006, 0.052, 0.036), vec3(0.018, 0.125, 0.086), n); c = mix(c, vec3(0.10, 0.30, 0.21), smoothstep(0.045, 0.0, v) * 0.42); c = mix(c, vec3(0.72, 0.52, 0.22), smoothstep(0.014, 0.0, v2) * 0.34 * smoothstep(0.4, 0.75, n));
  // Najma d dhab m-nzla f r-rkham, kat-dour m3a s-sebha
  float R = uRing * 0.60, aa = fwidth(r) * 1.1 + 0.004; vec2 q2 = vec2(q.x + q.y, q.y - q.x) * 0.70710678; float s1 = abs(star8(q, R * 0.60)), s2 = abs(star8(q2 , R * 0.40)), g = min(min(abs(r - R), abs(r - R * 1.06)), min(s1, s2)); float a16 = abs(fract(atan(q.y, q.x) / 6.2831853 * 16.0) - 0.5) * r * 0.39; g = min(g, max(a16, max(R * 0.86 - r, r - R))); vec4 z = zellige(q * 2.2 / R * 1.2);
  float inlay = smoothstep(aa + 0.014, 0.008, g), fill = step(star8(q, R * 0.60), 0.0); c = mix(c, mix(vec3(0.012, 0.10, 0.13), vec3(0.03, 0.22, 0.15), z.y), fill * 0.55 * step(star8(q2, R * 0.40), 0.0)); 
  vec3 H = normalize(Vw + normalize(vec3(-0.35, 0.75, -0.55))); float sp = pow(max(H.y, 0.0), 40.0); vec3 gd = vec3(0.92, 0.66, 0.28) * (0.40 + 1.0 * sp + 0.12 * n); c = mix(c, gd, inlay * 0.9);
  c += (uAmb * 0.055 + vec3(0.02, 0.05, 0.035)) * (0.35 + 0.9 * sp); float fr = pow(1.0 - Vw.y, 4.0); c += mix(uAmb2, vec3(0.10, 0.24, 0.17), 0.5) * fr * 0.35;
  float far = smoothstep(uRing * 1.15, uRing * 2.7, r); c *= 1.0 - 0.75 * smoothstep(uRing * 0.9, uRing * 2.2, r); gl_FragColor = vec4(ton(c), 1.0) * (1.0 - far); }`;

const BACK = /* glsl */ `varying vec2 vUv; uniform float uTime, uAsp; uniform vec3 uAmb, uAmb2; uniform vec2 uAt; uniform vec4 uBk[16];
void main() { vec2 p = (vUv - uAt) * vec2(uAsp, 1.0); float d = length(p * vec2(0.85, 1.0)); vec3 c = mix(vec3(0.010, 0.060, 0.042), vec3(0.003, 0.022, 0.016), smoothstep(0.0, 0.9, d)); c += (uAmb * 0.17 + uAmb2 * 0.10) * exp(-d * d * 5.5);
  for (int i = 0; i < 16; i++) { vec4 b = uBk[i]; float r = abs(b.z), q = length((vUv - b.xy) * vec2(uAsp, 1.0)); if (q < r * 1.1) c += mix(vec3(1.0, 0.72, 0.32), uAmb, step(b.z, 0.0)) * (smoothstep(r, r * 0.86, q) * 0.055 + 0.05 * smoothstep(r * 0.14, 0.0, abs(q - r * 0.9))) * b.w; }
  gl_FragColor = vec4(ton(c), 1.0); }`;
/** 16 dow b3ad: blassa, kobr (naqis = lon d l-ambiance) w lem3a, merra l kol frame machi l kol pixel */
const farLights = (b: Vector4[], t: number) => b.forEach((v, f) => { const r = 0.012 + 0.036 * hash21(f, 3); v.set(hash21(f, 1) + 0.018 * Math.sin(t * 0.17 + f * 2), 0.46 + 0.54 * hash21(f, 2) + 0.018 * Math.cos(t * 0.13 + f * 3), hash21(f, 5) >= 0.55 ? -r : r, 0.6 + 0.4 * Math.sin(t * 0.5 + f)); });

/** Charraba d 7rir (3la l-ard, f l-blassa fin kat-t-39ed s-sebha) */
const TAIL = /* glsl */ `varying vec2 vUv; uniform sampler2D uTail; void main() { gl_FragColor = texture2D(uTail, vUv); }`;

export interface SebhaPics { dhab: HTMLImageElement; zjaj: HTMLImageElement; charraba: HTMLImageElement }
const photo = (n: string) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(n)); im.src = `/sebha/${n}.webp`; });
/** D-dhab, z-zjaj w ch-charraba m-rsomin b Blender (tools/sebha) */
export const loadStrand = async () => { const [dhab, zjaj, charraba] = await Promise.all(["dhab", "zjaj", "charraba"].map(photo)); return makeStrand({ dhab, zjaj, charraba }); };

export const makeStrand = (pics: SebhaPics): StageMake<StrandData> => (env): StagePiece<StrandData> => {
  const T = toolbox(env), scene = new Scene(), cam = new PerspectiveCamera(40, 1, 0.1, 60), atlas = newAtlas(MAX), amb = new Vector3(0.2, 0.5, 0.4), amb2 = new Vector3(0.1, 0.3, 0.3); T.keep(atlas.tex);
  const pic = (im: HTMLImageElement, aniso = 1) => { const t = T.keep(new Texture(im)); t.premultiplyAlpha = true; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  const u = { uWorlds: { value: atlas.tex }, uAmb: { value: amb }, uAmb2: { value: amb2 }, uSpin: { value: 0 }, uRing: { value: 3 }, uAsp: { value: 1 }, uAt: { value: { x: 0.5, y: 0.5 } }, uSpark: { value: 0 }, uBk: { value: Array.from({ length: 16 }, () => new Vector4()) }, uDhab: { value: pic(pics.dhab) }, uZjaj: { value: pic(pics.zjaj) }, uTail: { value: pic(pics.charraba, 8) } };
  const CAP = MAX * 8, quad = new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3), G = T.keep(new InstancedBufferGeometry()); G.setAttribute("position", quad); G.setIndex([0, 1, 2, 0, 2, 3]);
  const C = new Float32Array(CAP * 4), K = new Float32Array(CAP * 4), B = new Float32Array(CAP * 3), add = (n: string, a: Float32Array, w: number) => { const x = new InstancedBufferAttribute(a, w); x.setUsage(DynamicDrawUsage); G.setAttribute(n, x); return x; }, attrs = [add("aC", C, 4), add("aK", K, 4), add("aB", B, 3)];
  const mesh = (g: BufferGeometry, m: ReturnType<typeof T.mat>, order: number) => { const x = new Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
  const full = T.keep(new BufferGeometry()); full.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  mesh(full, T.mat(BACK, u, { vert: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", depthTest: false, depthWrite: false }), -10);
  const floor = mesh(T.keep(new PlaneGeometry(2, 2)), T.mat(FLOOR, u, { ...T.soft, depthTest: false }), -9); floor.rotation.x = -Math.PI / 2;
  const tail = mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(TAIL, u, { ...T.soft, depthTest: false }), -7); tail.rotation.order = "YXZ";
  mesh(G, T.mat(DF, u, { ...T.soft, depthTest: false, vert: DV }), -8);
  mesh(G, T.mat(F, u, { ...T.soft, depthTest: false, vert: V }), 0);
  const veil = T.keep(makeVeil(0.12)); scene.add(veil.mesh);

  let D: StrandData | null = null, n = 1, W = 1, H = 1, s = 0, to = 0, v = 0, goSeen = -1, told = -1, held = false, first = true, RING = 3; let pct: number[] = [];
  const palette: ReturnType<typeof atlas.set>[] = [], rows: string[] = [], at = Array.from({ length: MAX }, () => ({ x: 0, y: 0, z: 0, r: 1 })), list: { d: number; c: number[]; k: number[]; b: number[] }[] = [];
  const wrap = (d: number) => { const m = ((d % n) + n) % n; return m > n / 2 ? m - n : m; };
  const room = () => Math.max(150, H - (D?.top ?? 0) - (D?.bottom ?? 0)), want = () => Math.min(W * 0.60, room() * 0.60, 380);
  const frameCam = () => { const t = (H * 2 * FRONT) / want() / 2 / Math.hypot(DIST, UP), y = (D?.top ?? 0) + room() * 0.545; cam.fov = (Math.atan(t) * 360) / Math.PI; cam.aspect = W / H; cam.setViewOffset(W, H, 0, Math.round(H / 2 - y), W, H); cam.updateProjectionMatrix(); u.uAsp.value = W / H; u.uAt.value = { x: 0.5, y: 1 - (y - want() * 0.2) / H }; };
  const place = () => {
    const step = (Math.PI * 2) / n, dir = D?.rtl ? -1 : 1, free = Math.PI - (PUSH / RING) ; let o = 0; list.length = 0;
    // Zawya d kol 7ebba: li 9rab l l-9eddam kay-b3dou chwiya bach t-kber l-lewla
    const ang = (d: number) => { const a = Math.abs(d), p = (PUSH / RING) * (1 - Math.exp(-a * 1.7)); return Math.sign(d) * (a * step * (free / Math.PI) + p) * dir; }, big = (d: number) => mix(r0, FRONT, Math.exp(-d * d * 2.6));
    for (let i = 0; i < n; i++) { const d = wrap(i - s), a = ang(d), r = big(d), p = at[i]; p.x = Math.sin(a) * RING; p.z = Math.cos(a) * RING; p.r = r; p.y = r * 1.02; const plus = i === n - 1; list.push({ d: 0, c: [p.x, p.y, p.z, r], k: [0, plus ? -1 : i, plus ? 0 : pct[i] ?? 0, d], b: [0, 0, 0] }); }
    for (let i = 0; i < n; i++) { const p = at[i], q = at[(i + 1) % n], d0 = wrap(i - s); let d1 = d0 + 1; if (d1 > n / 2 + 0.5) d1 -= n; if (Math.abs(ang(d1) - ang(d0)) > 2) continue;
      list.push({ d: 0.02, c: [(p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, 0.022], k: [2, 0, 0, 0], b: [(q.x - p.x) / 2, (q.y - p.y) / 2, (q.z - p.z) / 2] });
      const L = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), ax = [(q.x - p.x) / L, (q.y - p.y) / L, (q.z - p.z) / L], t0 = p.r / L, t1 = 1 - q.r / L; for (let j = 0; j < 3; j++) { const t = mix(t0, t1, (j + 0.5) / 3), g = j === 1 ? 0.105 : 0.066; if (t1 > t0) list.push({ d: 0, c: [mix(p.x, q.x, t), mix(p.y, q.y, t), mix(p.z, q.z, t), g], k: [1, 0, 0, 0], b: ax }); }
      for (const [w, sg] of [[p, 1], [q, -1]] as const) { const v3 = [w.x + ax[0] * sg * w.r * 0.97, w.y + ax[1] * sg * w.r * 0.97, w.z + ax[2] * sg * w.r * 0.97], e = cam.position; list.push({ d: Math.hypot(w.x - e.x, w.y - e.y, w.z - e.z) - Math.hypot(v3[0] - e.x, v3[1] - e.y, v3[2] - e.z) - 0.004, c: [v3[0], v3[1], v3[2], w.r], k: [3, 0, 0, 0], b: ax.map((x) => x * sg) }); } }
    const e = cam.position; for (const i of list) i.d += Math.hypot(i.c[0] - e.x, i.c[1] - e.y, i.c[2] - e.z); list.sort((a, b) => b.d - a.d);
    for (const i of list) { C.set(i.c, o * 4); K.set(i.k, o * 4); B.set(i.b, o * 3); o++; } G.instanceCount = o; attrs.forEach((a) => { a.needsUpdate = true; });
    const a = ang(wrap(n - 1 - s)), a0 = ang(wrap(-s)), m = Math.abs(a - a0) > 3 ? Math.PI : (a + a0) / 2; tail.position.set(Math.sin(m) * (RING + 1.30), 0.02, Math.cos(m) * (RING + 1.30)); tail.rotation.set(-Math.PI / 2, m + Math.PI, 0); tail.rotation.set(-Math.PI / 2, m, 0); tail.scale.set(1.72, 2.58, 1); u.uSpin.value = s * step * dir;
  };
  return {
    scene, cam,
    set: (d) => {
      D = d; n = Math.min(MAX - 1, d.beads.length) + 1; RING = Math.max(2.5, (n * GAP) / (Math.PI * 2)); u.uRing.value = RING; floor.scale.setScalar(RING * 2.7); cam.position.set(0, UP + FRONT, RING + DIST);
      if (first) pct = d.beads.map((b) => b.pct);
      d.beads.slice(0, MAX - 1).forEach((b, i) => { pct[i] ??= b.pct; if (rows[i] !== b.icon) { rows[i] = b.icon; palette[i] = atlas.set(i, WORLDS[b.icon] ? b.icon : "sparkle", 0.35 + 0.65 * pct[i], i); } });
      if (first) { first = false; s = to = d.at; goSeen = d.go; } if (d.go !== goSeen) { goSeen = d.go; to = s + wrap(d.at - s); v = 0; }
      frameCam(); env.wake(1.5);
    },
    size: (w, h) => { W = w; H = h; frameCam(); },
    pick: (x, y) => { let best: [string, number] | null = null, z = 9; const p = new Vector3(), k = H / (2 * Math.tan((cam.fov * Math.PI) / 360)); for (let i = 0; i < n; i++) { const b = at[i]; p.set(b.x, b.y, b.z); const d = p.distanceTo(cam.position), rr = Math.max((b.r / d) * k, 24); p.project(cam); if (Math.hypot(((x - p.x) * W) / 2, ((y - p.y) * H) / 2) < rr && d < z + 90 * (best ? 0 : 1)) { best = [i === n - 1 ? "zid" : "7ebba", i]; z = d; } } return best; },
    frame: (dt, t, hand) => {
      if (!D) return false; T.time.value = t; farLights(u.uBk.value, t); let moving = false; const dir = D.rtl ? -1 : 1, per = 1 / Math.max(90, want() * 0.78);
      if (hand.down && Math.abs(hand.pull) > 4) { if (hand.dx) { const d = -hand.dx * per * dir; to += d; v = mix(v, d / Math.max(dt, 0.008), 0.35); } held = moving = true; }
      else if (held) { held = false; to = Math.round(to + clamp(v * 0.30, -6, 6)); v = 0; }
      if (!held) to = damp(to, Math.round(to), 6, dt);
      const gap = Math.abs(to - s); s = damp(s, to, held ? 22 : gap > 3 ? 4.2 : 7.5, dt); if (gap > 0.002) moving = true; else s = to; if (s > n * 2) { s -= n; to -= n; } if (s < -n) { s += n; to += n; }
      const i = ((Math.round(s) % n) + n) % n; if (i !== told) { told = i; env.emit("at", i); }
      D.beads.forEach((b, j) => { if (j < MAX - 1 && Math.abs((pct[j] ?? 0) - b.pct) > 0.002) { pct[j] = damp(pct[j] ?? 0, b.pct, 2.6, dt); palette[j] = atlas.set(j, WORLDS[b.icon] ? b.icon : "sparkle", 0.35 + 0.65 * pct[j], j); moving = true; } else pct[j] = b.pct; });
      const P = palette[i], k = 1 - Math.exp(-dt * 3.5); if (P) { const f = (a: Vector3, c: readonly number[]) => { a.x += (c[0] - a.x) * k; a.y += (c[1] - a.y) * k; a.z += (c[2] - a.z) * k; }; f(amb, P.hor); f(amb2, P.mid); }
      cam.position.set(hand.lookX * 0.30, UP + FRONT + hand.lookY * 0.14, RING + DIST); cam.lookAt(0, FRONT, RING); cam.updateMatrixWorld(); place(); return moving;
    },
    restore: () => { atlas.tex.needsUpdate = true; },
    dispose: () => T.empty(),
  };
};
