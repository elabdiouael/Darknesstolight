// "L-Mishkat" — l-mchhed dyal la page d d-dkhla (Three.js): fanous dyal n-n7as m-kherrem m3ell9 f bit dlam.
// Kol tou9ba f l-fanous kat-rmi najma dyal d-dow 3la l-7yout w l-ard: ila t-7errek l-fanous, l-bit kaml kay-t7errek.
// L-user kay-che3lo b l-formulaire: kol khana 3amra = d-dow kay-tzad (mn d-dolomat l n-nour).
//
// Khfif (~10 draw calls, 0 shadow map, 0 post-processing):
//  - D-dow l-m-kherrem machi shadow map: SDF dyal t-t9abi f texture wa7da (merra wa7da), kol pixel dyal l-7it kay-choufha
//    mn l-jiha dyalo l l-fanous = 1 fetch, w d-dell na3em 7sab l-b3d (penombre).
//  - Ch3a3at f l-hwa: l-intégrale 3la chouf l-camera ma kat-t3elle9ch b l-b3d -> texture 256x1 f kol frame, mn ba3d 1 fetch.
//  - N-n7as: reflets procéduraux (bla environment map), l-ghobra: kolha f l-vertex shader.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, Euler, Group, InstancedMesh, LatheGeometry, LinearFilter, LinearSRGBColorSpace,
  Matrix3, Matrix4, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Points, Quaternion, RepeatWrapping, Scene, ShaderMaterial,
  SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderTarget, WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createFrameGovernor, fullDpr } from "./frameGovernor";
import { WindowCamera, damp } from "./kit";
import { FieldState, Look, SlabLayout, createSlab } from "./formSlab";
import { isNourHeld, onNourStill } from "./nourMood";
import { reportSlowFrames } from "@/lib/perf";
import { tilt } from "@/lib/motion/tilt";

const GOLD = "vec3(1.0, 0.77, 0.40)";

/* ---------- T-t9abi dyal l-fanous (SDF f l-jihat: azimut x irtifa3) ---------- */
export const COOKIE = /* glsl */ `
varying vec2 vUv;
float star8(vec2 p, float s) { p = abs(p); return min(max(p.x, p.y), (p.x + p.y) * 0.70710678) - s; }
float row(vec2 a, float e, float n, float s, float shift) {
  float k = (a.x / 6.2831853 * n + shift), c = cos(e);
  vec2 q = vec2((fract(k) - 0.5) * 6.2831853 / n * c, a.y - e);
  float d = star8(q, s);
  vec2 m = vec2((fract(k + 0.5) - 0.5) * 6.2831853 / n * c, a.y - e);
  d = min(d, length(m - vec2(0.0, 0.12)) - 0.030);
  return min(d, length(m + vec2(0.0, 0.12)) - 0.030);
}
void main() {
  vec2 a = vec2(vUv.x * 6.2831853, (vUv.y - 0.5) * 3.14159265);
  float d = row(a, 0.0, 12.0, 0.152, 0.0);
  d = min(d, row(a, 0.47, 12.0, 0.118, 0.5)); d = min(d, row(a, -0.47, 12.0, 0.118, 0.5));
  d = min(d, row(a, 0.86, 8.0, 0.092, 0.0)); d = min(d, row(a, -0.86, 8.0, 0.092, 0.0));
  gl_FragColor = vec4(vec3(clamp(0.5 - d / 0.4, 0.0, 1.0)), 1.0);
}`;
export const QUAD = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
export const PIERCED = /* glsl */ `
uniform sampler2D uCookie;
float pierced(vec3 d) { return texture2D(uCookie, vec2(atan(d.z, d.x) * 0.15915494, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5)).r; }
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;

/* ---------- L-bit: zellige m-9etta3 b l-yed (kol 9et3a mayla chwiya -> l-lam3a machi b7al b7al) ---------- */
const ROOM_V = "varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }";
const ROOM_F = /* glsl */ `
${PIERCED}
varying vec3 vP, vN;
uniform vec3 uL; uniform mat3 uInv; uniform float uE, uTile, uWall; uniform vec2 uRes;
const float R = 0.35355339;
void main() {
  vec3 N = -normalize(vN), A = abs(N);
  // Repère dyal l-7it: (T, B) f s-sat7
  vec3 T = A.x > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), B = A.y > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec2 g = vec2(dot(vP, T), dot(vP, B)) / uTile, id = floor(g + 0.5), q0 = g - id, q = abs(q0);
  float a = max(q.x, q.y) - R, b = (q.x + q.y) * 0.70710678 - R, sd = min(a, b), h = abs(sd), star = step(sd, 0.0);
  vec2 cid = mix(id + 0.5 * sign(q0), id, star);
  float rnd = hash21(cid + 7.3), aa = fwidth(g.x) + fwidth(g.y);
  float joint = 1.0 - smoothstep(0.012, 0.012 + aa, h);                       // n-n7as bin l-9eta3
  float inner = (1.0 - smoothstep(0.004, 0.004 + aa, abs(h - 0.075))) * star; // n9ch f l-najma
  vec2 gr = (a > b ? sign(q0) * 0.70710678 : (q.x > q.y ? vec2(sign(q0.x), 0.0) : vec2(0.0, sign(q0.y)))) * (1.0 - 2.0 * star);
  float bevel = smoothstep(0.05, 0.012, h);
  vec2 lean = (vec2(rnd, fract(rnd * 17.7)) - 0.5) * 0.12 - gr * bevel * 0.5;
  vec3 n = normalize(N + T * lean.x + B * lean.y);

  vec3 d = vP - uL; float r = length(d); d /= r;
  float soft = 0.020 + 0.010 * r, c = smoothstep(0.5 - soft, 0.5 + soft, pierced(uInv * d));
  float I = uE * uWall * max(dot(n, -d), 0.0) * 9.0 / (1.0 + 0.40 * r * r);
  vec3 V = normalize(cameraPosition - vP), Hh = normalize(V - d);
  float gloss = pow(max(dot(n, Hh), 0.0), 60.0) * (1.5 + 1.6 * N.y);

  vec3 glaze = mix(vec3(0.010, 0.145, 0.098), vec3(0.028, 0.265, 0.172), rnd * 0.75 + 0.25 * star);
  vec3 alb = mix(glaze, vec3(0.62, 0.42, 0.15), max(joint * 0.75, inner * 0.45));
  vec3 amb = vec3(0.16, 0.18, 0.15) + ${GOLD} * uE * 0.55 / (1.0 + 0.12 * r * r);
  // Dow d-dhab 3la zellige khder: nos kay-chreb l-lon dyal l-9et3a, nos kay-b9a dhabi (bla-ha kay-wlli "lime")
  vec3 col = alb * (amb + vec3(1.0, 0.66, 0.36) * I * c * 1.5) + vec3(1.0, 0.62, 0.22) * c * I * (0.20 + 0.12 * rnd + gloss) + ${GOLD} * joint * 0.02;
  vec2 v = gl_FragCoord.xy / uRes - 0.5;
  col *= 1.0 - 0.5 * smoothstep(0.35, 0.8, length(v));
  col = 1.0 - exp(-col * 1.5);
  col += (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

/* ---------- N-n7as ---------- */
export const BRASS_V = /* glsl */ `
varying vec3 vO, vP, vN;
#ifdef USE_INSTANCING
  #define M (modelMatrix * instanceMatrix)
#else
  #define M modelMatrix
#endif
void main() { vO = position; vec4 w = M * vec4(position, 1.0); vP = w.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const BRASS_F = (body: boolean) => /* glsl */ `
${PIERCED}
varying vec3 vO, vP, vN;
uniform vec3 uL; uniform mat3 uInv; uniform float uE, uScale;
// Bit m-khayel li kay-t3kes f n-n7as: chrjem skhoun, chrit khder, w l-ard li fiha d-dow
vec3 env(vec3 r) {
  vec3 c = mix(vec3(0.050, 0.060, 0.040), vec3(0.17, 0.20, 0.13), r.y * 0.5 + 0.5);
  float win = smoothstep(0.62, 0.22, abs(r.x + 0.52)) * smoothstep(0.80, 0.25, abs(r.y - 0.38)) * smoothstep(-0.2, 0.3, r.z);
  c += vec3(1.75, 1.45, 1.00) * win * win * (0.6 + 0.4 * uE);
  c += vec3(0.16, 0.40, 0.27) * smoothstep(0.24, 0.02, abs(r.x - 0.80)) * smoothstep(0.9, 0.2, abs(r.y));
  c += ${GOLD} * uE * (0.60 * smoothstep(0.2, -0.8, r.y) + 0.20);
  return c;
}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  float ndv = max(dot(N, V), 0.0);
  // M-tre9 b l-metre9a
  vec3 k = vO * 21.0;
  N = normalize(N + 0.045 * vec3(sin(k.y + 1.7 * sin(k.x)), sin(k.z + 1.3 * sin(k.y)), sin(k.x + 1.9 * sin(k.z))));
  vec3 col;
  ${body ? /* glsl */ `
  vec3 o = normalize(vO);
  float s = pierced(o), w = fwidth(s) * 0.75 + 0.002, hole = smoothstep(0.5 - w, 0.5 + w, s);
  // 7afa m-tniya dayra b kol tou9ba + khit m-n9ouch
  vec3 dx = dFdx(vP), dy = dFdy(vP); vec3 r1 = cross(dy, N), r2 = cross(N, dx);
  float det = dot(dx, r1), lip = smoothstep(0.40, 0.49, s);
  vec3 grad = sign(det) * (dFdx(s) * r1 + dFdy(s) * r2) / max(abs(det), 1e-7);
  N = normalize(N + grad * uScale * lip * 0.30);
  vec3 metal = env(reflect(-V, N)) * vec3(1.10, 0.74, 0.31);
  metal *= 1.0 - 0.55 * (1.0 - smoothstep(w, w * 2.6, abs(s - 0.385)));
  metal += ${GOLD} * uE * 0.55 * smoothstep(0.44, 0.5, s);
  // Dakhel l-fanous: l-fetila + l-jiha l-khra dyal n-n7as (m-t9ouba 7ta hiya) = 3om9 7a9i9i
  vec3 e = vP - uL; float along = dot(e, V), miss = length(e - V * along) / uScale;
  vec3 back = uInv * normalize(e - V * (along + sqrt(max(uScale * uScale * 0.86 - miss * miss * uScale * uScale, 0.0))));
  float far = smoothstep(0.47, 0.53, pierced(back));
  vec3 inside = vec3(1.0, 0.56, 0.15) * (0.45 + 1.15 * (1.0 - far)) * uE + vec3(1.0, 0.80, 0.42) * uE * (4.2 * exp(-miss * miss * 8.0) + 0.7 * exp(-miss * 2.0));
  col = mix(metal, inside, hole);` : /* glsl */ `
  col = env(reflect(-V, N)) * vec3(1.10, 0.74, 0.31);
  vec3 up = uL - vP; col += ${GOLD} * uE * 0.32 * max(dot(N, normalize(up)), 0.0) / (0.4 + dot(up, up) / (uScale * uScale));`}
  float f = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  col += vec3(0.30, 0.42, 0.30) * f * 0.5;
  col = 1.0 - exp(-col * 1.55);
  // L-7afa na3ma bla MSAA (4x l-bandwidth): l-pixel dyal l-7doud kay-t-khellet m3a li morah
  gl_FragColor = vec4(col, clamp(ndv / max(fwidth(ndv), 1e-4), 0.0, 1.0));
}`;

/* ---------- Ch3a3at f l-hwa ---------- */
const FAN = /* glsl */ `
${PIERCED}
varying vec2 vUv; uniform mat3 uInv; uniform vec3 uX, uY, uZ;
void main() {
  float a = vUv.x * 6.2831853, s = 0.0; vec3 e = cos(a) * uX + sin(a) * uY;
  for (int i = 0; i < 18; i++) { float t = (float(i) / 17.0 - 0.5) * 0.62; s += smoothstep(0.46, 0.58, pierced(uInv * (e * cos(t) + uZ * sin(t)))); }
  gl_FragColor = vec4(vec3(s / 14.0), 1.0);
}`;
const RAYS_F = /* glsl */ `
varying vec2 vUv; uniform sampler2D uFan; uniform float uE, uTime;
void main() {
  vec2 q = (vUv - 0.5) * 2.0; float b = length(q), a = atan(q.y, q.x) * 0.15915494;
  float s = texture2D(uFan, vec2(a, 0.5)).r; s *= s;
  float smoke = 0.75 + 0.25 * sin(b * 9.0 - uTime * 0.35 + 3.0 * sin(a * 12.566 + uTime * 0.11));
  float fade = smoothstep(1.0, 0.25, b);
  float l = uE * fade * (s * smoke * 0.24 / (b + 0.12) + 0.34 * exp(-b * b * 14.0) + 0.16 * exp(-b * 3.0));
  gl_FragColor = vec4(${GOLD} * l, 1.0);
}`;

/* ---------- Ghobra: kat-che3el ghir mli kat-douz f ch3a3 ---------- */
const DUST_V = /* glsl */ `
${PIERCED}
attribute vec4 aS; uniform vec3 uL, uBox; uniform mat3 uInv; uniform float uTime, uE, uPx; varying float vA;
void main() {
  vec3 p = (fract(position + vec3(aS.x, aS.y, aS.z) * uTime * 0.012) - 0.5) * uBox + vec3(0.0, 0.0, 0.6);
  p.x += sin(uTime * 0.21 + aS.w * 40.0) * 0.18;
  vec3 d = p - uL; float r = length(d);
  float c = smoothstep(0.40, 0.56, pierced(uInv * (d / r)));
  vA = uE * (0.05 + c * 1.6) / (0.7 + r * r * 0.30) * (0.6 + 0.4 * sin(uTime * (0.7 + aS.w) + aS.w * 90.0));
  vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = uPx * (0.5 + aS.w) / -m.z;
}`;
const DUST_F = `varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(${GOLD} * vA * smoothstep(0.5, 0.0, d), 1.0); }`;

export interface Fanous {
  /** 0 .. 1: ch7al mn l-formulaire 3mer */
  setFill: (v: number) => void;
  /** Daf3a: 7erf m-ktoub (sghira), tbeddil login / register (kbira) */
  kick: (power: number) => void;
  /** Ghalat: d-dow kay-tti w l-fanous kay-t-hezz. Dkhoul: d-dow kay-ghmer l-bit */
  signal: (s: "error" | "enter") => void;
  /** L-formulaire 3D (formSlab) */
  field: (i: number, s: FieldState) => void;
  flip: (swap: () => void) => void;
  busy: (b: boolean) => void;
  dispose: () => void;
}
export interface FanousOptions {
  lite: boolean; /** Page wa9fa */ reduced: boolean; /** Bla dawrat kbar */ calm: boolean; coarse: boolean;
  /** Blasst l-fanous f la page (div khawi): l-CSS kay-7ekkem f l-layout, machi l-3D */
  slot: HTMLElement;
  /** Fin kay-t-jer l-fanous b l-yed */
  stage: HTMLElement;
  /** L-panneau dyal l-formulaire: `data-slab` = khana / bouton, --h = toul l-9ews */
  panel: HTMLElement; rtl: boolean;
  onReady: () => void;
}

/** Blasst 3onsor dakhel l-panneau (offset*: ma kat-t-tacharch b transform) */
const boxIn = (el: HTMLElement, root: HTMLElement) => {
  let x = 0, y = 0;
  for (let e: HTMLElement | null = el; e && e !== root; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft + (e === el ? 0 : e.clientLeft); y += e.offsetTop + (e === el ? 0 : e.clientTop); }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};

/** L-geometrie dyal l-fanous (jism m-kherrem + 9obba / dil d n-n7as), rayon 1: mechtaraka m3a l-fanous sghir dyal l'accueil */
export const lanternGeometry = (lite: boolean) => {
  const v = (x: number, y: number) => new Vector2(x, y);
  const body = new SphereGeometry(1, lite ? 64 : 96, lite ? 40 : 56);
  {
    const p = body.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = Math.asin(Math.max(-1, Math.min(1, y))), az = Math.atan2(z, x);
      const up = Math.max(0, Math.min(1, (e - 0.35) / 1.0));
      const r = (0.93 + 0.05 * Math.cos(e * 1.5 + 0.55) - 0.14 * up * up) * (1 + 0.014 * Math.cos(12 * az) * Math.cos(e));
      p.setXYZ(i, x * r, y * r, z * r);
    }
    body.computeVertexNormals();
  }
  const lathe = (pts: Vector2[], seg = 48) => new LatheGeometry(pts, seg);
  const ringAt = (r: number, y: number, t: number) => { const g = new TorusGeometry(r, t, 10, 64); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; };
  const metal = mergeGeometries([
    lathe([v(0.47, 0.70), v(0.52, 0.73), v(0.50, 0.79), v(0.40, 0.83), v(0.38, 0.95), v(0.42, 1.0), v(0.36, 1.07), v(0.24, 1.17), v(0.13, 1.33), v(0.09, 1.46), v(0.13, 1.52), v(0.09, 1.58), v(0.05, 1.62), v(0.0, 1.66)]),
    ringAt(0.52, 0.745, 0.035), ringAt(0.40, 0.975, 0.028),
    lathe([v(0.0, -1.62), v(0.025, -1.56), v(0.07, -1.47), v(0.04, -1.38), v(0.035, -1.30), v(0.12, -1.23), v(0.16, -1.14), v(0.10, -1.05), v(0.14, -1.0), v(0.34, -0.93), v(0.50, -0.83), v(0.52, -0.79)]),
    ringAt(0.52, -0.805, 0.032),
  ].map((g) => { g.deleteAttribute("uv"); return g; }))!;
  return { body, metal };
};

export const mountFanous = (mount: HTMLElement, { lite, reduced, calm, coarse, slot, stage, panel, rtl, onReady }: FanousOptions): Fanous | null => {
  let renderer: WebGLRenderer;
  // MSAA l l-7wafi dyal l-lou7a: PC 9wi w tilifoun (GPU "tile": kayji b-blach te9riban); PC d3if: bla
  try { renderer = new WebGLRenderer({ antialias: !lite || coarse, alpha: false, stencil: false, powerPreference: "high-performance" }); } catch { return null; }
  renderer.outputColorSpace = LinearSRGBColorSpace; // kol shader kay-dir t-ton dyalo
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.setClearColor(new Color(0x020f0a));
  const el = renderer.domElement;
  el.style.cssText = "display:block;width:100%;height:100%";
  mount.appendChild(el);

  const scene = new Scene(), cam = new WindowCamera();
  const CAM_Z = 9, HALF = CAM_Z * Math.tan((18 * Math.PI) / 180);
  const bin: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; };

  // Passes 2D (cookie merra wa7da, ch3a3at kol frame)
  const flat = new Scene(), ortho = new OrthographicCamera(), quadGeo = keep(new PlaneGeometry(2, 2));
  const target = (w: number, h: number) => keep(new WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, generateMipmaps: false }));
  const cookie = target(1024, 512), fan = target(256, 1);

  const U = {
    uCookie: { value: cookie.texture }, uL: { value: new Vector3() }, uInv: { value: new Matrix3() }, uE: { value: 0 }, uTime: { value: 0 },
    uRes: { value: new Vector2(1, 1) }, uScale: { value: 1 }, uFan: { value: fan.texture }, uX: { value: new Vector3() }, uY: { value: new Vector3() }, uZ: { value: new Vector3() },
    uTile: { value: 0.95 }, uWall: { value: 1 }, uBox: { value: new Vector3(10, 6, 5) }, uPx: { value: 30 },
  };
  const mat = (vertexShader: string, fragmentShader: string, extra: object = {}) => keep(new ShaderMaterial({ vertexShader, fragmentShader, uniforms: U, ...extra }));

  const raw = { blending: NoBlending, depthTest: false, depthWrite: false };
  const cookieMat = mat(QUAD, COOKIE, raw), fanMat = mat(QUAD, FAN, raw), quad = new Mesh(quadGeo, cookieMat);
  quad.frustumCulled = false;
  flat.add(quad);
  const pass = (m: ShaderMaterial, to: WebGLRenderTarget) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(flat, ortho); renderer.setRenderTarget(null); };
  pass(cookieMat, cookie);

  // ---- L-bit ----
  const box = keep(new BoxGeometry(1, 1, 1));
  box.deleteAttribute("uv");
  const idx = Array.from(box.index!.array as Uint16Array);
  // BoxGeometry: +x -x +y -y +z -z (6 indices l kol wejh). Bla s9ef w bla l-wejh li mor l-camera.
  const part = (faces: number[]) => { const g = keep(box.clone()); g.setIndex(faces.flatMap((f) => idx.slice(f * 6, f * 6 + 6))); return g; };
  const room = new Mesh(part([0, 1, 3, 5]), mat(ROOM_V, ROOM_F, { side: BackSide }));
  room.renderOrder = -1;
  scene.add(room);

  // ---- L-fanous ----
  const { body: bodyGeo, metal: metalGeo } = lanternGeometry(lite);
  keep(bodyGeo); keep(metalGeo);
  const lantern = new Group(), soft = { transparent: true }, brass = mat(BRASS_V, BRASS_F(false), soft);
  lantern.add(new Mesh(bodyGeo, mat(BRASS_V, BRASS_F(true), soft)), new Mesh(metalGeo, brass));
  // Silsla: 7al9at m-3ell9a f be3diyat-ha
  const LINKS = 34, linkGeo = keep(new TorusGeometry(0.075, 0.019, 8, 20));
  linkGeo.scale(0.72, 1.18, 1); linkGeo.deleteAttribute("uv");
  const chain = new InstancedMesh(linkGeo, brass, LINKS);
  const m4 = new Matrix4(), eu = new Euler();
  for (let i = 0; i < LINKS; i++) { m4.makeRotationFromEuler(eu.set(0, i % 2 ? Math.PI / 2 : 0, 0)); m4.setPosition(0, 1.72 + i * 0.135, 0); chain.setMatrixAt(i, m4); }
  chain.frustumCulled = false;
  lantern.add(chain);
  scene.add(lantern);

  // ---- Ch3a3at + ghobra ----
  const add = { blending: AdditiveBlending, transparent: true, depthWrite: false };
  const rays = new Mesh(quadGeo, mat("varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", RAYS_F, add));
  rays.renderOrder = 3;
  const DUST = lite ? 90 : 200, seed = new Float32Array(DUST * 4), pos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST * 4; i++) seed[i] = i % 4 === 3 ? Math.random() : Math.random() - 0.35;
  for (let i = 0; i < DUST * 3; i++) pos[i] = Math.random();
  const dustGeo = keep(new BufferGeometry());
  dustGeo.setAttribute("position", new BufferAttribute(pos, 3)); dustGeo.setAttribute("aS", new BufferAttribute(seed, 4));
  const dust = new Points(dustGeo, mat(DUST_V, DUST_F, add));
  dust.frustumCulled = false; dust.renderOrder = 4;
  scene.add(rays, dust);

  // ---- L-formulaire ----
  const slab = createSlab(U, PIERCED, { reduced, calm, rtl }), mid = { x: 0, y: 0 };
  scene.add(slab.group);
  const measure = (now = false) => {
    if ((slab.busy && !now) || !panel.offsetWidth) return;
    const pick = (k: string) => [...panel.querySelectorAll<HTMLElement>(`[data-slab="${k}"]`)].map((e) => boxIn(e, panel));
    const button = pick("button")[0], arch = parseFloat(getComputedStyle(panel).getPropertyValue("--h")) || 118;
    if (button) slab.build({ w: panel.offsetWidth, h: panel.offsetHeight, arch, wells: pick("well"), button } satisfies SlabLayout);
  };

  // ---- 9yassat ----
  let W = 1, H = 1, half = 1;
  const rest = new Vector3(), ROPE = 4.2, FLOOR = -2.72, BACK = -3.2;
  const native = window.devicePixelRatio || 1, dprMax = fullDpr(mount.clientWidth, mount.clientHeight, coarse ? 3.4e6 : lite ? 3.6e6 : 5.2e6, lite || coarse ? 0 : 1.5);
  const place = () => {
    // L-fanous kay-tbe3 `slot`: blassto w kobro mn l-CSS (PC: f j-jenb, tilifoun: l-fo9, RTL: l-3aks)
    // Kolchi b nnesba l l-canvas (li kay-scrolli m3a la page) -> bla scrollY
    const o = mount.getBoundingClientRect(), r = slot.getBoundingClientRect(), k = (2 * HALF) / H, y = r.top - o.top + r.height / 2;
    rest.set((r.left - o.left + r.width / 2 - W / 2) * k, (H / 2 - y) * k, 0);
    U.uScale.value = Math.min(r.height * k * 0.30, r.width * k * 0.40, 1.22);
    rest.y += U.uScale.value * 0.1;
    const p = boxIn(panel, stage);
    mid.x = p.x + p.w / 2 - W / 2; mid.y = H / 2 - p.y - p.h / 2;
    slab.group.position.set(mid.x * k, mid.y * k, 0); slab.group.scale.setScalar(k);
  };
  /** must: canvas khawi (9yas jdid) -> rasm f nefs l-frame. poked: l-formulaire tbeddel (ktaba, bouton, ghalat) -> l-mechhed machi hani */
  let must = false, poked = -1e9;
  const poke = () => { poked = performance.now(); };
  const resize = () => {
    W = Math.max(1, mount.clientWidth); H = Math.max(1, mount.clientHeight);
    renderer.setSize(W, H, false); must = true;
    el.style.width = el.style.height = "100%";
    cam.size((2 * HALF * W) / H, 2 * HALF, CAM_Z);
    half = Math.max(1.55, ((CAM_Z - BACK) * Math.tan((18 * Math.PI) / 180) * W) / H * 0.9);
    const depth = CAM_Z + 1 - BACK, top = 5.2;
    room.scale.set(half * 2, top - FLOOR, depth); room.position.set(0, (top + FLOOR) / 2, BACK + depth / 2);
    U.uTile.value = W < 700 ? 0.72 : 0.95;
    U.uWall.value = W < 700 ? 0.62 : 1;
    U.uBox.value.set(half * 2, 6.4, 5);
    place(); measure();
  };
  const first = Math.min(dprMax, coarse ? 1.5 : native);
  renderer.setPixelRatio(first);
  resize();

  // ---- L-7araka: bendoul (jouj zwaya) + dawran ----
  let ax = 0, az = 0, vax = 0, vaz = 0, yaw = 0.35, spin = 0.16;
  let mx = 0, my = 0, cx = 0, cy = 0, fill = 0, energy = 0, boost = 0, flick = 0, entering = false, lit = false;
  let drag: { id: number } | null = null, lastX = 0, lastY = 0, lastT = 0, typing = false, calmEye = 1, lastCss = "", lastFace = true;
  const look: Look = { x: 0, y: 0, near: false, typing: false };
  const onMove = (e: PointerEvent) => {
    const now = performance.now(), dt = Math.max(8, now - lastT) / 1000;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY; lastT = now;
    if (drag) {
      if (drag.id !== e.pointerId) return;
      yaw += dx * 0.0085; spin = damp(spin, (dx * 0.0085) / dt, 20, dt);
      vaz += dx * 0.0042; vax += dy * 0.0030;
      return;
    }
    if (e.pointerType === "touch") return;
    mx = (e.clientX / W) * 2 - 1; my = (e.clientY / H) * 2 - 1;
    look.x = Math.max(-1, Math.min(1, (e.clientX - W / 2 - mid.x) / (panel.offsetWidth * 0.62))); look.y = Math.max(-1, Math.min(1, (e.clientY - H / 2 + mid.y) / (panel.offsetHeight * 0.6)));
    look.near = Math.abs(look.x) < 1 && Math.abs(look.y) < 1;
    // N-nsim dyal l-yed: l-curseur li kay-douz 7da l-fanous kay-dfe3o
    const k = (2 * HALF) / H, d = Math.hypot((e.clientX - W / 2) * k - rest.x, (H / 2 - e.clientY) * k - rest.y), near = Math.exp(-(d * d) / 3.2);
    if (dt < 0.1 && !typing && Math.abs((e.clientX - W / 2) - mid.x) < panel.offsetWidth * 0.6) slab.nudge(Math.max(-40, Math.min(40, dx)) * 0.0035);
    if (dt < 0.1) { vaz += Math.max(-60, Math.min(60, dx)) * 0.0022 * (0.12 + near); vax += Math.max(-60, Math.min(60, dy)) * 0.0014 * (0.1 + near); spin += Math.max(-60, Math.min(60, dx)) * 0.006 * near; }
  };
  const onDown = (e: PointerEvent) => {
    if ((e.target as Element | null)?.closest?.("form, button, a, input, [data-panel]")) return;
    drag = { id: e.pointerId }; lastX = e.clientX; lastY = e.clientY; lastT = performance.now();
    flick = Math.max(flick, 0.35);
    stage.dataset.grab = "";
  };
  const onUp = (e: PointerEvent) => { if (drag?.id === e.pointerId) { drag = null; delete stage.dataset.grab; } };
  const onFocus = (e: FocusEvent) => { poke(); typing = e.type === "focusin" && (e.target as Element)?.tagName === "INPUT"; };
  window.addEventListener("pointermove", onMove, { passive: true });
  stage.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp, { passive: true });
  window.addEventListener("pointercancel", onUp, { passive: true });
  stage.addEventListener("focusin", onFocus);
  stage.addEventListener("focusout", onFocus);

  const btn = panel.querySelector<HTMLElement>('[data-slab="button"]');
  let t = 0;
  const q = new Quaternion(), qy = new Quaternion(), qc = new Quaternion(), Y = new Vector3(0, 1, 0), tmp = new Vector3(), L = U.uL.value;
  const frame = (dt: number) => {
    if (!reduced) t += dt;
    const d = Math.min(dt, 0.05);
    // Bendoul: g / l -> ~0.45 Hz, khemda 9lila. Nsim khfif dima.
    if (!reduced) {
      vax += (-8.4 * Math.sin(ax) - 0.55 * vax + 0.075 * Math.sin(t * 0.61)) * d;
      vaz += (-8.4 * Math.sin(az) - 0.55 * vaz + 0.095 * Math.sin(t * 0.43 + 1.0)) * d;
      const lim = 1.5; vax = Math.max(-lim, Math.min(lim, vax)); vaz = Math.max(-lim, Math.min(lim, vaz));
      ax += vax * d; az += vaz * d;
      if (!drag) { spin = damp(spin, 0.16, 0.55, d); spin = Math.max(-9, Math.min(9, spin)); yaw += spin * d; }
    }
    const goal = lit ? (entering ? 2.6 : 0.62 + 0.42 * fill) : 0;
    energy = damp(energy, goal, goal > energy ? (entering ? 3.2 : 1.7) : 4, dt);
    boost = damp(boost, 0, 3.4, dt); flick = damp(flick, 0, 2.6, dt);
    const flame = 1 + 0.035 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.02 * Math.sin(t * 17.0);
    U.uE.value = Math.max(0, energy * (reduced ? 1 : flame) * (1 + boost) * (1 - flick * (0.45 + 0.4 * Math.sin(t * 46))));
    U.uTime.value = t;

    const s = U.uScale.value;
    q.setFromEuler(eu.set(ax + tilt.y * 0.10, 0, -az + tilt.x * 0.16));
    tmp.set(0, -ROPE, 0).applyQuaternion(q);
    L.set(rest.x + tmp.x, rest.y + ROPE + tmp.y, rest.z + tmp.z);
    lantern.position.copy(L);
    lantern.quaternion.copy(q).multiply(qy.setFromAxisAngle(Y, yaw));
    lantern.scale.setScalar(s);
    lantern.updateMatrix();
    U.uInv.value.setFromMatrix4(m4.makeRotationFromQuaternion(qc.copy(lantern.quaternion).invert()));

    cx = damp(cx, coarse ? tilt.x * 0.9 : mx, 2.6, dt); cy = damp(cy, coarse ? tilt.y * 0.6 : my, 2.6, dt);
    // L-user kay-kteb: l-3in kat-hda (w l-ktaba b9at nadya)
    calmEye = damp(calmEye, typing ? 0.25 : 1, 3, dt);
    const ex = cx * 0.62 * calmEye, ey = -cy * 0.34 * calmEye, k = (2 * HALF) / H;
    cam.zoom2 = damp(cam.zoom2, entering ? 0.82 : 1, 1.8, dt); cam.eye(ex, ey);
    look.typing = typing; if (coarse && tilt.on) { look.near = true; look.x = tilt.x; look.y = -tilt.y; }
    const pose = slab.update(dt, { x: ex / k, y: ey / k, d: CAM_Z / k }, mid, look);
    if (pose.css !== lastCss) { const [o, m] = pose.css.split("|"); panel.style.transformOrigin = o; panel.style.transform = m ?? ""; lastCss = pose.css; }
    if (pose.facing !== lastFace) { lastFace = pose.facing; panel.style.visibility = pose.facing ? "" : "hidden"; } // d-dher: l-ktaba ma kat-banch
    const [sx, sy] = pose.slip, raise = (e: HTMLElement, z: number) => { const m = `translate(${(sx * z).toFixed(1)}px, ${(sy * z).toFixed(1)}px)`; if (e.style.transform !== m) e.style.transform = m; };
    panel.querySelectorAll<HTMLElement>("[data-lift]").forEach((e) => raise(e, Number(e.dataset.lift)));
    if (btn) raise(btn, pose.bar);
    rays.position.copy(L); rays.quaternion.copy(cam.quaternion); rays.scale.setScalar(s * 3.6);
    cam.updateMatrixWorld();
    cam.matrixWorld.extractBasis(U.uX.value, U.uY.value, U.uZ.value);

    pass(fanMat, fan);
    renderer.getDrawingBufferSize(U.uRes.value); U.uPx.value = U.uRes.value.y * 0.030;
    renderer.render(scene, cam);
  };

  // ---- Boucle ----
  const gov = createFrameGovernor({
    maxFps: lite ? 60 : 120, dprMax, dprMin: Math.min(dprMax, 0.75), start: first, memoKey: "ltd.gov.fanous",
    setDpr: (x) => { must = true; renderer.setPixelRatio(x); }, onSlow: () => reportSlowFrames(),
  });
  let raf = 0, acc = 0, still = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const g = gov.tick(now); acc += g;
    // Hani (l-fanous kay-tlewwe7 b chwiya, bla yed): r-résolution l-kamla, 30 fps kafyin
    still = drag || entering || slab.busy || Math.hypot(vax, vaz) > 0.22 || Math.abs(spin) > 0.6 || now - Math.max(lastT, poked) < 900 ? 0 : still + g;
    const calmed = still > 0.5 && !gov.able; // jihaz 9wi: fps dyal l-écran dima
    gov.rest(calmed, now);
    // L-ktaba f tilifoun: clavier + l-3D f nefs l-we9t = lag. 30 fps kafyin.
    if (acc <= 0 || (!must && ((typing && coarse && acc < 1 / 32) || (calmed && acc < gov.pause * 0.9)))) return;
    must = false;
    const dt = Math.min(acc, 0.12); acc = 0;
    frame(dt);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const sync = () => {
    stop();
    if (document.hidden || isNourHeld()) return; // t7t s-splash: 0 GPU
    if (!lit) { lit = true; onReady(); }
    if (reduced) frame(4); // tswira tabta: kat-t-3awd ghir mli l-formulaire kay-tbeddel
    else { gov.reset(); acc = 0; raf = requestAnimationFrame(tick); }
  };
  const onResize = () => { resize(); if (reduced && lit) frame(4); };
  // L-page twalet / 9saret (compte jdid, message d l-ghalat) -> l-canvas w l-7fari kay-tbe3o
  const refit = (now = false) => { if (mount.clientWidth !== W || mount.clientHeight !== H) resize(); else place(); measure(now); };
  const ro = new ResizeObserver(() => { refit(); if (reduced && lit) frame(4); });
  ro.observe(slot); ro.observe(panel); ro.observe(mount);
  // L-bouton: hover / daghet
  const onBtn = (e: PointerEvent) => { poke(); const s = e.type; slab.button(s === "pointerenter" ? { hover: e.pointerType === "mouse" } : s === "pointerdown" ? { press: true } : s === "pointerleave" ? { hover: false, press: false } : { press: false }); };
  const BTN = ["pointerenter", "pointerleave", "pointerdown", "pointerup", "pointercancel"] as const;
  BTN.forEach((n) => btn?.addEventListener(n, onBtn));
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", sync);
  const offHold = onNourStill(sync);
  const onLost = (e: Event) => { e.preventDefault(); stop(); };
  // Three kay-3awd y-tella3 kolchi bo7do, ghir l-cookie (m-rsouma merra wa7da) khass-ha t-t-3awd
  const onRestored = () => { pass(cookieMat, cookie); sync(); };
  el.addEventListener("webglcontextlost", onLost);
  el.addEventListener("webglcontextrestored", onRestored);
  if (reduced) stage.dataset.still = "";
  frame(0); // shaders kay-t-compilaw t7t s-splash
  sync();

  return {
    setFill: (x) => { poke(); if (x > fill && !reduced) boost = Math.max(boost, 0.35); fill = x; if (reduced && lit) frame(4); },
    kick: (p) => { if (reduced) return; poke(); spin += (spin >= 0 ? 1 : -1) * p * 7; vaz += p * 0.35 * (Math.random() < 0.5 ? -1 : 1); boost = Math.max(boost, p * 0.25); },
    signal: (x) => {
      poke();
      if (x === "enter") { slab.open(); panel.dataset.gone = ""; if (!reduced) { entering = true; boost = 0.8; } return; }
      slab.shake(); if (!reduced) { flick = 1; vaz += 0.9; }
    },
    field: (i, s) => { poke(); slab.field(i, s); if (reduced && lit) frame(4); },
    flip: (swap) => { poke(); slab.flip(() => { swap(); refit(true); }); }, // swap = flushSync: l-DOM jdid deja m-9yes
    busy: (b) => { poke(); slab.button({ busy: b, press: false }); },
    dispose: () => {
      stop(); offHold(); ro.disconnect(); slab.dispose();
      BTN.forEach((n) => btn?.removeEventListener(n, onBtn));
      panel.style.transform = panel.style.transformOrigin = panel.style.visibility = ""; delete panel.dataset.gone;
      [btn, ...panel.querySelectorAll<HTMLElement>("[data-lift]")].forEach((e) => e?.style.removeProperty("transform"));
      window.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("focusin", onFocus);
      stage.removeEventListener("focusout", onFocus);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("webglcontextlost", onLost);
      el.removeEventListener("webglcontextrestored", onRestored);
      chain.dispose();
      bin.forEach((x) => x.dispose());
      renderer.dispose(); renderer.forceContextLoss();
      el.remove();
    },
  };
};
