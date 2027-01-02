// "T-triya": taj d dheb m-3ell9 b selsla, w 5 9nadel d zjaj kol we7ed b sala (Blender, tools/denya/triya.py). L-9endil li f we9to kay-nzel l-9eddam w kay-kber; l-khrin dayrin b l-halazoun mora.
//  - Jerr = t-taj kay-dour, l-9nadel kay-tle3o w kay-nezlo, w kay-tmaylo b7al b 7e99 (pendule). Lamsa = pick().
//  - Kol sala t-sellat: l-9endil dyalha kay-ch3el. L-khoms kamlin: n-najma d l-west katt-ch3el w kat-rmi njoum 3la l-7itan.
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CubeCamera, DoubleSide, Euler, FrontSide, HalfFloatType, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, Object3D, PerspectiveCamera, PlaneGeometry, Points, Quaternion, Ray, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, type IUniform, type Side } from "three";
import { Spring, clamp, damp, ease, mix, spring } from "../kit";
import { HGLSL } from "../denya/glsl";
import { Cooked, skin, unpack } from "../denya/mjessem";
import type { World } from "../denya/world";
import { DAKHEL } from "./dakhel";
import { Aw9at, makeLou7at, rowOf } from "./lou7at";

export interface TriyaData { /** 0 fat we9tha, 1 t-sellat, 2 we9tha daba, 3 mazal */ state: number[]; words: Aw9at; rtl: boolean; /** l-9endil li khass y-koun l-9eddam */ front: number }
/** 9yasat (tools/denya/triya.py): nefs l-ar9am */
const R = 1.026, HOOK = 1.370, PW = 0.78, PH = 0.275, PY = -0.305, STEP = (Math.PI * 2) / 5, LINK = 0.0555;
/** Kol 9endil: 3louw 7sab blasto f d-dewra */
export const CY = 4.86, FOOT = 0.95, riseOf = (c: number) => 1.216 * (1 - c), sizeOf = (c: number) => 1 + 0.22 * ease((c - 0.45) / 0.55);

const V = (x = "") => /* glsl */ `
attribute vec4 aT, aQ; varying vec3 vP, vN, vT, vS, vO; varying vec2 vB, vL; ${x ? "attribute vec2 aLit; varying vec2 vLit;" : ""}
void main() {
  vB = aQ.xy; vL = aQ.zw; vO = position; ${x} mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
  vec4 w = m * vec4(position, 1.0); vP = w.xyz; mat3 r = mat3(m); vN = r * normal; vT = r * aT.xyz; vS = cross(vN, vT) * sign(aT.w); gl_Position = projectionMatrix * viewMatrix * w; }`;
const HEAD = /* glsl */ `
${HGLSL}
${DAKHEL}
varying vec3 vP, vN, vT, vS, vO; varying vec2 vB, vL; uniform sampler2D uBake, uBump, uDow; uniform samplerCube uEnv; uniform float uEco, uTime;
/** L-bit kif kay-ban mn blasst t-triya. Mora l-camera (fin ma kayen walou m-rsoum) = nefs l-7it, m3a ch-chrajem */
vec3 hall(vec3 r, float lod) { vec3 c = textureLod(uEnv, vec3(r.xy, -abs(r.z)), lod).rgb; float k = max(dot(r, uSun), 0.0); return c * (r.z > 0.0 ? 0.8 : 1.0) + uSunCol * (smoothstep(0.90, 0.97, k) * 0.20 + pow(k, 5.0) * 0.10) + (uSky + uSunCol * 0.10) * 0.45 * smoothstep(0.16, 0.02, abs(r.x + 0.52)) * smoothstep(-0.7, 0.2, r.y); }
/** Dheb: kolchi n3ikas */
vec3 gold(vec3 col, vec3 N, vec3 G, vec3 V, float gloss, float ao) {
  col *= vec3(1.0, 0.86, 0.74); vec3 r = reflect(-V, N); float f = pow(1.0 - max(dot(N, V), 0.0), 5.0), w = dot(G, uSun) > 0.0 ? window_(vP) * shaded(vP, G) : 0.0; vec3 F = mix(col, vec3(1.0), f * 0.7), H = normalize(uSun + V);
  return F * (hall(r, mix(4.0, 0.8, gloss)) * mix(0.35, 1.0, ao) * 1.55 + sparks(vP, r, 22.0) * 2.2 + uSunCol * w * (pow(max(dot(N, H), 0.0), 90.0) * 0.75 + 0.06 * max(dot(N, uSun), 0.0))) + col * (lamps(vP, N, 0.5) * 0.30 + mix(uFloor, uSky, N.y * 0.5 + 0.5) * 0.10) * ao;
}`;
const BUMP = "vec4 t = texture2D(uBake, vB); vec2 b = texture2D(uBump, vB).rg; vec3 l = texture2D(uDow, vL).rgb, col = t.rgb * t.rgb, V = normalize(cameraPosition - vP), G = normalize(vN); float gloss = t.a, ao = clamp(l.r * l.r * 1.25, 0.0, 1.0); vec2 s = (b - 0.5) / 0.3; if (uEco > 0.5) s *= 0.0; vec3 N = normalize(G + normalize(vT) * s.x + normalize(vS) * s.y); float back = dot(G, V) < 0.0 ? -1.0 : 1.0; N *= back; G *= back;";
const METAL_F = `${HEAD} void main() { ${BUMP} gl_FragColor = vec4(ton(gold(col, N, G, V, gloss, ao)), 1.0); }`;
/** Bellor: d-dow kay-t-9ssem (7mer / khder / zre9) */
const CRYSTAL_F = /* glsl */ `${HEAD} uniform float uGleam; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float f = 0.04 + 0.96 * pow(1.0 - dot(N, V), 4.0); vec3 a = refract(-V, N, 0.70), b = refract(-V, N, 0.66), d = refract(-V, N, 0.62), r = reflect(-V, N);
  vec3 c = vec3(hall(a, 1.5).r, hall(b, 1.5).g, hall(d, 1.5).b) * 1.7 + hall(r, 0.5) * (0.25 + f) + (uSky + uSunCol * 0.12) * 0.16, k = vec3(sparks(vP, a, 60.0).r, sparks(vP, b, 60.0).g, sparks(vP, d, 60.0).b) * vec3(1.0, 1.25, 2.0); gl_FragColor = vec4(ton(c + k * 5.0 + sparks(vP, r, 90.0) * 3.0 + uWarm * uGleam * (0.10 + 0.5 * f)), 1.0); }`;
/** Zjaj m-zouwwe9 b dheb; aLit.x = ch7al ch3el l-9endil */
const GLASS_F = /* glsl */ `${HEAD} varying vec2 vLit; void main() { ${BUMP} float paint = smoothstep(0.52, 0.74, gloss), q = (vO.y - 0.40) * 2.5, g = exp(-q * q), on = vLit.x, face = abs(dot(N, V)), f = 0.05 + 0.95 * pow(1.0 - face, 3.5); vec3 r = reflect(-V, N), glow = uWarm * on;
  vec3 gl = hall(r, 1.0) * f * 1.1 + sparks(vP, r, 50.0) * 0.8 + vec3(0.030, 0.150, 0.100) * (uSky * 0.5 + uSunCol * 0.06) * (0.4 + f) + glow * vec3(1.0, 0.92, 0.72) * (0.16 + 1.05 * g) * (0.45 + 0.55 * face) * 1.5; float a = clamp(0.14 + f * 0.62 + on * 0.55 * g, 0.0, 0.94);
  vec3 au = gold(vec3(1.0, 0.66, 0.24), N, G, V, 0.8, max(ao, 0.6)) * (1.0 - 0.45 * min(on, 1.0) * g) + glow * vec3(1.0, 0.45, 0.12) * (0.04 + 0.20 * g); gl_FragColor = vec4(ton(mix(gl, au, paint)), 1.0) * mix(a, 1.0, paint); }`;
const PLATE_V = "attribute vec2 aRow; varying vec2 vU; varying vec3 vP, vN; void main() { vU = vec2(uv.x, aRow.x + uv.y * aRow.y); mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }";
const PLATE_F = /* glsl */ `${HGLSL} varying vec2 vU; varying vec3 vP, vN; uniform sampler2D uText; uniform float uDark; uniform vec3 uSunCol; void main() { vec3 c = pow(texture2D(uText, vU).rgb, vec3(2.2)), V = normalize(cameraPosition - vP), r = reflect(-V, normalize(vN)); float sheen = smoothstep(0.10, 0.0, abs(r.x * 0.8 + r.y - 0.16)) * 0.06; gl_FragColor = vec4(ton(c * mix(1.75, 1.15, uDark) + sheen * (0.4 + uSunCol * 0.3)), 1.0); }`;
/** Cha3la: l-west abyed, hala dafya */
const FLAME_V = "attribute vec2 aLit; varying vec2 vU, vLit; void main() { vU = uv * 2.0 - 1.0; vLit = aLit; vec4 w = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(instanceMatrix[1].xyz); gl_Position = projectionMatrix * (viewMatrix * w + vec4(position.xy * s, 0.0, 0.0)); }";
const FLAME_F = /* glsl */ `varying vec2 vU, vLit; uniform vec3 uWarm; uniform float uTime; void main() { float w = sin(uTime * 5.3 + vLit.y * 9.0) * 0.5 + sin(uTime * 8.1 + vLit.y * 5.0) * 0.5; vec2 p = vU * 3.4; p.x += w * 0.05 * max(p.y, 0.0); float y = p.y + 0.10, r = length(vec2(p.x * (1.9 + max(y, 0.0) * 2.4), y * (y > 0.0 ? 0.95 : 2.1))), core = smoothstep(0.42, 0.10, r), d = length(vU); vec3 c = vec3(1.0, 0.86, 0.60) * core * 5.0 + uWarm * (exp(-d * d * 7.0) * 0.55 + exp(-d * 9.0) * 0.8) * smoothstep(1.0, 0.5, d); gl_FragColor = vec4(c * vLit.x * (uHdr > 0.5 ? 1.0 : 0.5), 0.0); }`;
const SOLID = "void main() { mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\n m = m * instanceMatrix;\n#endif\n gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }";

export const makeTriya = (W: World, src: Cooked, u: Record<string, IUniform>, hall: Object3D) => {
  const r = W.renderer, half = r.extensions.has("EXT_color_buffer_float") || r.extensions.has("EXT_color_buffer_half_float"), env = W.keep(new WebGLCubeRenderTarget(W.small ? 64 : 128, { type: half ? HalfFloatType : UnsignedByteType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })), eye = new CubeCamera(0.2, 40, env); eye.position.set(0, 2.9, 0); eye.updateMatrixWorld(true);
  const k = W.keep(skin(r, src, { size: Math.min(W.px, 2048), fine: W.fine })), U = { ...u, ...k.u, uEnv: { value: env.texture }, uGleam: { value: 0 } } as Record<string, IUniform>, root = W.group(0, 0, 0), crown = new Object3D(); root.add(crown);
  const part = (n: string) => W.keep(unpack(src.glb, `stone_${n}`)!), shader = (vertexShader: string, fragmentShader: string, side: Side = DoubleSide, x: object = {}) => W.keep(new ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, side, defines: { FINE: "" }, ...x }));
  const metal = shader(V(), METAL_F), crystal = shader(V(), CRYSTAL_F), solid = W.keep(new ShaderMaterial({ vertexShader: SOLID, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }", side: DoubleSide })), many = (g: BufferGeometry, m: ShaderMaterial, n: number, to: Object3D, order: number) => W.add(W.keep(new InstancedMesh(g, m, n)), to, order);
  const taj = W.add(new Mesh(part("taj"), metal), crown, 2), star = W.add(new Mesh(part("kewkeb"), crystal), crown, 3); W.dell.add(taj); W.dell.add(star); taj.geometry.computeBoundingBox(); const top = taj.geometry.boundingBox!.max.y;
  const body = part("qendil"), glass = part("vase"), lit = new InstancedBufferAttribute(new Float32Array(10), 2); glass.setAttribute("aLit", lit);
  const mounts = many(body, metal, 5, root, 1), pane = { transparent: true, premultipliedAlpha: true, depthWrite: false }, behind = many(glass, shader(V("vLit = aLit;"), GLASS_F, BackSide, pane), 5, root, 60), ahead = many(glass, shader(V("vLit = aLit;"), GLASS_F, FrontSide, pane), 5, root, 62); behind.instanceMatrix = ahead.instanceMatrix = mounts.instanceMatrix;
  const flat = W.keep(new PlaneGeometry(1, 1)), fire = many(flat, W.soft(FLAME_F, U, FLAME_V), 5, root, 61); flat.setAttribute("aLit", lit);
  const text = W.keep(makeLou7at(W.phone ? 1 : 1.5)), face = W.keep(new PlaneGeometry(PW + 0.006, PH + 0.006)), row = new InstancedBufferAttribute(new Float32Array(10), 2); face.setAttribute("aRow", row); U.uText = { value: text.tex }; const plates = many(face, shader(PLATE_V, PLATE_F, FrontSide), 5, root, 4);
  const links = many(part("link"), metal, 170, root, 2), big = many(links.geometry, metal, 44, root, 2), drops = many(part("drop"), crystal, 72, crown, 3), beads = many(part("bead"), crystal, 160, crown, 3); [mounts, ahead, links, big, drops].forEach((m) => W.dell.add(m, solid));
  // ---- Bellor: dayra b l-7el9a l-kbira, l-7el9a s-sghira, 5 9lad bin l-khtatef, w dem3a kbira l-ta7t
  const M = new Matrix4(), S = new Matrix4(), q = new Quaternion(), e = new Euler(), p = new Vector3(), z = new Vector3(), set = (m: InstancedMesh, i: number, x: number, y: number, z_: number, ry: number, s: number, rx = 0) => m.setMatrixAt(i, M.compose(p.set(x, y, z_), q.setFromEuler(e.set(rx, ry, 0, "YXZ")), z.setScalar(s)));
  let n = 0; for (let i = 0; i < 50; i++) { const a = ((i + 0.5) / 50) * Math.PI * 2; if (Math.abs(((a / STEP + 0.5) % 1) - 0.5) < 0.05) continue; set(drops, n++, Math.sin(a) * 1.012, -0.034, Math.cos(a) * 1.012, a, 0.92); } for (let i = 0; i < 20; i++) { const a = ((i + 0.5) / 20) * Math.PI * 2; set(drops, n++, Math.sin(a) * 0.418, -0.318, Math.cos(a) * 0.418, a, 1.15); } set(drops, n++, 0, -0.50, 0, 0, 2.5); drops.count = Math.min(n, 72);
  n = 0; for (let j = 0; j < 5; j++) for (let i = 1; i < 32; i++) { const t = i / 32, a = (j + t) * STEP, s = Math.pow(Math.abs(2 * t - 1), 2.0); set(beads, n++, Math.sin(a) * R, -0.235 - 0.30 * (1 - s), Math.cos(a) * R, a, 1 + 0.5 * (1 - s)); } beads.count = Math.min(n, 160);
  // Selsla l-kbira
  const BIG = 2.7; for (let i = 0; i < 44; i++) set(big, i, 0, CY + top + 0.02 + i * LINK * BIG, 0, i % 2 ? Math.PI / 2 : 0, BIG);

  let data: TriyaData = { state: [3, 3, 3, 3, 3], words: { names: [], times: [] }, rtl: false, front: 0 }, clock = 0, first = true, turn = 0, vel = 0, held = 0, was = 0, spun = 0, stars = 0, pulse = 9, still = 0; const drop = { x: 0, v: 0 } as Spring, fall: Spring[] = Array.from({ length: 5 }, () => ({ x: 0, v: 0 })), sway: { x: number; z: number; u: number; w: number; px: number; pz: number; vx: number; vz: number }[] = Array.from({ length: 5 }, () => ({ x: 0, z: 0, u: 0, w: 0, px: 0, pz: 0, vx: 0, vz: 0 })), on = new Float32Array(5), since = new Float32Array(5).fill(9), at = Array.from({ length: 5 }, () => new Vector4(0, 0, 0, 1)), order = [0, 1, 2, 3, 4], Q = u.uQ.value as Vector4[], near = (x: number) => x - Math.PI * 2 * Math.round(x / (Math.PI * 2));
  const sense = () => (data.rtl ? -1 : 1), home = () => turn + near(-data.front * STEP * sense() - turn);
  return {
    root, again: () => { k.again(); text.again(); still = 0; },
    set: (d: TriyaData) => { if (!first) d.state.forEach((s, i) => { if ((s === 1) !== (data.state[i] === 1)) { since[i] = 0; if (s === 1) { pulse = 0; sway[i].w -= 0.5; } } }); if (d.front !== data.front || d.rtl !== data.rtl) held = 0; data = d; if (first) turn = home() - 1.1; first = false; text.draw(d.words, d.state, d.rtl); },
    /** Jerr: px -> zawya */
    drag: (units: number, dt: number) => { const a = units / R; turn += a; vel = mix(vel, a / Math.max(dt, 0.004), 0.4); held = 4.5; },
    pick: (ray: Ray): [string, number] | null => { let hit = -1, d = -9; for (let i = 0; i < 5; i++) { const o = at[i], t = (o.z - ray.origin.z) / ray.direction.z, x = (ray.origin.x + ray.direction.x * t - o.x) / o.w, y = (ray.origin.y + ray.direction.y * t - o.y) / o.w; if (Math.abs(x) < 0.47 && y > PY - 0.24 && y < 1.02 && o.z > d) { d = o.z; hit = i; } } return hit < 0 ? null : ["floor", hit]; },
    near: (ray: Ray) => { const t = -ray.origin.z / ray.direction.z, x = ray.origin.x + ray.direction.x * t, y = ray.origin.y + ray.direction.y * t; return Math.abs(x) < 1.55 && y > 0.1 && y < CY + 1.1; },
    /** L-bit tbeddel (we9t, 9nadel): n3ikas jdid */
    mirror: () => { const a = r.autoClear, h = (u.uHdr as IUniform).value; r.autoClear = true; u.uHdr.value = 1; hall.updateMatrixWorld(true); eye.update(r, hall as Scene); u.uHdr.value = h; r.autoClear = a; },
    /** lamp: 0 nhar .. 1 lil; ring: l-adhan. Kay-rejje3 wach mazal kay-t7errek */
    frame: (dt: number, t: number, cam: PerspectiveCamera, lamp: number, ring: number, dragging: boolean) => {
      clock += dt; pulse += dt; const calm = W.calm ? 0.6 : 1; let live = clock < 4.2;
      // ---- D-dewra: mn b3d l-jerr kat-wgef 3la a9reb 9endil, w mn b3d kat-rje3 l li f we9to
      if (!dragging) { held -= dt; if (held > 0) { if (Math.abs(vel) > 0.5) { turn += vel * dt; vel = damp(vel, 0, 2.4, dt); live = true; } else { const to = Math.round(turn / STEP) * STEP; turn = damp(turn, to, 5, dt); vel = 0; if (Math.abs(to - turn) > 1e-3) live = true; } } else { vel = 0; const to = home(), d = to - turn; turn += d * (1 - Math.exp(-dt * (2.3 + 0.8 * Math.min(1, clock / 3)))); if (Math.abs(d) > 1.5e-3) live = true; } } else live = true;
      spun = damp(spun, (turn - was) / Math.max(dt, 1e-3), 12, dt); was = turn; if (spring(drop, 1, 9, 5.2, dt)) live = true; root.position.y = (1 - drop.x) * 3.2; crown.position.y = CY; crown.rotation.set(0, turn * sense() * sense(), 0);
      const done = data.state.filter((s) => s === 1).length; stars = damp(stars, done === 5 ? 1 : 0, 1.4, dt); if (Math.abs(stars - (done === 5 ? 1 : 0)) > 0.01) live = true;
      // ---- L-9nadel
      let L = 0; for (let i = 0; i < 5; i++) {
        since[i] += dt; const a = turn + i * STEP * sense(), c = Math.cos(a), x = Math.sin(a) * R, zz = c * R, s = sizeOf(c), w = sway[i], go = clock > 0.9 + 0.17 * ((i - data.front + 5) % 5); if (go && spring(fall[i], 1, 15, 4.6, dt)) live = true;
        const hookY = CY - 0.250, foot = mix(hookY - 0.06 - HOOK * s, FOOT + riseOf(c), fall[i].x), len = Math.max(0.03, hookY - foot - HOOK * s), arm = len + 0.95 * s;
        // Pendule: l-khettaf kay-t-7errek, l-9endil kay-t-3ettel
        const vx = (x - w.px) / Math.max(dt, 1e-3), vz = (zz - w.pz) / Math.max(dt, 1e-3), h = Math.min(dt, 0.05); if (clock > 0.2) { w.u += (-(7.5 / arm) * w.x - 0.95 * w.u - clamp((vx - w.vx) / Math.max(dt, 1e-3), -14, 14) * 0.20 / arm) * h; w.w += (-(7.5 / arm) * w.z - 0.95 * w.w - clamp((vz - w.vz) / Math.max(dt, 1e-3), -14, 14) * 0.20 / arm) * h; } w.x = clamp(w.x + w.u * h, -0.30, 0.30); w.z = clamp(w.z + w.w * h, -0.30, 0.30); w.px = x; w.pz = zz; w.vx = vx; w.vz = vz; if (Math.abs(w.u) + Math.abs(w.w) > 0.012) live = true;
        const dx = (w.x + 0.010 * Math.sin(t * 0.9 + i * 2.1) * calm), dz = (w.z + 0.008 * Math.sin(t * 0.7 + i * 1.3) * calm), dy = -Math.sqrt(Math.max(0.2, 1 - dx * dx - dz * dz)), tip = p.set(x + dx * len, hookY + dy * len, zz + dz * len);
        const X = tip.x + dx * HOOK * s, Y = tip.y + dy * HOOK * s, Z = tip.z + dz * HOOK * s; at[i].set(X, Y + root.position.y, Z, s);
        q.setFromEuler(e.set(-dz * 1.0, Math.atan2(cam.position.x - X, cam.position.z - Z) * 0.9 + 0.035 * Math.sin(t * 0.5 + i * 1.7) * calm + w.u * 0.4, dx * 1.0, "ZXY")); S.compose(z.set(X, Y, Z), q, new Vector3(s, s, s));
        order[i] = i; S.toArray(mats, i * 16);
        // Selsla
        const k_ = Math.max(1, Math.round(len / LINK)); for (let j = 0; j < k_ && L < 170; j++) { const f = (j + 0.5) / k_; M.compose(z.set(x + dx * len * f, hookY + dy * len * f, zz + dz * len * f), q.setFromEuler(e.set(-dz, j % 2 ? Math.PI / 2 : 0, dx, "ZXY")), new Vector3(1, len / k_ / LINK, 1)); links.setMatrixAt(L++, M); }
        // D-dow dyalo
        const st = data.state[i], late = clock < 1.5 + 0.2 * i, br = 0.5 + 0.5 * Math.sin(t * 1.8), ahead_ = i === data.front ? 1 : 0, to = late ? 0 : st === 1 ? 1 : st === 2 ? 0.34 + 0.12 * br : st === 3 ? 0.045 + 0.075 * ahead_ : 0.02, was_ = on[i]; on[i] = damp(on[i], to, st === 1 ? 3.4 : 2.6, dt); if (Math.abs(on[i] - was_) > 0.004 && st !== 2) live = true; const flare = st === 1 && since[i] < 3 ? 1.5 * Math.exp(-since[i] * 1.9) * ease(since[i] * 5) : 0; if (flare > 0.02) live = true;
        const g = (on[i] + flare) * (1 + 0.035 * Math.sin(t * 7.3 + i * 3) + 0.025 * Math.sin(t * 11.7 + i)); glow[i] = g; Q[i].set(X, Y + root.position.y + 0.42 * s, Z, g * mix(0.34, 0.95, lamp));
      }
      order.sort((a, b) => at[a].z - at[b].z); order.forEach((i, j) => { S.fromArray(mats, i * 16); mounts.setMatrixAt(j, S); lit.setXY(j, glow[i] * mix(0.95, 1, lamp), i); const [y0, h0] = rowOf(i); row.setXY(j, y0, h0); plates.setMatrixAt(j, M.copy(S).multiply(T_)); fire.setMatrixAt(j, M.copy(S).multiply(F_)); });
      links.count = L; [mounts, plates, fire, links].forEach((m) => { m.instanceMatrix.needsUpdate = true; }); lit.needsUpdate = row.needsUpdate = true;
      Q[5].set(0, CY + 0.395 + root.position.y, 0, Math.max(stars, 0.55 * ring) * mix(0.35, 0.8, lamp)); u.uStars.value = Math.max(stars, ring * 0.5) * mix(0.35, 1, lamp); u.uSpin.value = turn + t * 0.03; u.uAdhan.value = Math.max(ring, 0.75 * Math.exp(-pulse * 1.1) * ease(pulse * 4)) * mix(0.5, 1, lamp); if (pulse < 4) live = true; U.uGleam.value = Math.max(stars, ring * 0.6);
      if (live || still < 3) { W.dell.stale(); still = live ? 0 : still + 1; } return live;
    },
    at, glow: () => glow, spin: () => spun,
  };
};
const mats = new Float32Array(80), glow = new Float32Array(5), T_ = new Matrix4().makeTranslation(0, PY, 0.0125), F_ = new Matrix4().makeTranslation(0, 0.43, 0).multiply(new Matrix4().makeScale(1.15, 1.15, 1.15));

/** Ghobra d dheb w l-hala d l-9nadel: fo9 l-film (film.over), kat-t7errek 7ta mli t-tsswira l-kbira wa9fa */
export const makeGhobar = (uQ: IUniform, uWarm: IUniform) => {
  const scene = new Scene(), u = { uSkyT: { value: null as unknown }, uOne: { value: new Vector2() }, uT: { value: 0 }, uPt: { value: 3 }, uK: { value: 1 }, uQ, uWarm }, N_ = 64, P = new Float32Array(N_ * 3), A = new Float32Array(N_ * 4); let s = 11; const h = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; for (let i = 0; i < N_; i++) { P.set([(h() - 0.5) * 4.6, 0.5 + h() * 5.4, (h() - 0.35) * 2.6], i * 3); A.set([h(), h(), h(), h()], i * 4); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setAttribute("aR", new BufferAttribute(A, 4)); const x = { uniforms: u as Record<string, IUniform>, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true };
  const dust = new ShaderMaterial({ ...x, vertexShader: "attribute vec4 aR; uniform float uT, uPt; uniform vec4 uQ[6]; varying float vK; void main() { vec3 p = position + vec3(sin(uT * (0.10 + 0.10 * aR.x) + aR.y * 40.0) * 0.30, sin(uT * (0.07 + 0.06 * aR.z) + aR.w * 40.0) * 0.38, cos(uT * 0.09 + aR.x * 30.0) * 0.25); float l = 0.10; for (int i = 0; i < 5; i++) { vec3 d = uQ[i].xyz - p; l += uQ[i].w * 0.55 / (0.25 + dot(d, d)); } vK = min(l, 1.0) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * (0.7 + aR.z) + aR.w * 50.0), 2.0)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = uPt * (0.6 + 1.1 * aR.y * aR.y); }", fragmentShader: "uniform float uK; varying float vK; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.80, 0.46) * exp(-d * d * 4.0) * vK * uK, 0.0); }" }), pts = new Points(g, dust); pts.frustumCulled = false; scene.add(pts);
  return { scene, u, dispose: () => { g.dispose(); dust.dispose(); } };
};
