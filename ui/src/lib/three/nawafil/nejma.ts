// N-njoum d les tests: kol najma = 8 7ejrat m-na99chin f n7as. Jawab s7i7 -> l-7ejra kat-tla3, kat-t-9leb w kat-ch3el; ghalat -> 7mra w kat-dkhol.
// Blasst w kobr kol najma = [data-nejma] f l-HTML. 3 draw calls l ga3 n-njoum.
import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, Scene, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Spring, WindowCamera, clamp, damp, spring } from "../kit";
import { spotsIn } from "../place";
import { toolbox } from "../today/studio";

/** Kol najma = 8 7rof: y (s7i7), n (ghalat), o (khawya), w (daba), x (ma kaynach). `key`: tbeddel -> n-3awdo n-9iso */
export interface NejmaData { stars: string[]; key: string }
const MAX = 8, TIP = 0.485, IN = 0.215, SIDE = 0.325, ANG = (19 * Math.PI) / 180;

/** 7ejra we7da (ras l-fo9): 4 wjouh fo9 + 7afa d n7as. aE = (bo3d mn l-7afa, 0 7ejra / 1 n7as) */
const gemGeo = () => {
  const P = [[0, IN], [Math.sin(ANG) * SIDE, Math.cos(ANG) * SIDE], [0, TIP], [-Math.sin(ANG) * SIDE, Math.cos(ANG) * SIDE]] as const, top = [0, 0.315, 0.105] as const, pos: number[] = [], nor: number[] = [], e: number[] = [];
  const tri = (a: readonly number[], b: readonly number[], c: readonly number[], ea: number, eb: number, ec: number, kind: number) => { const u = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), v = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = u.cross(v).normalize(); pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) nor.push(n.x, n.y, n.z); e.push(ea, kind, eb, kind, ec, kind); };
  for (let i = 0; i < 4; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % 4], a = [ax, ay, 0.035], b = [bx, by, 0.035], a0 = [ax, ay, -0.03], b0 = [bx, by, -0.03]; tri(b, a, top, 0, 0, 1, 0); tri(a, b, b0, 0, 0, 0, 1); tri(a, b0, a0, 0, 0, 0, 1); tri([0, 0.315, -0.03], a0, b0, 0, 0, 0, 1); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(e), 2)); return g;
};
/** Chebka d n7as li chadda l-7ejrat + dayra f l-west */
const frameGeo = () => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const ring = (pts: (i: number) => [number, number], n: number, wide: number, z0: number, z1: number, kind: number) => {
    for (let i = 0; i < n; i++) {
      const p = pts(i), q = pts((i + 1) % n), k = (v: [number, number], s: number): [number, number] => { const l = Math.hypot(v[0], v[1]); return [(v[0] / l) * (l + s), (v[1] / l) * (l + s)]; }, a = k(p, -wide), b = k(q, -wide), c = k(q, wide), d = k(p, wide), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(m[0], m[1]) || 1, ox = m[0] / l, oy = m[1] / l;
      const quad = (A: number[], B: number[], C: number[], E: number[], N: number[]) => { [A, B, C, A, C, E].forEach((v) => { pos.push(...v); nor.push(...N); uv.push(kind, 1); }); };
      quad([...a, z1 * 0.4], [...b, z1 * 0.4], [...q, z1], [...p, z1], [-ox * 0.7, -oy * 0.7, 0.7]); quad([...p, z1], [...q, z1], [...c, z1 * 0.4], [...d, z1 * 0.4], [ox * 0.7, oy * 0.7, 0.7]); quad([...d, z1 * 0.4], [...c, z1 * 0.4], [...c, z0], [...d, z0], [ox, oy, 0]);
    }
  };
  const star = (i: number): [number, number] => { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.352 : 0.512; return [Math.sin(a) * r, Math.cos(a) * r]; };
  ring(star, 16, 0.011, -0.05, 0.045, 0); ring((i) => { const a = (i / 32) * Math.PI * 2; return [Math.sin(a) * 0.208, Math.cos(a) * 0.208]; }, 32, 0.013, -0.05, 0.075, 0);
  // 9a3 l-west: mina khedra
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2; pos.push(0, 0, 0.02, Math.sin(b) * 0.2, Math.cos(b) * 0.2, 0.02, Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0.02); for (let k = 0; k < 3; k++) { nor.push(0, 0, 1); uv.push(1, 1); } }
  // L-9a3 dyal n-najma kamla (dell mora l-7ejrat)
  for (let i = 0; i < 16; i++) { const [ax, ay] = star(i), [bx, by] = star((i + 1) % 16); pos.push(0, 0, -0.035, bx, by, -0.035, ax, ay, -0.035); for (let k = 0; k < 3; k++) { nor.push(0, 0, 1); uv.push(2, 1); } }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); return g;
};
const V = /* glsl */ `
attribute vec4 aS; varying vec3 vP, vN; varying vec2 vUv; varying vec4 vS;
void main() { vUv = uv; vS = aS; mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
// aS: 7ejra = (ch3el, 7mer, ghames9, nabda); najma = (ch3el d n-najma kamla, 0, 0, 0)
const GEM = /* glsl */ `
varying vec3 vP, vN; varying vec2 vUv; varying vec4 vS;
void main() {
  vec3 N = normalize(vN), E = normalize(cameraPosition - vP), R = reflect(-E, N); if (vUv.y > 0.5) { gl_FragColor = vec4(ton(env(R, 0.7) * BRASS), 1.0); return; }
  float aa = fwidth(vUv.x) * 1.2, rim = smoothstep(0.085 + aa, 0.085, vUv.x), k = vUv.x, fres = pow(1.0 - max(dot(N, E), 0.0), 3.0), f = 0.72 + 0.28 * sin(k * 9.0 + 1.0);
  vec3 off = mix(vec3(0.006, 0.070, 0.050), vec3(0.020, 0.230, 0.155), k) * f + env(R, 0.8) * vec3(0.16, 0.30, 0.22) * (0.35 + 0.65 * fres);
  vec3 on = mix(vec3(0.95, 0.46, 0.08), vec3(1.85, 1.32, 0.55), smoothstep(0.0, 1.0, k)) * (0.90 + 0.20 * f) + env(R, 1.0) * vec3(0.50, 0.40, 0.22);
  vec3 bad = mix(vec3(0.120, 0.012, 0.010), vec3(0.420, 0.050, 0.030), k) * f + env(R, 0.7) * vec3(0.32, 0.13, 0.10) * (0.35 + 0.65 * fres);
  vec3 c = mix(mix(off, bad, vS.y), on, vS.x); c += ${GOLD} * vS.w * (0.10 + 0.55 * k); c = mix(c, env(R, 0.9) * BRASS * 1.25 + ${GOLD} * 0.25 * vS.x, rim); gl_FragColor = vec4(ton(c * (1.0 - 0.62 * vS.z)), 1.0);
}`;
const FRAME = /* glsl */ `
varying vec3 vP, vN; varying vec2 vUv; varying vec4 vS;
void main() { vec3 N = normalize(vN), E = normalize(cameraPosition - vP), R = reflect(-E, N); vec3 c = vUv.x < 0.5 ? env(R, 0.9) * BRASS * 1.25 + ${GOLD} * vS.x * 0.20 : vUv.x < 1.5 ? vec3(0.010, 0.085, 0.060) + env(R, 0.3) * 0.06 + ${GOLD} * vS.x * 0.03 : vec3(0.030, 0.022, 0.008) + ${GOLD} * vS.x * 0.40; gl_FragColor = vec4(ton(c), 1.0); }`;
const HALO = /* glsl */ `
varying vec2 vUv; varying vec4 vS; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q); float dark = exp(-d * d * 4.2) * smoothstep(1.0, 0.6, d) * 0.70 * (1.0 - 0.6 * vS.x); gl_FragColor = vec4(vec3(1.0, 0.68, 0.26) * vS.x * 0.55 * exp(-d * d * 4.6) * smoothstep(1.0, 0.5, d), dark); }`;

export const makeNejma: Make<NejmaData> = (env: Env): Piece<NejmaData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), gem = T.keep(gemGeo()), frame = T.keep(frameGeo()), flat = T.keep(new PlaneGeometry(1, 1)), gi = new InstancedBufferAttribute(new Float32Array(MAX * 8 * 4), 4), fi = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  gem.setAttribute("aS", gi); frame.setAttribute("aS", fi); flat.setAttribute("aS", fi);
  const halos = T.keep(new InstancedMesh(flat, T.mat(HALO, {}, { vert: V, ...T.soft }), MAX)), frames = T.keep(new InstancedMesh(frame, T.mat(FRAME, {}, { vert: V, side: 2 }), MAX)), gems = T.keep(new InstancedMesh(gem, T.mat(GEM, {}, { vert: V, side: 2 }), MAX * 8));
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
    dispose: () => T.empty(),
  };
};
