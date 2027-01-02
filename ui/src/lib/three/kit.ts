// 3oddat l-7erfa: li mechtarek bin ga3 l-9eta3 3D dyal l-app (formulaire d d-dkhla, bab n-nhar, l-mushaf, cartes d l-yawm).
//  - WindowCamera: 1 we7da = 1 px CSS w l-moustawa z = 0 TABET -> l-ktaba DOM dima lass9a nichan fo9 l-3D (bla JS f kol frame);
//    li morah w li 9eddamo homa li kay-t7errko m3a l-3in (b7al chrjem 7a9i9i).
//  - sweep: chkel (profil) kay-tmecha 3la khett -> itar, 7afa, jidar dakhlani
//  - bakeRelief: ay ktaba (l-navigateur houwa li kay-chekkelha, b l-font s7i7) -> "SDF" -> 7rof 3D m-n9ouchin b shader
import { BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, PerspectiveCamera, RGFormat, RedFormat, RepeatWrapping, Shape, ShapeGeometry, Vector2, WebGLCoordinateSystem, WebGLRenderer } from "three";
import { dense } from "./nap";

export const damp = (c: number, t: number, l: number, dt: number) => c + (t - c) * (1 - Math.exp(-l * dt));
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };

/** Ressort (masse 1): kay-rejje3 wach mazal kay-t7errek */
export interface Spring { x: number; v: number }
export const spring = (s: Spring, to: number, k: number, c: number, dt: number) => {
  // semi-implicite, m-9essem -> tabet 7ta b dt kbir
  const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (k * (to - s.x) - c * s.v) * h; s.x += s.v * h; }
  return Math.abs(s.v) > 0.0015 || Math.abs(to - s.x) > 0.0015;
};

/* ---------- GLSL mechtarek ---------- */
export const GOLD = "vec3(1.0, 0.77, 0.40)";
export const GLSL = /* glsl */ `
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 ton(vec3 c) { return 1.0 - exp(-c * 1.5); }
// Bit m-khayel li kay-t3kes f n-n7as: chrjem skhoun, chrit khder, w l-ard li fiha d-dow
vec3 env(vec3 r, float e) {
  vec3 c = mix(vec3(0.045, 0.060, 0.040), vec3(0.17, 0.20, 0.13), r.y * 0.5 + 0.5);
  float win = smoothstep(0.62, 0.22, abs(r.x + 0.42)) * smoothstep(0.80, 0.25, abs(r.y - 0.38)) * smoothstep(-0.2, 0.3, r.z);
  c += vec3(1.75, 1.45, 1.00) * win * win * (0.6 + 0.4 * e);
  c += vec3(0.16, 0.40, 0.27) * smoothstep(0.24, 0.02, abs(r.x - 0.80)) * smoothstep(0.9, 0.2, abs(r.y));
  c += ${GOLD} * e * (0.60 * smoothstep(0.2, -0.8, r.y) + 0.20);
  return c;
}
const vec3 BRASS = vec3(1.10, 0.74, 0.31);
// Zellige (najma + salib): x = b3d l l-khett, y = dakhel n-najma, zw = l-9et3a
vec4 zellige(vec2 g) {
  vec2 id = floor(g + 0.5), q0 = g - id, q = abs(q0);
  float sd = min(max(q.x, q.y), (q.x + q.y) * 0.70710678) - 0.35355339, star = step(sd, 0.0);
  return vec4(abs(sd), star, mix(id + 0.5 * sign(q0), id, star));
}
float star8(vec2 p, float s) { p = abs(p); return min(max(p.x, p.y), (p.x + p.y) * 0.70710678) - s; }`;

/** Vertex shader 3am: blassa f d-denya, normale, uv, w wa7ed l-attribut 7orr (aS) */
export const VERT = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv;
#ifdef HAS_S
attribute float aS; varying float vS;
#endif
#ifdef USE_INSTANCING
  #define M (modelMatrix * instanceMatrix)
#else
  #define M modelMatrix
#endif
void main() {
#ifdef HAS_S
  vS = aS;
#endif
  vUv = uv; vO = position; vec4 w = M * vec4(position, 1.0); vP = w.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;

/* ---------- Camera "chrjem" ---------- */
export class WindowCamera extends PerspectiveCamera {
  w = 1; h = 1; dist = 1000; zoom2 = 1;
  size(w: number, h: number, dist: number) { this.w = w; this.h = h; this.dist = dist; this.eye(0, 0); }
  /** Blasst l-3in (px mn l-west d l-canvas) */
  eye(x: number, y: number) {
    const { w, h, dist: d } = this, n = d * 0.1, f = d * 6, k = (n / d) * this.zoom2;
    this.position.set(x, y, d);
    this.projectionMatrix.makePerspective((-w / 2 - x) * k, (w / 2 - x) * k, (h / 2 - y) * k, (-h / 2 - y) * k, n, f, WebGLCoordinateSystem);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
    this.updateMatrixWorld(true);
  }
  /** Dekhla 7a9i9iya l dakhel l-mechhed: l-kamira kat-9erreb mn l-khta z = 0 b `s` (1 = fin kanet), w l-no9ta (px, py) kat-mchi b (dx, dy) f l-canvas.
      L-canvas b9a f blassto -> s-sora na9iya f ga3 l-marahil (machi CSS scale). (ex, ey): l-3in f r-ra7a. */
  dolly(px: number, py: number, s: number, dx: number, dy: number, ex: number, ey: number) {
    const d = this.dist / s, w = this.w / s, h = this.h / s, cx = px - (px + dx) / s, cy = py - (py + dy) / s, x = cx + ex / s, y = cy + ey / s, n = d * 0.1, k = n / d;
    this.position.set(x, y, d);
    this.projectionMatrix.makePerspective((cx - w / 2 - x) * k, (cx + w / 2 - x) * k, (cy + h / 2 - y) * k, (cy - h / 2 - y) * k, n, this.dist * 6, WebGLCoordinateSystem);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
    this.updateMatrixWorld(true);
  }
  // Three kay-3iyet liha f chi blayes: l-matrice dyalna hiya li kat-b9a
  updateProjectionMatrix() { /* m-7souba f eye() */ }
}

/* ---------- Geometrie ---------- */
export type P2 = readonly [number, number];
/** Profil dyal l-itar: [b3d l barra mn l-khett, z] */
export type Profile = readonly P2[];

/** Kay-jerr l-profil 3la l-khett. `closed`: l-khett m-sdoud. uv = (blassa 3la l-khett b px, blassa 3la l-profil b px), aS = 0..1 3la l-khett. */
export const sweep = (raw: readonly P2[], profile: Profile, closed = false) => {
  // N9at m-3awdin (rayon = nos l-3ard) kay-dirou chouk f z-zwaya
  const path = raw.filter((p, i) => { const q = raw[(i || raw.length) - 1]; return (!closed && !i) || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
  const n = path.length, m = profile.length - 1, len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = len[n - 1] + (closed ? Math.hypot(path[0][0] - path[n - 1][0], path[0][1] - path[n - 1][1]) : 0);
  // L-orientation: "barra" = 3la l-iser dyal l-khett ila kan 3aks l-3a9areb... n-7esbouha b l-misa7a
  let area = 0;
  for (let i = 0; i < n; i++) { const a = path[i], b = path[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = area > 0 ? 1 : -1;
  const dir = (a: P2, b: P2): [number, number] => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const out: { x: number; y: number; nx: number; ny: number; k: number }[] = [];
  for (let i = 0; i < n; i++) {
    const prev = i > 0 ? dir(path[i - 1], path[i]) : closed ? dir(path[n - 1], path[0]) : dir(path[0], path[1]);
    const next = i < n - 1 ? dir(path[i], path[i + 1]) : closed ? dir(path[n - 1], path[0]) : dir(path[n - 2], path[n - 1]);
    const ax = prev[1] * sgn, ay = -prev[0] * sgn, bx = next[1] * sgn, by = -next[0] * sgn;
    let nx = ax + bx, ny = ay + by; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    out.push({ x: path[i][0], y: path[i][1], nx, ny, k: Math.min(2.4, 1 / Math.max(0.3, nx * ax + ny * ay)) });
  }
  const cols = closed ? n + 1 : n, pos: number[] = [], nor: number[] = [], uv: number[] = [], s: number[] = [], idx: number[] = [];
  let run = 0;
  for (let j = 0; j < m; j++) {
    const [o0, z0] = profile[j], [o1, z1] = profile[j + 1], w = Math.hypot(o1 - o0, z1 - z0) || 1;
    const no = -(z1 - z0) / w, nz = (o1 - o0) / w, base = pos.length / 3; // normale d had l-wejh
    for (let i = 0; i < cols; i++) {
      const p = out[i % n], at = i < n ? len[i] : total;
      for (const [o, z, v] of [[o0, z0, run], [o1, z1, run + w]] as const) {
        pos.push(p.x + p.nx * o * p.k, p.y + p.ny * o * p.k, z);
        nor.push(p.nx * no, p.ny * no, nz); uv.push(at, v); s.push(at / total);
      }
      if (i) { const a = base + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    run += w;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute("aS", new BufferAttribute(new Float32Array(s), 1));
  g.setIndex(idx);
  return g;
};

/** Rectangle b zwaya mdewrin (px, west = x y) */
export const roundRect = (x: number, y: number, w: number, h: number, r: number, seg = 6): P2[] => {
  const pts: P2[] = [], q = Math.PI / 2;
  ([[x + w / 2 - r, y + h / 2 - r, 0], [x - w / 2 + r, y + h / 2 - r, 1], [x - w / 2 + r, y - h / 2 + r, 2], [x + w / 2 - r, y - h / 2 + r, 3]] as const)
    .forEach(([cx, cy, k]) => { for (let i = 0; i <= seg; i++) { const a = k * q + (i / seg) * q; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } });
  return pts;
};
const v2 = (pts: readonly P2[]) => pts.map(([x, y]) => new Vector2(x, y));
/** Sat7 b t9abi, f moustawa z */
export const plate = (outline: readonly P2[], holes: readonly (readonly P2[])[] = [], z = 0) => {
  const s = new Shape(v2(outline));
  holes.forEach((h) => s.holes.push(new Shape(v2(h))));
  const g = new ShapeGeometry(s);
  if (z) g.translate(0, 0, z);
  return g;
};
export const cubicPts = (a: P2, b: P2, c: P2, d: P2, n: number): P2[] => Array.from({ length: n }, (_, i) => {
  const t = (i + 1) / n, u = 1 - t, f = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
  return [f(0), f(1)] as const;
});

/* ---------- Ktaba -> relief ---------- */
const INF = 1e20;
/** Transformée de distance (Felzenszwalb), nefs l-algo dyal TinySDF: l-antialiasing kay-3ti di99a t7t l-pixel */
const edt = (d: Float64Array, w: number, h: number) => {
  const n = Math.max(w, h), f = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1);
  const pass = (at: number, step: number, len: number) => {
    v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = d[at];
    for (let q = 1, k = 0, s = 0; q < len; q++) {
      f[q] = d[at + q * step];
      const q2 = q * q;
      do { const r = v[k]; s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (let q = 0, k = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k], qr = q - r; d[at + q * step] = f[r] + qr * qr; }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
};

export interface Relief { tex: DataTexture; w: number; h: number; /** n9at dakhel l-7rof (px mn l-west), l l-ghobra */ inside: Float32Array }
/** Kay-rsem f canvas (px CSS, `scale` = di99a) w kay-7sseb l-b3d l l-7afa (px CSS, + = dakhel). */
export const bakeRelief = (w: number, h: number, scale: number, draw: (c: CanvasRenderingContext2D) => void, samples = 0): Relief => {
  const cw = Math.max(2, Math.round(w * scale)), ch = Math.max(2, Math.round(h * scale)), cv = document.createElement("canvas");
  cv.width = cw; cv.height = ch;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.scale(cw / w, ch / h); c.fillStyle = "#000";
  draw(c);
  const px = c.getImageData(0, 0, cw, ch).data, N = cw * ch, out = new Float64Array(N), inn = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const a = px[i * 4 + 3] / 255;
    if (a === 0) { out[i] = INF; inn[i] = 0; } else if (a === 1) { out[i] = 0; inn[i] = INF; }
    else { const d = 0.5 - a; out[i] = d > 0 ? d * d : 0; inn[i] = d < 0 ? d * d : 0; }
  }
  edt(out, cw, ch); edt(inn, cw, ch);
  const data = new Uint16Array(N), solid: number[] = [];
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = y * cw + x, sd = (Math.sqrt(inn[i]) - Math.sqrt(out[i])) / scale;
    data[(ch - 1 - y) * cw + x] = DataUtils.toHalfFloat(clamp(sd, -200, 200)); // GL: y l-fo9
    if (samples && sd > 0.6) solid.push(i);
  }
  const inside = new Float32Array(samples * 2);
  for (let i = 0; i < samples && solid.length; i++) { const p = solid[(Math.random() * solid.length) | 0]; inside[i * 2] = ((p % cw) + Math.random()) / scale - w / 2; inside[i * 2 + 1] = h / 2 - (Math.floor(p / cw) + Math.random()) / scale; }
  const tex = new DataTexture(data, cw, ch, RedFormat, HalfFloatType);
  tex.minFilter = tex.magFilter = LinearFilter; tex.needsUpdate = true;
  return { tex, w, h, inside };
};

/** Texture mn canvas 2D (sef7a d l-mushaf, lou7...) */
export const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, aniso = 4) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new CanvasTexture(cv);
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = aniso;
  return t;
};

/** L-font khass-ha tkoun wajda 9bel ma n-rsmo biha (sinon l-canvas kay-khdem b font akhor) */
export const fontsReady = (faces: readonly [css: string, sample: string][]) =>
  Promise.all(faces.map(([f, s]) => document.fonts.load(f, s))).then(() => undefined, () => undefined);

export const newRenderer = (o: { alpha: boolean; antialias: boolean; stencil?: boolean }) => {
  const r = new WebGLRenderer({ ...o, antialias: o.antialias && !dense(), premultipliedAlpha: true, powerPreference: "high-performance" });
  r.outputColorSpace = LinearSRGBColorSpace; // kol shader kay-dir t-ton dyalo
  r.setClearColor(0x000000, 0);
  r.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // getShaderInfoLog kay-w9ef l-page 7ta y-sali l-GPU
  return r;
};

/** Nefs `vnoise` (w `n1`: noise b bo3d wa7ed), walakin m-9ri mn texture 256 x 256 f blasst ~75 7sab l kol pixel. Nefs l-9iyam d hash21 mn -128 7ta 127, w mn b3d kat-t3awd. */
const noiseFn = /float vnoise\(vec2 x\)[\s\S]*?f\.y\); \}\n/;
export const GLSL_TEX = GLSL.replace(noiseFn, `uniform sampler2D uNz;
float vnoise(vec2 x) { vec2 i = floor(x), f = fract(x); return texture2D(uNz, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; }
float n1(float x) { float i = floor(x), f = fract(x); return texture2D(uNz, vec2(i + f * f * (3.0 - 2.0 * f) + 0.5, 0.5) / 256.0).g; }
`);
const fr = (v: number) => v - Math.floor(v);
/** Nefs hash21 dyal GLSL, f JS */
export const hash21 = (x: number, y: number) => { const a = fr(x * 123.34), b = fr(y * 456.21), k = a * (a + 45.32) + b * (b + 45.32); return fr((a + k) * (b + k)); };
let noise: DataTexture | null = null;
/** Texture d `GLSL_TEX` (uNz): wa7da l l-app kamla, 128 Ko f kol canvas */
export const noiseTex = () => {
  if (noise) return noise;
  const d = new Uint8Array(256 * 256 * 2), h = hash21, sign = (i: number) => (i < 128 ? i : i - 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const o = (y * 256 + x) * 2; d[o] = h(sign(x), sign(y)) * 255; d[o + 1] = h(sign(x), 4.7) * 255; }
  noise = new DataTexture(d, 256, 256, RGFormat); noise.wrapS = noise.wrapT = RepeatWrapping; noise.minFilter = noise.magFilter = LinearFilter; noise.needsUpdate = true;
  return noise;
};

/** Sac dyal l-7wayej li khasshom y-t-mes7ou */
export const newBin = () => {
  const list: { dispose: () => void }[] = [];
  return { keep: <T extends { dispose: () => void }>(x: T) => { list.push(x); return x; }, empty: () => { list.splice(0).forEach((x) => x.dispose()); } };
};
