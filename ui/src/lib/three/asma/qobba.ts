// "L-qobba": nti f west bit mdewwer b qobba, w l-7it kamel dayr bik b 99 njma. Kol njma = smiya mn asma2 Allah l-7osna.
//  - Chrit wa7ed kay-tla3 b7al sellem dayr (33 njma f kol dawra x 3 = 99, b7al s-sebha): `s` = fin wselna fih (0 .. 98), l-yed kat-dewwer w l-3in kat-tla3 m3ah
//  - Kol njma = khlwa f l-7it b zjaj f l-9a3 (3om9 7a9i9i: l-pixel kay-7seb fin kay-wsel ch-chou3a3) w itar d n7as (geometrie). M7fouda = z-zjaj kay-dwi
//  - S-smiyat: 7rof mn l-font dyal l-mushaf -> SDF f atlas wa7ed; li 9eddamek kat-t-3awd b di99a kbira
//  - Gebs, n7as, zjaj, zellige w m9arnas: tsawer m-rsomin b Blender (tools/qobba, public/qobba), wa7da l kol khlya, w kat-t3awed. D-dow d njma 3la jiranha 7ta howa m-rsom
//  - L-ard rkham m-saqqel: l-3aks dyal l-7it m-7soub f nefs l-pixel (nefs l-fonction `wall`), bla rasma tanya
import { BufferAttribute, BufferGeometry, DataTexture, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NearestFilter, PerspectiveCamera, PlaneGeometry, Points, RedFormat, RepeatWrapping, Scene, Texture, UnsignedByteType, Vector3 } from "three";
import { GOLD, P2, bakeRelief, clamp, damp, ease, fontsReady, mix, sweep } from "../kit";
import type { StageMake, StagePiece } from "../stage";
import { toolbox } from "../today/studio";
import { makeVeil } from "../veil";

export interface QobbaData { names: string[]; learned: number[]; /** njma li 9eddamna (0 .. 98) */ at: number; /** kay-tzad kol merra bghina n-mchiw l `at` */ go: number; /** njma jdida (1 .. 99) w ch7al mn merra */ fresh: number; flash: number; rtl: boolean; /** px mghettiyin b l-ktaba */ top: number; bottom: number }

const R = 3, TURN = 33, STEP = (Math.PI * 2) / TURN, CELL = R * STEP, BACK = 2.5, FLOOR = -1.12, SPRING = 2.98, FIELD = 2.16, DADO = -0.42, OCULUS = 0.5, DOME = 2.35, COLS = 10, N = 99;
const yOf = (s: number) => (CELL * s) / TURN;

/** Chno kayn f l-7it f (zawya, 3louw). `rd`: ch-chou3a3 b n-nisba l l-7it (x: 3la l-3ard, y, z: l-barra) */
const WALL = /* glsl */ `
uniform sampler2D uNames, uBig, uLitT, uWall, uGlow, uGlass, uZel; uniform float uTime, uDir, uFull, uAim, uAimOn, uBigAt, uFlashAt, uFlash, uSeen;
const float TURN = ${TURN}.0, CELL = ${CELL.toFixed(6)}, PI2 = 6.28318531;
float litAt(float n) { return n < -0.5 || n > 98.5 ? 0.0 : texture2D(uLitT, vec2((n + 0.5) / 128.0, 0.5)).r; }
vec2 dX, dY; // farq d l-blassa (b l-khlya) bin jouj pixelat: bach l-mipmap ykoun s7i7 7ta f l-khett fin kat-sali d-dawra
vec3 base(vec3 c) { return -log(1.0 - min(c, 0.985)) / 1.5; }
vec3 glowAt(vec2 q) { vec2 a = abs(q); return max(a.x, a.y) > 0.99 ? vec3(0.0) : base(textureGrad(uGlow, q * 0.5 + 0.5, dX * 0.5, dY * 0.5).rgb); }
/** Dow d l-jara: mtfia = 0 9raya */
vec3 lend(vec2 q, float n) { float k = litAt(n); return k > 0.001 ? glowAt(q) * k : vec3(0.0); }
vec3 paneAt(vec2 q, float side) { vec2 p = clamp(q + 0.5, 0.012, 0.988); return base(textureGrad(uGlass, vec2((p.x + side) * 0.5, p.y), dX * vec2(0.5, 1.0), dY * vec2(0.5, 1.0)).rgb); }
float named(float n) { return step(-0.5, n) * step(n, 98.5); }
float sdf(vec2 q, float n, float w) {                         // 7rof: + dakhel (nisbatan l l-khlya)
  vec2 p = clamp(q + 0.5, 0.004, 0.996);
  if (abs(n - uBigAt) < 0.5) return (texture2D(uBig, p).r - 0.5) * 0.10;
  vec2 c = vec2(mod(n, ${COLS}.0), floor(n / ${COLS}.0)); return (texture2D(uNames, (c + p) / ${COLS}.0).r - 0.5) * 0.10;
}
vec3 gems(vec2 p, float s) { vec2 g = p * s, i = floor(g + 0.5); vec2 f = g - i; float h = hash21(i); return vec3(h, max(abs(f.x), abs(f.y)), h); }
// col: loun; e: dow dyalha; nrm: mayl s-sat7
void wallAt(vec2 g, vec3 rd, float detail, out vec3 col, out vec3 e, out vec3 nrm, out float gloss) {
  float y = g.y; e = vec3(0.0); nrm = vec3(0.0, 0.0, 1.0); gloss = 0.25; float aa = max(fwidth(g.y), 1e-4);
  vec3 gold = vec3(0.86, 0.60, 0.25);
  // l-ma7al f t-tswira d l-7it: mettasel bin l-khlyat (bla khett f l-mafasil), w kan-khtarou l-wejh li ma kay-9te3-ch f akher d-dawra
  float w1 = g.x * TURN / PI2, w2 = w1 < 0.0 ? w1 + TURN : w1; float wu = fwidth(w1) < fwidth(w2) + 0.5 ? w1 : w2; vec3 wall_ = texture2D(uWall, vec2(wu, y / CELL - wu * uDir / TURN) + 0.5).rgb;
  if (y < ${DADO.toFixed(3)}) {                                        // zellige t7t
    vec2 p = vec2(g.x * TURN / PI2 * ${(68 / 66).toFixed(5)}, (y - ${DADO.toFixed(3)}) / CELL) * 0.5; col = base(textureGrad(uZel, p, dX * 0.5, dY * 0.5).rgb) * 1.25; gloss = 0.7;
    float b = smoothstep(${DADO.toFixed(3)} - 0.075, ${DADO.toFixed(3)} - 0.055, y); float bt = clamp((y - ${DADO.toFixed(3)} + 0.075) / 0.075, 0.0, 1.0); vec3 bar = vec3(0.52, 0.29, 0.085) * (0.35 + 1.5 * pow(sin(bt * 3.14159), 2.0)) + vec3(1.0, 0.72, 0.34) * 0.55 * smoothstep(0.10, 0.0, abs(bt - 0.66)); bar *= 0.75 + 0.25 * smoothstep(0.10, 0.20, abs(fract(g.x * TURN / PI2 * 6.0) - 0.5)); col = mix(col, bar, b); return;
  }
  // Chebka li kat-tla3: n = nemrat n-njma
  float u = g.x * TURN / PI2 * uDir, v = y / CELL - u / TURN; vec2 c = vec2(floor(u + 0.5), 0.0); v = y / CELL - u / TURN; c.y = floor(v + 0.5); vec2 q = vec2((u - c.x) * uDir, v - c.y); float n = c.x + TURN * c.y, is = named(n), on = litAt(n);
  // 7afat l-7it l-fo9aniya: chrit d dhab
  float s0 = star8(q, 0.330), px = aa / CELL;
  vec3 cross_ = base(wall_) * 1.12;
  // Dow dyal n-njoum l-m7foudin kay-wsel l jiranhom (m-rsom f dow.webp)
  vec2 sg = vec2(q.x < 0.0 ? -1.0 : 1.0, q.y < 0.0 ? -1.0 : 1.0); float nx = n + sg.x * uDir, ny = n + sg.y * TURN; vec3 glow_ = on > 0.001 ? glowAt(q) * on : vec3(0.0);
  if (detail > 0.5) glow_ += lend(q - vec2(sg.x, 0.0), nx) + lend(q - vec2(0.0, sg.y), ny) + lend(q - sg, ny + sg.x * uDir);
  e += glow_ * 1.15;
  col = cross_;
  if (s0 < 0.0) { e = vec3(0.0);
    // ---- Dakhel n-njma: z-zjaj f l-9a3 d l-khlwa ----
    float deep = 0.115; vec2 slide = rd.xy / max(rd.z, 0.25) * deep * detail; vec2 q1 = q + slide; float s1 = star8(q1, 0.312);
    if (s1 > 0.0) {                                                // jnab l-khlwa
      float t = clamp(-s0 / max(1e-3, s1 - s0), 0.0, 1.0); col = mix(cross_ * 1.4 + vec3(0.02, 0.012, 0.004), vec3(0.012, 0.050, 0.034), t * 0.8); e = vec3(1.0, 0.60, 0.22) * on * (0.12 + 0.75 * t) * 0.8; gloss = 0.35;
    } else {
      float rim = smoothstep(-0.05, 0.0, s1), r = length(q1), h = hash21(vec2(n, 3.7));
      float beat = 0.94 + 0.06 * sin(uTime * 1.3 + n * 1.7), t16 = floor(hash21(vec2(n, 1.3)) * 4.0) * 1.5707963; vec2 qr = mat2(cos(t16), -sin(t16), sin(t16), cos(t16)) * q1; // kol njma zjajha m-dowwer bo7dha
      col = paneAt(qr, 0.0) * 0.85 * (1.0 - on); e = paneAt(qr, 1.0) * on * (0.62 + 0.42 * exp(-r * r * 20.0)) * beat;
      e += vec3(0.10, 0.42, 0.34) * (1.0 - on) * pow(max(0.0, 1.0 - abs(q1.x * 0.8 + q1.y - 0.16 + (rd.x + rd.y) * 0.5) * 5.0), 2.0) * 0.16;
      float aim = uAimOn * (1.0 - smoothstep(0.3, 0.9, abs(n - uAim)));
      e += vec3(0.05, 0.34, 0.24) * aim * (1.0 - on) * (0.35 + 0.65 * smoothstep(0.34, 0.1, r)) * 0.55;
      if (is > 0.5 && detail < 0.5) {} else if (is > 0.5) {      // l-3aks f l-ard: bla smiyat (asma2 Allah ma kay-t-7ettou-ch 3la l-ard). S-smiya: 7rof n7as (mtfia) wla k7al b7al r-rssas 9eddam d-dow
        float d = sdf(q1 / 0.72, n, px), w = max(px * 0.75, 0.0022), ink = smoothstep(-w, w, d) * smoothstep(n - 4.0, n, uSeen);
        float sh = smoothstep(-0.02, 0.02, sdf((q1 + vec2(0.008, 0.012)) / 0.72, n, px)) * smoothstep(n - 4.0, n, uSeen);
        vec3 leaf_ = mix(vec3(0.95, 0.72, 0.34), vec3(1.0, 0.90, 0.62), aim);
        col *= 1.0 - 0.5 * sh * (1.0 - on); e *= mix(1.0, 0.72, sh); 
        col = mix(col, mix(leaf_, vec3(0.055, 0.022, 0.004), on), ink); e = mix(e, mix(leaf_ * (0.34 + 0.40 * aim), vec3(0.0), on), ink); nrm.xy -= vec2(0.0, 0.5) * ink * (1.0 - smoothstep(0.0, 0.012, d)) * (1.0 - on);
      }
      col *= 1.0 - 0.55 * rim * (1.0 - on); e *= 1.0 - 0.35 * rim; gloss = 0.9;
      float fl = uFlash * (1.0 - smoothstep(0.5, 0.9, abs(n - uFlashAt))); e += vec3(1.0, 0.85, 0.5) * fl * 1.6;
    }
  }
  // Mouja d dow mli njma jdida kat-tche3el
  if (uFlash > 0.001) { float fa = uFlashAt, du = mod(u - mod(fa, TURN) + TURN * 0.5, TURN) - TURN * 0.5; float dist = length(vec2(du, y / CELL - fa / TURN)); e += vec3(1.0, 0.72, 0.30) * uFlash * exp(-pow((dist - (1.0 - uFlash) * 14.0) * 0.8, 2.0)) * 0.7; }
  float top = smoothstep(${FIELD.toFixed(3)} - 0.085, ${FIELD.toFixed(3)} - 0.070, y); if (top > 0.0) { float bt = clamp((y - ${(FIELD - 0.085).toFixed(3)}) / 0.085, 0.0, 1.0); col = mix(col, vec3(0.52, 0.29, 0.085) * (0.35 + 1.5 * pow(sin(bt * 3.14159), 2.0)) + vec3(1.0, 0.72, 0.34) * 0.5 * smoothstep(0.10, 0.0, abs(bt - 0.4)), top); e *= 1.0 - top; gloss = 0.5; }
}
/** Dow d l-bit: mn l-fo9 (l-3in d l-qobba) + mn n-njoum */
vec3 room(vec3 P, vec3 N) { vec3 L = vec3(0.0, ${(SPRING + DOME).toFixed(2)}, 0.0) - P; float r2 = dot(L, L); L /= sqrt(r2); return vec3(0.98, 0.95, 0.80) * max(dot(N, L), 0.0) * 20.0 / (3.0 + r2) + mix(vec3(0.44, 0.60, 0.48), vec3(0.86, 0.68, 0.40), uFull * 0.7) * (0.62 + 0.38 * N.y); }`;

const CYL_V = /* glsl */ `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const CYL_F = WALL + /* glsl */ `
varying vec3 vP;
void main() {
  float th = atan(vP.x, -vP.z); vec3 N = normalize(vec3(-vP.x, 0.0, -vP.z)), T = vec3(cos(th), 0.0, sin(th)), V = normalize(vP - cameraPosition); vec3 rd = vec3(dot(V, T), V.y, dot(V, -N));
  dX = vec2(dot(dFdx(vP), T), dFdx(vP.y)) / CELL; dY = vec2(dot(dFdy(vP), T), dFdy(vP.y)) / CELL;
  vec3 col, e, n; float gloss; wallAt(vec2(th, vP.y), rd, 1.0, col, e, n, gloss); vec3 M = normalize(N + T * n.x + vec3(0.0, n.y, 0.0));
  vec3 c = col * (0.42 + 0.50 * room(vP, M)); vec3 H = reflect(V, M); c += vec3(1.0, 0.86, 0.58) * gloss * 0.05 * pow(max(H.y, 0.0), 6.0);
  c *= 0.62 + 0.38 * smoothstep(${FLOOR.toFixed(2)}, ${(FLOOR + 0.5).toFixed(2)}, vP.y); c *= 1.0 - 0.35 * smoothstep(${(FIELD - 0.35).toFixed(2)}, ${FIELD.toFixed(2)}, vP.y);
  gl_FragColor = vec4(ton(c + e) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
/** L-ard: najma d rkham, w birka f l-west. L-3aks: ch-chou3a3 -> l-7it, nichan */
const FLOOR_F = WALL + /* glsl */ `
varying vec3 vP;
void main() {
  vec2 p = vP.xz; float r = length(p), a = atan(p.x, p.y); vec3 V = normalize(vP - cameraPosition), N = vec3(0.0, 1.0, 0.0);
  float k = PI2 / 16.0, f = abs(mod(a + k * 0.5, k) - k * 0.5), aa = fwidth(r) + 1e-4; vec2 q = vec2(cos(f), sin(f)) * r;
  float pool = star8(p, 0.62), lip = star8(p, 0.70); vec3 col; float mir = 0.34;
  col = base(texture2D(uZel, p * 0.62).rgb) * 0.95;
  float band = abs(r - 2.62) - 0.10; if (band < 0.0) { float u = abs(fract(a / PI2 * 66.0) - 0.5), v = (r - 2.62) / 0.10, d = max(u * 2.0 * 0.9, abs(v)) ; col = mix(vec3(0.010, 0.060, 0.042), vec3(0.020, 0.150, 0.100), smoothstep(1.0, 0.6, d)); float s = abs(u * 1.7 + abs(v) * 0.85 - 0.55); col = mix(col, vec3(0.74, 0.46, 0.15), smoothstep(0.12, 0.05, s)); col = mix(col, vec3(0.80, 0.50, 0.17) * (0.5 + 0.8 * smoothstep(0.80, 0.9, abs(v))), smoothstep(0.78, 0.82, abs(v))); }
  if (lip < 0.0) { float t = clamp(-lip / 0.08, 0.0, 1.0), h = sin(t * 3.14159); col = vec3(0.62, 0.36, 0.11) * (0.25 + 1.25 * h * h) + vec3(0.9, 0.62, 0.25) * 0.7 * smoothstep(0.62, 0.72, t) * smoothstep(0.84, 0.74, t); mir = 0.35; }
  if (pool < 0.0) { float t = uTime; vec2 g = p * 9.0; float d0 = length(p); N.xz += 0.014 * vec2(vnoise(g + t) - 0.5, vnoise(g.yx - t * 0.8) - 0.5) + normalize(p + 1e-4) * 0.020 * sin(d0 * 46.0 - t * 5.0) * exp(-d0 * 3.4); N = normalize(N); mir = 0.9; col = vec3(0.004, 0.050, 0.038); }
  col *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.05, abs(lip)));
  vec3 Rr = reflect(V, N); float A = dot(Rr.xz, Rr.xz), B = dot(p, Rr.xz), C = dot(p, p) - ${(R * R).toFixed(2)}, t = (-B + sqrt(max(B * B - A * C, 0.0))) / A; vec3 hit = vP + Rr * t;
  vec3 ht = normalize(vec3(-hit.z, 0.0, hit.x)); dX = vec2(dot(dFdx(hit), ht), dFdx(hit.y)) / CELL; dY = vec2(dot(dFdy(hit), ht), dFdy(hit.y)) / CELL; vec3 c2, e2, n2; float g2; vec3 rc = vec3(0.0);
  if (hit.y < ${FIELD.toFixed(2)}) { wallAt(vec2(atan(hit.x, -hit.z), hit.y), vec3(0.0, 0.0, 1.0), 0.0, c2, e2, n2, g2); rc = c2 * room(hit, normalize(vec3(-hit.x, 0.0, -hit.z))) + e2; } else rc = vec3(0.55, 0.48, 0.32) * 0.35;
  float fres = mir * (0.25 + 0.75 * pow(1.0 - max(dot(-V, N), 0.0), 3.0)); vec3 c = col * room(vP, vec3(0.0, 1.0, 0.0)) * (0.55 + 0.45 * smoothstep(3.0, 2.2, r)) + rc * fres * 1.15;
  c += vec3(1.0, 0.92, 0.70) * 0.12 * exp(-r * r * 1.5);
  gl_FragColor = vec4(ton(c) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
/** L-qobba: chebka d m3ayyenat li kat-dya9 l l-fo9, f kol wa7ed najma m-tqouba */
const DOME_F = /* glsl */ `
varying vec3 vP, vN; varying vec2 vUv; uniform float uFull, uTime; uniform sampler2D uDome;
void main() {
  float a = vUv.x * 22.0, t = vUv.y, k = -log(1.0 - t * 0.80) * 5.2, aw = 1.4 * (fwidth(k) + 1e-4); vec2 d = vec2(a + k, a - k), f = fract(d) - 0.5; vec2 id = floor(d);
  float net = min(0.5 - abs(f.x), 0.5 - abs(f.y)), line = 1.0 - smoothstep(0.030, 0.030 + aw, net), st = star8(vec2(f.x, f.y), 0.16), hole = 1.0 - smoothstep(-aw, aw, st), h = hash21(id + 2.0);
  vec3 gold = vec3(0.86, 0.60, 0.25), N = normalize(vN), V = normalize(vP - cameraPosition); if (dot(N, V) > 0.0) N = -N;
  vec2 gx = dFdx(vec2(k)) , gy = dFdy(vec2(k)); vec2 ax = vec2(dFdx(a)), ay = vec2(dFdy(a)); if (abs(ax.x) > 4.0) ax = vec2(0.0); if (abs(ay.x) > 4.0) ay = vec2(0.0); vec3 col = -log(1.0 - min(textureGrad(uDome, f + 0.5, ax + gx * vec2(1.0, -1.0), ay + gy * vec2(1.0, -1.0)).rgb, 0.985)) / 1.5 * 1.7;
  vec3 L = mix(vec3(0.34, 0.42, 0.33), vec3(0.80, 0.60, 0.32), uFull * 0.7) * (0.75 + 0.6 * t); vec3 c = col * L + gold * line * 0.45 * pow(max(dot(reflect(V, N), normalize(vec3(0.0, 1.0, 0.3))), 0.0), 3.0);
  c = mix(c, vec3(0.98, 0.93, 0.72) * (0.85 + 0.25 * sin(uTime * 0.7 + h * 30.0)), hole * smoothstep(0.02, 0.10, t)); c += vec3(1.0, 0.94, 0.74) * smoothstep(0.55, 1.0, t) * 0.55;
  gl_FragColor = vec4(ton(c) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
/** M9arnas: 3 stoura d khlwat, kol ster kharej 3la li t7to */
const MUQ_F = /* glsl */ `
varying vec3 vP, vN; varying vec2 vUv; varying float vS; uniform float uFull; uniform sampler2D uMuq;
void main() { vec3 N = normalize(vN), V = normalize(vP - cameraPosition); if (dot(N, V) > 0.0) N = -N; vec2 uv = vec2(vUv.x * 33.0 + 0.5, (vP.y - ${FIELD.toFixed(3)}) / ${(SPRING - FIELD).toFixed(3)});
  vec3 c = -log(1.0 - min(texture2D(uMuq, uv).rgb, 0.985)) / 1.5; c *= mix(vec3(1.0), vec3(1.45, 1.12, 0.80), uFull * 0.6) * (0.85 + 0.35 * vS); gl_FragColor = vec4(ton(c), 1.0); }`;
/** Itar d n7as dayr b kol njma */
const RIM_V = /* glsl */ `attribute float aN; varying vec3 vP, vN; varying float vI; void main() { vI = aN; vec4 w = instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const RIM_F = /* glsl */ `
varying vec3 vP, vN; varying float vI; uniform sampler2D uLitT, uDhab; uniform float uAim, uAimOn, uFull;
void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; float on = vI < -0.5 || vI > 98.5 ? 0.0 : texture2D(uLitT, vec2((vI + 0.5) / 128.0, 0.5)).r, aim = uAimOn * (1.0 - smoothstep(0.3, 0.9, abs(vI - uAim)));
  float th = atan(vP.x, -vP.z); vec3 T = vec3(cos(th), 0.0, sin(th)), O = normalize(vec3(-vP.x, 0.0, -vP.z)); vec3 m = vec3(dot(N, T), N.y, dot(N, O));
  vec3 c = -log(1.0 - min(texture2D(uDhab, m.xy * 0.485 + 0.5).rgb, 0.985)) / 1.5 * (0.95 + 0.25 * uFull) + ${GOLD} * (on * 0.42 + aim * 0.55) + ${GOLD} * 0.5 * pow(max(dot(N, normalize(V + vec3(0.0, 1.2, 0.0))), 0.0), 20.0); gl_FragColor = vec4(ton(c), 1.0); }`;

const star = (k: number): P2[] => Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2, r = i % 2 ? k * 0.7654 : k; return [Math.sin(t) * r, Math.cos(t) * r] as const; });

/** Sat7 m-7soub: f(u, v) -> [x, y, z, dell] ; normales 3addiya */
const surface = (nu: number, nv: number, f: (u: number, v: number) => readonly [number, number, number, number]) => {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), s = new Float32Array((nu + 1) * (nv + 1)), uv = new Float32Array((nu + 1) * (nv + 1) * 2), ix: number[] = [];
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const q = f(i / nu, j / nv); pos.set([q[0], q[1], q[2]], k * 3); s[k] = q[3]; uv.set([i / nu, j / nv], k * 2); if (i && j) { const a = k - nu - 2, b = k - nu - 1, c = k - 1; ix.push(a, b, k, a, k, c); } }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("uv", new BufferAttribute(uv, 2)); g.setAttribute("aS", new BufferAttribute(s, 1)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
const around = (u: number, r: number, y: number) => { const t = u * Math.PI * 2; return [Math.sin(t) * r, y, -Math.cos(t) * r] as const; };

/** S-smiya f khlya wa7da: 1, 2 wla 3 stoura, b l-kobr li kay-wse3 dakhel n-njma */
const write = (c: CanvasRenderingContext2D, text: string) => {
  const words = text.split(" "), M = words.length > 1 && text.length > 14 ? Math.min(3, words.length) : 1, lines: string[] = [];
  if (M === 1) lines.push(text); else { let best = 1e9; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(" "), b = words.slice(i).join(" "); c.font = '100px "Amiri Quran", "Amiri", serif'; const w = Math.max(c.measureText(a).width, c.measureText(b).width); if (w < best) { best = w; lines.splice(0, 9, a, b); } } }
  c.font = '100px "Amiri Quran", "Amiri", serif'; c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "alphabetic";
  const box = lines.map((l) => c.measureText(l)), w = Math.max(...box.map((m) => m.actualBoundingBoxLeft + m.actualBoundingBoxRight)), hs = box.map((m) => [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent] as const), gap = 12, h = hs.reduce((n, [a, b]) => n + a + b, 0) + gap * (lines.length - 1);
  // Mestatil (w, h) dakhel dayra d n-njma
  const k = Math.min(0.94 / w, 0.80 / h, 1 / Math.hypot(w, h * 1.05)); c.save(); c.translate(0.5, 0.5); c.scale(k, k); let y = -h / 2;
  lines.forEach((l, i) => { y += hs[i][0]; const m = box[i]; c.fillText(l, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y); y += hs[i][1] + gap; }); c.restore();
};
const RANGE = 0.05;
/** SDF (0.5 = 7afa) f Uint8 */
const letters = (text: string, px: number) => { const r = bakeRelief(1, 1, px, (c) => write(c, text)), src = r.tex.image.data as unknown as Uint16Array, out = new Uint8Array(px * px); r.tex.dispose();
  for (let i = 0; i < out.length; i++) { const h = src[i], ex = (h >> 10) & 31, m = h & 1023, v = (h & 32768 ? -1 : 1) * (ex ? (1 + m / 1024) * 2 ** (ex - 15) : (m / 1024) * 2 ** -14); out[i] = Math.round(clamp(0.5 + v / (2 * RANGE)) * 255); } return out; };
const field = (px: number, data = new Uint8Array(px * px)) => { const t = new DataTexture(data, px, px, RedFormat, UnsignedByteType); t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; return t; };

const PICS = ["7it", "dow", "zjaj", "zellij", "qobba", "m9arnas", "dhab"] as const;
export type QobbaPics = Record<(typeof PICS)[number], HTMLImageElement>;
const photo = (n: string) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(n)); im.src = `/qobba/${n}.webp`; });
export const loadQobba = async () => { const all = await Promise.all(PICS.map(photo)); return makeQobba(Object.fromEntries(PICS.map((n, i) => [n, all[i]])) as QobbaPics); };

export const makeQobba = (pics: QobbaPics): StageMake<QobbaData> => (env): StagePiece<QobbaData> => {
  const T = toolbox(env), scene = new Scene(), cam = new PerspectiveCamera(40, 1, 0.1, 30), CELLPX = env.lite ? 132 : 176, BIG = env.lite ? 384 : 512;
  const lit = new Uint8Array(128), litT = T.keep(new DataTexture(lit, 128, 1, RedFormat, UnsignedByteType)); litT.minFilter = litT.magFilter = NearestFilter; litT.unpackAlignment = 1;
  const atlasPx = CELLPX * COLS, names = T.keep(field(atlasPx)), big = T.keep(field(BIG));
  const pic = (n: keyof QobbaPics, tile = true, sharp = env.lite ? 4 : 8) => { const t = T.keep(new Texture(pics[n])); t.minFilter = LinearMipmapLinearFilter; t.anisotropy = sharp; if (tile) t.wrapS = t.wrapT = RepeatWrapping; t.needsUpdate = true; return { value: t }; };
  const shown = { uWall: pic("7it"), uGlow: pic("dow", false, 1), uGlass: pic("zjaj", false), uZel: pic("zellij"), uDome: pic("qobba"), uMuq: pic("m9arnas"), uDhab: pic("dhab", false) };
  const u = { ...shown, uNames: { value: names }, uBig: { value: big }, uLitT: { value: litT }, uDir: { value: 1 }, uFull: { value: 0 }, uAim: { value: 0 }, uAimOn: { value: 1 }, uBigAt: { value: -9 }, uFlashAt: { value: 0 }, uFlash: { value: 0 }, uSeen: { value: -5 } };
  const mesh = (g: BufferGeometry, m: ReturnType<typeof T.mat>, order = 0) => { const x = new Mesh(T.keep(g), m); x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };

  mesh(surface(132, 1, (x, y) => [...around(x, R, mix(FLOOR, FIELD, y)), 1]), T.mat(CYL_F, u, { vert: CYL_V, ...T.two }));
  mesh(surface(48, 1, (x, y) => [...around(x, Math.max(0.001, R * y), FLOOR), 1]), T.mat(FLOOR_F, u, { vert: CYL_V, ...T.two }));
  // M9arnas: 3 stoura; l-9a3 d kol khlwa kay-b9a lour, w l-7wafi kay-kherjou b7al 9ews
  const tiers = 3, per = 33, sub = env.lite ? 10 : 14, rows = env.lite ? 10 : 14, dR = 0.17, tall = (SPRING - FIELD) / tiers, HAS_S = { HAS_S: "" };
  for (let t = 0; t < tiers; t++) mesh(surface(per * sub, rows, (x, y) => {
    // S-soufouf d l-mesh kay-tbe3ou l-9ews (bla sellem f l-7afa): 0 .. 0.35 l-khlwa, .. 0.75 l-khrouj, .. 1 l-7afa d l-fo9
    const c = x * per + (t % 2) * 0.5, l = Math.abs((c - Math.floor(c)) * 2 - 1), arch = 0.06 + 0.72 * Math.pow(1 - Math.pow(l, 2.3), 0.62), h = y < 0.35 ? (y / 0.35) * arch : y < 0.75 ? arch + ((y - 0.35) / 0.4) * 0.15 : arch + 0.15 + ((y - 0.75) / 0.25) * (0.85 - arch), a = ease((h - arch) / 0.15), bow = (1 - a) * Math.sqrt(Math.max(0, 1 - l * l)) * 0.075;
    return [...around(x, R - t * dR - a * dR + bow, FIELD + (t + h) * tall), 0.10 + 0.90 * Math.max(a, 0.30 * (1 - h) + 0.45 * l * l)];
  }), T.mat(MUQ_F, u, { ...T.two, defines: HAS_S }));
  const RD = R - tiers * dR; mesh(surface(88, 16, (x, y) => { const p = y * 1.36; return [...around(x, mix(RD * Math.cos(p), OCULUS, y ** 6), SPRING + DOME * Math.sin(p) * 0.92), 1]; }), T.mat(DOME_F, u, T.two));
  // 3in l-qobba w 3amoud d-dow li nazel mnha
  const eye = mesh(new PlaneGeometry(2, 2), T.mat(/* glsl */ `varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 2.0; float s = star8(q, 0.66); gl_FragColor = vec4(mix(vec3(1.0, 0.95, 0.78), vec3(1.0, 0.80, 0.42), smoothstep(-0.25, 0.0, s)), 1.0); }`, {}, T.two)); eye.rotation.x = Math.PI / 2; eye.position.y = SPRING + DOME * 0.92 + 0.02; eye.scale.setScalar(OCULUS * 1.3);
  const shaft = mesh(surface(28, 1, (x, y) => [...around(x, mix(1.25, 0.34, y), mix(FLOOR, SPRING + 2.0, y)), 1]), T.mat(/* glsl */ `varying vec3 vP, vN; varying vec2 vUv; uniform float uFull; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float k = pow(abs(dot(N, V)), 1.6) * (0.35 + 0.65 * vUv.y) * smoothstep(0.0, 0.25, vUv.y); gl_FragColor = vec4(vec3(1.0, 0.92, 0.66) * k * mix(0.050, 0.085, uFull), 0.0); }`, u, { ...T.soft, ...T.two, depthTest: false }), 8); shaft.visible = true;

  // Itarat
  const rimG = T.keep(sweep(star(CELL * 0.468), [[-0.014, 0], [-0.012, 0.030], [0.004, 0.042], [0.016, 0.034], [0.020, 0]], true)), from = -40, count = 178, rims = new InstancedMesh(rimG, T.mat(RIM_F, u, { vert: RIM_V, ...T.two }), count), ids = new Float32Array(count), M = new Matrix4(), X = new Vector3(), Y = new Vector3(0, 1, 0), Z = new Vector3();
  rimG.setAttribute("aN", new InstancedBufferAttribute(ids, 1));
  const placeRims = (dir: number) => { for (let i = 0; i < count; i++) { const n = from + i, t = n * STEP * dir, y = yOf(n); ids[i] = n; Z.set(-Math.sin(t), 0, Math.cos(t)); X.set(Math.cos(t), 0, Math.sin(t)); const ok = y > DADO + 0.24 && y < FIELD - 0.30; M.makeBasis(X, Y, Z); if (!ok) M.scale(new Vector3(0, 0, 0)); M.setPosition(Math.sin(t) * R, y, -Math.cos(t) * R); rims.setMatrixAt(i, M); } rims.instanceMatrix.needsUpdate = true; rimG.attributes.aN.needsUpdate = true; };
  rims.frustumCulled = false; scene.add(rims);

  // Ghobra d dhab f l-hwa: hiya li kat-3ti l-3om9 mli kat-dour
  const DUST = env.lite ? 90 : 190, dp = new Float32Array(DUST * 3); for (let i = 0; i < DUST; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 2.4; dp.set([Math.sin(a) * r, mix(FLOOR + 0.2, 2.6, Math.random()), Math.cos(a) * r], i * 3); }
  const dg = T.keep(new BufferGeometry()); dg.setAttribute("position", new BufferAttribute(dp, 3)); const du = { uPx: { value: 1 }, uFull: u.uFull };
  const dust = new Points(dg, T.mat(`varying float vA; uniform float uFull; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.82, 0.46) * exp(-d * d * 3.5) * smoothstep(1.0, 0.6, d) * vA * (0.5 + 0.5 * uFull), 0.0); }`, du, { ...T.soft, vert: `uniform float uTime, uPx; varying float vA; void main() { vec3 p = position; float s = p.x * 7.0 + p.z * 5.0; p.y += sin(uTime * 0.13 + s) * 0.22; p.x += sin(uTime * 0.17 + s * 1.7) * 0.14; vec4 v = viewMatrix * vec4(p, 1.0); vA = (0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 0.9 + s * 3.0))) * smoothstep(0.3, 1.0, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = uPx * (0.6 + fract(s) * 0.9) / -v.z; }` })); dust.frustumCulled = false; dust.renderOrder = 9; scene.add(dust);

  const veil = T.keep(makeVeil(0.10)); scene.add(veil.mesh);

  // ---------- 7ala ----------
  let D: QobbaData | null = null, s = 0, to = 0, v = 0, goSeen = -1, flashSeen = -1, flash = 0, dir = 1, W = 1, H = 1, told = -1, held = false, wrote = 0, hot = 0, bigFor = -1, still = 0, first = true, alive = true, litNow = new Float32Array(N); const goal = new Float32Array(N), target = new Vector3();
  const order: number[] = []; let ready = false;
  void fontsReady([['100px "Amiri Quran"', "الرَّحْمَٰنُ"]]).then(() => { ready = true; env.wake(1); });
  const room = () => Math.max(120, H - (D?.top ?? 0) - (D?.bottom ?? 0)), cell = () => clamp(room() / 3.7, 74, W > H * 1.2 ? 118 : 160);
  const frameCam = () => {
    // Njma li 9eddamna f west l-blassa l-khawya (bin l-3onwan w l-ktaba l-te7tanya)
    const free = room(), mid = (D?.top ?? 0) + free / 2, want = cell(), tan = (H * CELL) / want / 2 / (R + BACK); cam.fov = (Math.atan(tan) * 360) / Math.PI; cam.aspect = W / H; cam.setViewOffset(W, H, 0, Math.round(mid * -1 + H / 2), W, H); cam.updateProjectionMatrix();
  };
  const look = (x: number, y: number) => { const t = s * STEP * dir + x * 0.045, h = yOf(s); cam.position.set(-Math.sin(t) * BACK, h * 0.55 + 0.30 - y * 0.06, Math.cos(t) * BACK); target.set(Math.sin(t) * R, h, -Math.cos(t) * R); cam.lookAt(target); };

  return {
    scene, cam,
    set: (d) => {
      const was = D; D = d; dir = d.rtl ? -1 : 1; u.uDir.value = dir; if (!was || was.rtl !== d.rtl) placeRims(dir);
      goal.fill(0); d.learned.forEach((n) => { if (n > 0 && n <= N) goal[n - 1] = 1; });
      if (first) { first = false; s = to = d.at; litNow = Float32Array.from(goal); goSeen = d.go; flashSeen = d.flash; order.push(...Array.from({ length: N }, (_, i) => i).sort((a, b) => Math.abs(a - s) - Math.abs(b - s))); }
      if (d.go !== goSeen) { goSeen = d.go; to = d.at; v = 0; }
      if (d.flash !== flashSeen) { flashSeen = d.flash; u.uFlashAt.value = d.fresh - 1; flash = 1; }
      frameCam(); env.wake(1.5);
    },
    size: (w, h) => { W = w; H = h; frameCam(); du.uPx.value = h * 0.022 * Math.min(2, window.devicePixelRatio || 1); },
    pick: (x, y) => {
      if (!D) return null; const o = cam.position, q = new Vector3(x, y, 0.5).unproject(cam).sub(o).normalize(), A = q.x * q.x + q.z * q.z, B = o.x * q.x + o.z * q.z, C = o.x * o.x + o.z * o.z - R * R, t = (-B + Math.sqrt(Math.max(0, B * B - A * C))) / A, px = o.x + q.x * t, py = o.y + q.y * t, pz = o.z + q.z * t;
      const a = (Math.atan2(px, -pz) / STEP) * dir, c = Math.round(a), r = Math.round(py / CELL - a / TURN), n = c + TURN * r; return n >= 0 && n < N && Math.hypot(a - c, py / CELL - a / TURN - r) < 0.47 ? ["njma", n] : null;
    },
    frame: (dt, t, hand) => {
      if (!D) return false; T.time.value = t; let moving = false;
      // L-yed: jerra = s-sellem kay-dour m3aha, w kay-kmel b s-sor3a dyalo 7ta y-9ef 3la njma
      const perPx = 1 / cell();
      if (hand.down && Math.abs(hand.pull) > 4) { if (hand.dx) { const d = -hand.dx * perPx * dir; to = clamp(to + d, -0.6, N - 0.4); v = mix(v, d / Math.max(dt, 0.008), 0.35); } held = true; moving = true; }
      else if (held) { held = false; to = Math.round(clamp(to + clamp(v * 0.32, -7, 7), 0, N - 1)); v = 0; }
      if (!held) { const r = clamp(Math.round(to), 0, N - 1); to = damp(to, r, 6, dt); }
      const gap = Math.abs(to - s); s = damp(s, to, env.calm && gap > 6 ? 14 : gap > 6 ? 3.4 : held ? 22 : 7, dt); if (gap > 0.002) moving = true; else s = to;
      const n = clamp(Math.round(s), 0, N - 1); if (n !== told) { told = n; still = 0; env.emit("at", n); } else still += dt;
      u.uAim.value = damp(u.uAim.value, n, 14, dt); if (Math.abs(u.uAim.value - n) > 2) u.uAim.value = n; hot = damp(hot, gap < 0.6 ? 1 : 0.25, 6, dt); u.uAimOn.value = hot;
      // S-smiyat: chwiya f kol frame (li 9rab l-lewlin)
      if (ready && alive) {
        const t0 = performance.now(); let wroteNow = 0; while (order.length && performance.now() - t0 < (env.lite ? 5 : 9) && wroteNow < 12) { const i = order.shift()!, src = letters(D.names[i] ?? "", CELLPX), dst = names.image.data as Uint8Array, ox = (i % COLS) * CELLPX, oy = Math.floor(i / COLS) * CELLPX; for (let y = 0; y < CELLPX; y++) dst.set(src.subarray(y * CELLPX, (y + 1) * CELLPX), (oy + y) * atlasPx + ox); wroteNow++; wrote++; }
        if (wroteNow && (wrote % 24 < wroteNow || !order.length || wrote < 12)) { names.needsUpdate = true; } if (order.length) moving = true;
        if (bigFor !== n && still > 0.12 && gap < 0.3) { bigFor = n; (big.image.data as Uint8Array).set(letters(D.names[n] ?? "", BIG)); big.needsUpdate = true; u.uBigAt.value = n; moving = true; }
      }
      if (u.uSeen.value < 110 && wrote >= N) { u.uSeen.value += dt * 160; moving = true; } else if (wrote && wrote < N) u.uSeen.value = 110;
      let sum = 0, dirty = false; for (let i = 0; i < N; i++) { const g = goal[i]; if (Math.abs(litNow[i] - g) > 0.004) { litNow[i] = damp(litNow[i], g, 3.2, dt); dirty = true; } else litNow[i] = g; const b = Math.round(litNow[i] * 255); if (lit[i] !== b) { lit[i] = b; dirty = true; } sum += litNow[i]; } if (dirty) { litT.needsUpdate = true; moving = true; }
      u.uFull.value = damp(u.uFull.value, sum / N, 4, dt); if (flash > 0) { flash = Math.max(0, flash - dt / 1.6); u.uFlash.value = flash; moving = true; }
      look(hand.lookX, hand.lookY); return moving;
    },
    restore: () => { for (const x of Object.values(shown)) x.value.needsUpdate = true; names.needsUpdate = big.needsUpdate = litT.needsUpdate = true; },
    dispose: () => { alive = false; rims.dispose(); T.empty(); },
  };
};
