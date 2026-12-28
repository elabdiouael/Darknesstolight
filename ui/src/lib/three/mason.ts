// "L-m3allem l-bennay": kay-bni maquette kamla (jidran, 9was, 9ermoud, som3a, chjer...) f GEOMETRIE WA7DA:
//  - kol wejh kay-7mel nemrat l-modda dyalo (aM.x) -> shader wa7ed, draw call wa7ed l l-maquette kamla (tilifoun d3if: hadi hiya l-farq)
//  - uv = nefs we7dat t-toul dyal l-geometrie -> n-n9ouch (zellige, sebka, 9ermoud) nefs l-kobr f ga3 l-blayes
//  - aM.w = dell mebni (AO): l-9a3 dyal l-7it ghame9 chwiya bla 7ta 7sab f l-GPU
import { BufferAttribute, BufferGeometry, DoubleSide, IUniform, Matrix3, Matrix4, ShaderMaterial, ShapeUtils, Vector2, Vector3 } from "three";
import { ARCH, ArchKind } from "@/lib/arches";
import { GLSL, GOLD, P2 } from "./kit";

/** Mawad (nemra = aM.x). a, b: chi parametre l kol modda */
export const MAT = { plaster: 0, tile: 1, zellige: 2, brass: 3, glow: 4, wood: 5, water: 6, leaf: 7, stone: 8, sebka: 9, brick: 10, soil: 11 } as const;
type V3 = readonly [number, number, number];
const a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3();

export class Mason {
  private p: number[] = []; private nn: number[] = []; private uv: number[] = []; private m: number[] = []; private ix: number[] = [];
  private at = new Matrix4(); private nm = new Matrix3(); private stack: Matrix4[] = [];
  private mat: [number, number, number] = [0, 0, 0];
  /** "Blaset": kol sat7 = mustatil f l-atlas (bake.ts). [awwel sommet, akhir sommet] */
  private charts: [number, number][] = []; private deep = 0;
  private chart(f: () => void) { const from = this.p.length / 3; this.deep++; f(); this.deep--; if (!this.deep) this.charts.push([from, this.p.length / 3]); return this; }

  /** Nuskhat: `f` kat-t-bna f kol blassa, walakin f l-atlas kayna merra we7da (nefs t-tsswira, nefs d-dow) */
  private twin = new Map<number, number>();
  again(places: readonly (readonly [x: number, y: number, z: number, ry?: number, s?: number])[], f: () => void) {
    let from = 0, n = 0; places.forEach(([x, y, z, ry, s], i) => { const c0 = this.charts.length; this.down(x, y, z, ry ?? 0, s ?? 1); f(); this.up(); if (!i) { from = c0; n = this.charts.length - c0; } else for (let k = 0; k < n; k++) this.twin.set(c0 + k, from + k); }); return this;
  }

  /** Nuskhat (sommets a0 .. a1): tools/dow.ts ma kay-7seb-hom-ch */
  get copies() { return [...this.twin.keys()].map((k) => this.charts[k]); }

  use(id: number, x = 0, y = 0) { this.mat = [id, x, y]; return this; }
  /** Blassa jdida (nisbiya l li 9belha). Khass `up()` mn ba3d. */
  down(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    this.stack.push(this.at.clone());
    const t = new Matrix4().makeTranslation(x, y, z);
    if (ry) t.multiply(new Matrix4().makeRotationY(ry));
    if (rx) t.multiply(new Matrix4().makeRotationX(rx));
    if (rz) t.multiply(new Matrix4().makeRotationZ(rz));
    if (s !== 1) t.multiply(new Matrix4().makeScale(s, s, s));
    this.at.multiply(t); this.nm.getNormalMatrix(this.at); return this;
  }
  up() { this.at = this.stack.pop() ?? new Matrix4(); this.nm.getNormalMatrix(this.at); return this; }
  in(x: number, y: number, z: number, ry: number, f: () => void, s = 1) { this.down(x, y, z, ry, s); f(); return this.up(); }

  private push(v: V3, nx: number, ny: number, nz: number, u: number, w: number, ao: number) {
    a.set(v[0], v[1], v[2]).applyMatrix4(this.at); this.p.push(a.x, a.y, a.z);
    n.set(nx, ny, nz).applyMatrix3(this.nm).normalize(); this.nn.push(n.x, n.y, n.z);
    this.uv.push(u, w); this.m.push(this.mat[0], this.mat[1], this.mat[2], ao);
    return this.p.length / 3 - 1;
  }
  /** Rba3i: a -> b l-ta7t (iser l imin), c -> d l-fo9. Normale b l-9a3ida (kay-chouf li 9eddamo) */
  quad(q0: V3, q1: V3, q2: V3, q3: V3, uv?: readonly [P2, P2, P2, P2], ao: readonly [number, number] = [1, 1]) {
    b.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]); c.set(q3[0] - q0[0], q3[1] - q0[1], q3[2] - q0[2]);
    const w = b.length(), h = c.length(), k = b.clone().cross(c).normalize(), U = uv ?? [[0, 0], [w, 0], [w, h], [0, h]];
    return this.chart(() => {
      const i = this.push(q0, k.x, k.y, k.z, U[0][0], U[0][1], ao[0]);
      this.push(q1, k.x, k.y, k.z, U[1][0], U[1][1], ao[0]); this.push(q2, k.x, k.y, k.z, U[2][0], U[2][1], ao[1]); this.push(q3, k.x, k.y, k.z, U[3][0], U[3][1], ao[1]);
      this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
    });
  }
  tri(q0: V3, q1: V3, q2: V3, uv: readonly [P2, P2, P2], ao: readonly [number, number, number] = [1, 1, 1]) {
    b.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]); c.set(q2[0] - q0[0], q2[1] - q0[1], q2[2] - q0[2]);
    const k = b.clone().cross(c).normalize();
    return this.chart(() => {
      const i = this.push(q0, k.x, k.y, k.z, uv[0][0], uv[0][1], ao[0]);
      this.push(q1, k.x, k.y, k.z, uv[1][0], uv[1][1], ao[1]); this.push(q2, k.x, k.y, k.z, uv[2][0], uv[2][1], ao[2]); this.ix.push(i, i + 1, i + 2);
    });
  }
  /** Sendou9: 9a3 f y = 0, west f x / z. taper: l-fo9 sghar mn l-ta7t */
  box(w: number, h: number, d: number, o: { taper?: number; top?: boolean; faces?: string; ao?: number } = {}) {
    const x = w / 2, z = d / 2, t = o.taper ?? 1, X = x * t, Z = z * t, f = o.faces ?? "fblr", ao = [o.ao ?? 0.62, 1] as const;
    if (f.includes("f")) this.quad([-x, 0, z], [x, 0, z], [X, h, Z], [-X, h, Z], [[-x, 0], [x, 0], [x, h], [-x, h]], ao);
    if (f.includes("b")) this.quad([x, 0, -z], [-x, 0, -z], [-X, h, -Z], [X, h, -Z], [[-x, 0], [x, 0], [x, h], [-x, h]], ao);
    if (f.includes("r")) this.quad([x, 0, z], [x, 0, -z], [X, h, -Z], [X, h, Z], [[-z, 0], [z, 0], [z, h], [-z, h]], ao);
    if (f.includes("l")) this.quad([-x, 0, -z], [-x, 0, z], [-X, h, Z], [-X, h, -Z], [[-z, 0], [z, 0], [z, h], [-z, h]], ao);
    if (o.top !== false) this.quad([-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z], [[-X, -Z], [X, -Z], [X, Z], [-X, Z]]);
    return this;
  }
  /** S9ef m-nchour (4 wjouh): uv.y = l-hbout, uv.x = 3erd -> l-9ermoud. ridge: toul l-9emma 3la x */
  hip(w: number, d: number, h: number, ridge = 0) {
    const x = w / 2, z = d / 2, r = ridge / 2, sf = Math.hypot(z, h), ss = Math.hypot(x - r, h);
    this.quad([-x, 0, z], [x, 0, z], [r, h, 0], [-r, h, 0], [[-x, 0], [x, 0], [r, sf], [-r, sf]]);
    this.quad([x, 0, -z], [-x, 0, -z], [-r, h, 0], [r, h, 0], [[-x, 0], [x, 0], [r, sf], [-r, sf]]);
    this.tri([x, 0, z], [x, 0, -z], [r, h, 0], [[-z, 0], [z, 0], [0, ss]]);
    this.tri([-x, 0, -z], [-x, 0, z], [-r, h, 0], [[-z, 0], [z, 0], [0, ss]]);
    return this;
  }
  /** Mejmou3a dyal n9at [r, y] kay-dour 3la y */
  lathe(profile: readonly P2[], seg = 16, o: { from?: number; to?: number; ao?: number; flute?: number } = {}) {
    const from = o.from ?? 0, to = o.to ?? Math.PI * 2; let run = 0;
    // Dayra kbira: 4 blaset (atlas), bach l-3erd dyalha ma y-khsserch d-di99a d kolchi
    if (!(seg % 4) && (to - from) * Math.max(...profile.map((q) => q[0])) > 3) { for (let k = 0; k < 4; k++) this.lathe(profile, seg / 4, { ...o, from: from + ((to - from) * k) / 4, to: from + ((to - from) * (k + 1)) / 4 }); return this; }
    return this.chart(() => { for (let j = 0; j < profile.length - 1; j++) {
      const [r0, y0] = profile[j], [r1, y1] = profile[j + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1e-6, nr = (y1 - y0) / l, ny = -(r1 - r0) / l, base = this.p.length / 3;
      for (let i = 0; i <= seg; i++) {
        const t = from + ((to - from) * i) / seg, s = Math.sin(t), k = Math.cos(t), fl = o.flute ? 1 + 0.07 * (i % 2) * o.flute : 1;
        this.push([r0 * s * fl, y0, r0 * k * fl], s * nr, ny, k * nr, t * Math.max(r0, r1), run, o.ao ?? 1); this.push([r1 * s * fl, y1, r1 * k * fl], s * nr, ny, k * nr, t * Math.max(r0, r1), run + l, 1);
      }
      for (let i = 0; i < seg; i++) { const q = base + i * 2; this.ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      run += l;
    } });
  }
  /** 9orss: uv = (x, z) -> n-n9ch ma kay-t-3awwejch */
  disc(r: number, y: number, seg = 32) {
    return this.chart(() => {
      const i0 = this.push([0, y, 0], 0, 1, 0, 0, 0, 1);
      for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, x = Math.sin(t) * r, z = Math.cos(t) * r; this.push([x, y, z], 0, 1, 0, x, z, 1); if (i) this.ix.push(i0, i0 + i, i0 + i + 1); }
    });
  }
  /** Qobba (nos kora) */
  dome(r: number, h: number, seg = 16, rings = 6, flute = 0) { return this.lathe(Array.from({ length: rings + 1 }, (_, i) => { const t = (i / rings) * (Math.PI / 2); return [r * Math.cos(t), h * Math.sin(t)] as const; }), seg, { flute }); }
  ball(r: number, seg = 10) { return this.lathe(Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * Math.PI - Math.PI / 2; return [r * Math.cos(t), r + r * Math.sin(t)] as const; }), seg); }
  /** Mouj l-9was: moustawa (x, y) m-9tou3, z = 0, uv = (x, y) */
  plate(outline: readonly P2[], holes: readonly (readonly P2[])[] = [], z = 0, ao: (y: number) => number = () => 1) {
    const o = outline.map(([x, y]) => new Vector2(x, y)), hs = holes.map((q) => q.map(([x, y]) => new Vector2(x, y)));
    if (ShapeUtils.isClockWise(o)) o.reverse();
    hs.forEach((q) => { if (!ShapeUtils.isClockWise(q)) q.reverse(); });
    const all = [...o, ...hs.flat()], base = this.p.length / 3;
    return this.chart(() => { all.forEach((v) => this.push([v.x, v.y, z], 0, 0, 1, v.x, v.y, ao(v.y))); ShapeUtils.triangulateShape(o, hs).forEach((t) => this.ix.push(base + t[0], base + t[1], base + t[2])); });
  }
  /** Jidar dakhlani dyal t-te9ba: mn z0 (barra) l z1 (dakhel) */
  reveal(path: readonly P2[], z0: number, z1: number) {
    let run = 0;
    return this.chart(() => { for (let i = 0; i < path.length - 1; i++) {
      const [x0, y0] = path[i], [x1, y1] = path[i + 1], l = Math.hypot(x1 - x0, y1 - y0), d = Math.abs(z1 - z0);
      if (l < 1e-6) continue;
      this.quad([x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [[run, 0], [run, d], [run + l, d], [run + l, 0]], [0.85, 0.85]); run += l;
    } });
  }
  /** 7it b 9was. arches: { x (west), w, h, y? }. Kol 9ews: 7afa, 3om9, w lou7a m-dwiya f l-9a3 (glow, a = nemra). */
  arcade(w: number, h: number, arches: { x: number; w: number; h: number; y?: number; lit?: number; /** false: te9ba bla lou7a mora-ha (chi mesh akhor kay-t-7ett temma) */ back?: boolean }[], o: { kind?: ArchKind; deep?: number; wall?: [number, number?, number?]; every?: number; back?: boolean; sill?: boolean } = {}) {
    const deep = o.deep ?? 0.05, wall = o.wall ?? [MAT.plaster], holes = arches.map((q) => archPts(o.kind ?? "horseshoe", q.w, q.h, o.every ?? 4).map(([x, y]) => [x + q.x, y + (q.y ?? 0)] as P2));
    this.use(wall[0], wall[1], wall[2]).plate([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], holes.map((q) => q.map(([x, y]) => [x, Math.max(y, 1e-4)] as P2)), 0, (y) => 0.62 + 0.38 * Math.min(1, y / (h * 0.6)));
    holes.forEach((q, i) => {
      this.use(wall[0], wall[1], wall[2]).reveal([...q].reverse(), 0, -deep);
      if (o.back !== false && arches[i].back !== false) this.use(MAT.glow, arches[i].lit ?? 7).plate(q, [], -deep);
    });
    return this;
  }
  /** Chrarif (merlons) m-derrjin 3la khett */
  merlons(w: number, k: number, count = Math.max(1, Math.round(w / (k * 1.5)))) {
    const s = w / count;
    for (let i = 0; i < count; i++) this.in(-w / 2 + s * (i + 0.5), 0, 0, 0, () => { this.box(k, k * 0.5, k * 0.55, { top: false, ao: 0.9 }); this.in(0, k * 0.5, 0, 0, () => this.box(k * 0.62, k * 0.35, k * 0.5, { ao: 1 })); });
    return this;
  }
  /** Najma d tmenya m-hezza (khessa, sellem...) */
  star(r: number, h: number, inner = 0.765) {
    const q = Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2, R = i % 2 ? r * inner : r; return [Math.sin(t) * R, Math.cos(t) * R] as P2; });
    for (let i = 0; i < 16; i++) { const [x0, z0] = q[i], [x1, z1] = q[(i + 1) % 16]; this.quad([x0, 0, z0], [x1, 0, z1], [x1, h, z1], [x0, h, z0], undefined, [0.6, 1]); this.tri([0, h, 0], [x0, h, z0], [x1, h, z1], [[0, 0], [x0, z0], [x1, z1]]); }
    return this;
  }
  get size() { return this.ix.length / 3; }
  build() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(this.nn), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2)); g.setAttribute("aM", new BufferAttribute(new Float32Array(this.m), 4)); g.setIndex(this.ix);
    return g;
  }
  /** L-9rab mn l-3in kay-t-rsem l-lewwel (z kbir): li mora-h l-GPU ma kay-7esbou-ch */
  sortFront(far: (x: number, y: number, z: number) => number = (_, __, z) => z) {
    const { p, ix } = this, n = ix.length / 3, key = new Float32Array(n), order = Array.from({ length: n }, (_, i) => i); for (let i = 0; i < n; i++) { let k = 0; for (let j = 0; j < 3; j++) { const v = ix[i * 3 + j] * 3; k += far(p[v], p[v + 1], p[v + 2]); } key[i] = k; }
    order.sort((x, y) => key[y] - key[x]); this.ix = order.flatMap((i) => [ix[i * 3], ix[i * 3 + 1], ix[i * 3 + 2]]); return this;
  }
  /** Atlas: kol sat7 kay-akhod mustatil b nefs l-kobr nisbi. weight: ch7al dyal d-di99a (l-mora = 9lil). Kay-rejje3 uv jdad (aB) w mustatilat bach n-tebkho-hom */
  atlas(size: number, skip: (id: number) => boolean, weight: (n: V3, at: V3) => number) {
    // Kolchi m-dewwer (1e-3): nefs t-tertib f ga3 l-m3alejat (tsswirt d-dow m7souba 9bel)
    const PAD = 2, near = (v: number) => Math.round(v * 1000) / 1000, list = this.charts.flatMap(([a0, a1], me) => {
      const id = this.m[a0 * 4]; if (skip(id) || this.twin.has(me)) return []; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; const at: [number, number, number] = [0, 0, 0], nn: [number, number, number] = [0, 0, 0];
      for (let i = a0; i < a1; i++) { u0 = Math.min(u0, this.uv[i * 2]); u1 = Math.max(u1, this.uv[i * 2]); v0 = Math.min(v0, this.uv[i * 2 + 1]); v1 = Math.max(v1, this.uv[i * 2 + 1]); for (let k = 0; k < 3; k++) { at[k] += this.p[i * 3 + k] / (a1 - a0); nn[k] += this.nn[i * 3 + k] / (a1 - a0); } }
      return [{ me, a0, a1, u0, v0, du: Math.max(0.001, near(u1 - u0)), dv: Math.max(0.001, near(v1 - v0)), k: weight([near(nn[0]), near(nn[1]), near(nn[2])], [near(at[0]), near(at[1]), near(at[2])]), x: 0, y: 0, w: 0, h: 0 }];
    });
    const pack = (d: number) => { list.forEach((c) => { c.w = Math.ceil(c.du * d * c.k) + PAD * 2; c.h = Math.ceil(c.dv * d * c.k) + PAD * 2; }); list.sort((p, q) => q.h - p.h); let x = 0, y = 0, row = 0; for (const c of list) { if (c.w > size) return false; if (x + c.w > size) { x = 0; y += row; row = 0; } c.x = x; c.y = y; x += c.w; row = Math.max(row, c.h); if (y + row > size) return false; } return true; };
    let lo = 10, hi = 900; for (let i = 0; i < 14; i++) { const d = (lo + hi) / 2; if (pack(d)) lo = d; else hi = d; } pack(lo);
    const aB = new Float32Array((this.p.length / 3) * 2), pos: number[] = [], uv: number[] = [], m: number[] = [], ix: number[] = [];
    list.forEach((c, i) => {
      const su = (c.w - PAD * 2) / Math.max(1e-6, c.du), sv = (c.h - PAD * 2) / Math.max(1e-6, c.dv); for (let k = c.a0; k < c.a1; k++) { aB[k * 2] = (c.x + PAD + (this.uv[k * 2] - c.u0) * su) / size; aB[k * 2 + 1] = (c.y + PAD + (this.uv[k * 2 + 1] - c.v0) * sv) / size; }
      ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).forEach(([a_, b_]) => { pos.push(((c.x + a_ * c.w) / size) * 2 - 1, ((c.y + b_ * c.h) / size) * 2 - 1, 0); uv.push(c.u0 + (a_ * c.w - PAD) / su, c.v0 + (b_ * c.h - PAD) / sv); m.push(...this.m.slice(c.a0 * 4, c.a0 * 4 + 4)); }); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    this.twin.forEach((src, me) => { const [a0, a1] = this.charts[me], [b0] = this.charts[src]; for (let k = 0; k < a1 - a0; k++) { aB[(a0 + k) * 2] = aB[(b0 + k) * 2]; aB[(a0 + k) * 2 + 1] = aB[(b0 + k) * 2 + 1]; } });
    const rects = new BufferGeometry(); rects.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); rects.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); rects.setAttribute("aM", new BufferAttribute(new Float32Array(m), 4)); rects.setIndex(ix);
    return { aB: new BufferAttribute(aB, 2), rects, density: lo };
  }
}

/** 9ews mn lib/arches (y l-fo9, 9a3 f 0, west f x = 0). every: ch7al n-n9so mn n9at */
export const archPts = (kind: ArchKind, w: number, h: number, every = 1): P2[] => {
  const pts = ARCH[kind].pts, mid = pts.findIndex(([x]) => x >= 0.5);
  return pts.filter((_, i) => i === 0 || i === 1 || i === mid || i >= pts.length - 2 || i % every === 0).map(([x, y]) => [(x - 0.5) * w, (1 - y) * h] as P2);
};

/* ---------- Shader dyal l-maquette ---------- */
export const MASON_VERT = /* glsl */ `
attribute vec4 aM; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM;
void main() { vM = aM; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;

/** Dell + dow: n-nhar (uSun), s-sma (uSky), w l-merjou3 mn l-ard (uFloor). Kay-t-sta3mel f ga3 l-shaders dyal l-maquette */
export const SUNLIGHT = /* glsl */ `
uniform vec3 uSun, uSunCol, uSky, uFloor; uniform sampler2D uShade; uniform mat4 uShadeM; uniform vec2 uShadeK; uniform float uScale; // uShadeK: x = texel, y = 0 -> bla dell
float shaded(vec3 p, vec3 N) {
  if (uShadeK.y < 0.5) return 1.0;
  vec4 q = uShadeM * vec4(p + N * uScale * 0.007, 1.0); vec3 s = q.xyz * 0.5 + 0.5; if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float z = s.z - 0.0012 - 0.003 * (1.0 - max(dot(N, uSun), 0.0)), r = 0.0;
#ifdef FINE
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) r += step(z, texture2D(uShade, s.xy + vec2(float(i), float(j)) * uShadeK.x * 0.9).r);
  return r / 9.0;
#else
  vec2 t = s.xy / uShadeK.x - 0.5, f = fract(t), o = (floor(t) + 0.5) * uShadeK.x;
  r = mix(mix(step(z, texture2D(uShade, o).r), step(z, texture2D(uShade, o + vec2(uShadeK.x, 0.0)).r), f.x), mix(step(z, texture2D(uShade, o + vec2(0.0, uShadeK.x)).r), step(z, texture2D(uShade, o + uShadeK.xx).r), f.x), f.y);
  return r;
#endif
}
vec3 daylight(vec3 N, float sh, float ao) { return uSunCol * max(dot(N, uSun), 0.0) * sh + mix(uFloor, uSky, N.y * 0.5 + 0.5) * ao; }`;

/** uLit[i]: ch7al m-dwiya kol 9ews (glow, a = i). uLamp: 9nadel (xyz, 9owwa) f l-monde. extra: chi modda zayda (id >= 20) */
export const masonFrag = (o: { lamps?: number; extra?: string; head?: string; pre?: string; post?: string; /** ghir l-lewn d l-modda (bake.ts), bla dow */ bake?: boolean } = {}) => /* glsl */ `
${GLSL}
${SUNLIGHT}
varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM;
uniform float uTime, uNight, uLit[16]; uniform vec3 uPlaster, uPlasterB;
${o.lamps ? `uniform vec4 uLamp[${o.lamps}];` : ""}
${o.head ?? ""}
void main() {
  ${o.pre ?? ""}
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N;
  float id = floor(vM.x + 0.5), ao = vM.w; vec2 p = vUv; vec3 col, e = vec3(0.0); float spec = 0.0, metal = 0.0;
  float aa = clamp((fwidth(p.x) + fwidth(p.y)), 1e-5, 1.0);
  if (id < 0.5) {                                              // tadelakt
    float g = vnoise(p * 34.0) * 0.6 + vnoise(p * 90.0) * 0.4; col = mix(uPlaster, uPlasterB, vM.y) * (0.90 + 0.16 * g); spec = 0.05;
  } else if (id < 1.5) {                                       // 9ermoud khder
    float s = 26.0, x = fract(p.x * s) - 0.5, y = fract(p.y * s * 0.62), fade = smoothstep(0.75, 0.25, aa * s), r = hash21(floor(vec2(p.x * s, p.y * s * 0.62)) + 7.0);
    float round_ = 1.0 - 4.0 * x * x; col = mix(vec3(0.012, 0.155, 0.100), vec3(0.030, 0.335, 0.205), mix(0.5, r, fade)) * mix(0.85, (0.35 + 0.85 * round_) * (0.62 + 0.5 * y), fade);
    N = normalize(N + vec3(x * 1.3 * fade, 0.0, 0.0)); spec = 0.55 * mix(0.4, round_, fade);
  } else if (id < 2.5) {                                       // zellige
    float s = vM.y > 0.0 ? vM.y : 11.0; vec4 z = zellige(p * s); float w = aa * s, line = (1.0 - smoothstep(0.022, 0.022 + w * 1.4, z.x)) * smoothstep(1.1, 0.35, w), r = hash21(z.zw + 1.7);
    vec3 A = vM.z > 0.5 ? vec3(0.66, 0.56, 0.36) : vec3(0.014, 0.170, 0.115), B = vM.z > 0.5 ? vec3(0.020, 0.260, 0.170) : vec3(0.030, 0.300, 0.200);
    col = mix(A, B, z.y) * (0.72 + 0.5 * r) * (vM.z < -0.5 ? 0.62 : 1.0); col = mix(col, vec3(0.80, 0.58, 0.26), line * 0.85); spec = 0.45; N = normalize(N + (vec3(r, fract(r * 9.0), fract(r * 23.0)) - 0.5) * 0.07);
  } else if (id < 3.5) { metal = 1.0; col = vec3(0.0);         // n7as
  } else if (id < 4.5) {                                       // dakhel l-9was: d-dow
    float on = uLit[int(vM.y + 0.5)]; col = vec3(0.020, 0.030, 0.020); e = mix(vec3(1.0, 0.50, 0.13), vec3(1.0, 0.66, 0.28), clamp(on - 1.0, 0.0, 1.0)) * on * (0.72 + 0.75 * exp(-p.y * 9.0)) * (0.92 + 0.08 * sin(uTime * 2.3 + vM.y * 4.0));
  } else if (id < 5.5) {                                       // khcheb
    float g = vnoise(vec2(p.x * 60.0, p.y * 9.0)), k = smoothstep(0.06, 0.0, abs(fract(p.x * 12.0) - 0.5) - 0.44); col = mix(vec3(0.150, 0.072, 0.026), vec3(0.270, 0.140, 0.052), g) * (1.0 - 0.5 * k); spec = 0.12;
  } else if (id < 6.5) {                                       // ma
    float t = uTime * 0.9; vec2 q = p * 26.0; vec2 w = vec2(vnoise(q + vec2(t, 0.0)) - vnoise(q - vec2(t * 0.7, 3.0)), vnoise(q + vec2(5.0, t)) - vnoise(q - vec2(9.0, t * 0.8)));
    N = normalize(N + vec3(w.x, 0.0, w.y) * 0.34); vec3 R = reflect(-V, N); col = vec3(0.010, 0.130, 0.105); e = mix(uFloor, uSky, R.y * 0.5 + 0.5) * (0.35 + 0.65 * pow(1.0 - max(dot(N, V), 0.0), 3.0)) * 0.8; spec = 1.5;
  } else if (id < 7.5) {                                       // nabat
    float g = vnoise(vO.xy * 44.0 + vO.z * vec2(31.0, 17.0)), h = vnoise(vO.xz * 70.0 + vO.y * 55.0); col = mix(vec3(0.016, 0.120, 0.050), vec3(0.085, 0.300, 0.105), g * 0.5 + h * 0.5) * (0.75 + 0.4 * vM.y); N = normalize(N + (vec3(g, h, fract(g * 7.0)) - 0.5) * 0.9);
  } else if (id < 8.5) {                                       // rkham
    float v = vnoise(p * 9.0 + 3.0 * vnoise(p * 4.0)); col = mix(vec3(0.50, 0.44, 0.31), vec3(0.66, 0.58, 0.42), v) * (0.9 + 0.1 * vM.y); spec = 0.3;
  } else if (id < 9.5) {                                       // sebka (gebs m-n9ouch: chebka d m3ayyenat)
    float s = vM.y > 0.0 ? vM.y : 9.0; vec2 q = p * s; q.y *= 0.72; vec2 d = vec2(q.x + q.y, q.x - q.y), f = abs(fract(d) - 0.5); float w = aa * s, m = min(f.x, f.y), cusp = length(fract(d) - 0.5) - 0.30;
    float net = 1.0 - smoothstep(0.075, 0.075 + w * 1.5, m), leaf_ = 1.0 - smoothstep(0.0, w * 1.5 + 0.02, abs(cusp)); float up_ = max(net, leaf_ * 0.8), fade = smoothstep(1.0, 0.3, w);
    col = mix(uPlasterB * 0.55, uPlaster * 1.05, mix(0.6, up_, fade)); ao *= mix(0.8, 0.45 + 0.55 * up_, fade); if (vM.z > 0.5) col = mix(vec3(0.016, 0.200, 0.135), col, mix(0.5, up_, fade));
  } else if (id < 10.5) {                                      // beni m-zewwe9 (tabiya)
    float s = 20.0; vec2 q = p * s; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = abs(fract(q) - 0.5); float j = smoothstep(0.42, 0.48, max(f.x, f.y)) * smoothstep(0.9, 0.3, aa * s); col = mix(uPlasterB, uPlaster, hash21(floor(q))) * (1.0 - 0.35 * j);
  } else if (id < 11.5) { float g = vnoise(p * 40.0); col = mix(vec3(0.085, 0.052, 0.022), vec3(0.150, 0.092, 0.042), g); }
  ${o.extra ?? ""}
  ${o.bake ? "gl_FragColor = vec4(sqrt(clamp(col, 0.0, 1.0)), clamp(spec, 0.0, 1.0)); return;" : ""}
  float sh = shaded(vP, N); vec3 L = daylight(N, sh, ao);
  if (metal > 0.5) { vec3 R = reflect(-V, N); R.x = min(R.x, 0.62); col = env(R, 0.35 + 0.4 * uNight) * BRASS * (0.55 + 0.5 * (L.g)) + ${GOLD} * uSunCol * sh * pow(max(dot(N, normalize(uSun + V)), 0.0), 28.0) * 0.9; }
  else { vec3 H = normalize(uSun + V); col = col * L + uSunCol * sh * spec * pow(max(dot(N, H), 0.0), 34.0) * 0.6; }
  ${o.lamps ? `for (int i = 0; i < ${o.lamps}; i++) { vec3 d = uLamp[i].xyz - vP; float r = length(d) / uScale; col += ${GOLD} * uLamp[i].w * (0.30 + 0.70 * max(dot(N, d / (r * uScale)), 0.0)) * (metal > 0.5 ? 0.5 : 0.62) / (1.0 + r * r * 26.0) * ao; }` : ""}
  ${o.post ?? ""}
  gl_FragColor = vec4(ton(col + e) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

/** L-modda dyal l-maquette. FINE: dell rtab (9 n9at), l l-jihaz l-9wi */
export const masonMaterial = (uniforms: Record<string, IUniform>, o: { fine: boolean; lamps?: number; extra?: string; head?: string; pre?: string; post?: string; vert?: string }) =>
  new ShaderMaterial({ vertexShader: o.vert ?? MASON_VERT, fragmentShader: masonFrag(o), uniforms, defines: o.fine ? { FINE: "" } : {}, side: DoubleSide });
