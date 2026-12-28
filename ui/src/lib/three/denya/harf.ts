// "L-7orouf": smiya d l-onglet b 7rof d dhab 3D wa9fin f l-bouhayra (l-font d l-app, l-navigateur kay-chekkel l-3arbiya). SDF + 14 tab9a = 3om9 7a9i9i, w kay-t-3kso f l-ma.
import { AddEquation, CustomBlending, DoubleSide, InstancedMesh, MaxEquation, OneFactor, PlaneGeometry, Texture, Vector2, Vector4, ZeroFactor } from "three";
import { Relief, bakeRelief, fontsReady } from "../kit";
import { DELL, HEAVEN } from "./glsl";
import type { World } from "./world";

const N = 14, FONT = '"Aref Ruqaa", "Amiri", serif';
const V = "varying vec2 vUv; varying vec3 vP; varying float vK; uniform vec4 uBox; void main() { vUv = uv; vK = float(gl_InstanceID) / 13.0; vec4 w = modelMatrix * vec4(position.x * uBox.x, position.y * uBox.y + uBox.z, -vK * uBox.w, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
const F = /* glsl */ `
varying vec2 vUv; varying vec3 vP; varying float vK; uniform sampler2D uSdf; uniform vec2 uPx; uniform float uIn, uLampK, uTime; uniform vec4 uBox; uniform mat4 modelMatrix;
void main() {
  float d = texture2D(uSdf, vUv).r, w = max(fwidth(d), 1e-3), a = clamp(d / w + 0.5, 0.0, 1.0); if (a < 0.03 || vP.y > uIn) discard;
  vec2 g = vec2(texture2D(uSdf, vUv + vec2(uPx.x, 0.0)).r - texture2D(uSdf, vUv - vec2(uPx.x, 0.0)).r, texture2D(uSdf, vUv + vec2(0.0, uPx.y)).r - texture2D(uSdf, vUv - vec2(0.0, uPx.y)).r); g /= max(length(g), 1e-3); float b = clamp(d / 7.0, 0.0, 1.0); vec3 n = vK < 0.03 ? normalize(vec3(-g * (1.0 - b * b) * 1.25, 0.62)) : vec3(-g, 0.12); vec3 N = normalize(mat3(modelMatrix) * n), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = normalize(N - 1.9 * dot(N, V) * V);
  vec3 R = reflect(-V, N), H = normalize(uSun + V); float sh = max(dot(N, uSun), 0.0); vec3 base = vec3(1.0, 0.60, 0.19), c = base * (forge(R, uSky * 0.35) * 1.1 + uSky * 0.22 + uSunCol * (0.42 * sh + 1.5 * pow(max(dot(N, H), 0.0), 44.0))) + base * vec3(1.0, 0.72, 0.42) * uLampK * (0.26 + 0.40 * exp(-vP.y * 5.0));
  c *= mix(1.0, 0.42, vK) ; c += vec3(1.0, 0.75, 0.40) * pow(max(0.0, 1.0 - abs(fract(vP.x * 0.22 + vP.z * 0.22 - uTime * 0.09) - 0.5) * 9.0), 2.0) * step(vK, 0.03) * 0.55 + vec3(1.0, 0.66, 0.26) * exp(-max(uIn - vP.y, 0.0) * 22.0) * step(uIn, 3.0) * 3.0;
  gl_FragColor = vec4(ton(c), a);
}`;
export const makeHarf = (W: World) => {
  const u = { ...W.u, uSdf: { value: null as Texture | null }, uPx: { value: new Vector2(1, 1) }, uBox: { value: new Vector4(1, 1, 0, 0.1) }, uIn: { value: -1 } }, geo = W.keep(new PlaneGeometry(1, 1)), mat = W.mat(DELL + HEAVEN + F, u, { vert: V, side: DoubleSide, alphaToCoverage: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: ZeroFactor, blendEquationAlpha: MaxEquation, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor }), mesh = W.add(W.keep(new InstancedMesh(geo, mat, N)), W.scene, 3); mesh.visible = false;
  let said = "", rel: Relief | null = null, k = 1;
  const write = (text: string, wide: number) => {
    // Kobr l-kheT: l-ktaba t-khrej b l-3erd li bghina (walakin machi 3la men l-9yas)
    const cv = document.createElement("canvas").getContext("2d")!; cv.font = `700 150px ${FONT}`; const m = cv.measureText(text), tw = Math.max(40, m.width), up = m.actualBoundingBoxAscent || 110, dn = m.actualBoundingBoxDescent || 40, pad = 14, w = tw + pad * 2, h = up + dn + pad * 2; rel?.tex.dispose(); rel = bakeRelief(w, h, 2, (c) => { c.font = `700 150px ${FONT}`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.direction = /[\u0600-\u06ff]/.test(text) ? "rtl" : "ltr"; c.fillText(text, w / 2, pad + up); });
    u.uSdf.value = rel.tex; u.uPx.value.set(1 / (w * 2), 1 / (h * 2)); k = Math.min(wide / w, 0.0072); u.uBox.value.set(w * k, h * k, (h / 2 - pad) * k + 0.004, 0.11); W.wake(0.6);
  };
  return { mesh, u, set: (text: string, wide: number) => { const id = `${text}|${wide.toFixed(2)}`; if (id === said) return; said = id; write(text, wide); void fontsReady([[`700 90px "Aref Ruqaa"`, text]]).then(() => { if (said === id) write(text, wide); }); }, dispose: () => { said = ""; rel?.tex.dispose(); } };
};
