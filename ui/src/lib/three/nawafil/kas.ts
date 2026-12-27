// Kas l-iftar (3D): kas beldi b n9ch d dhab fo9 siniya d n7as, kay-t3emmer mn l-fajr l l-maghrib. Ch-chems kat-ti7 morah w dowha kay-douz mn l-ma
// l s-siniya; mli t-goul "sayem": 3 d t-tmer kay-ti7o. Blasst l-kas kat-t-9ra mn [data-kas] f DOM. Zjaj = jouj toub9at (l-lour, l-9eddam), bla transmission.
import { BackSide, CircleGeometry, FrontSide, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, PlaneGeometry, Quaternion, Scene, SphereGeometry, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { Spring, WindowCamera, clamp, damp, mix, spring } from "../kit";
import { spotsIn } from "../place";
import { hourAt, nightAt } from "../sunlight";
import { toolbox } from "../today/studio";

/** p: 0..1 mn l-fajr l l-maghrib */
export interface KasData { p: number; phase: string; dates: boolean; dir: string }
const TALL = 1.2, FOOT = 0.10;
/** Rayon d l-kas 7sab l-3low */
const R = (y: number) => 0.265 + 0.135 * Math.pow(y / TALL, 1.35) + 0.012 * Math.sin((y / TALL) * Math.PI * 2);
const wall = (inset: number, y0: number, y1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(y0, y1, i / n); return new Vector2(R(y) - inset, y); });

const SKY = /* glsl */ `
varying vec2 vUv; uniform vec3 uTop, uMid, uLow, uEdge, uSun; uniform vec2 uBox; uniform float uNight, uTime, uShadeSide;
float ridge(float x, float s) { return 0.15 * vnoise(vec2(x * 1.7 + s, s)) + 0.05 * vnoise(vec2(x * 5.0 + s, s)) + 0.015 * vnoise(vec2(x * 15.0, s)); }
void main() {
  vec2 p = (vUv - 0.5) * uBox / uBox.y; float e = clamp((p.y - uSun.z) / 0.75, 0.0, 1.0), w = fwidth(p.y); vec2 d = p - uSun.xy; float r = length(d);
  vec3 c = e > 0.55 ? mix(uMid, uTop, smoothstep(0.55, 1.0, e)) : e > 0.22 ? mix(uLow, uMid, smoothstep(0.22, 0.55, e)) : mix(uEdge, uLow, smoothstep(0.0, 0.22, e)); float day = 1.0 - uNight;
  c += vec3(1.0, 0.66, 0.28) * (0.55 * exp(-r * r * 9.0) + 0.30 * exp(-r * 2.6)) * day; float n = vnoise(vec2(p.x * 2.4 + uTime * 0.012, p.y * 15.0)) * 0.6 + vnoise(vec2(p.x * 7.0 - uTime * 0.016, p.y * 34.0)) * 0.4; c = mix(c, mix(uEdge, vec3(1.0, 0.80, 0.50), 0.5), smoothstep(0.56, 0.92, n) * 0.45 * day * smoothstep(0.10, 0.35, e));
  c = mix(c, vec3(1.0, 0.94, 0.74), smoothstep(0.105, 0.098, r) * day);
  vec2 g = p * 13.0, id = floor(g); float h = hash21(id + 2.0); vec2 o = fract(g) - 0.5 - (vec2(hash21(id + 9.0), hash21(id + 5.0)) - 0.5) * 0.7; c += vec3(1.0, 0.94, 0.78) * step(0.62, h) * smoothstep(0.09 * h, 0.0, length(o)) * (0.5 + 0.5 * sin(uTime * (0.7 + h) + h * 50.0)) * uNight * smoothstep(0.1, 0.4, e);
  vec2 m = p - uSun.xy; float cr = smoothstep(0.092, 0.086, length(m)) * smoothstep(0.078, 0.084, length(m - vec2(0.040, 0.016))); c = mix(c, vec3(1.0, 0.95, 0.76), cr * uNight); c += vec3(0.75, 0.90, 0.66) * 0.16 * exp(-length(m) * 6.0) * uNight;
  // Jbal, w masjid b3id
  float x = p.x - uSun.x - 0.34 * uShadeSide, y = p.y - uSun.z - 0.055, hall = max(abs(x) - 0.075, y - 0.035), dome = length(vec2(x, (y - 0.035) * 0.95)) - 0.045, tower = max(abs(x - 0.105) - 0.014, y - 0.15), cap = length(vec2(x - 0.105, y - 0.158)) - 0.012, mos = min(min(hall, dome), min(tower, cap));
  c = mix(c, mix(uLow, uMid, 0.55) * 0.55, smoothstep(w, -w, p.y - uSun.z - ridge(p.x + 1.0, 3.0))); c = mix(c, mix(uMid, uTop, 0.5) * 0.42, smoothstep(w, -w, min(mos, p.y - uSun.z - 0.035 - ridge(p.x + 6.0, 8.0) * 0.4)));
  // Jihet l-ktaba: ghem9a bach t-t-9ra
  c = mix(c, c * 0.42 + uTop * 0.25, smoothstep(-0.02, 0.42, (p.x - uSun.x) * uShadeSide)); gl_FragColor = vec4(c + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
/** Tabla d zellige + siniya: L = jihet ch-chems (mn l-lour) */
const TOP = /* glsl */ `
varying vec3 vP, vN, vO; uniform vec3 uL, uSunCol, uAmb; uniform float uFill, uTray; void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec2 p = vO.xz; float r = length(p), a = atan(p.y, p.x), aa = fwidth(r) * 1.3; vec3 c;
  vec2 away = -normalize(uL.xz + 1e-4), q = vec2(dot(p, away), dot(p, vec2(-away.y, away.x))); float sh = exp(-pow(q.y / 0.30, 2.0)) * smoothstep(-0.32, -0.05, q.x) * smoothstep(1.9, 0.2, q.x), caust = exp(-pow(q.y / (0.10 + 0.10 * q.x), 2.0)) * smoothstep(0.16, 0.42, q.x) * smoothstep(1.5, 0.5, q.x) * uFill, foot = exp(-pow(r / 0.36, 6.0));
  if (uTray > 0.5) {
    float s = 6.2831853 / 16.0, k = abs(mod(a + s * 0.5, s) - s * 0.5); vec2 l = vec2(cos(k), sin(k)) * r; float e1 = abs(star8(p, 0.52)), e2 = abs(length(l - vec2(0.96, 0.0)) - 0.17), e3 = min(abs(r - 1.18), abs(r - 0.72)), e4 = abs(star8(p * mat2(0.92388, -0.38268, 0.38268, 0.92388), 0.52)), eng = max(max(smoothstep(0.010 + aa, 0.004, e1), smoothstep(0.010 + aa, 0.004, e4)), max(smoothstep(0.010 + aa, 0.004, e2) * step(0.74, r) * step(r, 1.16), smoothstep(0.012 + aa, 0.005, e3)));
    vec3 n = normalize(N + vec3(0.03 * sin(r * 60.0) * p.x / max(r, 0.01), 0.0, 0.03 * sin(r * 60.0) * p.y / max(r, 0.01))), Rf = reflect(-V, n); c = env(Rf, 0.7) * BRASS * (uAmb * 1.7 + 0.25) + BRASS * uSunCol * (0.16 * max(n.y, 0.0) + 0.9 * pow(max(dot(Rf, uL), 0.0), 14.0)); c *= 1.0 - 0.62 * eng;
  } else { vec4 z = zellige(p * 2.6); float line = smoothstep(0.045 + aa * 3.0, 0.03, z.x); c = mix(mix(vec3(0.010, 0.085, 0.058), vec3(0.020, 0.190, 0.125), z.y), vec3(0.55, 0.40, 0.17), line) * (uAmb * 2.2 + uSunCol * 0.35); sh = max(sh, exp(-pow(max(r - 1.42, 0.0) / 0.22, 2.0)) * 0.9); caust = 0.0; foot = 0.0; }
  c *= 1.0 - 0.55 * max(sh, foot * 0.9); c += vec3(0.75, 0.95, 0.55) * caust * (0.12 + uSunCol * 0.55); gl_FragColor = vec4(ton(c), 1.0);
}`;
const GLASS = /* glsl */ `
varying vec3 vP, vN, vO; uniform vec3 uL, uSunCol, uAmb; uniform float uBack; void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; float f = pow(1.0 - max(dot(N, V), 0.0), 2.6), y = vO.y, a = atan(vO.z, vO.x) / 6.2831853; vec3 Rf = reflect(-V, N), sky = env(Rf, 0.8) * (uAmb * 1.6 + 0.35);
  // N9ch d dhab: jouj khtout, mo3ayyanat b najma, w l-7afa
  vec2 g = vec2(a * 16.0, (y - 0.62) / 0.150); float aa = fwidth(g.y) * 1.3; vec2 q = vec2(fract(g.x) - 0.5, g.y); float d = abs(abs(q.x) * 1.05 + abs(q.y) * 0.62 - 0.46), st = abs(star8(vec2(q.x, q.y * 0.62), 0.150)), gold = max(smoothstep(0.050 + aa, 0.030, d) * step(abs(q.y), 0.86), smoothstep(0.045 + aa, 0.025, st)); float yy = fwidth(y) * 1.2;
  gold = max(gold, smoothstep(0.008 + yy, 0.006, min(abs(abs(y - 0.62) - 0.150), abs(abs(y - 0.62) - 0.176)))); gold = max(gold, smoothstep(${(TALL - 0.035).toFixed(3)} - yy, ${(TALL - 0.035).toFixed(3)} + yy, y)); gold = max(gold, smoothstep(0.012 + yy, 0.009, abs(y - 0.13)));
  vec3 au = env(Rf, 0.9) * BRASS * (uAmb * 1.8 + 0.45) + vec3(1.0, 0.72, 0.32) * uSunCol * (0.10 + 0.8 * pow(max(dot(Rf, uL), 0.0), 8.0)); vec3 c = sky * (0.05 + 0.95 * f) + uSunCol * pow(max(dot(Rf, uL), 0.0), 40.0) * 1.2; c += vec3(1.0, 0.80, 0.45) * uSunCol * f * max(dot(-V, uL), 0.0) * 0.5; float al = 0.05 + 0.34 * f; if (uBack > 0.5) { c *= 0.5; al *= 0.6; au *= 0.55; }
  gl_FragColor = mix(vec4(ton(c) * 0.9, al), vec4(ton(au), 1.0), gold);
}`;
const WATER = /* glsl */ `
varying vec3 vP, vN, vO; uniform vec3 uL, uSunCol, uAmb, uSunAt; uniform float uLevel, uTime, uTopFace, uSlosh; void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float a = atan(vO.z, vO.x), lip = uLevel + uSlosh * 0.030 * sin(a + uTime * 5.0) + 0.006 * sin(a * 3.0 + uTime * 2.2);
  if (uTopFace < 0.5) { if (vO.y > lip) discard; float k = max(dot(N, V), 0.0), y = vO.y / ${TALL.toFixed(1)}; vec3 c = mix(vec3(0.010, 0.120, 0.100), vec3(0.050, 0.420, 0.330), pow(k, 1.4)) * (uAmb * 2.3 + uSunCol * 0.45);
    float sun = exp(-dot(vP.xy - uSunAt.xy, vP.xy - uSunAt.xy) / (uSunAt.z * uSunAt.z)); c += vec3(1.0, 0.72, 0.32) * uSunCol * (sun * 0.85 + 0.10 * k); c += vec3(0.6, 1.0, 0.8) * smoothstep(0.030, 0.0, abs(vO.y - lip + 0.012)) * (uAmb + uSunCol * 0.2) * 0.9; float bub = 0.0; for (int i = 0; i < 4; i++) { float f = float(i), t = fract(uTime * (0.10 + 0.03 * f) + f * 0.37), bx = sin(f * 2.4) * 0.7; bub += smoothstep(0.018, 0.010, length(vec2(a - 1.5708 - bx, vO.y - 0.08 - t * max(0.0, uLevel - 0.12)))) * step(0.2, uLevel); } c += bub * 0.30; gl_FragColor = vec4(ton(c), 1.0) * 0.86; return; }
  vec2 w = vec2(sin(vO.x * 14.0 + uTime * 1.6) + sin(vO.z * 11.0 - uTime * 1.3), cos(vO.z * 13.0 + uTime * 1.4) + sin(vO.x * 9.0 + uTime)) * 0.035 * (1.0 + uSlosh * 3.0); N = normalize(vec3(w.x, 1.0, w.y)); vec3 Rf = reflect(-V, N); vec3 c = env(Rf, 0.7) * (uAmb * 1.8 + 0.2) * vec3(0.6, 1.0, 0.85) + vec3(0.03, 0.26, 0.20) * (uAmb * 2.0 + uSunCol * 0.3) + vec3(1.0, 0.80, 0.45) * uSunCol * pow(max(dot(Rf, uL), 0.0), 24.0); gl_FragColor = vec4(ton(c), 1.0) * 0.92;
}`;
const DATE = /* glsl */ `
varying vec3 vP, vN, vO; uniform vec3 uL, uSunCol, uAmb; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float a = atan(vO.z, vO.y), w = sin(a * 9.0 + 3.0 * vnoise(vec2(vO.x * 9.0, a * 2.0))); N = normalize(N + 0.16 * w * vec3(0.0, cos(a), sin(a))); vec3 Rf = reflect(-V, N), c = mix(vec3(0.085, 0.028, 0.010), vec3(0.26, 0.105, 0.030), 0.5 + 0.5 * w) * (uAmb * 2.6 + uSunCol * max(dot(N, uL), 0.15)); c += env(Rf, 0.7) * (0.06 + 0.5 * pow(1.0 - max(dot(N, V), 0.0), 3.0)) * (uAmb * 1.6 + 0.3) + uSunCol * vec3(1.0, 0.75, 0.45) * pow(max(dot(Rf, uL), 0.0), 18.0) * 0.6; c = mix(c, vec3(0.55, 0.40, 0.17) * (uAmb * 2.0 + 0.2), smoothstep(0.88, 0.93, vO.x)); gl_FragColor = vec4(ton(c), 1.0); }`;

export const makeKas: Make<KasData> = (env: Env): Piece<KasData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), set = new Group(), seg = env.lite ? 40 : 64; scene.add(set); const V3 = () => ({ value: new Vector3() });
  const G = { uTime: T.time, uL: V3(), uSunCol: V3(), uAmb: V3(), uTop: V3(), uMid: V3(), uLow: V3(), uEdge: V3(), uSun: V3(), uSunAt: V3(), uNight: { value: 0 }, uFill: { value: 0 }, uLevel: { value: 0.1 }, uSlosh: { value: 0 }, uShadeSide: { value: 1 }, uBox: { value: new Vector2(1, 1) } };
  const add = (m: Mesh, order: number) => { m.renderOrder = order; m.frustumCulled = false; set.add(m); return m; };
  const sky = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(SKY, G, { depthWrite: false })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const flat = T.keep(new PlaneGeometry(14, 5.2)); flat.rotateX(-Math.PI / 2); flat.translate(0, -0.03, 0.4); add(new Mesh(flat, T.mat(TOP, { ...G, uTray: { value: 0 } })), 0);
  add(new Mesh(T.keep(new LatheGeometry([[0, 0], [1.26, 0], [1.34, 0.025], [1.40, 0.075], [1.43, 0.080], [1.44, 0.060], [1.36, -0.02]].map(([x, y]) => new Vector2(x, y)), 96)), T.mat(TOP, { ...G, uTray: { value: 1 } }, T.two)), 1);
  const body = T.keep(new LatheGeometry([new Vector2(0, 0.0), new Vector2(R(0) - 0.02, 0.0), ...wall(0, 0.015, TALL, 26)], seg)); add(new Mesh(body, T.mat(GLASS, { ...G, uBack: { value: 1 } }, { ...T.soft, side: BackSide })), 3);
  add(new Mesh(T.keep(new LatheGeometry([new Vector2(0, FOOT), ...wall(0.028, FOOT, TALL - 0.03, 24)], seg)), T.mat(WATER, { ...G, uTopFace: { value: 0 } }, { ...T.soft })), 4);
  const disc = T.keep(new CircleGeometry(1, seg)); disc.rotateX(-Math.PI / 2); const face = add(new Mesh(disc, T.mat(WATER, { ...G, uTopFace: { value: 1 } }, T.soft)), 5); add(new Mesh(body, T.mat(GLASS, { ...G, uBack: { value: 0 } }, { ...T.soft, side: FrontSide })), 6);
  const dates = T.keep(new InstancedMesh(T.keep(new SphereGeometry(1, 20, 14)), T.mat(DATE, G), 3)); dates.renderOrder = 2; dates.frustumCulled = false; set.add(dates);
  let data: KasData = { p: 0, phase: "", dates: false, dir: "" }, w = 1, h = 1, S = 100, gx = 0, clock = 0, level = 0.06, sun = 0, first = true; const drop: Spring[] = [0, 1, 2].map(() => ({ x: 0, v: 0 })), m4 = new Matrix4(), q = new Quaternion(), e = new Vector3(), k = new Vector3(), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), qz = new Quaternion();
  const build = () => {
    const [s] = spotsIn(env.host, "[data-kas]"); if (!s || w < 2) return; S = s.w * 0.86; gx = s.x + s.w * 0.44 - w / 2; const gy = h / 2 - s.y - s.h * 0.93;
    cam.size(w, h, S * 5.2); set.position.set(gx, gy, 0); set.scale.setScalar(S); const far = S * 2.2, f = (S * 5.2 + far) / (S * 5.2); sky.position.set(0, 0, -far); sky.scale.set(w * f * 1.1, h * f * 1.3, 1); G.uBox.value.set(w * f * 1.1, h * f * 1.3);
  };
  return {
    scene, cam,
    set: (d) => { const turned = d.dir !== data.dir; data = d; if (first) { level = 0.06; sun = Math.max(0, d.p - 0.35); } if (turned && !first) requestAnimationFrame(() => { build(); env.wake(0.6); }); },
    size: (a, b) => { w = a; h = b; build(); first = false; },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 2.6; const night = data.phase === "suhoor", goal = night ? 0 : data.p, was = level, up = Math.max(0.10, data.phase === "suhoor" ? 0.06 : data.p) * (TALL - 0.16) + FOOT * 0.6;
      level = damp(level, up, 1.7, env.reduced ? 1e3 : dt); G.uSlosh.value = clamp(Math.abs(level - was) / Math.max(dt, 1e-3) * 1.6 + hand.on * 0.25); if (Math.abs(level - was) > 2e-4) live = true; sun = damp(sun, goal, 1.3, env.reduced ? 1e3 : dt); if (Math.abs(sun - goal) > 0.002) live = true;
      const alt = night ? -0.32 : mix(0.30, -0.03, sun), hour = hourAt(alt), side = data.dir === "rtl" ? -1 : 1; G.uNight.value = night ? 1 : nightAt(alt) * 0.4; ([["uTop", hour.top], ["uMid", hour.mid], ["uLow", hour.low], ["uEdge", hour.edge], ["uAmb", hour.sky], ["uSunCol", hour.sun]] as const).forEach(([n, v]) => G[n].value.set(v[0], v[1], v[2])); if (night) G.uSunCol.value.multiplyScalar(0.5);
      const eyeX = hand.on * clamp(hand.x, -w / 2, w / 2) * 0.5 + (env.reduced ? 0 : Math.sin(t * 0.3) * S * 0.10), eyeY = set.position.y + S * 1.75 + hand.on * clamp(hand.y, -h / 2, h / 2) * 0.35; cam.eye(eyeX, eyeY);
      // Ch-chems (f l-moustawa d s-sma): l-ofo9 = fin kat-sali t-tabla
      const D = S * 5.2, far = S * 2.2, kz = (D + far) / D, edge = set.position.y - 0.03 * S, zb = 2.2, hz = eyeY + (edge - eyeY) * (D / (D + zb * S)), wy = eyeY + (hz - eyeY) * kz, bh = G.uBox.value.y, sx = eyeX + (gx + side * S * 0.52 - eyeX) * kz, hy = wy / bh; G.uSun.value.set(sx / bh, night ? hy + 0.34 : hy + mix(0.37, 0.050, sun), hy); G.uShadeSide.value = side;
      e.set(sx, G.uSun.value.y * bh, -far); G.uSunAt.value.set(eyeX + (e.x - eyeX) / kz, eyeY + (e.y - eyeY) / kz, S * 0.34); G.uL.value.set(side * 0.45, night ? 0.55 : mix(0.62, 0.16, sun), -0.75).normalize(); G.uFill.value = clamp(level / TALL) * (night ? 0.3 : 1); G.uLevel.value = level;
      face.position.y = level; const fr = R(level) - 0.030; face.scale.set(fr, 1, fr); face.rotation.z = 0;
      for (let i = 0; i < 3; i++) { const s = drop[i], to = data.dates && clock > 0.5 + i * 0.13 ? 1 : 0; if (env.reduced) s.x = to; else if (spring(s, to, 58, 8.2, dt)) live = true; const v = Math.max(0, s.x), ang = [0.5, -0.45, 0.15][i], px = [0.60, 0.88, 0.70][i], pz = [0.12, 0.22, 0.46][i]; q.setFromAxisAngle(Y, ang + (1 - v) * 2.5); qz.setFromAxisAngle(Z, (1 - Math.min(1, v)) * 1.4); q.multiply(qz); e.set(px * side, 0.085 + Math.max(0, 1 - s.x) * 1.5, pz); k.set(0.20, 0.088, 0.092).multiplyScalar(clamp(v * 3, 0.0001, 1)); m4.compose(e, q, k); dates.setMatrixAt(i, m4); }
      dates.instanceMatrix.needsUpdate = true; return live;
    },
    dispose: () => T.empty(),
  };
};
