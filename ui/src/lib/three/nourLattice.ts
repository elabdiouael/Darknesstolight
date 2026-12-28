// "Jidar n-Nour" — background dyal l-app kamla (PC + tilifoun): chebbak zellige (najma d 8 + salib) f dlam, w morah d-dow.
// L-chebbak 7ay: fin ma daz l-curseur / s-sba3, CH-CHKEL dyalo kay-tbeddel, w kay-rje3 l blasto b chwiya.
//
//  - Toub (nourField): l-7it kay-t-jebbed w kay-t-mewwej t7t l-yed (membrane b ressorts), w l-click kay-dir mouja 7a9i9iya
//  - Trousse (nourField): kol najma "gear" kat-dour m3a jarat-ha, kat-tfte7 w kat-kherrej werda dyal d-dhab mn l-west
//  - GHIR l-blassa li kat-t9as kat-t7errek: l-ba9i d l-7it wa9ef. D-dow kay-khelli atar morah (~1 s).
//  - Kol lamsa b lon: zjaj m3echche9 (sma, fayrouz, lilas, werdi, mechmach, 3assal). L-lon kay-t-khtar bo7do (bla 3awda), w jerra
//    twila kat-khelli morah bezzaf d l-alwan. L-khyout kay-b9aw d dhab.
//  - Mn d-dolomat l n-nour: scroll = ch-chems kat-tla3 mor l-chebbak, w l-moubba3at kay-t7ellou b chwiya
//  - Tilifoun: s-sba3 kay-7errek l-7it 7ta f west s-scroll (touch events)
//  - F r-ra7a jouj alwan ghir: lkhder dyal l-mushaf w d-dhab. S-sa3a kat-beddel ghir d-dfa dyal d-dhab
//
// Khfif: WebGL brut (bla three.js). Kol 7aja li hiya "l moubba3 kaml" (ch7al m-7loul, ch7al dayer) kat-t7seb f l-CPU merra
// l kol moubba3 (~100) machi f kol pixel (millions) -> texture sghira 32x32. S-sma f 1/4 résolution.
// PC: ghir l-manti9a li 7dya l-curseur kat-t-rsem f kol frame, l-ba9i dyal l-7it 15-20 fps (7arakto bti2a, ma kay-banch).
// FPS: fps dyal l-écran mli kat-t7errek, 30 fps mli kolchi hani, résolution adaptative (governor) + budget dyal pixels,
// 0 khdma f l-mushaf (still) / t7t l-overlays (hold) / onglet mkhbi.
import { consumeWarp, getNourMood, isNourCovered, isNourHeld, onNourStill, setNourWall } from "./nourMood";
import { createFrameGovernor, fullDpr } from "./frameGovernor";
import { nap } from "./nap";
import { Hand, TILES, createNourField } from "./nourField";
import { reportSlowFrames } from "@/lib/perf";
import { tilt } from "@/lib/motion/tilt";

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

/* ---------- Bake: 4 champs tileables (R: s7ab, G: lon, B: tafasil, A: chou3a3) ---------- */
const BAKE = `
precision highp float;
varying vec2 vUv;
float hash(vec2 p, float per) { p = mod(p, per); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float vnoise(vec2 x, float per) {
  vec2 i = floor(x), f = fract(x);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i, per), b = hash(i + vec2(1.0, 0.0), per), c = hash(i + vec2(0.0, 1.0), per), d = hash(i + vec2(1.0, 1.0), per);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 x, float per) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * vnoise(x, per); x *= 2.0; per *= 2.0; a *= 0.5; }
  return v;
}
void main() {
  float P = 6.0;
  vec2 x = vUv * P;
  vec2 q = vec2(fbm(x, P), fbm(x + vec2(5.2, 1.3), P));
  vec2 r = vec2(fbm(x + 3.0 * q + vec2(1.7, 9.2), P), fbm(x + 3.0 * q + vec2(8.3, 2.8), P));
  gl_FragColor = vec4(fbm(x + 3.2 * r, P), r.x, fbm(x * 2.0 + r, P * 2.0), fbm(vec2(vUv.x * 24.0, vUv.y * 3.0), 24.0));
}`;

/* ---------- S-sma li mor l-chebbak (kol frame, 1/4 résolution): na3ma, ma kat-7tajch pixel b pixel ----------
   Kat-t-khzen b sqrt (rouge/vert/bleu 8 bits) bach l-alwan l-ghamqa ma y-diroch "banding". */
const SKY_MAX = "3.0";
const SKY = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes, uPar;
uniform float uTime, uScroll, uDawn;
uniform vec3 uKey;
uniform sampler2D uTex;
void main() {
  float asp = uRes.x / uRes.y;
  vec2 n = (vUv - 0.5) * vec2(asp, 1.0);                 // y: -0.5 .. 0.5
  vec4 N = texture2D(uTex, n * 0.5 + vec2(uTime * 0.004, -uScroll * 0.00005) - uPar * 0.00008);
  vec4 M = texture2D(uTex, n * 1.15 + vec2(0.37 - uTime * 0.006, 0.11 - uScroll * 0.0001) - uPar * 0.00016);
  float dens = smoothstep(0.34, 0.82, N.r) * (0.45 + 0.55 * M.b);
  vec3 sky = mix(vec3(0.004, 0.046, 0.031), vec3(0.003, 0.030, 0.022), n.y + 0.5);
  sky += mix(vec3(0.006, 0.120, 0.078), vec3(0.030, 0.205, 0.122), smoothstep(0.32, 0.68, N.g)) * dens * 0.62;

  // Ch-chems / l-9mar: t7t l-ofo9 f l-bdya, kay-tla3 m3a s-scroll
  vec2 ds = n - vec2(asp * 0.24, mix(-0.62, -0.12, uDawn));
  float ld = length(ds);
  float ray = texture2D(uTex, vec2(atan(ds.y, ds.x) * 0.32, uTime * 0.005)).a;
  float hz = exp(-max(n.y + 0.5, 0.0) * 2.6);
  vec3 light = uKey * (exp(-ld * 4.6) * 0.9 + exp(-ld * 1.7) * 0.26);
  light += uKey * smoothstep(0.42, 0.74, ray) * exp(-ld * 1.5) * 0.3;
  light += mix(vec3(0.02, 0.12, 0.08), vec3(0.30, 0.24, 0.10), uDawn) * hz * (0.35 + 0.5 * uDawn);
  sky += light * (0.26 + 0.42 * uDawn);
  gl_FragColor = vec4(sqrt(sky / ${SKY_MAX}), 1.0);
}`;

/* ---------- L-chebbak (kol frame) — l-we7da: px CSS, l-asl f west l-écran, y l-fo9 ---------- */
const MAIN = (alive: boolean) => `
${alive ? "#define ALIVE" : ""}
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;      // px CSS
uniform float uDpr, uTile, uTime, uDawn, uCalm;
uniform vec4 uRing;     // xy: asl l-mouja, z: rayon (px), w: 9owwa
uniform vec2 uOff;      // blasst l-chebbak (scroll + parallax + zel9a)
uniform vec3 uKey, uHue; // lon d-dow, lon akher lamsa
uniform sampler2D uSky, uTiles, uField, uTint;

const float R = 0.35355339;   // najma: jouj mrebb3at, r-rous kay-t9adsou m3a l-jiran

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main() {
  vec2 p = (vUv - 0.5) * uRes;
  mediump vec3 sky = texture2D(uSky, vUv).rgb;
  sky *= sky * ${SKY_MAX};

  // ---- Toub: l-7it m-jebbed t7t l-yed (rg: racine -> d9i9 9rib mn 0), w d-dow (b) ----
  vec3 w = texture2D(uField, vUv).rgb;
  vec2 pull = w.rg * 2.0 - 1.00392;
  pull *= abs(pull) * 64.0;
  mediump float lamp = w.b * 1.3;
  // Lon d-dow f had l-blassa (texture: lon x 7rara)
  mediump vec3 hue = uHue;
  if (w.b > 0.008) hue = mix(uHue, min(texture2D(uTint, vUv).rgb / w.b, 1.1), smoothstep(0.010, 0.05, w.b));

  // ---- L-chebbak: najma + salib. Kol najma kat-dour 3aks jarat-ha (gears) -> r-rous dima m-t9ablin ----
  vec2 g = (p - pull - uOff) / uTile;
  vec2 id = floor(g + 0.5), q0 = g - id, a0 = abs(q0);
  vec4 S = texture2D(uTiles, (id + 0.5) / ${TILES}.0);
  float th = S.r * 0.78539816 * (mod(id.x + id.y, 2.0) * 2.0 - 1.0), t2 = th * th;
  float cs = 1.0 + t2 * (-0.5 + t2 * 0.0410), sn = th * (1.0 + t2 * (-0.16660 + t2 * 0.0081)); // cos / sin 7ta l 45 daraja, bla trigo
  vec2 q = vec2(cs * q0.x + sn * q0.y, cs * q0.y - sn * q0.x), aq = abs(q);
  float a = max(aq.x, aq.y) - R, b = (aq.x + aq.y) * 0.70710678 - R;
  float sd = min(a, b), line = abs(sd), star = step(sd, 0.0), h = line, open = S.g;
  // S-salib: n-9ado b n-najma l-wa9fa -> jouj jiran dayrin b zawya mkhtalfa ma kay-khelliwch cha9 binathom
  if (star < 0.5) {
    h = min(line, abs(min(max(a0.x, a0.y), (a0.x + a0.y) * 0.70710678) - R));
    open = texture2D(uTiles, (floor(g) + 0.5) / ${TILES}.0).b;
  }

  mediump float ring = 0.0;
  if (uRing.w > 0.001) { float dr = (length(p - uRing.xy) - uRing.z) / (uTile * 1.1); ring = uRing.w * exp(-dr * dr); }
  mediump float lit = min(lamp + ring, 1.0);

  float t = mix(mix(0.225, 0.372, star), 0.042, open);    // nos l-3ard dyal l-7atab
  float aa = 1.1 / (uTile * uDpr);
  mediump float hole = smoothstep(t - aa, t + aa, h);
  mediump float inlay = 1.0 - smoothstep(0.004, 0.004 + aa * 1.6, line);   // khiT d-dhab li dayer b kol moubba3

  mediump vec3 gold = mix(vec3(0.95, 0.70, 0.30), uKey, 0.45);
  mediump vec3 wall = vec3(0.008, 0.088, 0.060) + sky * 0.12;
#ifdef ALIVE
  const float INL = 0.18;
#else
  const float INL = 0.42;
#endif
  // L-khyout dhab dima, ghir kay-chreb chwiya mn lon d-dow
  mediump vec3 lace = mix(gold, hue, 0.42 * lit);
  wall += gold * (inlay * (0.040 + 0.045 * S.a + 0.03 * uDawn)) + lace * (inlay * (INL * lamp + 0.28 * ring)) + hue * (0.085 * lamp * lamp + 0.03 * lamp);

  // 7afa mechtoufa (bevel) kat-chedd d-dow — ghir 7da t-tou9ba
  if (h > t - 0.04 && hole < 1.0) {
    vec2 gr = a > b ? sign(q) * 0.70710678 : (aq.x > aq.y ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y)));
    gr = vec2(cs * gr.x - sn * gr.y, cs * gr.y + sn * gr.x) * (1.0 - 2.0 * star);
    wall += lace * (smoothstep(t - 0.04, t, h) * (1.0 - hole) * min(1.0, 0.3 + 0.7 * max(-dot(gr, pull) * 0.08, 0.0)) * (0.06 * open + 0.42 * lamp + 0.3 * ring));
  }

  mediump vec3 col = wall;
  mediump float petal = 0.0;
  if (hole > 0.0) {
    // 3om9: 7da l-7afa d-dow kay-tkhba chwiya (l-ghold dyal l-7atab)
    mediump vec3 through = sky * ((1.0 + (1.3 - 0.9 * uDawn) * lamp + 0.6 * ring) * mix(0.45, 1.0, smoothstep(t, t + 0.09, h)));

    // Werda: mli l-moubba3 kay-t7ell, najma tanya kat-kber mn l-west w kat-dour 3aks l-loula. F s-salib: m3iyyen
    vec2 qi = abs(vec2(cs * q0.x - sn * q0.y, cs * q0.y + sn * q0.x));
    float inner = star > 0.5 ? min(max(qi.x, qi.y), (qi.x + qi.y) * 0.70710678) - R * (0.16 + 0.5 * open) : (0.98 - a0.x - a0.y - 0.11 * open) * 0.70710678;
    petal = (1.0 - smoothstep(0.005, 0.005 + aa * 1.8, abs(inner))) * open * min(lamp * 1.25 + ring, 1.0) * hole;
#ifdef ALIVE
    through = mix(through, dot(through, vec3(0.30, 0.56, 0.14)) * 1.25 * mix(vec3(0.05, 0.62, 0.40), vec3(0.20, 0.92, 0.56), S.a), 0.62);
#endif
    // Zjaj m3echche9: kol moubba3 b derja dyalo mn nefs l-lon (l-khder kay-b9a ghir f l-7wafi d d-dow)
    if (lit > 0.01) {
      mediump vec3 glass = mix(hue, hue.brg * 0.55 + hue * 0.45, 0.35 * S.a) * (0.80 + 0.45 * star);
      through = mix(through, dot(through, vec3(0.30, 0.56, 0.14)) * 2.3 * glass, 0.85 * smoothstep(0.03, 0.55, lit)) + glass * (lamp * (0.24 + 0.22 * star) + 0.16 * ring + smoothstep(0.55, 1.15, lamp) * 0.26);
    }
    // Hadi: l-moubba3at li b3ad 3la d-dow kay-9erbou l lon l-7it (n9ch m-7four, machi tou9ba ke7la) -> n-nass kay-t9ra
    col = mix(wall, mix(through, wall * 0.62, 0.84 * (1.0 - lit)), hole);
  }

  // ---- Ghobra d d-dow: kat-tla3 b chwiya, kat-ban 7da l-yed ----
  vec2 mg = (p + vec2(sin(uTime * 0.13) * 30.0, -uTime * 9.0) - pull * 1.8 - uOff * 1.6) / 74.0;
  vec2 mi = floor(mg);
  float mr = h21(mod(mi, 89.0));
  if (mr > 0.7) {
    vec2 mo = fract(mg) - 0.5 - (vec2(h21(mod(mi, 83.0) + 1.7), mr * 3.33 - 2.33) - 0.5) * 0.7;
    float md = dot(mo, mo) * 5476.0;
    if (md < 14.0) col += mix(uKey, hue + 0.25, min(lamp * 1.3, 1.0)) * (exp(-md / (0.8 + 2.4 * mr)) * (0.5 + 0.5 * sin(uTime * (0.6 + mr) + mr * 40.0)) * (0.28 + 0.9 * lamp));
  }

  // ---- Calm / vignette / ton / dither (bla "banding" f l-alwan l-ghamqa) ----
#ifdef ALIVE
  const float CALM = 0.3;
#else
  const float CALM = 0.42;
#endif
  vec2 vv = (vUv - 0.5) * vec2(min(1.0, uRes.x / uRes.y / 0.75), 1.0);
  col *= (1.0 - CALM * uCalm) * (1.0 - 0.55 * smoothstep(0.32, 0.78, length(vv))) * 1.25;
  col = 1.0 - 1.0 / (1.0 + col * (1.0 + col * (0.48 + col * 0.235)));   // = 1 - exp(-x)
#ifdef ALIVE
  // N-nass kay-t-9ra direct fo9 l-chebbak: z-zjaj kay-b9a ghame9, l-fetila w khyout d-dhab homa li kay-lem3o
  mediump float lum = dot(col, vec3(0.30, 0.56, 0.14)), cap = 0.19 + 0.27 * smoothstep(0.15, 0.95, lamp);
  col = mix(col, col * (cap / max(lum, cap)), hole);
#endif
#ifdef ALIVE
  col += lace * (petal * 0.28 * (1.0 - 0.45 * uCalm));
#else
  col += lace * (petal * 0.42 * (1.0 - 0.45 * uCalm));
#endif
  col += (h21(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

/* ---------- Jihaz d3if: s-sora d l-7it (`uBase`, r-résolution l-kamla) kat-b9a kima hiya, w GHIR fin kayna l-lamsa kan-7etto fo9ha
   rasm khfif (`uLow`, r-résolution na9sa) -> r-résolution dyal l-background 3emmerha ma kat-hbet ---------- */
const COMP = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uAll, uTile;
uniform vec4 uRing;
uniform sampler2D uField, uBase, uLow;
void main() {
  vec3 w = texture2D(uField, vUv).rgb;
  vec2 pull = w.rg * 2.0 - 1.00392;
  pull *= abs(pull) * 64.0;
  float m = max(uAll, max(smoothstep(0.004, 0.05, w.b), smoothstep(0.12, 1.2, length(pull))));
  if (uRing.w > 0.001) m = max(m, smoothstep(1.4, 0.7, abs(length((vUv - 0.5) * uRes - uRing.xy) - uRing.z) / uTile));
  gl_FragColor = vec4(mix(texture2D(uBase, vUv).rgb, texture2D(uLow, vUv).rgb, m), 1.0);
}`;

const UNIFORMS = ["uRes", "uDpr", "uTile", "uTime", "uScroll", "uDawn", "uCalm", "uRing", "uPar", "uOff", "uKey", "uHue", "uTex", "uSky", "uTiles", "uField", "uTint", "uAll", "uBase", "uLow"] as const;

/** Alwan l-lamsa: khfaf, w kolhom kay-jiw m3a l-khder w d-dhab. S-sma jouj merrat -> kat-ban ktar. */
type Rgb = readonly [number, number, number];
const HUES: Rgb[] = [
  [0.34, 0.72, 1.0], /* sma */ [0.24, 0.84, 0.92], /* fayrouz */ [0.66, 0.55, 1.0], /* lilas */ [1.0, 0.50, 0.62], /* werdi */
  [0.50, 0.80, 1.0], /* telj */ [1.0, 0.62, 0.34], /* mechmach */ [1.0, 0.80, 0.38], /* 3assal */
];
/** Kan-khelltou l-werqa w kan-jebdo wa7da wa7da: 3achwa2i, walakin 3emmer nefs l-lon jouj merrat mtab3in */
const dealHues = () => {
  let bag: Rgb[] = [], last: Rgb | null = null;
  return (): Rgb => {
    if (!bag.length) { bag = [...HUES]; for (let i = bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[bag.length - 1] === last) bag.reverse(); }
    return (last = bag.pop()!);
  };
};

const damp = (cur: number, target: number, lambda: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

const compile = (gl: WebGLRenderingContext, fs: string) => {
  const p = gl.createProgram()!;
  const shaders = ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]] as const).map(([type, src]) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    return s;
  });
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(p) || "link");
  }
  shaders.forEach((s) => gl.deleteShader(s));
  return p;
};

/** D-dow dima dhabi; s-sa3a kat-beddel ghir d-dfa dyalo (ghroub skhen, lil hadi) */
const keyColor = (h: number): [number, number, number] => {
  if (h >= 5 && h < 8) return [1.0, 0.78, 0.46];
  if (h >= 8 && h < 17) return [1.0, 0.81, 0.46];
  if (h >= 17 && h < 20) return [1.0, 0.74, 0.40];
  return [0.94, 0.84, 0.58];
};

export interface LatticeOptions { lite: boolean; reduced: boolean; coarse: boolean }

/** Kay-rkkeb l-background f `mount`. Kay-rejje3 t-tanḍif, wla `null` ila WebGL ma kaynch (kay-b9a l-background CSS). */
export const mountNourLattice = (mount: HTMLElement, { lite, reduced, coarse }: LatticeOptions): (() => void) | null => {
  const alive = coarse && !reduced, deal = dealHues();
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  if (!gl) return null;
  mount.appendChild(canvas);
  setNourWall(canvas);

  // R-résolution l-kamla dyal l-écran (4K = 8.3 Mpx); f l-7araka l-governor kay-n9es ila l-GPU ma l7e9ch
  const native = window.devicePixelRatio || 1, dprMax = fullDpr(mount.clientWidth, mount.clientHeight, coarse ? 4.2e6 : 8.3e6);
  const dprMin = Math.min(dprMax, 0.75);
  let dpr = Math.min(dprMax, coarse ? 1.5 : native), W = 0, H = 0, skyW = 0, skyH = 0;

  type Pass = { p: WebGLProgram; u: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null> };
  type GLRes = { main: Pass; sky: Pass; tex: WebGLTexture; skyTex: WebGLTexture; tiles: WebGLTexture; field: WebGLTexture; tint: WebGLTexture; comp: Pass; base: WebGLTexture; low: WebGLTexture; lowFb: WebGLFramebuffer; fb: WebGLFramebuffer; buf: WebGLBuffer };
  let res: GLRes | null = null;
  const field = createNourField(alive, reduced);
  let fieldW = 0, fieldH = 0;
  // Rasm b l-manti9a (PC): ch7al mn frame w ch7al mn we9t mn akher rasm kamel
  let partN = 99, partT = 0, wasCalm = -1, wasDawn = -1, wasX = 1e9, wasY = 0;
  const last = { x: 0, y: 0, w: 0, h: 0 };

  // Jihaz d3if: s-sora n-na9iya l-mekhzouna (`based`), w r-rasm l-khfif
  let based = false, lowW = 0, lowH = 0, blank = true;

  const init = (): GLRes => {
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const texture = (unit: number, wrap: number, filter: number = gl.LINEAR) => {
      const x = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      return x;
    };
    // 7alt l-chebbak (nourField): moubba3at (NEAREST, torique), toub + 7rara (LINEAR)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const tiles = texture(2, gl.REPEAT, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TILES, TILES, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const cloth = texture(3, gl.CLAMP_TO_EDGE);
    const tint = texture(4, gl.CLAMP_TO_EDGE);
    fieldW = fieldH = 0;
    const base = texture(5, gl.CLAMP_TO_EDGE), low = texture(6, gl.CLAMP_TO_EDGE), lowFb = gl.createFramebuffer()!;
    based = false; lowW = lowH = 0;
    const skyTex = texture(1, gl.CLAMP_TO_EDGE);
    const bake = compile(gl, BAKE), S = 512;
    const tex = texture(0, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, S, S);
    gl.useProgram(bake);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skyTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteProgram(bake);

    const pass = (fs: string): Pass => {
      const p = compile(gl, fs);
      gl.useProgram(p);
      const u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(p, n)])) as Pass["u"];
      gl.uniform1i(u.uTex, 0);
      gl.uniform1i(u.uSky, 1);
      gl.uniform1i(u.uTiles, 2);
      gl.uniform1i(u.uField, 3);
      gl.uniform1i(u.uTint, 4);
      gl.uniform1i(u.uBase, 5);
      gl.uniform1i(u.uLow, 6);
      return { p, u };
    };
    skyW = skyH = 0;
    return { sky: pass(SKY), main: pass(MAIN(alive)), comp: pass(COMP), base, low, lowFb, tex, skyTex, tiles, field: cloth, tint, fb, buf };
  };
  try { res = init(); } catch { setNourWall(null); canvas.remove(); return null; }

  // T-tswira l-mekhzouna w r-rasm l-khfif (12 Mo f iPhone): ghir f we9t l-lamsa
  let softT = 0;
  const drop = () => {
    if (!lowW) return;
    based = false; lowW = lowH = 0;
    for (const unit of [gl.TEXTURE5, gl.TEXTURE6]) { gl.activeTexture(unit); if (res) gl.bindTexture(gl.TEXTURE_2D, unit === gl.TEXTURE5 ? res.base : res.low); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
  };
  const surface = nap(() => { drop(); canvas.width = canvas.height = 1; based = false; }, () => { resize(); if (res) frame(0); }, 1200);
  const resize = () => {
    const w = mount.clientWidth, h = Math.max(1, mount.clientHeight);
    const bw = Math.max(1, Math.round(w * dpr)), bh = Math.max(1, Math.round(h * dpr));
    if (surface.slept() || (bw === canvas.width && bh === canvas.height && w === W && h === H)) return;
    W = w; H = h;
    canvas.width = bw; canvas.height = bh;
    based = false;
    partT = 1; blank = true; // buffer khawi -> rasm kamel
  };
  resize();

  // ---- Interactions ----
  const target = { x: 0, y: 0 }, par = { x: 0, y: 0 };
  // L-yed (curseur / sba3).
  const lamp: Hand = { x: 0, y: 0, z: 0, r: 200, vx: 0, vy: 0, c: deal() }, hands: Hand[] = [lamp];
  // `far`: 0 = mouja d l-lamsa (ghir 7da l-yed), 1 = tebdil dyal l-page (l-écran kaml)
  const ring = { x: 0, y: 0, t: 1, power: 1, dur: 1.5, r: 0, w: 0, far: 0 };
  let held = false;          // l-curseur f l-page / s-sba3 3la l-écran
  let lastInput = -1e9, lastScroll = -1e9;
  let scroll = window.scrollY, scrollS = scroll, dawn = 0, span = 1;
  let calm = getNourMood().calm ? 1 : 0, lift = 0;
  let went = 0, quiet = true;
  // L-blassa d l-chebbak: kat-t7errek ghir mli kan-rsmo l-7it kaml (`slip`: scroll li daz bla ma n-3awdo r-rasm)
  let away = 0, slip = 0, offX = 0, offY = 0;

  const at = (x: number, y: number) => {
    const now = performance.now(), nx = x - W / 2, ny = H / 2 - y;
    // Lon jdid: l-curseur rje3 mn ra7a, wla mcha b3id (l-atar kay-b9a b l-lon l-9dim)
    went = !held || now - lastInput > 900 ? 1e9 : went + Math.hypot(nx - target.x, ny - target.y);
    if (went > (coarse ? 300 : 620)) { went = 0; lamp.c = deal(); }
    target.x = nx; target.y = ny; held = true; lastInput = now;
  };
  /** D-darba: d-dow kay-tla3 t7t l-yed nichan (bla ma y-ji mn b3id), mouja f t-toub + mouja dyal d-dow */
  const press = (x: number, y: number, jump: boolean) => {
    at(x, y);
    if (went) { went = 0; lamp.c = deal(); }
    if (jump && lamp.z < 0.25) { lamp.x = target.x; lamp.y = target.y; }
    ring.x = target.x; ring.y = target.y; ring.t = 0; ring.power = 0.9; ring.dur = 0.95; ring.far = 0;
    field.strike(target.x, target.y, 1);
  };
  // Scroll b souris wa9fa: l-navigateur kay-sifet pointermove b nefs l-blassa -> machi 7araka
  let mx = -1, my = -1;
  const onMove = (e: PointerEvent) => { if (e.pointerType === "touch" || (e.clientX === mx && e.clientY === my)) return; mx = e.clientX; my = e.clientY; at(mx, my); };
  const onDown = (e: PointerEvent) => { if (e.pointerType !== "touch") press(e.clientX, e.clientY, false); };
  // Lamsa b touch events: l-pointer events kay-t9et3ou (pointercancel) mli kay-bda s-scroll, hado la -> l-7it kay-tbe3 s-sba3 dima
  const onTouch = (e: TouchEvent) => { const f = e.touches[0]; if (f) at(f.clientX, f.clientY); };
  const onTouchStart = (e: TouchEvent) => { const f = e.touches[0]; if (f && e.touches.length === 1) press(f.clientX, f.clientY, true); };
  const onTouchEnd = (e: TouchEvent) => { if (!e.touches.length) { held = false; lastInput = performance.now(); } };
  const onLeave = () => { held = false; };
  const onScroll = () => { scroll = window.scrollY; lastScroll = performance.now(); };
  // scrollHeight kay-t9ra ghir mrra f nos tanya (machi f kol frame = bla layout forcé)
  const measure = () => { span = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); };
  measure();
  const measureId = window.setInterval(() => { if (!document.hidden) measure(); }, 500);
  const onResize = () => { resize(); if (reduced) frame(0); };
  if (!reduced) {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }
  window.addEventListener("resize", onResize);

  let t = Math.random() * 60;
  let key = keyColor(new Date().getHours());

  /** `soft`: ghir l-lamsa, fo9 s-sora l-mekhzouna */
  const frame = (dt: number, soft = false) => {
    if (!res) return;
    calm = damp(calm, getNourMood().calm ? 1 : 0, 2.2, dt);
    // Tebdil dyal l-page: mouja mn l-west
    const warp = dt > 0 ? consumeWarp() : 0;
    if (warp > 0) { ring.x = 0; ring.y = 0; ring.t = 0; ring.power = warp; ring.dur = 1.5; ring.far = 1; lift = 0.3; key = keyColor(new Date().getHours()); measure(); }
    lift *= Math.exp(-1.8 * dt);
    if (gov.able || reduced) { scrollS = damp(scrollS, scroll, 10, dt); dawn = damp(dawn, span > 200 ? Math.min(1, scroll / span) : 0, 3, dt); }
    else { slip += (scrollS - scroll) * 0.14; scrollS = scroll; } // l-7it wa9ef m3a l-écran, w ma kay-ne9ez-ch mli n-3awdo n-rsmoh

    const small = W < 700;
    // L-yed: kat-tbe3 l-curseur / s-sba3. Bla lamsa: kat-tfa (l-7it hani).
    const tx = target.x, ty = target.y, on = held;
    const lx = lamp.x, ly = lamp.y;
    lamp.x = damp(lamp.x, tx, 13, dt);
    lamp.y = damp(lamp.y, ty, 13, dt);
    lamp.z = damp(lamp.z, on ? 1 : 0, on ? 7 : 2.4, dt);
    lamp.r = small ? 128 : 245;
    if (dt > 0) { lamp.vx = damp(lamp.vx, (lamp.x - lx) / dt, 16, dt); lamp.vy = damp(lamp.vy, (lamp.y - ly) / dt, 16, dt); }
    // Mazal chi 7aja kat-rje3 l blassto (atar d l-yed, dow d s-scroll, "calm" d l-page)?
    const goalCalm = getNourMood().calm ? 1 : 0, goalDawn = span > 200 ? Math.min(1, scroll / span) : 0;
    quiet = (held || field.asleep) && Math.abs(calm - goalCalm) < 0.01 && (!gov.able || Math.abs(dawn - goalDawn) < 0.01) && Math.abs(scroll - scrollS) < 0.5;
    if (!soft) {
      away += dt;
      par.x = damp(par.x, alive ? Math.sin(away * 0.47) * 13 + tilt.x * 26 : 0, 2.4, dt);
      par.y = damp(par.y, alive ? Math.cos(away * 0.36) * 10 - tilt.y * 20 : 0, 2.4, dt);
      offX = alive ? away * 3.4 - par.x : 0; offY = scrollS * 0.14 + slip + (alive ? away * 2.1 - par.y : 0);
    }
    if (ring.t < 1) ring.t = Math.min(1, ring.t + dt / ring.dur);
    ring.r = (1 - (1 - ring.t) ** 2) * (ring.far ? Math.hypot(W, H) * 0.62 : lamp.r * 1.25);
    ring.w = ring.t < 1 ? ring.power * (1 - ring.t) : 0;

    // ---- L-fizya (CPU) -> 2 textures sghar ----
    const tile = small ? 96 : Math.max(138, W / 28);
    field.resize(W, H);
    const fresh = field.step(dt, { hands, offX, offY, tile, ring, t, dawn, lift, calm });
    gl.activeTexture(gl.TEXTURE2);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TILES, TILES, gl.RGBA, gl.UNSIGNED_BYTE, field.tiles);
    if (fresh || fieldW !== field.gw || fieldH !== field.gh) {
      const same = fieldW === field.gw && fieldH === field.gh;
      fieldW = field.gw; fieldH = field.gh;
      gl.activeTexture(gl.TEXTURE3);
      const put = (d: Uint8Array) => { if (same) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, fieldW, fieldH, gl.RGBA, gl.UNSIGNED_BYTE, d); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fieldW, fieldH, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); };
      put(field.cloth);
      gl.activeTexture(gl.TEXTURE4);
      put(field.tint);
    }

    // Kamel wla ghir l-manti9a? Scroll, mouja dyal d-dow, tebdil dyal l-page, resize -> kamel
    partN++; partT += dt;
    const drift = Math.abs(offX - wasX) + Math.abs(offY - wasY);
    const everywhere = (ring.far && ring.w > 0.001) || lift > 0.004 || Math.abs(calm - wasCalm) > 0.004;
    const full = !soft && (reduced || (ring.far && ring.w > 0.001) || drift > 0.5 || lift > 0.004 || Math.abs(scroll - scrollS) > 0.2 || Math.abs(calm - wasCalm) > 0.004 || Math.abs(dawn - wasDawn) > 0.002
      || (partN > 2 && partT > 0.045) || partT > (coarse ? 0.09 : 0.12) || !field.live.w);
    const pad = tile * 0.75 + 24, now = field.live;
    if (full) { blank = false; partN = 0; partT = 0; wasCalm = calm; wasDawn = dawn; wasX = offX; wasY = offY; }

    const sw = Math.ceil(W / 4), sh = Math.ceil(H / 4);
    const begin = ({ p, u }: Pass) => {
      gl.useProgram(p);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform2f(u.uPar, par.x, par.y);
      gl.uniform1f(u.uTime, t);
      gl.uniform1f(u.uScroll, scrollS);
      gl.uniform1f(u.uDawn, dawn);
      gl.uniform3f(u.uKey, key[0], key[1], key[2]);
      return u;
    };
    if (sw !== skyW || sh !== skyH) {
      skyW = sw; skyH = sh;
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    if (full) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, res.fb);
      gl.viewport(0, 0, sw, sh);
      begin(res.sky);
      // L-texture li kan-ktbou fiha ma khass-hach tkoun mrbouta l l-9raya (feedback loop)
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_2D, res.skyTex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    const q = soft ? Math.min(Math.max(1, gov.quick), canvas.width / W) : 0, lw = Math.ceil(W * q), lh = Math.ceil(H * q);
    if (soft) {
      if (!based) { gl.activeTexture(gl.TEXTURE5); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, canvas.width, canvas.height, 0); based = true; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, res.lowFb);
      if (lw !== lowW || lh !== lowH) {
        lowW = lw; lowH = lh;
        gl.activeTexture(gl.TEXTURE6); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lw, lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, res.low, 0);
      }
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); // bla feedback loop
    } else based = false;
    gl.viewport(0, 0, soft ? lw : canvas.width, soft ? lh : canvas.height);
    const u = begin(res.main);
    gl.uniform1f(u.uDpr, soft ? q : canvas.width / W);
    gl.uniform1f(u.uTile, tile);
    gl.uniform1f(u.uCalm, calm);
    gl.uniform2f(u.uOff, offX, offY);
    gl.uniform4f(u.uRing, ring.x, ring.y, ring.r, ring.w);
    const c = ring.far ? key : lamp.c;
    gl.uniform3f(u.uHue, c[0], c[1], c[2]);
    let cut: ((k: number) => void) | null = null;
    if (!full && !(soft && everywhere)) {
      // L-manti9a d daba + dyal l-frame li fat (l-atar li kay-tti)
      const x0 = Math.min(now.x, last.w ? last.x : now.x) - pad, y0 = Math.min(now.y, last.w ? last.y : now.y) - pad;
      const wide = ring.w > 0.001 ? ring.r + tile : -1e9, rx = ring.x + W / 2, ry = ring.y + H / 2; // mouja d l-lamsa
      const x1 = Math.max(now.x + now.w, last.w ? last.x + last.w : 0) + pad, y1 = Math.max(now.y + now.h, last.w ? last.y + last.h : 0) + pad;
      gl.enable(gl.SCISSOR_TEST);
      const a = Math.min(x0, rx - wide), b = Math.min(y0, ry - wide), c = Math.max(x1, rx + wide), d = Math.max(y1, ry + wide);
      cut = (k) => gl.scissor(Math.floor(a * k), Math.floor(b * k), Math.ceil((c - a) * k), Math.ceil((d - b) * k));
      cut(soft ? q : canvas.width / W);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (soft) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, res.low);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const v = begin(res.comp);
      gl.uniform1f(v.uAll, everywhere ? 1 : 0); gl.uniform1f(v.uTile, tile); gl.uniform4f(v.uRing, ring.x, ring.y, ring.r, ring.w);
      cut?.(canvas.width / W);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
    Object.assign(last, now);
  };

  // ---- Boucle ----
  const gov = createFrameGovernor({
    maxFps: lite ? 60 : 120, dprMax, dprMin,
    start: dpr, memoKey: "ltd.gov.lattice3",
    // Jihaz d3if: r-résolution d l-canvas ghir kat-tla3 (l-lamsa 3endha r-rasm l-khfif dyalha)
    setDpr: (v) => { if (v < dpr && !gov.able) return; dpr = v; resize(); must = true; },
    onSlow: () => reportSlowFrames(),
  });
  // Hani: r-résolution l-kamla, 24 fps kafyin (s-s7ab w l-ghobra bta2). Lamsa: fps dyal l-écran, ghir f l-manti9a d l-yed.
  // Scroll: 30 fps, bach l-GPU yb9a l s-scroll dyal l-page.
  const IDLE = 1 / 24;
  let raf = 0, acc = 0, must = false;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    acc += gov.tick(now);
    if (acc <= 0) return;
    const rolling = now - lastScroll < 160, busy = !quiet || ring.t < 1 || lift > 0.01 || held && now - lastInput < 1600 || now - lastInput < 1500 || (!coarse && now - lastScroll < 500);
    gov.rest(!busy && !rolling, now);
    if (!must && !blank && ((coarse || lite) && rolling ? acc < 1 / 32 : !busy && acc < Math.max(IDLE, gov.pause) * 0.95)) return;
    must = false;
    const dt = Math.min(acc, 0.12);
    acc = 0;
    t += dt;
    const soft = (busy || rolling) && !blank && !gov.able;
    gov.limit(soft ? 1.5 : 9);
    if (soft) softT = now; else if (lowW && now - softT > 4000) drop();
    if (soft && !busy) return; // scroll, bla lamsa: s-sora n-na9iya kat-b9a kima hiya (0 rasm)
    frame(dt, soft);
  };
  let still: ReturnType<typeof setInterval> | undefined;
  const start = () => {
    // Page wa9fa (lib/motionPref: "still"): tswira tabta. Kat-t-3awd ghir mli page kat-tleb "calm" (9bel: frame kol 600 ms = l-7it kay-n9ez)
    if (reduced) { frame(0); frame(2); still = setInterval(() => { if (!document.hidden && Math.abs(calm - (getNourMood().calm ? 1 : 0)) > 0.02) frame(2); }, 600); }
    else { gov.reset(); acc = 0; partT = 1; raf = requestAnimationFrame(tick); }
  };
  const stop = () => { cancelAnimationFrame(raf); clearInterval(still); };
  const canRun = () => !document.hidden && !getNourMood().still && !isNourHeld();
  const sync = () => { stop(); if (isNourCovered()) surface.hide(); else surface.show(); if (canRun()) start(); };
  const offStill = onNourStill(sync);
  document.addEventListener("visibilitychange", sync);

  // Context perdu (iOS f l-arrière-plan): n-3awdou nbniw kolchi mli y-rje3
  const onLost = (e: Event) => { e.preventDefault(); stop(); res = null; };
  const onRestored = () => { try { res = init(); sync(); } catch { /* yb9a l-background CSS */ } };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  if (canRun()) start();
  else if (!document.hidden) frame(0); // frame wa7da daba (shaders kay-t-compilaw t7t s-splash)

  return () => {
    stop(); surface.end();
    offStill();
    clearInterval(measureId);
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouch);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("touchcancel", onTouchEnd);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    if (res) {
      gl.deleteProgram(res.main.p);
      gl.deleteProgram(res.sky.p);
      gl.deleteTexture(res.tex);
      gl.deleteProgram(res.comp.p); gl.deleteFramebuffer(res.lowFb);
      for (const x of [res.skyTex, res.tiles, res.field, res.tint, res.base, res.low]) gl.deleteTexture(x);
      gl.deleteFramebuffer(res.fb);
      gl.deleteBuffer(res.buf);
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    setNourWall(null);
    canvas.remove();
  };
};
