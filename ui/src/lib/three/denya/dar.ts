// "D-dar" f d-denya: l-9eta3 li kay-t7errkou (24 deffa, bab, 8 wer9at d l-9obba, kewkeb), l-lou7at, 8 nabtat w l-jehnnamiya. L-7ajar mn bni.ts, d-dow mn khebz.ts.
// Kol khana = jouj chrajem = jouj rak3at: lamsa 3la cherjem / lou7a / nebta / bab -> pick().
import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Points, Ray, ShaderMaterial, Vector3, Vector4 } from "three";
import { Spring, clamp, damp, ease, mix, spring } from "../kit";
import { PLANT_ORDER } from "../nawafil/faces";
import { ghersGeometry, ghersMaterial } from "../nawafil/ghers";
import { BOARD, HOUR, LOUHA_F, TAG, Words, makeLouha } from "../nawafil/louha";
import { DUST_F, DUST_V, SPOT_F, SPOT_V } from "../nawafil/plants";
import { SIDE, STAR_F, kewkebGeometry } from "../nawafil/qaida";
import { CW, DOME, F, H, HINGE, LOW, PY, SPOT, TAGS, W, WX, WY, Y1, Y2, YD, YT, ZD, baytGeometry, baytWeight, colX, floorOf, leafGeometry, petalGeometry } from "./bni";
import { DELL, HEAVEN, hdr } from "./glsl";
import { bodyMaterial, bread, shineMaterial } from "./khebz";
import type { World } from "./world";

export interface DarData {
  /** 6 rawatib (t-tertib d RAWATIB): 0 mazal, 1 t-sella, 2 we9to daba, 3 mazal ma wsel */ bays: number[]; /** 8 nabtat (PLANT_ORDER), nefs l-7alat */ plants: number[]; count: number; words: Words; knock: number; rtl: boolean;
}
export const YH = 0.70;
export const UP = "vec3 up_(vec3 r) { return vec3(r.x, max(r.y, 0.02), r.z); }";
export const TEXT_V = "uniform float uBuild; varying vec3 vP, vN, vO; varying vec2 vUv; void main() { vUv = uv; vO = position; vec3 p = position; p.y = min(p.y, max(uBuild, -0.8)); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }";

const RISE = "p.y = min(p.y, max(uBuild, -0.8));";

export const LEAF_V = "attribute vec2 aOn; uniform float uBuild; varying vec3 vP, vN, vO; varying vec2 vOn, vUv; void main() { vOn = aOn; vUv = uv; vO = position; vec4 p = instanceMatrix * vec4(position, 1.0); p.y = min(p.y, max(uBuild, -0.8)); vec4 w = modelMatrix * p; vP = w.xyz; vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }";
export const LEAF_F = (door: boolean) => /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vOn;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec2 p = vO.xy; float aa = fwidth(p.x) + fwidth(p.y), g = 0.0, net = 0.0; vec3 c;
  ${door ? "vec4 z = zellige(p * 11.0); float line = 1.0 - smoothstep(0.04, 0.04 + aa * 16.0, z.x); c = mix(vec3(0.020, 0.200, 0.135), vec3(0.034, 0.300, 0.200), z.y); g = line * 0.9;" : "vec2 d = vec2(p.x + p.y, p.x - p.y) * 27.0, f = abs(fract(d) - 0.5); net = smoothstep(0.24, 0.24 + aa * 26.0, max(f.x, f.y)); c = mix(vec3(0.012, 0.080, 0.055), vec3(0.030, 0.230, 0.150), net); g = smoothstep(0.012, 0.006, p.x) * 0.8;"}
  float sh = shaded(vP, N); vec3 L = daylight(N, sh, 0.85), col = c * L * 1.25; col = mix(col, (veil(up_(reflect(-V, N))) * 0.9 + uSky * 0.5) * BRASS, g); col += c * vec3(1.0, 0.62, 0.25) * vOn.x * 4.0 * (0.4 + 0.6 * abs(N.x)) + ${door ? "0.0" : "(1.0 - net) * vec3(1.0, 0.56, 0.18) * vOn.y * 0.9"}; gl_FragColor = vec4(ton(col), 1.0);
}`;
/** Dakhel l-bit: fanous m3elle9. aOn.y = 1: l-bab (kay-ban mno r-riad) */
export const ROOM_F = /* glsl */ `
varying vec2 vUv, vOn; uniform float uTime;
void main() {
  vec2 p = vUv - vec2(0.5, 0.0); vec3 c;
  if (vOn.y < 0.5) { p.y *= 1.5; float on = vOn.x, d = length(p - vec2(0.0, 0.74)), k = smoothstep(0.085, 0.070, max(abs(p.x) * 1.15 + abs(p.y - 0.74) * 0.42, abs(p.y - 0.74) * 0.62)), rod = smoothstep(0.012, 0.006, abs(p.x)) * step(0.80, p.y); vec3 wall = mix(vec3(1.0, 0.56, 0.17), vec3(0.80, 0.34, 0.07), smoothstep(0.1, 0.75, d)); c = wall * (0.45 + 2.1 * exp(-d * d * 5.0)); c = mix(c, vec3(1.0, 0.86, 0.55) * 2.8, k); c = mix(c, vec3(0.20, 0.08, 0.01), rod); c *= on * (0.94 + 0.06 * sin(uTime * 3.1 + vUv.x)); c += vec3(0.010, 0.022, 0.016); }
  else { float on = vOn.x; p.y *= 2.0; vec3 s = mix(vec3(1.0, 0.66, 0.26), vec3(0.72, 0.52, 0.20), smoothstep(0.4, 2.0, p.y)) * (0.8 + 1.4 * exp(-length(p - vec2(0.0, 0.6)) * 2.0)); float tree = 1e3; for (int i = 0; i < 2; i++) tree = min(tree, abs(p.x - (i == 0 ? -0.30 : 0.30)) - 0.10 * smoothstep(1.25, 0.35, p.y)); c = mix(s, vec3(0.030, 0.190, 0.095), smoothstep(0.02, -0.02, min(tree, p.y - 0.34 - 0.06 * vnoise(vec2(p.x * 9.0, 1.0))))); c = mix(c, vec3(1.0, 0.84, 0.52), smoothstep(0.02, -0.02, abs(p.x) - 0.05 - (0.40 - p.y) * 0.5) * step(p.y, 0.40)); c = c * on + vec3(0.008, 0.020, 0.014); }
  gl_FragColor = vec4(ton(c * (uHdr > 0.5 ? 2.6 : 1.6)), 1.0);
}`;
/** War9a d l-9obba: barra 9ermoud khder b 7afat d n7as, dakhel zellige d dhab b d-dow d l-kewkeb. aOn.x = ch7al m7loula */
const PETAL_F = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv, vOn; uniform float uTime;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); bool in_ = dot(N, V) < 0.0; if (in_) N = -N; float a = atan(vO.x, vO.z), aa = fwidth(a) * 1.3, rib = smoothstep(0.345 - aa, 0.355, abs(a)), y = vUv.y; vec3 c, e = vec3(0.0); float m = rib;
  if (!in_) { float rows = y * 21.0, row = floor(rows); vec2 q = vec2(fract(a * 7.6394 + 0.5 * mod(row, 2.0)) - 0.5, fract(rows)); float r = hash21(vec2(floor(a * 7.6394 + 0.5 * mod(row, 2.0)), row)), sc = 1.0 - smoothstep(0.30, 0.62, length(q * vec2(1.1, 0.8))); c = mix(vec3(0.010, 0.150, 0.098), vec3(0.030, 0.345, 0.215), 0.45 * r + 0.55 * sc) * (0.62 + 0.55 * q.y); m = max(m, smoothstep(0.018, 0.010, abs(y - 0.05))); }
  else { vec4 z = zellige(vec2(a * 7.0, y * 10.0)); float line = 1.0 - smoothstep(0.03, 0.06 + fwidth(y) * 9.0, z.x); c = mix(vec3(0.60, 0.40, 0.14), vec3(0.030, 0.260, 0.170), z.y); m = max(m, line * 0.9); e = c * vec3(1.0, 0.70, 0.32) * vOn.x * 0.95 + vec3(1.0, 0.60, 0.20) * vOn.x * exp(-y * 4.5) * 0.42; }
  float sh = in_ ? 0.6 : shaded(vP, N); vec3 L = daylight(N, sh, 0.95), H_ = normalize(uSun + V), col = c * L + uSunCol * sh * pow(max(dot(N, H_), 0.0), 40.0) * 0.45; col = mix(col, (veil(up_(reflect(-V, N))) * 0.9 + uSky * 0.5) * BRASS + e * 0.4, m); gl_FragColor = vec4(ton(col + e), 1.0);
}`;
export const BEAM_F = "varying vec2 vUv; uniform float uE, uTime; void main() { float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y, w = mix(0.16, 0.95, y); float a = smoothstep(w, w * 0.1, x) * (1.0 - y) * (1.0 - y) * 1.3 * smoothstep(0.0, 0.05, y) * (0.8 + 0.2 * sin(x * 26.0 + uTime * 0.7)); gl_FragColor = vec4(vec3(1.0, 0.74, 0.34) * a * uE, 0.0); }";

const MOTE_V = "attribute vec4 aR; uniform float uTime, uPt, uAmt; varying float vA; void main() { float t = uTime * (0.05 + 0.05 * aR.w) + aR.x * 6.2831853, r = 0.9 + 1.1 * aR.y; vec3 p = vec3(sin(t) * r, 0.15 + aR.z * 2.6 + 0.12 * sin(uTime * 0.7 + aR.x * 30.0), cos(t) * r); vA = (0.35 + 0.65 * sin(uTime * (0.8 + aR.w) + aR.x * 40.0)) * uAmt; vec4 w = modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = uPt * (0.5 + aR.w) / gl_Position.w; }";
const MOTE_F = "varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.80, 0.42) * max(vA, 0.0) * (smoothstep(0.5, 0.0, d) * 0.4 + smoothstep(0.16, 0.05, d)), 0.0); }";


/** Dow li khass d-dar: ch-chrajem m-dwiyin 3la l-7it, l-bab 3la l-ard, w 7afa d dow mli l-bni kay-tla3 */
const HEAD = "uniform float uBay[10], uBuild, uAmtDoor, uNight;";
const GLOW = /* glsl */ `
  if (id > 23.5 && id < 24.5 || id > 27.5 && id < 28.5) { if (vO.z > -0.13 && vO.y > Y1_) { vec2 f = vec2(vO.x / CW_ + 1.5, (vO.y - Y1_) / F_); int n = (f.y > 1.0 ? 0 : 3) + int(clamp(floor(f.x), 0.0, 2.0)); vec2 a = vec2(abs((fract(f.x) - 0.5) * CW_) - WX_, fract(f.y) * F_ - WY_); float q = 1.0 / (1.0 + dot(a, a) * 16.0); q *= q; e += col * vec3(1.0, 0.50, 0.16) * uBay[n] * q * q * 2.6; } }
  else if (id > 24.5 && id < 25.5) { vec2 q = vO.xz; if (vUv.x > -90.0 && vM.y > 0.5 && vM.y < 1.5) e += col * vec3(1.0, 0.58, 0.20) * (0.05 + 2.4 * uAmtDoor) * exp(-length(q - vec2(0.0, ZD_)) * 2.6); else if (vM.y < 0.5) e += col * vec3(1.0, 0.56, 0.20) * uBay[8] * exp(-q.x * q.x * 9.0 - max(q.y - 0.12, 0.0) * 2.6) * 3.6; }
  else if (id > 25.5 && id < 26.5) e += smoothstep(0.075, 0.03, col.r) * vec3(1.0, 0.50, 0.15) * (0.10 + 1.8 * uBay[9]);
  if (uBuild < 2.9) { float d_ = max(uBuild - vO.y, 0.0); e += vec3(1.0, 0.72, 0.30) * exp(-d_ * 26.0) * 6.0; }`.replaceAll("Y1_", Y1.toFixed(3)).replaceAll("CW_", CW.toFixed(3)).replaceAll("F_", F.toFixed(3)).replace("WX_", WX.toFixed(3)).replace("WY_", (WY + 0.16).toFixed(3)).replace("ZD_", `(${ZD.toFixed(2)})`);

export const makeDar = (W_: World) => {
  const { u: U, add, keep, group, wake } = W_, root = group(0, YH, 0);
  // ---- L-7ajar
  const b = keep(bread(W_.renderer, baytGeometry(), { size: W_.px, fine: W_.fine, weight: baytWeight, dow: "/nawafil/dow-dar.webp" })), stone = add(new Mesh(b.geo, keep(bodyMaterial({ ...U, ...b.u }, { head: HEAD, glow: GLOW, vertHead: "uniform float uBuild;", vert: RISE }))), root, 0); add(new Mesh(b.live, keep(shineMaterial({ ...U, ...b.u }, { vertHead: "uniform float uBuild;", vert: RISE }))), root, 1); W_.dell.add(stone, keep(new ShaderMaterial({ uniforms: U, side: DoubleSide, vertexShader: `uniform float uBuild; void main() { vec3 p = position; ${RISE} gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); }`, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }" })), b.full);
  const lit2 = (f: string, vert = LEAF_V) => W_.mat(`${DELL}${HEAVEN}${UP}${f}`, U, { vert, side: DoubleSide });
  const louha = keep(makeLouha(2)), text = add(new Mesh(louha.geo, W_.mat(hdr(DELL + LOUHA_F, "c"), U, { vert: TEXT_V })), root, 2); U.uText.value = louha.tex;
  // ---- L-ghers d d-dar
  const grass: [number, number, number][] = []; { let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 230; i++) { if (i % 2) { const side = i % 4 === 1 ? 1 : -1; grass.push([side * (0.21 + 0.88 * r()), 0.140, 0.19 + 0.29 * r()]); } else { const x = (r() * 2 - 1) * 1.0, z = 0.57 + 0.34 * r(); if (Math.abs(x) > 0.10 || z > 0.70 && Math.abs(x) > 0.055) grass.push([x, LOW, z]); } } }
  const pm = keep(W_.film(ghersMaterial(U, { cover: true }))), plants = add(new Mesh(keep(ghersGeometry({ grass, vine: [[[1.10, 0.14, 0.10], [1.10, 0.42, 0.12], [1.13, 0.62, 0.12], [1.085, 0.95, 0.075], [1.10, 1.28, 0.075], [1.075, 1.62, 0.075], [1.12, 1.90, 0.15], [0.98, 2.03, 0.14], [0.74, 2.05, 0.10]], [[-1.10, 0.14, 0.10], [-1.09, 0.44, 0.12], [-1.13, 0.64, 0.12], [-1.09, 0.95, 0.075], [-1.10, 1.22, 0.075]]] })), pm), root, 6); plants.visible = false; W_.dell.add(plants, W_.shadowOf(pm));
  const inst = (g: BufferGeometry, f: string, n: number, order = 1) => { const on = new InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute("aOn", on); const mesh = add(keep(new InstancedMesh(keep(g), lit2(f), n)), root, order); return { mesh, on }; };
  const leaves = inst(leafGeometry(W, H, 0.010), LEAF_F(false), 24), doors = inst(leafGeometry(0.27, 0.39, 0.014), LEAF_F(true), 2), petals = inst(petalGeometry(), PETAL_F, 8), room = new PlaneGeometry(1, 1); room.translate(0, 0.5, 0); const rooms = inst(room, ROOM_F, 13, 3); [leaves, doors, petals].forEach((x) => W_.dell.add(x.mesh));
  const star = add(new Mesh(keep(kewkebGeometry()), W_.mat(STAR_F.replace("(0.35 + 1.4 * uE)", "(0.5 + 3.4 * uE)"), U, { side: DoubleSide })), root, 2), beam = add(new Mesh(keep(new PlaneGeometry(1, 1)), W_.soft(BEAM_F, U)), root, 72);
  const flat = keep(new PlaneGeometry(1, 1)); flat.rotateX(-Math.PI / 2); const spotA = new InstancedBufferAttribute(new Float32Array(16), 2); flat.setAttribute("aS", spotA); const spots = add(keep(new InstancedMesh(flat, W_.soft(SPOT_F, U, SPOT_V), 8)), root, 66);
  const pts = (n: number, vert: string, frag: string, u: Record<string, { value: unknown }>) => { const g = keep(new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aR", new BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4)); const p = new Points(g, W_.soft(frag, u, vert)); p.frustumCulled = false; p.renderOrder = 74; root.add(p); return p; };
  const uBurst = { value: new Vector4() }, uAge = { value: 9 }; pts(64, MOTE_V, MOTE_F, { ...U }); pts(80, DUST_V.replace(/gl_PointSize = uPt/, "gl_PointSize = uPt / gl_Position.w"), DUST_F, { ...U, uBurst, uAge });

  const m4 = new Matrix4(), r4 = new Matrix4(), v = new Vector3(), at = (x: number, y: number, z: number) => m4.makeTranslation(x, y, z);
  for (let n = 0; n < 6; n++) for (let j = 0; j < 2; j++) rooms.mesh.setMatrixAt(n * 2 + j, at(colX(n) + (j ? 1 : -1) * WX, floorOf(n) + WY - 0.01, -0.118).multiply(r4.makeScale(W * 1.1, H * 1.05, 1)));
  rooms.mesh.setMatrixAt(12, at(0, 0.015, 0.012).multiply(r4.makeScale(0.32, 0.42, 1))); rooms.on.setXY(12, 0, 1); rooms.mesh.instanceMatrix.needsUpdate = true;
  let data: DarData = { bays: [0, 0, 0, 0, 0, 0], plants: [0, 0, 0, 0, 0, 0, 0, 0], count: 0, words: { bays: ["", "", "", "", "", ""], plants: ["", "", "", "", "", "", "", ""], times: [] }, knock: 0, rtl: false }, first = true, clock = 0, laid = "", p = 0, shake = 0, gust = 0, grown = "";
  const open: Spring[] = Array.from({ length: 12 }, () => ({ x: 0, v: 0 })), lit = new Float32Array(12), since = new Float32Array(6).fill(9), gate: Spring = { x: 0, v: 0 }, bloom: Spring = { x: 0, v: 0 }, grow: Spring[] = Array.from({ length: 8 }, () => ({ x: 0, v: 0 })), call = new Float32Array(8);
  /** S-sala d kol khana: f l-3arbiya kol saff m9loub */
  const bayAt = (slot: number) => (data.rtl ? Math.floor(slot / 3) * 3 + 2 - (slot % 3) : slot);
  /** Blassat l-lou7at w n-nabat: f l-3arbiya b7al f l-mraya */
  const lay = () => {
    const s = data.rtl ? -1 : 1, key = s + data.bays.map((q, i) => (q === 3 && data.words.times[i] ? 1 : 0)).join(""); if (key === laid) return; laid = key; const y = [Y2 + PY, Y2 + PY, Y1 + PY, Y1 + PY, Y1 + PY], x = [-CW, CW / 2, -CW, 0, CW], k = 0.560 / 320;
    louha.place([...BOARD.map((t, i) => [t, s * x[i], y[i], 0.034, t[2] * k, 0.030] as const), ...TAG.map((t, i) => [t, s * TAGS[i][0], TAGS[i][1], TAGS[i][2] + 0.006, TAGS[i][3], 0.014] as const), ...HOUR.flatMap((t, i) => { if (data.bays[i] !== 3 || !data.words.times[i]) return []; const n = bayAt(i); return [[t, colX(n), floorOf(n) + WY + H * 0.44, 0.024, 0.27, 0.008] as const]; })]);
    SPOT.forEach(([a, c, d, r], i) => U.uAt.value[i].set(s * a, c, d, r));
  };
  return {
    root, bayAt, again: () => { b.again(); louha.again(); },
    set: (d: DarData) => {
      if (!first) { d.bays.forEach((q, i) => { if ((q === 1) !== (data.bays[i] === 1)) since[i] = 0; }); if (d.knock !== data.knock) shake = 1; d.plants.forEach((s, i) => { if (s === 1 && data.plants[i] !== 1) { const c = U.uAt.value[i]; uBurst.value.set(c.x, c.y, c.z, c.w); uAge.value = 0; gust = 1; } }); if (d.count > data.count) gust = 1; } else p = d.count / 12;
      first = false; data = d; lay(); louha.draw(d.words, d.bays, d.plants, d.rtl);
    },
    /** L-9rab hiya li kat-rbe7: jnan t-ta7ti, l-fo9ani, l-bab, l-wajiha */
    pick: (ray: Ray): [string, number] | null => {
      const o = v.copy(ray.origin).sub(root.position), dir = ray.direction; if (dir.z > -0.12) return null;
      const on = (z: number) => { const t = (z - o.z) / dir.z; return [o.x + dir.x * t, o.y + dir.y * t] as const; }, s = data.rtl ? -1 : 1, near = (row: number, z: number, y0: number, y1: number, r: number) => { const [a, c] = on(z); if (c < y0 || c > y1) return -1; for (let i = row; i < row + 4; i++) if (Math.abs(a - s * TAGS[i][0]) < r) return i; return -1; };
      const low = near(4, 0.93, -0.70, -0.03, 0.25); if (low >= 0) return ["plant", low]; const top = near(0, 0.50, -0.09, 0.50, 0.23); if (top >= 0) return ["plant", top];
      const [dx, dy] = on(0.15); if (Math.abs(dx) < 0.19 && dy > -0.02 && dy < 0.50) return ["door", 0]; const [a, c] = on(0); if (Math.abs(a) > 1.5 * CW + 0.05 || c < Y1 - 0.01 || c > YT + 0.03) return null; return ["bay", bayAt((c > Y2 ? 0 : 3) + clamp(Math.floor(a / CW + 1.5), 0, 2))];
    },
    frame: (dt: number, t: number, yaw: number, zoomT: number) => {
      clock += dt; const calm = W_.calm, night = U.uDark.value, lamp = U.uLampK.value; let live = clock < 3.2;
      const rise = calm ? ease(clock / 1.2) : ease((clock - 0.15) / 1.9); U.uBuild.value = mix(-1.2, 3.6, rise); const up = (y: number) => clamp((U.uBuild.value - y) * 4); U.uAmt.value = up(1) * (0.35 + 0.65 * night);
      // ---- Ch-chrajem
      const B = U.uBay.value, L = U.uLit.value; for (let i = 0; i < 6; i++) since[i] += dt;
      for (let n = 0; n < 6; n++) {
        const i = bayAt(n), s = data.bays[i], breathe = 0.5 + 0.5 * Math.sin(t * 2.1 + n), late = clock < 1.7 + n * 0.12, y = floorOf(n), size = up(y + 0.2);
        for (let j = 0; j < 2; j++) {
          const q_ = n * 2 + j, o = open[q_], side = j ? 1 : -1, wait = late || since[i] < (zoomT > 0 ? 0.35 : 0) + j * 0.14; if (!wait || s !== 1) { if (spring(o, s === 1 ? 1.95 : s === 2 ? 0.30 + 0.16 * breathe : 0, s === 1 ? 30 : 46, s === 1 ? 5.2 : 9, dt) && s !== 2) live = true; } const to = s === 1 && !wait ? 1 : s === 2 ? 0.45 + 0.35 * breathe : s === 0 ? 0.05 : 0.015; lit[q_] = damp(lit[q_], to, 4, dt); rooms.on.setX(q_, lit[q_] * size);
          // L-warqa l-barraniya kat-t-lse9 m3a l-7it; d-dakhlaniya kat-dkhel l l-bit
          for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, out = g === side, id = q_ * 2 + e; at(colX(n) + side * WX + g * (W / 2), y + WY, out ? 0.012 : -0.004).multiply(r4.makeRotationY(out ? g * Math.min(o.x, 1.95) * 0.80 : -g * o.x * 0.78)).multiply(r4.makeScale(-g * size, size, size)); leaves.mesh.setMatrixAt(id, m4); leaves.on.setXY(id, lit[q_] * clamp(o.x), s === 2 ? lit[q_] : 0); }
        }
        B[n] = (lit[n * 2] + lit[n * 2 + 1]) * 0.5 * (0.35 + 0.65 * lamp);
      }
      for (let k = 1; k < 7; k++) L[k] = 0.08 + 0.95 * lamp + 0.35 * p; L[12] = 0.06 + 0.80 * lamp; B[9] = 0.05 + 0.80 * lamp; L[8] = 0.05 + 0.55 * lamp; L[9] = 0.25 + 1.6 * lamp; L[10] = 0.2 + 1.5 * lamp; L[11] = 0.2 + 1.5 * lamp;
      // ---- L-bab, l-9obba, l-kewkeb
      p = damp(p, data.count / 12, 1.8, dt); if (Math.abs(p - data.count / 12) > 0.002) live = true; const full = data.count >= 12 && clock > 2; shake = Math.max(0, shake - dt * 1.8); if (shake) live = true; if (spring(gate, p * p * 1.6 + shake * 0.07 * Math.sin(shake * 34), 22, 5, dt)) live = true; if (spring(bloom, full ? 1 : 0, full ? 9 : 26, full ? 3.3 : 9, dt)) live = true; rooms.on.setX(12, (0.12 + 0.95 * p) * up(0.3)); B[8] = 0.10 + 0.9 * p * (0.4 + 0.6 * lamp); U.uAmtDoor.value = Math.max(p * 0.5, bloom.x);
      for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, s = up(0.5); at(g * 0.135, 0.022, 0.030).multiply(r4.makeRotationY(-g * gate.x * 0.9)).multiply(r4.makeScale(-g * s, s, s)); doors.mesh.setMatrixAt(e, m4); doors.on.setXY(e, clamp(gate.x) * 0.25, 0); }
      const crack = p * 0.13 + 0.012 * Math.sin(t * 1.3) * p, close = up(YD); for (let i = 0; i < 8; i++) { const o = crack + Math.max(0, bloom.x) * (1.12 + (i % 2) * 0.13); at(0, 0, ZD).multiply(r4.makeRotationY(i * SIDE)).multiply(r4.makeTranslation(0, YD - 0.01, HINGE * DOME)).multiply(r4.makeRotationX(o)).multiply(r4.makeScale(DOME * close, DOME * close, DOME * close)).multiply(r4.makeTranslation(0, 0, -HINGE)); petals.mesh.setMatrixAt(i, m4); petals.on.setXY(i, 0.15 + 1.1 * Math.max(p * 0.6, clamp(bloom.x)), 0); }
      const b1 = clamp(bloom.x, 0, 1.2); star.position.set(0, YD + mix(0.655, 0.62 + 0.03 * Math.sin(t * 1.7), b1) + crack * 0.4, ZD); star.rotation.y = t * 0.7; star.scale.setScalar(close * mix(0.52, 1.1, b1)); U.uE.value = damp(U.uE.value, 0.10 + 0.25 * p + 0.8 * b1, 3, dt);
      // ---- L-ghers: dima 7ay (sghir), w melli t-dar l-3ibada kay-kber w y-newwer. L-jehnnamiya kat-tla3 m3a l-12
      gust = Math.max(0, gust - dt * 0.7); U.uGust.value = 1.6 * gust * gust; if (gust) live = true; text.visible = clock > 0.2; plants.visible = W_.leaves() && clock > 0.3;
      for (let i = 0; i < 8; i++) { const s = data.plants[i], g = grow[i], h = up(SPOT[i][1] + 0.05); if (spring(g, clock < 1.1 + i * 0.09 || !plants.visible ? 0 : s === 1 ? 1 : s === 2 ? 0.56 : s === 3 ? 0.42 : 0.52, 13, 4.6, dt)) live = true; call[i] = damp(call[i], s === 2 ? 1 : 0, 5, dt); U.uGrow.value[i].set(Math.max(0, g.x), h * clamp(g.x * 5), call[i]); const c = U.uAt.value[i], z = 0.24 + 0.24 * clamp(g.x); m4.makeScale(z * 1.15, 1, z).setPosition(c.x, c.y + 0.004, c.z); spots.setMatrixAt(i, m4); spotA.setXY(i, (0.25 + 0.35 * clamp(g.x)) * h * (PLANT_ORDER[i] === "wudu" ? 0.4 : 1), call[i] * h); }
      U.uGrow.value[8].set(1, up(0.2), 0); U.uGrow.value[9].set((0.20 + 0.92 * p) * ease((clock - 1.2) / 1.6), up(0.4), 0); for (let i = 0; i < 2; i++) { v.set(i ? 0.125 : -0.125, 0.12 + YH, 0.475); U.uLamp.value[i].set(v.x, v.y, v.z, 0.02 + 0.22 * lamp); }
      if (uAge.value < 2) { uAge.value += dt; live = true; }
      // Chkel d-dell tbeddel (deffa, nebta, l-bni)? -> 3awd rsem-ha
      const mark = `${Math.round(U.uBuild.value * 14)}|${open.map((o) => Math.round(o.x * 16)).join()}|${grow.map((g) => Math.round(g.x * 18)).join()}|${Math.round(bloom.x * 24)}|${Math.round(p * 40)}`; if (mark !== grown) { grown = mark; W_.dell.stale(); }
      beam.position.set(0, YD + 0.60, ZD); beam.rotation.y = yaw; beam.scale.set(1.5, 1.30, 1); beam.visible = b1 > 0.02 || p > 0.05;
      [leaves, doors, petals, rooms].forEach((x) => { x.mesh.instanceMatrix.needsUpdate = x.on.needsUpdate = true; }); spots.instanceMatrix.needsUpdate = spotA.needsUpdate = true; if (live) wake(0.2);
      return live;
    },
  };
};
export type Dar = ReturnType<typeof makeDar>;
