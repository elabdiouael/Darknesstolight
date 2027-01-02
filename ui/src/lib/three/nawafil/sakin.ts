// "S-sakin": mjessmat d Blender li ma kay-beddlo-ch blassa-hom t7t ch-chems (derb, biban, njoum): d-dow w d-dell d ch-chems m7soubin 7ta homa f t-tsswira.
// Kol pixel = 3 9rayat, bla shadow map. T-tsawer w l-geometrie: denya/mjessem.ts.
import { DoubleSide, ShaderMaterial, type IUniform } from "three";
import { GLSL } from "../kit";

const VERT = (o: { vert?: string; vertHead?: string; world?: string }) => /* glsl */ `
attribute vec4 aT, aQ; varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vL; ${o.vertHead ?? ""}
void main() { vB = aQ.xy; vL = aQ.zw; vec3 p = position; ${o.vert ?? ""} vO = p; mat4 m_ = ${o.world ?? "modelMatrix"}; vec4 w = m_ * vec4(p, 1.0); vP = w.xyz; mat3 r = mat3(m_); vN = normalize(r * normal); vT = normalize(r * aT.xyz); vS = cross(vN, vT) * sign(aT.w) * sign(determinant(r)); gl_Position = projectionMatrix * viewMatrix * w; }`;
/** `sun`: jihat ch-chems f l-7sab (Blender). glow: kay-9der y-beddel l (r sma, g fnanes, b chems), col, e */
export const sakinMaterial = (uniforms: Record<string, IUniform>, o: { sun: readonly [number, number, number]; vert?: string; vertHead?: string; world?: string; head?: string; glow?: string }) =>
  new ShaderMaterial({
    uniforms, side: DoubleSide, vertexShader: VERT(o),
    fragmentShader: /* glsl */ `
${GLSL}
varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vL; uniform sampler2D uBake, uBump, uDow; uniform vec3 uSunCol, uSky, uFloor; uniform float uLampK; ${o.head ?? ""}
void main() {
  vec4 t = texture2D(uBake, vB); vec2 b = texture2D(uBump, vB).rg; vec3 l = texture2D(uDow, vL).rgb, col = t.rgb * t.rgb, e = vec3(0.0), V = normalize(cameraPosition - vP), G = normalize(vN), S = normalize(vec3(${o.sun.map((v) => v.toFixed(3)).join(", ")})); float gloss = t.a, side = dot(G, V) < 0.0 ? -1.0 : 1.0; l *= l;
  vec2 s = (b - 0.5) / 0.3; vec3 N = normalize(G + normalize(vT) * s.x + normalize(vS) * s.y) * side; G *= side; ${o.glow ?? ""}
  float sky = l.r * 1.15, day = l.b / 0.7, k = clamp((max(dot(N, S), 0.0) + 0.12) / (max(dot(G, S), 0.0) + 0.12), 0.35, 1.7);
  vec3 L = uSunCol * day * k + mix(uFloor, uSky, N.y * 0.5 + 0.5) * sky * 1.05 + vec3(1.0, 0.50, 0.16) * l.g * uLampK * (0.70 + 0.30 * dot(N, G)), c = col * L + e;
  vec3 R = reflect(-V, N); float f = min(0.045 + 0.955 * pow(1.0 - max(dot(N, V), 0.0), 5.0), 0.30); c += gloss * (env(R, 0.7) * f * min(sky, 1.0) * 1.2 + uSunCol * min(day * 1.6, 1.0) * (pow(max(dot(N, normalize(S + V)), 0.0), 60.0) * 0.55));
  gl_FragColor = vec4(ton(c), 1.0);
}`,
  });
/** N7as, zjaj m-dwi w ma: aM.x = 3 n7as, 4 dow (y = nemra), 6 ma. `extra`: code d d-dow (id 4) */
export const li7ayMaterial = (uniforms: Record<string, IUniform>, o: { vert?: string; vertHead?: string; world?: string; head?: string; glow: string }) =>
  new ShaderMaterial({
    uniforms, side: DoubleSide, vertexShader: `attribute vec4 aM; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM; ${o.vertHead ?? ""} void main() { vM = aM; vUv = uv; vec3 p = position; ${o.vert ?? ""} vO = p; mat4 m_ = ${o.world ?? "modelMatrix"}; vec4 w = m_ * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(m_) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
${GLSL}
varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM; uniform vec3 uSun, uSunCol, uSky, uFloor; uniform float uTime, uLampK; ${o.head ?? ""}
void main() {
  float id = vM.x; vec2 p = vUv; vec3 V = normalize(cameraPosition - vP), N = normalize(vN), c = vec3(0.0), e = vec3(0.0); if (dot(N, V) < 0.0) N = -N;
  if (id < 3.5) { N = normalize(N + (vec3(vnoise(vO.xy * 60.0), vnoise(vO.yz * 60.0), vnoise(vO.zx * 60.0)) - 0.5) * 0.10); vec3 R = reflect(-V, N); c = env(R, 0.85) * BRASS * 1.15 + vec3(1.0, 0.61, 0.20) * (uSky * 0.16 + uSunCol * (0.16 * max(dot(N, uSun), 0.0) + 1.1 * pow(max(dot(N, normalize(uSun + V)), 0.0), 40.0))); }
  else if (id < 4.5) { ${o.glow} }
  else { float t = uTime * 0.9; vec2 q = p * 26.0; vec2 w = vec2(vnoise(q + vec2(t, 0.0)) - vnoise(q - vec2(t * 0.7, 3.0)), vnoise(q + vec2(5.0, t)) - vnoise(q - vec2(9.0, t * 0.8))); N = normalize(N + vec3(w.x, 0.0, w.y) * 0.34); vec3 R = reflect(-V, N); c = vec3(0.010, 0.130, 0.105) * uSky * 1.6 + env(R, 0.8) * (0.10 + 0.65 * pow(1.0 - max(dot(N, V), 0.0), 3.0)); }
  gl_FragColor = vec4(ton(c + e), 1.0);
}`,
  });
