// "Ch-chjer" d l-jnan l-kbir: nakhel 3ali, sarw, ltchin, w nilofar f l-ma. Nefs s-san3a d ghers.ts (wra9 b tsswira, dow li kay-douz mnhom), walakin kol naw3
// = geometrie we7da m-3awda (instances): kol chejra b kobr w dawra dyalha.
import { BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, Object3D, Vector3 } from "three";
import { Herb, PLANTS, V_, ghersMaterial, sph } from "../nawafil/ghers";
import { POOL, Q } from "./bni";
import { YH } from "./dar";
import type { World } from "./world";

const GA = 2.399963, TAU = Math.PI * 2;
/** Nekhla 3alya: jedd3 mayl chwiya, 30 jrida, 3rajen */
const nekhla = (h: Herb) => {
  h.tube([[0, 0, 0], [0.02, 0.35, 0.01], [0.06, 0.80, 0.01], [0.10, 1.25, 0.0], [0.125, 1.70, 0.0], [0.13, 1.92, 0.0]], 0.085, 0.058, { cell: "nkhel", seg: 10, rep: 9 }); const top = new Vector3(0.13, 1.92, 0), n = 34;
  for (let i = 0; i < n; i++) { const t = i / n, up = 1.28 - 1.75 * t, g = i * GA, o = top.clone().addScaledVector(sph(g, 0), 0.035); h.leaf("jrida", o, sph(g, up), new Vector3(0, 1, 0).addScaledVector(sph(g, 0), -0.3), 0.30, 0.74 + 0.12 * h.r(), { along: true, seg: 6, bend: 1.0 + 0.75 * t, fold: -0.16, birth: -1, ao: 0.60 + 0.40 * (1 - t), flex: 0.8 }); }
  [0.4, 2.1, 4.0, 5.2].forEach((g) => { const o = top.clone().addScaledVector(sph(g, 0), 0.10); h.tube([[top.x, 1.88, top.z], [o.x, 1.88, o.z], [o.x + Math.sin(g) * 0.05, 1.78, o.z + Math.cos(g) * 0.05]], 0.012, 0.007, { kind: 7, birth: -1, seg: 5 }); for (let i = 0; i < 18; i++) { const e = h.r(0, TAU), y = h.r(0, 0.20), w = 0.055 * (1 - y * 2.6); h.fruit([o.x + Math.sin(g) * 0.05 + Math.sin(e) * w, 1.76 - y, o.z + Math.cos(g) * 0.05 + Math.cos(e) * w], 0.015, 0.023, 4, -1, 5, 4); } });
};
/** Nilofar 3la l-bouhayra: 5 wra9 w werda */
const nilofar = (h: Herb) => {
  ([[0.24, 0.75, 0.145], [0.25, 2.5, 0.135], [0.26, 4.5, 0.15], [0.42, 5.6, 0.11], [0.44, 3.5, 0.10], [0.40, 1.6, 0.09]] as const).forEach(([d, g, r], i) => h.leaf("tbeq", new Vector3(Math.sin(g) * d, 0.012 + i * 0.002, Math.cos(g) * d), sph(g + 2 + i, 0.02), new Vector3(0.03, 1, 0.04), r * 2, r * 2, { mid: true, birth: -1, flex: 0.03 }));
  const O = new Vector3(0.02, 0.03, 0.02); ([[10, 0.30, 0.95], [9, 0.62, 0.86], [7, 0.98, 0.70], [5, 1.25, 0.52]] as const).forEach(([n, up, l], k) => { for (let i = 0; i < n; i++) { const g = ((i + k * 0.5) / n) * TAU; h.leaf("wardi", O.clone().addScaledVector(sph(g, 0), 0.030 * (1 - k * 0.2)), sph(g, up), sph(g + Math.PI, 0.6), 0.125, 0.26 * l, { seg: 3, bend: -0.55, fold: 0.22, birth: -1, ao: 0.78 + 0.07 * k, flex: 0.05 }); } }); h.fruit([0.02, 0.075, 0.02], 0.032, 0.037, 9, -1, 9, 5);
};
const KINDS = { nekhla, sarwa: PLANTS.witr, ltchin: PLANTS.quran, zitouna: PLANTS.asr, nilofar } as const;
export type Kind = keyof typeof KINDS;
/** x, y (monde), z, kobr, dawra */
export type Spot = readonly [number, number, number, number, number];
const G = Q + YH, P = POOL;
const PLACES: Record<Kind, readonly Spot[]> = {
  nekhla: [[1.62, G, -2.30, 1.62, 0.4], [2.02, G, -2.05, 1.30, 2.2], [-2.05, G, -2.25, 1.42, 4.1], [-4.02, G, -0.10, 1.18, 1.0], [4.05, G, -0.35, 1.28, 3.0], [-1.72, G, -1.92, 1.12, 5.4]],
  sarwa: [[1.42, G, -0.62, 1.15, 0], [-1.42, G, -0.62, 1.20, 1], [1.42, G, -1.22, 1.30, 2], [-1.42, G, -1.22, 1.28, 3], [4.05, G, -1.35, 1.35, 4], [-4.05, G, -1.35, 1.32, 5], [2.75, G, -2.55, 1.25, 1.5], [-2.75, G, -2.55, 1.28, 2.5]],
  ltchin: [[P[0] - 1.08, G, 0.02, 0.86, 0.3], [P[0] + 0.05, G, 0.02, 0.92, 1.4], [P[0] + 1.02, G, 0.02, 0.84, 2.6], [-P[0] + 1.08, G, 0.02, 0.88, 3.3], [-P[0] - 0.05, G, 0.02, 0.90, 4.4], [-P[0] - 1.02, G, 0.02, 0.86, 5.6]],
  zitouna: [[P[0] - 0.45, G, -1.98, 1.02, 0.7], [-P[0] + 0.45, G, -1.98, 0.98, 2.9]],
  nilofar: [[-1.42, 0, 1.35, 0.85, 0.3], [-0.92, 0, 1.72, 0.62, 2.2], [1.36, 0, 1.55, 0.80, 4.0], [1.92, 0, 1.12, 0.95, 5.1], [-2.35, 0, 1.05, 1.05, 1.2], [0.72, 0, 2.05, 0.52, 3.1], [2.9, 0, 1.5, 0.9, 0.2], [-3.4, 0, 1.6, 0.9, 4.6]],
};
/** aI = instance: kobr, tawr d r-ri7 */
const TREE_V = V_.replace("attribute vec3 aC;", "attribute vec3 aC; attribute float aI;").replace(/void main\(\) \{[^]*$/, /* glsl */ `void main() {
  float ph = dot(aC, vec3(17.0, 9.0, 13.0)) + aI * 2.1, gust = 0.55 + 0.45 * sin(uTime * 0.55 + aI * 0.8) + uGust * 0.3; vQ = aQ; vUv = uv; vO = position; vec3 p = position, d = p - aC; float a = aQ.z * (0.10 * sin(uTime * 2.1 + ph) + 0.05 * sin(uTime * 4.7 + ph * 1.7)) * gust * uSway; p += vec3(d.y, -d.x, d.y * 0.6) * a;
  float w = min(p.y * p.y, 4.0) * uSway * gust; p.x += (sin(uTime * 0.9 + aI * 1.7) + 0.4 * sin(uTime * 2.0 + aI)) * w * 0.020; p.z += sin(uTime * 0.7 + aI) * w * 0.012; if (aI > 90.0) p.y += 0.006 * sin(uTime * 1.1 + aI * 3.0) * uSway;
  vec4 q = modelMatrix * instanceMatrix * vec4(p, 1.0); vP = q.xyz; vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * q;
}`);

export const makeChjer = (W: World, places: Partial<Record<Kind, readonly Spot[]>> = PLACES) => {
  const base = ghersMaterial(W.u, { cover: !W.dense }); base.vertexShader = TREE_V; const mat = W.keep(W.film(base)), cast = W.shadowOf(mat), m4 = new Matrix4(), o = new Object3D(), kinds = (Object.keys(KINDS) as Kind[]).filter((k) => places[k]?.length), list = kinds.map((k) => {
    const h = new Herb(); KINDS[k](h, k === "ltchin" ? 1.1 : 1); const g = W.keep(new BufferGeometry()), set = (n: string, a: number[], s: number) => g.setAttribute(n, new BufferAttribute(new Float32Array(a), s)); set("position", h.p, 3); set("normal", h.n, 3); set("uv", h.uv, 2); set("aC", h.c, 3); set("aQ", h.q, 4); g.setIndex(h.ix);
    const at = places[k]!, mesh = W.add(W.keep(new InstancedMesh(g, mat, at.length)), W.scene, k === "nilofar" ? 8 : 7), id = new Float32Array(at.length); at.forEach(([x, y, z, s, r], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); id[i] = (k === "nilofar" ? 100 : 0) + i * 1.37 + r; }); mesh.instanceMatrix.needsUpdate = true; void m4;
    // Ta kol instance 3endha nemratha (bach r-ri7 ma y-kounch b7al b7al)
    g.setAttribute("aI", new (W.InstancedAttr)(id, 1)); mesh.visible = false; if (k !== "nilofar") W.dell.add(mesh, cast); return mesh;
  });
  return { list, /** ch7al mn chejra (0 .. 1): l-jihaz d-d3if kay-khelli nos */ thin: (k: number) => { list.forEach((x, i) => { x.count = Math.max(1, Math.round(places[kinds[i]]!.length * k)); }); W.dell.stale(); }, frame: () => { const on = W.leaves(); if (list[0].visible !== on) { list.forEach((x) => { x.visible = on; }); W.dell.stale(); } } };
};
