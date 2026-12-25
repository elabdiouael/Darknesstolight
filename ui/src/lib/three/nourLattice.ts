// "Jidar n-Nour" — background dyal l-app kamla (PC + tilifoun): chebbak zellige (najma d 8 + salib) f dlam,
// w morah d-dow. Fin ma kayn l-curseur / s-sba3, l-moubba3at kay-t7ellou w d-dow kay-douz mnhom.
//
//  - Mn d-dolomat l n-nour: scroll = ch-chems kat-tla3 mor l-chebbak, w l-moubba3at kay-t7ellou b chwiya
//  - Souris: fanous kay-tbe3 l-curseur. Lamsa: fanous t7t s-sba3
//  - Tilifoun ("7ay"): ma kaynach souris -> jouj fwanis kay-tsaraw bo7dhom f l-7it kamel, mouja kol chi 6 s,
//    l-chebbak kay-zle9 b chwiya, s-scroll kay-jerr d-dow, w l-mil dyal t-tilifoun (ila m-khtar) kay-7errek kolchi
//  - Click / lamsa: mouja kat-7ell z-zellige f tri9ha. Tebdil dyal l-page = nefs l-mouja mn l-west
//  - Jouj alwan ghir: lkhder dyal l-mushaf w d-dhab (la azra9, la banafsaji, la 7mer). S-sa3a kat-beddel ghir d-dfa dyal d-dhab
//
// Khfif: WebGL brut (bla three.js), jouj passes (sma f 1/4 résolution + chebbak), texture wa7da m-bakiya (512², merra wa7da).
// FPS: fps dyal l-écran mli kat-t7errek, 30 fps mli kolchi hani, résolution adaptative (governor),
// 0 khdma f l-mushaf (still) / t7t l-overlays (hold) / onglet mkhbi.
import { consumeWarp, getNourMood, isNourHeld, onNourStill } from "./nourMood";
import { createFrameGovernor } from "./frameGovernor";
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
const MAIN = (ghosts: number) => `
#define GHOSTS ${ghosts}
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;      // px CSS
uniform float uDpr, uTile, uTime, uScroll, uDawn, uCalm, uLift;
uniform vec4 uLamp;     // xy: blassa, z: 9owwa, w: reach (px)
uniform vec4 uRing;     // xy: asl l-mouja, z: rayon (px), w: 9owwa
uniform vec2 uPar;      // parallax (px)
uniform vec2 uPan;      // zel9a dyal l-chebbak (px)
#if GHOSTS > 0
uniform vec4 uGhost[GHOSTS]; // fwanis li kay-tsaraw bo7dhom: xy, z: 9owwa, w: reach
uniform vec2 uTail[GHOSTS];  // jihet l-7araka (0..1): mor l-fanous l-moubba3at kay-b9aw m-7loulin chwiya ("dil")
float tail(vec2 d, vec2 v) { return length(d - v * min(dot(d, v), 0.0) * 0.5); }
#endif
uniform vec3 uKey;      // lon d-dow
uniform sampler2D uTex, uSky;

const float R = 0.35355339;   // najma: jouj mrebb3at, r-rous kay-t9adsou m3a l-jiran

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main() {
  vec2 p = gl_FragCoord.xy / uDpr - 0.5 * uRes;
  vec2 n = p / uRes.y;                                   // y: -0.5 .. 0.5
  float asp = uRes.x / uRes.y;

  vec3 sky = texture2D(uSky, vUv).rgb;
  sky *= sky * ${SKY_MAX};

  // ---- L-chebbak: najma + salib ----
  vec2 off = vec2(-uPar.x, uScroll * 0.14 - uPar.y) + uPan;
  vec2 g = (p - off) / uTile;
  vec2 id = floor(g + 0.5);
  vec2 q0 = g - id, q = abs(q0);
  float a = max(q.x, q.y) - R, b = (q.x + q.y) * 0.70710678 - R;
  float sd = min(a, b), h = abs(sd);
  float star = step(sd, 0.0);
  vec2 cid = mix(id + 0.5 * sign(q0), id, star);          // l-moubba3 li fih had l-pixel
  vec2 c = cid * uTile + off;                             // l-west dyalo (px)
  float rnd = h21(mod(cid * 2.0, 97.0) + 3.1);

  // Ch7al m-7loul (kol moubba3 kay-t7ell kamel, machi pixel b pixel)
  vec2 toLamp = c - uLamp.xy;
  float open = uLamp.z * smoothstep(uLamp.w * 1.15, uLamp.w * 0.1, length(toLamp));
#if GHOSTS > 0
  for (int i = 0; i < GHOSTS; i++) open += uGhost[i].z * smoothstep(uGhost[i].w * 1.15, uGhost[i].w * 0.1, tail(c - uGhost[i].xy, uTail[i]));
#endif
  float dr = (length(c - uRing.xy) - uRing.z) / (uTile * 1.1);
  float ring = uRing.w * exp(-dr * dr);
  float breathe = smoothstep(0.52, 0.74, texture2D(uTex, cid * 0.041 + vec2(uTime * 0.007, 0.0)).r);
  open += ring * 0.9 + breathe * (0.24 - 0.12 * uCalm) + uDawn * 0.4 * smoothstep(0.35, -0.5, c.y / uRes.y) + uLift;
  open = clamp(open * (0.7 + 0.6 * rnd), 0.0, 1.0);

  float t = mix(mix(0.225, 0.372, star), 0.042, open);    // nos l-3ard dyal l-7atab
  float aa = 1.1 / (uTile * uDpr);
  float hole = smoothstep(t - aa, t + aa, h);

  // 7afa mechtoufa (bevel) kat-chedd d-dow dyal l-fanous
  vec2 gr = a > b ? sign(q0) * 0.70710678 : (q.x > q.y ? vec2(sign(q0.x), 0.0) : vec2(0.0, sign(q0.y)));
  vec2 nrm = gr * (1.0 - 2.0 * star);
  float edge = smoothstep(t - 0.04, t, h) * (1.0 - hole);
  vec2 pl = uLamp.xy - p;
  float dp = length(pl);
  float lamp = uLamp.z * exp(-dp * dp / (uLamp.w * uLamp.w * 0.42));
  vec2 dir = pl / max(dp, 1.0) * lamp;
  float glow = 0.0, core = 0.0;                           // d-dow li kay-douz mn l-moubba3at + l-fetila (mor l-chebbak)
#if GHOSTS > 0
  for (int i = 0; i < GHOSTS; i++) {
    vec2 gl = uGhost[i].xy - p;
    float dg = tail(-gl, uTail[i]), lg = uGhost[i].z * exp(-dg * dg / (uGhost[i].w * uGhost[i].w * 0.42));
    lamp += lg; glow += lg;
    core += uGhost[i].z * exp(-dot(gl, gl) / (uGhost[i].w * uGhost[i].w * 0.045));
    dir += gl / max(length(gl), 1.0) * lg;
  }
  lamp = min(lamp, 1.3);
#endif
  float facing = 0.3 + 0.7 * max(dot(nrm, dir / max(lamp, 0.001)), 0.0);
  float inlay = 1.0 - smoothstep(0.004, 0.004 + aa * 1.6, h);   // khiT d-dhab li dayer b kol moubba3

  vec3 gold = mix(vec3(0.95, 0.70, 0.30), uKey, 0.45);
  vec3 wall = vec3(0.008, 0.088, 0.060) + sky * 0.12;
  wall += gold * inlay * (0.026 + 0.03 * breathe + (GHOSTS > 0 ? 0.22 : 0.32) * lamp + 0.28 * ring + 0.03 * uDawn);
  wall += gold * edge * facing * (0.06 * open + 0.42 * lamp + 0.3 * ring);
  wall += gold * 0.035 * lamp;
  // 3om9: 7da l-7afa d-dow kay-tkhba chwiya (l-ghold dyal l-7atab)
  vec3 through = sky * (1.0 + (0.9 - 0.6 * uDawn) * lamp + 0.6 * ring) * mix(0.45, 1.0, smoothstep(t, t + 0.09, h));
  through += gold * (0.04 * lamp + glow * (0.13 + 0.11 * star) + core * 0.62);
#if GHOSTS > 0
  // Tele: zjaj khder wa7ed, ghir l-ghom9 dyalo kay-tbeddel mn moubba3 l moubba3 (9bel: 4 alwan = zawaq bezzaf mor n-nass)
  vec3 glass = mix(vec3(0.05, 0.62, 0.40), vec3(0.20, 0.92, 0.56), fract(rnd * 7.31));
  through = mix(through, dot(through, vec3(0.30, 0.56, 0.14)) * glass * 1.25, 0.62 + 0.2 * min(lamp, 1.0));
#endif
  // Hadi: l-moubba3at li b3ad 3la d-dow kay-9erbou l lon l-7it (n9ch m-7four, machi tou9ba ke7la) -> n-nass kay-t9ra
  through = mix(through, wall * 0.62, 0.84 * (1.0 - min(lamp + ring, 1.0)));
  vec3 col = mix(wall, through, hole);

  // ---- Ghobra d d-dow: kat-tla3 b chwiya, kat-ban 7da l-fanous ----
  vec2 mg = (p + vec2(sin(uTime * 0.13) * 30.0, -uTime * 9.0) - off * 1.6 + uPar) / 74.0;
  vec2 mi = floor(mg), mf = fract(mg) - 0.5;
  float mr = h21(mod(mi, 89.0));
  if (mr > 0.7) {
    vec2 mo = (vec2(h21(mod(mi, 83.0) + 1.7), mr * 3.33 - 2.33) - 0.5) * 0.7;
    float md = length(mf - mo) * 74.0;
    col += uKey * exp(-md * md / (0.8 + 2.4 * mr)) * (0.5 + 0.5 * sin(uTime * (0.6 + mr) + mr * 40.0)) * (0.28 + 0.9 * lamp);
  }

  // ---- Calm / vignette / ton / dither (bla "banding" f l-alwan l-ghamqa) ----
  col *= 1.0 - (GHOSTS > 0 ? 0.3 : 0.42) * uCalm;
  vec2 vv = n * vec2(1.0 / max(asp, 0.75), 1.0);
  col *= 1.0 - 0.55 * smoothstep(0.32, 0.78, length(vv));
  col = 1.0 - exp(-col * 1.25);
#if GHOSTS > 0
  // N-nass kay-t-9ra direct fo9 l-chebbak: z-zjaj kay-b9a ghame9, l-fetila w khyout d-dhab homa li kay-lem3o
  float lum = dot(col, vec3(0.30, 0.56, 0.14)), cap = 0.19 + 0.16 * min(core, 1.0);
  col = mix(col, col * (cap / max(lum, cap)), hole);
#endif
  col += (h21(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

const UNIFORMS = ["uRes", "uDpr", "uTile", "uTime", "uScroll", "uDawn", "uCalm", "uLift", "uLamp", "uRing", "uPar", "uPan", "uGhost", "uTail", "uKey", "uTex", "uSky"] as const;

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

/** `preview`: chrjem sghir (lou7a dyal l-qualité): bla lamsa, bla scroll, w ma kay-wqefch m3a l-overlays */
export interface LatticeOptions { lite: boolean; reduced: boolean; coarse: boolean; preview?: boolean }

/** Kay-rkkeb l-background f `mount`. Kay-rejje3 t-tanḍif, wla `null` ila WebGL ma kaynch (kay-b9a l-background CSS). */
export const mountNourLattice = (mount: HTMLElement, { lite, reduced, coarse, preview = false }: LatticeOptions): (() => void) | null => {
  const alive = (coarse || preview) && !reduced, GHOSTS = alive ? 3 : 0;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  mount.appendChild(canvas);

  const dprMax = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2);
  const dprMin = Math.min(dprMax, 0.75);
  let dpr = dprMax, W = 0, H = 0, skyW = 0, skyH = 0;

  type Pass = { p: WebGLProgram; u: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null> };
  type GLRes = { main: Pass; sky: Pass; tex: WebGLTexture; skyTex: WebGLTexture; fb: WebGLFramebuffer; buf: WebGLBuffer };
  let res: GLRes | null = null;

  const init = (): GLRes => {
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const texture = (unit: number, wrap: number) => {
      const x = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      return x;
    };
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
      return { p, u };
    };
    skyW = skyH = 0;
    return { sky: pass(SKY), main: pass(MAIN(GHOSTS)), tex, skyTex, fb, buf };
  };
  try { res = init(); } catch { canvas.remove(); return null; }

  const resize = () => {
    const w = mount.clientWidth, h = Math.max(1, mount.clientHeight);
    const bw = Math.max(1, Math.round(w * dpr)), bh = Math.max(1, Math.round(h * dpr));
    if (bw === canvas.width && bh === canvas.height && w === W && h === H) return;
    W = w; H = h;
    canvas.width = bw; canvas.height = bh;
  };
  resize();

  // ---- Interactions ----
  const target = { x: 0, y: 0 }, lamp = { x: W * 0.2, y: 0, z: 0 }, par = { x: 0, y: 0 };
  const ring = { x: 0, y: 0, t: 1, power: 1, dur: 1.5 };
  let held = false;          // l-curseur f l-page / s-sba3 3la l-écran
  let lastInput = -1e9, lastScroll = -1e9;
  let scroll = window.scrollY, scrollS = scroll, dawn = 0, span = 1;
  let calm = !preview && getNourMood().calm ? 1 : 0, lift = 0;
  // Fwanis bo7dhom: "yed" ma kat-bansh kat-tsara 3la l-7it (sor3a kat-tbeddel b7al yed 7a9i9iya)
  const ghost = new Float32Array(Math.max(4, GHOSTS * 4)), tail = new Float32Array(Math.max(2, GHOSTS * 2));
  let hand = Math.random() * 40, prevY = scroll, drag = 0, wave = 2.5;

  const toLocal = (e: PointerEvent, out: { x: number; y: number }) => { out.x = e.clientX - W / 2; out.y = H / 2 - e.clientY; };
  const onMove = (e: PointerEvent) => { toLocal(e, target); held = true; lastInput = performance.now(); };
  const onDown = (e: PointerEvent) => {
    onMove(e);
    if (coarse) { lamp.x = target.x; lamp.y = target.y; }
    toLocal(e, ring); ring.t = 0; ring.power = 1; ring.dur = 1.5;
  };
  const onEnd = (e: PointerEvent) => { if (e.pointerType !== "mouse") { held = false; lastInput = performance.now(); } };
  const onLeave = () => { held = false; };
  const onScroll = () => { scroll = window.scrollY; lastScroll = performance.now(); };
  // scrollHeight kay-t9ra ghir mrra f nos tanya (machi f kol frame = bla layout forcé)
  const measure = () => { span = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); };
  measure();
  const measureId = window.setInterval(() => { if (!document.hidden) measure(); }, 500);
  const onResize = () => { resize(); if (reduced) frame(0); };
  if (!preview) {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onEnd, { passive: true });
    window.addEventListener("pointercancel", onEnd, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }
  window.addEventListener("resize", onResize);

  let t = Math.random() * 60;
  let key = keyColor(new Date().getHours());

  const frame = (dt: number) => {
    if (!res) return;
    calm = damp(calm, !preview && getNourMood().calm ? 1 : 0, 2.2, dt);
    // Tebdil dyal l-page: mouja mn l-west
    const warp = dt > 0 && !preview ? consumeWarp() : 0;
    if (warp > 0) { ring.x = 0; ring.y = 0; ring.t = 0; ring.power = warp; ring.dur = 1.5; lift = 0.3; key = keyColor(new Date().getHours()); measure(); }
    lift *= Math.exp(-1.8 * dt);
    scrollS = damp(scrollS, scroll, 10, dt);
    dawn = damp(dawn, span > 200 ? Math.min(1, scroll / span) : 0, 3, dt);

    const small = W < 700;
    if (alive) {
      // S-scroll kay-jerr d-dow m3ah (w l-moubba3at kay-t7ellou chwiya mli kat-scrolli b zerba)
      const v = dt > 0 ? (scroll - prevY) / dt : 0;
      prevY = scroll;
      drag = damp(drag, Math.max(-190, Math.min(190, v * 0.07)), 5, dt);
      hand += dt * (0.66 + 0.34 * Math.sin(t * 0.43));
      const reach = preview ? 92 : small ? 205 : 280, k = held ? 0.4 : 1;
      const tx = tilt.x * W * 0.42, ty = -tilt.y * H * 0.32;
      // l-kbir (kay-dour f l-écran kamel), t-tani (3aks jihto), w wa7ed sghir zerban b7al chi sba3 kay-tsara
      const at = (i: number, x: number, y: number, power: number, r: number) => {
        const o = i * 4, vx = x - ghost[o], vy = y - ghost[o + 1], sp = dt > 0 ? Math.hypot(vx, vy) / dt : 0;
        if (sp > 1 && sp < 4000) {
          const a = Math.min(1, sp / 90) / (sp * dt);
          tail[i * 2] = damp(tail[i * 2], vx * a, 6, dt); tail[i * 2 + 1] = damp(tail[i * 2 + 1], vy * a, 6, dt);
        }
        ghost[o] = x; ghost[o + 1] = y; ghost[o + 2] = damp(ghost[o + 2], power * k, 3, dt); ghost[o + 3] = r;
      };
      at(0, Math.sin(hand + 0.7 * Math.sin(t * 0.19)) * W * 0.42 + tx, Math.sin(hand * 0.71 + 1.1) * H * 0.42 + drag + ty, 0.88 + 0.12 * Math.sin(t * 1.7), reach);
      at(1, Math.sin(hand * 0.58 + 2.6) * W * 0.46 - tx * 0.6, Math.sin(hand * 0.83 + 4.2) * H * 0.45 + drag * 0.6 - ty * 0.6, 0.64, reach * 0.78);
      at(2, Math.sin(hand * 1.9 + Math.sin(hand * 0.6) * 1.3) * W * 0.4 + tx * 0.5, Math.sin(hand * 1.27 + 2.2) * H * 0.38 + drag * 1.3 + ty * 0.5, 0.5 + 0.25 * Math.sin(t * 0.9), reach * 0.46);
      // Mouja mn 3end l-fanous: kol 5-8 tawani, bla ma 7ed y-lmes
      wave -= dt;
      if (wave <= 0) {
        wave = 5 + Math.random() * 3;
        if (ring.t >= 1) { ring.x = ghost[0]; ring.y = ghost[1]; ring.t = 0; ring.power = 0.72; ring.dur = 2.8; }
      }
    }

    // L-fanous: l-curseur / s-sba3. PC bla souris: kay-tsara bo7do (Lissajous) b dow 9lil
    const tx = held ? target.x : Math.sin(t * 0.21) * W * 0.36;
    const ty = held ? target.y : Math.sin(t * 0.33 + 1.2) * H * 0.3;
    lamp.x = damp(lamp.x, tx, held ? 9 : 1.1, dt);
    lamp.y = damp(lamp.y, ty, held ? 9 : 1.1, dt);
    lamp.z = damp(lamp.z, held ? 1 : alive ? 0 : 0.55, 3.2, dt);
    par.x = damp(par.x, alive ? Math.sin(t * 0.47) * 13 + tilt.x * 26 : (target.x / Math.max(1, W)) * 26, 2.4, dt);
    par.y = damp(par.y, alive ? Math.cos(t * 0.36) * 10 - tilt.y * 20 : (target.y / Math.max(1, H)) * 18, 2.4, dt);
    if (ring.t < 1) ring.t = Math.min(1, ring.t + dt / ring.dur);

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
    gl.bindFramebuffer(gl.FRAMEBUFFER, res.fb);
    gl.viewport(0, 0, sw, sh);
    begin(res.sky);
    // L-texture li kan-ktbou fiha ma khass-hach tkoun mrbouta l l-9raya (feedback loop)
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, res.skyTex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    gl.viewport(0, 0, canvas.width, canvas.height);
    const u = begin(res.main);
    gl.uniform1f(u.uDpr, canvas.width / W);
    gl.uniform1f(u.uTile, preview ? 54 : small ? 96 : 138);
    gl.uniform1f(u.uCalm, calm);
    gl.uniform1f(u.uLift, lift + Math.abs(drag) * 0.0013);
    gl.uniform4f(u.uLamp, lamp.x, lamp.y, lamp.z, small ? 170 : 300);
    if (alive) { gl.uniform2f(u.uPan, t * 3.4, t * 2.1); gl.uniform4fv(u.uGhost, ghost); gl.uniform2fv(u.uTail, tail); }
    else gl.uniform2f(u.uPan, 0, 0);
    const e = 1 - (1 - ring.t) ** 2;
    gl.uniform4f(u.uRing, ring.x, ring.y, e * Math.hypot(W, H) * 0.62, ring.t < 1 ? ring.power * (1 - ring.t) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ---- Boucle ----
  const gov = createFrameGovernor({
    maxFps: lite ? 60 : 120, dprMax, dprMin,
    start: coarse ? Math.min(dprMax, lite ? 1 : 1.25) : undefined, memoKey: lite || preview ? undefined : "ltd.gov.lattice",
    setDpr: (v) => { dpr = v; resize(); },
    onSlow: () => { if (!preview) reportSlowFrames(); },
  });
  // "Max" f tilifoun: 60 fps dima. Ghir hakka: 30 fps mli kolchi hani (batterie).
  const IDLE = coarse && !lite ? 1 / 64 : 1 / 32;
  let raf = 0, acc = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    acc += gov.tick(now);
    if (acc <= 0) return;
    // Hani (bla souris, bla mouja): 30 fps kafyin. Lamsa + scroll: 30 fps 7ta hiya, bach l-GPU yb9a l s-scroll dyal l-page.
    const busy = (ring.t < 1 && ring.dur < 2) || lift > 0.01 || (coarse ? held || now - lastInput < 700 : now - lastInput < 900 || now - lastScroll < 500);
    if (acc < IDLE && (!busy || (coarse && now - lastScroll < 140))) return;
    const dt = acc;
    acc = 0;
    t += dt;
    frame(dt);
  };
  let still: ReturnType<typeof setInterval> | undefined;
  const start = () => {
    // prefers-reduced-motion: mchhed tabt, kay-t3awd ghir m3a s-scroll / l-mood
    if (reduced) { frame(1); still = setInterval(() => { if (!document.hidden) frame(1); }, 600); }
    else { gov.reset(); acc = 0; raf = requestAnimationFrame(tick); }
  };
  const stop = () => { cancelAnimationFrame(raf); clearInterval(still); };
  const canRun = () => !document.hidden && (preview || (!getNourMood().still && !isNourHeld()));
  const sync = () => { stop(); if (canRun()) start(); };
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
    stop();
    offStill();
    clearInterval(measureId);
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointerup", onEnd);
    window.removeEventListener("pointercancel", onEnd);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    if (res) {
      gl.deleteProgram(res.main.p);
      gl.deleteProgram(res.sky.p);
      gl.deleteTexture(res.tex);
      gl.deleteTexture(res.skyTex);
      gl.deleteFramebuffer(res.fb);
      gl.deleteBuffer(res.buf);
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
};
