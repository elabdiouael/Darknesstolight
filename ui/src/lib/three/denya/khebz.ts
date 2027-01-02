// Li 7ay f l-bni d Blender: n7as (kay-3kess s-sma), zjaj m-dwi, ma li kay-t-7errek. L-baqi tsawer m-sawbin f Blender (mjessem.ts).
import { DoubleSide, IUniform, ShaderMaterial } from "three";
import { DELL, HEAVEN, HGLSL } from "./glsl";

const BODY_V = (o: { head?: string; vert?: string }) => /* glsl */ `
attribute vec4 aM, aT; attribute vec2 aB; varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vUv; varying vec4 vM; ${o.head ?? ""}
void main() { vM = aM; vB = aB; vUv = uv; vec3 p = position; ${o.vert ?? ""} vO = p; vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; mat3 r = mat3(modelMatrix); vN = r * normal; vT = r * aT.xyz; vS = cross(vN, vT) * aT.w; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** L-3asel: dow d l-fnanes f l-lil (LAMP) */
export const WARM = "vec3(1.0, 0.50, 0.16)";

/** Li 7ay: n7as (kay-3kess s-sma), zjaj m-dwi, ma. uLit = ch7al m-dwiya kol 9ews */
export const shineMaterial = (uniforms: Record<string, IUniform>, o: { head?: string; vert?: string; vertHead?: string; glow?: string } = {}) =>
  new ShaderMaterial({
    uniforms, side: DoubleSide, vertexShader: BODY_V({ head: o.vertHead, vert: o.vert }), defines: {},
    fragmentShader: /* glsl */ `
${HGLSL}
${DELL}
${HEAVEN}
varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vUv; varying vec4 vM; uniform float uLit[16], uLampK, uTime; ${o.head ?? ""}
void main() {
  float id = vM.x; vec2 p = vUv; vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vec3(0.0), e = vec3(0.0); if (dot(N, V) < 0.0) N = -N;
  if (id < 3.5) { N = normalize(N + (vec3(vnoise(vO.xy * 60.0), vnoise(vO.yz * 60.0), vnoise(vO.zx * 60.0)) - 0.5) * 0.10); vec3 R = reflect(-V, N), H = normalize(uSun + V); float sh = shaded(vP, N); vec3 en = forge(R, uFloor * uSunCol * 0.5 + uFloor); c = vec3(1.0, 0.61, 0.20) * (en * 1.05 + uSky * 0.16 + uSunCol * sh * (0.22 * max(dot(N, uSun), 0.0) + 1.6 * pow(max(dot(N, H), 0.0), 46.0)) + ${WARM} * uLampK * 0.10); }
  else if (id < 4.5) { float on = uLit[int(vM.y + 0.5)], g = exp(-max(p.y, 0.0) * 7.0), big = step(vM.y, 8.5) + step(11.5, vM.y) * step(vM.y, 12.5); vec3 tint = vec3(1.0); float lead = 1.0;
    // Zjaj m-lewwen b rsas (ch-chrajem l-kbar): najma w salib, khder / 3anbar / dhab
    if (big > 0.5) { vec4 z = zellige(p * 11.0); float r = hash21(z.zw + z.y * 3.1), w = fwidth(z.x) + 0.01; lead = smoothstep(0.030, 0.030 + w * 1.5, z.x); tint = z.y > 0.5 ? (r > 0.62 ? vec3(0.30, 0.95, 0.52) : vec3(1.0, 0.92, 0.72)) : (r > 0.55 ? vec3(1.0, 0.62, 0.28) : vec3(0.42, 0.90, 0.62)); tint = mix(tint, vec3(1.0), 0.35); lead = mix(0.10, 1.0, lead); }
    c = vec3(0.012, 0.016, 0.012) * uSky; e = mix(vec3(1.0, 0.42, 0.10), vec3(1.0, 0.60, 0.24), clamp(on - 1.0, 0.0, 1.0)) * tint * lead * on * (0.55 + 0.95 * g) * 1.5; vec3 R = reflect(-V, N); R.y = abs(R.y); e += veil(R) * tint * lead * 0.10 * (1.0 - 0.6 * min(on, 1.0)); }
  else if (id < 6.5) { vec2 q = p * 3.4; vec2 n = (texture2D(uNz, q * 0.6 + uClock * vec2(0.03, 0.02)).ba + texture2D(uNz, q * 1.4 - uClock * vec2(0.02, 0.045)).ba - 1.0) * 0.55; N = normalize(N + vec3(n.x, 0.0, n.y) * 0.35); vec3 R = reflect(-V, N); R.y = abs(R.y); float f = max(0.22, 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0)); c = mix(vec3(0.010, 0.095, 0.080) * (uSunCol * 0.6 + uSky * 1.6), heaven(R), f); c += uSunCol * shaded(vP, vec3(0.0, 1.0, 0.0)) * pow(max(dot(N, normalize(uSun + V)), 0.0), 220.0) * 2.0; }
  else { float a = texture2D(uNz, vec2(p.x * 0.55, p.y * 0.10 + uClock * 0.42)).r, b = texture2D(uNz, vec2(p.x * 1.3 + 0.3, p.y * 0.20 + uClock * 0.62)).g, s = a * 0.55 + b * 0.45, foam = smoothstep(0.14, 0.0, p.y); c = mix(vec3(0.010, 0.080, 0.070), vec3(0.72, 0.84, 0.80), smoothstep(0.42, 0.72, s) * 0.85 + foam * 0.5) * (uSunCol * 0.45 + uSky); }
  ${o.glow ?? ""}
  gl_FragColor = vec4(ton(c + e), 1.0);
}`,
  });
