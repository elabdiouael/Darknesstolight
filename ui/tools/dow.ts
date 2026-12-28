// "Dow l-mkhebbi": 7sab d d-dow li ma kay-t-beddel-ch f d-denya d Nawafil (zwaya m-ghem9in, dow d l-fnanes, merjou3 d l-ard) b chou3a3 7a9i9i, merra we7da,
// w kay-t-kteb f public/nawafil/dow-*.webp (R = ch7al mn s-sma kay-ban, G = dow d l-9nadel, B = merjou3 d l-ard). Khassha t-t3awd ghir ila tbeddel lib/three/denya/bni.ts:
//   npx esbuild tools/dow.ts --bundle --platform=node --format=cjs --alias:@=./src --outfile=/tmp/dow.cjs && node /tmp/dow.cjs /tmp/dow   (kay-kteb .raw RGB 1024 x 1024)
import { writeFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { cpus } from "node:os";
import { baytGeometry, baytWeight, jnanGeometry, jnanWeight } from "../src/lib/three/denya/bni";
import { jami3Geometry, jami3Weight, som3aGeometry, som3aWeight } from "../src/lib/three/salat/mdina";
import { LIVE, layout, Weight } from "../src/lib/three/denya/khebz";
import { MAT, Mason } from "../src/lib/three/mason";

const N = 1024, RAYS = +(process.env.RAYS ?? 160), LAMP = [9, 10, 11, 13];
type Part = { name: string; m: Mason; w: Weight };
/** SET=salat: s-som3a w l-jami3 (public/salat) */
const SALAT = process.env.SET === "salat", parts = (): Part[] => SALAT ? [{ name: "som3a", m: som3aGeometry(), w: som3aWeight }, { name: "jami3", m: jami3Geometry(), w: jami3Weight }] : [{ name: "dar", m: baytGeometry(), w: baytWeight }, { name: "jnan", m: jnanGeometry(), w: jnanWeight }];
const build = () => parts().map((p) => { const g = p.m.build(), at = layout(p.m, p.w); return { ...p, pos: g.attributes.position.array as Float32Array, nor: g.attributes.normal.array as Float32Array, aM: g.attributes.aM.array as Float32Array, ix: g.index!.array as Uint32Array, aB: at.aB.array as Float32Array, copies: p.m.copies, density: at.density }; });

/* ---------- L-3alam: moutallatat + BVH ---------- */
const world = (ps: ReturnType<typeof build>) => {
  const T: number[] = [], K: number[] = []; const lamps: number[][] = [];
  ps.forEach((p) => {
    const seen: { [k: string]: number[] } = {};
    for (let i = 0; i < p.ix.length; i += 3) { const [a, b, c] = [p.ix[i], p.ix[i + 1], p.ix[i + 2]], id = p.aM[a * 4], lit = p.aM[a * 4 + 1]; if (id === MAT.glow && LAMP.includes(lit)) { const x = (p.pos[a * 3] + p.pos[b * 3] + p.pos[c * 3]) / 3, y = (p.pos[a * 3 + 1] + p.pos[b * 3 + 1] + p.pos[c * 3 + 1]) / 3, z = (p.pos[a * 3 + 2] + p.pos[b * 3 + 2] + p.pos[c * 3 + 2]) / 3, k = [Math.round(x / 0.33), Math.round(z / 0.33)].join(); const s = Object.keys(seen).find((q) => { const o = seen[q]; return Math.hypot(o[0] / o[3] - x, o[2] / o[3] - z) < 0.2; }) ?? k; const o = (seen[s] ??= [0, 0, 0, 0, lit]); o[0] += x; o[1] += y; o[2] += z; o[3]++; continue; } if (id === MAT.brass && false) continue; for (const v of [a, b, c]) T.push(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]); K.push(id === MAT.glow ? 1 : id === MAT.water || id === 27 ? 2 : 0); }
    Object.values(seen).forEach((o) => lamps.push([o[0] / o[3], o[1] / o[3], o[2] / o[3], o[4] === 9 ? (o[1] / o[3] > 0.38 ? 0.115 : 0.060) : o[4] === 11 ? 0.012 : 0.040]));
  });
  const n = K.length, order = new Uint32Array(n).map((_, i) => i), cen = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cen[i * 3 + k] = (T[i * 9 + k] + T[i * 9 + 3 + k] + T[i * 9 + 6 + k]) / 3;
  const box: number[] = [], kid: number[] = []; // kid: >= 0 -> [iser, imin]; < 0 -> wer9a [~bdya, 3adad]
  const split = (a: number, b: number): number => { const me = box.length / 6, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; for (let i = a; i < b; i++) { const t = order[i]; for (let k = 0; k < 3; k++) { for (let v = 0; v < 3; v++) { const x = T[t * 9 + v * 3 + k]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); } cl[k] = Math.min(cl[k], cen[t * 3 + k]); ch[k] = Math.max(ch[k], cen[t * 3 + k]); } } box.push(...lo, ...hi); kid.push(0, 0); const ax = [0, 1, 2].sort((p, q) => ch[q] - cl[q] - (ch[p] - cl[p]))[0]; if (b - a <= 4 || ch[ax] - cl[ax] < 1e-6) { kid[me * 2] = ~a; kid[me * 2 + 1] = b - a; return me; } const s = order.subarray(a, b).slice().sort((p, q) => cen[p * 3 + ax] - cen[q * 3 + ax]); order.set(s, a); const m = (a + b) >> 1, l = split(a, m), r = split(m, b); kid[me * 2] = l; kid[me * 2 + 1] = r; return me; };
  split(0, n); const B = new Float32Array(box), C = new Int32Array(kid), E = new Float32Array(n * 9); order.forEach((t, i) => { for (let k = 0; k < 3; k++) { E[i * 9 + k] = T[t * 9 + k]; E[i * 9 + 3 + k] = T[t * 9 + 3 + k] - T[t * 9 + k]; E[i * 9 + 6 + k] = T[t * 9 + 6 + k] - T[t * 9 + k]; } }); const kind = new Uint8Array(n); order.forEach((t, i) => { kind[i] = K[t]; });
  const st = new Int32Array(64), hit = { t: 0, i: -1 };
  const ray = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, any: boolean) => {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, best = far, bi = -1; st[sp++] = 0;
    while (sp) { const q = st[--sp], o = q * 6; let a = (B[o] - ox) * ix, b = (B[o + 3] - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b); a = (B[o + 1] - oy) * iy; b = (B[o + 4] - oy) * iy; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); a = (B[o + 2] - oz) * iz; b = (B[o + 5] - oz) * iz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); if (hi < Math.max(lo, 0) || lo > best) continue;
      const l = C[q * 2]; if (l >= 0 && !(l === 0)) { st[sp++] = l; st[sp++] = C[q * 2 + 1]; continue; }
      const f = ~l, m = C[q * 2 + 1]; for (let i = f; i < f + m; i++) { const e = i * 9, e1x = E[e + 3], e1y = E[e + 4], e1z = E[e + 5], e2x = E[e + 6], e2y = E[e + 7], e2z = E[e + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue; const inv = 1 / det, tx = ox - E[e], ty = oy - E[e + 1], tz = oz - E[e + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-5 && t < best) { best = t; bi = i; if (any) { hit.t = t; hit.i = i; return true; } } } }
    hit.t = best; hit.i = bi; return bi >= 0; };
  const normal = (i: number, d: number[]) => { const e = i * 9, a = [E[e + 3], E[e + 4], E[e + 5]], b = [E[e + 6], E[e + 7], E[e + 8]], n_ = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n_) || 1, s = n_[0] * d[0] + n_[1] * d[1] + n_[2] * d[2] > 0 ? -1 / l : 1 / l; return n_.map((x) => x * s); };
  return { ray, hit, kind, normal, lamps, n };
};

const WATER = SALAT ? -0.02 : -0.70;
const work = (which: number, part: number, of: number) => {
  const ps = build(), W = world(ps), p = ps[which], P = new Float32Array(N * N * 3), Nn = new Float32Array(N * N * 3), on = new Uint8Array(N * N); const copy = new Uint8Array(p.pos.length / 3); p.copies.forEach(([a, b]) => copy.fill(1, a, b));
  // Kol texel: blasstou w normale dyalou (b 0.75 texel zayda f l-7afa)
  for (let i = 0; i < p.ix.length; i += 3) {
    const v = [p.ix[i], p.ix[i + 1], p.ix[i + 2]]; if (copy[v[0]] || (LIVE as readonly number[]).includes(p.aM[v[0] * 4])) continue; const q = v.map((k) => [p.aB[k * 2] * N - 0.5, p.aB[k * 2 + 1] * N - 0.5]), [x0, y0] = q[0], ax = q[1][0] - x0, ay = q[1][1] - y0, bx = q[2][0] - x0, by = q[2][1] - y0, det = ax * by - ay * bx; if (Math.abs(det) < 1e-9) continue;
    const lo = (k: number) => Math.max(0, Math.floor(Math.min(q[0][k], q[1][k], q[2][k]) - 0.8)), hi = (k: number) => Math.min(N - 1, Math.ceil(Math.max(q[0][k], q[1][k], q[2][k]) + 0.8));
    for (let y = lo(1); y <= hi(1); y++) for (let x = lo(0); x <= hi(0); x++) { let u = ((x - x0) * by - (y - y0) * bx) / det, w = ((y - y0) * ax - (x - x0) * ay) / det; const inside = u >= -1e-4 && w >= -1e-4 && u + w <= 1.0001, o = y * N + x; if (!inside) { if (on[o]) continue; let cu = Math.min(1, Math.max(0, u)), cw = Math.min(1, Math.max(0, w)); const s = cu + cw; if (s > 1) { cu /= s; cw /= s; } if (Math.hypot((cu - u) * ax + (cw - w) * bx, (cu - u) * ay + (cw - w) * by) > 1.15) continue; u = cu; w = cw; } u = Math.min(0.995, Math.max(0.005, u)); w = Math.min(0.995 - u, Math.max(0.005, w)); if (w < 0) w = 0; const r = 1 - u - w; for (let k = 0; k < 3; k++) { P[o * 3 + k] = p.pos[v[0] * 3 + k] * r + p.pos[v[1] * 3 + k] * u + p.pos[v[2] * 3 + k] * w; Nn[o * 3 + k] = p.nor[v[0] * 3 + k] * r + p.nor[v[1] * 3 + k] * u + p.nor[v[2] * 3 + k] * w; } on[o] = inside ? 2 : 1; }
  }
  const out = new Float32Array(N * N * 3).fill(-1); let seed = 1 + part * 7919; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const lampAt = (x: number, y: number, z: number, nx: number, ny: number, nz: number, soft: number) => { let s = 0; for (const [lx, ly, lz, e] of W.lamps) { const dx = lx - x, dy = ly - y, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 7) continue; const c = dx * nx + dy * ny + dz * nz; if (c <= 0) continue; let see = 0; for (let k = 0; k < soft; k++) { const jx = dx + (rnd() - 0.5) * 0.10, jy = dy + (rnd() - 0.5) * 0.12, jz = dz + (rnd() - 0.5) * 0.10, l = Math.hypot(jx, jy, jz); if (!W.ray(x, y, z, jx / l, jy / l, jz / l, l - 0.02, true)) see++; } s += (e * (c / Math.sqrt(d2)) * (see / soft)) / (d2 + 0.012); } return s; };
  for (let o = part; o < N * N; o += of) {
    if (!on[o]) continue; let nx = Nn[o * 3], ny = Nn[o * 3 + 1], nz = Nn[o * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const e = 0.0035, x = P[o * 3] + nx * e, y = P[o * 3 + 1] + ny * e, z = P[o * 3 + 2] + nz * e;
    const tx = Math.abs(nx) > 0.9 ? 0 : 1, ax = -ny * nx * 0 + (tx ? 1 - nx * nx : -ny * nx), ay = tx ? -nx * ny : 1 - ny * ny, az = tx ? -nx * nz : -ny * nz, al = Math.hypot(ax, ay, az), a = [ax / al, ay / al, az / al], b = [ny * a[2] - nz * a[1], nz * a[0] - nx * a[2], nx * a[1] - ny * a[0]]; const turn = rnd(), off = rnd(); let sky = 0, warm = 0, back = 0;
    for (let k = 0; k < RAYS; k++) { const r2 = (k + off) / RAYS, g = (k * 0.6180339887 + turn) * Math.PI * 2, r = Math.sqrt(r2), c = Math.sqrt(1 - r2), dx = a[0] * Math.cos(g) * r + b[0] * Math.sin(g) * r + nx * c, dy = a[1] * Math.cos(g) * r + b[1] * Math.sin(g) * r + ny * c, dz = a[2] * Math.cos(g) * r + b[2] * Math.sin(g) * r + nz * c;
      if (!W.ray(x, y, z, dx, dy, dz, 9, false)) { sky++; if (dy < 0 && y > WATER) back += 0.6; continue; }
      const t = W.hit.t, i = W.hit.i, kind = W.kind[i]; if (kind === 1) { warm += 0.95 / (1 + t * 0.3); sky += 0.15; continue; } const n = W.normal(i, [dx, dy, dz]), hx = x + dx * t + n[0] * e, hy = y + dy * t + n[1] * e, hz = z + dz * t + n[2] * e, open = !W.ray(hx, hy, hz, n[0] * 0.5 + 0.35, n[1] * 0.5 + 0.8, n[2] * 0.5 + 0.35, 6, true); sky += open ? 0.42 : 0.10; if (open) back += 0.35 + 0.65 * Math.max(0, n[1]); if (k % 4 === 0) warm += 4 * 0.42 * lampAt(hx, hy, hz, n[0], n[1], n[2], 1); }
    out[o * 3] = sky / RAYS; out[o * 3 + 1] = warm / RAYS + lampAt(x, y, z, nx, ny, nz, 6); out[o * 3 + 2] = back / RAYS;
  }
  return { out, on };
};

if (!isMainThread) { const { which, part, of } = workerData as { which: number; part: number; of: number }; const r = work(which, part, of); parentPort!.postMessage(r); }
else void (async () => {
  const to = process.argv[2] ?? "/tmp/dow", k = cpus().length, ps = build(); console.log(ps.map((p) => `${p.name}: ${p.ix.length / 3} tri, density ${p.density.toFixed(0)}`).join(" | "), "lamps", world(ps).lamps.length);
  for (let which = 0; which < ps.length; which++) {
    if (process.env.ONLY && process.env.ONLY !== ps[which].name) continue;
    const all = await Promise.all(Array.from({ length: k }, (_, part) => new Promise<{ out: Float32Array; on: Uint8Array }>((go, no) => { const w = new Worker(process.argv[1], { workerData: { which, part, of: k } }); w.on("message", go); w.on("error", no); }))); const on = all[0].on, f = new Float32Array(N * N * 3); for (let o = 0; o < N * N; o++) for (let c = 0; c < 3; c++) f[o * 3 + c] = all[o % k].out[o * 3 + c];
    // Tanqia khfifa dakhel l-blassa (bla ma n-fouto l-7afa), mn b3d l-khla kay-3mmer mn jiranou
    const soft = new Float32Array(f); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x; if (!on[o]) continue; for (let c = 0; c < 3; c++) { let s = 0, w = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (!on[q]) continue; const d = f[q * 3 + c] - f[o * 3 + c], g = Math.exp(-(i * i + j * j) * 0.35 - (d * d) / 0.012); s += f[q * 3 + c] * g; w += g; } soft[o * 3 + c] = s / w; } }
    const full = new Uint8Array(on); for (let r = 0; r < 6; r++) { const was = new Uint8Array(full); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x; if (was[o]) continue; let n = 0; const s = [0, 0, 0]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (was[q]) { n++; for (let c = 0; c < 3; c++) s[c] += soft[q * 3 + c]; } } if (n) { full[o] = 1; for (let c = 0; c < 3; c++) soft[o * 3 + c] = s[c] / n; } } }
    const px = Buffer.alloc(N * N * 3); for (let o = 0; o < N * N; o++) { px[o * 3] = Math.min(255, Math.sqrt(Math.max(0, soft[o * 3])) * 255); px[o * 3 + 1] = Math.min(255, Math.sqrt(Math.max(0, Math.min(1, soft[o * 3 + 1] * 0.55))) * 255); px[o * 3 + 2] = Math.min(255, Math.max(0, soft[o * 3 + 2]) * 255); } writeFileSync(`${to}-${ps[which].name}.raw`, px); console.log("ok", ps[which].name);
  }
})();
