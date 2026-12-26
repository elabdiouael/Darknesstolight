// L-mdina 3la j-jbel (3D): 30 nhar = 30 dar f l-lil. Kol cherjem m-dwi = jouj rak3at, l-fanous fo9 s-sta7 = 12/12, n-nabat 7da l-bab = nawafil khrin.
// Blasst d-dyour kat-t-9ra mn les boutons ([data-cell]); l-3om9 kay-t-7sseb mn l-3ard dyalhom -> roua2ya 7a9i9iya f tilifoun (6 x 5) w f PC (10 x 3).
// 3 nawa3 d dyour, kol nou3 = draw call wa7ed (instanced).
import { BufferGeometry, DataTexture, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, Scene, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { Spring, WindowCamera, clamp, damp, newBin, spring } from "../kit";
import { Mason, MAT, masonMaterial } from "../mason";
import { spotsIn } from "../place";
import { minaret } from "../salat/masjid";
import { toolbox } from "../today/studio";

/** win: 6 bits (r-rawatib), extra: ch7al mn nafila zayda, sel: nemra d d-dar li m-khtara */
export interface MedinaData { win: number[]; extra: number[]; sel: number; cols: number; dir: string }
const N = 30, KINDS = 3;
const { tile, zellige, brass, wood, leaf, stone } = MAT;
/** 22: cherjem, 23: fanous d s-sta7, 24: jidar (loun d d-dar + d-dow mn ch-chrajem) */
const PANE = 22, LAMP = 23, WALL = 24, WX = [-0.27, 0, 0.27], WY = [0.60, 0.34];

const house = (kind: number, lite: boolean) => {
  const m = new Mason(), D = 0.92, HH = kind === 1 ? 0.92 : 0.98, ev = lite ? 8 : 5;
  const wins = [0, 1, 2, 3, 4, 5].map((i) => ({ x: WX[i % 3], y: WY[Math.floor(i / 3)], w: 0.17, h: 0.20, back: false }));
  m.arcade(1, HH, [...wins, { x: 0, y: 0.004, w: 0.26, h: 0.29, back: false }], { deep: 0.05, every: ev, wall: [WALL] });
  wins.forEach((q, i) => m.use(PANE, i).quad([q.x - 0.1, q.y, -0.05], [q.x + 0.1, q.y, -0.05], [q.x + 0.1, q.y + 0.21, -0.05], [q.x - 0.1, q.y + 0.21, -0.05], [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]])); m.use(wood).quad([-0.14, 0, -0.05], [0.14, 0, -0.05], [0.14, 0.3, -0.05], [-0.14, 0.3, -0.05]);
  m.in(0, 0, -D / 2, 0, () => m.use(WALL, 1).box(1, HH, D, { faces: "blr", top: kind !== 1 }));
  m.use(zellige, 9).quad([-0.5, HH - 0.12, 0.004], [0.5, HH - 0.12, 0.004], [0.5, HH - 0.06, 0.004], [-0.5, HH - 0.06, 0.004]);
  if (kind === 0) { m.in(0, HH, -0.04, 0, () => m.use(WALL, 1).merlons(1, 0.13, 5)); [-1, 1].forEach((s) => m.in(s * 0.46, HH, -D / 2, Math.PI / 2, () => m.use(WALL, 1).merlons(D - 0.1, 0.13, 4))); }
  if (kind === 1) m.in(0, HH, -D / 2, 0, () => { m.use(wood).box(1.10, 0.02, D + 0.12); m.in(0, 0.02, 0, 0, () => m.use(tile).hip(1.12, D + 0.14, 0.26, 0.40)); });
  if (kind === 2) { m.in(0, HH, -0.02, 0, () => m.use(WALL, 1).box(1, 0.05, 0.04)); m.in(0, HH, -D * 0.52, 0, () => { m.use(WALL, 1).box(0.50, 0.10, 0.50); m.in(0, 0.10, 0, 0, () => { m.use(tile).dome(0.235, 0.23, lite ? 12 : 18, 5, 0.6); m.use(brass).in(0, 0.22, 0, 0, () => m.ball(0.022, 6)); }); }); }
  const ry = kind === 1 ? HH + 0.24 : kind === 2 ? HH + 0.32 : HH + 0.02; m.in(kind === 0 ? 0 : 0, ry, kind === 0 ? -0.28 : -D / 2, 0, () => { m.use(LAMP).lathe([[0.0, 0.02], [0.055, 0.05], [0.075, 0.13], [0.05, 0.20], [0.0, 0.27]], 8); });
  m.use(leaf, 0.8, 1).in(0.38, 0, 0.10, 0, () => { m.ball(0.085, 7); m.in(0.0, 0.10, 0, 0, () => m.ball(0.062, 7)); }); m.use(leaf, 0.8, 2).in(-0.38, 0, 0.10, 0, () => { m.ball(0.085, 7); m.in(0.0, 0.10, 0, 0, () => m.ball(0.066, 7)); });
  return m.build();
};
const VERT = /* glsl */ `
attribute vec4 aM, aI; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM, vI; flat varying float vT;
void main() {
  vM = aM; vUv = uv; vO = position; vI = aI; vT = mod(aI.w, 8.0); vec3 p = position; float id = floor(aM.x + 0.5);
  if (id == 7.0 && aI.y < (aM.z > 1.5 ? 3.5 : 0.5)) p = vec3(0.0, 0.1, -0.4); if (id == 23.0 && aI.x < 62.5) p = vec3(0.0, 0.5, -0.4);
  mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(p, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const HEAD = "varying vec4 vI; flat varying float vT; float bit(float m, float i) { return step(0.5, mod(floor(m / exp2(i) + 0.001), 2.0)); }";
const EXTRA = /* glsl */ `
else if (id > 21.5 && id < 22.5) { float on = bit(vI.x, vM.y), d = length((p - vec2(0.0, 0.42)) * vec2(1.0, 0.8)); vec2 g = abs(fract(p * vec2(3.0, 3.0)) - 0.5); col = vec3(0.008, 0.026, 0.019); e = on * mix(vec3(1.0, 0.72, 0.30), vec3(1.0, 0.46, 0.10), smoothstep(0.05, 0.6, d)) * 1.75 * (0.75 + 0.25 * step(0.07, min(g.x, g.y))) * (0.95 + 0.05 * sin(uTime * 2.7 + vI.w * 3.0)); }
else if (id > 22.5 && id < 23.5) { col = vec3(0.0); e = vec3(1.0, 0.74, 0.34) * (1.5 + 0.9 * pow(max(dot(N, V), 0.0), 2.0)); }
else if (id > 23.5) {
  vec3 T = vT < 0.5 ? vec3(0.80, 0.68, 0.46) : vT < 1.5 ? vec3(0.150, 0.420, 0.300) : vT < 2.5 ? vec3(0.74, 0.60, 0.38) : vT < 3.5 ? vec3(0.090, 0.300, 0.210) : vT < 4.5 ? vec3(0.62, 0.70, 0.54) : vec3(0.86, 0.78, 0.58);
  col = T * (0.86 + 0.22 * vnoise(p * 26.0)); spec = 0.04; if (vM.y < 0.5) { float g = 0.0; for (int i = 0; i < 6; i++) { vec2 q = p - vec2(i == 0 || i == 3 ? -0.27 : i == 1 || i == 4 ? 0.0 : 0.27, i < 3 ? 0.70 : 0.44); g += bit(vI.x, float(i)) * exp(-dot(q, q) * 42.0); } e = T * vec3(1.0, 0.56, 0.20) * g * 0.85; }
}`;
/** Jbal b3ad (l-fo9 kay-ghber f l-background d l-page) */
const HILLS = /* glsl */ `
varying vec2 vUv; uniform float uAsp, uTime; float ridge(float x, float s) { return 0.20 * vnoise(vec2(x * 1.6 + s, s)) + 0.08 * vnoise(vec2(x * 4.6 + s, s)) + 0.025 * vnoise(vec2(x * 14.0, s)); }
void main() { float x = vUv.x * uAsp, w = fwidth(vUv.y) * 1.5, hump = 0.30 * exp(-pow((vUv.x - 0.5) * 2.6, 2.0)), a = smoothstep(w, -w, vUv.y - 0.46 - hump * 0.5 - ridge(x, 3.0)), b = smoothstep(w, -w, vUv.y - 0.30 - hump - ridge(x + 5.0, 9.0) * 0.8);
  vec3 c = mix(vec3(0.030, 0.165, 0.115), vec3(0.016, 0.100, 0.068), b); float al = max(a * 0.75, b); al *= smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x); gl_FragColor = vec4(ton(c) * al, al); }`;

export const makeMedina: Make<MedinaData> = (env: Env): Piece<MedinaData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), lite = env.lite;
  const none = bin.keep(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); none.needsUpdate = true;
  const G = { uTime: T.time, uSun: { value: new Vector3(-0.55, 0.70, 0.60).normalize() }, uSunCol: { value: new Vector3(0.40, 0.52, 0.42) }, uSky: { value: new Vector3(0.17, 0.27, 0.215) }, uFloor: { value: new Vector3(0.075, 0.085, 0.045) }, uShade: { value: none }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1, 0) }, uScale: { value: 1 }, uNight: { value: 1 }, uLit: { value: new Array<number>(16).fill(1.1) }, uPlaster: { value: new Vector3(0.80, 0.68, 0.46) }, uPlasterB: { value: new Vector3(0.62, 0.48, 0.29) } };
  const uAsp = { value: 2 }, hills = new Mesh(bin.keep(new PlaneGeometry(1, 1)), T.mat(HILLS, { uAsp }, T.soft)); hills.renderOrder = -10; hills.frustumCulled = false; scene.add(hills);
  const land = new Mesh(new BufferGeometry(), bin.keep(masonMaterial(G, { fine: false }))); land.frustumCulled = false; scene.add(land);
  const mat = bin.keep(masonMaterial(G, { fine: false, vert: VERT, head: HEAD, extra: EXTRA })), kinds = Array.from({ length: KINDS }, (_, k) => { const g = bin.keep(house(k, lite)), info = new InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute("aI", info); const mesh = bin.keep(new InstancedMesh(g, mat, N)); mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); return { mesh, info }; });
  let data: MedinaData = { win: [], extra: [], sel: -1, cols: 6, dir: "" }, w = 1, h = 1, clock = 0, ey = 0, first = true;
  const at = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, s: 1, sx: 0, sy: 0 })), rise: Spring[] = Array.from({ length: N }, () => ({ x: 0, v: 0 })), up = new Float32Array(N), kindOf = (i: number) => (i * 7 + Math.floor(i / 6) * 2) % KINDS, slot = new Array<number>(N).fill(0), m4 = new Matrix4(), q = new Quaternion(), p = new Vector3(), k = new Vector3();
  const build = () => {
    const list = spotsIn(env.host, "[data-cell]"); if (list.length < N || w < 2) return; const D = Math.max(900, w * 1.5); cam.size(w, h, D); ey = h * 0.62;
    const cols = data.cols, rows = N / cols, wide = list[N - 1].w; // s-saff l-lwel (l-te7t) = z 0
    list.forEach((e, i) => { const r = e.w / wide, z = D * (1 - 1 / r), sx = e.x + e.w / 2 - w / 2, sy = h / 2 - e.y - e.h; Object.assign(at[i], { sx, sy: sy + e.h / 2, x: sx / r, y: ey + (sy - ey) / r, z, s: wide * 0.86 }); });
    const s = wide * 0.86, U = (v: number) => v / s, m = new Mason();
    // Stoura d l-jbel: kol saff 3la derja b jidar d l-7jer
    for (let r = 0; r < rows; r++) {
      const a = at[r * cols], b = at[r * cols + cols - 1], nx = r < rows - 1 ? at[(r + 1) * cols] : null, x0 = U(Math.min(a.x, b.x)) - 0.75, x1 = U(Math.max(a.x, b.x)) + 0.75, y = U(a.y), z = U(a.z), front = z + 0.34, back = z - 1.6, low = nx ? U(nx.y) - 0.1 : y - 0.32;
      m.use(stone, 0.2).quad([x0, y, front], [x1, y, front], [x1, y, back], [x0, y, back], [[x0, 0], [x1, 0], [x1, 2], [x0, 2]], [0.6, 0.35]); m.use(MAT.brick).quad([x0, low, front], [x1, low, front], [x1, y, front], [x0, y, front], [[x0, low], [x1, low], [x1, y], [x0, y]], [0.35, 0.85]);
      m.use(brass).in((x0 + x1) / 2, y - 0.01, front, 0, () => m.box(x1 - x0, 0.025, 0.03, { ao: 1 })); [[x0, -1], [x1, 1]].forEach(([x]) => m.use(MAT.brick).quad([x, low, back], [x, low, front], [x, y, front], [x, y, back]));
      [x0 + 0.13, x1 - 0.13].forEach((x, j) => m.in(x, y, z - 0.12 - j * 0.1, j, () => { const t = 0.75 + 0.35 * ((r * 3 + j * 2) % 3) * 0.5; m.use(leaf, 0.3).lathe([[0.004, 0.02], [0.085, t * 0.2], [0.095, t * 0.45], [0.05, t * 0.8], [0.002, t]], 8, { ao: 0.7 }); }));
    }
    const top = at[0], topB = at[cols - 1]; m.in(U((top.x + topB.x) / 2), U(top.y) + 0.30, U(top.z) - 1.75, 0, () => { m.use(MAT.plaster, 0.3); m.in(0, 0, 0, 0, () => { m.box(2.4, 0.62, 0.8, { ao: 0.5 }); m.in(0, 0.62, 0, 0, () => m.use(tile).hip(2.55, 0.95, 0.30, 1.5)); m.in(0, 0.10, 0.412, 0, () => m.arcade(2.3, 0.5, [-3, -2, -1, 0, 1, 2, 3].map((i) => ({ x: i * 0.31, w: 0.20, h: 0.34, lit: 6 })), { deep: 0.01, every: 6 })); }); m.down(0.0, 0, -0.55, 0, 2.6); minaret(m); m.up(); });
    land.geometry.dispose(); land.geometry = m.build(); land.scale.setScalar(s); G.uScale.value = s;
    const far = D * 0.6, f = (D + far) / D; hills.position.set(0, ey + (h * 0.02 - ey) * f, -far); hills.scale.set(w * f * 1.1, h * 1.0 * f, 1); uAsp.value = (w / h) * 1.6;
    kinds.forEach((x) => { x.mesh.count = 0; }); for (let i = 0; i < N; i++) { const g = kinds[kindOf(i)]; slot[i] = g.mesh.count++; }
    paint();
  };
  const paint = () => { for (let i = 0; i < N; i++) kinds[kindOf(i)].info.setXYZW(slot[i], data.win[i] ?? 0, data.extra[i] ?? 0, i === data.sel ? 1 : 0, (i * 5 + Math.floor(i / 7)) % 6); kinds.forEach((x) => { x.info.needsUpdate = true; }); };
  return {
    scene, cam,
    set: (d) => { const turned = d.cols !== data.cols || d.dir !== data.dir; data = d; if (turned && !first) requestAnimationFrame(() => { build(); env.wake(0.8); }); else paint(); },
    size: (a, b) => { w = a; h = b; build(); first = false; },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 2.4; cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.30 + (env.reduced ? 0 : Math.sin(t * 0.2) * w * 0.025), ey + hand.on * clamp(hand.y, -h / 2, h / 2) * 0.15);
      for (let i = 0; i < N; i++) {
        const a = at[i], r = rise[i], go = env.reduced || clock > 0.15 + (i % data.cols) * 0.05 + Math.floor(i / data.cols) * 0.10; if (env.reduced) r.x = 1; else if (spring(r, go ? 1 : 0, 70, 9.5, dt)) live = true;
        const dx = (hand.x - a.sx) / (a.s * 0.6), dy = (hand.y - a.sy) / (a.s * 0.6), near = hand.on * Math.exp(-(dx * dx + dy * dy)), goal = (i === data.sel ? 0.13 : 0) + near * 0.07, was = up[i]; up[i] = damp(up[i], goal, 9, env.reduced ? 1 : dt); if (Math.abs(was - up[i]) > 5e-4) live = true;
        const S = a.s * (1 + up[i] * 0.55); m4.compose(p.set(a.x, a.y + up[i] * a.s * 0.25, a.z + up[i] * a.s * 0.9), q, k.set(S, S * Math.max(0.001, r.x) * (1 + 0.06 * ((i * 5) % 3)), S)); kinds[kindOf(i)].mesh.setMatrixAt(slot[i], m4);
      }
      kinds.forEach((x) => { x.mesh.instanceMatrix.needsUpdate = true; }); return live;
    },
    dispose: () => { land.geometry.dispose(); bin.empty(); T.empty(); },
  };
};
