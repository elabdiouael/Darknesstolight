// Ch-cher b 30 9mar (3D): kol 9mar b l-chkel l-7a9i9i dyal lilto, 7far w khett d-dell kay-t-tefo b d-dow. F d-dkhla (wla mli kay-tbeddel ch-cher) d-dow
// kay-dour 3la kol 9mar mn l-lila l-lewla 7ta l lilto. Blasst kol wa7ed kat-t-9ra mn [data-moon] f DOM. 2 draw calls (kwarat = quads m-7soubin f shader).
import { InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Scene, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { WindowCamera, clamp, damp, ease } from "../kit";
import { spotsIn } from "../place";
import { toolbox } from "../today/studio";

/** phase: 0..1 (0 = we7dan jdid, 0.5 = bedr). mark: 0 3adi, 1 siyam mosta7ab, 2 ma kay-t-samch, 3 ramadan. L-akher = l-9mer l-kbir d l-bita9a */
export interface MoonsData { phases: number[]; marks: number[]; sel: number; /** kay-tbeddel m3a ch-cher -> d-dow kay-3awd y-dour */ month: string; way: number; dir: string }
const MAX = 31, REACH = 2.1;

const V = /* glsl */ `
attribute vec4 aI; varying vec4 vI; varying vec2 vUv; void main() { vUv = uv; vI = aI; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;
// aI = (phase, mark, 9orb d l-yed, nemra)
const MOON = /* glsl */ `
varying vec4 vI; varying vec2 vUv; uniform vec2 uLook;
float relief(vec3 p) { return vnoise(p.xy * 2.3 + p.z * 1.7 + 3.0) * 0.55 + vnoise(p.yx * 5.2 + p.z * 3.1 + 11.0) * 0.30 + vnoise(p.xy * 11.0 - p.z * 4.0) * 0.15; }
void main() {
  vec2 q = (vUv - 0.5) * ${(REACH * 2).toFixed(1)}; float r = length(q), aa = fwidth(r) * 1.2, on = smoothstep(1.0 + aa, 1.0 - aa, r), t = vI.x * 6.2831853, dim = vI.y > 1.5 && vI.y < 2.5 ? 0.40 : 1.0;
  vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r))), L = normalize(vec3(sin(t), 0.12, -cos(t))); vec3 s = n; s.xz = mat2(0.98, -0.2, 0.2, 0.98) * s.xz; s += vec3(uLook * 0.25 * vI.z, 0.0);
  float a = relief(s), e = 0.09, bx = relief(s + vec3(e, 0.0, 0.0)) - a, by = relief(s + vec3(0.0, e, 0.0)) - a; vec3 b = normalize(n - vec3(bx, by, 0.0) * 1.25 * n.z);
  float day = dot(n, L), l = smoothstep(-0.05, 0.30, dot(b, L)) * smoothstep(-0.10, 0.10, day), sea = smoothstep(0.36, 0.62, a), full = 0.5 - 0.5 * cos(t);
  vec3 c = mix(vec3(0.62, 0.55, 0.36), vec3(1.12, 1.00, 0.74), sea) * (0.45 + 0.55 * n.z) * l * 1.32 + vec3(0.012, 0.050, 0.036) * (0.5 + a) + vec3(0.03, 0.12, 0.085) * pow(1.0 - n.z, 2.5) * (1.0 - l);
  vec4 o = vec4(ton(c), 1.0) * on; float g = (0.10 + 0.34 * full + 0.3 * vI.z) * exp(-max(r - 1.0, 0.0) * 3.6) * smoothstep(${REACH.toFixed(1)}, 1.2, r) * (1.0 - on); o.rgb += vec3(1.0, 0.84, 0.50) * g * 0.42;
  if ((vI.y > 0.5 && vI.y < 1.5) || vI.y > 2.5) { float k = (r - 1.27) / 0.095, ring = smoothstep(1.0 + aa / 0.095, 1.0, abs(k)); vec3 N = vec3(q / max(r, 0.01) * clamp(k, -1.0, 1.0), sqrt(max(0.0, 1.0 - k * k))), R = reflect(vec3(0.0, 0.0, -1.0), N); R.xy += q * 0.35; vec3 m = vI.y > 2.5 ? env(R, 0.6) * vec3(0.30, 1.0, 0.62) * 1.1 + vec3(0.02, 0.18, 0.11) : env(R, 0.9) * BRASS * 1.35 + vec3(0.16, 0.10, 0.03); o = mix(o, vec4(ton(m), 1.0), ring); }
  gl_FragColor = o * dim;
}`;
const STARS = /* glsl */ `
varying vec2 vUv; uniform vec2 uBox; uniform float uTime; void main() { vec2 p = (vUv - 0.5) * uBox / 38.0, id = floor(p); float h = hash21(id + 3.0); vec2 o = fract(p) - 0.5 - (vec2(hash21(id + 9.0), hash21(id + 5.0)) - 0.5) * 0.8; float s = step(0.62, h) * smoothstep(0.055 * h, 0.0, length(o)) * (0.45 + 0.55 * sin(uTime * (0.6 + h) + h * 60.0)); gl_FragColor = vec4(vec3(1.0, 0.92, 0.70) * s * 0.6, 0.0); }`;

export const makeMoons: Make<MoonsData> = (env: Env): Piece<MoonsData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), geo = T.keep(new PlaneGeometry(1, 1)), info = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4), uLook = { value: new Vector2() }, uBox = { value: new Vector2(1, 1) };
  const sky = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(STARS, { uBox }, T.soft)); sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);
  geo.setAttribute("aI", info); const moons = T.keep(new InstancedMesh(geo, T.mat(MOON, { uLook }, { vert: V, ...T.soft }), MAX)); moons.frustumCulled = false; scene.add(moons);
  let data: MoonsData = { phases: [], marks: [], sel: -1, month: "", way: 0, dir: "" }, w = 1, h = 1, n = 0, clock = 0, big = 0; const at = Array.from({ length: MAX }, () => ({ x: 0, y: 0, r: 10 })), near = new Float32Array(MAX), m = new Matrix4(), p = new Vector3();
  const measure = () => { const list = spotsIn(env.host, "[data-moon]"); n = Math.min(MAX, list.length); list.forEach((e, i) => { if (i < MAX) at[i] = { x: e.x + e.w / 2 - w / 2, y: h / 2 - e.y - e.h / 2, r: (e.w * 14) / 34 }; }); moons.count = n; };
  return {
    scene, cam,
    set: (d) => { const fresh = d.month !== data.month; if (d.sel !== data.sel) big = 0; data = d; requestAnimationFrame(() => { measure(); if (fresh) clock = 0; env.wake(0.8); }); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, 700); sky.scale.set(w, h, 1); uBox.value.set(w, h); measure(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; big += dt; const live = clock < 2.4 || big < 1.6 || hand.on > 0.02; uLook.value.set(clamp((hand.x * 2) / w, -1, 1), clamp((hand.y * 2) / h, -1, 1)); cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.12, hand.on * clamp(hand.y, -h / 2, h / 2) * 0.12);
      for (let i = 0; i < n; i++) {
        const a = at[i], last = i === n - 1, turn = env.reduced ? 1 : ease(last ? big / 1.3 : (clock - 0.15 - i * 0.028) / 1.1), dx = hand.x - a.x, dy = hand.y - a.y, goal = hand.on * Math.exp(-(dx * dx + dy * dy) / (a.r * a.r * 5)); near[i] = damp(near[i], goal, 9, dt);
        const s = a.r * REACH * 2 * (0.55 + 0.45 * turn) * (1 + near[i] * 0.16); m.makeScale(s, s, 1); m.setPosition(p.set(a.x + (last ? 0 : (1 - turn) * data.way * 46), a.y - (1 - turn) * a.r * 1.1, near[i] * 30)); moons.setMatrixAt(i, m);
        const ph = last ? data.phases[data.sel] ?? 0.5 : data.phases[i] ?? 0; info.setXYZW(i, ph * turn, last ? 0 : data.marks[i] ?? 0, near[i], i);
      }
      moons.instanceMatrix.needsUpdate = info.needsUpdate = true; return live;
    },
    dispose: () => T.empty(),
  };
};
