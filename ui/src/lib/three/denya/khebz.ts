// "L-khebz" l-kbir: kol modda d l-bni (zellige, 9ermoud, gebs, rkham, khcheb...) kat-t-rsem merra we7da b tfassel-ha f jouj tsawer: loun + lem3a, w n-n9ch (normales).
// Mn b3d kol pixel = 3 9rayat + dow 7a9i9i. d-dow l-mkhebbi (zwaya, t7t s-s9ef, 7da l-fnanes) m7soub b chou3a3 9bel (public/nawafil/dow-*.webp: tools/dow.ts).
import { BufferAttribute, BufferGeometry, Camera, DataTexture, DoubleSide, IUniform, LinearFilter, LinearMipmapLinearFilter, Mesh, RGBAFormat, RGFormat, Scene, ShaderMaterial, Texture, Vector3, WebGLRenderTarget, WebGLRenderer } from "three";
import { GLSL } from "../kit";
import { MAT, Mason } from "../mason";
import { DELL, HEAVEN, HGLSL } from "./glsl";

/** Mawad zaydin: 24 jidar (y = nemrat l-khana), 25 ard m-zellja, 26 machrabiya, 28 gebs m-n9ouch ghare9, 29 chrit d l-ktaba bla ktaba (n9ch), 30 rkham byed, 33 7afat d dhab (j-jbel). 31, 32: tohaf.ts */
export const PLUS = { wall: 24, floor: 25, lattice: 26, fall: 27, gebs: 28, frieze: 29, white: 30, rim: 33 } as const;
export const LIVE: readonly number[] = [MAT.brass, MAT.glow, MAT.water, PLUS.fall];
/** L-9yas d t-tertib (px): tabet, bach tsswirt d-dow t-b9a f blasst-ha f kol jihaz */
const PLAN = 2048;

const PAINT = /* glsl */ `
float fb(vec2 p) { return vnoise(p) * 0.5 + vnoise(p * 2.03 + 7.1) * 0.28 + vnoise(p * 4.1 + 3.7) * 0.15 + vnoise(p * 8.3 + 1.9) * 0.07; }
float cell(vec2 p) { vec2 i = floor(p), f = fract(p); float d = 1.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); d = min(d, length(o + vec2(hash21(i + o), hash21(i + o + 31.7)) * 0.8 + 0.1 - f)); } return d; }
/** Tastir d tmenya: najma, salib, w najma sghira f wsthom; x = b3d l l-khett, y = ay 9et3a (0 najma, 1 salib, 2 najma sghira), zw = nemra */
vec4 tastir(vec2 g) { vec4 z = zellige(g); vec2 id = floor(g + 0.5), q = g - id; float sd = star8(q, 0.155); if (z.y > 0.5) return vec4(min(z.x, abs(sd)), sd < 0.0 ? 2.0 : 0.0, id); vec2 c = floor(g) + 0.5, r = g - c; float s2 = star8(vec2(r.x + r.y, r.x - r.y) * 0.7071, 0.115); return vec4(min(z.x, abs(s2)), s2 < 0.0 ? 3.0 : 1.0, z.zw); }
void paint(float id, vec2 p, vec4 M, out vec3 col, out float gloss, out float h) {
  col = vec3(0.5); gloss = 0.0; h = 0.0;
  if (id < 0.5 || (id > 23.5 && id < 24.5)) {                    // tadelakt / jidar
    float warm = id < 0.5 ? M.y : clamp(M.z + 0.22 * smoothstep(0.30, 0.0, p.y), 0.0, 1.0), a = fb(p * 7.0), b = fb(p * 31.0 + 9.0), c = vnoise(p * 170.0), trowel = fb(vec2(p.x * 3.0 + a * 2.0, p.y * 11.0));
    col = mix(vec3(0.800, 0.665, 0.480), vec3(0.560, 0.385, 0.225), warm) * (0.80 + 0.22 * a + 0.12 * b + 0.05 * c); col = mix(col, vec3(0.520, 0.360, 0.220), 0.20 * smoothstep(0.56, 0.78, trowel)); gloss = 0.10 + 0.12 * a; h = 0.0040 * a + 0.0014 * b + 0.00022 * c;
  } else if (id < 1.5) {                                          // 9ermoud m-zellej
    float s = 23.0; vec2 q = vec2(p.x * s, p.y * s * 0.50); q.y += 0.06 * sin(floor(q.x) * 2.4); vec2 i = floor(q), f = fract(q) - vec2(0.5, 0.0); float r = hash21(i + 3.0), r2 = hash21(i + 19.0), up = 1.0 - 4.0 * f.x * f.x, lip = smoothstep(0.0, 0.10, f.y), worn = smoothstep(0.60, 0.9, fb(p * 40.0) + 0.25 * (1.0 - lip));
    col = mix(vec3(0.006, 0.115, 0.066), vec3(0.018, 0.270, 0.150), r); col = mix(col, vec3(0.010, 0.215, 0.190), 0.55 * step(0.82, r2)); col = mix(col, vec3(0.120, 0.235, 0.060), 0.45 * step(r2, 0.10)); col *= 0.55 + 0.60 * sqrt(max(up, 0.0)); col = mix(col, vec3(0.36, 0.21, 0.11), 0.55 * worn * smoothstep(0.35, 0.0, abs(f.x) * 0.6)); col *= mix(0.35, 1.0, lip); gloss = 0.90 - 0.5 * worn; h = 0.0165 * sqrt(max(up, 0.0)) + 0.0065 * (1.0 - f.y) * lip;
  } else if (id < 2.5 || (id > 24.5 && id < 25.5)) {              // zellige: l-7yout w l-ard
    bool ground = id > 3.0; float s = ground ? 6.2 : M.y > 0.0 ? M.y : 11.0; vec2 g = p * s; vec4 z = tastir(g); float r = hash21(z.zw + z.y * 7.7 + 1.3), r2 = hash21(z.zw * 1.7 + z.y + 5.1), line = 1.0 - smoothstep(0.022, 0.034, z.x); bool light = M.z > 0.5;
    vec3 A = vec3(0.008, 0.150, 0.092), B = vec3(0.012, 0.245, 0.150), C = vec3(0.780, 0.690, 0.500), G = vec3(0.620, 0.360, 0.095), K = vec3(0.004, 0.050, 0.040);
    if (ground) { col = z.y < 0.5 ? C * 0.80 : z.y < 1.5 ? B : z.y < 2.5 ? G : A; } else if (light) { col = z.y < 0.5 ? B : z.y < 1.5 ? C : z.y < 2.5 ? G : B; } else { col = z.y < 0.5 ? B : z.y < 1.5 ? A : z.y < 2.5 ? C : G; }
    if (M.z < -0.5) col *= 0.7; col *= 0.68 + 0.55 * r; col = mix(col, col.brg, 0.05 * r2); col *= 0.92 + 0.12 * vnoise(g * 9.0); vec3 strap = ground ? vec3(0.50, 0.40, 0.24) : vec3(0.780, 0.600, 0.300); col = mix(col, strap * (0.85 + 0.2 * r2), line);
    vec2 t = vec2(r, r2) - 0.5; gloss = mix(0.88, 0.45, line); h = (0.10 * smoothstep(0.020, 0.075, z.x) + dot(g - z.zw, t) * 0.11) / s * 0.55;
  } else if (id > 4.5 && id < 5.5) {                              // khcheb l-3ar3ar
    float k = floor(p.x * 11.0), g = fb(vec2(p.x * 46.0 + k * 7.0, p.y * 5.0)), ring = 0.5 + 0.5 * sin((p.x * 46.0 + g * 9.0) * 2.2), j = smoothstep(0.035, 0.0, 0.5 - abs(fract(p.x * 11.0) - 0.5)); col = mix(vec3(0.110, 0.043, 0.016), vec3(0.265, 0.120, 0.045), g * 0.7 + ring * 0.3) * (1.0 - 0.65 * j); gloss = 0.38; h = 0.0022 * g + 0.0010 * ring - 0.004 * j;
  } else if (id > 6.5 && id < 7.5) { float g = fb(p * 24.0), c = cell(p * 34.0); col = mix(vec3(0.010, 0.060, 0.022), vec3(0.050, 0.180, 0.050), g) * (0.55 + 0.6 * c); h = 0.02 * c;
  } else if ((id > 7.5 && id < 8.5) || (id > 29.5 && id < 30.5)) {  // rkham
    float v = fb(p * 3.2 + 2.6 * fb(p * 2.1 + 5.0)), vein = pow(1.0 - abs(v * 2.0 - 1.0), 14.0), g = vnoise(p * 60.0); bool white = id > 20.0; col = white ? mix(vec3(0.83, 0.78, 0.68), vec3(0.93, 0.89, 0.80), v) : mix(vec3(0.520, 0.420, 0.285), vec3(0.710, 0.600, 0.430), v) * (0.88 + 0.10 * M.y); col = mix(col, white ? vec3(0.52, 0.50, 0.44) : vec3(0.42, 0.30, 0.17), vein * 0.55); col *= 0.94 + 0.08 * g; gloss = white ? 0.75 : 0.50; h = 0.0004 * g;
  } else if (id < 9.5) {                                          // sebka m-n9oucha
    float s = M.y > 0.0 ? M.y : 9.0; vec2 q = p * s; q.y *= 0.72; vec2 d = vec2(q.x + q.y, q.x - q.y), f = abs(fract(d) - 0.5), e = fract(d) - 0.5; float m = min(f.x, f.y), net = 1.0 - smoothstep(0.055, 0.105, m), ro = length(e), leaf_ = (1.0 - smoothstep(0.030, 0.070, abs(ro - 0.27 - 0.05 * cos(atan(e.y, e.x) * 4.0)))) + (1.0 - smoothstep(0.05, 0.11, ro)), up = clamp(max(net, leaf_ * 0.85), 0.0, 1.0);
    vec3 a = M.z > 0.5 ? vec3(0.008, 0.125, 0.080) : vec3(0.330, 0.215, 0.120); col = mix(a, vec3(0.810, 0.690, 0.510), up) * (0.88 + 0.16 * vnoise(p * 60.0)); gloss = 0.12; h = 0.115 * up / s;
  } else if (id < 10.5) {                                         // 7jer m-n9our
    vec2 q = p * vec2(9.0, 15.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 i = floor(q), f = 0.5 - abs(fract(q) - 0.5); float r = hash21(i + 2.0), j = min(f.x / 9.0, f.y / 15.0), g = fb(p * 26.0 + r * 9.0), in_ = smoothstep(0.0025, 0.0085, j); col = mix(vec3(0.430, 0.290, 0.175), vec3(0.660, 0.500, 0.330), r * 0.7 + g * 0.3) * (0.78 + 0.32 * g); col = mix(vec3(0.27, 0.19, 0.12), col, in_); gloss = 0.08; h = 0.0085 * in_ + 0.0035 * g + 0.004 * r;
  } else if (id < 11.5) { float g = fb(p * 34.0), c = cell(p * 60.0); col = mix(vec3(0.030, 0.017, 0.008), vec3(0.095, 0.052, 0.024), g) * (0.6 + 0.5 * c); h = 0.012 * g + 0.008 * c;
  } else if (id > 25.5 && id < 26.5) { vec2 d = vec2(p.x + p.y, p.x - p.y) * 15.0, f = abs(fract(d) - 0.5); float net = smoothstep(0.18, 0.27, max(f.x, f.y)), kn = 1.0 - smoothstep(0.10, 0.17, length(abs(fract(d + 0.5) - 0.5))); col = mix(vec3(0.004, 0.003, 0.002), mix(vec3(0.120, 0.050, 0.018), vec3(0.270, 0.125, 0.045), vnoise(p * vec2(70.0, 12.0))), net) * (1.0 + 0.5 * kn); gloss = 0.35 * net; h = 0.010 * net + 0.010 * kn;
  } else if (id > 27.5 && id < 28.5) {                            // gebs ghare9: ward d tmenya mchebbek
    float s = M.y > 0.0 ? M.y : 6.0; vec2 q = p * s, c = floor(q) + 0.5, e = q - c; float r = length(e), a = atan(e.y, e.x), pet = abs(cos(a * 4.0)), ros = smoothstep(0.03, 0.0, abs(r - 0.18 - 0.17 * pet) - 0.018) + smoothstep(0.02, 0.0, abs(r - 0.13) - 0.012) + (1.0 - smoothstep(0.045, 0.065, r)), sd = abs(star8(e, 0.40)), strap = 1.0 - smoothstep(0.018, 0.036, sd), k = 1.0 - smoothstep(0.018, 0.036, 0.5 - max(abs(e.x), abs(e.y))), vine = smoothstep(0.62, 0.72, vnoise(q * 7.0 + 3.0 * vnoise(q * 3.0))), up = clamp(max(max(ros, strap), max(k, vine * 0.55)), 0.0, 1.0);
    col = mix(vec3(0.300, 0.185, 0.100), vec3(0.850, 0.740, 0.565), up) * (0.90 + 0.12 * vnoise(p * 70.0)); if (M.z > 0.5) col = mix(vec3(0.008, 0.120, 0.078), col, up); gloss = 0.14; h = 0.075 * up / s;
  } else if (id > 28.5 && id < 29.5) {                            // chrit: 9wes mtdakhlin
    float s = 1.0 / max(M.y, 0.01); vec2 q = p * s; float w = 0.0; for (int i = 0; i < 2; i++) { float x = q.x * 3.14159 + float(i) * 3.14159, y = 0.5 + 0.34 * sin(x); w = max(w, 1.0 - smoothstep(0.055, 0.105, abs(q.y - y))); } float dot_ = 1.0 - smoothstep(0.09, 0.14, length(vec2(fract(q.x) - 0.5, q.y - 0.5))), rim = smoothstep(0.90, 0.94, abs(q.y - 0.5) * 2.0), up = max(max(w, dot_), rim); col = mix(vec3(0.007, 0.105, 0.070), vec3(0.760, 0.560, 0.260), up); gloss = 0.5; h = 0.05 * up / s;
  } else if (id > 30.5 && id < 31.5) { float g = fb(p * 9.0); col = mix(vec3(0.004, 0.090, 0.058), vec3(0.018, 0.290, 0.185), M.y * 0.7 + g * 0.3); gloss = 1.0;   // zmorroda
  } else if (id > 31.5 && id < 32.5) {                            // kaghet: itar d dhab w stoura
    vec2 q = vec2(p.x - 0.30, p.y); float box = max(abs(q.x) - 0.235, abs(q.y) - 0.355), fr = smoothstep(0.009, 0.006, abs(box)) + smoothstep(0.006, 0.004, abs(box + 0.022)), l = smoothstep(0.30, 0.24, abs(fract(p.y * 13.0) - 0.5) * 1.6) * step(abs(q.x), 0.185 - 0.05 * step(0.82, hash21(vec2(floor(p.y * 13.0), 3.0)))) * step(abs(p.y), 0.30), ink = l * smoothstep(0.42, 0.56, vnoise(vec2(p.x * 95.0, p.y * 60.0))), g = fb(p * 14.0); col = mix(vec3(0.86, 0.76, 0.55), vec3(0.93, 0.86, 0.68), g); col = mix(col, vec3(0.16, 0.11, 0.05), ink * 0.75); col = mix(col, vec3(0.62, 0.40, 0.11), clamp(fr, 0.0, 1.0)); gloss = 0.12;
  } else if (id > 32.5) { col = vec3(0.55, 0.36, 0.13); gloss = 0.6; } // 7afat t-tri9 d j-jbel
}`;
const OVEN_V = "attribute vec4 aM; varying vec2 vUv; varying vec4 vM; void main() { vM = aM; vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const OVEN = (bump: boolean) => `${GLSL}\n${PAINT}\nvarying vec2 vUv; varying vec4 vM; void main() { float id = floor(vM.x + 0.5); vec3 c; float g, h; paint(id, vUv, vM, c, g, h); ${bump ? "vec2 e = max(vec2(abs(dFdx(vUv.x)) + abs(dFdy(vUv.x)), abs(dFdx(vUv.y)) + abs(dFdy(vUv.y))) * 0.75, vec2(2e-4)); vec3 q; float k, hx, hy; paint(id, vUv + vec2(e.x, 0.0), vM, q, k, hx); paint(id, vUv + vec2(0.0, e.y), vM, q, k, hy); vec2 s = vec2(h - hx, h - hy) / e; s *= 1.0 / max(1.0, length(s) / 1.6); gl_FragColor = vec4(s * 0.3 + 0.5, clamp(h * 40.0, 0.0, 1.0), 1.0);" : "gl_FragColor = vec4(sqrt(clamp(c, 0.0, 1.0)), clamp(g, 0.0, 1.0));"} }`;

/** Jihat t-tsswira (T) f kol sommet: bach n-n9ch ya-khod d-dow mn l-jiha s-s7i7a. w = -1 ila m9loub */
const tangents = (g: BufferGeometry) => {
  const p = g.attributes.position, uv = g.attributes.uv, nn = g.attributes.normal, ix = g.index!.array, T = new Float32Array(p.count * 3), B = new Float32Array(p.count * 3), a = new Vector3(), b = new Vector3(), t = new Vector3(), n = new Vector3();
  for (let i = 0; i < ix.length; i += 3) { const [x, y, z] = [ix[i], ix[i + 1], ix[i + 2]]; a.fromBufferAttribute(p, y).sub(t.fromBufferAttribute(p, x)); b.fromBufferAttribute(p, z).sub(t); const u1 = uv.getX(y) - uv.getX(x), v1 = uv.getY(y) - uv.getY(x), u2 = uv.getX(z) - uv.getX(x), v2 = uv.getY(z) - uv.getY(x), d = Math.sign(u1 * v2 - u2 * v1) || 1; for (const k of [x, y, z]) { T[k * 3] += (a.x * v2 - b.x * v1) * d; T[k * 3 + 1] += (a.y * v2 - b.y * v1) * d; T[k * 3 + 2] += (a.z * v2 - b.z * v1) * d; B[k * 3] += (b.x * u1 - a.x * u2) * d; B[k * 3 + 1] += (b.y * u1 - a.y * u2) * d; B[k * 3 + 2] += (b.z * u1 - a.z * u2) * d; } }
  const out = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(nn, i); t.set(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]); t.addScaledVector(n, -n.dot(t)); if (t.lengthSq() < 1e-12) t.set(1, 0, 0); t.normalize(); const s = b.crossVectors(n, t).dot(a.set(B[i * 3], B[i * 3 + 1], B[i * 3 + 2])) < 0 ? -1 : 1; out.set([t.x, t.y, t.z, s], i * 4); } return new BufferAttribute(out, 4);
};

export interface Bread { /** kolchi (d-dell) */ full: BufferGeometry; geo: BufferGeometry; live: BufferGeometry; u: { uBake: IUniform; uBump: IUniform; uDow: IUniform }; again: () => void; /** Di99a (0 .. 1): li b3id 3la l-camera kay-t-khbez sgher, bach ma y-3mmer-ch la mémoire */ grain: (k: number) => void; dispose: () => void }
export type Weight = (n: readonly [number, number, number], at: readonly [number, number, number]) => number;
export const layout = (m: Mason, weight: Weight) => m.atlas(PLAN, (id) => LIVE.includes(id), weight);
const flat1 = (r: number, g: number, b: number) => { const t = new DataTexture(new Uint8Array([r, g, b, 0]), 1, 1, RGBAFormat); t.needsUpdate = true; return t; };

export const bread = (renderer: WebGLRenderer, m: Mason, o: { size: number; /** 9yas d n-n9ch (bla: b7al size) */ fine?: number; weight: Weight; /** tsswirt d-dow */ dow?: string; /** tsswirt d-dow b nos l-9yas */ half?: boolean }): Bread => {
  const full = m.build(), { aB, rects } = layout(m, o.weight), aT = tangents(full), split = (keep: boolean) => { const g = new BufferGeometry(), src = full.index!.array, id = full.attributes.aM, ix: number[] = []; for (const k of ["position", "normal", "uv", "aM"]) g.setAttribute(k, full.attributes[k] as BufferAttribute); g.setAttribute("aB", aB); g.setAttribute("aT", aT); for (let i = 0; i < src.length; i += 3) if (LIVE.includes(id.getX(src[i])) === keep) ix.push(src[i], src[i + 1], src[i + 2]); g.setIndex(ix); return g; };
  const most = renderer.capabilities.maxTextureSize, make = (size: number, /** n-n9ch = jouj 9nawat: nos l-mémoire */ two = false) => new WebGLRenderTarget(size, size, { depthBuffer: false, format: two ? RGFormat : RGBAFormat, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: Math.min(o.size > 2048 ? 8 : 4, renderer.capabilities.getMaxAnisotropy()) }), big = Math.min(o.size, most), thin = Math.min(o.fine ?? o.size, most), col = make(big), nor = make(thin, true), grey = flat1(235, 0, 90), dow = { value: grey as Texture };
  const again = () => { const scene = new Scene(), cam = new Camera(), was = renderer.getRenderTarget(); [col, nor].forEach((t, i) => { const mat = new ShaderMaterial({ vertexShader: OVEN_V, fragmentShader: OVEN(!!i), depthTest: false, depthWrite: false, side: DoubleSide }), mesh = new Mesh(rects, mat); mesh.frustumCulled = false; scene.clear(); scene.add(mesh); renderer.setRenderTarget(t); renderer.clear(); renderer.render(scene, cam); mat.dispose(); }); renderer.setRenderTarget(was); };
  again(); let gone = false;
  if (o.dow) { const img = new Image(); img.decoding = "async"; img.onload = () => { if (gone) return; const cv = document.createElement("canvas"); const q = o.half ? 0.5 : 1; cv.width = img.naturalWidth * q; cv.height = img.naturalHeight * q; const c = cv.getContext("2d", { willReadFrequently: true })!; c.imageSmoothingQuality = "high"; c.drawImage(img, 0, 0, cv.width, cv.height); const t = new DataTexture(new Uint8Array(c.getImageData(0, 0, cv.width, cv.height).data), cv.width, cv.height, RGBAFormat); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; dow.value = t; cv.width = cv.height = 0; }; img.src = o.dow; }
  return { full, geo: split(false), live: split(true), u: { uBake: { value: col.texture }, uBump: { value: nor.texture }, uDow: dow }, again, grain: (k) => { const n = Math.max(64, Math.round(big * k)); if (n === col.width) return; col.setSize(n, n); nor.setSize(Math.max(64, Math.round(thin * k)), Math.max(64, Math.round(thin * k))); again(); }, dispose: () => { gone = true; col.dispose(); nor.dispose(); rects.dispose(); full.dispose(); grey.dispose(); if (dow.value !== grey) dow.value.dispose(); } };
};

const BODY_V = (o: { head?: string; vert?: string }) => /* glsl */ `
attribute vec4 aM, aT; attribute vec2 aB; varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vUv; varying vec4 vM; ${o.head ?? ""}
void main() { vM = aM; vB = aB; vUv = uv; vec3 p = position; ${o.vert ?? ""} vO = p; vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; mat3 r = mat3(modelMatrix); vN = r * normal; vT = r * aT.xyz; vS = cross(vN, vT) * aT.w; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** L-3asel: dow d l-fnanes f l-lil (LAMP) */
export const WARM = "vec3(1.0, 0.50, 0.16)";
export const bodyMaterial = (uniforms: Record<string, IUniform>, o: { head?: string; glow?: string; vert?: string; vertHead?: string } = {}) =>
  new ShaderMaterial({
    uniforms, side: DoubleSide, defines: { FINE: "" }, vertexShader: BODY_V({ head: o.vertHead, vert: o.vert }),
    fragmentShader: /* glsl */ `
${HGLSL}
${DELL}
${HEAVEN}
varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vUv; varying vec4 vM; uniform sampler2D uBake, uBump, uDow; uniform float uLampK, uEco; ${o.head ?? ""}
void main() {
  vec4 t = texture2D(uBake, vB), b = uEco > 0.5 ? vec4(0.5) : texture2D(uBump, vB); vec4 l = texture2D(uDow, vB); vec3 col = t.rgb * t.rgb, e = vec3(0.0), V = normalize(cameraPosition - vP), G = normalize(vN), N; float id = vM.x, gloss = t.a, side = dot(G, V) < 0.0 ? -1.0 : 1.0;
  vec2 s = (b.xy - 0.5) / 0.3; N = normalize(G + normalize(vT) * s.x + normalize(vS) * s.y) * side; G *= side; ${o.glow ?? ""}
  float sky = l.r * l.r * mix(vM.w, 1.0, l.a), sun = max(dot(N, uSun), 0.0), sh = max(dot(G, uSun), 0.0) > 0.0 ? shaded(vP, G) * smoothstep(0.0, 0.10, dot(G, uSun)) : 0.0;
  vec3 L = uSunCol * sun * sh + mix(uFloor, uSky, N.y * 0.5 + 0.5) * sky * 1.12 + uSunCol * uFloor * l.b * 0.55 + ${WARM} * l.g * l.g * uLampK * (0.75 + 0.25 * dot(N, G)), c = col * L + e;
  if (uEco < 0.5 && gloss > 0.05) { vec3 R = reflect(-V, N), H = normalize(uSun + V); float f = min(0.045 + 0.955 * pow(1.0 - max(dot(N, V), 0.0), 5.0), 0.12 + 0.88 * pow(1.0 - max(dot(G, V), 0.0), 5.0)), nh = max(dot(N, H), 0.0); R.y = max(R.y, 0.02); c += gloss * (veil(R) * f * sky * 0.9 + uSunCol * sh * (pow(nh, 160.0) * 1.7 + pow(nh, 28.0) * 0.10) * (0.4 + f)); }
  gl_FragColor = vec4(ton(c), 1.0);
}`,
  });
/** Li 7ay: n7as (kay-3kess s-sma), zjaj m-dwi, ma. uLit = ch7al m-dwiya kol 9ews */
export const shineMaterial = (uniforms: Record<string, IUniform>, o: { head?: string; vert?: string; vertHead?: string; glow?: string } = {}) =>
  new ShaderMaterial({
    uniforms, side: DoubleSide, vertexShader: BODY_V({ head: o.vertHead, vert: o.vert }), defines: {},
    fragmentShader: /* glsl */ `
${HGLSL}
${DELL}
${HEAVEN}
varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vUv; varying vec4 vM; uniform float uLit[16], uLampK, uTime; ${o.head ?? ""}
void main() {
  float id = vM.x; vec2 p = vUv; vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vec3(0.0), e = vec3(0.0); if (dot(N, V) < 0.0) N = -N;
  if (id < 3.5) { N = normalize(N + (vec3(vnoise(vO.xy * 60.0), vnoise(vO.yz * 60.0), vnoise(vO.zx * 60.0)) - 0.5) * 0.10); vec3 R = reflect(-V, N), H = normalize(uSun + V); float sh = shaded(vP, N); vec3 en = forge(R, uFloor * uSunCol * 0.5 + uFloor); c = vec3(1.0, 0.61, 0.20) * (en * 1.05 + uSky * 0.16 + uSunCol * sh * (0.22 * max(dot(N, uSun), 0.0) + 1.6 * pow(max(dot(N, H), 0.0), 46.0)) + ${WARM} * uLampK * 0.10); }
  else if (id < 4.5) { float on = uLit[int(vM.y + 0.5)], g = exp(-max(p.y, 0.0) * 7.0), big = step(vM.y, 8.5) + step(11.5, vM.y) * step(vM.y, 12.5); vec3 tint = vec3(1.0); float lead = 1.0;
    // Zjaj m-lewwen b rsas (ch-chrajem l-kbar): najma w salib, khder / 3anbar / dhab
    if (big > 0.5) { vec4 z = zellige(p * 11.0); float r = hash21(z.zw + z.y * 3.1), w = fwidth(z.x) + 0.01; lead = smoothstep(0.030, 0.030 + w * 1.5, z.x); tint = z.y > 0.5 ? (r > 0.62 ? vec3(0.30, 0.95, 0.52) : vec3(1.0, 0.92, 0.72)) : (r > 0.55 ? vec3(1.0, 0.62, 0.28) : vec3(0.42, 0.90, 0.62)); tint = mix(tint, vec3(1.0), 0.35); lead = mix(0.10, 1.0, lead); }
    c = vec3(0.012, 0.016, 0.012) * uSky; e = mix(vec3(1.0, 0.42, 0.10), vec3(1.0, 0.60, 0.24), clamp(on - 1.0, 0.0, 1.0)) * tint * lead * on * (0.55 + 0.95 * g) * 1.5; vec3 R = reflect(-V, N); R.y = abs(R.y); e += veil(R) * tint * lead * 0.10 * (1.0 - 0.6 * min(on, 1.0)); }
  else if (id < 6.5) { vec2 q = p * 3.4; vec2 n = (texture2D(uNz, q * 0.6 + uClock * vec2(0.03, 0.02)).ba + texture2D(uNz, q * 1.4 - uClock * vec2(0.02, 0.045)).ba - 1.0) * 0.55; N = normalize(N + vec3(n.x, 0.0, n.y) * 0.35); vec3 R = reflect(-V, N); R.y = abs(R.y); float f = max(0.22, 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0)); c = mix(vec3(0.010, 0.095, 0.080) * (uSunCol * 0.6 + uSky * 1.6), heaven(R), f); c += uSunCol * shaded(vP, vec3(0.0, 1.0, 0.0)) * pow(max(dot(N, normalize(uSun + V)), 0.0), 220.0) * 2.0; }
  else { float a = texture2D(uNz, vec2(p.x * 0.55, p.y * 0.10 + uClock * 0.42)).r, b = texture2D(uNz, vec2(p.x * 1.3 + 0.3, p.y * 0.20 + uClock * 0.62)).g, s = a * 0.55 + b * 0.45, foam = smoothstep(0.14, 0.0, p.y); c = mix(vec3(0.010, 0.080, 0.070), vec3(0.72, 0.84, 0.80), smoothstep(0.42, 0.72, s) * 0.85 + foam * 0.5) * (uSunCol * 0.45 + uSky); }
  ${o.glow ?? ""}
  gl_FragColor = vec4(ton(c + e), 1.0);
}`,
  });
