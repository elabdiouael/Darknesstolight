// "L-9a3a": l-bit li m-3ell9a fih t-triya. 12 jiha (Blender, tools/denya/qa3a.py): zellige, 9was b njoum, gebs m-n9ouch, rkham, w l-fo9 7it zmorrodi mlass. Ma kay-ban walou mn berra.
import { Mesh, PlaneGeometry, ShaderMaterial, type IUniform } from "three";
import { HGLSL } from "../denya/glsl";
import { Cooked, skin, unpack } from "../denya/mjessem";
import type { World } from "../denya/world";
import { DAKHEL } from "./dakhel";

const V = "attribute vec4 aT, aQ; varying vec3 vP, vN, vT, vS; varying vec2 vB, vL; void main() { vB = aQ.xy; vL = aQ.zw; vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; vT = aT.xyz; vS = cross(normal, aT.xyz) * sign(aT.w); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }";
const F = /* glsl */ `
${HGLSL}
${DAKHEL}
varying vec3 vP, vN, vT, vS; varying vec2 vB, vL; uniform sampler2D uBake, uBump, uDow; uniform vec3 uSpot; uniform float uEco, uTime;
void main() {
  vec4 t = texture2D(uBake, vB); vec2 b = uEco > 0.5 ? vec2(0.5) : texture2D(uBump, vB).rg; vec3 l = texture2D(uDow, vL).rgb, col = t.rgb * t.rgb, V = normalize(cameraPosition - vP), G = normalize(vN); float gloss = t.a; l *= l;
  vec2 s = (b - 0.5) / 0.3; vec3 N = normalize(G + normalize(vT) * s.x + normalize(vS) * s.y); float ao = clamp(pow(l.r, 0.6) * 1.15 + l.g * 0.35, 0.0, 1.0);
  float w = dot(G, uSun) > 0.02 ? window_(vP) : 0.0, sh = w > 0.004 ? w * soft_(vP, G) : 0.0; vec3 d = vP - uSpot; float near = exp(-dot(d, d) * 0.16);
  // Ch-chems, l-merjou3 dyalha 3la l-bit, d-dow l-3am, l-9nadel
  vec3 L = uSunCol * (max(dot(N, uSun), 0.0) * sh * 0.95 + (0.036 + 0.100 * near) * ao) + mix(uFloor, uSky, N.y * 0.5 + 0.5) * ao * 0.62 + lamps(vP, N, 0.35) * (0.35 + 0.65 * ao) * 1.5;
  float far_ = length(vP - vec3(0.0, 3.2, 0.0)); L += uWarm * (starry(vP) * 0.55 * (0.4 + 0.6 * ao) + uAdhan * (0.06 + 0.42 * pow(0.5 + 0.5 * sin(far_ * 3.4 - uTime * 3.0), 6.0)) * ao);
  vec3 c = col * L;
  if (uEco < 0.5 && gloss > 0.05) { vec3 R = reflect(-V, N); float f = 0.05 + 0.95 * pow(1.0 - max(dot(N, V), 0.0), 5.0), met = smoothstep(0.03, 0.16, col.r - col.g) * smoothstep(0.35, 0.7, gloss); vec3 F0 = mix(vec3(f), min(col * 1.9, 1.0), met), H = normalize(uSun + V);
    vec3 hall = (uSky * 0.35 + uSunCol * 0.055) * (0.55 + 0.45 * R.y) + uSunCol * exp(-dot(R - uSun, R - uSun) * 7.0) * 0.30; c += gloss * F0 * ao * (hall + sparks(vP, R, 26.0) * 1.6 + uSunCol * sh * pow(max(dot(N, H), 0.0), 90.0) * 2.2); }
  gl_FragColor = vec4(ton(c), 1.0);
}`;
/** PC: l-7it li mn l-9eddam (9ows kbir kan-choufo mnno l-9a3a), ta7t l-ktaba */
const SIDE_V = "varying vec3 vP; varying float vX; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vX = abs(w.x) - 3.22; gl_Position = projectionMatrix * viewMatrix * w; }";
const SIDE_F = /* glsl */ `
${HGLSL}
${DAKHEL}
varying vec3 vP; varying float vX;
float band(float a, float b) { float w = fwidth(vX) + 0.002; return smoothstep(a - w, a, vX) * (1.0 - smoothstep(b, b + w, vX)); }
void main() { vec3 N = vec3(0.0, 0.0, 1.0); float n = vnoise(vP.xy * vec2(1.6, 4.0)) * 0.5 + vnoise(vP.xy * vec2(5.0, 9.0)) * 0.3; vec3 c = vec3(0.010, 0.085, 0.056) * (0.75 + 0.5 * n); float au = band(0.0, 0.05) + band(0.13, 0.145) + band(0.30, 0.31), m = band(0.05, 0.13); c = mix(c, vec3(0.62, 0.55, 0.43), m); vec3 L = mix(uFloor, uSky, 0.55) * 0.34 + uSunCol * 0.018 + uWarm * 0.10 * exp(-vX * 0.7) * (uQ[0].w + uQ[1].w + uQ[2].w + uQ[3].w + uQ[4].w) * 0.25; c = mix(c, vec3(1.0, 0.62, 0.22) * (0.8 + 0.9 * sin(vP.y * 0.9 + 1.0)), au) * L; gl_FragColor = vec4(ton(c), 1.0); }`;
export const makeQa3a = (W: World, src: Cooked, u: Record<string, IUniform>) => {
  const k = W.keep(skin(W.renderer, src, { size: W.px, fine: W.fine })), mesh = W.add(new Mesh(W.keep(unpack(src.glb, "stone")!), W.keep(new ShaderMaterial({ uniforms: { ...u, ...k.u }, vertexShader: V, fragmentShader: F, defines: { FINE: "" } }))));
  W.dell.add(mesh);
  const wall = W.keep(new PlaneGeometry(14, 14)), paint = W.keep(new ShaderMaterial({ uniforms: u, vertexShader: SIDE_V, fragmentShader: SIDE_F, defines: { FINE: "" } })); if (!W.phone) [-1, 1].forEach((s) => { const m = W.add(new Mesh(wall, paint)); m.position.set(s * 10.22, 4, 3.42); });
  return { mesh, again: k.again };
};
