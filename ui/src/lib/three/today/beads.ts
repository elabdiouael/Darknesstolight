// Sebha: 33 7ebba 7a9i9iya (verlet): t9ila, kat-tsadem m3a l-yed, kat-t-hezz w kat-rje3 l blasstha. Li t-tesb7o = dhab, li b9aw = zmerrod.
import { InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, PlaneGeometry, Quaternion, Scene, SphereGeometry, Vector2, Vector3 } from "three";
import { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, WindowCamera, clamp, damp } from "../kit";
import { ready } from "./assets";
import { SHADOW_FRAG, niche, toolbox } from "./studio";

export interface BeadsData { /** 0..33 */ lit: number; rtl: boolean; /** px l-fo9 (men fin kay-bda l-kheit) */ top: number; foot: number }
const N = 33, BEAD_V = /* glsl */ `attribute float aLit; varying vec3 vP, vN, vO; varying float vK; void main() { vK = aLit; vO = position; mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BEAD_F = /* glsl */ `
varying vec3 vP, vN, vO; varying float vK; uniform vec3 uL;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Ld = normalize(uL - vP), R = reflect(-V, N); float f = pow(1.0 - max(dot(N, V), 0.0), 3.0), vein = vnoise(vO.xy * 2.6 + vO.z * 1.7) * 0.6 + vnoise(vO.yz * 6.0) * 0.4;
  // Zmerrod: d-dow kay-dkhol men jiha w kay-khrej men l-khra
  vec3 em = mix(vec3(0.006, 0.12, 0.075), vec3(0.03, 0.42, 0.27), vein) * (0.30 + 0.75 * max(dot(N, Ld), 0.0)) + vec3(0.06, 0.66, 0.40) * pow(max(dot(-V, reflect(-Ld, N) * 0.4 - Ld), 0.0), 2.0) * 0.4 + vec3(0.05, 0.50, 0.30) * pow(max(0.5 - 0.5 * dot(N, Ld), 0.0), 2.0) * 0.45;
  em += env(R, 0.5) * (0.10 + 0.55 * f) + vec3(1.0, 0.95, 0.8) * pow(max(dot(N, normalize(Ld + V)), 0.0), 90.0) * 1.3;
  float ring = smoothstep(0.05, 0.02, abs(abs(vO.x) - 0.42)); vec3 au = env(R, 1.0) * BRASS * (1.0 - 0.45 * ring) + ${GOLD} * (0.16 + 0.25 * max(dot(N, Ld), 0.0));
  float cap = smoothstep(0.86, 0.90, abs(vO.x)); vec3 c = mix(mix(em, au, smoothstep(0.35, 0.65, vK)), env(R, 0.8) * BRASS, cap);
  gl_FragColor = vec4(ton(c), 1.0);
}`;
const TASSEL_F = `varying vec3 vP, vN, vO; uniform vec3 uL; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float a = atan(vO.z, vO.x), silk = step(vO.y, -1.55); N = normalize(N + silk * 0.6 * sin(a * 34.0 + sin(vO.y * 4.0)) * vec3(-N.z, 0.0, N.x)); vec3 m = env(reflect(-V, N), 0.9) * BRASS, s = vec3(0.05, 0.36, 0.235) * (0.35 + 0.9 * max(dot(N, normalize(uL - vP)), 0.0)); gl_FragColor = vec4(ton(mix(m, s, silk)), 1.0); }`;
const DARK_V = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;

export const makeBeads: Make<BeadsData> = (env: Env): Piece<BeadsData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), uL = { value: new Vector3() }, room = niche(T); scene.add(room.mesh);
  const lit = new Float32Array(N), attr = new InstancedBufferAttribute(lit, 1), ball = T.keep(new SphereGeometry(1, env.lite ? 20 : 28, env.lite ? 14 : 20)); ball.rotateZ(Math.PI / 2); ball.setAttribute("aLit", attr);
  const beads = new InstancedMesh(ball, T.mat(BEAD_F, { uL }, { vert: BEAD_V }), N), dark = new InstancedMesh(T.keep(new PlaneGeometry(1, 1)), T.mat(SHADOW_FRAG, { uDark: { value: 0.55 } }, { vert: DARK_V, ...T.soft }), N); beads.frustumCulled = dark.frustumCulled = false; dark.renderOrder = -4; scene.add(dark, beads);
  const tas = new Mesh(T.keep(new LatheGeometry([[0, 0], [0.32, -0.1], [0.42, -0.4], [0.3, -0.7], [0.6, -0.95], [0.72, -1.25], [0.5, -1.5], [0.56, -1.56], [0.62, -2.6], [0.82, -4.6], [0.0, -4.5]].map(([x, y]) => new Vector2(x, y)), 26)), T.mat(TASSEL_F, { uL })); tas.frustumCulled = false; scene.add(tas);
  // N9at: P = daba, O = 9bel (x, y, z)
  const P = new Float32Array((N + 3) * 3), O = new Float32Array((N + 3) * 3); let data: BeadsData = { lit: 0, rtl: false, top: 20, foot: 20 }, w = 1, h = 1, r = 8, seg = 16, placed = false, calm = 0, acc = 0;
  const m4 = new Matrix4(), q = new Quaternion(), ax = new Vector3(1, 0, 0), dir = new Vector3(), pos = new Vector3(), scl = new Vector3(), down = new Vector3(0, -1, 0), TAIL = N, z0 = -22;
  const ends = () => [-w / 2 + r * 0.6, h / 2 - data.top, w / 2 - r * 0.6, h / 2 - data.top];
  const step = (dt: number, hand: Hand) => {
    const g = -1500 * dt * dt, [ax0, ay0, bx0, by0] = ends(); let e = 0;
    for (let i = 0; i < N + 1; i++) for (let k = 0; k < 3; k++) { const j = i * 3 + k, v = clamp((P[j] - O[j]) * (k === 2 ? 0.93 : 0.984), -14, 14); O[j] = P[j]; P[j] += v + (k === 1 ? g : k === 2 ? (z0 - P[j]) * 0.02 : 0); }
    if (hand.on > 0.15) {
      const reach = r * 2.6; for (let i = 0; i < N + 1; i++) { const j = i * 3, dx = P[j] - hand.x, dy = P[j + 1] - hand.y, d = Math.hypot(dx, dy) || 1; if (d < reach) { const k = (1 - d / reach) * hand.on; P[j] += clamp(hand.dx, -18, 18) * k * 0.5 + (dx / d) * k * 1.2; P[j + 1] += clamp(hand.dy, -18, 18) * k * 0.5 + (dy / d) * k * 1.2; P[j + 2] -= k * 1.6; } }
    }
    for (let it = 0; it < 14; it++) {
      P[0] = ax0; P[1] = ay0; P[2] = z0; const L = (N - 1) * 3; P[L] = bx0; P[L + 1] = by0; P[L + 2] = z0;
      for (let i = 0; i < N; i++) { const a = (i < N - 1 ? i : 16) * 3, b = (i < N - 1 ? i + 1 : TAIL) * 3, want = i < N - 1 ? seg : r * 5.2, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.hypot(dx, dy, dz) || 1, k = ((d - want) / d) * 0.5, wa = i === N - 1 ? 0.24 : 1, wb = i === N - 1 ? 1.76 : 1; P[a] += dx * k * wa; P[a + 1] += dy * k * wa; P[a + 2] += dz * k * wa; P[b] -= dx * k * wb; P[b + 1] -= dy * k * wb; P[b + 2] -= dz * k * wb; }
    }
    for (let i = 0; i < N + 1; i++) { const j = i * 3; e = Math.max(e, Math.abs(P[j] - O[j]) + Math.abs(P[j + 1] - O[j + 1])); }
    return e;
  };
  const still: Hand = { x: 0, y: 0, on: 0, over: false, down: false, dx: 0, dy: 0 };
  const lay = () => {
    if (w < 2) return;
    r = clamp(w * 0.0226, 7.2, 12); seg = r * 1.98; const [x0, y0, x1] = ends(), span = x1 - x0, sag = Math.sqrt(Math.max(1, ((N - 1) * seg - span) * span * 0.375));
    const drop = Math.min(sag, h - data.top - data.foot - r * 6.4); if (drop < sag) seg = (span + (8 * drop * drop) / (3 * span)) / (N - 1);
    for (let i = 0; i < N; i++) { const t = i / (N - 1); P[i * 3] = x0 + span * t; P[i * 3 + 1] = y0 - drop * 4 * t * (1 - t) * (placed || env.reduced ? 1 : 0.55); P[i * 3 + 2] = z0; }
    P[TAIL * 3] = 0; P[TAIL * 3 + 1] = P[16 * 3 + 1] - r * 5; P[TAIL * 3 + 2] = z0; O.set(P); placed = true; calm = 0;
    if (env.reduced) for (let i = 0; i < 240; i++) step(1 / 60, still);
  };
  return {
    scene, cam, still: true,
    frame: (dt, t, hand) => {
      T.time.value = t; let live = false; const hx = hand.dx, hy = hand.dy;
      if (!env.reduced) { acc = Math.min(acc + dt, 0.05); const H = 1 / 120; let n = Math.floor(acc / H); acc -= n * H; hand.dx /= Math.max(1, n); hand.dy /= Math.max(1, n); let e = 0; while (n-- > 0) e = Math.max(e, step(H, hand)); hand.dx = hx; hand.dy = hy; calm = e < 0.035 ? calm + dt : 0; live = calm < 0.4; }
      for (let i = 0; i < N; i++) {
        const k = data.rtl ? N - 1 - i : i, was = lit[i]; lit[i] = env.reduced ? +(k < data.lit) : damp(was, k < data.lit ? 1 : 0, 6 / (1 + k * 0.14), dt); if (Math.abs(was - lit[i]) > 0.002) live = true;
        const a = Math.max(0, i - 1) * 3, b = Math.min(N - 1, i + 1) * 3, j = i * 3; dir.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]).normalize(); q.setFromUnitVectors(ax, dir);
        pos.set(P[j], P[j + 1], P[j + 2]); beads.setMatrixAt(i, m4.compose(pos, q, scl.setScalar(r))); q.identity(); pos.set(P[j] + r * 0.9, P[j + 1] - r * 1.5, -room.u.uDeep.value + 3); dark.setMatrixAt(i, m4.compose(pos, q, scl.setScalar(r * 4.4)));
      }
      const m = 16 * 3, e = TAIL * 3; dir.set(P[e] - P[m], P[e + 1] - P[m + 1], P[e + 2] - P[m + 2]).normalize(); tas.quaternion.setFromUnitVectors(down, dir); tas.position.set(P[m] + dir.x * r * 0.9, P[m + 1] + dir.y * r * 0.9, P[m + 2]); tas.scale.setScalar(r * 1.15);
      beads.instanceMatrix.needsUpdate = dark.instanceMatrix.needsUpdate = attr.needsUpdate = true; cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.25, hand.on * clamp(hand.y, -h / 2, h / 2) * 0.18);
      return live;
    },
    set: (d) => { const p = data; data = d; if (p.top !== d.top || p.foot !== d.foot) lay(); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(620, w * 1.3)); room.size(w, h); room.u.uDeep.value = 64; room.u.uTile.value = 40; room.u.uE.value = 1.1; room.u.uL.value.set(0, h * 0.30, 60); uL.value.set(-w * 0.2, h * 0.9, 260); lay(); },
    dispose: () => { beads.dispose(); dark.dispose(); T.empty(); },
  };
};
export const loadBeads = () => ready().then(() => makeBeads);
