// Riwaq d s-salawat: 5 9was m-7fourin f l-7it, wra kol wa7ed s-sma dyal wa9to (fjer, chems l-fo9, 3ser, moghrib, hilal).
// T-sellat = l-9endil dyalha cha3el w d-dow kay-khrej 3la l-7it. L-jaya = kat-ndeh. 5 draw calls (kolchi "instanced").
import { BufferGeometry, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, Object3D, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";
import { ARCH } from "@/lib/arches";
import { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, P2, Spring, WindowCamera, clamp, damp, plate, spring, sweep } from "../kit";
import { pic, ready } from "./assets";
import { MOSAIC, toolbox } from "./studio";

export type DoorState = "done" | "next" | "past" | "later";
export interface ArcadeData { states: DoorState[]; /** 0..4 (fajr..isha) f t-tertib li kay-bano f l-écran */ phases: number[]; /** px: ras, ktaba t7t, jnab */ top: number; foot: number; side: number }

const V5 = /* glsl */ `
attribute vec3 aC; attribute float aX; varying vec3 vP, vN, vO, vC; varying float vA; varying vec2 vUv;
void main() { vC = aC; vA = aX; vUv = uv; vO = position; mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
// vC = (d-dow d l-9endil, "ndeh", phase)
const SKY = /* glsl */ `
varying vec3 vP, vO, vC; varying float vA; varying vec2 vUv; uniform float uTime, uW, uH, uWide; uniform sampler2D uCity;
// L-mdina d l-hero (mdina.webp): chems, sma, w (chedd + chrajem), kol lou7a fo9 khtha
vec3 panel(vec2 q, float y0, float n) { float x = abs(fract(q.x * 0.5) * 2.0 - 1.0) * 0.996 + 0.002, h = 1.0 - clamp(q.y, 0.004, 1.0), t = (y0 + h * (n - 1.0) + 0.5) / 2220.0, d = (n + 8.0) / 2220.0; return vec3(texture2D(uCity, vec2(x, 1.0 - t)).r, texture2D(uCity, vec2(x, 1.0 - t - d)).r, texture2D(uCity, vec2(x, 1.0 - t - 2.0 * d)).r * step(q.y, 0.995)); }
void main() {
  // Kol sma kat-ban ghir men l-9ews dyalha
  vec3 e0 = cameraPosition + (vP - cameraPosition) * (cameraPosition.z / (cameraPosition.z - vP.z)); if (abs(e0.x - vA) > uW * 0.52) discard;
  float ph = floor(vC.z + 0.5), y = (vO.y + uH) / (uH * 1.5); vec2 q = vO.xy / uW; vec3 top, low; vec2 sun = vec2(0.0, 0.1); float size = 0.12;
  if (ph < 0.5) { top = vec3(0.012, 0.070, 0.072); low = vec3(0.46, 0.56, 0.36); sun = vec2(0.0, -1.18); size = 0.0; }
  else if (ph < 1.5) { top = vec3(0.045, 0.30, 0.245); low = vec3(0.42, 0.66, 0.46); sun = vec2(0.17, -0.27); size = 0.10; }
  else if (ph < 2.5) { top = vec3(0.055, 0.235, 0.17); low = vec3(0.80, 0.62, 0.28); sun = vec2(-0.19, -0.52); size = 0.12; }
  else if (ph < 3.5) { top = vec3(0.045, 0.085, 0.060); low = vec3(0.98, 0.46, 0.13); sun = vec2(0.0, -0.90); size = 0.17; }
  else { top = vec3(0.004, 0.026, 0.024); low = vec3(0.022, 0.120, 0.095); sun = vec2(0.16, -0.28); size = 0.11; }
  vec3 c = mix(low, top, smoothstep(0.10, 0.86, y)); float d = length(q - sun);
  if (ph > 3.5) {
    float moon = smoothstep(0.008, -0.008, max(d - size, size * 0.92 - length(q - sun - vec2(0.045, 0.022)))); c += vec3(1.0, 0.92, 0.70) * (moon * 1.3 + 0.10 * exp(-d * 6.0));
    vec2 g = q * 11.0, id = floor(g); float s = hash21(id); c += vec3(0.9, 0.95, 0.8) * step(0.80, s) * smoothstep(0.10, 0.0, length(fract(g) - 0.5)) * (0.5 + 0.5 * sin(uTime * (0.6 + s) + s * 60.0));
  } else c += vec3(1.0, 0.82, 0.48) * (smoothstep(0.01, -0.01, d - size) * 0.9 * step(0.01, size) + 0.42 * exp(-d * 3.6));
  // Mdina mn Blender, wa7da mor l-5 9was kamlin: l-b3ida f d-dbaba, l-9riba b chrajem m-dwwyin b l-lil
  float fl = -uH / uW * 0.965, wx = (e0.x + (vP.x - e0.x)) / uWide, wy = (q.y - fl) * uW / uWide, dusk = smoothstep(2.5, 3.0, ph), night = max(step(ph, 0.5) * 0.75, step(3.5, ph)); vec3 stone = vec3(0.92, 0.82, 0.60), amb = mix(top, low, 0.45) + vec3(0.010, 0.026, 0.022) * step(3.5, ph);
  vec3 A = panel(vec2(wx * 2.60 + 0.3, (wy - 0.034) / 0.122), 1272.0, 308.0), B = panel(vec2(wx * 3.1 + 0.62, wy / 0.131), 0.0, 416.0); float sun_ = (1.0 - night) * (0.55 + 0.45 * dusk);
  vec3 ca = stone * (amb * A.y * 1.1 + low * A.x * 0.5 * sun_), cb = stone * (amb * B.y * 0.85 + low * B.x * 0.75 * sun_) + vec3(0.002, 0.010, 0.007); float lamp = max(night, dusk * 0.6);
  c = mix(c, mix(ca, low, 0.40 - 0.15 * night) + vec3(1.0, 0.70, 0.30) * max(A.z * 2.0 - 1.0, 0.0) * lamp * 0.7, min(A.z * 2.0, 1.0)); c = mix(c, cb + vec3(1.0, 0.68, 0.28) * max(B.z * 2.0 - 1.0, 0.0) * lamp, min(B.z * 2.0, 1.0));
  // Li fatet bla ma t-sella w li mazal: tafya. L-jaya: kat-ndeh. T-sellat: ghar9a f d-dhab
  float on = clamp(vC.x + vC.y, 0.0, 1.0); c *= mix(0.62, 1.0 + 0.22 * vC.y * sin(uTime * 2.2), on);
  c = mix(c, c * 0.55 + vec3(0.66, 0.40, 0.12) * (0.4 + 0.6 * exp(-length(q - vec2(0.0, -0.25)) * 1.6)), vC.x * 0.50);
  gl_FragColor = vec4(ton(c), 1.0);
}`;
const REVEAL = MOSAIC + /* glsl */ `
varying vec3 vP, vN, vC; varying vec2 vUv; uniform float uDeep, uTile;
void main() {
  vec3 N = normalize(vN), T = normalize(vec3(-N.y, N.x, 0.0)), n, rd = normalize(vP - cameraPosition); vec2 zk; float k = clamp(-vP.z / uDeep, 0.0, 1.0);
  vec3 c = mosaic(vUv / uTile, 1.0, n, zk); n = normalize(T * n.x + vec3(0.0, 0.0, 1.0) * n.y + N * n.z);
  float up = n.y * 0.5 + 0.5; vec3 lit = c * (0.30 + 0.60 * k * up + (vC.x * 2.3 + vC.y * 0.8) * (0.25 + 0.75 * k) * (0.5 + up)) + ${GOLD} * vC.x * 0.05 + glaze(rd, n, 0.3 + vC.x) * (0.10 + 0.30 * vC.x + 0.15 * vC.y);
  gl_FragColor = vec4(ton(lit), 1.0);
}`;
const TRIM = /* glsl */ `
varying vec3 vP, vN, vO, vC; varying vec2 vUv; uniform float uTime, uT;
void main() {
  // 7bel d dhab m-beroum, kima dak dyal l-bab l-kbir
  float s_ = (vUv.x + vUv.y * 1.1) * 6.2831853 / (uT * 2.3), fade = smoothstep(4.0, 1.5, fwidth(s_)), rope = smoothstep(uT * 5.0, uT * 4.2, vUv.y) * fade, pit = 0.5 + 0.5 * cos(s_);
  vec3 N = normalize(vN); N = normalize(N + rope * 0.75 * sin(s_) * normalize(vec3(-N.y, N.x, 0.25))); vec3 V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec3 R = reflect(-V, N); R.x = min(R.x, 0.62);
  vec3 c = env(R, 0.4 + 0.6 * vC.x) * BRASS * mix(0.62, 1.12, clamp(vC.x + vC.y, 0.0, 1.0)) + vec3(1.0, 0.70, 0.30) * vC.y * (0.24 + 0.16 * sin(uTime * 2.2)) + ${GOLD} * vC.x * 0.12; c *= 1.0 - 0.55 * rope * (1.0 - pit) * (1.0 - pit);
  gl_FragColor = vec4(ton(c), 1.0);
}`;
const LAMP = /* glsl */ `
varying vec3 vP, vN, vO, vC;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float glass = step(-0.62, vO.y) * step(vO.y, 0.30), a = atan(vO.z, vO.x) * 1.9099, rib = smoothstep(0.10, 0.18, abs(fract(a) - 0.5)); glass *= 1.0 - smoothstep(0.40, 0.44, abs(fract(a) - 0.5));
  vec3 m = env(reflect(-V, N), vC.x) * BRASS, g = mix(vec3(0.03, 0.12, 0.085), vec3(1.0, 0.74, 0.34) * (1.2 + 2.6 * pow(max(dot(N, V), 0.0), 2.0)), vC.x);
  g += vec3(0.4, 0.5, 0.35) * pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.3; gl_FragColor = vec4(ton(mix(m, g, glass)), 1.0);
}`;
const WALL = MOSAIC + /* glsl */ `
varying vec3 vP; uniform vec4 uA[5]; uniform vec2 uBox; uniform float uSill, uTile, uTime;
void main() {
  vec3 n, rd = normalize(vP - cameraPosition); vec2 zk; vec3 c = mosaic(vP.xy / uTile, 0.0, n, zk) * 1.15;
  float g = 0.0, spill = 0.0;
  for (int i = 0; i < 5; i++) { vec2 d = vP.xy - uA[i].xy; float r = length(d / vec2(1.0, 1.25)) / uA[i].z; vec3 to = normalize(vec3(-d, uA[i].z * 0.55)); g += uA[i].w * exp(-r * 1.15) * (0.25 + 1.5 * max(dot(n, to), 0.0)); float b = uSill - vP.y; spill += uA[i].w * step(0.0, b) * exp(-b / uA[i].z * 1.1) * smoothstep(uA[i].z * (0.95 + b / uA[i].z * 0.35), uA[i].z * 0.25, abs(d.x)); }
  float v = 1.0 - 0.5 * smoothstep(0.2, 0.75, length(vP.xy / uBox)); vec3 lit = c * (0.62 * v + 0.25 * smoothstep(-0.5, 0.5, vP.y / uBox.y)) + (c * 2.6 + vec3(0.16, 0.10, 0.030)) * (g * 0.62 + spill * 0.40); lit *= 0.55 + 0.62 * max(dot(n, vec3(-0.30, 0.62, 0.73)), 0.0); lit += glaze(rd, n, 0.5) * (0.30 + g) * v * zk.x;
  gl_FragColor = vec4(ton(lit) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

export const makeArcade: Make<ArcadeData> = (env: Env): Piece<ArcadeData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), N = 5, uDeep = { value: 60 }, uTile = { value: 13 }, uW = { value: 1 }, uH = { value: 1 }, uTime = T.time;
  const A = Array.from({ length: N }, () => new Vector4(0, 0, 1, 0)), wallU = { uA: { value: A }, uBox: { value: new Vector2() }, uSill: { value: 0 }, uTile: { value: 34 }, ...T.wall() }, uT = { value: 2 }, uWide = { value: 300 };
  const mSky = T.mat(SKY, { uW, uH, uWide, uCity: { value: pic(env.renderer, "mdina") } }, { vert: V5 }), mRev = T.mat(REVEAL, { uDeep, uTile, ...T.wall() }, { vert: V5, ...T.two }), mTrim = T.mat(TRIM, { uT }, { vert: V5, ...T.two }), mLamp = T.mat(LAMP, {}, { vert: V5 }), mWall = T.mat(WALL, wallU), mSill = mTrim;
  const cells = new Float32Array(N * 3), attr = new InstancedBufferAttribute(cells, 3), xs = new InstancedBufferAttribute(new Float32Array(N), 1);
  const lampGeo = T.keep(new LatheGeometry([[0, -1.25], [0.05, -1.12], [0.12, -0.98], [0.2, -0.86], [0.5, -0.74], [0.56, -0.62], [0.72, -0.2], [0.5, 0.3], [0.56, 0.36], [0.42, 0.5], [0.22, 0.72], [0.1, 0.95], [0.12, 1.05], [0.05, 1.15], [0.022, 1.2], [0.022, 9]].map(([x, y]) => new Vector2(x, y)), 18));
  let geos: BufferGeometry[] = [], meshes: Mesh[] = [], data: ArcadeData = { states: [], phases: [0, 1, 2, 3, 4], top: 60, foot: 70, side: 20 }, w = 1, h = 1, lamps: InstancedMesh | null = null, aw = 1, ah = 1, lampR = 10;
  const swing: Spring[] = Array.from({ length: N }, () => ({ x: 0, v: 0 })), heat = new Float32Array(N), glow = new Float32Array(N), call = new Float32Array(N);
  const m4 = new Matrix4(), dummy = new Object3D(), q = new Quaternion(), zAxis = new Vector3(0, 0, 1); let cy = 0, first = true;
  const inst = (g: BufferGeometry, m: ShaderMaterial, own = true) => { if (own) geos.push(g); g.setAttribute("aC", attr); g.setAttribute("aX", xs); const x = new InstancedMesh(g, m, N); x.frustumCulled = false; scene.add(x); meshes.push(x); return x; };
  const build = () => {
    if (w < 2) return;
    meshes.forEach((m) => { m.removeFromParent(); if (m instanceof InstancedMesh) m.dispose(); }); geos.forEach((g) => g.dispose()); geos = []; meshes = [];
    const cell = (w - data.side * 2) / N; ah = h - data.top - data.foot; aw = Math.min(cell * (w < 560 ? 0.80 : 0.74), ah * 0.72);
    const pts = ARCH.horseshoe.pts, tall = aw / 0.68, cut = 0.56, open: P2[] = pts.map(([x, y]) => [(x - 0.5) * aw, y <= cut ? -y * tall : -(cut * tall + ((y - cut) / (1 - cut)) * (ah - cut * tall))]);
    cy = h / 2 - data.top; uW.value = aw; uH.value = ah; uDeep.value = Math.min(70, aw * 0.8); uTile.value = Math.max(14, aw * 0.34);
    const arch = open.map(([x, y]) => [x, y] as P2);
    // L-7it b 5 t9abi
    const outer: P2[] = [[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]], cx = (i: number) => -w / 2 + data.side + cell * (i + 0.5);
    const wall = plate(outer, Array.from({ length: N }, (_, i) => arch.map(([x, y]) => [x + cx(i), y + cy] as P2))); geos.push(wall); const wm = new Mesh(wall, mWall); wm.frustumCulled = false; scene.add(wm); meshes.push(wm);
    wallU.uBox.value.set(w, h); wallU.uSill.value = cy - ah;
    const reveal = sweep(arch, [[0, -uDeep.value], [0, 0]], true), t = Math.max(1.6, aw * 0.036), trim = sweep(arch, [[-0.4, 0], [-0.2, t * 1.1], [t * 0.7, t * 1.9], [t * 1.7, t * 1.1], [t * 2.1, 0], [t * 2.6, t * 0.6], [t * 3.1, 0]], true);
    const back = new PlaneGeometry(aw * 3.2, ah * 1.9); back.translate(0, -ah * 0.52, 0);
    uT.value = t; uWide.value = Math.max(w, 420); inst(back, mSky); inst(reveal, mRev); inst(trim, mTrim);
    lampR = aw * 0.15; lamps = inst(lampGeo, mLamp, false);
    for (let i = 0; i < N; i++) {
      // S-sma m-9abla m3a l-9ews mn blasst l-3in (l-west), machi mn 9eddam kol 9ews
      const far = 1 + uDeep.value / cam.dist; xs.setX(i, cx(i)); (meshes[1] as InstancedMesh).setMatrixAt(i, m4.makeTranslation(cx(i) * far, (cy - ah * 0.5) * far + ah * 0.5, -uDeep.value)); (meshes[2] as InstancedMesh).setMatrixAt(i, m4.makeTranslation(cx(i), cy, 0)); (meshes[3] as InstancedMesh).setMatrixAt(i, m4);
      A[i].set(cx(i), cy - aw * 0.5, aw * 0.5, 0);
    }
    void mSill;
  };
  const frame = (dt: number, t: number, hand: Hand) => {
    let live = false; uTime.value = t; cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.55, hand.on * clamp(hand.y, -h / 2, h / 2) * 0.3);
    for (let i = 0; i < N; i++) {
      const s = data.states[i], over = hand.on * Math.exp(-(((hand.x - A[i].x) / (aw * 0.6)) ** 2)), to = s === "done" ? 1 : 0, d = first ? 1e3 : dt;
      const was = heat[i]; heat[i] = damp(heat[i], to, env.reduced ? 1e3 : 2.2 - i * 0.15, d); call[i] = damp(call[i], s === "next" ? 1 : 0, 3, d); if (Math.abs(was - heat[i]) > 0.002) live = true;
      glow[i] = heat[i] * (0.92 + 0.08 * Math.sin(t * 7 + i * 2.1) * Math.sin(t * 3.1 + i));
      cells[i * 3] = clamp(glow[i] + over * 0.12, 0, 1.2); cells[i * 3 + 1] = Math.min(1, call[i] + over * 0.4); cells[i * 3 + 2] = data.phases[i];
      A[i].w = glow[i] + call[i] * 0.22 + over * 0.10;
      if (Math.abs(hand.dx) > 0.2 && over > 0.2) swing[i].v += clamp(hand.dx, -30, 30) * 0.05 * over;
      if (spring(swing[i], 0, 42, 2.4, dt)) live = true;
      q.setFromAxisAngle(zAxis, swing[i].x + (env.reduced ? 0 : 0.025 * Math.sin(t * 1.1 + i * 1.7))); dummy.quaternion.copy(q); dummy.scale.setScalar(lampR);
      // Kay-tdelda men l-fo9 d l-9ews
      dummy.position.set(0, -aw * 0.62, 0).applyQuaternion(q).add(zv.set(A[i].x, cy + aw * 0.04, -uDeep.value * 0.42)); dummy.updateMatrix(); lamps?.setMatrixAt(i, dummy.matrix);
    }
    first = false; attr.needsUpdate = true; if (lamps) lamps.instanceMatrix.needsUpdate = true;
    return live;
  };
  const zv = new Vector3();
  return {
    scene, cam, frame,
    set: (d) => { const p = data; data = d; if (p.top !== d.top || p.foot !== d.foot || p.side !== d.side) build(); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(520, w * 0.95)); build(); },
    dispose: () => { meshes.forEach((m) => { if (m instanceof InstancedMesh) m.dispose(); }); geos.forEach((g) => g.dispose()); T.empty(); },
  };
};
export const loadArcade = () => ready("mdina").then(() => makeArcade);
