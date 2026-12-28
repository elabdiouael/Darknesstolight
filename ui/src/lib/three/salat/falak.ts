// "Falak": 7al9a d n-n7as = 24 sa3a, w f westha s-sma dyal daba w masjid sghir fo9 9orss kay-dour.
//  - Ch-chems m-rekkba 3la l-7al9a: d-dohr l-fo9, ness l-lil l-ta7t. Fin ma mchat, d-dell dyal s-som3a, lounha w s-sma kay-tbe3ouha (dell 7a9i9i).
//  - L-lil: ch-chems kat-wlli l-9mar b l-chkel dyalo dyal had l-lila, n-njoum, w ch-chrajem w l-9nadel kay-che3lou.
//  - L-5 9was d l-wejh = l-5 salawat: li t-sellat, 9ewsha m-dwi b d-dhab.
//  - z = 0 tabet (WindowCamera): l-bouton d ch-chems (DOM) dima lasse9 fo9 l-3D.
import {
  BufferGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Scene, SphereGeometry, Vector2, Vector3, Vector4,
} from "three";
import { GOLD, P2, WindowCamera, clamp, damp, ease, mix, newBin, spring, Spring, sweep } from "../kit";
import { Mason, MAT, masonMaterial } from "../mason";
import type { StageHand, StageMake, StagePiece } from "../stage";
import { hourAt, lightFrom, newShade, nightAt } from "../sunlight";
import { toolbox } from "../today/studio";
import { LAMPS, masjidGeometry } from "./masjid";

export interface FalakData {
  /** Blasst ch-chems (daraja mn d-dohr, m3a l-3a9areb) */ angle: number; /** l-yed chadda ch-chems */ held: boolean;
  /** fajr, chourou9, dhuhr, asr, maghrib, isha (daraja) */ marks: number[]; /** nemrat l-wa9t li 7na fih (0..5) w l-jay */ now: number; next: number;
  /** 5 salawat, mn l-iser l l-imin */ done: boolean[]; /** l-9mar: 0..1 */ moon: number;
}
/** L-canvas kber mn l-7al9a b had n-nisba (d-dow dyal ch-chems khasso l-blassa) */
export const FALAK_PAD = 1.2;
const RAD = Math.PI / 180;

/** L-mina: kol sa3a b lounha (nhar 3aji, fjer / moghrib, lil b njoum), chritat s-swaye3 w l-3alamat */
const DIAL = /* glsl */ `
varying vec3 vP, vN, vO; uniform float uMark[6], uAngle, uTime, uNow; uniform vec2 uBand; uniform vec3 uSunCol, uSky; uniform float uNight;
float wrap(float a) { return mod(a + 540.0, 360.0) - 180.0; }
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N;
  float r = length(vO.xy), a = degrees(atan(vO.x, vO.y)), u = (r - uBand.x) / uBand.y, aa = fwidth(r) / uBand.y, w = fwidth(vO.x) + fwidth(vO.y);
  float f = uMark[0], s = uMark[1], m = uMark[4], i = uMark[5];
  vec3 ivory = vec3(0.93, 0.80, 0.52), dawn = vec3(0.86, 0.42, 0.16), night = vec3(0.012, 0.085, 0.060), dusk = vec3(0.92, 0.36, 0.10);
  float day = smoothstep(s - 1.0, s + 7.0, a) * smoothstep(m + 1.0, m - 7.0, a), dn = smoothstep(f - 1.0, s, a) * (1.0 - smoothstep(s, s + 9.0, a)), dk = smoothstep(m - 9.0, m, a) * (1.0 - smoothstep(m, i + 1.0, a));
  vec3 col = night; col = mix(col, dawn, dn * 0.9); col = mix(col, dusk, dk * 0.9); col = mix(col, ivory, day);
  // Njoum f l-lil + n-n9ch d d-daw (rayat rqa9)
  vec2 g = vec2(a * 0.42, u * 2.2); vec2 id = floor(g); float h = hash21(id); col += vec3(1.0, 0.85, 0.5) * step(0.66, h) * smoothstep(0.16, 0.03, length((fract(g) - 0.5) * vec2(1.0, 0.75))) * (1.0 - max(day, max(dn, dk))) * (0.55 + 0.45 * sin(uTime * (1.0 + h) + h * 40.0));
  col *= 1.0 - 0.10 * day * smoothstep(0.35, 0.0, abs(fract(a / 1.25) - 0.5)) ;
  // S-swaye3: chrita kol sa3a (15 daraja), sghira kol ness
  float px = degrees(w / r), k15 = abs(fract(a / 15.0 + 0.5) - 0.5) * 15.0, k7 = abs(fract(a / 7.5 + 0.5) - 0.5) * 7.5;
  float tick = max((1.0 - smoothstep(0.45, 0.45 + px, k15)) * step(0.20, abs(u)), (1.0 - smoothstep(0.25, 0.25 + px, k7)) * step(0.62, abs(u)));
  col = mix(col, mix(vec3(0.85, 0.62, 0.26), vec3(0.34, 0.20, 0.05), day), tick * 0.85);
  // Aw9at s-salat: 9et3a d dhab 3la l-3ard kamel
  for (int j = 0; j < 6; j++) { float d = abs(wrap(a - uMark[j])); col = mix(col, vec3(0.98, 0.72, 0.28), 1.0 - smoothstep(0.65, 0.65 + px, d)); }
  // L-wa9t li daz mn had s-sala: dow kay-tbe3 ch-chems
  float back = wrap(uAngle - a), span = wrap(uAngle - uMark[int(uNow + 0.5)]); span = span < 0.0 ? span + 360.0 : span; back = back < 0.0 ? back + 360.0 : back;
  float trail = step(back, span) * exp(-back / 34.0); col += vec3(1.0, 0.70, 0.28) * trail * 0.75 * smoothstep(1.0, 0.55, abs(u));
  float near = exp(-abs(wrap(a - uAngle)) / 7.0); col += uSunCol * near * 0.55;
  col *= smoothstep(1.02, 0.80, abs(u)) * 0.35 + 0.65;                       // l-7wafi ghar9in chwiya
  float amb = mix(0.92, 0.62, uNight) + 0.12 * N.y; col *= amb; vec3 R = reflect(-V, N); col += vec3(1.0, 0.92, 0.7) * pow(max(dot(R, normalize(vec3(-0.45, 0.62, 0.65))), 0.0), 26.0) * 0.30;
  gl_FragColor = vec4(ton(col) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
const METAL = /* glsl */ `
varying vec3 vP, vN, vO; uniform vec3 uSunCol, uBody; uniform float uNight, uK;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N;
  N = normalize(N + 0.035 * vec3(sin(vO.y * 0.11 + sin(vO.x * 0.07)), sin(vO.x * 0.09 + sin(vO.y * 0.05)), 0.0)); vec3 R = reflect(-V, N); R.x = min(R.x, 0.62);
  vec3 L = uBody - vP; float r = length(L) / uK; L = normalize(L);
  vec3 col = env(R, 0.55) * BRASS * mix(1.05, 0.80, uNight) + uSunCol * (0.45 * max(dot(N, L), 0.0) + 0.9 * pow(max(dot(N, normalize(L + V)), 0.0), 18.0)) / (1.0 + r * r / 1800.0);
  gl_FragColor = vec4(ton(col), 1.0);
}`;
const JAMB = /* glsl */ `
varying vec3 vP, vN; varying vec2 vUv; uniform vec3 uSunCol, uBody, uSky; uniform float uTile, uK;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec4 z = zellige(vUv / uTile); float aa = (fwidth(vUv.x) + fwidth(vUv.y)) / uTile, line = 1.0 - smoothstep(0.03, 0.03 + min(aa, 0.5), z.x), r = hash21(z.zw + 5.0);
  vec3 c = mix(mix(vec3(0.010, 0.095, 0.066), vec3(0.022, 0.185, 0.125), z.y * 0.7 + 0.3 * r), vec3(0.62, 0.43, 0.17), line * 0.42), L = uBody - vP; float d = length(L) / uK;
  vec3 lit = c * (uSky * 1.1 + 0.12) + (c + 0.05) * uSunCol * max(dot(N, normalize(L)), 0.0) * 1.6 / (1.0 + d * d / 9000.0);
  gl_FragColor = vec4(ton(lit), 1.0);
}`;
/** Jouf l-7al9a: s-sma (l-fo9), jbal b3ad, w l-ma li kay-3kess (l-ta7t, fin kayn l-3addad) */
const BOWL = /* glsl */ `
varying vec3 vP, vN; uniform vec3 uTop, uMid, uLow, uEdge, uSunCol, uBody; uniform float uR, uLine, uNight, uTime, uAlt, uK;
vec3 sky(vec2 p, float e, float stars) {
  vec3 c = e > 0.55 ? mix(uMid, uTop, smoothstep(0.55, 1.05, e)) : e > 0.16 ? mix(uLow, uMid, smoothstep(0.16, 0.55, e)) : mix(uEdge, uLow, smoothstep(0.0, 0.16, e));
  float d = length(p * uR - uBody.xy) / uR; c += uSunCol * (0.34 * exp(-d * 4.6) + 0.16 * exp(-d * 1.7)) * mix(1.0, 0.35, uNight);
  float n = vnoise(vec2(p.x * 3.2 + uTime * 0.010, p.y * 11.0)) * 0.62 + vnoise(vec2(p.x * 7.5 - uTime * 0.014, p.y * 24.0)) * 0.38; c = mix(c, mix(uEdge, uSunCol * 0.6, 0.35), smoothstep(0.55, 0.92, n) * 0.30 * (1.0 - 0.65 * uNight) * smoothstep(0.02, 0.2, e));
  vec2 g = p * 15.0, id = floor(g); float h = hash21(id + 2.0); vec2 o = fract(g) - 0.5 - (vec2(hash21(id + 9.0), hash21(id + 5.0)) - 0.5) * 0.7;
  c += vec3(1.0, 0.94, 0.78) * step(0.70, h) * smoothstep(0.09 * h, 0.0, length(o)) * (0.55 + 0.45 * sin(uTime * (0.7 + h) + h * 50.0)) * uNight * stars * smoothstep(0.03, 0.22, e);
  return c;
}
float ridge(float x, float s) { return 0.055 * vnoise(vec2(x * 3.0 + s, s)) + 0.030 * vnoise(vec2(x * 8.0 + s, s * 2.0)) + 0.012 * vnoise(vec2(x * 21.0, s)); }
void main() {
  vec2 p = vP.xy / uR; float e = p.y - uLine; vec3 c;
  if (e > 0.0) {
    c = sky(p, e, 1.0); float a = ridge(p.x, 4.0) + 0.045, b = ridge(p.x + 2.0, 9.0) + 0.012, w = fwidth(p.y);
    c = mix(c, mix(uLow, uMid, 0.45) * 0.72, smoothstep(w, -w, e - a)); c = mix(c, mix(uMid, uTop, 0.55) * 0.55, smoothstep(w, -w, e - b));
  } else {
    float k = -e; vec2 q = p; q.x += (vnoise(vec2(p.x * 7.0, k * 46.0 - uTime * 0.55)) - 0.5) * 0.055 * smoothstep(0.0, 0.3, k); float m = k * 1.25 + (vnoise(vec2(p.x * 3.0 + 4.0, k * 60.0 - uTime * 0.8)) - 0.5) * 0.05;
    vec3 s = sky(vec2(q.x, uLine + m), max(m, 0.0), 0.5); s = mix(s, mix(uMid, uTop, 0.55) * 0.55, smoothstep(0.05, 0.02, m));
    c = s * mix(0.62, 0.20, smoothstep(0.0, 0.34, k)) + vec3(0.002, 0.020, 0.013); c += (uEdge * 0.28 + uSunCol * 0.12) * exp(-k * 42.0);
    c += uSunCol * exp(-abs(q.x - uBody.x / uR) * 9.0) * exp(-k * 3.6) * 0.16 * step(0.0, uAlt) * (0.6 + 0.8 * vnoise(vec2(p.x * 9.0, k * 90.0 - uTime * 1.6)));
  }
  float edge = length(p); c *= 1.0 - 0.55 * smoothstep(0.66, 1.0, edge);     // 3om9: l-7wafi ghame9in
  gl_FragColor = vec4(c + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
/** Ch-chems / l-9mar */
const ORB = /* glsl */ `
varying vec3 vN, vO, vP; uniform float uMoon, uPhase, uTime; uniform vec3 uSunCol;
void main() {
  vec3 N = normalize(vN), V = vec3(0.0, 0.0, 1.0); float f = max(N.z, 0.0);
  vec3 sun = mix(vec3(1.0, 0.58, 0.16), vec3(1.0, 0.95, 0.76), pow(f, 0.65)) * (1.9 + 0.25 * vnoise(vO.xy * 9.0 + uTime * 0.6));
  float t = uPhase * 6.2831853; vec3 L = normalize(vec3(sin(t), 0.12, -cos(t))); float c = vnoise(vO.xy * 5.0 + 3.0) * 0.6 + vnoise(vO.xy * 13.0) * 0.4, l = smoothstep(-0.06, 0.16, dot(N, L));
  vec3 moon = mix(vec3(0.62, 0.60, 0.46), vec3(1.0, 0.95, 0.76), smoothstep(0.25, 0.7, c)) * (0.075 + 1.45 * l) + vec3(0.05, 0.12, 0.09) * pow(1.0 - f, 2.0);
  gl_FragColor = vec4(ton(mix(sun, moon, uMoon)), 1.0);
}`;
const AURA = /* glsl */ `
varying vec2 vUv; uniform vec3 uSunCol; uniform float uMoon, uTime, uHeld, uGrow;
void main() {
  vec2 q = (vUv - 0.5) * 2.0; float d = length(q), a = atan(q.y, q.x); float ray = vnoise(vec2(a * 3.0, uTime * 0.25)) * vnoise(vec2(a * 7.0 + 5.0, uTime * 0.18));
  float g = 0.80 * exp(-d * 6.5) + 0.20 * exp(-d * 2.6) + ray * 0.62 * exp(-d * 3.4) * (1.0 - uMoon), ring = smoothstep(0.035, 0.0, abs(d - 0.34 - 0.03 * sin(uTime * 3.0))) * uHeld;
  gl_FragColor = vec4((uSunCol * g * mix(0.66, 0.46, uMoon) + ${GOLD} * ring * 0.55) * smoothstep(1.0, 0.65, d) * uGrow, 0.0);
}`;
const GEM_V = /* glsl */ `
attribute float aOn; attribute vec4 aM; varying vec3 vP, vN; varying float vOn, vId;
void main() { vOn = aOn; vId = aM.x; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GEM = /* glsl */ `
varying vec3 vP, vN; varying float vOn, vId; uniform float uTime; uniform vec3 uSunCol;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec3 R = reflect(-V, N); R.x = min(R.x, 0.62); vec3 e = env(R, 0.6);
  float past = step(0.5, vOn) * step(vOn, 1.5), next = step(1.5, vOn) * step(vOn, 2.5), now = step(2.5, vOn);
  vec3 stone = mix(vec3(0.02, 0.22, 0.14), vec3(1.0, 0.62, 0.18), max(past * 0.75, now)) * (0.5 + 1.2 * pow(max(N.z, 0.0), 2.0)) + e * 0.55 + vec3(1.0, 0.70, 0.28) * (now * 0.9 + next * (0.45 + 0.45 * sin(uTime * 2.4)));
  gl_FragColor = vec4(ton(vId > 3.5 ? stone : e * BRASS * 1.1), 1.0);
}`;

const gemGeometry = () => { const m = new Mason(); m.use(MAT.brass).lathe([[1.0, -0.3], [1.0, 0.18], [0.86, 0.34], [0.70, 0.28]], 20); m.use(MAT.glow); m.in(0, 0.24, 0, Math.PI / 8, () => m.lathe([[0.74, 0], [0.50, 0.34], [0.0, 0.42]], 8)); const g = m.build(); g.rotateX(Math.PI / 2); return g; };

export const makeFalak: StageMake<FalakData> = (env): StagePiece<FalakData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), lite = env.lite, two = { side: DoubleSide };
  const col = () => ({ value: new Vector3() });
  const G = {
    uTime: T.time, uSunCol: col(), uSky: col(), uFloor: col(), uTop: col(), uMid: col(), uLow: col(), uEdge: col(), uBody: col(), uNight: { value: 0 }, uAlt: { value: 0 }, uMoon: { value: 0 }, uPhase: { value: 0 }, uK: { value: 1 },
    uAngle: { value: 0 }, uMark: { value: [0, 0, 0, 0, 0, 0] as number[] }, uNow: { value: 0 }, uBand: { value: new Vector2(1, 1) }, uR: { value: 1 }, uLine: { value: 0.1 }, uTile: { value: 20 }, uHeld: { value: 0 }, uGrow: { value: 1 },
    uLit: { value: new Array<number>(16).fill(0) }, uLamp: { value: LAMPS.map(() => new Vector4()) }, uScale: { value: 1 }, uPlaster: { value: new Vector3(0.90, 0.80, 0.58) }, uPlasterB: { value: new Vector3(0.80, 0.62, 0.38) },
  };
  // ---- L-masjid (3la 9orss)
  const plateau = new Group(), geo = bin.keep(masjidGeometry(lite)), shade = bin.keep(newShade(env.renderer, [{ geo, like: plateau }], lite ? 1024 : 2048));
  const mosque = new Mesh(geo, bin.keep(masonMaterial({ ...G, ...shade.uniforms }, { fine: !lite, lamps: LAMPS.length }))); mosque.frustumCulled = false; plateau.add(mosque); plateau.rotation.order = "XYZ"; scene.add(plateau);
  // ---- L-7al9a
  const mDial = T.mat(DIAL, G, two), mMetal = T.mat(METAL, G, two), mJamb = T.mat(JAMB, G, two), mBowl = T.mat(BOWL, G, two);
  const bowlGeo = bin.keep(new SphereGeometry(1, lite ? 40 : 64, lite ? 14 : 22, 0, Math.PI * 2, 0, Math.PI / 2)); bowlGeo.rotateX(-Math.PI / 2);
  const bowl = new Mesh(bowlGeo, mBowl); bowl.frustumCulled = false; bowl.renderOrder = -5; scene.add(bowl);
  let ring: Mesh[] = [];
  const gems = new InstancedMesh(bin.keep(gemGeometry()), T.mat(GEM, G, { vert: GEM_V, ...two }), 6), gemOn = new InstancedBufferAttribute(new Float32Array(6), 1); gems.geometry.setAttribute("aOn", gemOn); gems.frustumCulled = false; scene.add(gems);
  // ---- Ch-chems / l-9mar
  const orb = new Mesh(bin.keep(new SphereGeometry(1, 28, 20)), T.mat(ORB, G)), aura = new Mesh(bin.keep(new PlaneGeometry(1, 1)), T.mat(AURA, G, { ...T.soft, depthTest: false }));
  orb.frustumCulled = aura.frustumCulled = false; aura.renderOrder = 20; orb.renderOrder = 21; scene.add(orb, aura);

  let data: FalakData = { angle: 0, held: false, marks: [-99, -75, 0, 40, 75, 95], now: 0, next: 1, done: [], moon: 0.3 }, S = 1, R = 1, rp = 1, hy = 0, first = true, intro = 0;
  let ang = 0, goal = 0; const yaw: Spring = { x: 0, v: 0 }, lift: Spring = { x: 0, v: 0 }; let turn = 0, idle = 0, held = 0;
  const lit = new Float32Array(5), sun = new Vector3(), zv = new Vector3(), m4 = new Matrix4();
  const build = () => {
    ring.forEach((x) => { x.removeFromParent(); x.geometry.dispose(); }); ring = [];
    const k = S / 400, n = lite ? 96 : 144, path: P2[] = Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [Math.sin(t) * R, Math.cos(t) * R]; }), pr = (p: readonly P2[]): P2[] => p.map(([a, b]) => [a * k, b * k]);
    const add = (g: BufferGeometry, m: Mesh["material"]) => { const x = new Mesh(g, m); x.frustumCulled = false; ring.push(x); scene.add(x); };
    add(sweep(path, pr([[13.2, 1], [13.4, 6], [15.4, 9.5], [18.4, 9], [20.4, 4], [21.6, 4.5], [23, 2], [23, -30]]), true), mMetal);
    add(sweep(path, pr([[-13.2, 1], [13.2, 1]]), true), mDial);
    add(sweep(path, pr([[-24, -8], [-24, 3], [-22.4, 7.4], [-19, 9.4], [-15.4, 7.4], [-13.4, 5], [-13.2, 1]]), true), mMetal);
    add(sweep(path, pr([[-24, -78], [-24, -8]]), true), mJamb);
    G.uBand.value.set(R, 13.2 * k); G.uTile.value = 21 * k; G.uK.value = k;
    const r = R - 23.5 * k; G.uR.value = r; bowl.scale.set(r * 1.06, r * 1.06, r * 0.80); bowl.position.z = -76 * k;
  };
  const place = () => {
    const k = S / 400; data.marks.forEach((d, i) => { const t = d * RAD; m4.makeRotationZ(-t).scale(zv.set(8.4 * k, 8.4 * k, 8.4 * k)); m4.setPosition(Math.sin(t) * R, Math.cos(t) * R, 2.5 * k); gems.setMatrixAt(i, m4); gemOn.setX(i, i === data.now ? 3 : i === data.next ? 2 : i < data.now ? 1 : 0); });
    gems.instanceMatrix.needsUpdate = true; gemOn.needsUpdate = true; G.uMark.value = data.marks; G.uNow.value = data.now; G.uPhase.value = data.moon;
  };
  const near = (from: number, to: number) => { let d = (to - from) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return from + d; };

  return {
    scene, cam,
    set: (d) => { data = d; goal = near(ang, d.angle); if (first) { ang = d.angle - (env.calm ? 24 : 172); goal = d.angle; } place(); },
    size: (w, h) => {
      S = Math.min(w, h) / FALAK_PAD; R = S * 0.446; rp = S * 0.285; hy = S * 0.045; cam.size(w, h, S * 2.05); G.uLine.value = (hy - rp * 0.02) / (R - 23.5 * (S / 400)); build(); place(); shade.stale();
    },
    frame: (dt, t, hand: StageHand) => {
      T.time.value = t; const k = S / 400;
      // Dkhla: ch-chems kat-dour mn ness l-lil l daba (mn d-dlam l n-nour)
      if (first) { intro = Math.min(1, intro + dt / (env.calm ? 0.9 : 2.6)); const e = ease(intro), from = data.angle - (env.calm ? 24 : 172); ang = mix(from, data.angle, e); if (intro >= 1) { first = false; goal = near(ang, data.angle); } }
      else ang = damp(ang, goal, data.held ? 20 : 4.2, dt);
      held = damp(held, data.held ? 1 : 0, 8, dt); G.uHeld.value = held; G.uAngle.value = ((((ang + 180) % 360) + 360) % 360) - 180;
      const a = ang * RAD, half = ((data.marks[4] - data.marks[1]) / 2) * RAD, mid = ((data.marks[4] + data.marks[1]) / 2) * RAD, alt = Math.cos(a - mid) - Math.cos(half), hour = hourAt(alt), night = nightAt(alt);
      const power = lightFrom(sun, a, alt) * hour.power; G.uSunCol.value.set(hour.sun[0], hour.sun[1], hour.sun[2]).multiplyScalar(power);
      ([["uSky", hour.sky], ["uFloor", hour.floor], ["uTop", hour.top], ["uMid", hour.mid], ["uLow", hour.low], ["uEdge", hour.edge]] as const).forEach(([n, v]) => G[n].value.set(v[0], v[1], v[2]));
      G.uNight.value = night; G.uAlt.value = alt; const moon = clamp((night - 0.35) / 0.4); G.uMoon.value = moon;
      // Ch-chems 3la l-7al9a
      const pop = 1 + 0.28 * held, ro = (moon > 0.5 ? 15.5 : 14.5) * k * pop; orb.position.set(Math.sin(a) * R, Math.cos(a) * R, 15 * k); orb.scale.setScalar(ro); aura.position.copy(orb.position); aura.scale.setScalar(S * mix(0.62, 0.40, moon)); G.uGrow.value = clamp(intro * 2); G.uBody.value.copy(orb.position);
      // L-9orss: yed, mil, scroll
      const calm = env.calm ? 0.3 : 1; let live = false;
      if (hand.down && Math.hypot(hand.x, hand.y - hy) < R * 0.86 && !data.held) { yaw.v += hand.dx * 0.030; idle = 0; } else idle += dt;
      yaw.x += yaw.v * dt; yaw.v *= Math.exp(-dt * 1.9); if (Math.abs(yaw.v) > 0.01) live = true;
      if (idle > 3.2 && Math.abs(yaw.v) < 0.2) { const home = Math.round(yaw.x / (Math.PI * 2)) * Math.PI * 2, was = yaw.x; yaw.x = damp(yaw.x, home, 1.3, dt); if (Math.abs(was - yaw.x) > 2e-4) live = true; }
      if (spring(lift, hand.on, 60, 11, dt)) live = true;
      turn = yaw.x + hand.lookX * 0.24 * calm + Math.sin(t * 0.23) * (lite ? 0.05 : 0.09) * calm - 0.10 + hand.scroll * 1.15 * calm + (env.calm ? 0 : (1 - ease(clamp(intro * 1.2))) * -1.5);
      const tip = 0.40 + hand.lookY * -0.05 * calm + hand.scroll * 0.55 * calm, grow = 0.72 + 0.28 * ease(clamp(intro * 1.5));
      plateau.rotation.set(tip, turn, 0); plateau.position.set(0, hy - hand.scroll * S * 0.02, -26 * k + lift.x * 4 * k); plateau.scale.setScalar(rp * grow * (1 + 0.02 * lift.x)); plateau.updateMatrixWorld(true); G.uScale.value = rp * grow;
      // Dow d l-lil
      const L = G.uLit.value; for (let i = 0; i < 5; i++) { lit[i] = damp(lit[i], data.done[i] ? 1 : 0, 2.4, dt); L[i] = Math.max(night * 0.34, lit[i] * (0.62 + 0.45 * night)) + 0.03; if (Math.abs(lit[i] - (data.done[i] ? 1 : 0)) > 0.01) live = true; }
      L[6] = 0.05 + night * 0.80; L[7] = 0.03 + night * 0.55; L[8] = 0.12 + night * 1.1;
      LAMPS.forEach((q, i) => { zv.set(q[0], q[1], q[2]).applyMatrix4(plateau.matrixWorld); G.uLamp.value[i].set(zv.x, zv.y, zv.z, night * [1.0, 1.0, 1.35, 0.45][i] * (0.95 + 0.05 * Math.sin(t * 7 + i * 2))); });
      zv.copy(plateau.position); shade.cast(sun, zv, rp * 1.34, turn + tip * 3 + grow * 5);
      cam.eye(hand.lookX * S * 0.20 * calm + (env.coarse ? 0 : hand.on * clamp(hand.x, -S / 2, S / 2) * 0.10), hand.lookY * S * 0.10 * calm);
      return live || first || data.held || Math.abs(ang - goal) > 0.05;
    },
    restore: () => shade.stale(),
    dispose: () => { ring.forEach((x) => x.geometry.dispose()); gems.dispose(); bin.empty(); T.empty(); },
  };
};
