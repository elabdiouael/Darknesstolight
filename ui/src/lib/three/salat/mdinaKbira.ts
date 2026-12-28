// "L-mdina l-9dima" dayra b l-jame3: ~600 dar (6 chkal + som3a sghira = instances), l-ard li kat-tla3 l j-jbal, w sejra bin d-dyour.
//  - Kol dar tab3a l wa7da mn 5 salawat: mli t-t-sella, mouja d d-dow kat-khrej mn s-som3a w kat-ch3el ch-chrajem dyalha (uWave: fin wslat kol mouja)
//  - L-adhan: 7al9at d d-dhab kay-douzou 3la s-stou7a (uRing)
import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, Mesh, Object3D, ShaderMaterial } from "three";
import { clamp, mix } from "../kit";
import { Kind, Spot, makeChjer } from "../denya/chjer";
import { DELL, HEAVEN } from "../denya/glsl";
import { WARM, bodyMaterial, bread } from "../denya/khebz";
import type { World } from "../denya/world";
import { DYOUR, YARD, dyourGeometry } from "./mdina";

const st = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, h1 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, h2 = (x: number, y: number) => h1(x * 57.3 + y * 131.9), noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
/** 3louw l-ard: l-jame3 f west jefna, l-mdina tal3a mora-h w f j-jnab (b7al Fès) */
export const land = (x: number, z: number) => -0.62 - 0.10 * Math.max(0, z - 2) + 2.9 * st(4.5, 24, -z) + 1.5 * st(16, 44, -z) + 0.95 * st(6, 20, Math.abs(x)) * st(8, -6, z) + 0.42 * (noise(x * 0.16 + 9, z * 0.16) - 0.5) * st(3, 8, Math.hypot(x, z + 1.4));
const inYard = (x: number, z: number, k: number) => x > YARD.l - k && x < YARD.r + k && z > YARD.b - k && z < YARD.f + k;

const GROUND_F = /* glsl */ `
varying vec3 vP, vN; uniform float uLampK;
void main() {
  vec3 N = normalize(vN), d = vP - cameraPosition; float dist = length(d), g = texture2D(uNz, vP.xz * 0.11).r, f = texture2D(uNz, vP.xz * 0.47 + 0.3).g, r = length(vP.xz - vec2(0.0, -1.4)); vec3 street = mix(vec3(0.20, 0.135, 0.085), vec3(0.40, 0.29, 0.19), f), field = mix(vec3(0.055, 0.115, 0.045), vec3(0.26, 0.22, 0.10), smoothstep(0.35, 0.75, g)), c = mix(street, field, smoothstep(17.0, 25.0, r + (g - 0.5) * 9.0));
  float sh = shaded(vP, N); c *= uSunCol * max(dot(N, uSun), 0.0) * sh + mix(uFloor, uSky, 0.5 + 0.5 * N.y) * mix(0.42, 0.95, smoothstep(17.0, 25.0, r)); c += ${WARM} * uLampK * 0.030 * (1.0 - smoothstep(14.0, 24.0, r)) * (0.4 + f); c = haze(c, d / dist, max(dist - 9.0, 0.0), 0.0085); gl_FragColor = vec4(ton(c), 1.0);
}`;
const GROUND_V = "varying vec3 vP, vN; void main() { vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";

/** aH: x = nemra (0..1), y = ay sala (0..4), z = b3d 3la s-som3a, w = lewn */
const VERT_HEAD = "attribute vec4 aH; varying vec4 vH; varying float vYY;", VERT = "vH = aH; vYY = position.y; p.x -= floor(position.x / 2.0 + 0.5) * 2.0;";
const HEAD = "varying vec4 vH; varying float vYY; uniform float uWave[5], uRing, uTime; vec3 tint_(float k) { return k < 0.26 ? mix(vec3(1.02, 0.98, 0.90), vec3(1.0, 0.90, 0.74), k * 3.8) : k < 0.72 ? mix(vec3(0.96, 0.78, 0.56), vec3(0.88, 0.62, 0.42), (k - 0.26) * 2.2) : mix(vec3(0.90, 0.80, 0.66), vec3(0.78, 0.66, 0.52), (k - 0.72) * 3.5); }";
const GLOW = /* glsl */ `
  { int k_ = int(vH.y + 0.5); float w_ = uWave[k_], on_ = smoothstep(0.0, 1.4, w_ - vH.z), g_ = (w_ - vH.z) * 1.1, edge_ = exp(-g_ * g_) * step(0.01, w_) * step(w_, 27.0), ring_ = 0.0;
    if (uRing > 0.0) { float a_ = fract((uRing - vH.z * 0.16) * 0.36); a_ = (a_ - 0.5) * 9.0; ring_ = exp(-a_ * a_) * smoothstep(0.0, 1.5, uRing - vH.z * 0.16) * exp(-vH.z * 0.045); }
    if (id > 3.5 && id < 4.5) { float s_ = fract(sin(dot(floor(vO.xz * 9.0 + vYY * 5.0), vec2(12.9, 78.2)) + vH.x * 91.7) * 4373.5), base_ = step(0.55, s_) * (0.12 + 1.15 * uLampK) * (0.75 + 0.25 * sin(uTime * (0.6 + s_) + s_ * 40.0)); col = vec3(0.03, 0.028, 0.02); gloss = 0.3; e += mix(vec3(1.0, 0.50, 0.15), vec3(1.0, 0.68, 0.30), on_) * (base_ * 0.62 + on_ * (0.55 + 0.75 * uLampK)) * (0.75 + 0.5 * vUv.y * 0.0); }
    else { if (id > 2.5 && id < 3.5) { col = vec3(0.72, 0.42, 0.13); gloss = 0.8; } else if (id > 23.5 && id < 24.5) { float st_ = texture2D(uNz, vec2(vUv.x * 0.9 + vH.x * 7.0, vUv.y * 0.22)).r, sp_ = texture2D(uNz, vUv * 0.55 + vH.x * 3.0).g; col *= tint_(vH.w) * (0.70 + 0.42 * sp_) * mix(1.0, 0.74, smoothstep(0.52, 0.80, st_)) * mix(0.52, 1.0, smoothstep(-0.10, 0.42, vYY)); } e += col * vec3(1.0, 0.62, 0.24) * uLampK * (0.05 + 0.13 * on_) * (0.35 + 1.5 * exp(-max(vYY + 0.1, 0.0) * 4.2)); }
    e += (col + 0.05) * vec3(1.0, 0.72, 0.32) * (edge_ * 2.2 + ring_ * 1.5) * smoothstep(0.1, 0.8, vYY); }`;
const HAZE = "vec3 dv_ = vP - cameraPosition; float dl_ = length(dv_); gl_FragColor = vec4(ton(haze(c, dv_ / dl_, max(dl_ - 9.0, 0.0), 0.0085)), 1.0);";

export const makeMdina = (W: World) => {
  const U = { ...W.u, uWave: { value: [0, 0, 0, 0, 0] }, uRing: { value: 0 } }, S = W.scene;
  // ---- L-ard
  { const nx = 72, nz = 60, X = 34, Z0 = 11, Z1 = -46, p: number[] = [], n: number[] = [], ix: number[] = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = ((i / nx) * 2 - 1) * X, z = mix(Z0, Z1, j / nz), e = 0.3, a = land(x + e, z) - land(x - e, z), b = land(x, z + e) - land(x, z - e), l = Math.hypot(a, 2 * e, b); p.push(x, inYard(x, z, 0.5) ? -1.4 : land(x, z), z); n.push(-a / l, (2 * e) / l, -b / l); if (i < nx && j < nz) { const q = j * (nx + 1) + i; ix.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } }
    const g = W.keep(new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3)); g.setIndex(ix); W.add(new Mesh(g, W.mat(DELL + HEAVEN + GROUND_F, U, { vert: GROUND_V, side: DoubleSide })), S, 20); }
  // ---- D-dyour: ch-chbika mherresa, z-zen9a kat-khelli s-som3a tban
  const { m, cut } = dyourGeometry(), b = W.keep(bread(W.renderer, m, { size: W.hill, fine: W.hill / 2, weight: (n) => (n[1] < -0.5 ? 0.2 : n[1] > 0.5 ? 1 : 0.8) })), body = W.keep(bodyMaterial({ ...U, ...b.u }, { head: HEAD, glow: GLOW, vertHead: VERT_HEAD, vert: VERT }));
  body.vertexShader = body.vertexShader.replace("vec4 w = modelMatrix * vec4(p, 1.0);", "vec4 w = instanceMatrix * vec4(p, 1.0);").replace("mat3 r = mat3(modelMatrix);", "mat3 r = mat3(instanceMatrix);"); body.fragmentShader = body.fragmentShader.replace("gl_FragColor = vec4(ton(c), 1.0);", HAZE);
  const cast = W.keep(new ShaderMaterial({ side: DoubleSide, vertexShader: "void main() { vec3 p = position; p.x -= floor(position.x / 2.0 + 0.5) * 2.0; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(p, 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(1.0); }" }));
  type Home = { x: number; y: number; z: number; r: number; s: number; h: number; q: number }; const homes: Home[][] = DYOUR.map(() => []); let seed = 0;
  for (let j = 0, z = 6.4; z > -27; j++) {
    const far = st(-6, -24, z), pitch = mix(1.02, 1.42, far), half = z > 1 ? 8.5 : mix(12, 23, st(0, -18, z)); for (let x = -half + (j % 2) * pitch * 0.5; x <= half; x += pitch) {
      const a = h1(++seed), c = h1(seed + 777), d = h1(seed + 1999), X = x + (a - 0.5) * 0.26, Z = z + (c - 0.5) * 0.24, S_ = pitch * mix(0.90, 1.06, d); if (inYard(X, Z, 0.62) || (Z > 1 && Math.abs(X) < (Z < 3.3 ? 1.25 : 0.34 + 0.05 * Z)) || (Math.hypot(X / 1.25, Z + 1.4) > 17 + 6 * noise(X * 0.2, Z * 0.2) && d > 0.35)) continue;
      const roll = h1(seed + 4242), kind = roll < 0.27 ? 0 : roll < 0.44 ? 1 : roll < 0.55 ? 2 : roll < 0.75 ? 3 : roll < 0.82 ? 4 : 5; homes[kind].push({ x: X, y: land(X, Z) + (h1(seed + 31) - 0.5) * 0.14, z: Z, r: (Math.floor(h1(seed + 88) * 4) * Math.PI) / 2 + (a - 0.5) * 0.24, s: S_, h: S_ * mix(0.86, 1.28, h1(seed + 555)), q: d });
    }
    z -= pitch * 0.98;
  }
  const o = new Object3D(), near: InstancedMesh[] = [], town = homes.map((list, k) => {
    list.sort((p, q) => Math.hypot(p.x, p.z + 1.4) - Math.hypot(q.x, q.z + 1.4)); const g = W.keep(new BufferGeometry()), src = b.geo, full = b.full.index!.array; (["position", "normal", "uv", "aM"] as const).forEach((n) => g.setAttribute(n, b.full.attributes[n])); (["aB", "aT"] as const).forEach((n) => g.setAttribute(n, src.attributes[n])); g.setIndex(new BufferAttribute(new Uint32Array(full.slice(cut[k] * 3, cut[k + 1] * 3)), 1));
    const info = new InstancedBufferAttribute(new Float32Array(list.length * 4), 4), mesh = W.keep(new InstancedMesh(g, body, list.length)); g.setAttribute("aH", info); list.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.r, 0); o.scale.set(q.s, q.h, q.s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); info.setXYZW(i, h1(i + k * 91), Math.floor(h1(i * 3 + k * 17 + 5) * 5), Math.hypot(q.x, q.z), q.q); }); mesh.instanceMatrix.needsUpdate = true; W.add(mesh, S, 10);
    // D-dell: ghir li 9rab
    const twin = new InstancedMesh(g, body, list.length); twin.instanceMatrix = mesh.instanceMatrix; twin.count = list.findIndex((q) => Math.hypot(q.x, q.z + 1.4) > 9.5); if (twin.count < 0) twin.count = list.length; near.push(twin); W.dell.add(twin, cast); return { mesh, n: list.length };
  });
  // ---- Ch-chjer: nakhel fo9 s-stou7a, sarw, zitoun; ltchin f s-s7en
  const P: Partial<Record<Kind, Spot[]>> = { ltchin: [[1.28, 0, -0.55, 0.62, 0.3], [2.88, 0, -0.55, 0.60, 1.4]], nekhla: [[1.32, 0, -2.35, 0.98, 2.2], [-4.35, land(-4.35, 0.2), 0.2, 1.10, 0.4], [4.45, land(4.45, -0.6), -0.6, 1.02, 4.1]], sarwa: [[-3.95, land(-3.95, -2.6), -2.6, 1.05, 0], [3.98, land(3.98, -3.3), -3.3, 1.12, 1]], zitouna: [[-4.5, land(-4.5, 1.9), 1.9, 0.85, 0.7]] };
  for (let i = 0; i < 46; i++) { const a = h1(i + 7001) * Math.PI * 2, r = 5 + 17 * Math.sqrt(h1(i + 8001)), x = Math.sin(a) * r * 1.15, z = -1.4 - Math.abs(Math.cos(a)) * r * (i % 5 ? 1 : -0.22); if (inYard(x, z, 0.4) || (z > 0 && Math.abs(x) < 1.6)) continue; const k: Kind = i % 3 === 0 ? "nekhla" : i % 3 === 1 ? "sarwa" : "zitouna"; P[k]!.push([x, land(x, z) - 0.05, z, (k === "nekhla" ? 1.0 : k === "sarwa" ? 1.15 : 0.95) * (0.85 + 0.45 * h1(i + 31)), a * 3]); }
  const chjer = makeChjer(W, P);
  return {
    U, chjer, again: b.again, /** ch7al mn dar (jihaz d3if: li 9rab bo7dhom) */ thin: (k: number) => { town.forEach((t) => { t.mesh.count = Math.round(t.n * k); }); chjer.thin(k < 1 ? 0.5 : 1); },
  };
};
