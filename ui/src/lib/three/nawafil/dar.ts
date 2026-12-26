// "Dar n-nhar" (3D): 9asr b 12 cherjem = 12 rak3a. Kol 2 rak3at: jouj chrajem kay-t-7ellou, d-dow kay-khrej w kay-ti7 3la l-7it; l-bab kay-t-7ell
// chwiya b chwiya, w s-sma kat-mchi mn l-lil l ch-chrou9. Dell 7a9i9i (shadow map kat-t-rsem ghir mli d-dow kay-t7errek).
//  - We7da = 100 "u" (u = 3ard d d-dar / 360, b7al f Dar.module.css). l-wejh dyal l-brouj = z 0 -> ktabat d DOM lass9in fih nichan.
//  - L-west d l-9asr rajje3 l-lour: ch-chrajem dyalou m-kebbrin b `DEEP` bach y-bano nichan t7t les boutons.
import { BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Points, Scene, Shape, Vector2, Vector3, Vector4 } from "three";
import { ARCH } from "@/lib/arches";
import { Spring, WindowCamera, clamp, damp, newBin, spring } from "../kit";
import { Mason, MAT, SUNLIGHT, masonMaterial } from "../mason";
import type { StageHand, StageMake, StagePiece } from "../stage";
import { hourAt, newShade, nightAt } from "../sunlight";
import { toolbox } from "../today/studio";

export interface DarData { /** 6 blouk f t-tertib li kay-ban (iser -> imin, fo9 -> ta7t): 0 msedoud, 1 t-sella, 2 we9to daba, 3 mazal ma wsel */ bays: number[]; count: number; phase: number; knock: number }
/** 580 u: 500 l l-9asr + 80 l l-ard li 9eddamo. Nefs l-9yasat f Dar.module.css */
export const DAR_H = 5.8;
const EYE = 6.4, EY = 2.45, BACK = 0.70, DEEP = (EYE + BACK) / EYE, W = 0.44, H = 0.66, COLS = [-1.2, 0, 1.2], ROWS = [2.88, 1.60];
const { plaster, tile, zellige, brass, wood, water, leaf, stone, sebka } = MAT;
/** Blasst ch-chrajem (12): x, y (9a3), z, kobr */
const WINS = [0, 1, 2, 3, 4, 5].flatMap((b) => [-1, 1].map((s) => { const c = b % 3, y = ROWS[Math.floor(b / 3)], x = COLS[c] + s * 0.265; return c === 1 ? { x: x * DEEP, y: EY + (y - EY) * DEEP, z: -BACK, k: DEEP } : { x, y, z: 0, k: 1 }; }));

const plaque = (m: Mason, x: number, y: number, w: number, h: number, z: number) => m.in(x, y, z, 0, () => { m.use(brass).box(w + 0.05, h + 0.05, 0.03, { ao: 1 }); m.use(20).quad([-w / 2, 0.025, 0.017], [w / 2, 0.025, 0.017], [w / 2, h + 0.025, 0.017], [-w / 2, h + 0.025, 0.017]); });
/** Itar d zellige dayer b jouj chrajem */
const frame = (m: Mason, x: number, y: number, k: number) => {
  const w = 1.09 * k, h = 0.80 * k, t = 0.055 * k, z = 0.012; m.use(zellige, 17 / k);
  m.in(x, y - 0.03 * k, z, 0, () => { m.quad([-w / 2, h - t, 0], [w / 2, h - t, 0], [w / 2, h, 0], [-w / 2, h, 0]).quad([-w / 2, 0, 0], [-w / 2 + t, 0, 0], [-w / 2 + t, h - t, 0], [-w / 2, h - t, 0]).quad([w / 2 - t, 0, 0], [w / 2, 0, 0], [w / 2, h - t, 0], [w / 2 - t, h - t, 0]);
    m.use(brass); [[-w / 2, h, w, 0.012], [-w / 2, 0, 0.012, h], [w / 2 - 0.012, 0, 0.012, h]].forEach(([a, b, c, d]) => m.quad([a, b, 0.006], [a + c, b, 0.006], [a + c, b + d, 0.006], [a, b + d, 0.006])); });
};
const pot = (m: Mason, r: number) => { m.use(stone).lathe([[r * 0.55, 0], [r * 0.95, r * 0.8], [r * 1.08, r * 1.0], [r * 0.9, r * 1.02], [r * 0.85, r * 0.85]], 14); m.in(0, r * 0.8, 0, 0, () => { m.use(wood).box(0.03, r * 1.6, 0.03, { top: false }); m.in(0, r * 1.2, 0, 0, () => { m.use(leaf, 0.6).ball(r * 1.35, 12); m.use(brass); [[0.4, 1.1], [1.7, 0.7], [2.9, 1.4], [4.1, 0.9], [5.2, 1.6], [0.1, 1.9]].forEach(([t, y]) => m.in(Math.sin(t) * r * 1.22, y * r * 0.9, Math.cos(t) * r * 1.22, 0, () => m.ball(r * 0.13, 6))); }); }); };
const lantern = (m: Mason, k: number) => { m.use(stone).box(0.15 * k, 0.22 * k, 0.15 * k); m.in(0, 0.22 * k, 0, 0, () => { m.use(MAT.glow, 15).box(0.09 * k, 0.12 * k, 0.09 * k, { ao: 1 }); m.use(brass).in(0, 0.12 * k, 0, 0, () => { m.hip(0.14 * k, 0.14 * k, 0.09 * k); m.in(0, 0.08 * k, 0, 0, () => m.ball(0.014 * k, 6)); }); }); };

const darGeometry = (lite: boolean) => {
  const m = new Mason(), ev = lite ? 4 : 2, wall: [number, number] = [plaster, 0.25];
  // ---- Brouj (wejhhom = z 0)
  [-1, 1].forEach((s) => m.in(s * 1.2, 0, 0, 0, () => {
    const TW = 1.14, TH = 4.16;
    m.arcade(TW, TH, [...[0, 1].flatMap((r) => [0, 1].map((k) => ({ x: k ? 0.265 : -0.265, w: W, h: H, y: ROWS[r], back: false }))), { x: 0, w: 0.80, h: 0.90, y: 0.12, lit: 13 }], { deep: 0.15, every: ev, wall });
    m.in(0, 0, -0.65, 0, () => m.use(plaster, 0.35).box(TW, TH, 1.3, { faces: "blr" }));
    ROWS.forEach((y) => { frame(m, 0, y, 1); plaque(m, 0, y - 0.42, 1.04, 0.33, 0); });
    m.use(sebka, 5.2).quad([-TW / 2 + 0.05, 3.70, 0.006], [TW / 2 - 0.05, 3.70, 0.006], [TW / 2 - 0.05, 4.02, 0.006], [-TW / 2 + 0.05, 4.02, 0.006]);
    m.use(brass); [3.68, 4.02].forEach((y) => m.quad([-TW / 2, y, 0.010], [TW / 2, y, 0.010], [TW / 2, y + 0.02, 0.010], [-TW / 2, y + 0.02, 0.010]));
    m.in(0, TH, -0.05, 0, () => { m.use(plaster, 0.1).merlons(TW, 0.17, 5); }); [-1, 1].forEach((k) => m.in(k * (TW / 2 - 0.05), TH, -0.65, Math.PI / 2, () => m.use(plaster, 0.1).merlons(1.2, 0.17, 5)));
    m.in(0, TH, -0.66, 0, () => { m.use(plaster, 0.2).box(0.46, 0.34, 0.46, { ao: 0.8 }); m.in(0, 0, 0.241, 0, () => m.arcade(0.40, 0.33, [{ x: 0, w: 0.17, h: 0.25, y: 0.04, lit: 14 }], { deep: 0.01, every: 6, wall: [plaster, 0.2] })); m.use(zellige, 12).box(0.50, 0.001, 0.50); m.in(0, 0.34, 0, 0, () => { m.use(wood).box(0.54, 0.02, 0.54); m.use(tile).in(0, 0.02, 0, 0, () => m.hip(0.58, 0.58, 0.24)); m.use(brass); m.in(0, 0.25, 0, 0, () => { m.ball(0.030, 8); m.in(0, 0.055, 0, 0, () => m.ball(0.020, 8)); }); }); });
  }));
  // ---- L-west: rajje3 l-lour, bab kbir, 9ermoud
  m.in(0, 0, -BACK, 0, () => {
    const BW = 1.32, BH = 3.92, mid = [2, 3, 8, 9];
    m.arcade(BW, BH, [...mid.map((i) => ({ x: WINS[i].x, w: W * DEEP, h: H * DEEP, y: WINS[i].y, back: false })), { x: 0, w: 0.80, h: 1.0, y: 0.045, back: false }], { deep: 0.17, every: ev, wall: [plaster, 0.1] });
    ROWS.forEach((y) => { frame(m, 0, EY + (y - EY) * DEEP, DEEP); plaque(m, 0, EY + (y - 0.42 - EY) * DEEP, 1.04 * DEEP, 0.33 * DEEP, 0); });
    m.use(zellige, 9).quad([-0.64, 0, 0.008], [-0.42, 0, 0.008], [-0.42, 0.62, 0.008], [-0.64, 0.62, 0.008]).quad([0.42, 0, 0.008], [0.64, 0, 0.008], [0.64, 0.62, 0.008], [0.42, 0.62, 0.008]);
    m.use(brass).quad([-0.64, 0.62, 0.012], [-0.42, 0.62, 0.012], [-0.42, 0.64, 0.012], [-0.64, 0.64, 0.012]).quad([0.42, 0.62, 0.012], [0.64, 0.62, 0.012], [0.64, 0.64, 0.012], [0.42, 0.64, 0.012]);
    m.use(sebka, 5).quad([-0.62, 3.80, 0.006], [0.62, 3.80, 0.006], [0.62, 3.92, 0.006], [-0.62, 3.92, 0.006]);
    m.in(0, BH, -0.33, 0, () => { m.use(wood).box(1.5, 0.03, 0.80); m.in(0, 0.03, 0, 0, () => { m.use(tile).hip(1.5, 0.90, 0.34, 0.9); m.use(brass); m.in(0, 0.33, 0, 0, () => { m.box(0.9, 0.022, 0.03); [[0, 0.045], [0.075, 0.034], [0.13, 0.024]].forEach(([y, r]) => m.in(0, y, 0, 0, () => m.ball(r, 10))); m.lathe([[0.008, 0.1], [0.008, 0.26]], 6); }); }); });
  });
  // ---- L-ard: sahn, derjat, sa9ya, khessa, nabat
  m.use(zellige, 3.4, 1).quad([-2.6, 0, 2.4], [2.6, 0, 2.4], [2.6, 0, -0.72], [-2.6, 0, -0.72], [[-2.6, -2.4], [2.6, -2.4], [2.6, 0.72], [-2.6, 0.72]], [0.9, 0.55]);
  [0.13, 0.065].forEach((h, i) => m.in(0, 0, -BACK + 0.13 + i * 0.12, 0, () => m.use(stone, 0.6).box(1.06 + i * 0.16, h * 0.34, 0.13)));
  m.in(0, 0.004, 0.42, 0, () => { m.use(stone).box(0.26, 0.012, 1.40); m.use(water).quad([-0.075, 0.016, 0.72], [0.075, 0.016, 0.72], [0.075, 0.016, -0.72], [-0.075, 0.016, -0.72], [[0, 0], [0.15, 0], [0.15, 1.44], [0, 1.44]]); });
  m.in(0, 0, 0.62, 0, () => { m.use(stone).star(0.42, 0.075); m.use(zellige, 7).star(0.385, 0.078); m.in(0, 0.08, 0, 0, () => m.use(water).star(0.335, 0.002)); m.use(stone).lathe([[0.075, 0.07], [0.035, 0.11], [0.035, 0.19], [0.13, 0.235], [0.145, 0.25], [0.12, 0.248]], 18); m.use(water).lathe([[0.125, 0.245], [0, 0.247]], 18); });
  [-1, 1].forEach((s) => { m.in(s * 0.60, 0, 0.12, 0, () => lantern(m, 1)); m.in(s * 1.22, 0, 1.12, 0, () => pot(m, 0.125)); m.in(s * 1.74, 0, 0.30, 0, () => pot(m, 0.15)); });
  return m.build();
};
/** Nos dyal deffa b 9ews: l-mfasel f x = 0, m-ddouda l +x */
const leafGeometry = () => {
  const pts = ARCH.horseshoe.pts, half = pts.filter(([x]) => x <= 0.5001).map(([x, y]) => new Vector2(x * W, (1 - y) * H)), s = new Shape([...half, new Vector2(W / 2, H), new Vector2(W / 2, 0)]);
  return new ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false, curveSegments: 1 });
};
const LEAF_V = /* glsl */ `
attribute vec2 aOn; varying vec3 vP, vN, vO; varying vec2 vOn, vUv; void main() { vOn = aOn; vUv = uv; vO = position; mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const LEAF_F = (door: boolean) => /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vOn;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec2 p = vO.xy; float aa = fwidth(p.x) + fwidth(p.y);
  ${door ? /* glsl */ `vec4 z = zellige(p * 6.2); float line = 1.0 - smoothstep(0.035, 0.035 + aa * 9.0, z.x), stud = smoothstep(0.030 + aa * 3.0, 0.024, length((fract(p * 6.2) - 0.5) / 6.2 * 5.4)); vec3 c = mix(vec3(0.020, 0.200, 0.135), vec3(0.034, 0.300, 0.200), z.y); float g = max(line * 0.9, stud);`
    : /* glsl */ `vec2 d = vec2(p.x + p.y, p.x - p.y) * 14.0, f = abs(fract(d) - 0.5); float net = smoothstep(0.24, 0.24 + aa * 16.0, max(f.x, f.y)), edge = 0.0; vec3 c = mix(vec3(0.016, 0.105, 0.072), vec3(0.150, 0.080, 0.030), 0.72) * (0.55 + 0.75 * net); float g = 0.0; edge = smoothstep(0.018, 0.010, p.x); g = edge * 0.8;`}
  float sh = shaded(vP, N); vec3 L = daylight(N, sh, 0.85), col = c * L * 1.25; col = mix(col, env(reflect(-V, N), 0.5) * BRASS * (0.35 + 0.6 * L.g), g);
  col += c * vec3(1.0, 0.62, 0.25) * vOn.x * 5.0 * (0.4 + 0.6 * abs(N.x)) + ${door ? "0.0" : "(1.0 - net) * vec3(1.0, 0.56, 0.18) * vOn.y * 0.9"}; gl_FragColor = vec4(ton(col), 1.0);
}`;
/** Dakhel l-bit: fanous m3elle9 w d-dow 3la l-7it. aOn.x = ch7al m-dwi, aOn.y = 1 l l-bab (kay-ban mno r-riad) */
const ROOM_F = /* glsl */ `
varying vec2 vUv, vOn; uniform float uTime, uDawn;
void main() {
  vec2 p = vUv - vec2(0.5, 0.0); vec3 c;
  if (vOn.y < 0.5) {
    p.y *= 1.5; float on = vOn.x, d = length(p - vec2(0.0, 0.74)), k = smoothstep(0.075, 0.065, max(abs(p.x) * 1.15 + abs(p.y - 0.74) * 0.42, abs(p.y - 0.74) * 0.62)), rod = smoothstep(0.008, 0.004, abs(p.x)) * step(0.80, p.y);
    vec2 g = p * 6.0; float tile_ = 1.0 - smoothstep(0.02, 0.07, zellige(g).x); vec3 wall = mix(vec3(1.0, 0.56, 0.17), vec3(0.80, 0.34, 0.07), smoothstep(0.1, 0.75, d)) * (1.0 - 0.16 * tile_ * step(p.y, 0.44));
    c = wall * (0.40 + 1.9 * exp(-d * d * 5.0)); c = mix(c, vec3(1.0, 0.86, 0.55) * 2.6, k); c = mix(c, vec3(0.20, 0.08, 0.01), rod); c *= on * (0.94 + 0.06 * sin(uTime * 3.1 + vUv.x)); c += vec3(0.010, 0.022, 0.016);
  } else {
    float on = vOn.x; vec3 sky_ = mix(vec3(1.0, 0.78, 0.40), vec3(0.30, 0.62, 0.40), smoothstep(0.25, 1.0, p.y)) * (0.8 + 1.4 * exp(-length(p - vec2(0.0, 0.36)) * 3.4)); float w = 0.01;
    float tree = 1e3; for (int i = 0; i < 3; i++) { float s = i == 0 ? -0.30 : i == 1 ? 0.30 : 0.44, hh = i == 2 ? 0.52 : 0.70; tree = min(tree, abs(p.x - s) - 0.075 * smoothstep(hh, 0.18, p.y) * smoothstep(0.16, 0.26, p.y)); }
    float bush = p.y - 0.20 - 0.05 * vnoise(vec2(p.x * 9.0, 1.0)); c = mix(sky_, vec3(0.030, 0.190, 0.095), smoothstep(w, -w, min(tree, bush))); float path = smoothstep(0.02, -0.02, abs(p.x) - 0.06 - (0.22 - p.y) * 1.1) * step(p.y, 0.22); c = mix(c, vec3(1.0, 0.84, 0.52) * 0.95, path); c *= on; c += vec3(0.008, 0.020, 0.014);
  }
  gl_FragColor = vec4(ton(c), 1.0);
}`;
/** S-sma, jbal, 9mar b l-chkel dyalo, chrou9 */
const SKY = /* glsl */ `
varying vec2 vUv; uniform vec3 uTop, uMid, uLow, uEdge, uSunCol; uniform float uNight, uTime, uPhase, uDawn; uniform vec2 uBox; uniform vec3 uMoonAt;
float ridge(float x, float s) { return 0.10 * vnoise(vec2(x * 2.2 + s, s)) + 0.05 * vnoise(vec2(x * 6.0 + s, s)) + 0.018 * vnoise(vec2(x * 17.0, s)); }
void main() {
  vec2 p = vec2((vUv.x - 0.5) * uBox.x / uBox.y, vUv.y); float e = clamp((p.y - 0.10) / 0.9, 0.0, 1.0);
  vec3 c = e > 0.55 ? mix(uMid, uTop, smoothstep(0.55, 1.0, e)) : e > 0.25 ? mix(uLow, uMid, smoothstep(0.25, 0.55, e)) : mix(uEdge, uLow, smoothstep(0.0, 0.25, e));
  c += vec3(1.0, 0.72, 0.36) * uDawn * (0.95 * exp(-length((p - vec2(0.0, 0.30)) * vec2(0.9, 1.15)) * 2.6));
  float n = vnoise(vec2(p.x * 3.0 + uTime * 0.008, p.y * 13.0)) * 0.6 + vnoise(vec2(p.x * 8.0 - uTime * 0.012, p.y * 30.0)) * 0.4; c = mix(c, mix(uEdge, vec3(1.0, 0.82, 0.52), 0.4), smoothstep(0.55, 0.9, n) * 0.35 * (1.0 - 0.7 * uNight) * smoothstep(0.25, 0.5, e));
  vec2 g = p * 19.0, id = floor(g); float h = hash21(id + 2.0); vec2 o = fract(g) - 0.5 - (vec2(hash21(id + 9.0), hash21(id + 5.0)) - 0.5) * 0.7; c += vec3(1.0, 0.94, 0.78) * step(0.66, h) * smoothstep(0.10 * h, 0.0, length(o)) * (0.5 + 0.5 * sin(uTime * (0.7 + h) + h * 50.0)) * uNight * smoothstep(0.2, 0.5, e);
  vec2 q = (p - uMoonAt.xy) / uMoonAt.z; float r = length(q), on = smoothstep(1.03, 0.97, r), z = sqrt(max(0.0, 1.0 - r * r)), t = uPhase * 6.2831853; float l = smoothstep(-0.05, 0.14, dot(vec3(q, z), normalize(vec3(sin(t), 0.10, -cos(t))))), cr = vnoise(q * 2.1 + 3.0) * 0.6 + vnoise(q * mat2(0.8, 0.6, -0.6, 0.8) * 4.3 + 7.0) * 0.4;
  float up = mix(1.0, 0.25, uDawn); c = mix(c, c * 0.8 + mix(vec3(0.70, 0.68, 0.52), vec3(1.0, 0.95, 0.76), smoothstep(0.25, 0.7, cr)) * (0.05 + l) * up, on); c += vec3(0.80, 0.90, 0.66) * (0.20 * exp(-max(r - 1.0, 0.0) * 1.1) + 0.05 * exp(-r * 0.22)) * up * (1.0 - on);
  float w = fwidth(p.y); c = mix(c, mix(uLow, uMid, 0.5) * 0.62, smoothstep(w, -w, p.y - 0.17 - ridge(p.x + 1.0, 3.0))); c = mix(c, mix(uMid, uTop, 0.6) * 0.50, smoothstep(w, -w, p.y - 0.11 - ridge(p.x + 4.0, 8.0)));
  gl_FragColor = vec4(c + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
const MOTE_V = /* glsl */ `
attribute vec4 aR; uniform float uTime, uAmt, uPt, uK; varying float vA;
void main() { float t = fract(aR.x + uTime * (0.03 + 0.03 * aR.w)); vec3 p = vec3((aR.y - 0.5) * 3.4 + 0.12 * sin(uTime * 0.6 + aR.z * 20.0), t * 4.6 * aR.w + 0.1, -0.3 + aR.z * 1.4); vA = sin(t * 3.14159) * step(aR.z, uAmt); vec4 w = modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = uPt * (0.6 + aR.w); }`;
const MOTE_F = "varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.80, 0.42) * vA * (smoothstep(0.5, 0.0, d) * 0.5 + smoothstep(0.16, 0.05, d)), 0.0); }";
/** Dow li kay-khrej mn l-bab 3la l-ard */
const BEAM = `varying vec2 vUv; uniform float uAmt; void main() { float x = abs(vUv.x - 0.5) * 2.0, s = mix(0.34, 1.0, 1.0 - vUv.y); float a = smoothstep(s, s * 0.35, x) * smoothstep(0.0, 0.7, vUv.y); gl_FragColor = vec4(vec3(1.0, 0.66, 0.28) * a * uAmt, 0.0); }`;
const EXTRA = /* glsl */ `else if (id > 19.5) { vec4 z = zellige(p * 9.0); col = mix(vec3(0.006, 0.060, 0.042), vec3(0.010, 0.085, 0.058), z.y); spec = 0.5; col *= 0.75; }`;

export const makeDar: StageMake<DarData> = (env): StagePiece<DarData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), root = new Group(), lite = env.lite, col = () => ({ value: new Vector3() });
  const G = { uTime: T.time, uSunCol: col(), uSky: col(), uFloor: col(), uTop: col(), uMid: col(), uLow: col(), uEdge: col(), uNight: { value: 1 }, uDawn: { value: 0 }, uPhase: { value: 0 }, uBox: { value: new Vector2(1, 1) }, uMoonAt: { value: new Vector3(0, 0.9, 0.04) }, uScale: { value: 1 }, uAmt: { value: 0 }, uLit: { value: new Array<number>(16).fill(0) }, uLamp: { value: Array.from({ length: 7 }, () => new Vector4()) }, uPlaster: { value: new Vector3(0.86, 0.72, 0.49) }, uPlasterB: { value: new Vector3(0.74, 0.54, 0.32) } };
  const geo = bin.keep(darGeometry(lite)), shade = bin.keep(newShade(env.renderer, [{ geo, like: root }], lite ? 768 : 1280)), U = { ...G, ...shade.uniforms };
  const house = new Mesh(geo, bin.keep(masonMaterial(U, { fine: !lite, lamps: 7, extra: EXTRA }))); house.frustumCulled = false; root.add(house); scene.add(root);
  const sky = new Mesh(bin.keep(new PlaneGeometry(1, 1)), T.mat(SKY, G, { depthWrite: false })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const mk = (f: string) => T.mat(SUNLIGHT + f, U, { vert: LEAF_V, side: DoubleSide });
  const leaves = new InstancedMesh(bin.keep(leafGeometry()), mk(LEAF_F(false)), 24), on = new InstancedBufferAttribute(new Float32Array(48), 2); leaves.geometry.setAttribute("aOn", on); leaves.frustumCulled = false; root.add(leaves); bin.keep(leaves);
  const roomGeo = bin.keep(new PlaneGeometry(1, 1)); roomGeo.translate(0, 0.5, 0); const rOn = new InstancedBufferAttribute(new Float32Array(26), 2), rooms = new InstancedMesh(roomGeo, mk(ROOM_F), 13); roomGeo.setAttribute("aOn", rOn); rooms.frustumCulled = false; root.add(rooms); bin.keep(rooms);
  WINS.forEach((q, i) => rooms.setMatrixAt(i, new Matrix4().makeScale(W * 1.12 * q.k, H * 1.06 * q.k, 1).setPosition(q.x, q.y - 0.02, q.z - 0.15))); rooms.setMatrixAt(12, new Matrix4().makeScale(1.16, 1.24, 1).setPosition(0, 0, -BACK - 0.55)); rOn.setXY(12, 0, 1);
  const doorGeo = bin.keep(leafGeometry()); doorGeo.scale(0.80 / W, 1.0 / H, 1.8); const doors = new InstancedMesh(doorGeo, mk(LEAF_F(true)), 2), dOn = new InstancedBufferAttribute(new Float32Array(4), 2); doorGeo.setAttribute("aOn", dOn); doors.frustumCulled = false; root.add(doors); bin.keep(doors);
  const beam = new Mesh(bin.keep(new PlaneGeometry(2.0, 1.5)), T.mat(BEAM, { uAmt: { value: 0 } }, { ...T.soft })); beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.03, 0.02); beam.renderOrder = 5; root.add(beam); const beamAmt = (beam.material as unknown as { uniforms: { uAmt: { value: number } } }).uniforms.uAmt;
  const M = lite ? 26 : 60, mg = bin.keep(new BufferGeometry()); mg.setAttribute("position", new BufferAttribute(new Float32Array(M * 3), 3)); mg.setAttribute("aR", new BufferAttribute(new Float32Array(M * 4).map(() => Math.random()), 4));
  const uPt = { value: 6 }, motes = new Points(mg, T.mat(MOTE_F, { uAmt: G.uAmt, uPt }, { vert: MOTE_V, ...T.soft })); motes.frustumCulled = false; motes.renderOrder = 8; root.add(motes);

  let data: DarData = { bays: [0, 0, 0, 0, 0, 0], count: 0, phase: 0.3, knock: 0 }, w = 1, h = 1, k = 1, first = true, clock = 0, p = 0, shake = 0;
  const open: Spring[] = Array.from({ length: 12 }, () => ({ x: 0, v: 0 })), gate: Spring = { x: 0, v: 0 }, lit = new Float32Array(12), since = new Float32Array(6).fill(9), sun = new Vector3(), zv = new Vector3(), m4 = new Matrix4(), r4 = new Matrix4();
  return {
    scene, cam,
    set: (d) => { if (!first) d.bays.forEach((b, i) => { if ((b === 1) !== (data.bays[i] === 1)) since[i] = 0; }); if (!first && d.knock !== data.knock) shake = 1; data = d; G.uPhase.value = d.phase; if (first) { p = d.count / 12; first = false; } },
    size: (a, b) => {
      w = a; h = b; k = w / 3.6; cam.size(w, h, EYE * k); root.scale.setScalar(k); root.position.set(0, h / 2 - 5.0 * k, 0); G.uScale.value = k * 1.7; uPt.value = k * 0.055 * env.renderer.getPixelRatio();
      const far = 3.2 * k, f = (EYE * k + far) / (EYE * k); sky.position.set(0, 0, -far); sky.scale.set(w * f * 1.25, h * f * 1.12, 1); G.uBox.value.set(w * f * 1.25, h * f * 1.12); G.uMoonAt.value.set(0, 0.5 + (0.5 - 0.47 / DAR_H) / 1.12, 0.036); shade.stale();
    },
    frame: (dt, t, hand: StageHand) => {
      T.time.value = t; clock += dt; let live = clock < 2.4; const calm = env.calm ? 0.35 : 1;
      const was = p; p = damp(p, data.count / 12, 1.6, dt); if (Math.abs(was - p) > 2e-4) live = true;
      const alt = -0.34 + 0.375 * p * p, hour = hourAt(alt), night = nightAt(alt), power = (0.46 + 0.54 * Math.min(1, Math.abs(alt - 0.03) * 4)) * hour.power; G.uSunCol.value.set(hour.sun[0], hour.sun[1], hour.sun[2]).multiplyScalar(power);
      ([["uSky", hour.sky], ["uFloor", hour.floor], ["uTop", hour.top], ["uMid", hour.mid], ["uLow", hour.low], ["uEdge", hour.edge]] as const).forEach(([n, v]) => G[n].value.set(v[0], v[1], v[2])); const moon = 1 + 0.55 * (1 - p); G.uSunCol.value.multiplyScalar(moon); G.uSky.value.multiplyScalar(moon); G.uNight.value = night; G.uDawn.value = clamp(p * p * 1.1);
      sun.set(-0.62 + 0.28 * p, 0.74 - 0.22 * p, 0.66).normalize();
      for (let i = 0; i < 6; i++) {
        since[i] += dt; const s = data.bays[i], breathe = 0.5 + 0.5 * Math.sin(t * 2.1 + i), late = clock < 0.35 + i * 0.13;
        for (let j = 0; j < 2; j++) {
          const n = i * 2 + j, q = WINS[n], o = open[n], hold = late || since[i] < j * 0.14; if (!hold || s !== 1) { if (spring(o, s === 1 ? 1.95 : s === 2 ? 0.30 + 0.16 * breathe : 0, s === 1 ? 30 : 46, s === 1 ? 5.2 : 9, dt)) live = true; }
          const goal = s === 1 && !hold ? 1 : s === 2 ? 0.45 + 0.35 * breathe : s === 0 ? 0.05 : 0.015; lit[n] = damp(lit[n], goal, 4, dt); rOn.setX(n, lit[n]);
          for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, id = n * 2 + e; m4.makeTranslation(q.x + g * (W / 2) * q.k, q.y, q.z + 0.012); r4.makeRotationY(g * o.x); m4.multiply(r4); r4.makeScale(-g * q.k, q.k, q.k); m4.multiply(r4); leaves.setMatrixAt(id, m4); on.setXY(id, lit[n] * clamp(o.x), s === 2 ? lit[n] : 0); }
        }
        const c = i % 3, d = c === 1 ? DEEP : 1; zv.set(COLS[c] * d, EY + (ROWS[Math.floor(i / 3)] + 0.30 - EY) * d, (c === 1 ? -BACK : 0) + 0.34).multiplyScalar(k).add(root.position); G.uLamp.value[i].set(zv.x, zv.y, zv.z, lit[i * 2] * 0.62);
      }
      shake = Math.max(0, shake - dt * 1.8); if (shake) live = true; if (spring(gate, p * p * 1.55 + shake * 0.07 * Math.sin(shake * 34), 22, 5, dt)) live = true;
      const D = G.uLit.value; rOn.setX(12, 0.12 + 0.95 * p); D[13] = 0; D[14] = 0.10 + 0.7 * night; D[15] = 0.15 + night; zv.set(0, 0.5, -BACK + 0.35).multiplyScalar(k).add(root.position); G.uLamp.value[6].set(zv.x, zv.y, zv.z, p * 1.1); beamAmt.value = 0.34 * p * p * (0.4 + 0.6 * night) + 0.10 * p;
      for (let e = 0; e < 2; e++) { const g = e ? 1 : -1; m4.makeTranslation(g * 0.40, 0.045, -BACK - 0.03); r4.makeRotationY(-g * gate.x); m4.multiply(r4); r4.makeScale(-g, 1, 1); m4.multiply(r4); doors.setMatrixAt(e, m4); dOn.setXY(e, clamp(gate.x) * 0.25, 0); }
      leaves.instanceMatrix.needsUpdate = doors.instanceMatrix.needsUpdate = on.needsUpdate = dOn.needsUpdate = rOn.needsUpdate = true; G.uAmt.value = p;
      root.updateMatrixWorld(true); zv.set(0, 2.2 * k, -0.2 * k).add(root.position); shade.cast(sun, zv, 3.2 * k, 0);
      const ex = clamp(hand.lookX * 0.34 + hand.on * clamp(hand.x / w, -0.5, 0.5) * 0.3 + Math.sin(t * 0.21) * 0.10, -0.6, 0.6) * calm, ey = clamp(hand.lookY * 0.12 - hand.scroll * 0.5, -0.6, 0.3) * calm;
      cam.eye(ex * k, h / 2 - (5.0 - EY) * k + ey * k); return live;
    },
    dispose: () => { bin.empty(); T.empty(); },
  };
};
