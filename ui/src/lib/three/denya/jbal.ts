// "J-jbel d t-tlatin yum" f d-denya: jazira b 30 dar 3la tri9 kat-tla3 dayra. L-yum l-te7t, w kol ma tle3ti kat-rje3 l-lour f l-we9t, 7ta l jame3 sghir f l-9emma.
//  - L-yed = safar bin l-iyam: l-camera kat-dour b j-jbel (w d-denya kamla mora-h), n-nhar li 9eddam howa l-mekhtar (kewkeb d dhab fo9o)
//  - 7afat t-tri9 = khit d dow: kol nhar kay-t-dwa 3la 9ed rak3ato
import { BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { Spring, clamp, damp, ease, mix, spring } from "../kit";
import { Mason } from "../mason";
import { STAR_F, kewkebGeometry } from "../nawafil/qaida";
import { shineMaterial } from "./khebz";
import { Cooked, castMaterial, skin, unpack } from "./mjessem";
import type { World } from "./world";

/** Kolchi mn l-9dim (0) l l-yum (29). win: 6 bits d r-rawatib, extra: ch7al mn nafila zayda, sel: n-nhar l-mekhtar */
export interface JbelData { win: number[]; extra: number[]; sel: number; rtl: boolean }
export const JBEL_AT = new Vector3(13.6, 0, -4.2), JY = 0.26;
const N = 30, LAST = N - 1, TURNS = 1.75, STEP = (Math.PI * 2 * TURNS) / LAST, S = 0.36, KINDS = 3;
/** u = 0 l-yum (l-te7t), 29 = 9bel chher (l-fo9) */
const radius = (u: number) => mix(1.74, 0.80, u / LAST), height = (u: number) => mix(0.02, 1.16, Math.max(0, u) / LAST);

/** Li kay-dir d-dell: j-jbel + sendou9 f blasst kol dar */
const shadowGeometry = () => { const m = new Mason(); for (let u = 0; u < N; u++) { const a = u * STEP; m.in(Math.sin(a) * (radius(u) - S * 0.46), height(u), Math.cos(a) * (radius(u) - S * 0.46), a, () => { m.box(S, S * 0.98, S * 0.9); m.in(0, S * 0.98, 0, 0, () => m.hip(S * 0.9, S * 0.8, S * 0.22)); }); } return m.build(); };

// ---- L-mjessam d Blender (tools/denya/jbel.py): "land" (j-jbel, jame3, jazira), k0..k2 (3 dyour), pot (m7be9). M-sawb l sign = +1, l-khor f l-mraya
/** Khit d dow 3la 7afat t-tri9: vM.y = 100 + nhar */
const RIM_GLOW = "if (id > 3.5 && id < 4.5 && vM.y > 99.5) { c = vec3(0.45, 0.30, 0.11) * (uSunCol * 0.25 + uSky); e = mix(vec3(0.05, 0.036, 0.014), vec3(1.0, 0.60, 0.20) * 3.2, uDay[int(vM.y - 99.5)]); }";
// aI (kol dar): x = bits d ch-chrajem, y = ch7al mn nafila zayda, z = m-khtara (0 .. 1), w = loun
const HOME = { world: "modelMatrix * instanceMatrix", vertHead: "attribute vec4 aI; varying vec4 vI; flat varying vec3 vK, vG, vH; varying float vW;", head: "varying vec4 vI; flat varying vec3 vK, vG, vH; varying float vW;" };
const HOME_V = "vI = aI; float k = mod(aI.w, 8.0); vK = k < 0.5 ? vec3(0.80, 0.68, 0.46) : k < 1.5 ? vec3(0.150, 0.420, 0.300) : k < 2.5 ? vec3(0.74, 0.60, 0.38) : k < 3.5 ? vec3(0.090, 0.300, 0.210) : k < 4.5 ? vec3(0.62, 0.70, 0.54) : vec3(0.86, 0.78, 0.58); vG = step(0.5, mod(floor(aI.x / vec3(1.0, 2.0, 4.0) + 0.001), 2.0)); vH = step(0.5, mod(floor(aI.x / vec3(8.0, 16.0, 32.0) + 0.001), 2.0));";
/** L-loun d l-7it (vW) w d-dow mn ch-chrajem 3lih: 3 a3mida x 2 sfouf m-9soumin */
const HOME_GLOW = "if (vW > 0.5) col = pow(col, vec3(1.15)) * vK * 1.45; if (vO.z > -0.03) { vec3 x = vO.x - vec3(-0.27, 0.0, 0.27); vec2 y = vO.y - vec2(0.70, 0.44); vec3 a = 1.0 / (1.0 + x * x * 30.0); vec2 q = 1.0 / (1.0 + y * y * 30.0); a *= a; q *= q; e += col * vec3(1.0, 0.56, 0.20) * (dot(vG, a) * q.x + dot(vH, a) * q.y) * 1.25; } e += col * vec3(1.0, 0.58, 0.22) * vI.z * 0.34;";
const PANE = "if (id > 3.5 && id < 4.5) { if (vM.y > 5.5) { c = vec3(0.0); e = vec3(1.0, 0.66, 0.26) * (3.2 + 0.9 * pow(max(dot(N, V), 0.0), 2.0)); } else { float on = step(0.5, mod(floor(vI.x / exp2(floor(vM.y + 0.5)) + 0.001), 2.0)), d = length((p - vec2(0.0, 0.42)) * vec2(1.0, 0.8)); vec2 g = abs(fract(p * 3.0) - 0.5); c = vec3(0.008, 0.026, 0.019) * uSky; e = on * mix(vec3(1.0, 0.72, 0.30), vec3(1.0, 0.46, 0.10), smoothstep(0.05, 0.6, d)) * 3.6 * (0.75 + 0.25 * step(0.07, min(g.x, g.y))) * (0.95 + 0.05 * sin(uTime * 2.7 + vI.w * 3.0)); } }";
const many = (m: ShaderMaterial) => { m.vertexShader = m.vertexShader.replace("modelMatrix * vec4(p, 1.0)", "modelMatrix * instanceMatrix * vec4(p, 1.0)").replace("mat3 r = mat3(modelMatrix);", "mat3 r = mat3(modelMatrix) * mat3(instanceMatrix);"); return m; };
const BEAM_F = "varying vec2 vUv; uniform float uTime, uBeam; void main() { float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y, w = mix(0.30, 0.75, y), a = smoothstep(w, 0.0, x) * pow(1.0 - y, 1.6) * smoothstep(0.0, 0.06, y); gl_FragColor = vec4(vec3(1.0, 0.76, 0.36) * a * uBeam * (0.9 + 0.1 * sin(uTime * 2.0)), 0.0); }";

export const makeJbal = (W: World, src: Cooked, rtl: boolean, emit: (name: string, v: number) => void) => {
  const root = W.group(JBEL_AT.x, JY, JBEL_AT.z), U = { ...W.u, uBuild: { value: 9 }, uDay: { value: new Array<number>(N).fill(0) }, uBeam: { value: 0 }, uE: { value: 0.8 } };
  const b = W.keep(skin(W.renderer, src, { size: W.mid, fine: W.hill })), Q = { ...U, ...b.u }, part = (n: string) => W.keep(unpack(src.glb, n)!), body = W.group(0, 0, 0); root.add(body); let sign = 1; const turn = (r: boolean) => { sign = r ? 1 : -1; body.scale.x = sign; body.updateMatrixWorld(true); W.dell.stale(); };
  const land = W.add(new Mesh(part("stone_land"), W.keep(castMaterial(Q))), body, 1); W.add(new Mesh(part("live_land"), W.keep(shineMaterial(U, { head: `uniform float uDay[${N}];`, glow: RIM_GLOW }))), body, 1); W.dell.add(land, undefined, undefined, "jbel"); W.dell.add(land, undefined, W.keep(shadowGeometry()), "jbel"); turn(rtl);
  const kindOf = (n: number) => (n * 7 + Math.floor(n / 6) * 2) % KINDS, slot: number[] = [], wall = W.keep(castMaterial(Q, { ...HOME, vert: `${HOME_V} vW = step(abs(aT.w), 0.75);`, glow: HOME_GLOW })), shiny = many(W.keep(shineMaterial(U, { vertHead: "attribute vec4 aI; varying vec4 vI;", vert: "vI = aI;", head: "varying vec4 vI;", glow: PANE })));
  shiny.vertexShader = shiny.vertexShader.replace("vI = aI;", "vI = aI; if (aM.x > 3.5 && aM.x < 4.5 && aM.y > 5.5 && aI.x < 62.5) p = vec3(0.0, 0.5, -0.4);");
  const kinds = Array.from({ length: KINDS }, (_, k) => { const info = new InstancedBufferAttribute(new Float32Array(N * 4), 4), make = (g: BufferGeometry, m: ShaderMaterial) => { g.setAttribute("aI", info); return W.add(W.keep(new InstancedMesh(g, m, N)), root, 0); }, mesh = make(part(`stone_k${k}`), wall), lamps = make(part(`live_k${k}`), shiny); lamps.instanceMatrix = mesh.instanceMatrix; mesh.count = 0; return { mesh, lamps, info }; });
  // M7ab9 7da l-bab: we7da l awwel nafila zayda, we7da l 4
  const pots = W.add(W.keep(new InstancedMesh(part("stone_pot"), W.keep(castMaterial(Q, { world: "modelMatrix * instanceMatrix" })), N * 2)), root, 0);
  for (let i = 0; i < N; i++) slot[i] = kinds[kindOf(i)].mesh.count++; kinds.forEach((x) => { x.lamps.count = x.mesh.count; });
  const star = W.add(new Mesh(W.keep(kewkebGeometry()), W.mat(STAR_F, U, { side: DoubleSide })), root, 2), beam = W.add(new Mesh(W.keep(new PlaneGeometry(1, 1)), W.soft(BEAM_F, U)), root, 73);
  const m4 = new Matrix4(), r4 = new Matrix4(), pot4 = new Matrix4(), v = new Vector3();
  let data: JbelData = { win: [], extra: [], sel: LAST, rtl }, first = true, clock = 0, u = 0, vel = 0, goal = 0, close = 0, shown = -1, rested = -1, dragging = false, moved = false, near = 0;
  const pop: Spring[] = Array.from({ length: N }, () => ({ x: 0, v: 0 })), pick = new Float32Array(N), place = (d: number, y: number, r: number) => m4.makeRotationY(sign * d * STEP).multiply(r4.makeTranslation(0, y, r));
  const paint = () => { for (let i = 0; i < N; i++) kinds[kindOf(i)].info.setXYZW(slot[i], data.win[i] ?? 0, data.extra[i] ?? 0, pick[i], (i * 5 + Math.floor(i / 7)) % 6); kinds.forEach((x) => { x.info.needsUpdate = true; }); };
  return {
    root, again: b.again, dispose: () => { W.scene.remove(root); W.dell.drop("jbel"); },
    set: (d: JbelData) => { if (first || d.sel !== data.sel) { const to = LAST - d.sel; if (first) { u = to + (W.calm ? 5 : 15) * (to > 14 ? -1 : 1); goal = to; first = false; } else if (Math.abs(to - goal) > 0.4) { goal = to; near = 3; vel = 0; } rested = d.sel; } if (d.rtl !== data.rtl) turn(d.rtl); data = d; paint(); },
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
        const day = LAST - i, p = pop[i], go = clock > 0.2 + i * (W.calm ? 0.02 : 0.05); if (spring(p, go ? 1 : 0, 80, 9, dt)) live = live || on; const was = pick[i]; pick[i] = damp(pick[i], i === cur ? 1 : 0, 9, dt); if (Math.abs(was - pick[i]) > 1e-3) dirty = true; const s = S * (1 + 0.24 * pick[i]); place(day, height(day), radius(day) + 0.05 * pick[i]).multiply(r4.makeScale(s, s * Math.max(0.001, p.x) * (1 + 0.05 * ((i * 5) % 3)), s)); kinds[kindOf(i)].mesh.setMatrixAt(slot[i], m4); for (let k = 0; k < 2; k++) { const on = (data.extra[i] ?? 0) > (k ? 3.5 : 0.5) ? 0.86 : 0; pot4.copy(m4).multiply(r4.makeTranslation(k ? -0.37 : 0.37, 0, 0.13)).multiply(r4.makeScale(on, on, on)); pots.setMatrixAt(i * 2 + k, pot4); }
        let n = 0; for (let k = 0; k < 6; k++) n += ((data.win[i] ?? 0) >> k) & 1; const to = go ? n / 6 : 0, x = U.uDay.value[day]; U.uDay.value[day] = damp(x, to, 5, dt); if (Math.abs(x - to) > 0.01) live = live || on;
      }
      if (dirty) paint(); kinds.forEach((x) => { x.mesh.instanceMatrix.needsUpdate = true; }); pots.instanceMatrix.needsUpdate = true;
      const uu = clamp(u, 0, LAST), a = sign * uu * STEP, r = radius(uu) - S * 0.42, up = ease((clock - 1.6) / 0.8), uy = height(uu); star.position.set(Math.sin(a) * r, uy + S * 1.95 + 0.02 * Math.sin(t * 2.2), Math.cos(a) * r); star.rotation.y = t * 1.1; star.scale.setScalar(0.62 * up); U.uBeam.value = 0.75 * up; beam.position.set(Math.sin(a) * r, uy + S * 0.8 + 0.62, Math.cos(a) * r); beam.rotation.y = sign * u * STEP; beam.scale.set(0.62, 1.5, 1);
      return { live, yaw: sign * u * STEP, up: uy, close, intro: 1 - ease(clock / 2.4) };
    },
  };
};
export type Jbal = ReturnType<typeof makeJbal>;
