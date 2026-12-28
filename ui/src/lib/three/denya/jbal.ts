// "J-jbel d t-tlatin yum" f d-denya: jazira b 30 dar 3la tri9 kat-tla3 dayra. L-yum l-te7t, w kol ma tle3ti kat-rje3 l-lour f l-we9t, 7ta l jame3 sghir f l-9emma.
//  - L-yed = safar bin l-iyam: l-camera kat-dour b j-jbel (w d-denya kamla mora-h), n-nhar li 9eddam howa l-mekhtar (kewkeb d dhab fo9o)
//  - 7afat t-tri9 = khit d dow: kol nhar kay-t-dwa 3la 9ed rak3ato
import { DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Vector3 } from "three";
import { Spring, clamp, damp, ease, mix, spring } from "../kit";
import { bakeMason, bakedMaterial } from "../bake";
import { Mason, MAT, masonMaterial } from "../mason";
import { HOUSE_BAKE, HOUSE_BH, HOUSE_BV, HOUSE_BVH, HOUSE_GLOW, HOUSE_HEAD, HOUSE_LIVE, HOUSE_V, HOUSE_X, KINDS, house } from "../nawafil/dyour";
import { STAR_F, kewkebGeometry } from "../nawafil/qaida";
import { minaret } from "../salat/masjid";
import { PLUS, bodyMaterial, bread, shineMaterial } from "./khebz";
import type { World } from "./world";

/** Kolchi mn l-9dim (0) l l-yum (29). win: 6 bits d r-rawatib, extra: ch7al mn nafila zayda, sel: n-nhar l-mekhtar */
export interface JbelData { win: number[]; extra: number[]; sel: number; rtl: boolean }
export const JBEL_AT = new Vector3(13.6, 0, -4.2), JY = 0.26;
const N = 30, LAST = N - 1, TURNS = 1.75, STEP = (Math.PI * 2 * TURNS) / LAST, LOOP = LAST / TURNS, S = 0.36;
const { zellige, brass, leaf, stone, brick, tile, plaster, glow } = MAT, RIM = PLUS.rim;
/** u = 0 l-yum (l-te7t), 29 = 9bel chher (l-fo9) */
const radius = (u: number) => mix(1.74, 0.80, u / LAST), height = (u: number) => mix(0.02, 1.16, Math.max(0, u) / LAST), lip = (u: number) => radius(u) + 0.15, /** L-bdya d t-tri9 kat-dkhel f j-jbel chwiya b chwiya */ outer = (u: number) => (u < -0.4 ? mix(lip(u), lip(u + LOOP), ease((-0.4 - u) / 1.9)) : lip(u));

const landGeometry = (sign: number) => {
  const m = new Mason(), q = 4, at = (u: number, r: number, y: number): [number, number, number] => { const a = sign * u * STEP; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  // T-tri9: ard, 7it d l-7jer, chrit d zellige, w 7afa li kat-dwi
  for (let i = Math.round(-2.4 * q); i < (LAST + 1.5) * q; i++) {
    const u0 = i / q, u1 = (i + 1) / q, o0 = outer(u0), o1 = outer(u1), i0 = Math.max(0.50, u0 + LOOP > LAST + 1.5 ? 0.50 : outer(u0 + LOOP)), i1 = Math.max(0.50, u1 + LOOP > LAST + 1.5 ? 0.50 : outer(u1 + LOOP)), y0 = height(u0), y1 = height(u1), l0 = u0 < LOOP ? -0.02 : height(u0 - LOOP), l1 = u1 < LOOP ? -0.02 : height(u1 - LOOP), a0 = u0 * STEP * o0, a1 = u1 * STEP * o1;
    m.use(stone, 0.55).quad(at(u0, o0, y0), at(u1, o1, y1), at(u1, i1, y1), at(u0, i0, y0), [[a0, 0], [a1, 0], [a1, 0.6], [a0, 0.6]], [1, 0.45]);
    const zb = Math.min(0.075, (y0 - l0) * 0.4); m.use(brick).quad(at(u0, o0, l0), at(u1, o1, l1), at(u1, o1, y1 - zb), at(u0, o0, y0 - zb), [[a0, l0], [a1, l1], [a1, y1], [a0, y0]], [0.4, 0.95]);
    m.use(zellige, 15).quad(at(u0, o0 + 0.004, y0 - zb), at(u1, o1 + 0.004, y1 - zb), at(u1, o1 + 0.004, y1), at(u0, o0 + 0.004, y0), [[a0, 0], [a1, 0], [a1, zb], [a0, zb]]);
    m.use(RIM, clamp(Math.round((u0 + u1) / 2), 0, LAST)); m.quad(at(u0, o0 + 0.018, y0 - 0.010), at(u1, o1 + 0.018, y1 - 0.010), at(u1, o1 + 0.018, y1 + 0.016), at(u0, o0 + 0.018, y0 + 0.016)); m.quad(at(u0, o0 + 0.018, y0 + 0.016), at(u1, o1 + 0.018, y1 + 0.016), at(u1, o1 - 0.018, y1 + 0.016), at(u0, o0 - 0.018, y0 + 0.016));
  }
  // Sarw w fanous bin d-dyour
  for (let i = 0; i < LAST; i++) {
    const u = i + 0.5, y = height(u); if ((i * 7) % 3 !== 1) { const [x, , z] = at(u, radius(u) - 0.20, 0), h = 0.24 + 0.05 * ((i * 5) % 4); m.in(x, y, z, 0, () => m.use(leaf, 0.25).lathe([[0.004, 0], [0.040, h * 0.20], [0.044, h * 0.42], [0.026, h * 0.76], [0.002, h]], 7, { ao: 0.6 })); }
    if (i % 2 === 0) { const [x, , z] = at(u, outer(u) - 0.035, 0); m.in(x, y, z, 0, () => { m.use(brass).lathe([[0.012, 0], [0.005, 0.02], [0.005, 0.085]], 5); m.use(glow, 5).in(0, 0.085, 0, 0, () => m.ball(0.017, 6)); }); }
  }
  // 9emma: jame3 sghir b som3a
  const ys = height(LAST) + 0.17; m.use(brick).lathe([[0.54, height(LAST) - 0.42], [0.50, ys - 0.06]], 24, { ao: 0.6 }); m.use(zellige, 14).lathe([[0.505, ys - 0.06], [0.505, ys]], 24); m.use(brass).lathe([[0.52, ys - 0.008], [0.52, ys + 0.012], [0.49, ys + 0.012]], 24); m.use(stone, 0.8).disc(0.51, ys, 24);
  m.in(0, ys, 0, 0.25 * sign, () => {
    m.in(-0.02 * sign, 0, 0.02, 0, () => { m.use(plaster, 0.1).box(0.50, 0.24, 0.40); for (let k = 0; k < 4; k++) m.in(0, 0, 0, (k * Math.PI) / 2, () => { const w = k % 2 ? 0.40 : 0.50, z = k % 2 ? 0.25 : 0.20; m.in(0, 0, z + 0.004, 0, () => { m.arcade(w, 0.24, (k % 2 ? [-0.12, 0, 0.12] : [-0.18, -0.06, 0.06, 0.18]).map((x) => ({ x, w: 0.085, h: 0.165, lit: 6 })), { deep: 0.003, every: 4 }); m.use(plaster, 0.1).in(0, 0.24, -0.01, 0, () => m.merlons(w, 0.035, 8)); }); }); m.use(stone).in(0, 0.24, 0, 0, () => m.quad([-0.25, 0, 0.2], [0.25, 0, 0.2], [0.25, 0, -0.2], [-0.25, 0, -0.2])); m.in(0, 0.24, 0, 0, () => { m.use(zellige, 16).lathe([[0.145, 0], [0.145, 0.055]], 16); m.use(tile).in(0, 0.055, 0, 0, () => m.dome(0.150, 0.165, 18, 6, 0.6)); m.use(brass).lathe([[0.005, 0.21], [0.018, 0.235], [0.005, 0.26], [0.012, 0.275], [0.001, 0.33]], 7); }); });
    m.down(0.30 * sign, 0, -0.14, 0, 0.86); minaret(m); m.up();
  });
  // Jazira: 7afa d r-rkham w derja f l-ma
  m.use(PLUS.floor, 2).disc(2.02, -0.022, 48); m.use(PLUS.white).lathe([[2.10, -0.10], [2.10, -0.012], [1.99, -0.012], [1.99, -0.03]], 64); m.use(zellige, 9).lathe([[2.07, -0.30], [2.07, -0.10]], 64); m.use(brass).lathe([[2.095, -0.112], [2.095, -0.098]], 64); m.use(brick).lathe([[2.30, -0.60], [2.30, -0.24], [2.06, -0.24]], 48);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13; m.in(Math.sin(a) * 2.18, -0.24, Math.cos(a) * 2.18, a, () => { m.use(stone).box(0.07, 0.07, 0.07); m.use(glow, 5).in(0, 0.07, 0, 0, () => m.box(0.05, 0.075, 0.05, { ao: 1 })); m.use(brass).in(0, 0.145, 0, 0, () => m.hip(0.09, 0.09, 0.055)); }); }
  return m;
};
/** Li kay-dir d-dell: j-jbel + sendou9 f blasst kol dar */
const shadowGeometry = (sign: number) => { const m = new Mason(); for (let u = 0; u < N; u++) { const a = sign * u * STEP; m.in(Math.sin(a) * (radius(u) - S * 0.46), height(u), Math.cos(a) * (radius(u) - S * 0.46), a, () => { m.box(S, S * 0.98, S * 0.9); m.in(0, S * 0.98, 0, 0, () => m.hip(S * 0.9, S * 0.8, S * 0.22)); }); } return m.build(); };

const RIM_GLOW = "if (id > 32.5) e += mix(vec3(0.05, 0.036, 0.014), vec3(1.0, 0.60, 0.20) * 3.2, uDay[int(vM.y + 0.5)]);";
const BEAM_F = "varying vec2 vUv; uniform float uTime, uBeam; void main() { float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y, w = mix(0.30, 0.75, y), a = smoothstep(w, 0.0, x) * pow(1.0 - y, 1.6) * smoothstep(0.0, 0.06, y); gl_FragColor = vec4(vec3(1.0, 0.76, 0.36) * a * uBeam * (0.9 + 0.1 * sin(uTime * 2.0)), 0.0); }";

export const makeJbal = (W: World, rtl: boolean, emit: (name: string, v: number) => void) => {
  const root = W.group(JBEL_AT.x, JY, JBEL_AT.z), sign = rtl ? 1 : -1, U = { ...W.u, uBuild: { value: 9 }, uDay: { value: new Array<number>(N).fill(0) }, uBeam: { value: 0 }, uE: { value: 0.8 } };
  const b = W.keep(bread(W.renderer, landGeometry(sign), { size: W.hill, weight: (n) => (n[1] < -0.5 ? 0.3 : 1) })), land = W.add(new Mesh(b.geo, W.keep(bodyMaterial({ ...U, ...b.u }, { head: `uniform float uDay[${N}];`, glow: RIM_GLOW }))), root, 1); W.add(new Mesh(b.live, W.keep(shineMaterial({ ...U, ...b.u }))), root, 1); const cast = W.keep(shadowGeometry(sign)); W.dell.add(land, undefined, b.full, "jbel"); W.dell.add(land, undefined, cast, "jbel");
  const mat = W.keep(W.film(masonMaterial(U, { fine: false, vert: HOUSE_V, head: HOUSE_HEAD, extra: HOUSE_X.replace("smoothstep(0.05, 0.6, d)) * 1.75", "smoothstep(0.05, 0.6, d)) * 3.6").replace("vec3(1.0, 0.74, 0.34) * (1.5", "vec3(1.0, 0.66, 0.26) * (3.2") }))), kindOf = (n: number) => (n * 7 + Math.floor(n / 6) * 2) % KINDS, slot: number[] = [];
  const kinds = Array.from({ length: KINDS }, (_, k) => { const m = house(k, false), q = W.keep(bakeMason(W.renderer, m, W.keep(m.build()), { size: Math.min(1024, W.far / 2), uniforms: U, extra: HOUSE_BAKE, live: HOUSE_LIVE })), info = new InstancedBufferAttribute(new Float32Array(N * 4), 4); [q.geo, q.live].forEach((g) => W.keep(g).setAttribute("aI", info)); const mesh = W.keep(new InstancedMesh(q.geo, W.keep(W.film(bakedMaterial({ ...U, uBake: q.uniform }, { many: true, fine: true, head: HOUSE_BH, vertHead: HOUSE_BVH, vert: HOUSE_BV, glow: HOUSE_GLOW }))), N)), lamps = W.keep(new InstancedMesh(q.live, mat, N)); lamps.instanceMatrix = mesh.instanceMatrix; [mesh, lamps].forEach((x) => W.add(x, root, 0)); mesh.count = 0; return { mesh, lamps, info, again: q.again }; });
  for (let i = 0; i < N; i++) slot[i] = kinds[kindOf(i)].mesh.count++; kinds.forEach((x) => { x.lamps.count = x.mesh.count; });
  const star = W.add(new Mesh(W.keep(kewkebGeometry()), W.mat(STAR_F, U, { side: DoubleSide })), root, 2), beam = W.add(new Mesh(W.keep(new PlaneGeometry(1, 1)), W.soft(BEAM_F, U)), root, 73);
  const m4 = new Matrix4(), r4 = new Matrix4(), v = new Vector3();
  let data: JbelData = { win: [], extra: [], sel: LAST, rtl }, first = true, clock = 0, u = 0, vel = 0, goal = 0, close = 0, shown = -1, rested = -1, dragging = false, moved = false, near = 0;
  const pop: Spring[] = Array.from({ length: N }, () => ({ x: 0, v: 0 })), pick = new Float32Array(N), place = (d: number, y: number, r: number) => m4.makeRotationY(sign * d * STEP).multiply(r4.makeTranslation(0, y, r));
  const paint = () => { for (let i = 0; i < N; i++) kinds[kindOf(i)].info.setXYZW(slot[i], data.win[i] ?? 0, data.extra[i] ?? 0, pick[i], (i * 5 + Math.floor(i / 7)) % 6); kinds.forEach((x) => { x.info.needsUpdate = true; }); };
  return {
    root, rtl, grain: b.grain, again: () => { b.again(); kinds.forEach((x) => x.again()); }, dispose: () => { W.scene.remove(root); W.dell.drop("jbel"); },
    set: (d: JbelData) => { if (first || d.sel !== data.sel) { const to = LAST - d.sel; if (first) { u = to + (W.calm ? 5 : 15) * (to > 14 ? -1 : 1); goal = to; first = false; } else if (Math.abs(to - goal) > 0.4) { goal = to; near = 3; vel = 0; } rested = d.sel; } data = d; paint(); },
    /** 9rab dar l l-lamsa (x, y: -1 .. 1). show: monde -> chacha */
    pick: (x: number, y: number, w: number, aspect: number, yaw: number, show: (v: Vector3) => Vector3): [string, number] | null => { let best = 0, hit = -1; for (let i = 0; i < N; i++) { const d = LAST - i, a = sign * d * STEP, f = Math.cos(a - yaw); if (f < -0.05) continue; const r = radius(d) - S * 0.2; show(v.set(Math.sin(a) * r, height(d) + S * 0.55, Math.cos(a) * r).add(root.position)); const l = Math.hypot(v.x - x, (v.y - y) / aspect) * (w / 2), s = (46 - l) * (0.6 + 0.4 * f); if (s > best) { best = s; hit = i; } } return hit < 0 ? null : ["day", hit]; },
    /** Kay-rejje3: yaw d l-camera, 3louw, w wach 9rib */
    frame: (dt: number, t: number, on: boolean, hand: { drag: number; pull: number; w: number; down: boolean; span: number }) => {
      if (on) clock += dt; let live = on && clock < 3.4;
      if (on && hand.down && Math.abs(hand.pull) > 3) dragging = moved = true; if (!hand.down || !on) dragging = false;
      if (dragging) { const px = (hand.w / hand.span) * STEP * radius(u), d = (-sign * hand.drag) / Math.max(24, px), soft = u + d < 0 || u + d > LAST ? 0.3 : 1; u += d * soft; vel = mix(vel, (d * soft) / Math.max(dt, 0.004), 0.35); goal = clamp(Math.round(u), 0, LAST); near = 3; live = true; }
      else if (Math.abs(vel) > 2.2 && u > 0 && u < LAST) { u += vel * dt; vel = damp(vel, 0, 2.8, dt); goal = clamp(Math.round(u + vel * 0.12), 0, LAST); live = true; }
      else { vel = 0; const was = u; if (on) u = damp(u, goal, clock < 3 ? 1.9 : 4.2, dt); if (Math.abs(u - was) > 6e-4) live = true; if (moved && Math.abs(u - goal) < 0.12) { moved = false; const day = LAST - goal; if (day !== rested) { rested = day; emit("rest", day); } } }
      const cur = LAST - clamp(Math.round(clock < 2.6 && !dragging ? goal : u), 0, LAST); if (on && cur !== shown) { shown = cur; emit("day", cur); } near -= dt; close = damp(close, near > 0 ? 1 : 0, near > 0 ? 3 : 1.4, dt); if (close > 0.01 && close < 0.99) live = true;
      let dirty = false; for (let i = 0; i < N; i++) {
        const day = LAST - i, p = pop[i], go = clock > 0.2 + i * (W.calm ? 0.02 : 0.05); if (spring(p, go ? 1 : 0, 80, 9, dt)) live = live || on; const was = pick[i]; pick[i] = damp(pick[i], i === cur ? 1 : 0, 9, dt); if (Math.abs(was - pick[i]) > 1e-3) dirty = true; const s = S * (1 + 0.24 * pick[i]); place(day, height(day), radius(day) + 0.05 * pick[i]).multiply(r4.makeScale(s, s * Math.max(0.001, p.x) * (1 + 0.05 * ((i * 5) % 3)), s)); kinds[kindOf(i)].mesh.setMatrixAt(slot[i], m4);
        let n = 0; for (let k = 0; k < 6; k++) n += ((data.win[i] ?? 0) >> k) & 1; const to = go ? n / 6 : 0, x = U.uDay.value[day]; U.uDay.value[day] = damp(x, to, 5, dt); if (Math.abs(x - to) > 0.01) live = live || on;
      }
      if (dirty) paint(); kinds.forEach((x) => { x.mesh.instanceMatrix.needsUpdate = true; });
      const uu = clamp(u, 0, LAST), a = sign * uu * STEP, r = radius(uu) - S * 0.42, up = ease((clock - 1.6) / 0.8), uy = height(uu); star.position.set(Math.sin(a) * r, uy + S * 1.95 + 0.02 * Math.sin(t * 2.2), Math.cos(a) * r); star.rotation.y = t * 1.1; star.scale.setScalar(0.62 * up); U.uBeam.value = 0.75 * up; beam.position.set(Math.sin(a) * r, uy + S * 0.8 + 0.62, Math.cos(a) * r); beam.rotation.y = sign * u * STEP; beam.scale.set(0.62, 1.5, 1);
      return { live, yaw: sign * u * STEP, up: uy, close, intro: 1 - ease(clock / 2.4) };
    },
  };
};
export type Jbal = ReturnType<typeof makeJbal>;
