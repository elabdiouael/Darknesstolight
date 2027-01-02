// "D-dow d dakhel": nefs d-dow l l-bit w l t-triya. Ch-chems kat-dkhel mn chrjem m-zouwwe9 mora l-camera, w t-tsswira dyalo kat-mchi 3la l-7it m3a n-nhar (b lil: l-9mar).
// L-9nadel: kol we7ed kay-dwi 3la li 9rib lih (uQ: blassa + 9ouwa; uQ[5] = n-najma d l-west).
import { DELL } from "../denya/glsl";

/** Blasst ch-chrjem (l-west dyalo) */
export const WIN = [0, 6.9, 7.5] as const;
export const DAKHEL = /* glsl */ `
${DELL}
uniform vec4 uQ[6]; uniform vec3 uWarm; uniform float uAdhan, uStars, uSpin;
/** Chrjem: 9ows kbir, khcheb b njoum tmanya */
float lattice(vec2 w) {
  float top = w.y > 0.55 ? length(vec2(w.x, (w.y - 0.55) * 0.92)) : abs(w.x), frame = smoothstep(1.13, 1.06, top) * smoothstep(-1.95, -1.88, w.y); if (frame <= 0.0) return 0.0;
  vec2 p = w / 0.78, q = fract(p + 0.5) - 0.5, a = abs(q); float s = min(max(a.x, a.y), (a.x + a.y) * 0.70711) - 0.300, bar = smoothstep(0.012, 0.060, abs(s)), mid = smoothstep(0.012, 0.050, abs(length(q) - 0.110)); return frame * bar * mid;
}
/** Ch7al mn ch-chems kay-wsel l had l-blassa (bla dell) */
float window_(vec3 P) { vec3 q = P + uSun * ((${WIN[2].toFixed(2)} - P.z) / max(uSun.z, 0.05)); return lattice(q.xy - vec2(${WIN[0].toFixed(2)}, ${WIN[1].toFixed(2)})); }
/** Dell rtab (t-triya b3ida 3la l-7it): 8 9rayat */
float soft_(vec3 p, vec3 N) { if (uShadeK.y < 0.5) return 1.0; vec4 q = uShadeM * vec4(p + N * 0.02, 1.0); vec3 s = q.xyz * 0.5 + 0.5; if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0; float z = s.z - 0.003, r = 0.0; for (int i = 0; i < 8; i++) { float a = float(i) * 2.399963 + 0.6, k = sqrt((float(i) + 0.5) / 8.0) * 4.2 * uShadeK.x; r += texture(uShade, vec3(s.xy + vec2(cos(a), sin(a)) * k, z)); } return r * 0.125; }
/** 9nadel: ma7soub nichan, bla dell */
vec3 lamps(vec3 P, vec3 N, float wrap) { float s = 0.0; for (int i = 0; i < 6; i++) { vec3 d = uQ[i].xyz - P; float r = dot(d, d); s += uQ[i].w * max((dot(N, d) / sqrt(r) + wrap) / (1.0 + wrap), 0.0) / (0.22 + r); } return uWarm * s; }
/** Khyal d l-9nadel f ay 7aja kat-lme3 */
vec3 sparks(vec3 P, vec3 R, float sharp) { vec3 c = vec3(0.0); for (int i = 0; i < 6; i++) { vec3 d = uQ[i].xyz - P; float r = length(d); c += uQ[i].w * pow(max(dot(R, d / r), 0.0), sharp) / (0.5 + r * 0.35); } return c * uWarm; }
/** N-najma d l-west kat-rmi njoum d dheb 3la l-7itan (l-khoms kamlin) */
float starry(vec3 P) { if (uStars < 0.005) return 0.0; vec3 d = P - uQ[5].xyz; float az = atan(d.x, -d.z) + uSpin * 0.25, el = atan(d.y, length(d.xz)); vec2 p = vec2(az * 36.0 / 6.2831853, el * 5.73), q = fract(p) - 0.5, a = abs(q); float s = min(max(a.x, a.y), (a.x + a.y) * 0.70711), c = min(max(0.5 - a.x, 0.5 - a.y), (1.0 - a.x - a.y) * 0.70711); return uStars * (smoothstep(0.25, 0.19, s) + 0.5 * smoothstep(0.10, 0.06, c)) * (0.75 + 0.25 * cos(el)); }`;
