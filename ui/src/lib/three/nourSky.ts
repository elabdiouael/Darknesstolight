// "Sma dyal Nour" — background dyal t-tilifoun (PC kay-b9a 3la l-mchhed 3D l-kbir).
//
// Passe wa7da (triangle kay-ghetti l-écran), WebGL brut (bla scène, bla tone-mapping dyal three):
//  - nebula: fbm b domain-warp "m-bakiya" MERRA WA7DA f texture 512² (tileable) -> f kol frame ghir 2 lectures dyal texture
//  - aurora (sitara dyal dow kat-tmouj), njoum b 2 tabaqat (parallax m3a s-scroll, kay-lam3ou), chhab mn we9t l-we9t
//  - hilal (9mar), najma Rub el Hizb dhahabiya (mood.star), ard dyal zellige b perspective (kat-t7errek b chwiya)
//  - lamsa = mouja; tebdil dyal l-page = "warp" (dow + zoom); calm = kolchi kay-hdá
// FPS: canvas opaque, résolution adaptative (governor), 60 fps max (30 f Équilibré), frame mn jouj mli s-scroll khddam,
// pause f l-mushaf (still) / mode focus (hold) / onglet mkhbi.
import { consumeWarp, getNourMood, isNourHeld, onNourStill } from "./nourMood";
import { createFrameGovernor } from "./frameGovernor";
import { reportSlowFrames } from "@/lib/perf";

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

/* ---------- Bake: 4 champs tileables (R: nebula, G: lon, B: tafasil, A: khtout dyal l-aurora) ---------- */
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
  float n = fbm(x + 3.2 * r, P);
  float detail = fbm(x * 2.0 + r, P * 2.0);
  // Khtout dyal l-aurora: noise mjebbed 3la x (kay-t9ra b y tabet -> khtout 3amoudiya)
  float streak = fbm(vec2(vUv.x * 24.0, vUv.y * 3.0), 24.0);
  gl_FragColor = vec4(n, r.x, detail, streak);
}`;

/* ---------- L-mchhed (kol frame) ---------- */
const MAIN = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime, uScroll, uWarp, uCalm, uStar, uPulse, uLite;
uniform vec2 uTap;
uniform sampler2D uNeb;

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdBox(vec2 p, float r) { vec2 d = abs(p) - vec2(r); return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }

vec3 starLayer(vec2 p, float cells, float t, float amp) {
  vec2 g = p * cells;
  vec2 id = floor(g), f = fract(g) - 0.5;
  float r = h21(id);
  if (r < 0.62) return vec3(0.0);
  vec2 o = (vec2(h21(id + 1.7), h21(id + 9.1)) - 0.5) * 0.6;
  float d = length(f - o);
  float big = pow(h21(id + 3.3), 6.0);
  float rad = (0.9 + 2.2 * big) * cells / uRes.y;   // ~1-3 px
  float tw = 0.55 + 0.45 * sin(t * (0.8 + 2.6 * h21(id + 7.7)) + r * 50.0);
  float core = exp(-d * d / (rad * rad));
  float flare = big * 0.5 * (exp(-abs(f.x - o.x) * 90.0) + exp(-abs(f.y - o.y) * 90.0)) * exp(-d * 9.0);
  vec3 c = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.86, 0.6), step(0.84, h21(id + 4.4)));
  return c * (core + flare) * tw * amp;
}

void main() {
  float t = uTime;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2((vUv.x - 0.5) * asp, vUv.y - 0.5);     // y: -0.5 (ta7t) .. 0.5 (fo9)
  float px = 1.0 / uRes.y;
  float scr = uScroll;                                   // px dyal s-scroll
  float scrC = min(scr, 3000.0);                         // l-9mar / n-najma: parallax m7doud
  float calmK = 1.0 - 0.38 * uCalm;
  float hY = -0.2;                                       // l-ofo9

  // ---- Sma: dégradé ----
  vec3 col = mix(vec3(0.004, 0.022, 0.03), vec3(0.012, 0.04, 0.1), smoothstep(-0.5, 0.5, p.y));
  col += vec3(0.02, 0.07, 0.16) * exp(-abs(p.y - hY) * 7.0);           // dow dyal l-ofo9
  float sky = smoothstep(hY - 0.008, hY + 0.014, p.y);                 // s-sma kat-wsel 7tta l-ofo9 (bla 7zam k7el)

  // ---- Nebula (texture m-bakiya, jouj tabaqat b parallax) ----
  vec2 nuv = p * 0.62 * (1.0 - 0.12 * uWarp) + vec2(t * 0.0035, t * 0.0016 - scr * 0.00005);
  vec4 N = texture2D(uNeb, nuv);
  vec4 M = texture2D(uNeb, p * 1.35 + vec2(0.37 - t * 0.002, 0.11 - scr * 0.00011));
  float dens = smoothstep(0.38, 0.86, N.r) * (0.55 + 0.45 * M.b);
  vec3 neb = mix(vec3(0.05, 0.15, 0.45), vec3(0.02, 0.4, 0.38), smoothstep(0.3, 0.7, N.g));
  neb = mix(neb, vec3(0.34, 0.15, 0.58), smoothstep(0.55, 0.85, N.b) * 0.55);
  neb += vec3(0.95, 0.72, 0.34) * pow(dens, 3.0) * 0.4;
  col += neb * dens * 0.85 * sky * calmK * (1.0 + 0.6 * uWarp);

  // ---- Aurora: sitara kat-tmouj f l-fo9 ----
  if (uLite < 0.5) {
    float yc = 0.27 + 0.05 * sin(p.x * 2.3 + t * 0.22) + 0.03 * sin(p.x * 5.7 - t * 0.37) + scrC * 0.00002;
    float dy = p.y - yc;
    float band = exp(-dy * dy / (dy < 0.0 ? 0.004 : 0.016));
    float st = texture2D(uNeb, vec2(p.x * 0.42 + t * 0.006, 0.35 + p.y * 0.04)).a;
    float curtain = band * (0.15 + 1.6 * smoothstep(0.38, 0.78, st));
    vec3 aCol = mix(vec3(0.12, 0.95, 0.62), vec3(0.42, 0.36, 1.0), smoothstep(-0.03, 0.12, dy));
    col += aCol * curtain * 0.3 * calmK * sky;
  }

  // ---- Njoum (2 tabaqat, parallax) + chhab ----
  vec2 ps = p * (1.0 - 0.2 * uWarp);
  col += starLayer(ps + vec2(0.0, -scr * 0.00004), 34.0, t, 1.15) * sky;
  col += starLayer(ps + vec2(0.31, 0.17 - scr * 0.00012), 18.0, t * 1.3, 1.3) * sky;
  {
    float per = 11.0, k = floor(t / per), ph = fract(t / per) * per;
    if (ph < 0.9) {
      vec2 s0 = vec2((h21(vec2(k, 1.3)) - 0.5) * asp, 0.2 + 0.25 * h21(vec2(k, 7.1)));
      vec2 dir = normalize(vec2(-0.8 - 0.4 * h21(vec2(k, 2.2)), -0.45));
      vec2 head = s0 + dir * ph * 0.55;
      vec2 v = p - head;
      float along = dot(v, -dir), side = abs(dot(v, vec2(-dir.y, dir.x)));
      float tail = smoothstep(0.16, 0.0, along) * step(0.0, along) * exp(-side * side / (px * px * 2.5));
      col += vec3(0.85, 0.92, 1.0) * tail * (1.0 - ph / 0.9) * 0.9 * sky;
    }
  }

  // ---- Hilal (9mar) ----
  {
    vec2 m = vec2(asp * 0.26, 0.33 + scrC * 0.000015);
    float R = 0.042;
    float d1 = length(p - m) - R;
    float d2 = length(p - m - vec2(-0.017, 0.012)) - R * 0.94;
    float cres = max(d1, -d2);
    col += vec3(1.0, 0.9, 0.66) * smoothstep(px * 1.5, -px * 1.5, cres) * 0.95;
    col += vec3(0.012, 0.016, 0.026) * smoothstep(px, -px, d1) * step(0.0, cres);   // l-jiha l-mdalma (dow l-ard)
    col += vec3(0.95, 0.78, 0.45) * exp(-max(d1, 0.0) * 26.0) * 0.16;
    col += vec3(0.3, 0.45, 0.8) * exp(-max(d1, 0.0) * 6.0) * 0.06;
  }

  // ---- Najma Rub el Hizb (portail) ----
  float starK = uStar * calmK * sky;
  if (starK > 0.01) {
    vec2 c = vec2(0.0, 0.02 + scrC * 0.00002);
    vec2 q = rot(t * 0.06) * (p - c);
    float R = 0.115;
    float sd = min(sdBox(q, R), sdBox(rot(0.78539816) * q, R));
    float w = 0.0022;
    float line = smoothstep(w + px * 1.5, w, abs(sd));
    float inner = smoothstep(w + px * 1.5, w, abs(sdBox(q, R * 0.62)));
    float ringR = length(q);
    float ring = smoothstep(px * 1.5, 0.0, abs(ringR - R * 1.62) - 0.0012);
    float dots = smoothstep(0.35, 0.0, abs(fract(atan(q.y, q.x) * 7.6394 + t * 0.2) - 0.5) - 0.3) * smoothstep(px * 2.0, 0.0, abs(ringR - R * 1.9) - 0.002);
    float pulse = 0.85 + 0.15 * sin(t * 1.3);
    vec3 gold = vec3(1.0, 0.8, 0.42);
    col += gold * (line * 0.62 + inner * 0.22 + ring * 0.3 + dots * 0.36) * starK;
    col += gold * exp(-abs(sd) * 38.0) * 0.14 * pulse * starK;
    col += vec3(0.35, 0.65, 1.0) * exp(-ringR * 7.0) * 0.12 * starK;
  }

  // ---- Ofo9: 9obab w ma2adin (silhouette) — dow dyal s-sma 3la l-7rouf, w chi chbabek d-dow ----
  float yh = p.y - hY;
  // Dbab dyal l-ofo9: khiT rqi9 dyal d-dow (teal + dhahbi f l-west) 3la toul l-ofo9
  col += vec3(0.07, 0.2, 0.3) * exp(-abs(yh) * 70.0) * 0.55 * calmK;
  col += vec3(0.95, 0.66, 0.32) * exp(-abs(yh) * 110.0 - p.x * p.x * 9.0) * 0.16 * calmK;
  col += vec3(0.95, 0.62, 0.3) * exp(-(p.x * p.x * 40.0 + (yh - 0.02) * (yh - 0.02) * 260.0)) * 0.1 * calmK;   // dow dafi mor l-9obba
  if (yh > -0.006 && yh < 0.14) {
    float x = p.x, y = yh;
    // Sour b chrafat (merlons) — ghir f l-west, l-jnab kay-b9aw m7loulin 3la l-ofo9
    float hgt = (0.013 + 0.0042 * step(abs(fract(x * 64.0) - 0.5), 0.2)) * step(abs(x), 0.168);
    float dd = x / 0.052;
    hgt = max(hgt, (0.034 + 0.05 * sqrt(max(1.0 - dd * dd, 0.0))) * step(abs(x), 0.052));        // 9obba kbira (+ l-qa3ida dyalha)
    hgt = max(hgt, (0.075 + 0.02 * smoothstep(0.004, 0.0, abs(x))) * step(abs(x), 0.0028));        // hilal / 3amoud fo9 l-9obba
    float d2 = (x - 0.11) / 0.026, d3 = (x + 0.115) / 0.022;
    hgt = max(hgt, (0.022 + 0.026 * sqrt(max(1.0 - d2 * d2, 0.0))) * step(abs(x - 0.11), 0.026));
    hgt = max(hgt, (0.02 + 0.022 * sqrt(max(1.0 - d3 * d3, 0.0))) * step(abs(x + 0.115), 0.022));
    // Ma2adin: 3amoud + ras m-dbbab
    float m1 = abs(x - 0.068), m2 = abs(x + 0.072), m3 = abs(x - 0.175);
    hgt = max(hgt, step(m1, 0.0065) * (0.11 + 0.022 * (1.0 - m1 / 0.0065)));
    hgt = max(hgt, step(m2, 0.0065) * (0.105 + 0.022 * (1.0 - m2 / 0.0065)));
    hgt = max(hgt, step(m3, 0.005) * (0.07 + 0.016 * (1.0 - m3 / 0.005)));
    float sil = smoothstep(px * 1.2, -px * 1.2, y - hgt) * step(-0.004, y) * step(0.0001, hgt);
    vec3 silCol = vec3(0.004, 0.012, 0.026);
    float rim = exp(-abs(y - hgt) / (px * 2.5)) * step(-0.004, y) * step(0.0001, hgt) * 0.5;
    // Chbabek m-9ewssin (arches) b dow dafi, ghir chi w7din m-ch3oulin
    float wx = (fract(x * 40.0) - 0.5) / 0.17;
    float win = step(abs(wx), 1.0) * step(0.0032, y) * step(y, 0.0074 + 0.0026 * sqrt(max(1.0 - wx * wx, 0.0)))
      * step(abs(x), 0.16) * step(0.058, abs(x)) * step(0.4, h21(vec2(floor(x * 40.0), 3.0)));
    col = mix(col, silCol, sil);
    col += vec3(0.35, 0.6, 1.0) * rim * 0.22 * sky;
    col += vec3(1.0, 0.72, 0.36) * win * 0.85 * sil * (0.82 + 0.18 * sin(t * 0.7 + x * 40.0));
  }

  // ---- L-ard: zellige b perspective ----
  if (p.y < hY) {
    float dy = max(hY - p.y, 0.0005);
    float z = 0.3 / dy;
    vec2 g = vec2(p.x * z, z + t * 0.12 + scr * 0.0009) * 2.2;
    vec2 gd = vec2(g.x + g.y, g.x - g.y) * 0.70710678;
    float wpx = max(z, 0.3 / (dy * dy)) * 2.2 * px * 1.2;
    vec2 f1 = abs(fract(g) - 0.5), f2 = abs(fract(gd) - 0.5);
    float l1 = 1.0 - smoothstep(0.0, wpx, 0.5 - max(f1.x, f1.y));
    float l2 = 1.0 - smoothstep(0.0, wpx * 0.75, 0.5 - max(f2.x, f2.y));
    float node = exp(-dot(fract(g) - 0.5, fract(g) - 0.5) * 60.0);
    float fade = smoothstep(0.0, 0.09, dy) * exp(-z * 0.08);
    vec3 fl = vec3(0.18, 0.8, 0.76) * l1 * 0.5 + vec3(0.95, 0.75, 0.38) * l2 * 0.26 + vec3(1.0, 0.85, 0.5) * node * 0.16;
    col += fl * fade * calmK;
    // ana3kas dyal n-najma / l-hilal f l-ard
    col += vec3(1.0, 0.78, 0.4) * exp(-(p.x * p.x * 26.0 + (p.y - hY + 0.05) * (p.y - hY + 0.05) * 260.0)) * 0.22 * (0.35 + uStar * calmK);
    col *= 1.0 - 0.35 * smoothstep(0.0, 0.3, dy);
  }

  // ---- Mouja dyal l-lamsa ----
  if (uPulse < 1.0) {
    float rr = length(p - uTap) - uPulse * 0.55;
    col += vec3(0.4, 0.95, 0.85) * exp(-rr * rr / 0.00012) * (1.0 - uPulse) * 0.5;
  }

  // ---- Warp (tebdil l-page) ----
  col += vec3(0.25, 0.45, 0.9) * uWarp * 0.12 * exp(-length(p) * 3.0);

  // ---- Vignette + tone + dither ----
  vec2 vv = vUv - 0.5;
  col *= 1.0 - 0.5 * pow(length(vv * vec2(1.1, 1.0)) * 1.3, 2.2);
  col = 1.0 - exp(-col * 1.15);
  col += (h21(gl_FragCoord.xy + fract(t * 7.0)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

const damp = (cur: number, target: number, lambda: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

const compile = (gl: WebGLRenderingContext, vs: string, fs: string) => {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const p = gl.createProgram()!;
  const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  return p;
};

/**
 * Kay-rkkeb s-sma f `mount` w kay-rejje3 l-fonction dyal t-tanḍif.
 * Rejje3 `null` ila WebGL ma kaynch (l-appelant kay-b9a 3la l-background CSS).
 */
export const mountNourSky = (mount: HTMLElement, { lite, reduced }: { lite: boolean; reduced: boolean }): (() => void) | null => {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", premultipliedAlpha: false })
    ?? (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
  if (!gl) return null;
  mount.appendChild(canvas);

  // Résolution: 7ta 2x (Max) / 1.25x (Équilibré); l-governor kay-n9es / kay-zid 7sab l-GPU
  const dprMax = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2);
  const dprMin = Math.min(dprMax, 0.75);
  let dpr = dprMax;
  let W = 0, H = 0;

  type GLRes = { main: WebGLProgram; bake: WebGLProgram; tex: WebGLTexture; buf: WebGLBuffer; u: Record<string, WebGLUniformLocation | null> };
  let res: GLRes | null = null;

  const init = (): GLRes => {
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Bake dyal n-nebula (merra wa7da, ~1 ms f GPU)
    const bake = compile(gl, VERT, BAKE);
    const S = 512;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, S, S);
    gl.useProgram(bake);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);

    const main = compile(gl, VERT, MAIN);
    gl.useProgram(main);
    const u: GLRes["u"] = {};
    for (const n of ["uRes", "uTime", "uScroll", "uWarp", "uCalm", "uStar", "uPulse", "uLite", "uTap", "uNeb"]) u[n] = gl.getUniformLocation(main, n);
    gl.uniform1i(u.uNeb, 0);
    gl.uniform1f(u.uLite, lite ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    return { main, bake, tex, buf, u };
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

  // ---- Interactions / mood ----
  let scroll = window.scrollY, scrollS = scroll, lastScroll = -1e9;
  let calm = getNourMood().calm ? 1 : 0, star = getNourMood().star ? 1 : 0, warp = 0;
  let pulse = 1;
  const tap = { x: 0, y: 0 };
  const onScroll = () => { scroll = window.scrollY; lastScroll = performance.now(); };
  const onDown = (e: PointerEvent) => {
    const h = Math.max(1, window.innerHeight);
    tap.x = (e.clientX - window.innerWidth / 2) / h;
    tap.y = 0.5 - e.clientY / h;
    pulse = 0;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  const onResize = () => { resize(); if (reduced) frame(0); };
  window.addEventListener("resize", onResize);

  let t = 0;
  const frame = (dt: number) => {
    if (!res) return;
    const m = getNourMood();
    calm = damp(calm, m.calm ? 1 : 0, 2.2, dt);
    star = damp(star, m.star ? 1 : 0, 2.8, dt);
    warp = Math.max(warp * Math.exp(-2.4 * dt), consumeWarp());
    scrollS = damp(scrollS, scroll, 9, dt);
    if (pulse < 1) pulse = Math.min(1, pulse + dt / 1.6);
    const u = res.u;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uScroll, scrollS); // px CSS
    gl.uniform1f(u.uWarp, warp);
    gl.uniform1f(u.uCalm, calm);
    gl.uniform1f(u.uStar, star);
    gl.uniform1f(u.uPulse, pulse);
    gl.uniform2f(u.uTap, tap.x, tap.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ---- Boucle ----
  const gov = createFrameGovernor({
    maxFps: lite ? 30 : 60, dprMax, dprMin, allowHalf: !lite,
    start: lite ? 1 : Math.min(dprMax, 1.5), memoKey: lite ? undefined : "ltd.gov.sky",
    setDpr: (v) => { dpr = v; W = 0; resize(); },
    onSlow: () => { reportSlowFrames(); },
  });
  let raf = 0, skipOdd = 0, carry = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    let dt = gov.tick(now);
    if (dt <= 0) return;
    // S-scroll khddam: frame mn jouj (l-7araka dyal s-sma b9ia9a), l-GPU l s-scroll dyal l-page
    if (now - lastScroll < 140 && (skipOdd ^= 1)) { carry += dt; return; }
    dt += carry; carry = 0;
    t += dt;
    frame(dt);
  };
  let still: ReturnType<typeof setInterval> | undefined;
  const start = () => {
    if (reduced) { frame(1); still = setInterval(() => { if (!document.hidden) frame(1); }, 600); }
    else { gov.reset(); raf = requestAnimationFrame(tick); }
  };
  const stop = () => { cancelAnimationFrame(raf); clearInterval(still); };
  const canRun = () => !document.hidden && !getNourMood().still && !isNourHeld();
  const onVis = () => { stop(); if (canRun()) start(); };
  const offStill = onNourStill(onVis);
  document.addEventListener("visibilitychange", onVis);

  // Context perdu (iOS f l-arrière-plan): n-3awdou nbniw kolchi mli y-rje3
  const onLost = (e: Event) => { e.preventDefault(); stop(); res = null; };
  const onRestored = () => { try { res = init(); W = 0; resize(); onVis(); } catch { /* yb9a CSS */ } };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  if (canRun()) start();
  else if (!document.hidden) frame(0); // frame wa7da daba (t-t7dder t7t s-splash)

  return () => {
    stop();
    offStill();
    document.removeEventListener("visibilitychange", onVis);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("resize", onResize);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    if (res) {
      gl.deleteProgram(res.main);
      gl.deleteProgram(res.bake);
      gl.deleteTexture(res.tex);
      gl.deleteBuffer(res.buf);
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
};
