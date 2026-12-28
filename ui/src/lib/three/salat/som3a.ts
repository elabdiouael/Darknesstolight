// "S-som3a": 5 tab9at = 5 salawat. Kol tab9a 3endha 3 chrajem b deffat, lou7a b s-smiya w l-we9t, w fanous dakhel. T-sellat = ch-chrajem me7loulin w d-dow kay-khrej.
// L-5 kamlin = l-fanous l-fo9 kay-ch3el w chou3a3 kay-tla3. Lamsa 3la tab9a -> pick().
import { BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Ray, ShaderMaterial, Vector3 } from "three";
import { Spring, clamp, damp, ease, mix, spring } from "../kit";
import { LOUHA_F } from "../nawafil/louha";
import { SPOT_V } from "../nawafil/plants";
import { leafGeometry } from "../denya/bni";
import { BEAM_F, LEAF_F, LEAF_V, ROOM_F, TEXT_V, UP } from "../denya/dar";
import { DELL, HEAVEN, hdr } from "../denya/glsl";
import { Weight, bodyMaterial, bread, shineMaterial } from "../denya/khebz";
import type { World } from "../denya/world";
import { Aw9at, BOARD_W, makeAw9at } from "./aw9at";
import { LY, TF, TX, T0, WH, WW, WX, WY, jami3Geometry, jami3Weight, som3aGeometry, som3aWeight, tierY } from "./mdina";

export interface Som3aData { /** 0 fat we9tha, 1 t-sellat, 2 we9tha daba, 3 mazal */ state: number[]; words: Aw9at; rtl: boolean }
const HEAD = "uniform float uBay[10], uTime;";
const GLOW = /* glsl */ `
  if (vO.z > ${(TX - 0.02).toFixed(3)} && vO.y > ${T0.toFixed(3)} && (id > 23.5 && id < 24.5 || id > 8.5 && id < 9.5 || id > 28.5)) { float f_ = (vO.y - ${T0.toFixed(3)}) / ${TF.toFixed(3)}; int n_ = int(clamp(floor(f_), 0.0, 4.0)); float y_ = fract(f_) * ${TF.toFixed(3)} - ${(WY + 0.17).toFixed(3)}, x_ = min(abs(abs(vO.x) - ${WX.toFixed(3)}), abs(vO.x)), q_ = 1.0 / (1.0 + (x_ * x_ + y_ * y_) * 22.0); e += col * vec3(1.0, 0.52, 0.17) * uBay[n_] * q_ * q_ * 2.4; }
  if (vO.y > ${(LY - 0.1).toFixed(3)}) e += col * vec3(1.0, 0.62, 0.24) * uBay[5] * exp(-max(length(vO.xz) - 0.3, 0.0) * 4.0) * 1.3;`;

const HALO_F = "varying vec2 vUv, vS; void main() { float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.58, 0.20) * (exp(-d * d * 5.0) * 0.55 + exp(-d * 7.0) * 0.45) * smoothstep(1.0, 0.55, d) * vS.y, 0.0); }";
export const makeSom3a = (W: World) => {
  const { u: U, add, keep, group } = W, root = group(0, 0, 0), HU = { ...U };
  const block = (m: ReturnType<typeof som3aGeometry>, weight: Weight, name: string, size: number, fine: number, glow?: string) => { const b = keep(bread(W.renderer, m, { size, fine, weight, dow: `/salat/dow-${name}.webp`, half: name === "jami3" && W.far < W.px })), stone = add(new Mesh(b.geo, keep(bodyMaterial({ ...HU, ...b.u }, glow ? { head: HEAD, glow } : {}))), root, 0); add(new Mesh(b.live, keep(shineMaterial({ ...HU, ...b.u }))), root, 1); W.dell.add(stone, undefined, b.full); return b; };
  const tower = block(som3aGeometry(), som3aWeight, "som3a", W.px, W.fine, GLOW), court = block(jami3Geometry(), jami3Weight, "jami3", W.far, W.far < W.px ? W.far / 2 : W.far);
  const lit2 = (f: string) => W.mat(`${DELL}${HEAVEN}${UP}${f}`, { ...U, uBuild: { value: 9 } }, { vert: LEAF_V, side: DoubleSide }), sign = keep(makeAw9at(2)); add(new Mesh(sign.geo, W.mat(hdr(DELL + LOUHA_F, "c"), { ...U, uBuild: { value: 9 }, uText: { value: sign.tex } }, { vert: TEXT_V })), root, 2);
  const inst = (g: BufferGeometry, f: string, n: number, order: number) => { const on = new InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute("aOn", on); return { mesh: add(keep(new InstancedMesh(keep(g), lit2(f), n)), root, order), on }; };
  const room = new PlaneGeometry(1, 1); room.translate(0, 0.5, 0); const leaves = inst(leafGeometry(WW, WH, 0.012), LEAF_F(false), 30, 1), rooms = inst(room, ROOM_F, 15, 3);
  W.dell.add(leaves.mesh, keep(new ShaderMaterial({ side: DoubleSide, vertexShader: "void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(1.0); }" })));
  const beam = add(new Mesh(keep(new PlaneGeometry(1, 1)), W.soft(BEAM_F, U)), root, 72); beam.position.set(0, LY + 1.55, 0); beam.scale.set(1.5, 2.6, 1);
  // Halat: l-fanous, w tab9at m-dwiyin
  const flat = keep(new PlaneGeometry(1, 1)), spotA = new InstancedBufferAttribute(new Float32Array(12), 2); flat.setAttribute("aS", spotA); const halo = add(keep(new InstancedMesh(flat, W.soft(HALO_F, U, SPOT_V), 6)), root, 71);
  const m4 = new Matrix4(), r4 = new Matrix4(), v = new Vector3(), at = (x: number, y: number, z: number) => m4.makeTranslation(x, y, z);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) rooms.mesh.setMatrixAt(i * 3 + j, at((j - 1) * WX, tierY(i) + WY - 0.012, TX - 0.108).multiply(r4.makeScale(WW * 1.12, WH * 1.06, 1))); rooms.mesh.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < 6; i++) halo.setMatrixAt(i, i < 5 ? at(0, tierY(i) + WY + 0.16, TX + 0.02).multiply(r4.makeScale(1.9, 0.95, 1)) : at(0, LY + 0.36, 0.36).multiply(r4.makeScale(2.3, 2.3, 1))); halo.instanceMatrix.needsUpdate = true;
  let data: Som3aData = { state: [3, 3, 3, 3, 3], words: { names: [], times: [] }, rtl: false }, clock = 0, first = true, p = 0;
  const open: Spring[] = Array.from({ length: 15 }, () => ({ x: 0, v: 0 })), lit = new Float32Array(15), since = new Float32Array(5).fill(9);
  return {
    root, again: () => { tower.again(); court.again(); sign.again(); },
    set: (d: Som3aData) => { if (!first) d.state.forEach((s, i) => { if ((s === 1) !== (data.state[i] === 1)) since[i] = 0; }); first = false; data = d; sign.draw(d.words, d.state, d.rtl); },
    /** Tab9a (0 l-fjer .. 4 l-3icha) */
    pick: (ray: Ray): [string, number] | null => { const o = ray.origin, dir = ray.direction; if (dir.z > -0.1) return null; const t = (TX + 0.05 - o.z) / dir.z; v.copy(o).addScaledVector(dir, t); if (Math.abs(v.x) > BOARD_W / 2 + 0.06 || v.y < T0 - 0.02 || v.y > T0 + 5 * TF) return null; return ["floor", clamp(Math.floor((v.y - T0) / TF), 0, 4)]; },
    /** Qrib mn s-som3a (bach s-sba3 y-3ref wach kay-dewwer l-bni wla kay-jerr s-sma) */
    near: (ray: Ray) => { const o = ray.origin, dir = ray.direction, t = -o.z / dir.z; v.copy(o).addScaledVector(dir, t); return v.y < LY + 0.7 && Math.abs(v.x) < 1.05 || v.y < 1.0; },
    /** ring: l-adhan daba (0 .. 1); yaw: dawrat l-camera */
    frame: (dt: number, t: number, yaw: number, ring: number) => {
      clock += dt; const lamp = U.uLampK.value, B = U.uBay.value, L = U.uLit.value; let live = clock < 3; const n = data.state.filter((s) => s === 1).length; p = damp(p, n / 5, 1.6, dt); if (Math.abs(p - n / 5) > 0.003) live = true;
      for (let i = 0; i < 5; i++) {
        since[i] += dt; const s = data.state[i], breathe = 0.5 + 0.5 * Math.sin(t * 2.0 + i), late = clock < 1.1 + i * 0.16; let sum = 0;
        for (let j = 0; j < 3; j++) {
          const k = i * 3 + j, o = open[k], wait = late || since[i] < Math.abs(j - 1) * 0.13, to = s === 1 ? 1.95 : s === 2 ? 0.42 + 0.14 * breathe : 0; if (!wait || s !== 1) { if (spring(o, to, s === 1 ? 30 : 46, s === 1 ? 5.2 : 9, dt) && s !== 2) live = true; }
          lit[k] = damp(lit[k], s === 1 && !wait ? 1 : s === 2 ? 0.55 + 0.30 * breathe : s === 0 ? 0.10 : 0.03, 4, dt); rooms.on.setX(k, lit[k] * mix(0.95, 0.42, lamp)); sum += lit[k] / 3;
          for (let e = 0; e < 2; e++) { const g = e ? 1 : -1; at((j - 1) * WX + g * (WW / 2), tierY(i) + WY, TX + 0.006).multiply(r4.makeRotationY(g * Math.min(o.x, 1.95) * (j === 1 || (j - 1) * g > 0 ? 0.80 : 0.72))).multiply(r4.makeScale(-g, 1, 1)); leaves.mesh.setMatrixAt(k * 2 + e, m4); leaves.on.setXY(k * 2 + e, lit[k] * clamp(o.x), s === 2 ? lit[k] : 0); }
        }
        B[i] = sum * (0.30 + 0.70 * lamp); L[i + 1] = 0.05 + (0.28 + 1.5 * sum) * (0.25 + 0.85 * lamp); spotA.setXY(i, 1, sum * sum * (0.10 + 0.30 * lamp));
      }
      const top = Math.max(ring * (0.75 + 0.25 * Math.sin(t * 3.0)), p >= 0.995 ? 1 : 0.32 * p + 0.22 * lamp); L[6] = 0.10 + 2.4 * top; L[8] = 0.10 + 0.75 * lamp; L[9] = 0.2 + 1.6 * lamp; L[10] = 0.2 + 1.6 * lamp; L[11] = 0.10 + 1.0 * lamp; B[5] = top * (0.5 + 0.5 * lamp); spotA.setXY(5, 1, top * (0.16 + 0.40 * lamp)); U.uE.value = damp(U.uE.value as number, Math.max(ring, p >= 0.995 ? 0.75 : 0) * (0.35 + 0.65 * lamp), 2, dt); beam.rotation.y = yaw; beam.visible = (U.uE.value as number) > 0.01;
      leaves.mesh.instanceMatrix.needsUpdate = leaves.on.needsUpdate = rooms.on.needsUpdate = spotA.needsUpdate = true; return live;
    },
    open: () => ease(clock / 2), mix,
  };
};
