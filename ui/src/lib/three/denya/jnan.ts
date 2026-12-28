// "L-jnan": r-rsif, riwaq, menzeh, som3a (bni.ts) + ch-chjer + fnanes tayfin 3la l-bouhayra
import { BufferAttribute, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry } from "three";
import { Mason, MAT } from "../mason";
import { jnanGeometry, jnanWeight } from "./bni";
import { makeChjer } from "./chjer";
import { YH } from "./dar";
import { bodyMaterial, bread, shineMaterial } from "./khebz";
import type { World } from "./world";

/** Fnanes 3la l-ma: x, z, kobr */
const FLOAT: readonly (readonly [number, number, number])[] = [[-0.62, 2.35, 1.0], [0.58, 2.75, 0.95], [-1.28, 2.95, 0.9], [1.30, 2.25, 0.92], [0.05, 3.45, 0.85], [-2.25, 2.2, 1.0], [2.45, 2.55, 1.0], [-3.4, 2.9, 0.95], [3.7, 2.3, 1.0], [-5.6, 1.2, 1.1], [5.5, 0.6, 1.1], [-6.6, -1.6, 1.1], [6.4, -2.2, 1.1], [4.6, 3.8, 0.9], [-4.7, 4.3, 0.9]];
const lampGeometry = () => { const m = new Mason(), { brass, glow, wood } = MAT; m.use(wood).lathe([[0.001, 0.006], [0.115, 0.006], [0.125, 0.030], [0.105, 0.032]], 8); m.use(glow, 13).lathe([[0.066, 0.034], [0.086, 0.150]], 8); m.use(brass); for (let i = 0; i < 8; i++) m.in(0, 0, 0, (i / 8) * Math.PI * 2, () => m.quad([-0.004, 0.032, 0.070], [0.004, 0.032, 0.070], [0.004, 0.156, 0.092], [-0.004, 0.156, 0.092])); m.lathe([[0.070, 0.030], [0.074, 0.040]], 8).lathe([[0.088, 0.148], [0.094, 0.158], [0.082, 0.164]], 8); return m.build(); };
const HALO_V = "attribute vec4 aH; varying vec2 vUv; varying float vK; uniform float uTime; void main() { vUv = uv; vK = aH.w * (0.88 + 0.12 * sin(uTime * 5.0 + aH.x * 9.0) * sin(uTime * 3.1 + aH.z * 7.0)); vec4 c = viewMatrix * modelMatrix * vec4(aH.xyz, 1.0); c.xy += position.xy; c.z += 0.12; gl_Position = projectionMatrix * c; }";
const HALO_F = "varying vec2 vUv; varying float vK; uniform float uLampK; void main() { float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.52, 0.17) * (exp(-d * d * 7.0) * 0.32 + exp(-d * 9.0) * 0.5) * smoothstep(1.0, 0.6, d) * vK * uLampK, 0.0); }";

export const makeJnan = (W: World) => {
  const root = W.group(0, YH, 0), b = W.keep(bread(W.renderer, jnanGeometry(), { size: W.far, fine: W.far, weight: jnanWeight, dow: "/nawafil/dow-jnan.webp", half: W.far < W.px })), U = { ...W.u, uBuild: { value: 9 } };
  const stone = W.add(new Mesh(b.geo, W.keep(bodyMaterial({ ...U, ...b.u }))), root, 4); W.add(new Mesh(b.live, W.keep(shineMaterial({ ...U, ...b.u }))), root, 5); W.dell.add(stone, undefined, b.full);
  const chjer = makeChjer(W), lampG = W.keep(lampGeometry()); (["aT", "aB"] as const).forEach((k) => lampG.setAttribute(k, new BufferAttribute(new Float32Array(lampG.attributes.position.count * (k === "aT" ? 4 : 2)), k === "aT" ? 4 : 2)));
  const lampM = W.keep(shineMaterial(U)); lampM.vertexShader = lampM.vertexShader.replace("vec4 w = modelMatrix * vec4(p, 1.0);", "vec4 w = instanceMatrix * vec4(p, 1.0);"); const lamps = W.add(W.keep(new InstancedMesh(lampG, lampM, FLOAT.length)), W.scene, 9), o = new Object3D(), m4 = new Matrix4();
  // Halat: fnanes tayfin + fnanes d r-rsif
  const spots: [number, number, number, number, number][] = [...FLOAT.map(([x, z, s]) => [x, 0.10, z, 1.0, 0.75 * s] as [number, number, number, number, number]), ...[1.27, -1.27, 4.22, -4.22].map((x) => [x, YH - 0.05, 0.20, 0.9, 0.7] as [number, number, number, number, number]), ...[3.62, -3.62].map((x) => [x, YH + 0.42, -2.06, 1.2, 1.5] as [number, number, number, number, number])];
  const q = W.keep(new PlaneGeometry(1, 1)), hg = new InstancedBufferAttribute(new Float32Array(spots.flatMap(([x, y, z, k]) => [x, y, z, k])), 4), halo = new PlaneGeometry(1.15, 1.15); q.copy(halo); q.setAttribute("aH", hg); const glow = W.add(W.keep(new InstancedMesh(q, W.soft(HALO_F, W.u, HALO_V), spots.length)), W.scene, 70); for (let i = 0; i < spots.length; i++) glow.setMatrixAt(i, m4); (glow.material as { side: number }).side = DoubleSide;
  return {
    root, again: b.again, chjer,
    frame: (t: number, near: number) => {
      chjer.frame(); W.u.uLit.value[13] = 0.35 + 1.75 * W.u.uLampK.value; glow.visible = W.u.uLampK.value > 0.2;
      FLOAT.forEach(([x, z, s], i) => { const bob = Math.sin(t * 1.1 + i * 2.3) * 0.010, dx = Math.sin(t * 0.13 + i) * 0.10, dz = Math.cos(t * 0.11 + i * 1.7) * 0.08; o.position.set(x + dx, bob, z + dz); o.rotation.set(Math.sin(t * 0.9 + i) * 0.05, t * 0.05 + i, Math.cos(t * 0.8 + i * 1.3) * 0.05); o.scale.setScalar(s * near); o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); hg.setXYZW(i, x + dx, 0.10 * s + bob, z + dz, near); }); lamps.instanceMatrix.needsUpdate = hg.needsUpdate = true;
    },
  };
};
