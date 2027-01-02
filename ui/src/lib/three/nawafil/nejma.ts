// N-njoum d les tests: kol najma = 8 7ejrat m-na99chin f dheb (Blender, tools/denya/hilya.py). Jawab s7i7 -> l-7ejra kat-tla3, kat-t-9leb w kat-ch3el; ghalat -> 7mra w kat-dkhol.
// Blasst w kobr kol najma = [data-nejma] f l-HTML. 3 draw calls l ga3 n-njoum.
import { InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, Scene, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Spring, WindowCamera, clamp, damp, spring } from "../kit";
import { spotsIn } from "../place";
import { toolbox } from "../today/studio";
import type { Cooked } from "../denya/mjessem";
import { makeHilya } from "../salat/hilya";

/** Kol najma = 8 7rof: y (s7i7), n (ghalat), o (khawya), w (daba), x (ma kaynach). `key`: tbeddel -> n-3awdo n-9iso */
export interface NejmaData { stars: string[]; key: string }
const MAX = 8;

const V = "attribute vec4 aS; varying vec2 vUv; varying vec4 vK; void main() { vUv = uv; vK = aS; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }";
// aS: 7ejra = (ch3el, 7mer, ghames9, nabda); najma = (ch3el d n-najma kamla, 0, 0, 0)
const GEM = /* glsl */ `
  vec3 R = reflect(-V, N); float k = clamp(1.0 - length((vO.xy - vec2(0.0, 0.318)) / vec2(0.108, 0.170)), 0.0, 1.0), fres = pow(1.0 - max(dot(N, V), 0.0), 3.0), f = 0.72 + 0.28 * sin(k * 9.0 + N.x * 5.0 + N.y * 3.0 + 1.0), lem = pow(max(dot(N, normalize(KEY + V)), 0.0), 40.0);
  vec3 off = mix(vec3(0.006, 0.070, 0.050), vec3(0.020, 0.230, 0.155), k) * f + env(R, 0.8) * vec3(0.20, 0.36, 0.27) * (0.35 + 0.65 * fres);
  vec3 on = mix(vec3(0.95, 0.46, 0.08), vec3(1.85, 1.32, 0.55), smoothstep(0.0, 1.0, k)) * (0.80 + 0.30 * f) + env(R, 1.0) * vec3(0.55, 0.44, 0.24);
  vec3 bad = mix(vec3(0.120, 0.012, 0.010), vec3(0.420, 0.050, 0.030), k) * f + env(R, 0.7) * vec3(0.36, 0.14, 0.11) * (0.35 + 0.65 * fres);
  c = mix(mix(off, bad, vK.y), on, vK.x) + vec3(1.0, 0.95, 0.85) * lem * 0.5; c += ${GOLD} * vK.w * (0.10 + 0.55 * k); c *= 1.0 - 0.62 * vK.z;`;
const FRAME = `c += ${GOLD} * vK.x * (vO.z < -0.030 ? 0.55 : 0.05 + 0.10 * met);`;
const HALO = /* glsl */ `
varying vec2 vUv; varying vec4 vK; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q); float dark = exp(-d * d * 4.2) * smoothstep(1.0, 0.6, d) * 0.70 * (1.0 - 0.6 * vK.x); gl_FragColor = vec4(vec3(1.0, 0.68, 0.26) * vK.x * 0.55 * exp(-d * d * 4.6) * smoothstep(1.0, 0.5, d), dark); }`;

export const makeNejma = (src: Cooked): Make<NejmaData> => (env: Env): Piece<NejmaData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), K = makeHilya(env, T, src, 1024), gem = K.part("gem"), frame = K.part("najma"), inst = { head: "varying vec4 vK;", vertHead: "attribute vec4 aS; varying vec4 vK;", vertBody: "vK = aS;", world: "modelMatrix * instanceMatrix" }, flat = T.keep(new PlaneGeometry(1, 1)), gi = new InstancedBufferAttribute(new Float32Array(MAX * 8 * 4), 4), fi = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  gem.setAttribute("aS", gi); frame.setAttribute("aS", fi); flat.setAttribute("aS", fi);
  const halos = T.keep(new InstancedMesh(flat, T.mat(HALO, {}, { vert: V, ...T.soft }), MAX)), frames = T.keep(new InstancedMesh(frame, K.mat({ ...inst, body: FRAME }), MAX)), gems = T.keep(new InstancedMesh(gem, K.mat({ ...inst, body: GEM }), MAX * 8));
  halos.frustumCulled = frames.frustumCulled = gems.frustumCulled = false; frames.renderOrder = 1; gems.renderOrder = 2; scene.add(halos, frames, gems);
  interface Gem { s: Spring; on: number; bad: number; dim: number; now: number }
  const all: Gem[] = Array.from({ length: MAX * 8 }, () => ({ s: { x: 0, v: 0 }, on: 0, bad: 0, dim: 0, now: 0 })), at = Array.from({ length: MAX }, () => ({ x: 0, y: 0, r: 40, near: 0, sway: { x: 0, v: 0 } as Spring })), m = new Matrix4(), g = new Matrix4(), q = new Quaternion(), q2 = new Quaternion(), p = new Vector3(), k = new Vector3(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
  let data: NejmaData = { stars: [], key: "" }, w = 1, h = 1, n = 0, clock = 0;
  const measure = () => { const list = spotsIn(env.host, "[data-nejma]"); n = Math.min(MAX, list.length); list.forEach((e, i) => { if (i < MAX) Object.assign(at[i], { x: e.x + e.w / 2 - w / 2, y: h / 2 - e.y - e.h / 2, r: Math.min(e.w, e.h) }); }); halos.count = frames.count = n; gems.count = n * 8; };
  return {
    scene, cam, still: !env.lite ? false : true,
    set: (d) => { const moved = d.key !== data.key; data = d; if (moved) requestAnimationFrame(() => { measure(); env.wake(0.8); }); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(900, h * 1.8)); cam.eye(0, 0); measure(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 1.8;
      for (let i = 0; i < n; i++) {
        const o = at[i], states = data.stars[i] ?? "oooooooo", dx = (hand.x - o.x) / o.r, dy = (hand.y - o.y) / o.r, goal = hand.on * Math.exp(-(dx * dx + dy * dy) * 3.2), was = o.near; o.near = damp(o.near, goal, 9, dt); if (Math.abs(was - o.near) > 0.003) live = true;
        const idle = env.reduced ? 0 : Math.sin(t * 0.7 + i * 1.7) * 0.10, open = env.reduced ? 1 : clamp((clock - 0.1 - i * 0.07) / 0.8), grow = 1 - Math.pow(1 - open, 3);
        q.setFromAxisAngle(Y, idle + clamp(dx, -0.8, 0.8) * o.near * 0.85); q.premultiply(q2.setFromAxisAngle(X, -0.10 + Math.cos(t * 0.6 + i) * (env.reduced ? 0 : 0.05) - clamp(dy, -0.8, 0.8) * o.near * 0.85)); q.multiply(q2.setFromAxisAngle(Z, (1 - grow) * -1.6));
        const r = o.r * 0.96 * (0.4 + 0.6 * grow) * (1 + 0.05 * o.near); let sum = 0;
        m.compose(p.set(o.x, o.y, o.near * o.r * 0.12), q, k.setScalar(r)); frames.setMatrixAt(i, m);
        for (let j = 0; j < 8; j++) {
          const a = all[i * 8 + j], c = states[j] ?? "o", to = c === "y" ? 1 : c === "n" ? -1 : 0; if (env.reduced) a.s.x = to; else if (spring(a.s, open < 0.75 ? 0 : to, 70, 7.5, dt)) live = true;
          const e = env.reduced ? 1 : 1 - Math.exp(-7 * dt), on = a.on; a.on += ((c === "y" && open > 0.75 ? 1 : 0) - a.on) * e; a.bad += ((c === "n" ? 1 : 0) - a.bad) * e; a.dim += ((c === "x" ? 1 : 0) - a.dim) * e; a.now += ((c === "w" ? 1 : 0) - a.now) * e; if (Math.abs(on - a.on) > 0.003 || c === "w") live ||= c !== "w" || !env.lite; sum += a.on;
          const lift = a.s.x > 0 ? a.s.x * 0.05 : a.s.x * 0.022, size = 1 + clamp(a.s.x, -1, 1.4) * 0.045; q2.setFromAxisAngle(Z, (-j * Math.PI) / 4); g.compose(p.set(0, 0, lift), q2, k.set(size, size, 1 + clamp(a.s.x, 0, 1.4) * 0.35)); g.premultiply(m); gems.setMatrixAt(i * 8 + j, g);
          gi.setXYZW(i * 8 + j, clamp(a.on), a.bad, a.dim, a.now * (0.5 + 0.5 * Math.sin(t * 4)));
        }
        fi.setXYZW(i, sum / 8, 0, 0, 0); const z = o.r * 1.75; m.makeScale(z, z, 1); m.setPosition(o.x, o.y - o.r * 0.05, -o.r * 0.3); halos.setMatrixAt(i, m);
      }
      gi.needsUpdate = fi.needsUpdate = gems.instanceMatrix.needsUpdate = frames.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true; return live;
    },
    restore: K.again, dispose: () => T.empty(),
  };
};
