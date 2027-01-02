// "Khizanat d-dou3a": khizana d l-3ar3ar m-n9oucha w m-zow9a (zouaq fassi), 12 dorj: kol tasnif 3ndo dorj, + l-favoris + d-deftar.
//  - Lamsa 3la dorj: kay-t-7ell (geometrie dyal bes7: jnab, 9a3, w braouat mtwiyin fih), kay-khrej mno dow, w bra kat-tla3 w kat-t-fered 9eddamek
//  - L-bra fiha n-nass kif ma howa (canvas b l-font d l-mushaf); lamsa 3liha = khlwa, lamsa 3la dorj akhor = kat-rje3 l blassta
//  - L-khcheb, z-zouaq, d-dhab w z-zellij m-rsomin b Blender (tools/dua): t-teswira kat-t-7ett 3la chkel dyal bes7 (uv = blassa), w l-kitaba d l-ma3den kat-t-kteb hna
//  - 3 x 4 f tele, 4 x 3 wla 6 x 2 f PC. Jerra = l-khizana kat-dour chwiya
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, Points, RepeatWrapping, Scene, SphereGeometry, Texture, TorusGeometry, Vector3, Vector4,
} from "three";
import { clamp, damp, ease, fontsReady, mix, paint } from "../kit";
import type { StageMake, StagePiece } from "../stage";
import { toolbox } from "../today/studio";
import { makeVeil } from "../veil";

export interface KhizanaData { labels: string[]; /** dorj m-7loul (-1: walou) */ open: number; /** n-nass d l-bra */ text: string; /** l-bra barra wla mkhebbya */ out: boolean; rtl: boolean; top: number; bottom: number }

const N = 12, CW = 1, CH = 0.70, GAP = 0.07, EDGE = 0.17, CROWN = 0.56, FOOT = 0.28, SIDE = 0.17, DEEP = 0.72, SLIDE = 0.60, LW = 2.42, LH = 1.86, PXW = 1180, PXH = Math.round((PXW * LH) / LW);

const LIGHT = /* glsl */ `
uniform vec4 uAct; uniform float uDim, uTime; uniform vec2 uHalf, uTilt; uniform sampler2D uCase; uniform vec3 uSpan;
float pool(vec3 P) { return 0.60 + 0.55 * exp(-dot(P.xy - vec2(-0.3, 0.7), P.xy - vec2(-0.3, 0.7)) * 0.16); }
/** c = lon m-rsom b Blender (dow w dell fih). Hna ghir l-bo93a, l-fanous d d-dorj, w lem3a d d-dhab li kat-mchi m3a l-camera */
vec3 lit(vec3 c, vec3 P, vec3 N) { vec3 a = c * c; float gold = smoothstep(0.16, 0.42, c.r - c.b) * smoothstep(0.45, 0.75, c.r) * smoothstep(0.40, 0.60, c.g / max(c.r, 0.01)); vec3 V = normalize(cameraPosition - P); float sw = dot(P.xy, vec2(0.38, 0.92)) * 1.3 + V.x * 6.0 + uTilt.x * 1.2; sw = pow(0.5 + 0.5 * cos(sw), 14.0);
  vec3 o = a * pool(P) * 1.10 + a * gold * sw * 0.75; o *= uDim; vec3 G = vec3(uAct.xy + vec2(0.0, 0.30), 0.42) - P; float r2 = dot(G, G); return o + a * vec3(1.0, 0.68, 0.30) * uAct.w * (0.20 + 0.80 * max(dot(N, G / sqrt(r2)), 0.0)) * 1.1 / (0.10 + r2); }
vec4 out_(vec3 c) { return vec4(sqrt(1.0 - exp(-c * 1.06)), 1.0); }
/** L-wjeh d l-khizana (uSpan: 3erd l-wjeh, toul, 7ch7al mn t-teswira l l-wjeh), w j-jenb */
vec3 face(vec2 p) { return texture2D(uCase, vec2((p.x / uSpan.x + 0.5) * uSpan.z, (p.y - ${((CROWN - FOOT) / 2).toFixed(3)}) / uSpan.y + 0.5)).rgb; }
vec3 flank(float z, float y) { return texture2D(uCase, vec2(uSpan.z + (1.0 - uSpan.z) * clamp(0.5 + (-z - ${(DEEP / 2 - 0.07).toFixed(3)}) / ${(DEEP + 0.3).toFixed(3)}, 0.01, 0.99), (y - ${((CROWN - FOOT) / 2).toFixed(3)}) / uSpan.y + 0.5)).rgb; }
/** Khcheb sada (l-loh d j-jenb): p.x 3erd, p.y toul */
vec3 plank(vec2 p) { return flank(-0.24 - abs(fract(p.x * 1.4) - 0.5) * 0.6, (abs(fract(p.y * 0.35) - 0.5) - 0.25) * uHalf.y * 1.5); }
/** Dell d d-dorj l-m7loul 3la li t7to */
float under(vec2 p) { vec2 q = p - uAct.xy - vec2(0.05, -${(CH * 0.62).toFixed(3)}); return 1.0 - 0.62 * uAct.z * smoothstep(0.62, 0.40, abs(q.x)) * smoothstep(0.42, 0.0, abs(q.y)) * step(p.y, uAct.y - ${(CH * 0.42).toFixed(3)}); }`;

const DV = /* glsl */ `attribute vec4 aI; attribute float aS; attribute vec3 aN; varying vec3 vP, vN, vL; flat varying vec2 vI; varying float vS; void main() { vec3 p = position; p.z += aI.w * ${SLIDE.toFixed(3)}; p.xy += aI.xy; vL = position; vI = vec2(aI.z, aI.w); vS = aS; vP = p; vN = aN; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const DF = LIGHT + /* glsl */ `
varying vec3 vP, vN, vL; flat varying vec2 vI; varying float vS; uniform sampler2D uLabels, uDorj;
vec3 front(vec2 p) { return texture2D(uDorj, vec2((mod(vI.x, 4.0) + clamp(p.x / ${CW.toFixed(2)} + 0.5, 0.004, 0.996)) / 4.0, 1.0 - (floor(vI.x / 4.0) + clamp(0.5 - p.y / ${CH.toFixed(3)}, 0.006, 0.994)) / 3.0)).rgb; }
float inkAt(vec2 p) { vec2 uv = (p - vec2(0.0, -0.225)) / vec2(0.762, 0.146) + 0.5; vec2 cell = vec2(mod(vI.x, 3.0), floor(vI.x / 3.0)); return uv.y > 0.0 && uv.y < 1.0 && uv.x > 0.0 && uv.x < 1.0 ? texture2D(uLabels, vec2((cell.x + uv.x) / 3.0, 1.0 - (cell.y + 1.0 - uv.y) / 4.0)).a : 0.0; }
void main() {
  vec3 N = normalize(vN), c; float part = floor(vS + 0.5), on = vI.y;
  if (part < 0.5) { vec2 p = vL.xy; c = front(p); float ink = inkAt(p), lip = inkAt(p + vec2(-0.0022, 0.0026)); c = mix(c, min(c * 1.25 + 0.10, 1.0), lip * (1.0 - ink) * 0.7); c = mix(c, vec3(0.17, 0.075, 0.02), ink * 0.94); c = lit(c, vP, N) * mix(under(vP.xy), 1.0, on); }
  else if (part < 2.5) { c = plank(vL.zx + vL.y) * (part > 1.5 ? 0.9 : 1.0); float d = clamp(-vL.z / ${DEEP.toFixed(2)}, 0.0, 1.0); vec3 a = c * c; c = lit(c, vP, N) * mix(0.9, 0.22, d * (1.0 - on * 0.5)) * (0.55 + 0.45 * abs(N.z)) + a * vec3(1.0, 0.62, 0.26) * uAct.w * 0.8 * (part > 1.5 ? 1.0 : 0.25); }
  else if (part < 3.5) { float s = 0.5 + 0.5 * sin(vL.y * 90.0); c = mix(vec3(0.86, 0.74, 0.50), vec3(0.96, 0.88, 0.68), s * 0.4 + 0.4) * (0.62 + 0.38 * max(dot(N, normalize(vec3(-0.5, 0.6, 0.7))), 0.0)); c = lit(c, vP, N); }
  else if (part < 4.5) c = lit(vec3(0.05, 0.36, 0.24) * (0.6 + 0.6 * max(dot(N, normalize(vec3(-0.5, 0.6, 0.7))), 0.0)), vP, N);
  else c = lit(front(vL.xy), vP, N);
  gl_FragColor = out_(c); }`;

const BV = `varying vec3 vP, vN, vL; void main() { vL = position; vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
/** Jism l-khizana: l-chkel (public/dua/khizana*.bin) w t-teswira dyalo */
const BF = LIGHT + /* glsl */ `varying vec3 vP, vN, vL; void main() { vec3 N = normalize(vN), c; if (abs(N.x) > 0.72) c = flank(vP.z, vP.y) * (N.x < 0.0 ? 0.95 : 0.80); else c = face(vP.xy) * (N.y > 0.8 ? 0.85 : N.y < -0.8 ? 0.55 : 1.0); gl_FragColor = out_(lit(c, vP, N) * under(vP.xy)); }`;
/** Dakhel d l-khizana mli kay-t-7ell dorj */
const HOLE = LIGHT + /* glsl */ `varying vec3 vP, vN, vL; void main() { vec2 f = vP.xy - uAct.xy; float mine = smoothstep(0.62, 0.40, abs(f.x)) * smoothstep(0.50, 0.30, abs(f.y)); gl_FragColor = out_((vec3(0.010, 0.005, 0.002) + vec3(0.62, 0.26, 0.07) * mine * uAct.w * 0.16 * smoothstep(-0.38, 0.35, f.y)) * uDim); }`;

const WALL = LIGHT + /* glsl */ `varying vec3 vP, vN, vL; uniform sampler2D uZellij; void main() { vec2 p = vP.xy; float h = p.y + uHalf.y + ${FOOT.toFixed(2)}, n = vnoise(p * 2.1) * 0.5 + vnoise(p * 6.0) * 0.3 + vnoise(p * 19.0) * 0.2; vec3 c = mix(vec3(0.010, 0.080, 0.056), vec3(0.024, 0.150, 0.104), n);
  vec4 z = zellige(p * 2.4); c = mix(c, c * 1.35 + vec3(0.02, 0.014, 0.004), smoothstep(0.03, 0.012, z.x) * 0.45); vec3 t = texture2D(uZellij, vec2(p.x, h) * 0.72).rgb; float px = fwidth(h); c = mix(c, t * t * 0.85, smoothstep(1.44 + px, 1.44, h)); float band = smoothstep(0.055, 0.050, abs(h - 1.49)); c = mix(c, vec3(0.50, 0.30, 0.09) * (0.55 + 0.6 * smoothstep(0.04, -0.03, abs(h - 1.505))), band);
  float l = exp(-dot((p - vec2(-0.2, 1.3)) * vec2(0.34, 0.50), (p - vec2(-0.2, 1.3)) * vec2(0.34, 0.50))) * 1.55; vec2 q = abs(p - vec2(0.16, -0.06)) - uHalf - vec2(0.05, 0.24); float sh = smoothstep(0.55, -0.12, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
  c *= (0.20 + l * vec3(1.0, 0.92, 0.70)) * (1.0 - 0.72 * sh) * mix(0.75, 1.0, uDim); c += vec3(1.0, 0.60, 0.22) * 0.05 * uAct.w * exp(-dot(p - uAct.xy, p - uAct.xy) * 0.4); gl_FragColor = out_(c * 0.62); }`;
const FLOOR = LIGHT + /* glsl */ `varying vec3 vP, vN, vL; uniform sampler2D uZellij; void main() { vec2 p = vP.xz; vec3 t = texture2D(uZellij, p * 0.60).rgb, c = t * t; float sh = smoothstep(uHalf.x + 0.5, uHalf.x - 0.1, abs(p.x)) * smoothstep(1.1, -0.1, p.y); vec3 V = normalize(cameraPosition - vP); float fr = pow(1.0 - V.y, 3.0), wet = smoothstep(0.10, 0.45, max(t.g, t.r));
  c = c * (0.30 + 0.62 * exp(-dot(p, p) * 0.10)) * (1.0 - 0.66 * sh) * mix(0.7, 1.0, uDim); vec2 m = vec2(p.x, -uHalf.y - ${FOOT.toFixed(2)} + p.y * 0.62); vec3 f = abs(p.x) < uHalf.x + 0.10 ? face(m) : vec3(0.0); c += f * f * fr * 0.55 * smoothstep(1.25, 0.0, p.y) * (0.35 + 0.65 * wet) * uDim; c += vec3(1.0, 0.85, 0.55) * 0.10 * wet * fr * exp(-pow(p.x + 0.9, 2.0) * 0.9); c += vec3(1.0, 0.62, 0.25) * uAct.w * 0.05 * exp(-pow(p.x - uAct.x, 2.0) * 1.4 - p.y * p.y * 0.6); gl_FragColor = out_(c); }`;

/** L-bra: kat-t-fered mn west l l-atraf, w l-atraf mtwiyin */
const LV = /* glsl */ `uniform float uP; varying vec2 vUv; varying vec3 vP, vN; varying float vR; void main() { vUv = uv; float half_ = ${(LH / 2).toFixed(3)} * mix(0.10, 1.0, uP), y = position.y / ${(LH / 2).toFixed(3)}, s = sign(y), a = abs(y) * ${(LH / 2).toFixed(3)}; float R = 0.060 + 0.035 * (1.0 - uP); vec3 p = vec3(position.x, 0.0, 0.0), n = vec3(0.0, 0.0, 1.0); vR = 0.0; float flat_ = half_ - 0.05;
  if (a < flat_) { p.y = s * a; p.z = 0.05 * cos(position.x * 1.1) + 0.02 * sin(a * 3.0); } else { float t = (a - flat_) / R; t = min(t, 6.6 + 0.0); float rr = R * (1.0 - 0.035 * t); p.y = s * (flat_ + rr * sin(t)); p.z = 0.05 * cos(position.x * 1.1) + 0.02 * sin(flat_ * 3.0) + rr * (1.0 - cos(t)); n = vec3(0.0, -s * sin(t), cos(t)); vR = min(t, 1.0); }
  vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`;
const LF = /* glsl */ `varying vec2 vUv; varying vec3 vP, vN; varying float vR; uniform sampler2D uText; uniform float uP, uTime; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); bool back = !gl_FrontFacing; if (dot(N, V) < 0.0) N = -N; vec4 t = texture2D(uText, vUv); float f = vnoise(vUv * vec2(320.0, 90.0)) * 0.05 + vnoise(vUv * 7.0) * 0.07; vec3 c = mix(vec3(0.90, 0.80, 0.56), vec3(0.965, 0.905, 0.735), 0.62 + f); vec2 e = min(vUv, 1.0 - vUv); c *= 1.0 - 0.22 * smoothstep(0.09, 0.0, min(e.x, e.y)); if (!back) c = mix(c, t.rgb / max(t.a, 0.001), t.a); else c *= 0.8;
  vec3 L = normalize(vec3(-0.5, 0.75, 0.85)); float l = 0.42 + 0.62 * max(dot(N, L), 0.0); c = pow(c, vec3(1.45, 1.5, 1.75)) * l * 1.42; c += vec3(1.0, 0.85, 0.55) * 0.05 * pow(max(0.0, 1.0 - abs(vUv.x * 0.8 + vUv.y * 0.6 - mod(uTime * 0.16, 3.0)) * 7.0), 2.0) * (1.0 - vR); gl_FragColor = vec4(1.0 - exp(-c * 1.9), 1.0) * smoothstep(0.0, 0.10, uP); }`;

/** N-nass 3la 9ed l-bra: akbar khatt li kay-dkhel, bla ma y-tbeddel 7ta 7erf */
const write = (c: CanvasRenderingContext2D, text: string) => {
  const W = PXW, H = PXH; c.clearRect(0, 0, W, H); const gold = "#a87420";
  c.strokeStyle = gold; c.lineWidth = 5; c.strokeRect(46, 92, W - 92, H - 184); c.lineWidth = 2; c.strokeRect(58, 104, W - 116, H - 208);
  c.fillStyle = "#0e5a40"; for (const [x, y] of [[52, 98], [W - 52, 98], [52, H - 98], [W - 52, H - 98]]) { c.save(); c.translate(x, y); for (let k = 0; k < 2; k++) { c.rotate((Math.PI / 4) * k); c.fillRect(-15, -15, 30, 30); } c.fillStyle = "#e0b45a"; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); c.restore(); }
  c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#2b1c06"; const words = text.split(" "), maxW = W - 190, maxH = H - 270;
  for (let px = 104; px >= 26; px -= 3) { c.font = `${px}px "Amiri Quran", "Amiri", serif`; const lines: string[] = []; let l = ""; for (const w of words) { const n = l ? `${l} ${w}` : w; if (l && c.measureText(n).width > maxW) { lines.push(l); l = w; } else l = n; } if (l) lines.push(l);
    const lh = px * 2.0; if ((lines.length * lh > maxH || lines.some((x) => c.measureText(x).width > maxW)) && px > 29) continue; const y0 = H / 2 - (lines.length * lh) / 2 + lh * 0.62; lines.forEach((x, i) => c.fillText(x, W / 2, y0 + i * lh)); break; }
};

type Case = { pic: HTMLImageElement; bin: ArrayBuffer };
export interface DuaPics { dorj: HTMLImageElement; zellij: HTMLImageElement; khizana: (cols: number) => Promise<Case> }
const photo = (n: string) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(n)); im.src = `/dua/${n}.webp`; });
const grab = async (n: string) => { const f = await fetch(`/dua/${n}.bin`); if (!f.ok) throw new Error(n); return f.arrayBuffer(); };
export const loadKhizana = async () => {
  const kept = new Map<number, Promise<Case>>(), khizana = (n: number) => { let k = kept.get(n); if (!k) { k = Promise.all([photo(`khizana${n}`), grab(`khizana${n}`)]).then(([pic, bin]) => ({ pic, bin })); k.catch(() => kept.delete(n)); kept.set(n, k); } return k; };
  if (window.innerWidth < 640) void khizana(3).catch(() => undefined); const [dorj, zellij] = await Promise.all([photo("dorj"), photo("zellij")]); return makeKhizana({ dorj, zellij, khizana });
};
/** .bin: 3adad r-rous, 3adad l-index, blassa (Int16 / 6000), normale (Int8), index (Uint16) */
const shape = (b: ArrayBuffer) => { const [n, m] = new Uint32Array(b, 0, 2), P = new Int16Array(b, 8, n * 3), o = Math.ceil((8 + n * 6) / 4) * 4, g = new BufferGeometry(), f = new Float32Array(n * 3); for (let i = 0; i < f.length; i++) f[i] = P[i] / 6000; g.setAttribute("position", new BufferAttribute(f, 3)); g.setAttribute("normal", new BufferAttribute(new Int8Array(b, o, n * 4), 4, true)); g.setIndex(new BufferAttribute(new Uint16Array(b, o + n * 4, m), 1)); return g; };

export const makeKhizana = (pics: DuaPics): StageMake<KhizanaData> => (env): StagePiece<KhizanaData> => {
  const T = toolbox(env), scene = new Scene(), cam = new PerspectiveCamera(30, 1, 0.1, 60), act = new Vector4(0, 0, 0, 0), half = { x: 2, y: 2 }, tilt = { x: 0, y: 0 }, span = new Vector3(4, 4, 0.8);
  const pic = (im: HTMLImageElement, tile = false) => { const t = new Texture(im); t.minFilter = LinearMipmapLinearFilter; t.anisotropy = tile ? 8 : 4; if (tile) t.wrapS = t.wrapT = RepeatWrapping; t.needsUpdate = true; return t; };
  const labels = T.keep(paint(1536, 512, () => {}, 8)), letter = T.keep(paint(PXW, PXH, () => {}, 8));
  const u = { uAct: { value: act }, uDim: { value: 1 }, uHalf: { value: half }, uTilt: { value: tilt }, uSpan: { value: span }, uCase: { value: null as Texture | null }, uDorj: { value: T.keep(pic(pics.dorj)) }, uZellij: { value: T.keep(pic(pics.zellij, true)) }, uLabels: { value: labels }, uText: { value: letter }, uP: { value: 0 } };
  const mesh = (g: BufferGeometry, m: ReturnType<typeof T.mat>, order = 0) => { const x = new Mesh(T.keep(g), m); x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
  const wall = mesh(new PlaneGeometry(30, 16), T.mat(WALL, u, { vert: BV })); wall.position.z = -DEEP - 0.06; const ground = mesh(new PlaneGeometry(30, 9), T.mat(FLOOR, u, { vert: BV })); ground.rotation.x = -Math.PI / 2;
  const body = mesh(new BufferGeometry(), T.mat(BF, u, { vert: BV })), hole = mesh(new PlaneGeometry(1, 1), T.mat(HOLE, u, { vert: BV })); hole.position.z = -0.075; body.visible = false;
  let has = 0, wants = 0, dead = false;
  const dress = (n: number) => { if (n === wants) return; wants = n; void pics.khizana(n).then((k) => { if (dead || wants !== n) return; has = n; body.geometry.dispose(); body.geometry = shape(k.bin); u.uCase.value?.dispose(); u.uCase.value = pic(k.pic); body.visible = true; env.wake(1); }).catch(() => { if (wants === n) wants = 0; }); };

  // ---- Dorj: wjeh + 3 jnab + 9a3 + braouat + 7al9a (rasma wa7da l 12) ----
  const G = T.keep(new InstancedBufferGeometry()), P: number[] = [], NN: number[] = [], S: number[] = [], I: number[] = [];
  const put = (g: BufferGeometry, s: number) => { const p = g.attributes.position, n = g.attributes.normal, o = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); NN.push(n.getX(i), n.getY(i), n.getZ(i)); S.push(s); } const ix = g.index!; for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + o); g.dispose(); };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, s: number) => put(new BoxGeometry(w, h, d).translate(x, y, z), s);
  // L-wjeh: ito mne9ouch (nefs l-profil d tools/dua), w l-loh dakhel chwiya
  const FP = [[0, 0], [0, 0.030], [0.006, 0.038], [0.030, 0.041], [0.035, 0.035], [0.046, 0.035], [0.052, 0.044], [0.064, 0.050], [0.078, 0.046], [0.086, 0.034], [0.095, 0.016]], fp: number[] = [], fi: number[] = [], fn: number[] = [];
  const quad = (a: number[][]) => { const o = fp.length / 3, A = new Vector3(...(a[0] as [number, number, number])), n = new Vector3(...(a[1] as [number, number, number])).sub(A).cross(new Vector3(...(a[3] as [number, number, number])).sub(A)).normalize(); for (const v of a) { fp.push(...v); fn.push(n.x, n.y, n.z); } fi.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const corner = (d: number, z: number) => [[-CW / 2 + d, -CH / 2 + d, z], [CW / 2 - d, -CH / 2 + d, z], [CW / 2 - d, CH / 2 - d, z], [-CW / 2 + d, CH / 2 - d, z]];
  for (let i = 0; i + 1 < FP.length; i++) { const a = corner(FP[i][0], FP[i][1]), b = corner(FP[i + 1][0], FP[i + 1][1]); for (let k = 0; k < 4; k++) quad([a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]]); } quad(corner(0.095, 0.016));
  const fg = new BufferGeometry(); fg.setAttribute("position", new BufferAttribute(new Float32Array(fp), 3)); fg.setAttribute("normal", new BufferAttribute(new Float32Array(fn), 3)); fg.setIndex(fi); put(fg, 0); box(CW - 0.01, CH - 0.01, 0.012, 0, 0, 0.004, 1);
  const bw = CW - 0.08, bh = CH * 0.72, by = -CH / 2 + bh / 2 + 0.03; box(0.03, bh, DEEP, -bw / 2, by, -DEEP / 2, 1); box(0.03, bh, DEEP, bw / 2, by, -DEEP / 2, 1); box(bw, 0.02, DEEP, 0, by - bh / 2, -DEEP / 2, 2); box(bw, bh, 0.02, 0, by, -DEEP, 2);
  for (let i = 0; i < 8; i++) { const x = -0.38 + (i % 4) * 0.25 + (i > 3 ? 0.09 : 0), z = -0.15 - (i > 3 ? 0.22 : 0) - 0.03 * (i % 2), t = ((i * 37) % 7) / 7 - 0.5, y = by + 0.05 + ((i * 13) % 5) * 0.012; put(new CylinderGeometry(0.062, 0.062, bh * 0.98, env.lite ? 9 : 14, 1).rotateZ(t * 0.22).translate(x, y, z), 3); put(new CylinderGeometry(0.0665, 0.0665, 0.045, env.lite ? 9 : 14, 1, true).rotateZ(t * 0.22).translate(x - t * 0.02, y + 0.10, z), 4); }
  put(new SphereGeometry(0.026, 14, 10).translate(0, 0.120, 0.080), 5); put(new TorusGeometry(0.066, 0.0104, 10, env.lite ? 26 : 40).rotateX(-0.20).translate(0, 0.055, 0.074), 5);
  G.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); G.setAttribute("aN", new BufferAttribute(new Float32Array(NN), 3)); G.setAttribute("aS", new BufferAttribute(new Float32Array(S), 1)); G.setIndex(I); G.instanceCount = N;
  const inst = new Float32Array(N * 4), aI = new InstancedBufferAttribute(inst, 4); aI.setUsage(DynamicDrawUsage); G.setAttribute("aI", aI); const drawers = new Mesh(G, T.mat(DF, u, { vert: DV })); drawers.frustumCulled = false; scene.add(drawers);

  const bra = mesh(new PlaneGeometry(LW, LH, 14, env.lite ? 70 : 120), T.mat(LF, u, { vert: LV, ...T.two, ...T.soft, depthWrite: true }), 5);
  // Dow tale3 mn d-dorj + ghobra
  const DUST = env.lite ? 40 : 80, dp = new Float32Array(DUST * 3); for (let i = 0; i < DUST * 3; i++) dp[i] = Math.random(); const dg = T.keep(new BufferGeometry()); dg.setAttribute("position", new BufferAttribute(dp, 3)); const du = { uPx: { value: 1 }, uAct: u.uAct };
  const dust = new Points(dg, T.mat(`varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.78, 0.40) * exp(-d * d * 3.5) * smoothstep(1.0, 0.6, d) * vA, 0.0); }`, du, { ...T.soft, depthTest: false, vert: `uniform float uTime, uPx; uniform vec4 uAct; varying float vA; void main() { float k = fract(position.y + uTime * (0.07 + 0.08 * position.x)); vec3 p = vec3(uAct.x + (position.x - 0.5) * (0.9 + k * 1.3) + 0.06 * sin(uTime + position.z * 20.0), uAct.y + 0.15 + k * 1.7, 0.15 + position.z * 0.7); vec4 v = viewMatrix * vec4(p, 1.0); vA = uAct.w * sin(k * 3.1416) * 0.9; gl_Position = projectionMatrix * v; gl_PointSize = uPx * (0.5 + position.x) / -v.z; }` })); dust.frustumCulled = false; dust.renderOrder = 9; scene.add(dust);
  const veil = T.keep(makeVeil(0.14)); scene.add(veil.mesh);

  let D: KhizanaData | null = null, W = 1, H = 1, cols = 3, tag = "", baked = "", from = -1, l = 0, yaw = 0, ready = false, first = true, scale = 1, fill = 0; const open = new Float32Array(N), pos = Array.from({ length: N }, () => ({ x: 0, y: 0 })), A = new Vector3(), B = new Vector3(), DIST = 8.6;
  void fontsReady([['60px "Amiri Quran"', "رَبَّنَا"], ['700 40px "Aref Ruqaa"', "الكل Aa"]]).then(() => { ready = true; tag = ""; if (D) draw(D); env.wake(1); });
  const ctx = (t: CanvasTexture) => (t.image as HTMLCanvasElement).getContext("2d")!;
  const draw = (d: KhizanaData) => { const k = d.labels.join("|"); if (k === tag) return; tag = k; const c = ctx(labels); c.clearRect(0, 0, 1536, 512); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#000"; d.labels.slice(0, N).forEach((s, i) => { let px = d.rtl ? 90 : 68; do { c.font = `700 ${px}px "Aref Ruqaa", "Amiri", serif`; px -= 2; } while (c.measureText(s).width > 480 && px > 30); c.fillText(s, (i % 3) * 512 + 256, Math.floor(i / 3) * 128 + (d.rtl ? 58 : 66)); }); labels.needsUpdate = true; };
  const room = () => Math.max(180, H - (D?.top ?? 0) - (D?.bottom ?? 0));
  const lay = () => {
    const r = W / room(); cols = r > 2.35 ? 6 : r > 1.25 ? 4 : 3; const rows = N / cols; half.x = (cols * (CW + GAP) + GAP) / 2 + EDGE - GAP / 2; half.y = (rows * (CH + GAP) + GAP) / 2 + EDGE - GAP / 2;
    for (let i = 0; i < N; i++) { const c = i % cols, q = D?.rtl ? cols - 1 - c : c; pos[i].x = (q - (cols - 1) / 2) * (CW + GAP); pos[i].y = ((rows - 1) / 2 - Math.floor(i / cols)) * (CH + GAP); }
    const Wf = 2 * (half.x + SIDE); span.set(Wf, 2 * half.y + CROWN + FOOT, Wf / (Wf + DEEP + 0.30)); hole.scale.set(half.x * 2 - 0.2, half.y * 2 - 0.2, 1); ground.position.set(0, -half.y - FOOT, 1.6); dress(cols);
    // L-khizana kamla f l-blassa l-khawya (bin l-3onwan w d-dekka)
    const tall = half.y * 2 + CROWN + FOOT + 0.10, wide = half.x * 2 + 0.34, px = Math.min(room() / tall, (W * 0.965) / wide, 260), t = H / px / 2 / DIST; cam.fov = (Math.atan(t) * 360) / Math.PI; cam.aspect = W / H; cam.setViewOffset(W, H, 0, Math.round(H / 2 - ((D?.top ?? 0) + room() / 2) - (px * (CROWN - FOOT)) / 2), W, H); cam.updateProjectionMatrix(); fill = room() / px; scale = Math.min(1.16, (W / px) * 0.93 / LW / (DIST / (DIST - 1.9)), (fill * 0.97) / LH / (DIST / (DIST - 1.9)));
  };
  return {
    scene, cam, get still() { return !bra.visible && (!D || D.open < 0); }, // kolchi msdoud: 0 khdma
    set: (d) => { D = d; if (ready) draw(d); if (first) { first = false; if (d.open >= 0) from = d.open; } lay(); env.wake(2); },
    size: (w, h) => { W = w; H = h; du.uPx.value = h * 0.05 * Math.min(2, window.devicePixelRatio || 1); lay(); },
    pick: (x, y) => {
      if (!D) return null; if (l > 0.6) { const p = bra.position.clone().project(cam), a = new Vector3((LW / 2) * scale, (LH / 2) * scale, 0).add(bra.position).project(cam); if (Math.abs(x - p.x) < Math.abs(a.x - p.x) && Math.abs(y - p.y) < Math.abs(a.y - p.y)) return ["bra", 0]; }
      const o = cam.position, q = new Vector3(x, y, 0.5).unproject(cam).sub(o).normalize(); let hit: [string, number] | null = null, z = 9; for (let i = 0; i < N; i++) { const pz = 0.05 + open[i] * SLIDE, t = (pz - o.z) / q.z, px = o.x + q.x * t, py = o.y + q.y * t; if (Math.abs(px - pos[i].x) < CW / 2 && Math.abs(py - pos[i].y) < CH / 2 && t < z + (hit ? 0 : 99)) { hit = ["dorj", i]; z = t; } } return hit;
    },
    frame: (dt, t, hand) => {
      if (!D) return false; T.time.value = t; tilt.x = hand.lookX; tilt.y = hand.lookY; let moving = false; drawers.visible = hole.visible = has > 0;
      // L-bra: l-9dima kat-rje3 l dorjha 9bel ma t-khrej jdida
      const same = baked === D.text && from === D.open, want = D.out && D.open >= 0 && ready && same && open[D.open] > 0.55 ? 1 : 0; if (Math.abs(l - want) > 0.001) { l = want ? Math.min(1, l + dt / 1.15) : Math.max(0, l - dt / 0.55); moving = true; }
      if (!same && l <= 0.02 && ready) { from = D.open; if (baked !== D.text) { baked = D.text; const c = ctx(letter); write(c, baked); letter.needsUpdate = true; } moving = true; }
      for (let i = 0; i < N; i++) { const g = i === D.open || (i === from && l > 0.05) ? 1 : 0; if (Math.abs(open[i] - g) > 0.0015) { open[i] = damp(open[i], g, g ? 5.2 : 6.5, dt); moving = true; } else open[i] = g; inst.set([pos[i].x, pos[i].y, i, open[i]], i * 4); } aI.needsUpdate = true;
      const f = Math.max(0, from), o = open[f]; act.set(pos[f].x, pos[f].y, o, o * (0.9 + 0.1 * Math.sin(t * 2.1) + 0.05 * Math.sin(t * 5.3)));
      const p = ease(l); u.uP.value = ease(clamp((l - 0.35) / 0.65)); u.uDim.value = mix(1, 0.50, p); bra.visible = l > 0.001; A.set(pos[f].x, pos[f].y + 0.15, SLIDE * 0.55); B.set(0, Math.sin(t * 0.8) * 0.018, 1.9); bra.position.lerpVectors(A, B, p); bra.position.y += Math.sin(p * Math.PI) * 0.55; bra.scale.setScalar(scale * mix(0.34, 1, p)); bra.rotation.set((1 - p) * -0.5 - hand.lookY * 0.03 + 0.02 * Math.sin(t * 0.7), (1 - p) * 0.8 + hand.lookX * 0.06 + yaw * 0.5, (1 - p) * -0.35 + 0.008 * Math.sin(t * 0.9));
      const g = hand.down ? clamp(hand.pull / Math.max(200, W * 0.6), -1, 1) * 0.42 : 0; if (Math.abs(yaw - g) > 0.001) { yaw = damp(yaw, g, hand.down ? 12 : 3.5, dt); moving = true; }
      const a = -yaw - hand.lookX * 0.045, e = 0.25 + hand.lookY * 0.02; cam.position.set(Math.sin(a) * DIST, Math.sin(e) * DIST, Math.cos(a) * Math.cos(e) * DIST); cam.lookAt(0, 0, 0); return moving;
    },
    restore: () => { for (const x of [labels, letter, u.uDorj.value, u.uZellij.value, u.uCase.value]) if (x) x.needsUpdate = true; },
    dispose: () => { dead = true; body.geometry.dispose(); u.uCase.value?.dispose(); T.empty(); },
  };
};
