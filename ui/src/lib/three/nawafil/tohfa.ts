// Ras l-page d kol tab: t-to7fa dyal l-bab (tohaf.ts) kbira, tayra, w kat-dour b l-yed. Dell 7a9i9i fo9 rasha.
import { BufferAttribute, BufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Points, Scene, Vector3 } from "three";
import { clamp, damp, ease, mix, newBin } from "../kit";
import { masonMaterial } from "../mason";
import type { StageHand, StageMake, StagePiece } from "../stage";
import { newShade } from "../sunlight";
import { toolbox } from "../today/studio";
import { TOHFA_X, TohfaId, tohfaGeometry } from "./tohaf";

export interface TohfaData { id: TohfaId }
/** Wa9fa: mil l-lour, w wach kat-dour kamla wla ghir kat-ttmayel (l-ktab dima b wejho) */
const POSE: Record<TohfaId, { x: number; y: number; swing: number; s: number }> = { suivi: { x: 0.30, y: 0.4, swing: 0, s: 1 }, liste: { x: 0.62, y: 0, swing: 0.55, s: 1 }, siyam: { x: 0.02, y: 0, swing: 0.6, s: 1 }, goul: { x: 0.08, y: 0, swing: 0, s: 0.98 }, tests: { x: 0.10, y: 0, swing: 0, s: 0.96 } };
const AURA_F = "varying vec2 vUv; uniform float uTime; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q), a = atan(q.x, q.y); vec3 c = vec3(0.07, 0.26, 0.18) * exp(-d * d * 8.0) * smoothstep(0.9, 0.3, d) + vec3(0.9, 0.64, 0.28) * (0.5 + 0.5 * sin(a * 16.0 + uTime * 0.08)) * exp(-pow((d - 0.36) * 8.0, 2.0)) * 0.05; gl_FragColor = vec4(c, 0.0); }";
const MOTE_V = "attribute vec4 aR; uniform float uTime, uPt; varying float vA; void main() { float t = uTime * (0.10 + 0.08 * aR.w) + aR.x * 6.2831853, r = 1.05 + 0.75 * aR.y; vec3 p = vec3(sin(t) * r, (aR.z - 0.5) * 2.0 + 0.1 * sin(uTime * 0.6 + aR.x * 20.0), cos(t) * r); vA = 0.35 + 0.65 * sin(uTime * (0.8 + aR.w) + aR.x * 40.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = uPt * (0.5 + aR.w); }";
const MOTE_F = "varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.80, 0.42) * max(vA, 0.0) * (smoothstep(0.5, 0.0, d) * 0.4 + smoothstep(0.16, 0.05, d)), 0.0); }";

export const makeTohfa: StageMake<TohfaData> = (env): StagePiece<TohfaData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new PerspectiveCamera(26, 1, 0.5, 40), V3 = (x: number, y: number, z: number) => ({ value: new Vector3(x, y, z) }), lite = env.lite;
  const mesh = new Mesh<BufferGeometry>(new BufferGeometry()); mesh.frustumCulled = false; scene.add(mesh); let shade = newShade(env.renderer, [], 32);
  const G = { uTime: T.time, uSunCol: V3(1.45, 1.22, 0.84), uSky: V3(0.50, 0.60, 0.48), uFloor: V3(0.34, 0.29, 0.16), uShade: { value: null as unknown }, uShadeM: shade.uniforms.uShadeM, uShadeK: { value: shade.uniforms.uShadeK.value }, uSun: { value: new Vector3() }, uScale: { value: 2.2 }, uNight: { value: 0.5 }, uLit: { value: new Array<number>(16).fill(1.15) }, uPlaster: V3(0.90, 0.80, 0.62), uPlasterB: V3(0.68, 0.51, 0.32) }, uPt = { value: 5 };
  const mat = bin.keep(masonMaterial(G, { fine: !lite, extra: TOHFA_X })); mesh.material = mat;
  const aura = new Mesh(bin.keep(new PlaneGeometry(1, 1)), T.mat(AURA_F, {}, T.soft)); aura.renderOrder = -10; aura.scale.setScalar(4.4); scene.add(aura);
  const n = lite ? 14 : 28, g = bin.keep(new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aR", new BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4)); const motes = new Points(g, T.mat(MOTE_F, { uPt }, { vert: MOTE_V, ...T.soft })); motes.frustumCulled = false; scene.add(motes);
  const sun = new Vector3(-0.42, 0.58, 0.82).normalize(), mid = new Vector3(); let id: TohfaId | "" = "", clock = 0, yaw = 0, vel = 0, dist = 6, w = 1, dragging = false, stamp = NaN;
  return {
    scene, cam,
    set: (d) => { if (d.id === id) return; id = d.id; clock = 0; vel = 0; yaw = 0; mesh.geometry.dispose(); mesh.geometry = tohfaGeometry(d.id, lite); shade.dispose(); shade = newShade(env.renderer, [{ geo: mesh.geometry, like: mesh }], lite ? 512 : 1024); (["uShade", "uShadeM", "uShadeK", "uSun"] as const).forEach((k) => { (G as Record<string, { value: unknown }>)[k].value = shade.uniforms[k].value; }); stamp = NaN; },
    size: (a, b) => { w = a; cam.aspect = a / b; cam.updateProjectionMatrix(); const t = 2 * Math.tan((cam.fov * Math.PI) / 360); dist = Math.max(2.3 / (t * cam.aspect), 2.36 / t); uPt.value = env.renderer.getPixelRatio() * Math.min(a, b) * 0.022; },
    frame: (dt, t, hand: StageHand) => {
      T.time.value = t; clock += dt; if (!id) return false; const pose = POSE[id], calm = env.calm; let live = clock < 2.4;
      if (hand.down && Math.abs(hand.pull) > 3) dragging = true; if (!hand.down) dragging = false;
      if (dragging) { const s = (hand.dx / Math.max(260, Math.min(w, 520))) * 4.4; yaw += s; vel = mix(vel, s / Math.max(dt, 0.004), 0.35); live = true; }
      else { const spin = pose.swing ? 0 : calm ? 0.16 : 0.34; vel = damp(vel, spin, 1.8, dt); yaw += vel * dt; if (pose.swing) { const home = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; yaw = damp(yaw, home, 1.3, dt); if (Math.abs(yaw - home) > 0.02) live = true; } if (Math.abs(vel) > 0.6 || !lite) live = true; }
      const intro = 1 - ease(clock / 1.6), a = pose.y + yaw + (pose.swing ? Math.sin(t * 0.5) * pose.swing * 0.55 : 0) - intro * (calm ? 0.5 : 2.6) + clamp(hand.scroll) * 1.2; mesh.rotation.set(pose.x + Math.sin(t * 0.7) * 0.03 + clamp(hand.scroll) * 0.35, a, 0, "XYZ"); mesh.position.y = Math.sin(t * 0.9) * 0.035 - intro * 0.25; mesh.scale.setScalar(pose.s * mix(0.72, 1, ease(clock / 1.1))); mesh.updateMatrixWorld(true);
      const az = hand.lookX * 0.12, el = 0.06 + hand.lookY * 0.06; cam.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); aura.quaternion.copy(cam.quaternion); aura.position.copy(cam.position).multiplyScalar(-1.5 / dist);
      const mark = Math.round(a / (lite ? 0.05 : 0.02)) + Math.round(mesh.rotation.x * 40) * 1000; if (mark !== stamp) { stamp = mark; shade.stale(); shade.cast(sun, mid.copy(mesh.position), 1.25, mark); }
      return live;
    },
    dispose: () => { mesh.geometry.dispose(); shade.dispose(); bin.empty(); T.empty(); },
  };
};
