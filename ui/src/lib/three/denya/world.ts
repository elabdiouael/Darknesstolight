// "Sendou9 l-3edda" d d-denya: uniforms mechtarkin (dow, sma, we9t), modadat, w l-7sab d li khass y-t-ms7. Kol 9et3a (dar, jnan, jbel, tou7af) kat-akhod mno.
import { Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Object3D, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderer, DoubleSide } from "three";
import { GLSL } from "../kit";
import { VERT } from "../kit";
import { SUNLIGHT } from "../mason";
import { loadGhers } from "../nawafil/ghers";
import { Air } from "./ard";
import { makeDell } from "./dell";
import { DELL, HGLSL } from "./glsl";

export type Uni = Record<string, { value: unknown }>;
export interface WorldOptions { renderer: WebGLRenderer; air: Air; scene: Scene; calm: boolean; /** di99a: tsswira d l-7ajar, d-dell */ px: number; /** n-n9ch d l-7ajar */ fine: number; /** l-ard w l-bni li mora */ far: number; /** n-n9ch d j-jbel */ hill: number; /** lewn d l-mjessmat li mora d-dar (jnan, jbel, tou7af) */ mid: number; shade: number; wake: (s?: number) => void; /** tilifoun 3x: bla MSAA -> l-wra9 b `discard`, bla blending (l-GPU d t-tilifoun kay-khebbi li mora) */ dense?: boolean; /** false: bla ghers (tsswirt l-wra9 ma kat-t-telecharja-ch) */ plants?: boolean; small?: boolean; phone?: boolean }
/** Kobr t-tsawer (px). Tilifoun: la mémoire d l-GPU sghira (iPhone kay-3awed y-charji l-page ila t-3mmrat): l-9eddam wade7, li mora sgher; kol l-3alam < 130 MB */
export const stoneSizes = (o: { small?: boolean; phone?: boolean; big: boolean }, most: number) => {
  const px = o.small ? 1024 : o.big && !o.phone && most >= 8192 ? 4096 : Math.min(2048, most), lean = !!(o.small || o.phone); return { px, fine: lean ? 1024 : px, far: lean ? 1024 : px, hill: lean ? 1024 : 1536, mid: o.small ? 1024 : lean ? 1536 : 2048, shade: o.small ? 1024 : o.phone ? 1536 : o.big ? 3072 : 2048 };
};
export const makeWorld = (o: WorldOptions) => {
  const bin: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; }, V3 = (x = 0, y = 0, z = 0) => ({ value: new Vector3(x, y, z) }), a = o.air.u, dell = keep(makeDell(o.renderer, o.shade, new Vector3(0, 1.1, -0.9), 6.2));
  const u = {
    ...a, ...dell.u, uTime: a.uClock, uSunCol: a.uKeyC, uSky: a.uAmbC, uSun: a.uKeyD, uFloor: V3(), uNight: a.uDark, uLampK: { value: 0 }, uLit: { value: new Array<number>(16).fill(0) }, uBay: { value: new Array<number>(10).fill(0) }, uBuild: { value: 9 }, uAmtDoor: { value: 0 }, uPlaster: V3(0.90, 0.80, 0.62), uPlasterB: V3(0.68, 0.51, 0.32), uSway: { value: 1 }, uGust: { value: 0 },
    uAt: { value: Array.from({ length: 10 }, () => new Vector4(0, 0, 0, 1)) }, uGrow: { value: Array.from({ length: 10 }, () => new Vector3()) }, uLamp: { value: [new Vector4(), new Vector4()] }, uTex: { value: null as unknown }, uText: { value: null as unknown }, uE: { value: 0 }, uPt: { value: 5 }, uAmt: { value: 0 },
  };
  const add = <M extends Mesh>(m: M, to: Object3D = o.scene, order = 0) => { m.frustumCulled = false; m.renderOrder = order; to.add(m); return m; };
  const mat = (fragmentShader: string, uniforms: Uni, x: { vert?: string; [k: string]: unknown } = {}) => { const { vert, ...rest } = x; return keep(new ShaderMaterial({ vertexShader: vert ?? VERT, fragmentShader: HGLSL + fragmentShader, uniforms, defines: { FINE: "" }, ...rest })); };
  /** Dow kay-t-zad (0 dell): halat, chou3a3, ghobra d dhab */
  const soft = (f: string, uniforms: Uni, vert?: string) => mat(f.replaceAll("gl_FragColor = vec4(", "gl_FragColor = vec4((uHdr > 0.5 ? 1.7 : 1.0) * "), uniforms, { vert, transparent: true, premultipliedAlpha: true, depthWrite: false });
  /** Modda 9dima (GLSL d l-kit) -> HDR */
  const film = <M extends ShaderMaterial>(m: M) => { m.fragmentShader = m.fragmentShader.replace(GLSL, HGLSL).replace(SUNLIGHT, DELL); m.defines.FINE = ""; return m; };
  let leaves = false; const stop = o.plants === false ? () => {} : loadGhers(false, (t) => { u.uTex.value = keep(t); leaves = true; dell.stale(); o.wake(1.5); });
  /** D-dell d l-wra9: b chkel l-wer9a (tsswira), bla ri7 */
  const shadowOf = (m: ShaderMaterial) => keep(new ShaderMaterial({ uniforms: { ...m.uniforms, uSway: { value: 0 } }, vertexShader: m.vertexShader, fragmentShader: "varying vec2 vUv; varying vec4 vQ; uniform sampler2D uTex; void main() { if (vQ.w < 1.5 && texture2D(uTex, vUv).a < 0.42) discard; gl_FragColor = vec4(1.0); }", side: DoubleSide }));
  const group = (x: number, y: number, z: number) => { const g = new Group(); g.position.set(x, y, z); o.scene.add(g); return g; };
  return { ...o, InstancedAttr: InstancedBufferAttribute, u, add, keep, mat, soft, film, group, dell, shadowOf, leaves: () => leaves, dispose: () => { stop(); bin.forEach((x) => x.dispose()); } };
};
export type World = ReturnType<typeof makeWorld>;
export { InstancedMesh, Matrix4 };
