// "7it d l-biban" (Que dire): 10 biban d l-khcheb f 7it m-n9ouch, m-sawbin f Blender (tools/denya/bab.py). L-bab l-m-khtar kay-t-7ell (jouj defat 3la l-mfassel) w d-dow kay-khrej mennou.
// Blasst kol bab = [data-bab], w l-7it kay-n9as 3la [data-soukh] (s-smiya, HTML). 4 draw calls + 1 l kol soff.
import { BufferGeometry, DataTexture, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { Spring, WindowCamera, clamp, damp, newBin, spring } from "../kit";
import { Cooked, skin, unpack } from "../denya/mjessem";
import { MAT, Mason, masonMaterial } from "../mason";
import { spotsIn } from "../place";
import { GLOW_FRAG, toolbox } from "../today/studio";
import { li7ayMaterial, sakinMaterial } from "./sakin";

export interface BibanData { sel: number; dir: string }
/** W: 3erd l-bab f l-mjessam (tools/denya/bab.py). 43: l-7it li fih s-smiya (px) */
const MAX = 10, W = 0.74, MUR = 43;
const { brass } = MAT, SUN = [-0.50, 0.62, 0.72] as const;
// aI = (m7loul, sba3, nemra, 0)
const MANY = { vertHead: "attribute vec4 aI; varying vec4 vI;", vert: "vI = aI;", world: "modelMatrix * instanceMatrix", head: "varying vec4 vI;" };
const LIGHT = "float d = length(p * vec2(1.3, 0.8) - vec2(0.0, 0.40)); e = mix(vec3(2.1, 1.45, 0.66), vec3(1.05, 0.46, 0.12), smoothstep(0.0, 0.85, d)) * (0.18 + 0.95 * vI.x);";
const X_ = /* glsl */ `
else if (id > 42.5) { vec4 z = zellige(p / 15.0); float l = 1.0 - smoothstep(0.022, 0.022 + aa / 15.0 * 1.4, z.x), r = hash21(z.zw + 1.7); col = mix(vec3(0.007, 0.066, 0.045), vec3(0.012, 0.098, 0.067), z.y * 0.6 + r * 0.4); col = mix(col, vec3(0.20, 0.17, 0.08), l * 0.42); spec = 0.22; }`;

export const makeBiban = (src: Cooked): Make<BibanData> => (env: Env): Piece<BibanData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), V3 = (x: number, y: number, z: number) => ({ value: new Vector3(x, y, z) }), none = bin.keep(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); none.needsUpdate = true;
  const G = { uTime: T.time, uSun: { value: new Vector3(-0.50, 0.62, 0.72).normalize() }, uSunCol: V3(1.85, 1.48, 0.98), uSky: V3(0.38, 0.52, 0.48), uFloor: V3(0.34, 0.27, 0.15), uShade: { value: none }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1, 0) }, uScale: { value: 40 }, uNight: { value: 0.35 }, uLit: { value: new Array<number>(16).fill(1) }, uPlaster: V3(0.90, 0.80, 0.60), uPlasterB: V3(0.70, 0.55, 0.35) };
  const info = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4), stone = bin.keep(skin(env.renderer, src, { size: env.lite ? 1024 : 1536, fine: 1024 })), S = { ...G, ...stone.u, uLampK: { value: 0.5 } }, flatMat = bin.keep(masonMaterial(G, { fine: false, extra: X_ }));
  const mesh = (g: BufferGeometry, mat: ShaderMaterial, like?: InstancedMesh) => { g.setAttribute("aI", info); const o = bin.keep(new InstancedMesh(bin.keep(g), mat, MAX)); o.frustumCulled = false; if (like) { o.instanceMatrix = like.instanceMatrix; o.onBeforeRender = () => { o.count = like.count; }; } scene.add(o); return o; }, part = (n: string) => unpack(src.glb, n)!;
  // D-deffa kat-t-7errek: dow d s-sma tabet, w ch-chems 3la 7sab j-jiha dyalha
  const wood = bin.keep(sakinMaterial(S, { ...MANY, sun: SUN, glow: "float dn = max(dot(G, S), 0.0); l = vec3(0.60, 0.05 + 0.5 * vI.x, 0.7 * dn * mix(0.55, 1.0, vI.x)) * mix(0.62, 1.0, smoothstep(0.0, 0.12, vO.x)); col += vec3(0.05, 0.045, 0.02) * vI.y;" })), shiny = bin.keep(li7ayMaterial(S, { ...MANY, glow: LIGHT }));
  const frames = mesh(part("stone"), bin.keep(sakinMaterial(S, { ...MANY, sun: SUN }))), left = mesh(part("stone_leaf"), wood), right = mesh(part("stone_leaf"), wood); mesh(part("live"), shiny, frames); mesh(part("live_leaf"), shiny, left); mesh(part("live_leaf"), shiny, right);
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
    restore: stone.again, dispose: () => { rows.forEach((r) => r.geometry.dispose()); bin.empty(); T.empty(); },
  };
};
