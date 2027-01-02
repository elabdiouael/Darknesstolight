// GLSL mechtarek d d-denya: s-sma (heaven) kat-t-9ra mn s-sma nefs-ha w mn l-ma (n3ikas), w l-khyal d l-b3id (haze).
import { GLSL } from "../kit";
import { SUNLIGHT } from "../mason";
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, UnsignedByteType } from "three";

/** Sda7 (noise) kay-t-3awed bla 7afa: r = s7ab, g = sda7 akhor, ba = mayl d l-mwaj. Tsswira we7da f blasst l-7sab f kol pixel */
export const noiseTexture = (n = 256) => {
  const fbm = (seed: number, oct: number, base: number) => {
    const out = new Float32Array(n * n); let amp = 1, all = 0;
    for (let o = 0; o < oct; o++) {
      const f = base << o, g = new Float32Array(f * f); let s = seed * 7919 + o * 104729 + 1; for (let i = 0; i < f * f; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; }
      const k = n / f; for (let y = 0; y < n; y++) { const v = y / k, y0 = Math.floor(v), b = v - y0, B = b * b * (3 - 2 * b), Y0 = (y0 % f) * f, Y1 = ((y0 + 1) % f) * f; for (let x = 0; x < n; x++) { const u = x / k, x0 = Math.floor(u), a = u - x0, A = a * a * (3 - 2 * a), X0 = x0 % f, X1 = (x0 + 1) % f; out[y * n + x] += amp * ((g[Y0 + X0] * (1 - A) + g[Y0 + X1] * A) * (1 - B) + (g[Y1 + X0] * (1 - A) + g[Y1 + X1] * A) * B); } }
      all += amp; amp *= 0.5;
    }
    let lo = 1e9, hi = -1e9; out.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); }); return out.map((v) => (v - lo) / (hi - lo + all * 0));
  };
  const a = fbm(3, 5, 4), b = fbm(11, 5, 8), h = fbm(23, 4, 8), px = new Uint8Array(n * n * 4), at = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; px[i] = a[y * n + x] * 255; px[i + 1] = b[y * n + x] * 255; px[i + 2] = Math.max(0, Math.min(255, 128 + (at(x + 1, y) - at(x - 1, y)) * 900)); px[i + 3] = Math.max(0, Math.min(255, 128 + (at(x, y + 1) - at(x, y - 1)) * 900)); }
  const t = new DataTexture(px, n, n, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};

export const HEAVEN = /* glsl */ `
uniform vec3 uZen, uMid, uHor, uGlow, uOrb, uKeyC; uniform float uDark, uClock, uDisc; uniform sampler2D uNz;
vec3 veil(vec3 d) { float y = max(d.y, 0.0), s = max(dot(normalize(vec3(d.x, d.y * 0.6, d.z)), normalize(vec3(uOrb.x, uOrb.y * 0.6, uOrb.z))), 0.0); vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.15, y)); c = mix(c, uZen, smoothstep(0.06, 0.46, y)); float s4 = s * s * s * s; return c * (0.72 + 0.28 * s4) + uGlow * (s4 * s4 * 0.24 * exp(-y * 5.0) * (0.35 + 0.65 * uDisc) + pow(s, 70.0) * 0.40 * uDisc); }
// S7ab: jouj tab9at 3la moustawa b3id; l-7afat li 9rab l ch-chems kay-dwiw
vec4 clouds(vec3 d) {
  float y = max(d.y, 0.0) + 0.075; vec2 q = d.xz / y; float a = texture2D(uNz, q * vec2(0.021, 0.034) + vec2(uClock * 0.0007, 0.0)).r, b = texture2D(uNz, q * vec2(0.055, 0.083) + vec2(uClock * 0.0011, 0.31)).g, n = a * 0.68 + b * 0.32, k = smoothstep(0.50, 0.80, n) * smoothstep(0.0, 0.055, d.y) * smoothstep(0.95, 0.35, d.y);
  float s = max(dot(d, uOrb), 0.0), edge = 1.0 - smoothstep(0.54, 0.86, n); vec3 lit = mix(uMid * 0.9 + uHor * 0.10, uHor * 0.85 + uKeyC * 0.13, 0.35 + 0.65 * edge) + uGlow * (pow(s, 6.0) * 0.30 + pow(s, 40.0) * 0.8) * (0.25 + 0.75 * edge); return vec4(lit, k * 0.72); }
vec3 heaven(vec3 d) { vec3 c = veil(d); vec4 k = clouds(d); return mix(c, k.rgb, k.a); }
/** Ma kat-ra n-n7as: s-sma l-fo9, ard ghame9 l-ta7t, w chi khtout d dow bach l-m3den y-ban */
vec3 forge(vec3 R, vec3 flo) { vec3 s = veil(vec3(R.x, max(R.y, 0.015), R.z)); float b = 0.5 + 0.5 * sin(R.x * 4.2 + R.y * 7.0 + 1.0), k = smoothstep(-0.30, 0.22, R.y + 0.10 * b); return mix(flo * 0.55, s * (0.42 + 0.75 * b), k) + s * 0.55 * smoothstep(0.93, 1.0, b); }
/** Khyal d l-b3id: l-lewn kay-mchi l l-ofo9 */
vec3 haze(vec3 c, vec3 d, float dist, float k) { return mix(veil(normalize(vec3(d.x, 0.012, d.z))), c, exp(-dist * k)); }`;

/** GLSL d l-kit, walakin ton() kat-khelli l-lewn HDR mli l-film khddam (uHdr) */
export const HGLSL = `${GLSL.replace("vec3 ton(", "vec3 ton_(")}\nuniform float uHdr;\nvec3 ton(vec3 c) { return uHdr > 0.5 ? c : ton_(c * 0.62); }`;
/** Lewn mdowwen "l-écran" (b7al l-lou7at d l-ktaba) -> HDR */
export const hdr = (f: string, c: string) => f.replace(`gl_FragColor = vec4(${c}, 1.0);`, `gl_FragColor = vec4(uHdr > 0.5 ? pow(${c}, vec3(2.2)) * 1.75 : ${c}, 1.0);`);

/** Nefs SUNLIGHT, walakin l-GPU howa li kay-9aren l-3om9 (sampler2DShadow, 4 9rayat m-l-lsin f blasst 9): dell rtab w khef. uEco > 0.2 (n3ikas f l-ma, 7araka f jihaz mtwesset): 9raya we7da; > 0.5: ta bla n9ch d9i9 w bla lem3a */
export const DELL = SUNLIGHT.replace("uniform sampler2D uShade;", "uniform float uEco; uniform highp sampler2DShadow uShade;").replace(/  float z = s\.z[^]*?#endif\n\}/, /* glsl */ `  float z = s.z - 0.0010 - 0.0026 * (1.0 - max(dot(N, uSun), 0.0));
#ifdef FINE
  if (uEco > 0.2) return texture(uShade, vec3(s.xy, z));
  vec2 a = vec2(0.42, 1.10) * uShadeK.x, b = vec2(-a.y, a.x);
  return (texture(uShade, vec3(s.xy + a, z)) + texture(uShade, vec3(s.xy - a, z)) + texture(uShade, vec3(s.xy + b, z)) + texture(uShade, vec3(s.xy - b, z))) * 0.25;
#else
  return texture(uShade, vec3(s.xy, z));
#endif
}`);
