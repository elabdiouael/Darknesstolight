// "S-snounou": tyour kay-douro b s-som3a. Kat-t-rsem fo9 l-film (film.over): t-tsswira l-kbira t9der tb9a wa9fa w s-sma tb9a 7eyya. Mora l-bni ma kay-banou-ch: alpha 0 d t-tsswira = s-sma.
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector2 } from "three";

const V = /* glsl */ `
attribute vec4 aR; attribute vec2 aW; uniform float uT, uDay, uAsp; varying float vK;
void main() {
  float s = aR.z > 0.5 ? 1.0 : -1.0, w = (0.20 + 0.16 * aR.y) * s, a = uT * w + aR.x * 6.2831853, R = 1.9 + 4.6 * aR.y + 0.5 * sin(uT * 0.31 + aR.w * 9.0), y = 3.0 + 2.1 * aR.w + 0.42 * sin(uT * 0.42 + aR.x * 20.0);
  vec3 c = vec3(sin(a) * R, y, cos(a) * R * 0.85 - 0.8), f = normalize(vec3(cos(a) * s, 0.42 * cos(uT * 0.42 + aR.x * 20.0) * 0.4, -sin(a) * s * 0.85)), r = normalize(cross(f, vec3(0.0, 1.0, 0.0))); float glide = smoothstep(0.1, 0.7, sin(uT * 0.7 + aR.x * 30.0)), flap = sin(uT * (15.0 + 5.0 * aR.w) + aR.x * 50.0) * 0.75 * (1.0 - glide) + 0.22;
  r = normalize(r + vec3(0.0, -0.35 * s, 0.0)); vec3 p = c + (f * position.z + r * position.x + vec3(0.0, abs(position.x) * flap * aW.x, 0.0)) * (0.80 + 0.5 * aR.w); vK = aW.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const F = "varying float vK; uniform sampler2D uSkyT; uniform vec2 uOne; uniform vec3 uInk; uniform float uDay; void main() { if (texture2D(uSkyT, gl_FragCoord.xy * uOne).a > 0.35) discard; gl_FragColor = vec4(uInk, 1.0) * uDay * (0.80 + 0.2 * vK); }";

export const makeSnounou = (n = 22) => {
  const scene = new Scene(), P: number[] = [], R: number[] = [], W: number[] = [], ix: number[] = []; let s = 7; const h = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  // Snounou: jnah mel7ouf l l-lour, dil mefrou9
  const shape: [number, number, number][] = [[0, 0.060, 0], [0.030, 0.010, 0.2], [0.120, -0.012, 1], [0.045, -0.018, 0.4], [0, -0.030, 0], [0.018, -0.085, 0], [-0.018, -0.085, 0], [-0.045, -0.018, 0.4], [-0.120, -0.012, 1], [-0.030, 0.010, 0.2]], T = [0, 1, 4, 1, 2, 3, 1, 3, 4, 0, 4, 9, 9, 7, 8, 9, 4, 7, 4, 5, 3, 4, 7, 6];
  for (let i = 0; i < n; i++) { const o = P.length / 3, r = [h(), h(), i % 4 ? 1 : 0, h()]; shape.forEach(([x, z, w]) => { P.push(x, 0, z); R.push(...r); W.push(w * 1.0, w); }); T.forEach((k) => ix.push(o + k)); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("aR", new BufferAttribute(new Float32Array(R), 4)); g.setAttribute("aW", new BufferAttribute(new Float32Array(W), 2)); g.setIndex(ix);
  const u = { uT: { value: 0 }, uDay: { value: 1 }, uAsp: { value: 1 }, uInk: { value: [0.02, 0.05, 0.05] }, uSkyT: { value: null as unknown }, uOne: { value: new Vector2(1, 1) } }, mat = new ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: u, side: DoubleSide, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }), mesh = new Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
  return { scene, u, /** kay-khdem ghir f n-nhar */ day: (k: number) => { u.uDay.value = k; mesh.visible = k > 0.02; }, dispose: () => { g.dispose(); mat.dispose(); } };
};
export type Snounou = ReturnType<typeof makeSnounou>;
export type { PerspectiveCamera };
