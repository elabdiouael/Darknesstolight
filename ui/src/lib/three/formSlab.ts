// L-formulaire d d-dkhla b Three.js: "mi7rab" ghlid (11 cm d l-khcheb m-zelle9 ila bghiti), 3amoud m-ftoul f kol jenb, 9ews b mouloura,
// 7wad tal3in 3la s-sat7 w sbika d dhab f blasst l-bouton. F nefs l-bit w t7t nefs l-fanous (nefs d-dow, nefs n-njoum).
//  - L-9et3a 3emmerha ma wa9fa: kat-dour chwiya (l-jenb l-ghlid kay-ban w kay-dwi mn l-fanous), kat-tbe3 s-souris, w mli l-user kay-kteb
//    kat-dour lih nichan (0 mil) -> l-ktaba nadya.
//  - Les inputs dyal l-HTML homa homa (ktaba, coller, autofill, 1Password, clavier, lecteur d'écran): kan-3tiw l l-DOM nefs l-matrice dyal
//    l-9et3a (projection 3la l-moustawa z = 0), w l-3onwan w smiyt l-bouton kay-zel9o 7sab l-3louw dyalhom (`slip`).
//  - Kol 7erf = najma d n-n7as 3la l-7afa kat-che3el, w d-dhab m-dewweb kay-jri f 9a3 l-7efra. Khana s7i7a = l-7afa kamla kat-che3el.
//  - Login <-> compte: dawra kamla (kay-ban dherha), l-khanat kay-t-beddlou f nos d-dawra. Ghalat: kat-t-hezz. Dkhoul: kat-t7ell b7al bab.
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Euler, ExtrudeGeometry, Group, IUniform, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, PlaneGeometry, Shape, ShaderMaterial, Vector2, Vector4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLSL, GOLD, P2, VERT, Spring, clamp, cubicPts, damp, ease, plate, roundRect, spring, sweep } from "./kit";

type Uniforms = Record<string, IUniform>;
export interface Box { x: number; y: number; w: number; h: number }
export interface SlabLayout { w: number; h: number; arch: number; wells: Box[]; button: Box }
export interface FieldState { count: number; ok: boolean; focus: boolean }
/** Fin kay-chouf l-user: s-souris fo9 l-9et3a (-1 .. 1), t-tilifoun mayel, wla kay-kteb */
export interface Look { x: number; y: number; near: boolean; typing: boolean }

/** 3om9 l-7fari, 3louw l-7afa dyalhom, ghold l-9et3a, 3louw l-itar (px) */
const DEPTH = 34, LIP = 9, THICK = 92, RISE = 24, GEMS = 12;
/** L-bouton: toul s-sbika (extrude), w 9a3o */
const BAR = 28, BAR_Z = -10;

/* ---------- Dow l-fanous 3la l-lou7a ---------- */
const LAMP = (pierced: string) => /* glsl */ `
${pierced}
${GLSL.replace(/float hash21[^\n]*\n/, "")}
varying vec3 vP, vN, vO; varying vec2 vUv;
uniform vec3 uL; uniform mat3 uInv; uniform float uE, uTime;
// L-fanous w l-lou7a f nefs l-moustawa: n-9erbou d-dow chwiya l l-3in bach n-njoum y-ti7o 3la l-wejh
vec4 lamp(vec3 N) {
  vec3 L = uL + vec3(0.0, 0.0, 1.9), d = vP - L; float r = length(d); d /= r;
  float soft = 0.030 + 0.012 * r, c = smoothstep(0.5 - soft, 0.5 + soft, pierced(uInv * d));
  float I = uE * max(dot(N, -d), 0.0) * 7.0 / (1.0 + 0.42 * r * r);
  return vec4(-d, I * (0.10 + 0.90 * c));
}`;

const FACE = /* glsl */ `
uniform vec2 uSize;
void main() {
  vec3 N = normalize(vN); vec2 p = vUv;
  vec4 zg = zellige(p / 54.0);
  float aa = fwidth(p.x) / 54.0, line = 1.0 - smoothstep(0.014, 0.014 + aa * 1.5, zg.x), groove = smoothstep(0.075, 0.020, zg.x);
  float rnd = hash21(zg.zw + 3.1);
  N = normalize(N + vec3((vec2(rnd, fract(rnd * 17.7)) - 0.5) * 0.10, 0.0));
  vec4 l = lamp(N);
  float edge = min(min(p.x + uSize.x * 0.5, uSize.x * 0.5 - p.x), p.y + uSize.y * 0.5);
  float rim = smoothstep(86.0, 6.0, edge);                     // l-west hadi l l-ktaba, l-jnab fihom n-n9ch
  vec3 col = mix(vec3(0.006, 0.058, 0.040), vec3(0.012, 0.086, 0.058), rnd * 0.6 + 0.3 * zg.y);
  col *= 1.0 - 0.45 * groove * (0.35 + 0.65 * rim);
  col += vec3(0.85, 0.58, 0.22) * line * (0.018 + 0.17 * rim) * (0.35 + 0.65 * uE);
  col *= 0.95 + 0.35 * uE;
  // Dell l-itar (tale3 fo9 l-wejh) 3la l-jnab
  col *= 0.38 + 0.62 * smoothstep(4.0, 46.0, edge);
  vec3 H = normalize(l.xyz + vec3(0.0, 0.0, 1.0));
  col += (vec3(0.020, 0.150, 0.095) + ${GOLD} * (0.085 + 0.22 * line)) * l.w * (0.66 + 0.54 * rim);
  col += ${GOLD} * l.w * pow(max(dot(N, H), 0.0), 50.0) * 0.10 * rim;
  col = ton(col) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

/** L-jenb l-ghlid: chrit zellige bin jouj khyout d dhab. Houwa li kay-choufo l-fanous nichan. */
const SIDE = /* glsl */ `
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  if (dot(N, V) < 0.0) N = -N;
  vec2 p = vec2(vUv.x, vO.z); vec4 zg = zellige(p / 46.0 + vec2(0.0, 0.62));
  float aa = fwidth(p.x) / 46.0 + fwidth(p.y) / 46.0, line = 1.0 - smoothstep(0.018, 0.018 + aa, zg.x), rnd = hash21(zg.zw + 9.7);
  float e = min(${(RISE - 14).toFixed(1)} - p.y, p.y + ${(THICK - 14).toFixed(1)}), band = 1.0 - smoothstep(4.0, 5.4, e);
  vec4 l = lamp(N);
  vec3 col = mix(vec3(0.010, 0.095, 0.064), vec3(0.020, 0.165, 0.108), rnd * 0.7 + 0.3 * zg.y);
  float metal = max(line, band);
  col = mix(col * (0.55 + 0.45 * uE), env(reflect(-V, N), uE) * BRASS * 0.8, metal * 0.85);
  col += (mix(vec3(0.05, 0.34, 0.21), vec3(1.0, 0.70, 0.30), 0.35 + 0.65 * metal)) * l.w * 0.95;
  gl_FragColor = vec4(ton(col) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

/** Dher l-9et3a (kay-ban f d-dawra): njoum d n-n7as fo9 l-khder */
const BACK = /* glsl */ `
void main() {
  vec3 N = normalize(vN); vec4 zg = zellige(vUv / 72.0), l = lamp(N);
  float aa = fwidth(vUv.x) / 72.0, line = 1.0 - smoothstep(0.02, 0.02 + aa * 1.5, zg.x), inner = (1.0 - smoothstep(0.008, 0.008 + aa * 1.5, abs(zg.x - 0.09))) * zg.y;
  vec3 col = mix(vec3(0.008, 0.075, 0.050), vec3(0.016, 0.130, 0.085), hash21(zg.zw + 1.9)) + vec3(0.62, 0.42, 0.15) * max(line, inner * 0.6) * (0.35 + 0.65 * uE);
  col += (vec3(0.04, 0.24, 0.15) + ${GOLD} * 0.5 * line) * l.w;
  gl_FragColor = vec4(ton(col), 1.0);
}`;

/** Dell l-9et3a 3la l-7it li morah */
const SHADOW = /* glsl */ `
uniform vec2 uSize;
void main() { vec2 q = abs((vUv - 0.5) * (uSize + 420.0)) - uSize * 0.5 + 40.0; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); gl_FragColor = vec4(0.0, 0.012, 0.008, 0.86 * smoothstep(150.0, -40.0, d)); }`;

/** N-n7as: itar, 7wafi l-7fari (uOn: ch7al m-che3loula), w j-jnab dyal l-bouton */
const METAL = /* glsl */ `
uniform vec4 uF;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  if (dot(N, V) < 0.0) N = -N;
  vec3 k = vec3(vUv * 0.16, vO.z * 0.2);
  N = normalize(N + 0.05 * vec3(sin(k.x * 1.7 + 1.7 * sin(k.y)), sin(k.y * 2.1 + sin(k.x)), 0.0));
  vec4 l = lamp(N);
  vec3 R = reflect(-V, N); R.x = min(R.x, 0.60);
  vec3 col = env(R, uE) * BRASS;
  col += vec3(1.0, 0.66, 0.26) * l.w * (0.65 + 1.4 * pow(max(dot(N, normalize(l.xyz + V)), 0.0), 24.0));
  col += mix(vec3(1.0, 0.60, 0.20), vec3(1.0, 0.16, 0.08), uF.w) * (0.70 * uF.y + 0.62 * uF.z + 1.1 * uF.w);
  col += vec3(0.30, 0.42, 0.30) * pow(1.0 - max(dot(N, V), 0.0), 4.0) * 0.4;
  gl_FragColor = vec4(ton(col), 1.0);
}`;

/** Jidar + 9a3 l-7efra: zjaj ghame9, w d-dhab m-dewweb kay-jri m3a kol 7erf */
const WELL = /* glsl */ `
uniform vec2 uBox; uniform vec4 uF; // uF: ch7al mn 7erf 0..1, s7i7a, focus, ghalat
uniform float uDir;
void main() {
  vec3 N = normalize(vN); bool wall = abs(N.z) < 0.5;
  vec4 l = lamp(N);
  vec3 hot = mix(vec3(1.0, 0.62, 0.20), vec3(1.0, 0.17, 0.08), uF.w), col;
  if (wall) {
    float z = clamp((${LIP.toFixed(1)} - vO.z) / ${(DEPTH + LIP).toFixed(1)}, 0.0, 1.0);
    col = vec3(0.007, 0.060, 0.042) * (1.1 - 0.7 * z) + vec3(1.0, 0.60, 0.20) * l.w * 0.95 * (1.0 - 0.75 * z) + hot * (0.10 * uF.z + 0.30 * uF.y + 0.5 * uF.w) * (0.25 + 0.75 * z);
  } else {
    vec2 p = vUv, e = uBox * 0.5 - abs(p); float u = (p.x * uDir) / uBox.x + 0.5, y = p.y + uBox.y * 0.5;
    float ao = smoothstep(0.0, 26.0, min(e.x, e.y));
    col = vec3(0.0035, 0.030, 0.021) * (0.40 + 0.60 * ao) + vec3(0.018, 0.105, 0.066) * l.w * 0.42 * ao;
    float wave = 1.3 * sin(p.x * 0.11 - uTime * 3.1) + 0.8 * sin(p.x * 0.23 + uTime * 2.2), front = uF.x * 1.06 - 0.03;
    float on = smoothstep(front + 0.012, front - 0.012, u);
    float gold = smoothstep(8.5 + wave, 6.5 + wave, y) * on;
    float swirl = 0.72 + 0.28 * vnoise(vec2(p.x * 0.09 - uTime * 0.8, y * 0.35 + uTime * 0.3));
    col += hot * gold * swirl * 1.5 + hot * on * exp(-max(y - 6.0, 0.0) / 9.0) * 0.26;
    col += hot * exp(-abs(u - front) * uBox.x / 11.0) * exp(-max(y - 6.0, 0.0) / 11.0) * step(0.01, uF.x) * step(uF.x, 0.995) * 0.9;
    col += hot * (0.030 * uF.z + 0.045 * uF.y + 0.10 * uF.w) * (1.0 - ao * 0.8);
  }
  gl_FragColor = vec4(ton(col), 1.0);
}`;

/** Njoum d n-n7as f l-7afa: wa7da l kol 7erf */
const GEM_V = /* glsl */ `
attribute vec2 aOn; varying vec3 vP, vN, vO; varying vec2 vUv, vOn;
void main() { vUv = position.xy; vO = position; vOn = aOn; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GEM = /* glsl */ `
varying vec2 vOn;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); vec4 l = lamp(N);
  vec3 col = env(reflect(-V, N), uE) * BRASS * 0.75 + vec3(1.0, 0.66, 0.26) * l.w * 0.5;
  float r = length(vO.xy) / 6.4;
  col += mix(vec3(1.0, 0.64, 0.24), vec3(1.0, 0.18, 0.08), vOn.y) * vOn.x * (0.85 + 1.5 * (1.0 - r));
  gl_FragColor = vec4(ton(col), 1.0);
}`;

const BUTTON = /* glsl */ `
uniform vec2 uBox; uniform vec4 uB; uniform float uDir; // uB: hover, daghet, khddam, ghalat
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); vec4 l = lamp(N);
  float x = vO.x * uDir / uBox.x + 0.5, y = vO.y / uBox.y;
  vec3 col;
  if (vO.z > ${(BAR + 5.5).toFixed(1)}) { // l-wejh (z d l-geometrie: s7i7 7ta mli l-lou7a kat-dour)
    col = mix(vec3(0.98, 0.86, 0.60), vec3(0.80, 0.55, 0.16), smoothstep(-0.05, 0.85, x + y * 0.18));
    float brush = vnoise(vec2(vO.x * 0.05, vO.y * 1.7)) * 0.5 + vnoise(vec2(vO.x * 0.11, vO.y * 4.0)) * 0.5;
    col *= 0.86 + 0.16 * brush + 0.10 * uB.x;
    col += vec3(1.0, 0.86, 0.55) * (l.w * 0.22 + 0.55 * exp(-pow((x - fract(uTime * 0.16) * 2.4 + 0.5) * 7.0 + y * 1.2, 2.0)) * (0.35 + uB.x));
    col += vec3(1.0, 0.80, 0.45) * uB.z * (0.25 + 0.75 * exp(-pow((fract(x * 0.5 - uTime * 0.9) - 0.5) * 7.0, 2.0))) * 0.5;
    col = min(col, vec3(1.0, 0.93, 0.74));
  } else {
    if (dot(N, V) < 0.0) N = -N;
    vec3 R = reflect(-V, N); R.x = min(R.x, 0.60);
    col = ton(env(R, uE) * BRASS + vec3(1.0, 0.66, 0.26) * l.w * 1.1);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/** D-dow li mor l-lou7a: kay-ban ghir mli kat-t7ell */
const GLOW = /* glsl */ `
uniform float uOpen;
void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q * vec2(0.9, 0.75)); gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * uOpen * (1.4 * exp(-d * d * 2.6) + 0.35 * exp(-d * 1.8)) * smoothstep(1.0, 0.45, length(q)), 1.0); }`;

/** Chkel l-lou7a (px, l-west): l-9ews dyal l-panneau CSS nit */
const outline = (w: number, h: number, arch: number): P2[] => {
  const sx = w / 440, sy = arch / 120, P = (x: number, y: number): P2 => [x * sx - w / 2, h / 2 - y * sy], bottom = -h / 2, r = 11;
  const half = [P(1, 96), ...cubicPts(P(1, 96), P(1, 52), P(78, 46), P(142, 30), 14), ...cubicPts(P(142, 30), P(178, 21), P(204, 14), P(220, 1), 10)];
  const left: P2[] = [];
  for (let i = 6; i >= 0; i--) { const a = Math.PI + (i / 6) * (Math.PI / 2); left.push([half[0][0] + r + Math.cos(a) * r, bottom + r + Math.sin(a) * r]); }
  const l = [...left, ...half];
  return [...l, ...l.slice(0, -1).reverse().map(([x, y]) => [-x, y] as const)];
};

const starGeo = () => {
  // Najma d 8 b west tal3: 16 mthellat, kol wa7ed b normale dyalo
  const R = 6.4, r = R * 0.765, pos: number[] = [], nor: number[] = [], pt = (i: number) => { const a = (i * Math.PI) / 8, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; };
  for (let i = 0; i < 16; i++) {
    const [ax, ay] = pt(i), [bx, by] = pt((i + 1) % 16), h = 3.4;
    let nx = ay * -h - (by * -h), ny = -(ax * -h) + bx * -h; const nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz); nx /= l; ny /= l;
    pos.push(0, 0, h, ax, ay, 0, bx, by, 0);
    for (let k = 0; k < 3; k++) nor.push(-nx, -ny, nz / l);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  return g;
};

/** 3amoud m-ftoul (4 7bal) b 9a3ida w ras: x, y0 -> y1, fo9 l-itar */
const column = (x: number, y0: number, y1: number, z: number, r: number, turn: number) => {
  const A = 44, N = Math.max(12, Math.round((y1 - y0) / 5)), pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) {
    const y = y0 + ((y1 - y0) * j) / N, a = (i / A) * Math.PI * 2, q = r * (0.72 + 0.34 * Math.abs(Math.cos(2 * a + turn * y * 0.062)));
    pos.push(x + Math.cos(a) * q, y, z + Math.sin(a) * q); uv.push(i, y);
    if (i && j) { const p = j * (A + 1) + i; idx.push(p - A - 2, p - 1, p - A - 1, p - A - 1, p - 1, p); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals();
  const cap = (y: number, s: number) => { const c = new LatheGeometry([[0, -3], [1.05, -3], [1.18, 1], [1.02, 4], [1.12, 6], [1.42, 10], [1.62, 15], [1.62, 21], [1.3, 23], [0, 23]].map(([k, v]) => new Vector2(k * r, v)), 24); if (s < 0) c.rotateX(Math.PI); c.translate(x, y, z); return c; };
  return mergeGeometries([g, cap(y1, 1), cap(y0, -1)])!;
};

/** L-3in f l-moustawa dyal l-lou7a -> l-mayl dyal n-nadra */
const slip = (m: ArrayLike<number>, x: number, y: number, z: number, hinge: number): [number, number] => {
  const d = m[8] * x + m[9] * y + m[10] * z || 1;
  return [-(m[0] * x + m[1] * y + m[2] * z + hinge) / d, (m[4] * x + m[5] * y + m[6] * z) / d];
};
export interface Slab {
  group: Group;
  /** L-9yas dyal l-DOM -> geometrie jdida */
  build: (l: SlabLayout) => void;
  field: (i: number, s: FieldState) => void;
  button: (s: { hover?: boolean; press?: boolean; busy?: boolean }) => void;
  /** Kat-dour; `swap` kay-t-3iyet f nos d-dawra (l-wejh ma kay-banch) */
  flip: (swap: () => void) => void;
  shake: () => void;
  open: () => void;
  nudge: (v: number) => void;
  /** Kay-rejje3 l-matrice CSS dyal l-panneau (`origin|matrix3d`), wach wejho kay-ban, w 3louw wejh l-bouton */
  update: (dt: number, eye: { x: number; y: number; d: number }, center: { x: number; y: number }, look: Look) => { css: string; facing: boolean; bar: number; /** Chi 7aja 3alya b 1 px kat-ban zal9a b had l-9ed (px CSS, x l l-imin, y l t7t) */ slip: [number, number] };
  readonly busy: boolean;
  dispose: () => void;
}

export const createSlab = (U: Uniforms, pierced: string, { reduced, calm, rtl }: { reduced: boolean; calm: boolean; rtl: boolean }): Slab => {
  const head = LAMP(pierced), mats: ShaderMaterial[] = [];
  const mat = (frag: string, own: Uniforms = {}, vertexShader = VERT, extra: object = {}) => {
    const m = new ShaderMaterial({ vertexShader, fragmentShader: head + frag, uniforms: { ...U, ...own }, ...extra }); mats.push(m); return m;
  };
  const none = { value: new Vector4(0, 0, 0, 0) }, dir = { value: rtl ? -1 : 1 };
  const size = { value: new Vector2(1, 1) }, uB = { value: new Vector4(0, 0, 0, 0) }, uOpen = { value: 0 }, btnBox = { value: new Vector2(1, 1) };
  const face = mat(FACE, { uSize: size }), metal = mat(METAL, { uF: none }, VERT, { side: DoubleSide }), button = mat(BUTTON, { uB, uBox: btnBox, uDir: dir }, VERT, { side: DoubleSide });
  const side = mat(SIDE, {}, VERT, { side: DoubleSide }), back = mat(BACK), shadow = mat(SHADOW, { uSize: size }, VERT, { transparent: true, depthWrite: false });
  const glow = mat(GLOW, { uOpen }, VERT, { blending: AdditiveBlending, transparent: true, depthWrite: false });
  const fields = [0, 1, 2].map(() => ({
    f: { value: new Vector4(0, 0, 0, 0) }, box: { value: new Vector2(1, 1) }, goal: { count: 0, ok: false, focus: false } as FieldState,
    pop: Array.from({ length: GEMS }, (): Spring => ({ x: 0, v: 0 })),
  }));
  const wellMats = fields.map((x) => mat(WELL, { uF: x.f, uBox: x.box, uDir: dir }, VERT, { side: DoubleSide }));
  const rimMats = fields.map((x) => mat(METAL, { uF: x.f }, VERT, { side: DoubleSide }));
  const gemGeo = starGeo(), gemMat = mat(GEM, {}, GEM_V), gems = new InstancedMesh(gemGeo, gemMat, GEMS * 3), on = new InstancedBufferAttribute(new Float32Array(GEMS * 6), 2);
  gemGeo.setAttribute("aOn", on); gems.frustumCulled = false;

  // pivot: 7awel ach mn khett kat-dour (l-west, wla l-jenb mli kat-t7ell)
  const group = new Group(), pivot = new Group(), body = new Group(), bar = new Group(), glowMesh = new Mesh(new PlaneGeometry(1, 1), glow), dark = new Mesh(new PlaneGeometry(1, 1), shadow);
  body.add(gems, bar); pivot.add(body); glowMesh.position.z = -THICK - 40; glowMesh.visible = false; glowMesh.renderOrder = 2; dark.renderOrder = 0; dark.frustumCulled = false;
  group.add(dark, glowMesh, pivot);

  let L: SlabLayout | null = null, geos: BufferGeometry[] = [], meshes: Mesh[] = [];
  const m4 = new Matrix4();
  const add = (g: BufferGeometry, m: ShaderMaterial, to: Group = body) => { const x = new Mesh(g, m); x.frustumCulled = false; geos.push(g); meshes.push(x); to.add(x); return x; };
  const at = (b: Box): P2 => [b.x + b.w / 2 - L!.w / 2, L!.h / 2 - b.y - b.h / 2];

  const build = (l: SlabLayout) => {
    L = l;
    meshes.forEach((x) => x.removeFromParent()); geos.forEach((x) => x.dispose()); meshes = []; geos = [];
    const edge = outline(l.w, l.h, l.arch), holes = l.wells.map((b) => { const [x, y] = at(b); return roundRect(x, y, b.w, b.h, 8); });
    const [bx, by] = at(l.button), r = l.button.h / 2;
    size.value.set(l.w, l.h); btnBox.value.set(l.button.w, l.button.h);
    add(plate(edge, [...holes, roundRect(bx, by, l.button.w + 8, l.button.h + 8, r + 4, 12)]), face);
    // Itar: mouloura tal3a fo9 l-wejh (l-7ed d dakhel kay-dwi mn l-fanous), jenb ghlid b zellige, w mouloura l-lour
    add(sweep(edge, [[-3, 0], [-3, RISE - 7], [-1, RISE - 2], [3, RISE], [8, RISE - 1], [12, RISE - 5], [14, RISE - 14]], true), metal);
    add(sweep(edge, [[14, RISE - 14], [14, 14 - THICK]], true), side);
    add(sweep(edge, [[14, 14 - THICK], [18, 11 - THICK], [19, 6 - THICK], [16, 1 - THICK], [6, -THICK]], true), metal);
    add(sweep(edge, [[-13.6, 0], [-13, 2.6], [-11.6, 2.6], [-11, 0]], true), metal);
    const rear = plate(edge); rear.rotateY(Math.PI); rear.translate(0, 0, -THICK + 1); add(rear, back);
    // 3amoud f kol jenb, mn l-9a3ida 7ta l bdayt l-9ews
    const rr = l.w < 380 ? 9 : 11, foot = -l.h / 2 + 30, spring0 = l.h / 2 - (l.arch * 96) / 120 - 20;
    add(mergeGeometries([column(-l.w / 2 - 6, foot, spring0, RISE - 2, rr, 1), column(l.w / 2 + 6, foot, spring0, RISE - 2, rr, -1)])!, metal);
    l.wells.forEach((b, i) => {
      const [x, y] = at(b), ring = holes[i];
      fields[i].box.value.set(b.w, b.h);
      add(sweep(ring, [[0, -DEPTH], [0, LIP]], true), wellMats[i]);
      // L-9a3: uv = px mn l-west dyal l-7efra
      const floor = plate(roundRect(0, 0, b.w, b.h, 8)); floor.translate(0, 0, -DEPTH);
      add(floor, wellMats[i]).position.set(x, y, 0);
      add(sweep(ring, [[0, LIP], [0.8, LIP + 3], [3, LIP + 5], [8, LIP + 5], [10.4, LIP + 3], [11, LIP], [11, 0]], true), rimMats[i]);
    });
    // L-bouton: mjer dyal n-n7as f blassto, w sbika tal3a mnno
    add(sweep(roundRect(bx, by, l.button.w + 8, l.button.h + 8, r + 4, 12), [[0, -16], [0, 3], [1.6, 6], [4.4, 6], [6, 3], [6, 0]], true), metal);
    bar.position.set(bx, by, 0);
    const s = new Shape(roundRect(0, 0, l.button.w - 10, l.button.h - 10, r - 5, 14).map(([x, y]) => new Vector2(x, y)));
    add(new ExtrudeGeometry(s, { depth: BAR, bevelEnabled: true, bevelSize: 5, bevelThickness: 6, bevelSegments: 5, curveSegments: 6 }), button, bar);
    dark.scale.set(l.w + 420, l.h + 420, 1); dark.position.set(l.w * 0.07 * dir.value, -34, -THICK - 190);
    glowMesh.scale.set(l.w * 2.4, l.h * 1.9, 1);
    place();
  };

  /** Njoum: blassthom 3la l-7afa t-ta7tanya dyal kol khana */
  const place = () => {
    if (!L) return;
    for (let i = 0; i < 3; i++) {
      const b = L.wells[i];
      for (let j = 0; j < GEMS; j++) {
        const p = clamp(fields[i].pop[j].x, 0, 1.4);
        if (!b) m4.makeScale(0, 0, 0);
        else {
          const [x, y] = at(b), u = (j + 0.5) / GEMS - 0.5, s = 0.62 + 0.42 * p;
          m4.makeRotationZ(p * 0.7854); m4.scale({ x: s, y: s, z: 0.8 + 0.7 * p } as never);
          m4.setPosition(x + u * (b.w - 22) * dir.value, y - b.h / 2 - 5.6, LIP + 4 + 4 * p);
        }
        gems.setMatrixAt(i * GEMS + j, m4); on.setXY(i * GEMS + j, clamp(p), fields[i].f.value.w);
      }
    }
    gems.instanceMatrix.needsUpdate = true; on.needsUpdate = true;
  };

  const turn: Spring = { x: 0, v: 0 }, lift: Spring = { x: 0, v: 0 }, yaw: Spring = { x: 0, v: 0 }, lean: Spring = { x: 0, v: 0 }, btn = { hover: false, press: false, busy: false };
  let flipT = -1, swap: (() => void) | null = null, opening = -1, err = 0, t = 0, posed = false;
  const rot = new Matrix4(), eul = new Euler();

  return {
    group, build,
    field: (i, s) => { fields[i].goal = s; if (reduced) { const f = fields[i]; f.f.value.set(clamp(s.count / GEMS), +s.ok, +s.focus, 0); f.pop.forEach((p, j) => { p.x = +(j < s.count); }); place(); } },
    button: (s) => Object.assign(btn, s),
    flip: (f) => { if (reduced || flipT >= 0) { f(); return; } flipT = 0; swap = f; },
    shake: () => { err = 1; if (!reduced) turn.v += 2.6; },
    open: () => { if (!reduced) opening = 0; },
    nudge: (v) => { if (flipT < 0) turn.v += v; },
    get busy() { return flipT >= 0; },
    update: (dt, eye, c, look) => {
      if (!L) return { css: "", facing: true, bar: 0, slip: [0, 0] };
      const d = Math.min(dt, 0.05);
      // --- l-khanat ---
      err = damp(err, 0, 1.5, dt);
      let dirty = false;
      for (const x of fields) {
        const v = x.f.value, g = x.goal;
        v.x = damp(v.x, clamp(g.count / GEMS), 9, dt); v.y = damp(v.y, +g.ok, 5, dt); v.z = damp(v.z, +g.focus, 9, dt); v.w = err;
        x.pop.forEach((p, j) => { if (reduced) p.x = +(j < g.count); else if (spring(p, +(j < g.count), 260, 15, d)) dirty = true; });
      }
      if (dirty || err > 0.01) place();
      const b = uB.value; b.x = damp(b.x, +btn.hover, 9, dt); b.z = damp(b.z, +btn.busy, 6, dt);
      spring(lift, btn.press || btn.busy ? -20 : btn.hover ? 5 : 0, 520, 26, d); bar.position.z = lift.x + BAR_Z;

      // --- l-wa9fa: mayla chwiya w kat-t-hezz b chwiya. L-user kay-kteb -> kat-dour lih nichan ---
      if (!reduced) t += d;
      const wide = L.w >= 380, base = wide ? 0.27 * dir.value : 0;
      let y1 = base + Math.sin(t * 0.62) * (wide ? 0.055 : 0.2), p1 = Math.sin(t * 0.47 + 1) * 0.022 - 0.015;
      if (look.near) { y1 = look.x * 0.2 + base * 0.3; p1 = -look.y * 0.09; }
      if (look.typing || opening >= 0 || btn.busy) { y1 = 0; p1 = 0; }
      if (reduced) { y1 = base * 0.7; p1 = 0; }
      if (!posed || reduced) { posed = true; yaw.x = y1; lean.x = p1; yaw.v = lean.v = 0; }
      else { spring(yaw, y1, look.typing ? 60 : 26, look.typing ? 13 : 8.6, d); spring(lean, p1, look.typing ? 60 : 26, look.typing ? 13 : 8.6, d); }

      // --- dawra kamla (login <-> compte): t-tebdil f n-nos, mli dherha houwa li kay-ban ---
      let th = yaw.x, hinge = 0, veil = false;
      if (flipT >= 0) {
        const was = flipT; flipT += dt / 1.15;
        if (was < 0.5 && flipT >= 0.5) { flipT = 0.5; swap?.(); swap = null; }
        // "calm": bla dawra 360 — l-lou7a kat-mil chwiya, l-ktaba kat-tbeddel w hiya mkhebbya, w kat-rje3
        const k = clamp(flipT); if (calm) { th += dir.value * 0.42 * Math.sin(Math.PI * k); veil = k > 0.36 && k < 0.62; } else th += dir.value * Math.PI * 2 * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
        if (flipT >= 1) { flipT = -1; th = yaw.x; }
      }
      spring(turn, 0, 150, 11, d); turn.x = clamp(turn.x, -0.2, 0.2); th += turn.x;
      if (opening >= 0) { opening = Math.min(1, opening + dt / 0.7); th += dir.value * (calm ? 0.4 : 1.3) * ease(opening) * opening; hinge = dir.value * L.w / 2; uOpen.value = ease(opening) * 0.8; glowMesh.visible = true; }
      pivot.position.x = hinge; body.position.x = -hinge; pivot.rotation.set(lean.x, th, 0);

      // Nefs l-7araka f CSS (y l t7t): projection 3la l-moustawa z = 0 mn 3in l-camera, transform-origin = l-mefsla
      const m = rot.makeRotationFromEuler(eul.set(lean.x, th, 0)).elements, X = (eye.x - c.x - hinge) / eye.d, Y = -(eye.y - c.y) / eye.d, q = (n: number) => +n.toFixed(6);
      const col = (j: number, s: number) => { const x = m[j * 4] * s, y = -m[j * 4 + 1] * s, z = m[j * 4 + 2] * s; return `${q(x - X * z)},${q(y - Y * z)},${q(z)},${q(-z / eye.d)}`; };
      return { css: `${hinge + L.w / 2}px 50%|matrix3d(${col(0, 1)},${col(1, -1)},${col(2, 1)},0,0,0,1)`, facing: !veil && m[8] * X + m[9] * -Y + m[10] > 0.02, bar: lift.x + BAR_Z + BAR + 6, slip: slip(m, eye.x - c.x - hinge, eye.y - c.y, eye.d, hinge) };
    },
    dispose: () => { geos.forEach((x) => x.dispose()); mats.forEach((x) => x.dispose()); gemGeo.dispose(); gems.dispose(); glowMesh.geometry.dispose(); dark.geometry.dispose(); },
  };
};
