// "Jbel d t-tlatin yum": 30 dar 3la tri9 kat-tla3 dayra b j-jbel. L-yum l-te7t, w kol ma tle3ti kat-rje3 l-lour f l-we9t, 7ta l jame3 sghir f l-9emma.
//  - L-yed kat-dewwer j-jbel = kat-mchi bin l-iyam: d-dar li 9eddam hiya n-nhar l-mekhtar (kewkeb d dhab fo9ha), w l-camera kat-tla3 m3aha
//  - 7afat t-tri9 = khit d dow: kol nhar kay-t-dwa 3la 9ed rak3ato (uDay)
//  - Lamsa 3la chi dar -> pick() -> n-nhar dyalha
import { BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3, Group } from "three";
import { Spring, clamp, damp, ease, mix, newBin, spring } from "../kit";
import { Baked, bakeMason, bakedMaterial } from "../bake";
import { Mason, MAT, masonMaterial } from "../mason";
import { minaret } from "../salat/masjid";
import type { StageHand, StageMake, StagePiece } from "../stage";
import { newShade } from "../sunlight";
import { toolbox } from "../today/studio";
import { HOUSE_BAKE, HOUSE_BH, HOUSE_BV, HOUSE_BVH, HOUSE_GLOW, HOUSE_HEAD, HOUSE_LIVE, HOUSE_V, HOUSE_X, KINDS, house } from "./dyour";
import { STAR_F, drop, kewkebGeometry } from "./qaida";

/** Kolchi mn l-9dim (0) l l-yum (29). win: 6 bits d r-rawatib, extra: ch7al mn nafila zayda, sel: n-nhar l-mekhtar */
export interface JbelData { win: number[]; extra: number[]; sel: number; dir: string }
const N = 30, LAST = N - 1, TURNS = 1.75, STEP = (Math.PI * 2 * TURNS) / LAST, LOOP = LAST / TURNS, S = 0.36;
const { zellige, brass, water, leaf, stone, brick, tile, plaster, glow, wood } = MAT, RIM = 27;
/** u = 0 l-yum (l-te7t), 29 = 9bel chher (l-fo9) */
const radius = (u: number) => mix(1.74, 0.80, u / LAST), height = (u: number) => mix(0.02, 1.16, Math.max(0, u) / LAST), lip = (u: number) => radius(u) + 0.15, /** L-bdya d t-tri9 kat-dkhel f j-jbel chwiya b chwiya */ outer = (u: number) => (u < -0.4 ? mix(lip(u), lip(u + LOOP), ease((-0.4 - u) / 1.9)) : lip(u));

const landGeometry = (sign: number, lite: boolean) => {
  const m = new Mason(), q = lite ? 2 : 3, at = (u: number, r: number, y: number): [number, number, number] => { const a = sign * u * STEP; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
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
    m.in(-0.02 * sign, 0, 0.02, 0, () => { m.use(plaster, 0.1).box(0.50, 0.24, 0.40); for (let k = 0; k < 4; k++) m.in(0, 0, 0, (k * Math.PI) / 2, () => { const w = k % 2 ? 0.40 : 0.50, z = k % 2 ? 0.25 : 0.20; m.in(0, 0, z + 0.004, 0, () => { m.arcade(w, 0.24, (k % 2 ? [-0.12, 0, 0.12] : [-0.18, -0.06, 0.06, 0.18]).map((x) => ({ x, w: 0.085, h: 0.165, lit: 6 })), { deep: 0.003, every: 6 }); m.use(plaster, 0.1).in(0, 0.24, -0.01, 0, () => m.merlons(w, 0.035, 8)); }); }); m.use(stone).in(0, 0.24, 0, 0, () => m.quad([-0.25, 0, 0.2], [0.25, 0, 0.2], [0.25, 0, -0.2], [-0.25, 0, -0.2])); m.in(0, 0.24, 0, 0, () => { m.use(zellige, 16).lathe([[0.145, 0], [0.145, 0.055]], 16); m.use(tile).in(0, 0.055, 0, 0, () => m.dome(0.150, 0.165, 18, 6, 0.6)); m.use(brass).lathe([[0.005, 0.21], [0.018, 0.235], [0.005, 0.26], [0.012, 0.275], [0.001, 0.33]], 7); }); });
    m.down(0.30 * sign, 0, -0.14, 0, 0.86); minaret(m); m.up();
  });
  // 7awd d l-ma dayer b j-jbel + l-9a3ida
  m.use(water).disc(1.99, -0.045, 48); m.use(stone, 0.8).lathe([[1.98, -0.06], [1.98, 0.0], [2.07, 0.0], [2.07, -0.03]], 56); m.use(brass).lathe([[2.085, -0.045], [2.085, -0.015]], 56); m.use(zellige, 7).lathe([[2.06, -0.20], [2.06, -0.045]], 56); m.use(brass).lathe([[2.095, -0.235], [2.095, -0.20]], 56); m.use(wood).lathe([[1.75, -0.31], [2.08, -0.225]], 40); drop(m, 1.55, -0.30, 1.0, 5);
  return m.sortFront((x, _, z) => Math.hypot(x, z));
};
/** Li kay-dir d-dell: j-jbel + sendou9 f blasst kol dar */
const shadowGeometry = (sign: number) => { const m = new Mason(); for (let u = 0; u < N; u++) { const a = sign * u * STEP; m.in(Math.sin(a) * (radius(u) - S * 0.46), height(u), Math.cos(a) * (radius(u) - S * 0.46), a, () => { m.box(S, S * 0.98, S * 0.9); m.in(0, S * 0.98, 0, 0, () => m.hip(S * 0.9, S * 0.8, S * 0.22)); }); } return m.build(); };
/** 7afat t-tri9: kol nhar kay-dwi 3la 9ed rak3ato */
const RIM_GLOW = "if (id > 26.5) e = mix(vec3(0.10, 0.075, 0.03), vec3(1.0, 0.68, 0.26) * 1.7, uDay[int(vM.y + 0.5)]);";
const BEAM_F = "varying vec2 vUv; uniform float uTime, uE; void main() { float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y, w = mix(0.30, 0.75, y), a = smoothstep(w, 0.0, x) * pow(1.0 - y, 1.6) * smoothstep(0.0, 0.06, y); gl_FragColor = vec4(vec3(1.0, 0.76, 0.36) * a * uE * (0.9 + 0.1 * sin(uTime * 2.0)), 0.0); }";
const AURA_F = "varying vec2 vUv; uniform float uTime; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q); vec3 c = vec3(0.055, 0.215, 0.150) * exp(-d * d * 7.0) * smoothstep(1.0, 0.4, d); vec2 g = q * 17.0, i = floor(g); float r = hash21(i), s = smoothstep(0.10, 0.0, length(fract(g) - 0.5 - 0.3 * (vec2(r, hash21(i + 7.0)) - 0.5))) * step(0.80, r) * (0.55 + 0.45 * sin(uTime * (0.6 + r) + r * 40.0)); c += vec3(0.95, 0.88, 0.62) * s * smoothstep(0.85, 0.40, d) * smoothstep(-0.5, 0.2, q.y) * 0.75; gl_FragColor = vec4(c, 0.0); }";

export const makeJbel: StageMake<JbelData> = (env): StagePiece<JbelData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new PerspectiveCamera(24, 1, 0.5, 60), root = new Group(), lite = env.lite, V3 = (x: number, y: number, z: number) => ({ value: new Vector3(x, y, z) }); scene.add(root);
  const geo = { land: new BufferGeometry(), cast: new BufferGeometry() }, caster = new Mesh(geo.cast), land = new Mesh<BufferGeometry>(geo.land), shiny = new Mesh<BufferGeometry>(geo.land); let baked: Baked | null = null; let shade = newShade(env.renderer, [], 64), sign = 0;
  const G = { uTime: T.time, uSunCol: V3(0.66, 0.68, 0.52), uSky: V3(0.150, 0.225, 0.185), uFloor: V3(0.090, 0.085, 0.045), uShade: { value: null as unknown }, uShadeM: { value: new Matrix4() }, uShadeK: { value: shade.uniforms.uShadeK.value }, uSun: { value: new Vector3() }, uScale: { value: 1.5 }, uNight: { value: 1 }, uLit: { value: new Array<number>(16).fill(1.1) }, uPlaster: V3(0.82, 0.71, 0.50), uPlasterB: V3(0.62, 0.48, 0.29), uDay: { value: new Array<number>(N).fill(0) }, uE: { value: 0 }, uBake: { value: null as unknown } }, big = env.renderer.capabilities.maxTextureSize, HEAD_L = `uniform float uDay[${N}];`;
  land.material = bin.keep(bakedMaterial(G, { fine: !lite, head: HEAD_L, glow: RIM_GLOW })); shiny.material = bin.keep(masonMaterial(G, { fine: false })); [land, shiny].forEach((x) => { x.frustumCulled = false; x.renderOrder = 1; root.add(x); }); // d-dyour l-lewwel: li mora-hom kay-t-khbba
  const mat = bin.keep(masonMaterial(G, { fine: false, vert: HOUSE_V, head: HOUSE_HEAD, extra: HOUSE_X })), kindOf = (n: number) => (n * 7 + Math.floor(n / 6) * 2) % KINDS, slot: number[] = [], kinds = Array.from({ length: KINDS }, (_, k) => { const m = house(k, true), b = bin.keep(bakeMason(env.renderer, m, bin.keep(m.build()), { size: lite ? 512 : 1024, uniforms: G, extra: HOUSE_BAKE, live: HOUSE_LIVE })), info = new InstancedBufferAttribute(new Float32Array(N * 4), 4); [b.geo, b.live].forEach((g) => bin.keep(g).setAttribute("aI", info)); const mesh = bin.keep(new InstancedMesh(b.geo, bin.keep(bakedMaterial({ ...G, uBake: b.uniform }, { many: true, head: HOUSE_BH, vertHead: HOUSE_BVH, vert: HOUSE_BV, glow: HOUSE_GLOW })), N)), lamps = bin.keep(new InstancedMesh(b.live, mat, N)); lamps.instanceMatrix = mesh.instanceMatrix; [mesh, lamps].forEach((x) => { x.frustumCulled = false; root.add(x); }); mesh.count = 0; return { mesh, lamps, info, again: b.again }; });
  for (let i = 0; i < N; i++) slot[i] = kinds[kindOf(i)].mesh.count++;
  kinds.forEach((x) => { x.lamps.count = x.mesh.count; });
  const star = new Mesh(bin.keep(kewkebGeometry()), T.mat(STAR_F, { uE: { value: 0.8 } }, { ...T.two })); star.frustumCulled = false; root.add(star);
  const plane = bin.keep(new PlaneGeometry(1, 1)), beam = new Mesh(plane, T.mat(BEAM_F, { uE: G.uE }, T.soft)), aura = new Mesh(plane, T.mat(AURA_F, {}, T.soft)); [beam, aura].forEach((x, i) => { x.frustumCulled = false; x.renderOrder = i ? -10 : 8; scene.add(x); });
  const build = (dir: string) => {
    const s = dir === "rtl" ? 1 : -1; if (s === sign) return; sign = s; [land.geometry, geo.cast].forEach((g) => g.dispose()); geo.land.dispose(); shiny.geometry.dispose(); baked?.dispose(); const m = landGeometry(s, lite), full = m.build(); geo.land = full;
    baked = bakeMason(env.renderer, m, full, { size: !lite && big >= 8192 ? 4096 : big >= 2048 ? 2048 : 1024, uniforms: G, extra: "else if (id > 26.5) { col = BRASS * 0.45; }", weight: (n) => (n[1] < -0.5 ? 0.3 : 1) }); land.geometry = baked.geo; shiny.geometry = baked.live; G.uBake.value = baked.uniform.value; geo.cast = shadowGeometry(s); caster.geometry = geo.cast;
    shade.dispose(); shade = newShade(env.renderer, [{ geo: full, like: root }, { geo: geo.cast, like: root }], lite ? 768 : 1536); G.uShade.value = shade.uniforms.uShade.value; G.uShadeK.value = shade.uniforms.uShadeK.value; G.uSun.value = shade.uniforms.uSun.value; stamp = NaN;
  };
  const sun = new Vector3(-0.60, 0.74, 0.62).normalize(), mid = new Vector3(0, 0.7, 0), m4 = new Matrix4(), r4 = new Matrix4(), castM = new Matrix4(), castInv = new Matrix4(), v = new Vector3();
  let data: JbelData = { win: [], extra: [], sel: LAST, dir: "ltr" }, first = true, clock = 0, stamp = NaN, dist = 12, w = 1, aspect = 1, u = 0, vel = 0, goal = 0, close = 0, shown = -1, rested = -1, dragging = false, moved = false, near = 0;
  const pop: Spring[] = Array.from({ length: N }, () => ({ x: 0, v: 0 })), pick = new Float32Array(N), place = (d: number, y: number, r: number) => m4.makeRotationY(sign * d * STEP).multiply(r4.makeTranslation(0, y, r));
  const paint = () => { for (let i = 0; i < N; i++) kinds[kindOf(i)].info.setXYZW(slot[i], data.win[i] ?? 0, data.extra[i] ?? 0, pick[i], (i * 5 + Math.floor(i / 7)) % 6); kinds.forEach((x) => { x.info.needsUpdate = true; }); };
  return {
    scene, cam,
    set: (d) => { if (first || d.sel !== data.sel) { const to = LAST - d.sel; if (first) { u = to + (env.calm ? 5 : 15) * (to > 14 ? -1 : 1); goal = to; first = false; } else if (Math.abs(to - goal) > 0.4) { goal = to; near = 3; vel = 0; } rested = d.sel; } data = d; build(d.dir); paint(); },
    size: (a, b) => { w = a; aspect = a / b; cam.aspect = aspect; cam.updateProjectionMatrix(); const t = 2 * Math.tan((cam.fov * Math.PI) / 360); dist = Math.max(4.36 / (t * aspect), 3.95 / t); stamp = NaN; shade.stale(); },
    pick: (x, y) => {
      let best = 0.0, hit = -1; root.updateMatrixWorld(true); const unit = 2 / (w / 2); // px -> NDC
      for (let i = 0; i < N; i++) { const d = LAST - i, a = sign * d * STEP + root.rotation.y, f = Math.cos(a); if (f < -0.05) continue; const r = radius(d) - S * 0.2; v.set(Math.sin(a) * r, root.position.y + height(d) + S * 0.55, f * r).project(cam); const l = Math.hypot(v.x - x, (v.y - y) / aspect) / unit * 2, s = (46 - l) * (0.6 + 0.4 * f); if (s > best) { best = s; hit = i; } }
      return hit < 0 ? null : ["day", hit];
    },
    frame: (dt, t, hand: StageHand) => {
      T.time.value = t; clock += dt; let live = clock < 3.4; const calm = env.calm;
      // ---- L-yed = safar bin l-iyam
      if (hand.down && Math.abs(hand.pull) > 3) dragging = moved = true; if (!hand.down) dragging = false;
      if (dragging) { const px = (w / 4.36) * STEP * radius(u), d = (-sign * hand.dx) / Math.max(24, px), soft = (u + d < 0 || u + d > LAST) ? 0.3 : 1; u += d * soft; vel = mix(vel, (d * soft) / Math.max(dt, 0.004), 0.35); goal = clamp(Math.round(u), 0, LAST); near = 3; live = true; }
      else if (Math.abs(vel) > 2.2 && u > 0 && u < LAST) { u += vel * dt; vel = damp(vel, 0, 2.8, dt); goal = clamp(Math.round(u + vel * 0.12), 0, LAST); live = true; }
      else { vel = 0; const was = u; u = damp(u, goal, clock < 3 ? 1.9 : 4.2, dt); if (Math.abs(u - was) > 6e-4) live = true; if (moved && Math.abs(u - goal) < 0.12) { moved = false; const day = LAST - goal; if (day !== rested) { rested = day; env.emit("rest", day); } } }
      const cur = LAST - clamp(Math.round(clock < 2.6 && !dragging ? goal : u), 0, LAST); if (cur !== shown) { shown = cur; env.emit("day", cur); }
      near -= dt; close = damp(close, near > 0 ? 1 : 0, near > 0 ? 3 : 1.4, dt); if (close > 0.01 && close < 0.99) live = true;
      const intro = 1 - ease(clock / 2.4), scroll = clamp(hand.scroll), yaw = -sign * u * STEP + Math.sin(t * 0.45) * 0.10 * (dragging ? 0.2 : 1) + sign * -scroll * 0.7; root.rotation.y = yaw; root.position.y = Math.sin(t * 0.7) * 0.022; root.updateMatrixWorld(true);
      const uy = height(clamp(u, 0, LAST)), pitch = mix(0.40, 0.33, uy) + scroll * 0.35 + hand.lookY * 0.05, az = hand.lookX * 0.10, d = dist * mix(1, 0.84, close) * (1 + intro * 0.12), ty = mix(0.62, 0.42 + uy * 0.85, close * 0.75); cam.position.set(Math.sin(az) * Math.cos(pitch) * d, ty + Math.sin(pitch) * d, Math.cos(az) * Math.cos(pitch) * d); cam.lookAt(0, ty, 0); cam.updateMatrixWorld(true);
      // ---- D-dell (local: kay-t-3awd ghir kol chwiya d d-dawra)
      const mark = Math.round(yaw / (lite ? 0.05 : 0.016)); if (mark !== stamp) { stamp = mark; mid.y = 0.75 + root.position.y; shade.cast(sun, mid, 2.45, mark); castM.copy(shade.uniforms.uShadeM.value as Matrix4); castInv.copy(root.matrixWorld); }
      G.uShadeM.value.copy(castM).multiply(castInv).multiply(r4.copy(root.matrixWorld).invert());
      // ---- D-dyour: kay-tl3o mn l-9dim l l-yum
      let dirty = false; for (let i = 0; i < N; i++) {
        const day = LAST - i, p = pop[i], go = clock > 0.2 + i * (calm ? 0.02 : 0.05); if (spring(p, go ? 1 : 0, 80, 9, dt)) live = true; const was = pick[i]; pick[i] = damp(pick[i], i === cur ? 1 : 0, 9, dt); if (Math.abs(was - pick[i]) > 1e-3) dirty = true;
        const s = S * (1 + 0.24 * pick[i]); place(day, height(day), radius(day) + 0.05 * pick[i]).multiply(r4.makeScale(s, s * Math.max(0.001, p.x) * (1 + 0.05 * ((i * 5) % 3)), s)); kinds[kindOf(i)].mesh.setMatrixAt(slot[i], m4);
        let n = 0; for (let b = 0; b < 6; b++) n += ((data.win[i] ?? 0) >> b) & 1; const to = go ? n / 6 : 0, x = G.uDay.value[day]; G.uDay.value[day] = damp(x, to, 5, dt); if (Math.abs(x - to) > 0.01) live = true;
      }
      if (dirty) paint(); kinds.forEach((x) => { x.mesh.instanceMatrix.needsUpdate = true; });
      // ---- L-kewkeb fo9 n-nhar l-mekhtar
      const uu = clamp(u, 0, LAST), a = sign * uu * STEP, r = radius(uu) - S * 0.42, up = ease((clock - 1.6) / 0.8), sy = uy + S * 1.95 + 0.02 * Math.sin(t * 2.2); star.position.set(Math.sin(a) * r, sy, Math.cos(a) * r); star.rotation.y = t * 1.1; star.scale.setScalar(0.62 * up); G.uE.value = 0.75 * up;
      v.set(Math.sin(a + yaw) * r, root.position.y + uy + S * 0.8 + 0.62, Math.cos(a + yaw) * r); beam.position.copy(v); beam.scale.set(0.62, 1.5, 1); aura.position.copy(cam.position).setY(cam.position.y - ty).multiplyScalar(-2.7 / d); aura.position.y += ty + 0.1; aura.scale.set(7.2, 7.2, 1); aura.quaternion.copy(cam.quaternion);
      return live;
    },
    restore: () => { baked?.again(); kinds.forEach((x) => x.again()); },
    dispose: () => { [geo.land, land.geometry, shiny.geometry].forEach((g) => g.dispose()); baked?.dispose(); geo.cast.dispose(); shade.dispose(); bin.empty(); T.empty(); },
  };
};
