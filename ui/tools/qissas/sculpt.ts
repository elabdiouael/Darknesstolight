// "N-nqqach": l-m3allem l-bennay (mason.ts) + sotou7 mlwiyin (ard, jbal, ma, chjer, chra3...) f nefs l-geometrie.
// Kol maquette d l-9issas = geometrie wa7da, modda wa7da, 1 draw call.
import { BufferAttribute, BufferGeometry, Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { P2 } from "@/lib/three/kit";
import { MAT, Mason } from "@/lib/three/mason";

/** Mawad zaydin 3la mason (id >= 20) */
export const X = { sand: 20, rock: 21, ground: 22, cloth: 23, glow: 24, flat: 25, fire: 26, sea: 27, leaves: 28, frond: 29, crystal: 30, trunk: 31, fall: 32, cloud: 33, whale: 34 } as const;
/** flat: a = nemrat l-loun */
export const INK = { paper: 0, black: 1, red: 2, gold: 3, date: 4, white: 5, green: 6, slate: 7, wheat: 8, iron: 9, flower: 10 } as const;
type V = readonly [number, number, number];
const h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vn = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const fbm = (x: number, y: number) => vn(x, y) * 0.55 + vn(x * 2.1 + 7, y * 2.1) * 0.28 + vn(x * 4.3, y * 4.3 + 3) * 0.17;
/** 3chwa2i tabet (bla l-khetout d l-zawya d-dahabiya) */
export const rnd = (i: number, k = 0) => h2(i * 1.37 + 3.1, k * 2.71 + 0.7);
const st = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { st as smooth };
export const at = (x: number, y: number, z: number, o: { ry?: number; rx?: number; rz?: number; s?: number } = {}) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, "YXZ")), new Vector3(1, 1, 1).multiplyScalar(o.s ?? 1));

export class Sculpt {
  m = new Mason(); lamps: [number, number, number, number][] = [];
  private p: number[] = []; private n: number[] = []; private uv: number[] = []; private a: number[] = []; private ix: number[] = [];
  constructor(readonly lite: boolean) {}
  k(n: number) { return Math.max(3, Math.round(this.lite ? n * 0.62 : n)); }

  /** Sat7 mlwi: f(u, v) -> blassa. close: u dayra */
  sheet(nu: number, nv: number, f: (u: number, v: number) => V, mat: readonly [number, number?, number?], o: { at?: Matrix4; close?: boolean; scale?: P2; tint?: (x: number, y: number, z: number, u: number, v: number) => P2; ao?: (u: number, v: number) => number } = {}) {
    const P: Vector3[] = [], w = nu + 1, base = this.p.length / 3, d1 = new Vector3(), d2 = new Vector3(), N = new Vector3(), M = o.at, [su, sv] = o.scale ?? [1, 1];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = new Vector3(...f(i / nu, j / nv)); P.push(q); }
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const l = o.close ? (i + nu - 1) % nu : Math.max(0, i - 1), r = o.close ? (i + 1) % nu : Math.min(nu, i + 1); d1.subVectors(P[j * w + r], P[j * w + l]); d2.subVectors(P[Math.min(nv, j + 1) * w + i], P[Math.max(0, j - 1) * w + i]); N.crossVectors(d1, d2); if (N.lengthSq() < 1e-14) N.set(0, 1, 0); N.normalize();
      const q = P[j * w + i].clone(), t = o.tint?.(q.x, q.y, q.z, i / nu, j / nv); if (M) { q.applyMatrix4(M); N.transformDirection(M); }
      this.p.push(q.x, q.y, q.z); this.n.push(N.x, N.y, N.z); this.uv.push((i / nu) * su, (j / nv) * sv); this.a.push(mat[0], t ? t[0] : mat[1] ?? 0, t ? t[1] : mat[2] ?? 0, o.ao?.(i / nu, j / nv) ?? 1);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = base + j * w + i; this.ix.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    return this;
  }
  /** Ard d l-maquette: 9orss b 3louw h(x, z). tint -> [khdora 0..1, naw3: 0 rmel, 1 trab 7mer, 2 rmadi] */
  land(h: (x: number, z: number) => number, tint: (x: number, y: number, z: number) => P2, r = 1) {
    const s = this.k(72), f = (x: number, z: number) => { const d = Math.hypot(x, z) / r; return h(x, z) * (1 - st(0.88, 1, d)) + 0.012 * st(0.88, 1, d); };
    this.sheet(s, this.k(26), (u, v) => { const a = u * Math.PI * 2, d = v * r; return [Math.sin(a) * d, f(Math.sin(a) * d, Math.cos(a) * d), Math.cos(a) * d]; }, [X.ground], { close: true, scale: [6, 1], tint: (x, y, z) => tint(x, y, z) });
    this.sheet(s, 3, (u, v) => { const a = u * Math.PI * 2, d = r * (1 - 0.02 * v); return [Math.sin(a) * d, 0.012 - 0.11 * v, Math.cos(a) * d]; }, [X.rock, 0.35], { close: true, scale: [6.28, 0.11] }); this.ground = f; return this;
  }
  ground: (x: number, z: number) => number = () => 0;
  /** L-9a3da: tarf d n7as, chrit zellige, w 9obba m-9louba m-dell3a */
  dish() {
    const m = this.m, s = this.lite ? 48 : 72, { brass, zellige, tile } = MAT; m.use(brass).lathe([[0.99, -0.125], [1.035, -0.115], [1.042, -0.085], [1.022, -0.062], [0.985, -0.060]], s); m.use(zellige, 13).lathe([[0.955, -0.215], [0.99, -0.125]], s); m.use(brass).lathe([[0.925, -0.238], [0.955, -0.215]], s);
    m.use(tile).lathe([[0.02, -0.46], [0.16, -0.437], [0.42, -0.372], [0.70, -0.305], [0.925, -0.238]], s, { flute: 0.35 }); m.use(brass).in(0, -0.535, 0, 0, () => m.ball(0.038, 12)); m.lathe([[0.05, -0.455], [0.02, -0.47], [0.012, -0.50]], 10); return this;
  }
  /** Kora m-khebbza (7jer, wra9, s7ab) */
  blob(r: number, mat: readonly [number, number?, number?], M: Matrix4, o: { rough?: number; f?: number; sy?: number; seg?: number; flat?: boolean } = {}) {
    const s = this.k(o.seg ?? 14), k = o.rough ?? 0.25, f = o.f ?? 2.2, e = M.elements, seed = e[12] * 9.1 + e[14] * 5.3 + e[13] * 3.7;
    return this.sheet(s, Math.max(4, Math.round(s * 0.6)), (u, v) => { const a = u * Math.PI * 2, b = (v - 0.5) * Math.PI, c = Math.cos(b), x = Math.sin(a) * c, y = Math.sin(b), z = Math.cos(a) * c, d = r * (1 + k * (fbm(x * f + seed + y * f, z * f + seed) * 2 - 1)); return [x * d, y * d * (o.sy ?? 1), z * d]; }, mat, { at: M, close: true, scale: [6.28 * r, 3.14 * r], ao: (_, v) => 0.55 + 0.45 * st(0.1, 0.6, v) });
  }
  /** Wer9a m-setta b normal m-khtara (dow rtab 3la chejra kamla) */
  card(c: Vector3, t: Vector3, w: Vector3, n: Vector3, mat: readonly [number, number, number], M: Matrix4, ao = 1) {
    const b = this.p.length / 3, N = n.clone().transformDirection(M); for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = c.clone().addScaledVector(t, a).addScaledVector(w, d).applyMatrix4(M); this.p.push(q.x, q.y, q.z); this.n.push(N.x, N.y, N.z); this.uv.push(a * 0.5 + 0.5, d * 0.5 + 0.5); this.a.push(mat[0], mat[1], mat[2], ao); } this.ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  tube(path: readonly V[], r0: number, r1: number, mat: readonly [number, number?, number?], M?: Matrix4, seg = 8) {
    const n = path.length - 1, q = path.map((v) => new Vector3(...v)); return this.sheet(this.k(seg), n, (u, v) => { const i = Math.round(v * n), c = q[i], t = new Vector3().subVectors(q[Math.min(n, i + 1)], q[Math.max(0, i - 1)]).normalize(), s = Math.abs(t.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), b = new Vector3().crossVectors(t, s).normalize(), k = new Vector3().crossVectors(b, t), a = u * Math.PI * 2, r = r0 + (r1 - r0) * v; return [c.x + (b.x * Math.cos(a) + k.x * Math.sin(a)) * r, c.y + (b.y * Math.cos(a) + k.y * Math.sin(a)) * r, c.z + (b.z * Math.cos(a) + k.z * Math.sin(a)) * r]; }, mat, { at: M, close: true, scale: [6.28 * r0, 1] });
  }
  /** Nekhla: jedd3 mayl, jrid mqewwes, 3rajen */
  palm(x: number, z: number, H: number, ry = 0, o: { dates?: boolean; lean?: number } = {}) {
    const y = this.ground(x, z) - 0.01, M = at(x, y, z, { ry }), L = (o.lean ?? 0.16) * H, pt = (t: number): V => [L * t * t, H * t, 0]; this.tube(Array.from({ length: 9 }, (_, i) => pt(i / 8)), 0.036 * (0.5 + H * 0.5), 0.023 * (0.5 + H * 0.5), [X.trunk], M, 9);
    const n = this.lite ? 13 : 19, R = 0.13 + H * 0.36; for (let i = 0; i < n; i++) { const a = i * 2.399963, up = 1.05 - 1.35 * (i / n), l = R * (0.86 + 0.22 * h2(i, x)); this.sheet(4, this.k(9), (u, v) => { const s = (u - 0.5) * 2, w = 0.075 * Math.sin(Math.PI * Math.pow(v * 0.94 + 0.05, 0.62)) * (R / 0.4), out = l * v * (1 - 0.12 * v), yy = l * (up * v - 1.02 * v * v) - Math.abs(s) * w * 0.55; return [L + Math.sin(a) * out + Math.cos(a) * s * w, H + yy, Math.cos(a) * out - Math.sin(a) * s * w]; }, [X.frond, h2(i, 3)], { at: M, scale: [2, l * 34], ao: (_, v) => 0.55 + 0.45 * v }); }
    if (o.dates !== false) for (const g of [0.5, 2.4, 4.2, 5.5]) for (let i = 0; i < (this.lite ? 6 : 10); i++) { const e = i * 2.4, w = 0.026 * (1 - i / 14); this.blob(0.0115, [X.flat, INK.date], M.clone().multiply(at(L + Math.sin(g) * 0.062 + Math.sin(e) * w, H - 0.045 - i * 0.0085, Math.cos(g) * 0.062 + Math.cos(e) * w)), { rough: 0, seg: 6 }); }
    return this;
  }
  /** Chejra: jedd3 + koret dyal wra9 */
  tree(x: number, z: number, s: number, o: { fruit?: number; tone?: number } = {}) {
    const y = this.ground(x, z) - 0.01, M = at(x, y, z, { s, ry: x * 5 }); this.tube([[0, 0, 0], [0.012, 0.10, 0.006], [0.004, 0.20, 0.012], [0.02, 0.30, 0]], 0.034, 0.019, [X.trunk, 1], M, 7); this.tube([[0.004, 0.19, 0.01], [0.07, 0.29, 0.03], [0.11, 0.36, 0.04]], 0.016, 0.009, [X.trunk, 1], M, 5); this.tube([[0.004, 0.17, 0.01], [-0.06, 0.27, -0.02], [-0.10, 0.34, -0.04]], 0.015, 0.009, [X.trunk, 1], M, 5);
    const B: readonly (readonly [number, number, number, number])[] = [[0.02, 0.45, 0, 0.165], [0.14, 0.40, 0.05, 0.115], [-0.13, 0.39, -0.03, 0.12], [0.03, 0.40, 0.13, 0.11], [-0.02, 0.39, -0.14, 0.11], [0.05, 0.56, 0.02, 0.10]]; B.forEach(([a, b, c, r]) => this.blob(r * 0.80, [MAT.leaf, (o.tone ?? 0.5) * 0.4], M.clone().multiply(at(a, b, c)), { rough: 0.30, f: 3.4, sy: 0.86, seg: 8 }));
    const nl = this.lite ? 110 : 230, C = new Vector3(0.01, 0.42, 0); for (let i = 0; i < nl; i++) { const q = B[i % 6], ya = 1 - 2 * ((Math.floor(i / 6) + 0.5) / Math.ceil(nl / 6)), ra = Math.sqrt(1 - ya * ya), an = i * 2.399963 + rnd(i, 1), n = new Vector3(Math.sin(an) * ra, ya * 0.88, Math.cos(an) * ra), c = new Vector3(q[0], q[1], q[2]).addScaledVector(n, q[3] * (0.84 + 0.26 * rnd(i, 2))); if (ya < -0.75) continue; const t = new Vector3(rnd(i, 3) - 0.5, rnd(i, 4) - 0.5, rnd(i, 5) - 0.5).cross(n).normalize(), w = new Vector3().crossVectors(n, t).addScaledVector(n, (rnd(i, 6) - 0.5) * 1.5).normalize(), z = 0.062 * (0.8 + 0.5 * rnd(i, 7)), sh = c.clone().sub(C).normalize(); this.card(c, t.multiplyScalar(z), w.multiplyScalar(z), sh, [X.leaves, o.tone ?? 0.5, rnd(i, 8)], M, 0.55 + 0.45 * st(-0.5, 0.5, sh.y)); }
    if (o.fruit != null) for (let i = 0; i < 12; i++) { const a = i * 2.4, b = B[i % 6]; this.blob(0.015, [X.flat, o.fruit], M.clone().multiply(at(b[0] + Math.sin(a) * b[3] * 0.98, b[1] - 0.02 + Math.cos(i) * 0.05, b[2] + Math.cos(a) * b[3] * 0.98)), { rough: 0, seg: 6 }); } return this;
  }
  rock(x: number, z: number, r: number, tone = 0.5, sy = 0.8, dy = 0) { return this.blob(r, [X.rock, tone], at(x, this.ground(x, z) + r * 0.25 + dy, z, { ry: x * 7 }), { rough: 0.55, f: 1.7, sy, seg: 16 }); }
  /** Khayma b 3moud f l-west, m-7loula l 9eddam */
  tent(x: number, z: number, s: number, ry: number, tone = 0, lit = 1) {
    const M = at(x, this.ground(x, z), z, { ry, s }), w = 0.34, d = 0.24; const roof = (u: number, v: number): V => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2, peak = b > 0 ? 0.27 - 0.045 * b * b : 0.27 - 0.20 * Math.pow(-b, 0.82), sag = 0.05 * Math.sin(Math.abs(a) * Math.PI) * -1; return [a * w * (1 + 0.10 * Math.abs(b)), peak - 0.055 * Math.pow(Math.abs(a), 3) + sag * 0.5 * (1 - Math.abs(b)), b * d * 1.25]; };
    this.sheet(this.k(16), this.k(14), roof, [X.cloth, tone], { at: M, scale: [2.2, 1.6] }); this.sheet(this.k(12), 5, (u, v) => { const a = (u - 0.5) * 2, t = roof(u, 0.0); return [t[0], t[1] * v, -d * 1.25 + 0.012 * Math.sin(a * 24)]; }, [X.cloth, tone, 1], { at: M, scale: [2.2, 0.4] }); for (const e of [0, 1]) this.sheet(this.k(12), 5, (u, v) => { const t = roof(e, u * 0.62); return [t[0] + 0.010 * Math.sin(u * 40), t[1] * v, t[2]]; }, [X.cloth, tone, 1], { at: M, scale: [1.6, 0.6] });
    this.m.down(x, this.ground(x, z), z, ry, s); this.m.use(MAT.wood); for (const a of [-0.2, 0.2]) this.m.in(a, 0, 0, 0, () => this.m.lathe([[0.008, 0], [0.007, 0.30]], 6)); for (const a of [-0.35, 0, 0.35]) this.m.in(a, 0, 0.295, 0, () => this.m.lathe([[0.007, 0], [0.006, a ? 0.185 : 0.232]], 6)); this.m.use(X.cloth, tone, 2).quad([-0.24, 0.006, 0.26], [0.24, 0.006, 0.26], [0.24, 0.006, -0.2], [-0.24, 0.006, -0.2]); if (lit) this.m.use(X.glow, lit).in(0, 0.11, -0.04, 0, () => this.m.ball(0.018, 8)); this.m.up(); if (lit) { const q = new Vector3(0, 0.13, 0.02).applyMatrix4(M); this.lamps.push([q.x, q.y, q.z, lit]); } return this;
  }
  /** Sariya; cut: mherrsa */
  column(x: number, z: number, H: number, r = 0.04, cut = false, tilt = 0) {
    const m = this.m; m.down(x, this.ground(x, z) - 0.01, z, x * 3, 1, tilt); m.use(MAT.stone).box(r * 3, r * 0.7, r * 3); m.lathe([[r * 1.35, r * 0.7], [r * 1.35, r * 1.1], [r, r * 1.4], [r * 0.86, H]], 16, { flute: 0.8 }); if (cut) m.disc(r * 0.86, H, 12); else { m.lathe([[r * 0.9, H], [r * 1.45, H + r * 1.0]], 12); m.in(0, H + r, 0, 0, () => m.box(r * 3.1, r * 0.7, r * 3.1)); } m.up(); return this;
  }
  fallen(x: number, z: number, L: number, r: number, ry: number) { const m = this.m; m.down(x, this.ground(x, z) + r * 0.75, z, ry, 1, Math.PI / 2 - 0.04); m.use(MAT.stone).lathe([[r, -L / 2], [r * 0.88, L / 2]], 14, { flute: 0.8 }).disc(r * 0.88, L / 2, 12); m.up(); return this; }
  lamp(x: number, z: number, e = 1, y = this.ground(x, z)) { const m = this.m; m.down(x, y, z); m.use(MAT.stone).box(0.042, 0.07, 0.042); m.use(X.glow, e).in(0, 0.07, 0, 0, () => m.box(0.026, 0.036, 0.026, { ao: 1 })); m.use(MAT.brass).in(0, 0.106, 0, 0, () => m.hip(0.042, 0.042, 0.026)); m.up(); this.lamps.push([x, y + 0.10, z, e * 0.7]); return this; }
  flowers(n: number, where: (i: number) => P2, tone: number = INK.flower) { for (let i = 0; i < (this.lite ? n / 2 : n); i++) { const [x, z] = where(i), y = this.ground(x, z); this.m.use(X.flat, tone).in(x, y, z, i, () => { this.m.lathe([[0.001, 0.016], [0.013, 0.024]], 5); }); this.m.use(MAT.leaf, 0.8).in(x, y, z, i * 2, () => this.m.lathe([[0.010, 0], [0.002, 0.018]], 4)); } return this; }
  /** Jbel: 9emma f (x, z), r = 9a3 */
  build() {
    const A = this.m.build(), n = A.attributes.position.count, cat = (a: ArrayLike<number>, b: number[]) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }, g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(cat(A.attributes.position.array, this.p), 3)); g.setAttribute("normal", new BufferAttribute(cat(A.attributes.normal.array, this.n), 3)); g.setAttribute("uv", new BufferAttribute(cat(A.attributes.uv.array, this.uv), 2)); g.setAttribute("aM", new BufferAttribute(cat(A.attributes.aM.array, this.a), 4)); g.setIndex([...Array.from(A.index!.array), ...this.ix.map((i) => i + n)]); A.dispose(); return g;
  }
}

/** Shader d l-mawad z-zaydin (masonFrag: extra) */
export const EXTRA_HEAD = /* glsl */ `
vec3 ink(float i) { if (i < 0.5) return vec3(0.80, 0.70, 0.48); if (i < 1.5) return vec3(0.018, 0.016, 0.014); if (i < 2.5) return vec3(0.42, 0.040, 0.030); if (i < 3.5) return vec3(0.72, 0.47, 0.14); if (i < 4.5) return vec3(0.34, 0.120, 0.030); if (i < 5.5) return vec3(0.82, 0.80, 0.74); if (i < 6.5) return vec3(0.020, 0.260, 0.140); if (i < 7.5) return vec3(0.050, 0.085, 0.110); if (i < 8.5) return vec3(0.72, 0.50, 0.16); if (i < 9.5) return vec3(0.075, 0.080, 0.085); return vec3(0.75, 0.42, 0.40); }`;
export const EXTRA = /* glsl */ `
  else if (id < 20.5) { float d = vnoise(vP.xz * 9.0), r = 0.5 + 0.5 * sin(vP.x * 60.0 + vP.z * 26.0 + d * 9.0); col = mix(vec3(0.50, 0.320, 0.150), vec3(0.70, 0.490, 0.260), d * 0.7 + r * 0.16); N = normalize(N + vec3(r - 0.5, 0.0, 0.0) * 0.12); }
  else if (id < 21.5) { float b = vP.y * 26.0 + 2.2 * vnoise(vP.xz * 5.0), s = vnoise(vec2(b, 3.0)), g = vnoise(vP.xz * 38.0 + vP.y * 45.0) * 0.6 + vnoise(vP.zy * 90.0 + vP.x * 60.0) * 0.4; col = mix(mix(vec3(0.330, 0.150, 0.070), vec3(0.56, 0.290, 0.140), s), mix(vec3(0.17, 0.155, 0.130), vec3(0.37, 0.340, 0.285), s), smoothstep(0.35, 0.75, vM.y)); if (vM.y > 1.5) col = mix(vec3(0.050, 0.055, 0.060), vec3(0.120, 0.120, 0.120), s); col *= 0.62 + 0.62 * g; N = normalize(N + (vec3(g, vnoise(vP.yz * 50.0), vnoise(vP.xy * 50.0)) - 0.5) * 0.75); }
  else if (id < 22.5) { float n = vnoise(vP.xz * 7.0) * 0.6 + vnoise(vP.xz * 21.0) * 0.4, f = vnoise(vP.xz * 130.0), r = 0.5 + 0.5 * sin(vP.x * 52.0 + vP.z * 24.0 + n * 9.0), k = smoothstep(0.32, 0.68, vM.y + (n - 0.5) * 0.65); vec3 s = mix(vec3(0.50, 0.325, 0.155), vec3(0.70, 0.495, 0.265), n * 0.75 + r * 0.14); s = mix(s, mix(vec3(0.27, 0.115, 0.050), vec3(0.42, 0.205, 0.095), n), smoothstep(0.3, 0.8, vM.z)); s = mix(s, mix(vec3(0.15, 0.140, 0.120), vec3(0.32, 0.300, 0.260), n), smoothstep(1.3, 1.8, vM.z)); col = mix(s * (0.86 + 0.26 * f), mix(vec3(0.030, 0.082, 0.022), vec3(0.150, 0.215, 0.055), n * 0.55 + f * 0.45), k); N = normalize(N + (vec3(f, vnoise(vP.zx * 117.0), vnoise(vP.zx * 71.0)) - 0.5) * vec3(0.55, 0.0, 0.55) * (0.35 + 0.65 * k)); }
  else if (id < 23.5) { float s = p.x * 9.0, w = smoothstep(0.02, 0.0, abs(fract(s) - 0.5) - 0.34) , f = vnoise(p * 160.0); vec3 A = vM.y < 0.5 ? vec3(0.62, 0.50, 0.33) : vM.y < 1.5 ? vec3(0.045, 0.030, 0.022) : vec3(0.36, 0.055, 0.035), B = vM.y < 0.5 ? vec3(0.23, 0.115, 0.050) : vM.y < 1.5 ? vec3(0.20, 0.120, 0.070) : vec3(0.62, 0.44, 0.20); col = mix(B, A, w) * (0.82 + 0.3 * f); if (vM.z > 1.5) { vec4 z = zellige(p * 16.0); col = mix(vec3(0.33, 0.045, 0.030), vec3(0.62, 0.42, 0.16), smoothstep(0.05, 0.02, z.x)); } }
  else if (id < 24.5) { col = vec3(0.02); e = (vM.z > 0.5 ? vec3(0.95, 0.97, 1.0) : mix(vec3(1.0, 0.55, 0.16), vec3(1.0, 0.76, 0.40), 0.45)) * vM.y * 1.7 * (0.94 + 0.06 * sin(uTime * 3.1 + vO.x * 20.0)); }
  else if (id < 25.5) { col = ink(floor(vM.y + 0.5)) * (0.86 + 0.24 * vnoise(vP.xz * 80.0 + vP.y * 60.0)); spec = 0.2; if (vM.y > 2.5 && vM.y < 3.5) metal = 1.0; }
  else if (id < 26.5) { float n = vnoise(vec2(p.x * 6.0, p.y * 3.0 - uTime * 2.4)); col = vec3(0.0); e = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.72, 0.22), n) * (1.2 + n) * vM.y; }
  else if (id < 27.5) { float t = uTime * 0.7; vec2 q = vP.xz * 15.0; vec2 w = vec2(vnoise(q + vec2(t, 0.0)) - vnoise(q * 1.7 - vec2(t * 0.7, 3.0)), vnoise(q + vec2(5.0, t)) - vnoise(q * 1.6 - vec2(9.0, t * 0.8))); N = normalize(N + vec3(w.x, 0.0, w.y) * 0.55); vec3 R = reflect(-V, N); float crest = smoothstep(vM.y, vM.y + 0.10, vP.y + 0.05 * w.x), fr = pow(1.0 - max(dot(N, V), 0.0), 3.0); col = mix(vec3(0.008, 0.075, 0.095), vec3(0.020, 0.260, 0.250), clamp(vP.y * 2.2 + 0.25, 0.0, 1.0)); float lace = 1.0 - abs(2.0 * vnoise(vP.xz * 26.0 + vP.y * vec2(9.0, 14.0) + t * 0.6) - 1.0), fine_ = 1.0 - abs(2.0 * vnoise(vP.xz * 74.0 + vP.y * vec2(40.0, 26.0) - t) - 1.0); float foam = clamp(crest * smoothstep(0.70, 0.96, lace) * 0.95 + crest * smoothstep(0.80, 0.98, fine_) * 0.55, 0.0, 1.0); float wall = 1.0 - abs(normalize(vN).y); col += vec3(0.02, 0.12, 0.11) * wall * vnoise(vec2(vP.z * 40.0 + vP.x * 9.0, vP.y * 5.0 + t * 1.6)) * step(0.02, vP.y); col = mix(col, vec3(0.85, 0.90, 0.86), foam); e = mix(uFloor, uSky, R.y * 0.5 + 0.5) * (0.10 + 0.80 * fr) * (1.0 - foam); spec = 1.6 * (1.0 - foam); }
  else if (id < 28.5) { vec2 q = p * 2.0 - 1.0; float k = 9.0, sh = 1.0; for (int i = 0; i < 7; i++) { float a = float(i) * 0.898 + vM.z * 6.28, l = 0.30 + 0.62 * fract(float(i) * 0.618 + vM.z); vec2 d = vec2(cos(a), sin(a)), r = vec2(dot(q, d) - l * 0.52, dot(q, vec2(-d.y, d.x))); float f = length(r * vec2(1.0, 2.1)) - 0.36; if (f < 0.0 && f < k) { k = f; sh = 0.72 + 0.10 * float(i - 3) - 0.35 * smoothstep(0.05, 0.0, abs(r.y)); } } if (k > 0.0) discard; col = mix(vec3(0.026, 0.085, 0.022), vec3(0.150, 0.250, 0.055), vM.y * 0.55 + 0.45 * vM.z) * sh * 1.75; e = col * uSunCol * 0.16 * ao; spec = 0.12; }
  else if (id < 29.5) { float m = abs(p.x - 1.0), l = abs(fract(p.y + m * 1.6) - 0.5); if (m > 0.10 && l > 0.36 + 0.10 * (1.0 - m)) discard; col = mix(vec3(0.030, 0.150, 0.040), vec3(0.150, 0.340, 0.085), vM.y * 0.6 + 0.4 * vnoise(vO.xz * 30.0)); if (m < 0.08) col = vec3(0.30, 0.34, 0.12); spec = 0.25; }
  else if (id < 30.5) { vec4 z = zellige(p * 7.0); col = mix(vec3(0.030, 0.110, 0.130), vec3(0.050, 0.200, 0.210), z.y); vec3 R = reflect(-V, N); e = env(R, 0.5) * 0.35 + mix(uFloor, uSky, R.y * 0.5 + 0.5) * 0.7 + vec3(0.9, 0.7, 0.35) * smoothstep(0.03, 0.012, z.x) * 0.25; spec = 2.0; }
  else if (id < 31.5) { float r = vM.y > 0.5 ? vnoise(vec2(p.x * 160.0, p.y * 9.0)) : abs(fract(p.y * 15.0 + 0.25 * sin(p.x * 40.0)) - 0.5) * 2.0; col = mix(vec3(0.105, 0.058, 0.028), vec3(0.330, 0.210, 0.115), r); N = normalize(N + vec3(0.0, r - 0.5, 0.0) * 0.5); }
  else if (id < 32.5) { float n = vnoise(vec2(p.x * 26.0, p.y * 5.0 + uTime * 2.6)) * 0.6 + vnoise(vec2(p.x * 60.0, p.y * 11.0 + uTime * 4.0)) * 0.4; col = mix(vec3(0.10, 0.36, 0.36), vec3(0.90, 0.96, 0.94), smoothstep(0.35, 0.72, n)); e = uSky * 0.16; spec = 0.8; }
  else if (id < 33.5) { col = vec3(0.80, 0.82, 0.82); e = uSky * 0.35; }
  else if (id < 34.5) { float b = smoothstep(0.42, 0.62, vM.y), g = abs(fract(vM.y * 34.0) - 0.5); col = mix(vec3(0.030, 0.052, 0.070) * (0.8 + 0.5 * vnoise(vO.xz * 40.0)), vec3(0.42, 0.45, 0.44) * (0.55 + 0.45 * smoothstep(0.10, 0.22, g)), b * step(vM.z, 0.72)); spec = 0.9; float eye_ = length(vec2((vM.z - 0.27) * 1.1, (vM.y - 0.36) * 0.8)); col = mix(col, vec3(0.55), smoothstep(0.022, 0.018, eye_)); if (eye_ < 0.015) col = vec3(0.004); float mouth = abs(vM.y - 0.42 - 0.10 * vM.z); if (vM.z < 0.26) col *= mix(0.25, 1.0, smoothstep(0.004, 0.012, mouth)); }`;
