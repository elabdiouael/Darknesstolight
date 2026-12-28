// "7it d l-biban" (Que dire): 10 biban d l-khcheb f 7it m-n9ouch. L-bab l-m-khtar kay-t-7ell (jouj defat 3la l-mfassel) w d-dow kay-khrej mennou.
// Blasst kol bab = [data-bab], w l-7it kay-n9as 3la [data-soukh] (s-smiya, HTML). 4 draw calls + 1 l kol soff.
import { BufferAttribute, DataTexture, ExtrudeGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, Scene, Shape, Vector2, Vector3 } from "three";
import { ARCH } from "@/lib/arches";
import type { Env, Hand, Make, Piece } from "../atelier";
import { Spring, WindowCamera, clamp, damp, newBin, spring } from "../kit";
import { MAT, Mason, archPts, masonMaterial } from "../mason";
import { spotsIn } from "../place";
import { GLOW_FRAG, toolbox } from "../today/studio";

export interface BibanData { sel: number; dir: string }
const MAX = 10, W = 0.74, H = 1.10, TOP = 1.40, DEEP = 0.17;
/** 41: deffa (khcheb khder b njoum d dhab), 42: d-dow li mora l-bab, 43: l-7it (px) */
const LEAF = 41, LIGHT = 42, MUR = 43;
const { brass, zellige, stone, sebka } = MAT;

const frame = (lite: boolean) => {
  const m = new Mason(), ev = lite ? 5 : 3;
  m.arcade(1, TOP, [{ x: 0, w: W, h: H, back: false }], { deep: DEEP, every: ev, wall: [sebka, 9, 0] });
  m.use(brass).plate(archPts("horseshoe", W * 1.10, H * 1.045, ev), [archPts("horseshoe", W, H, ev).map(([x, y]) => [x, Math.max(y, 1e-3)] as const)], 0.02);
  m.use(zellige, 9).quad([-0.5, H + 0.12, 0.012], [0.5, H + 0.12, 0.012], [0.5, TOP - 0.03, 0.012], [-0.5, TOP - 0.03, 0.012]);
  m.use(brass); [H + 0.10, TOP - 0.03].forEach((y) => m.in(0, y, 0.0, 0, () => m.box(1.02, 0.022, 0.05))); [-1, 1].forEach((s) => m.in(s * 0.5, 0, 0.0, 0, () => m.box(0.022, TOP, 0.05)));
  m.use(stone, 1).in(0, -0.055, 0.05, 0, () => m.box(1.06, 0.055, 0.30));
  m.use(LIGHT).quad([-W / 2, 0, -DEEP], [W / 2, 0, -DEEP], [W / 2, H, -DEEP], [-W / 2, H, -DEEP], [[-0.5, 0], [0.5, 0], [0.5, 1.4], [-0.5, 1.4]]);
  return m.build();
};
/** Deffa: nos 9ews b semk, l-mfassel f x = 0 */
const leaf = () => {
  const w = W * 0.985, h = H * 0.99, pts = ARCH.horseshoe.pts.filter(([x]) => x <= 0.5001).map(([x, y]) => new Vector2(x * w, (1 - y) * h)), g = new ExtrudeGeometry(new Shape([...pts, new Vector2(w / 2 - 0.004, 0)]), { depth: 0.045, bevelEnabled: false, curveSegments: 4 }), n = g.attributes.position.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a[i * 4] = LEAF; a[i * 4 + 3] = 1; } g.setAttribute("aM", new BufferAttribute(a, 4)); return g;
};
const VERT = /* glsl */ `
attribute vec4 aM, aI; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM, vI;
void main() { vM = aM; vI = aI; vUv = uv; vO = position; mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
// aI = (m7loul, sba3, nemra, 0)
const X_ = /* glsl */ `
else if (id > 40.5 && id < 41.5) {
  // Lwa7 khodrin, jouj 7zouma d n7as b msamer, w medaillon f l-west (fih l-icône HTML)
  vec2 q = vO.xy, c = vec2(q.x - ${(W * 0.4925).toFixed(4)}, q.y - 0.60); float g = vnoise(vec2(q.x * 90.0, q.y * 6.0)), seam = smoothstep(0.42, 0.49, abs(fract(q.x * 13.5) - 0.5)), r = length(c), w = fwidth(q.x) * 1.4 + 1e-4;
  vec4 z = zellige(q * 7.5); float l = (1.0 - smoothstep(0.022, 0.022 + w * 7.5, z.x)) * smoothstep(0.215, 0.235, r);
  col = mix(vec3(0.010, 0.092, 0.062), vec3(0.022, 0.165, 0.110), g) * (1.0 - 0.55 * seam); col = mix(col, vec3(0.30, 0.235, 0.10), l * 0.55); spec = 0.30;
  float strap = min(abs(q.y - 0.16), abs(q.y - 0.93)), b = smoothstep(0.024 + w, 0.024, strap), nail = smoothstep(0.013 + w, 0.013, length(vec2((fract(q.x * 10.0) - 0.5) / 10.0, strap))), ring = smoothstep(0.016 + w, 0.016, abs(r - 0.205)), m = max(b, ring);
  vec3 bra = env(reflect(-V, normalize(N + vec3(0.0, (0.5 - strap * 20.0) * 0.2, 0.0))), 0.6) * BRASS * 1.1 + vec3(0.10, 0.065, 0.02); e = bra * m * (0.55 + 0.45 * nail); col = mix(mix(col, vec3(0.006, 0.050, 0.034), smoothstep(0.200, 0.192, r)), vec3(0.0), m); col += vec3(0.10, 0.08, 0.04) * vI.y; ao *= mix(0.45, 1.0, smoothstep(0.0, 0.10, q.x)) * mix(0.6, 1.0, smoothstep(1.10, 0.86, q.y));
}
else if (id > 41.5 && id < 42.5) { float d = length(p * vec2(1.3, 0.8) - vec2(0.0, 0.40)); col = vec3(0.02); e = mix(vec3(2.1, 1.45, 0.66), vec3(1.05, 0.46, 0.12), smoothstep(0.0, 0.85, d)) * (0.18 + 0.95 * vI.x); }
else if (id > 42.5) { vec4 z = zellige(p / 15.0); float l = 1.0 - smoothstep(0.022, 0.022 + aa / 15.0 * 1.4, z.x), r = hash21(z.zw + 1.7); col = mix(vec3(0.007, 0.066, 0.045), vec3(0.012, 0.098, 0.067), z.y * 0.6 + r * 0.4); col = mix(col, vec3(0.20, 0.17, 0.08), l * 0.42); spec = 0.22; }`;

export const makeBiban: Make<BibanData> = (env: Env): Piece<BibanData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), V3 = (x: number, y: number, z: number) => ({ value: new Vector3(x, y, z) }), none = bin.keep(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); none.needsUpdate = true;
  const G = { uTime: T.time, uSun: { value: new Vector3(-0.50, 0.62, 0.72).normalize() }, uSunCol: V3(1.85, 1.48, 0.98), uSky: V3(0.38, 0.52, 0.48), uFloor: V3(0.34, 0.27, 0.15), uShade: { value: none }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1, 0) }, uScale: { value: 40 }, uNight: { value: 0.35 }, uLit: { value: new Array<number>(16).fill(1) }, uPlaster: V3(0.90, 0.80, 0.60), uPlasterB: V3(0.70, 0.55, 0.35) };
  const info = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4), mat = bin.keep(masonMaterial(G, { fine: false, extra: X_, head: "varying vec4 vI;", vert: VERT })), flatMat = bin.keep(masonMaterial(G, { fine: false, extra: X_.replaceAll("vI.x", "0.0").replaceAll("vI.y", "0.0") }));
  const mesh = (g: ReturnType<Mason["build"]>) => { g.setAttribute("aI", info); const o = bin.keep(new InstancedMesh(bin.keep(g), mat, MAX)); o.frustumCulled = false; scene.add(o); return o; }, half = leaf(), frames = mesh(frame(env.lite)), left = mesh(half), right = mesh(half.clone());
  const spill = { value: 1 }, glow = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(GLOW_FRAG, { uE: spill, uTint: { value: new Vector3(1.0, 0.68, 0.28) } }, { ...T.soft, depthTest: false })); glow.frustumCulled = false; glow.renderOrder = 5; scene.add(glow);
  const at = Array.from({ length: MAX }, () => ({ x: 0, y: 0, s: 60, near: 0, open: { x: 0, v: 0 } as Spring })), m = new Matrix4(), b = new Matrix4(), q = new Quaternion(), q2 = new Quaternion(), p = new Vector3(), k = new Vector3(), Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0);
  let data: BibanData = { sel: 0, dir: "" }, rows: Mesh[] = [], w = 1, h = 1, n = 0, clock = 0;
  const measure = () => {
    const doors = spotsIn(env.host, "[data-bab]"), walls = spotsIn(env.host, "[data-soukh]"); n = Math.min(MAX, doors.length); if (!n) return; frames.count = left.count = right.count = n;
    const lines = new Map<number, { y: number; h: number }>();
    doors.forEach((e, i) => { if (i >= MAX) return; const o = at[i]; o.s = Math.min(e.w, e.h / 1.44); o.x = e.x + e.w / 2 - w / 2; o.y = h / 2 - e.y - e.h + 2; const f = walls[i]; if (f) { const key = Math.round(e.y), old = lines.get(key); lines.set(key, { y: h / 2 - e.y - e.h, h: Math.max(old?.h ?? 0, f.h) }); } });
    rows.forEach((r) => { scene.remove(r); r.geometry.dispose(); });
    rows = [...lines.values()].map(({ y, h: fh }) => { const c = new Mason(), x = w / 2; c.use(MUR).quad([-x, -fh, 0], [x, -fh, 0], [x, 0, 0], [-x, 0, 0], [[-x, -fh], [x, -fh], [x, 0], [-x, 0]], [0.55, 1]); c.use(brass).quad([-x, -fh - 2, 0.5], [x, -fh - 2, 0.5], [x, -fh, 0.5], [-x, -fh, 0.5]); c.quad([-x, -3, 0.5], [x, -3, 0.5], [x, 0, 0.5], [-x, 0, 0.5]); const r = new Mesh(c.build(), flatMat); r.frustumCulled = false; r.position.set(0, y, -2); scene.add(r); return r; });
  };
  return {
    scene, cam, still: true,
    set: (d) => { const turned = d.dir !== data.dir; data = d; if (turned) requestAnimationFrame(() => { measure(); env.wake(0.8); }); },
    size: (a, c) => { w = a; h = c; cam.size(w, h, Math.max(640, w * 1.1)); measure(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 1.4; cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.30, h * 0.10 + hand.on * clamp(hand.y, -h / 2, h / 2) * 0.2);
      for (let i = 0; i < n; i++) {
        const o = at[i], on = i === data.sel, dx = (hand.x - o.x) / o.s, dy = (hand.y - o.y - o.s * 0.7) / o.s, goal = hand.on * Math.exp(-(dx * dx + dy * dy) * 2.2), was = o.near; o.near = damp(o.near, goal, 9, dt); if (Math.abs(was - o.near) > 0.003) live = true;
        const to = on && clock > 0.35 ? 1 : 0; if (env.reduced) o.open.x = to; else if (spring(o.open, to, 34, 7.2, dt)) live = true;
        const s = o.s, turn = -(o.open.x * 1.85 + o.near * (on ? 0 : 0.34)); q.setFromAxisAngle(X, 0.06); m.compose(p.set(o.x, o.y + s * 0.055, 0), q, k.setScalar(s)); frames.setMatrixAt(i, m);
        q2.setFromAxisAngle(Y, turn); b.compose(p.set(-W * 0.4925, 0, -0.055), q2, k.set(1, 1, 1)); b.premultiply(m); left.setMatrixAt(i, b); q2.setFromAxisAngle(Y, -turn); b.compose(p.set(W * 0.4925, 0, -0.055), q2, k.set(-1, 1, 1)); b.premultiply(m); right.setMatrixAt(i, b);
        info.setXYZW(i, clamp(o.open.x + o.near * 0.25), o.near, i, 0); if (on) { glow.position.set(o.x, o.y + s * 0.10, 30); glow.scale.set(s * 2.0, s * 1.3, 1); spill.value = clamp(o.open.x) * 0.5; }
      }
      frames.instanceMatrix.needsUpdate = left.instanceMatrix.needsUpdate = right.instanceMatrix.needsUpdate = info.needsUpdate = true; return live;
    },
    dispose: () => { rows.forEach((r) => r.geometry.dispose()); bin.empty(); T.empty(); },
  };
};
