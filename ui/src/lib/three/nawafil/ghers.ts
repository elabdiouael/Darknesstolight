// "L-ghers" l-7a9i9i d Nawafil: 8 nabtat m-sawbin b7al f t-tabi3a (jedd3 b l-9echra, ghsan, wra9 b 3rou9hom, nwar w ghella), l-7chich d l-7iyad,
// w l-jehnnamiya li kat-tla3 m3a d-dar. Kolchi f GEOMETRIE WA7DA + tsswira wa7da (public/nawafil/plants.webp: couleur | masque) = 1 draw call.
//  - Kol wer9a 3endha l-assl dyalha (aC) w we9t f-ach kat-kherj (aQ.y): n-nebta kat-kber ghosn b ghosn, mn b3d n-nwar w l-ghella
//  - D-dow kay-douz mn l-wra9 (translucence), l-7afat b MSAA (alpha-to-coverage) -> bla tertib, 7ta f tilifoun d3if
import { BufferAttribute, BufferGeometry, CustomBlending, DataTexture, DoubleSide, IUniform, LinearFilter, LinearMipmapLinearFilter, MaxEquation, AddEquation, OneFactor, RGBAFormat, ShaderMaterial, Vector3, ZeroFactor } from "three";
import { GLSL } from "../kit";
import { SUNLIGHT } from "../mason";
import { PLANT_ORDER } from "./faces";

/** Khanat d t-tsswira (px f 1024): x, y, w, h */
const CELL = { yasmin: [0, 0, 256, 256], zitoun: [256, 0, 256, 256], outroj: [512, 0, 256, 256], sarw: [768, 0, 256, 256], jrida: [0, 256, 512, 256], wer9a: [512, 256, 256, 256], nwar: [768, 256, 256, 256], disk: [0, 512, 256, 256], chems: [256, 512, 128, 256], wardi: [384, 512, 128, 256], tbeq: [512, 512, 256, 256], senbla: [768, 512, 128, 256], tben: [896, 512, 128, 256], jedd3: [0, 768, 256, 256], nkhel: [256, 768, 256, 256], rbi3: [512, 768, 256, 256], jehnnam: [768, 768, 256, 256] } as const;
type Cell = keyof typeof CELL;
/** Anwa3 bla tsswira (aQ.w >= 2): 2 utrujja, 3 zitouna, 4 tmer, 5 ma, 6 7jer, 7 ghosn khder, 8 trab, 9 zrar */
const KIND = { utrujja: 2, zitouna: 3, tmer: 4, ma: 5, hjer: 6, sa9: 7, trab: 8, zer: 9 } as const;
type V = readonly [number, number, number];
const v3 = (p: V) => new Vector3(p[0], p[1], p[2]);

/** Jnan-dar: kay-jme3 les sommets */
class Herb {
  p: number[] = []; n: number[] = []; uv: number[] = []; c: number[] = []; q: number[] = []; id: number[] = []; ix: number[] = []; plant = 0; private s = 7;
  /** 3achwa2i tabet: nefs l-ghers f kol jihaz */
  r(a = 0, b = 1) { this.s = (this.s * 16807) % 2147483647; return a + (b - a) * (this.s / 2147483647); }
  private at(x: Vector3, n: Vector3, u: number, v: number, c: Vector3, ao: number, birth: number, flex: number, kind: number) { this.p.push(x.x, x.y, x.z); this.n.push(n.x, n.y, n.z); this.uv.push(u, v); this.c.push(c.x, c.y, c.z); this.q.push(ao, birth, flex, kind); this.id.push(this.plant); return this.id.length - 1; }
  /** Wer9a / ghosn m-ssettha: mn l-assl `o`, 3la jihet `up`, wejh-ha `face`. bend: ch7al kat-t7na. puff: normale mn l-west d n-nebta (dow rtab) */
  leaf(cell: Cell, o: Vector3, up: Vector3, face: Vector3, w: number, h: number, k: { birth?: number; bend?: number; ao?: number; flex?: number; seg?: number; puff?: Vector3; along?: boolean; fold?: number; mid?: boolean } = {}) {
    const [cx, cy, cw, ch] = CELL[cell], e = 3, U0 = (cx + e) / 1024, U1 = (cx + cw - e) / 1024, V0 = 1 - (cy + ch - e) / 1024, V1 = 1 - (cy + e) / 1024, seg = k.seg ?? 1, t = up.clone().normalize(), side = t.clone().cross(face).normalize(), cols = k.fold ? 3 : 2, pos = o.clone(), dir = t.clone(); let base = -1;
    if (k.mid) pos.addScaledVector(t, -h / 2);
    for (let j = 0; j <= seg; j++) {
      const v = j / seg, nn = side.clone().cross(dir).normalize();
      for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1), x = pos.clone().addScaledVector(side, (u - 0.5) * w).addScaledVector(nn, k.fold ? Math.abs(u - 0.5) * 2 * k.fold * w : 0), m = k.puff ? x.clone().sub(k.puff).normalize().multiplyScalar(0.75).addScaledVector(nn, 0.45 * Math.sign(nn.dot(x.clone().sub(k.puff)) || 1)).normalize() : nn;
        const a = this.at(x, m, k.along ? U0 + (U1 - U0) * v : U0 + (U1 - U0) * u, k.along ? V0 + (V1 - V0) * u : V0 + (V1 - V0) * v, o, (k.ao ?? 1) * (0.86 + 0.14 * v), k.birth ?? 0, (k.flex ?? 1) * (0.25 + v), 1); if (base < 0) base = a;
      }
      pos.addScaledVector(dir, h / seg); if (k.bend) dir.applyAxisAngle(side, -k.bend / seg);
    }
    for (let j = 0; j < seg; j++) for (let i = 0; i < cols - 1; i++) { const a = base + j * cols + i; this.ix.push(a, a + 1, a + cols + 1, a, a + cols + 1, a + cols); }
    return this;
  }
  /** Jedd3 / ghosn m-dewwer 3la n9at. cell: l-9echra, wla kind */
  tube(pts: readonly V[], r0: number, r1: number, o: { cell?: Cell; kind?: number; seg?: number; birth?: number; rep?: number; ao?: number; gnarl?: number; /** kay-t-zad 7al9a b 7al9a (jehnnamiya) */ creep?: boolean } = {}) {
    const P = pts.map(v3), seg = o.seg ?? 7, n = P.length - 1, first = P[0], cell = CELL[o.cell ?? "jedd3"], rep = o.rep ?? 1, base = this.id.length;
    for (let j = 0; j <= n; j++) {
      const d = P[Math.min(n, j + 1)].clone().sub(P[Math.max(0, j - 1)]).normalize(), a = new Vector3(Math.abs(d.x) > 0.9 ? 0 : 1, 0, Math.abs(d.x) > 0.9 ? 1 : 0).cross(d).normalize(), b = d.clone().cross(a), t = j / n;
      for (let i = 0; i <= seg; i++) { const g = (i / seg) * Math.PI * 2, rr = (r0 + (r1 - r0) * t) * (1 + (o.gnarl ?? 0) * Math.sin(g * 3 + t * 7)), m = a.clone().multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g)), v = (t * rep) % 1.0001; this.at(P[j].clone().addScaledVector(m, rr), m, (cell[0] + 6 + (cell[2] - 12) * (i / seg)) / 1024, 1 - (cell[1] + 6 + (cell[3] - 12) * (rep > 1 ? Math.abs(((v + 1) % 2) - 1) : t)) / 1024, o.creep ? P[j] : first, (o.ao ?? 1) * (0.7 + 0.3 * Math.min(1, t * 3)), o.creep ? 0.80 * t : o.birth ?? 0, 0, o.kind ?? 1); }
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i; this.ix.push(a, a + 1, a + seg + 2, a, a + seg + 2, a + seg + 1); }
    return this;
  }
  /** Ghella (kora m-tewwla) b kind. lump: chkel ma mettaswi-ch */
  fruit(o: V, rx: number, ry: number, kind: number, birth: number, seg = 8, ring = 6, tip = 0) {
    const O = v3(o), base = this.id.length, top = O.clone().add(new Vector3(0, ry, 0));
    for (let j = 0; j <= ring; j++) for (let i = 0; i <= seg; i++) { const a = (j / ring) * Math.PI, g = (i / seg) * Math.PI * 2, y = Math.cos(a), s = Math.sin(a) * (y < 0 && tip ? 1 - tip * y * y : 1), m = new Vector3(Math.sin(g) * s, y * rx / ry, Math.cos(g) * s).normalize(); this.at(new Vector3(O.x + Math.sin(g) * s * rx, O.y + y * ry * (y < -0.8 && tip ? 1.12 : 1), O.z + Math.cos(g) * s * rx), m, i / seg, j / ring, top, 0.8 + 0.2 * (y * 0.5 + 0.5), birth, 0.15, kind); }
    for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i; this.ix.push(a, a + seg + 1, a + seg + 2, a, a + seg + 2, a + 1); }
    return this;
  }
  /** 9orss m-ssette7 (ma, trab) */
  pool(y: number, r: number, kind: number, seg = 18) { const O = new Vector3(0, y, 0), U = new Vector3(0, 1, 0), c = this.at(O, U, 0.5, 0.5, O, 1, -1, 0, kind); for (let i = 0; i <= seg; i++) { const g = (i / seg) * Math.PI * 2; this.at(new Vector3(Math.sin(g) * r, y, Math.cos(g) * r), U, 0.5 + Math.sin(g) * 0.5, 0.5 + Math.cos(g) * 0.5, O, 1, -1, 0, kind); if (i) this.ix.push(c, c + i, c + i + 1); } return this; }
}
const sph = (yaw: number, up: number) => new Vector3(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)), TAU = Math.PI * 2, GA = 2.399963;
/** Taj d chejra: ghsan sghar m-ferr9in f jwan3 dyal kourat, kol wa7ed khariij mn l-west */
const crown = (h: Herb, cell: Cell, balls: readonly [number, number, number, number][], n: number, size: number, droop: number, last: number) => {
  const all = balls.reduce((s, b) => s + b[3] * b[3], 0), mid = new Vector3(0, balls.reduce((s, b) => s + b[1], 0) / balls.length - 0.12, 0);
  balls.forEach(([x, y, z, r]) => { const k = Math.round((n * r * r) / all); for (let i = 0; i < k; i++) { const e = 1 - 1.55 * ((i + 0.5) / k), g = i * GA + x * 9, s = Math.sqrt(Math.max(0, 1 - e * e)), d = new Vector3(Math.sin(g) * s, e, Math.cos(g) * s), deep = h.r(0.25, 0.72), o = new Vector3(x, y, z).addScaledVector(d, r * deep), up = d.clone().add(new Vector3(h.r(-0.35, 0.35), 0.38 - droop + h.r(-0.2, 0.2), h.r(-0.35, 0.35))).normalize(); h.leaf(cell, o, up, sph(h.r(0, TAU), h.r(-0.3, 1.1)), size * h.r(0.85, 1.2), size * h.r(0.9, 1.25), { birth: h.r(0.02, last), puff: mid, ao: 0.42 + 0.62 * Math.min(1, deep * 0.7 + (y + d.y * r * deep) * 0.55), bend: 0.35 * droop, flex: 1 }); } });
};

const PLANTS: Record<(typeof PLANT_ORDER)[number], (h: Herb, q: number) => void> = {
  // Nekhla: jedd3 b 9chour, jrid m-9ewwes, w 3rajen
  masjid: (h, q) => {
    h.tube([[0, 0, 0], [0.015, 0.14, 0], [0.035, 0.30, 0.01], [0.045, 0.46, 0.01], [0.045, 0.60, 0.01]], 0.070, 0.052, { cell: "nkhel", seg: 9, rep: 3 }); const top = new Vector3(0.045, 0.60, 0.01), n = Math.round(22 * q);
    for (let i = 0; i < n; i++) { const t = i / n, up = 1.18 - 1.45 * t, g = i * GA, o = top.clone().addScaledVector(sph(g, 0), 0.028); h.leaf("jrida", o, sph(g, up), new Vector3(0, 1, 0).addScaledVector(sph(g, 0), -0.3), 0.27, 0.50 + 0.08 * h.r(), { along: true, seg: 5, bend: 1.15 + 0.55 * t, fold: -0.16, birth: 0.45 * (1 - t), ao: 0.72 + 0.28 * (1 - t), flex: 0.8 }); }
    [0.4, 2.1, 4.0].forEach((g) => { const o = top.clone().addScaledVector(sph(g, 0), 0.075); h.tube([[top.x, 0.58, top.z], [o.x, 0.57, o.z], [o.x + Math.sin(g) * 0.03, 0.50, o.z + Math.cos(g) * 0.03]], 0.010, 0.006, { kind: KIND.sa9, birth: 0.62, seg: 5 }); for (let i = 0; i < 16; i++) { const e = h.r(0, TAU), y = h.r(0, 0.15), w = 0.045 * (1 - y * 3.2); h.fruit([o.x + Math.sin(g) * 0.03 + Math.sin(e) * w, 0.49 - y, o.z + Math.cos(g) * 0.03 + Math.cos(e) * w], 0.013, 0.020, KIND.tmer, 0.66 + h.r(0, 0.08), 5, 4); } });
  },
  // Nwart chems: 3 rous, l-kbira 3la jihet n-nas
  duha: (h, q) => {
    ([[0, 0.86, 0.02, 0.23, 0.0], [-0.20, 0.60, 0.09, 0.155, -0.35], [0.20, 0.46, 0.12, 0.135, 0.42]] as const).forEach(([x, y, z, r, yaw], k) => {
      const b = 0.5 + k * 0.04, nod = new Vector3(Math.sin(yaw) * 0.6, 0.30, 0.9).normalize(), neck = new Vector3(x, y, z).addScaledVector(nod, -0.035), R = h.r(0, 1);
      h.tube([[x * 0.12, 0, 0], [x * 0.35, y * 0.40, z * 0.2 - 0.01], [x * 0.85, y * 0.82, z * 0.6 - 0.02], [neck.x, neck.y - 0.02, neck.z - 0.02], [neck.x, neck.y, neck.z]], 0.019 - k * 0.003, 0.012, { kind: KIND.sa9, seg: 6 });
      for (let i = 0; i < (k ? 3 : 6); i++) { const t = 0.14 + (k ? 0.22 : 0.100) * i, g = i * 2.5 + k * 2 + 0.5; h.leaf("wer9a", new Vector3(x * t * 0.9, y * t, z * t * 0.5), sph(g, 0.55), new Vector3(0, 1, 0), 0.20 - 0.012 * i, 0.23 - 0.014 * i, { seg: 3, bend: -1.1, fold: -0.10, birth: 0.05 + 0.07 * i, flex: 0.9 }); }
      const a = new Vector3(0, 1, 0).cross(nod).normalize(), c = nod.clone().cross(a), ringPt = (g: number, rr: number, out: number) => new Vector3(x, y, z).addScaledVector(a, Math.cos(g) * rr).addScaledVector(c, Math.sin(g) * rr).addScaledVector(nod, out), ray = (g: number) => a.clone().multiplyScalar(Math.cos(g)).addScaledVector(c, Math.sin(g));
      for (let lay = 0; lay < 2; lay++) { const n = Math.round((lay ? 13 : 16) * (0.6 + 0.4 * q)); for (let i = 0; i < n; i++) { const g = ((i + lay * 0.5) / n) * TAU + R; h.leaf("chems", ringPt(g, r * 0.40, lay * 0.006), ray(g).addScaledVector(nod, 0.10 + 0.26 * lay + h.r(-0.08, 0.08)), nod, r * 0.34, r * (0.72 - 0.10 * lay) * h.r(0.92, 1.08), { seg: 2, bend: 0.35 - 0.8 * lay * h.r(0.2, 1), fold: 0.12, birth: b + h.r(0, 0.10), ao: 0.9 + 0.1 * lay, flex: 0.35 }); } }
      for (let i = 0; i < 9; i++) { const g = (i / 9) * TAU; h.leaf("wer9a", ringPt(g, r * 0.12, -0.022), ray(g).addScaledVector(nod, 0.05), nod.clone().negate(), r * 0.34, r * 0.52, { birth: 0.30, flex: 0.2, ao: 0.8 }); }
      // L-9orss: m-9ebbeb chwiya (3 7al9at)
      const N = 14, rr = [0, 0.25, 0.42, 0.50].map((e) => e * r), up_ = [0.030, 0.026, 0.014, -0.004], base = h.id.length, [cx, cy, cw, ch] = CELL.disk, O = new Vector3(x, y, z);
      rr.forEach((e, j) => { for (let i = 0; i <= N; i++) { const g = (i / N) * TAU, x_ = ringPt(g, e, up_[j] * (r / 0.23)), m = nod.clone().addScaledVector(ray(g), (e / r) * 1.1).normalize(); h.p.push(x_.x, x_.y, x_.z); h.n.push(m.x, m.y, m.z); h.uv.push((cx + cw * (0.5 + 0.47 * Math.cos(g) * (e / rr[3]))) / 1024, 1 - (cy + ch * (0.5 + 0.47 * Math.sin(g) * (e / rr[3]))) / 1024); h.c.push(O.x, O.y, O.z); h.q.push(1, b - 0.05, 0.2, 1); h.id.push(h.plant); if (j < 3 && i < N) { const s = base + j * (N + 1) + i; h.ix.push(s, s + N + 1, s + N + 2, s, s + N + 2, s + 1); } } });
    });
  },
  // Zitouna: jedd3 9dim m-lewwi, taj feddi, w zitoun
  asr: (h, q) => {
    h.tube([[0, 0, 0], [-0.03, 0.10, 0.01], [0.02, 0.22, 0], [-0.01, 0.34, 0]], 0.095, 0.060, { seg: 10, gnarl: 0.20 }); h.tube([[0.03, 0, 0.02], [0.05, 0.12, 0.03], [0.02, 0.26, 0.01]], 0.05, 0.03, { seg: 7, gnarl: 0.2 });
    ([[-0.24, 0.56, 0.04], [0.23, 0.58, 0.02], [0.02, 0.70, -0.06], [0.05, 0.52, 0.16]] as const).forEach(([x, y, z]) => h.tube([[0, 0.30, 0], [x * 0.45, 0.42, z * 0.5], [x, y, z]], 0.036, 0.010, { seg: 5, gnarl: 0.1 }));
    crown(h, "zitoun", [[-0.22, 0.56, 0.05, 0.22], [0.22, 0.58, 0.02, 0.22], [0.0, 0.72, -0.03, 0.24], [0.02, 0.54, 0.16, 0.19], [-0.08, 0.60, -0.16, 0.17]], 150 * q, 0.225, 0.30, 0.55);
    for (let i = 0; i < 20 * q; i++) { const g = h.r(-1.7, 1.7), y = h.r(0.42, 0.78), r = 0.30 * h.r(0.75, 1); h.fruit([Math.sin(g) * r, y, Math.cos(g) * r * 0.9], 0.016, 0.022, KIND.zitouna, 0.66 + h.r(0, 0.08), 6, 5); }
  },
  // Sarwa: 3amoud m-telles, ghsan l-fo9
  witr: (h, q) => {
    h.tube([[0, 0, 0], [0, 0.14, 0]], 0.035, 0.03, { cell: "nkhel" }); h.tube([[0, 0.12, 0], [0, 0.20, 0], [0, 0.55, 0], [0, 0.90, 0], [0, 1.02, 0]], 0.060, 0.004, { kind: KIND.trab, seg: 8, ao: 0.35, birth: 0.45 }); const n = Math.round(150 * q);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = 0.05 + 0.94 * t, r = 0.140 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * t)), 0.62) * (1 - 0.30 * t), g = i * GA, d = sph(g, 0), s = 0.20 * (1 - 0.35 * t); h.leaf("sarw", new Vector3(d.x * r * 0.62, y, d.z * r * 0.62), d.clone().multiplyScalar(0.30).add(new Vector3(0, 1, 0)), d, s * 0.80, s, { birth: 0.5 * t, puff: new Vector3(0, y - 0.05, 0), ao: 0.62 + 0.38 * h.r(), flex: 0.35 }); }
  },
  // Mesk l-lil: ghsan r9a9, wra9, w nwar byed
  qiyam: (h, q) => {
    for (let i = 0; i < 7; i++) { const g = i * GA, l = h.r(0.22, 0.34); h.tube([[Math.sin(g) * 0.03, 0, Math.cos(g) * 0.03], [Math.sin(g) * l * 0.5, 0.30, Math.cos(g) * l * 0.5], [Math.sin(g) * l, h.r(0.5, 0.66), Math.cos(g) * l]], 0.016, 0.006, { seg: 5 }); }
    crown(h, "yasmin", [[0, 0.40, 0, 0.26], [-0.22, 0.42, 0.06, 0.20], [0.22, 0.44, 0.04, 0.20], [0.02, 0.62, 0, 0.21], [0, 0.34, 0.19, 0.17]], 108 * q, 0.25, 0.2, 0.55);
    for (let i = 0; i < 19; i++) { const g = -1.9 + 3.8 * ((i * 0.7549) % 1), y = 0.26 + 0.52 * ((i * 0.5698 + 0.1) % 1), r = 0.375 * Math.sqrt(Math.max(0.2, 1 - Math.pow((y - 0.44) / 0.42, 2))), d = sph(g, (y - 0.44) * 1.3); h.leaf("nwar", new Vector3(Math.sin(g) * r, y, Math.cos(g) * r * 0.92), new Vector3(0, 1, 0).addScaledVector(d, -d.y).applyAxisAngle(d, h.r(-1, 1)), d, 0.155 * h.r(0.8, 1.15), 0.155, { mid: true, birth: 0.60 + h.r(0, 0.14), flex: 0.5 }); }
  },
  // Nilofar f 7awd d l-ma
  wudu: (h) => {
    h.tube([[0, -0.02, 0], [0, 0.135, 0]], 0.405, 0.44, { kind: KIND.hjer, seg: 24, birth: -1 }); h.pool(0.085, 0.42, KIND.ma, 24); h.tube([[0, 0.135, 0], [0, 0.136, 0]], 0.44, 0.395, { kind: KIND.hjer, seg: 24, birth: -1 }); h.tube([[0, 0.136, 0], [0, 0.06, 0]], 0.395, 0.385, { kind: KIND.hjer, seg: 24, birth: -1 });
    ([[0.24, 0.75, 0.145, 0], [0.25, 2.5, 0.135, 0.06], [0.24, 4.5, 0.15, 0.03], [0.14, 5.7, 0.11, 0.15], [0.30, 3.5, 0.09, 0.22]] as const).forEach(([d, g, r, b], i) => h.leaf("tbeq", new Vector3(Math.sin(g) * d, 0.094 + i * 0.002, Math.cos(g) * d), sph(g + 2 + i, 0.04), new Vector3(0.06, 1, 0.08), r * 2, r * 2, { mid: true, birth: b, flex: 0.06 }));
    const flower = (x: number, z: number, s: number, birth: number, open: number) => { const O = new Vector3(x, 0.105, z); ([[10, 0.30, 0.95], [9, 0.62, 0.86], [7, 0.98, 0.70], [5, 1.25, 0.52]] as const).forEach(([n, up, l], k) => { for (let i = 0; i < n; i++) { const g = ((i + k * 0.5) / n) * TAU, u = up + (1.42 - up) * (1 - open); h.leaf("wardi", O.clone().addScaledVector(sph(g, 0), 0.030 * s * (1 - k * 0.2)), sph(g, u), sph(g + Math.PI, 0.6), 0.115 * s, 0.25 * s * l, { seg: 3, bend: -0.55, fold: 0.22, birth: birth + 0.03 * (3 - k), ao: 0.78 + 0.07 * k, flex: 0.05 }); } }); if (open > 0.5) h.fruit([x, 0.150, z], 0.030 * s, 0.035 * s, KIND.zer, birth, 9, 5); };
    flower(0.02, 0.05, 1.28, 0.58, 1); flower(-0.20, 0.20, 0.50, -1, 0.16); flower(0.24, -0.14, 0.62, 0.64, 0.75);
  },
  // Sebe3 snabel (7), kol wa7da 3la sa9-ha
  sadaqa: (h, q) => {
    ([[0, 0.02, 0.86, 0.07, 0.02], [-0.07, 0.03, 0.76, -0.13, 0.05], [0.07, 0.02, 0.73, 0.20, 0.04], [-0.04, -0.03, 0.90, -0.05, -0.06], [0.05, -0.04, 0.80, 0.14, -0.09], [-0.09, 0, 0.67, -0.24, 0.02], [0.02, 0.06, 0.62, -0.01, 0.16]] as const).forEach(([x, z, y, dx, dz], i) => {
      const e = new Vector3(x + dx, y, z + dz), k = new Vector3(x + dx * 0.55, y * 0.70, z + dz * 0.5), up = e.clone().sub(k).add(new Vector3(dx * 0.35, 0, dz * 0.3)).normalize(); h.tube([[x, 0, z], [x + dx * 0.15, y * 0.36, z + dz * 0.15], [k.x, k.y, k.z], [e.x, e.y, e.z]], 0.0085, 0.006, { kind: KIND.sa9, seg: 5 });
      const face = new Vector3(dx * 0.6, 0.1, 1).normalize(), side = up.clone().cross(face); [face, side].forEach((f) => h.leaf("senbla", e.clone().addScaledVector(up, -0.02), up, f, 0.17, 0.36, { seg: 2, birth: 0.55 + i * 0.03, flex: 0.8 }));
      for (let j = 0; j < 2; j++) { const t = 0.25 + 0.28 * j, g = i * 1.9 + j * 2.6; h.leaf("tben", new Vector3(x + dx * t * 0.5, y * t, z + dz * t * 0.5), sph(g, 1.05), sph(g + Math.PI, 0.5), 0.030, 0.36, { seg: 4, bend: 1.5, birth: 0.06 + 0.10 * j, fold: 0.1, flex: 0.9 }); }
    });
    for (let i = 0; i < 9 * q; i++) { const g = i * GA; h.leaf("rbi3", new Vector3(Math.sin(g) * 0.09, 0, Math.cos(g) * 0.09), new Vector3(Math.sin(g) * 0.35, 1, Math.cos(g) * 0.35), sph(g, 0), 0.24, 0.26, { birth: 0, flex: 0.7, ao: 0.8 }); }
  },
  // Utrujja: chejra sghira, wra9 lamm3a, w ghella safra kbira
  quran: (h, q) => {
    h.tube([[0, 0, 0], [0.01, 0.12, 0], [-0.01, 0.26, 0], [0, 0.40, 0]], 0.046, 0.032, { seg: 8, gnarl: 0.08 }); ([[-0.20, 0.50, 0.05], [0.20, 0.52, 0.03], [0, 0.66, -0.04]] as const).forEach(([x, y, z]) => h.tube([[0, 0.30, 0], [x * 0.5, 0.42, z], [x, y, z]], 0.022, 0.008, { seg: 5 }));
    crown(h, "outroj", [[-0.20, 0.50, 0.04, 0.22], [0.21, 0.52, 0.02, 0.22], [0.0, 0.70, -0.02, 0.22], [0, 0.46, 0.17, 0.17], [0, 0.52, -0.16, 0.17]], 112 * q, 0.27, 0.22, 0.55);
    ([[-0.24, 0.40, 0.21], [0.03, 0.36, 0.33], [0.26, 0.42, 0.19], [0.15, 0.66, 0.23], [-0.11, 0.62, 0.25], [0.36, 0.56, 0.05], [-0.37, 0.55, 0.06]] as const).forEach(([x, y, z], i) => { h.fruit([x, y, z], 0.056, 0.076, KIND.utrujja, 0.62 + i * 0.018, 11, 9, 0.30); h.leaf("wer9a", new Vector3(x, y + 0.07, z), sph(i * 2.1, 0.3), new Vector3(0, 1, 0), 0.07, 0.11, { birth: 0.6, seg: 2, bend: -0.7 }); });
  },
};

/** 7chich d l-7iyad: [x, y, z] f blasst l-maquette. L-jehnnamiya: khtout li kat-tla3 3lihom, `t` = 3louw nisbi */
export interface Beds { grass: readonly V[]; vine: readonly (readonly V[])[] }
export const ghersGeometry = (lite: boolean, beds: Beds) => {
  const h = new Herb(), q = lite ? 0.62 : 1; PLANT_ORDER.forEach((id, i) => { h.plant = i; PLANTS[id](h, q); });
  h.plant = 8; beds.grass.forEach(([x, y, z]) => { const g = h.r(0, Math.PI), s = h.r(0.075, 0.125); h.leaf("rbi3", new Vector3(x, y - 0.006, z), new Vector3(h.r(-0.2, 0.2), 1, h.r(-0.1, 0.25)), sph(g, 0.1), s * 1.25, s, { birth: -1, flex: 0.5, ao: 0.9, puff: new Vector3(x, y - 0.4, z - 0.12) }); });
  h.plant = 9; beds.vine.forEach((line) => {
    h.tube(line, 0.013, 0.005, { seg: 5, creep: true }); const P = line.map(v3), n = Math.round((lite ? 10 : 15) * (P.length - 1));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, f = t * (P.length - 1), k = Math.min(P.length - 2, Math.floor(f)), o = P[k].clone().lerp(P[k + 1], f - k), out = new Vector3(Math.sign(o.x) * h.r(0.2, 1), 0.2, h.r(0.3, 1)).normalize(), side = i % 2 ? 1 : -1; o.x += h.r(-0.035, 0.035); o.z += h.r(0, 0.03);
      h.leaf("jehnnam", o, new Vector3(side * h.r(0.1, 0.7), h.r(-0.2, 1), h.r(0, 0.5)), out, 0.155 * h.r(0.8, 1.15), 0.165 * h.r(0.8, 1.15), { birth: 0.02 + 0.80 * t, flex: 0.6, ao: 0.75 + 0.25 * h.r(), puff: o.clone().add(new Vector3(0, -0.05, -0.12)) }); }
  });
  const g = new BufferGeometry(), set = (k: string, a: number[], n: number) => g.setAttribute(k, new BufferAttribute(new Float32Array(a), n)); set("position", h.p, 3); set("normal", h.n, 3); set("uv", h.uv, 2); set("aC", h.c, 3); set("aQ", h.q, 4); set("aP", h.id, 1); g.setIndex(h.ix); return g;
};

/** T-tsswira: 2048 x 1024 bla alpha (couleur | masque) -> RGBA. Tilifoun d3if: nos l-9yas */
export const loadGhers = (lite: boolean, done: (t: DataTexture) => void) => {
  const img = new Image(); let off = false; img.decoding = "async";
  img.onload = () => {
    if (off) return; const n = lite ? 512 : 1024, cv = document.createElement("canvas"); cv.width = n * 2; cv.height = n; const c = cv.getContext("2d", { willReadFrequently: true })!; c.drawImage(img, 0, 0, n * 2, n);
    const d = c.getImageData(0, 0, n * 2, n).data, out = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) { let i = y * n * 8, o = (n - 1 - y) * n * 4; for (let x = 0; x < n; x++, i += 4, o += 4) { out[o] = d[i]; out[o + 1] = d[i + 1]; out[o + 2] = d[i + 2]; out[o + 3] = d[i + n * 4]; } }
    const t = new DataTexture(out, n, n, RGBAFormat); t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = lite ? 2 : 4; t.needsUpdate = true; done(t);
  };
  img.src = "/nawafil/plants.webp"; return () => { off = true; };
};

/* uGrow[i]: x = ch7al kebrat (0.. 1), y = tla3 mn l-ard (0 / 1), z = "daba we9tha" */
const V_ = /* glsl */ `
attribute vec3 aC; attribute vec4 aQ; attribute float aP; uniform vec4 uAt[10]; uniform vec3 uGrow[10]; uniform float uTime, uSway, uGust; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vQ;
void main() {
  int i = int(aP + 0.5); vec3 g = uGrow[i]; float b = aQ.y < 0.0 ? 1.0 : smoothstep(aQ.y, aQ.y + 0.26, g.x), old = aQ.y < 0.0 ? 1.0 : mix(0.60, 1.0, clamp(g.x, 0.0, 1.15)), ph = dot(aC, vec3(17.0, 9.0, 13.0)) + float(i) * 2.1; vQ = aQ; vUv = uv; vO = position;
  vec3 p = mix(aC, position, b * (1.0 + 0.10 * (1.0 - b))); float gust = 0.55 + 0.45 * sin(uTime * 0.55 + float(i) * 0.8) + uGust;
  vec3 d = p - aC; float a = aQ.z * (0.10 * sin(uTime * 2.1 + ph) + 0.05 * sin(uTime * 4.7 + ph * 1.7)) * gust * uSway; p += vec3(d.y, -d.x, d.y * 0.6) * a;
  if (i < 8) { p *= vec3(old, i == ${PLANT_ORDER.indexOf("wudu")} ? 1.0 : old, old) * g.y; float w = p.y * p.y * uSway * gust * step(0.0, aQ.y); p.x += (sin(uTime * 1.05 + float(i) * 1.7) + 0.4 * sin(uTime * 2.3 + float(i))) * w * 0.045 + g.z * sin(uTime * 3.0 + float(i)) * p.y * 0.06; p.z += sin(uTime * 0.8 + float(i)) * w * 0.03; p = p * uAt[i].w + uAt[i].xyz; }
  else p = mix(aC, p, g.y);
  vec4 q = modelMatrix * vec4(p, 1.0); vP = q.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * q;
}`;
const F_ = /* glsl */ `
${GLSL}
${SUNLIGHT}
varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vQ; uniform sampler2D uTex; uniform float uNight, uTime; uniform vec4 uLamp[2];
void main() {
  vec4 t = texture2D(uTex, vUv); float k = floor(vQ.w + 0.5), alpha = 1.0; vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c, e = vec3(0.0); float ao = clamp(vQ.x, 0.0, 1.0), thin = 0.0, spec = 0.10, shine = 22.0;
  if (k < 1.5) {
#ifdef COVER
    alpha = clamp((t.a - 0.42) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0); if (alpha < 0.04) discard;
#else
    if (t.a < 0.42) discard;
#endif
    c = pow(t.rgb, vec3(1.9)) * 1.25; thin = vQ.z > 0.001 ? 1.0 : 0.0; spec = 0.16;
  }
  else if (k < 2.5) { float n = vnoise(vUv * vec2(38.0, 26.0)), m = vnoise(vUv * vec2(76.0, 52.0)); c = mix(vec3(0.62, 0.36, 0.01), vec3(0.98, 0.72, 0.06), 0.35 + 0.65 * n) * (0.86 + 0.2 * m); N = normalize(N + (vec3(n, m, fract(n * 7.0)) - 0.5) * 0.35); spec = 0.5; thin = 0.25; }
  else if (k < 3.5) { c = mix(vec3(0.030, 0.016, 0.030), vec3(0.13, 0.17, 0.03), step(0.62, fract(vO.x * 91.0 + vO.y * 37.0))); spec = 0.9; }
  else if (k < 4.5) { c = mix(vec3(0.20, 0.06, 0.012), vec3(0.52, 0.22, 0.03), fract(vO.x * 131.0 + vO.y * 77.0)); spec = 0.7; }
  else if (k < 5.5) { vec2 q = vP.xz * 26.0; float w = uTime * 0.8; N = normalize(N + vec3(vnoise(q + w) - vnoise(q - w * 0.7 + 3.0), 0.0, vnoise(q + vec2(5.0, w)) - vnoise(q - vec2(9.0, w))) * 0.30); c = vec3(0.006, 0.080, 0.070); e = mix(uFloor, uSky, 0.8) * (0.25 + 0.75 * pow(1.0 - max(dot(N, V), 0.0), 3.0)) * 0.9; spec = 1.6; shine = 60.0; }
  else if (k < 6.5) { float n = vnoise(vO.xy * 60.0) * 0.5 + vnoise(vO.zy * 60.0) * 0.5; c = mix(vec3(0.46, 0.40, 0.27), vec3(0.66, 0.58, 0.42), n); }
  else if (k < 7.5) { c = mix(vec3(0.07, 0.18, 0.03), vec3(0.17, 0.32, 0.07), vUv.x); thin = 0.4; }
  else if (k < 8.5) c = vec3(0.012, 0.050, 0.020);
  else { float n = vnoise(vUv * 40.0); c = mix(vec3(0.75, 0.42, 0.02), vec3(1.0, 0.78, 0.16), n); thin = 0.5; }
  bool back = dot(N, V) < 0.0; if (back && k > 1.5) N = -N;
  float sh = shaded(vP, vec3(0.0, 1.0, 0.0)), d = dot(N, uSun), wrap = thin > 0.5 ? max((d + 0.35) / 1.35, 0.0) : max(d, 0.0);
  // Dow li kay-douz mn l-wer9a: mli ch-chems morah
  vec3 through = c * vec3(1.25, 1.30, 0.55) * thin * (max(-d, 0.0) * 0.75 + 0.55 * pow(max(dot(-V, uSun), 0.0), 3.0));
  vec3 L = uSunCol * sh * wrap * mix(0.55, 1.0, ao) + mix(uFloor, uSky, N.y * 0.5 + 0.5) * ao * 1.15, col = c * L + through * uSunCol * sh * ao + e;
  col += uSunCol * sh * spec * pow(max(dot(back ? -N : N, normalize(uSun + V)), 0.0), shine) * 0.55 * ao;
  for (int i = 0; i < 2; i++) { vec3 q = uLamp[i].xyz - vP; float r = dot(q, q); col += c * vec3(1.0, 0.62, 0.26) * uLamp[i].w * (0.45 + 0.55 * abs(dot(N, normalize(q)))) / (0.12 + r) * ao; }
  gl_FragColor = vec4(ton(col), alpha);
}`;
/* Tilifoun: d-dow kamel f les sommets (l-wra9 sghar), l-pixel = tsswira x lewn */
const VL_ = V_.replace("varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vQ;", `${SUNLIGHT.replace(/#ifdef FINE[^]*?#else/, "").replace("#endif", "")} varying vec3 vMul, vAdd, vHue; varying vec2 vUv; varying float vK; uniform vec4 uLamp[2]; float n1(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }`).replace("vQ = aQ; vUv = uv; vO = position;", "vUv = uv;").replace(/vP = q\.xyz; vN = mat3\(modelMatrix\) \* normal; gl_Position = projectionMatrix \* viewMatrix \* q;\n\}$/, `gl_Position = projectionMatrix * viewMatrix * q;
  float k = floor(aQ.w + 0.5), ao = clamp(aQ.x, 0.0, 1.0), thin = k < 1.5 ? (aQ.z > 0.001 ? 1.0 : 0.0) : k < 2.5 ? 0.25 : k > 6.5 && k < 7.5 ? 0.4 : k > 8.5 ? 0.5 : 0.0, rnd = n1(floor(position.xy * 90.0)); vK = k;
  vHue = k < 2.5 ? mix(vec3(0.62, 0.36, 0.01), vec3(0.98, 0.72, 0.06), 0.3 + 0.7 * rnd) : k < 3.5 ? mix(vec3(0.030, 0.016, 0.030), vec3(0.13, 0.17, 0.03), step(0.7, rnd)) : k < 4.5 ? mix(vec3(0.20, 0.06, 0.012), vec3(0.52, 0.22, 0.03), rnd) : k < 5.5 ? vec3(0.010, 0.100, 0.085) : k < 6.5 ? vec3(0.57, 0.50, 0.35) : k < 7.5 ? mix(vec3(0.07, 0.18, 0.03), vec3(0.17, 0.32, 0.07), uv.x) : k < 8.5 ? vec3(0.012, 0.050, 0.020) : vec3(0.88, 0.60, 0.08);
  vec3 P = q.xyz, V = normalize(cameraPosition - P), N = normalize(mat3(modelMatrix) * normal); bool back = dot(N, V) < 0.0; if (back && k > 1.5) N = -N; float sh = shaded(P, vec3(0.0, 1.0, 0.0)), dn = dot(N, uSun), wrap = thin > 0.5 ? max((dn + 0.35) / 1.35, 0.0) : max(dn, 0.0);
  vMul = uSunCol * sh * wrap * mix(0.55, 1.0, ao) + mix(uFloor, uSky, N.y * 0.5 + 0.5) * ao * 1.15 + vec3(1.25, 1.30, 0.55) * thin * (max(-dn, 0.0) * 0.75 + 0.55 * pow(max(dot(-V, uSun), 0.0), 3.0)) * uSunCol * sh * ao;
  for (int j = 0; j < 2; j++) { vec3 l = uLamp[j].xyz - P; float r = dot(l, l); vMul += vec3(1.0, 0.62, 0.26) * uLamp[j].w * (0.45 + 0.55 * abs(dot(N, normalize(l)))) / (0.12 + r) * ao; }
  vAdd = uSunCol * sh * (k < 1.5 ? 0.16 : k > 5.5 && k < 6.5 ? 0.0 : 0.5) * pow(max(dot(back ? -N : N, normalize(uSun + V)), 0.0), 22.0) * 0.55 * ao; if (k > 4.5 && k < 5.5) vAdd += mix(uFloor, uSky, 0.8) * 0.42;
}`);
const FL_ = /* glsl */ `
${GLSL}
varying vec3 vMul, vAdd, vHue; varying vec2 vUv; varying float vK; uniform sampler2D uTex;
void main() {
  vec3 c = vHue; float alpha = 1.0;
  if (vK < 1.5) {
    vec4 t = texture2D(uTex, vUv);
#ifdef COVER
    alpha = clamp((t.a - 0.42) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0); if (alpha < 0.04) discard;
#else
    if (t.a < 0.42) discard;
#endif
    c = t.rgb * t.rgb * 1.28;
  }
  gl_FragColor = vec4(ton(c * vMul + vAdd), alpha);
}`;
/** cover: l-canvas fiha MSAA -> l-7afat d l-wra9 rtab bla blending. RGB kay-t-ktab nichan, alpha = max (l-page ma kat-ban-ch mora l-wra9) */
export const ghersMaterial = (uniforms: Record<string, IUniform>, o: { cover: boolean; lite: boolean }) =>
  new ShaderMaterial({ vertexShader: o.lite ? VL_ : V_, fragmentShader: o.lite ? FL_ : F_, uniforms, side: DoubleSide, defines: o.cover ? { COVER: "" } : {}, alphaToCoverage: o.cover, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: ZeroFactor, blendEquationAlpha: MaxEquation, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor });
