// "T-tri9": 25 maquette 3la tri9 m-dwiya b 9nadel, wa7da l kol qissa. L-7aliya 9eddamek, w jiran-ha mn jnab.
//  - Jerra = kat-dour 7wel l-maquette (d-dow lasse9 f-ha: d-dell kay-t-7seb merra wa7da). Lamsa 3la jara = kat-mchi liha. Kol qissa 3ndha sma dyalha.
//  - Kol maquette kat-t-bna ghir mli kat-9erreb, wa7da f kol frame, w kat-t-ms7 mli kat-b3ed.
//  - Ila jat chi maquette mn Blender (GLB): kat-dkhel f blasst buildMaquette(id), w l-ba9i kay-b9a kif howa.
import { BufferAttribute, BufferGeometry, Mesh, Object3D, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, Vector4 } from "three";
import { WORLD_GLSL, newAtlas } from "../adhkar/worlds";
import { clamp, damp, ease, mix } from "../kit";
import { masonMaterial } from "../mason";
import type { StageMake, StagePiece } from "../stage";
import { newShade, type Shade } from "../sunlight";
import { toolbox } from "../today/studio";
import { makeVeil } from "../veil";
import { LAMPS, SKIES, buildMaquette } from "./maquettes";
import { EXTRA, EXTRA_HEAD } from "./sculpt";

export interface Tri9Data { ids: string[]; at: number; read: boolean[]; rtl: boolean; top: number; bottom: number }

const SKY = WORLD_GLSL + /* glsl */ `varying vec2 vUv; uniform float uTime, uMix, uHor, uAsp, uFov, uYaw, uTall; void main() { vec2 q = vec2((vUv.x - 0.5) * uAsp, vUv.y - uHor) * uFov; vec3 rd = normalize(vec3(q, -1.0)); rd = vec3(rd.x * cos(uYaw) - rd.z * sin(uYaw), rd.y, rd.x * sin(uYaw) + rd.z * cos(uYaw)); vec3 c = world(0, rd, uTime, 1.9); if (uMix > 0.001) c = mix(c, world(1, rd, uTime, 1.9), uMix);
  c *= mix(0.40, 1.0, smoothstep(-0.55, 0.0, rd.y)); c *= 1.0 - 0.30 * smoothstep(0.25, 0.85, length((vUv - vec2(0.5, uHor)) * vec2(uAsp * 0.8, 1.0))); gl_FragColor = vec4(ton(c), 1.0); }`;
const HEAD = EXTRA_HEAD + /* glsl */ `uniform vec3 uEye, uHaze; uniform float uFar;
#define cameraPosition uEye
`;
const VERT = /* glsl */ `attribute vec4 aM; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM; void main() { vM = aM; vUv = uv; vO = position; vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
interface Slot { i: number; mesh: Mesh<BufferGeometry, ShaderMaterial>; shade: Shade; u: Record<string, { value: unknown }>; born: number; eye: Vector3; lamps: Vector4[] }
const GAPS = 7, REACH = 4;

export const makeTri9: StageMake<Tri9Data> = (env): StagePiece<Tri9Data> => {
  const T = toolbox(env), scene = new Scene(), cam = new PerspectiveCamera(30, 1, 0.1, 60), atlas = newAtlas(2), DIST = 7.2, SLOTS = env.lite ? 3 : 5; T.keep(atlas.tex);
  const su = { uWorlds: { value: atlas.tex }, uMix: { value: 0 }, uHor: { value: 0.5 }, uAsp: { value: 1 }, uFov: { value: 1 }, uYaw: { value: 0 } }, full = T.keep(new BufferGeometry()); full.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const sky = new Mesh(full, T.mat(SKY, su, { vert: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", depthTest: false, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const empty = T.keep(new BufferGeometry()), still = new Object3D(), O = new Vector3(0, 0.36, 0);
  const slots: Slot[] = Array.from({ length: SLOTS }, () => {
    const eye = new Vector3(0, 2, 6), lamps = Array.from({ length: LAMPS }, () => new Vector4()), lit = new Array(16).fill(1.25), u: Slot["u"] = { uTime: T.time, uNight: { value: 0 }, uLit: { value: lit }, uPlaster: { value: new Vector3(0.70, 0.56, 0.36) }, uPlasterB: { value: new Vector3(0.50, 0.33, 0.18) }, uLamp: { value: lamps }, uEye: { value: eye }, uHaze: { value: new Vector3() }, uFar: { value: 0 }, uScale: { value: 1 }, uSunCol: { value: new Vector3() }, uSky: { value: new Vector3() }, uFloor: { value: new Vector3() } };
    const shade = newShade(env.renderer, [], env.lite ? 512 : 1024); Object.assign(u, shade.uniforms); const mesh = new Mesh<BufferGeometry, ShaderMaterial>(empty, T.keep(masonMaterial(u as never, { fine: !env.lite, lamps: LAMPS, vert: VERT, head: HEAD, extra: EXTRA, post: "col = mix(col, uHaze, uFar); e *= 1.0 - uFar;" }))); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); return { i: -1, mesh, shade, u, born: 0, eye, lamps };
  });
  // 9nadel d t-tri9: noqat d dow bin l-maquettes. aD = blassa 3la t-tri9 (0 .. 25)
  const chain = T.keep(new BufferGeometry()), cu = { uPx: { value: 1 }, uAt: { value: 0 }, uDir: { value: 1 }, uGap: { value: new Vector3() } }, pMat = T.mat(`varying float vOn, vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.30, 0.16, d), halo = exp(-d * d * 5.0) * smoothstep(1.0, 0.7, d); vec3 c = mix(vec3(0.55, 0.62, 0.52), vec3(1.0, 0.74, 0.34), vOn); gl_FragColor = vec4(c * (core * (0.55 + 0.75 * vOn) + halo * (0.10 + 0.55 * vOn)), core * 0.7) * vA; }`, cu, { ...T.soft, vert: `attribute float aD, aOn; uniform float uTime, uPx, uAt, uDir; uniform vec3 uGap; varying float vOn, vA; void main() { float d = aD - uAt, a = abs(d), f = fract(aD); vec3 p = vec3(d * uGap.x * 0.86 * uDir, uGap.y - 0.075 * sin(f * 3.14159) + 0.015 * sin(uTime * 0.9 + aD * 5.0), 1.25 - a * 0.9); vOn = aOn; vA = smoothstep(${REACH.toFixed(1)}, 1.6, a); vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = uPx / -v.z; }` });
  const beads = new Points(chain, pMat); beads.frustumCulled = false; beads.renderOrder = 4; scene.add(beads); const veil = T.keep(makeVeil(0.16)); scene.add(veil.mesh);

  let D: Tri9Data | null = null, W = 1, H = 1, s = 0, yaw = 0, spin = 0, held = false, first = true, skyOf = -1, skyTo = -1, tag = "", gx = 2;
  const room = () => Math.max(170, H - (D?.top ?? 0) - (D?.bottom ?? 0)), V = new Vector3(), dirOf = new Vector3();
  const lay = () => { const px = Math.min(room() / 2.02, W / 2.34, 330), t = H / px / 2 / DIST, y = (D?.top ?? 0) + room() * 0.53; cam.fov = (Math.atan(t) * 360) / Math.PI; cam.aspect = W / H; cam.setViewOffset(W, H, 0, Math.round(H / 2 - y), W, H); cam.updateProjectionMatrix(); su.uAsp.value = W / H; su.uHor.value = 1 - (y - px * 0.10) / H; su.uFov.value = clamp(H / px / 4.2, 0.8, 1.5); gx = clamp(W / px / 2 + 0.42, 1.75, 3.1); cu.uGap.value.set(gx, -0.36, 1.5); };
  /** Dow d l-maquette mn alwan s-sma dyalha */
  const light = (q: Slot, id: string) => { const w = SKIES[id] ?? SKIES.adam, p = atlas.set(1, w, 0, 1), a = w.a.alt, night = clamp((0.10 - a) / 0.12) || (w.orb ? 1 : 0), n = Math.max(night, w.orb ? 1 : 0), lum = Math.max(...p.glow), v = (k: string) => q.u[k].value as Vector3; skyTo = -1;
    dirOf.set((w.az ?? 0.3) > 0.3 ? 0.55 : 0.45, mix(0.62, 0.95, clamp(a * 2)), 0.66).normalize(); v("uSunCol").set(p.glow[0] / lum, p.glow[1] / lum, p.glow[2] / lum).multiplyScalar(mix(1.75, 0.95, n)); v("uSky").set(p.mid[0], p.mid[1], p.mid[2]).multiplyScalar(0.62).addScalar(mix(0.13, 0.10, n)); v("uFloor").set(p.hor[0], p.hor[1], p.hor[2]).multiplyScalar(0.22).addScalar(0.045); v("uHaze").set(p.mid[0], p.mid[1], p.mid[2]).multiplyScalar(0.42); q.u.uNight.value = n; (q.u.uLit.value as number[]).fill(mix(1.0, 1.55, n)); return n; };
  const fill = (q: Slot, i: number, t: number) => { const id = D!.ids[i], { geo, lamps } = buildMaquette(id, env.lite), n = light(q, id); if (q.mesh.geometry !== empty) q.mesh.geometry.dispose(); q.mesh.geometry = geo; q.i = i; q.born = t; lamps.forEach((l, k) => q.lamps[k].set(l[0], l[1], l[2], l[3] * mix(0.55, 1.25, n)));
    q.shade.dispose(); q.shade = newShade(env.renderer, [{ geo, like: still }], env.lite ? 512 : 1024); Object.assign(q.u, q.shade.uniforms); Object.assign(q.mesh.material.uniforms, q.shade.uniforms); q.shade.cast(dirOf, O, 1.32, i); };
  const wanted = () => { const c = Math.round(s), n = D!.ids.length, a = clamp(D!.at, 0, n - 1), l = Math.abs(a - s) > 1.2 ? [a, a - 1, a + 1] : [c, c + 1, c - 1, c + 2, c - 2]; return l.filter((i, k) => i >= 0 && i < n && l.indexOf(i) === k).slice(0, SLOTS); };
  return {
    scene, cam,
    set: (d) => { D = d; if (first) { first = false; s = d.at; } const n = d.ids.length, k = d.read.map(Number).join("") + n; if (k !== tag) { tag = k; const c = (n - 1) * GAPS, a = new Float32Array(c), o = new Float32Array(c); for (let i = 0; i < c; i++) { a[i] = (i + 0.5) / GAPS; o[i] = d.read[Math.floor(i / GAPS)] ? 1 : 0; } chain.setAttribute("position", new BufferAttribute(new Float32Array(c * 3), 3)); chain.setAttribute("aD", new BufferAttribute(a, 1)); chain.setAttribute("aOn", new BufferAttribute(o, 1)); } cu.uDir.value = d.rtl ? -1 : 1; lay(); env.wake(3); },
    size: (w, h) => { W = w; H = h; cu.uPx.value = h * 0.16 * Math.min(2, window.devicePixelRatio || 1); lay(); },
    pick: (x, y) => { let hit: [string, number] | null = null, z = 0.95; for (const q of slots) { if (q.i < 0 || !q.mesh.visible) continue; V.copy(q.mesh.position); V.y += 0.2 * q.mesh.scale.x; V.project(cam); const k = (H / 2) / Math.tan((cam.fov * Math.PI) / 360) / DIST * q.mesh.scale.x, d = Math.hypot(((x - V.x) * W) / 2, ((y - V.y) * H) / 2) / (k * 1.1); if (d < z) { z = d; hit = [Math.abs(q.i - s) < 0.5 ? "maquette" : "qissa", q.i]; } } return hit; },
    frame: (dt, t, hand) => {
      if (!D) return false; T.time.value = t; let moving = false; const gap = Math.abs(D.at - s);
      if (gap > 3.2) s = D.at + Math.sign(s - D.at) * 3.2; if (gap > 0.0015) { s = damp(s, D.at, 3.6, dt); moving = true; } else s = D.at;
      if (hand.down && Math.abs(hand.pull) > 4) { const d = (hand.dx / Math.max(240, Math.min(W, 620))) * 3.4; yaw += d; spin = mix(spin, d / Math.max(dt, 0.008), 0.4); held = moving = true; } else { held = false; if (Math.abs(spin) > 0.01) { yaw += spin * dt; spin = damp(spin, 0, 2.6, dt); moving = true; } if (gap > 0.4) { yaw = damp(yaw, Math.round(yaw / (Math.PI * 2)) * Math.PI * 2, 3, dt); spin = 0; } }
      // Bni: wa7da f kol frame, l-7aliya hiya l-lewla. Jiran kay-tsennaw 7ta t-w9ef l-7araka
      const need = wanted(), miss = need.find((i) => !slots.some((q) => q.i === i)); if (miss != null && !held && (miss === D.at || gap < 0.05)) { const free = slots.find((q) => q.i < 0) ?? slots.filter((q) => !need.includes(q.i)).sort((a, b) => Math.abs(b.i - s) - Math.abs(a.i - s))[0]; if (free) { fill(free, miss, t); moving = true; } } else if (miss != null) moving = true;
      // S-sma: kat-dob f s-sma d l-qissa j-jdida
      if (skyOf < 0) { skyOf = D.at; atlas.set(0, SKIES[D.ids[skyOf]] ?? SKIES.adam, 0, skyOf); } if (skyOf !== D.at) { if (skyTo !== D.at) { if (su.uMix.value > 0.5 && skyTo < 0) su.uMix.value = 0; skyTo = D.at; } atlas.set(1, SKIES[D.ids[D.at]] ?? SKIES.adam, 0, D.at); su.uMix.value = Math.min(1, su.uMix.value + dt / 0.9); moving = true; if (su.uMix.value >= 1) { skyOf = D.at; atlas.set(0, SKIES[D.ids[skyOf]] ?? SKIES.adam, 0, skyOf); su.uMix.value = 0; } } else su.uMix.value = 0;
      const turn = yaw + 0.16 * Math.sin(t * 0.22), dir = D.rtl ? -1 : 1, e = 0.44 + hand.lookY * 0.05; su.uYaw.value = -turn * 0.30; cu.uAt.value = s; cam.position.set(hand.lookX * 0.25, 0.20 + Math.sin(e) * DIST, Math.cos(e) * DIST); cam.lookAt(0, 0.20, 0); cam.updateMatrixWorld();
      for (const q of slots) { const d = q.i - s, a = Math.abs(d), m = q.mesh; m.visible = q.i >= 0 && a < 2.7; if (!m.visible) continue; const b = ease(clamp((t - q.born) / 0.7)), near = Math.exp(-d * d * 2.4); if (b < 1) moving = true; m.position.set(d * gx * dir, 0.025 * Math.sin(t * 0.7 + q.i * 2) - (1 - b) * 0.35, -a * 1.5); m.scale.setScalar(mix(0.80, 1, near) * mix(0.72, 1, b)); m.rotation.y = turn * near + d * dir * -0.22; m.updateMatrixWorld(); q.eye.copy(cam.position); m.worldToLocal(q.eye); q.u.uFar.value = clamp(a * 0.42, 0, 0.62) + (1 - b) * 0.38; }
      return moving;
    },
    restore: () => { atlas.tex.needsUpdate = true; slots.forEach((q) => { if (q.i >= 0) q.i = -1; }); },
    dispose: () => { slots.forEach((q) => { q.shade.dispose(); if (q.mesh.geometry !== empty) q.mesh.geometry.dispose(); }); T.empty(); },
  };
};
