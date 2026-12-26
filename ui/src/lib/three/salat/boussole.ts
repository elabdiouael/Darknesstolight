// Boussole d n7as m3ell9a f 7al9a (b7al dyal s-sfoun l-9dam), 3la 9a3ida b najma d zellige: l-ibra kat-choufe l Kaaba, w Kaaba wa9fa
// 3la l-7achiya f l-jiha dyalha. Lmesha: l-boussole kat-tmayel f l-7al9a dyalha b ressort.
//  - Bla capteur: ch-chamal l-fo9, l-ibra kat-t-herrez chwiya b7al mghnatis (lmes = zelzla).
//  - B capteur (tilifoun): l-9ors kay-dour m3a t-tilifoun b ressort. Mli t-wejjeh s7i7: d-dow d z-zmourrod kay-che3el.
// 11 draw calls. Local: l-9ors f XY, z = l-fo9. Kolchi b "R" = 1.
import { BufferAttribute, BufferGeometry, BoxGeometry, CircleGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, PlaneGeometry, Scene, Shape, TorusGeometry, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Spring, WindowCamera, clamp, damp, paint, spring } from "../kit";
import { SHADOW_FRAG, toolbox } from "../today/studio";

export interface BoussoleData { bearing: number; heading: number | null; letters: string[]; aligned: boolean }
const LEAN = -0.70, RING = 1.36;

const COMMON = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform float uOk; const vec3 EM = vec3(0.10, 0.95, 0.55);`;
const METAL = COMMON + /* glsl */ `
uniform float uKnurl;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; float a = atan(vO.y, vO.x), rim = smoothstep(1.155, 1.17, length(vO.xy)) * uKnurl;
  N = normalize(N + rim * 0.55 * sin(a * 150.0) * normalize(vec3(-sin(a), cos(a) * 0.8, 0.2)) + 0.03 * vec3(sin(vP.y * 0.21), sin(vP.x * 0.17), 0.0));
  vec3 c = env(reflect(-V, N), 0.55) * BRASS * 1.05; c *= 1.0 - 0.25 * rim * (0.5 + 0.5 * sin(a * 150.0)); c += EM * uOk * 0.035 * (0.4 + 0.6 * max(N.y, 0.0)); gl_FragColor = vec4(ton(c), 1.0);
}`;
/** Wejh l-boussole: mina khedra, najma d tmenya m-n9oucha, derajat, w l-7orouf (texture) */
const DIAL = COMMON + /* glsl */ `
uniform sampler2D uMap; uniform float uB, uSpin; uniform vec2 uSun;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
void main() {
  vec2 p = vO.xy; float r = length(p), a = atan(p.x, p.y), px = fwidth(r) * 1.2; vec3 V = normalize(cameraPosition - vP);
  vec3 c = mix(vec3(0.020, 0.200, 0.138), vec3(0.008, 0.085, 0.060), smoothstep(0.1, 1.0, r)), g = env(reflect(-V, normalize(vec3(0.05 * sin(a * 3.0), 0.55, 0.83))), 0.6) * BRASS * 1.15;
  // Wardat r-riya7: 8 rih, kol wa7ed nos fateh nos ghame9
  float k8 = mod(a + 0.39269908, 0.78539816) - 0.39269908, odd = step(0.5, mod(floor((a + 0.39269908) / 0.78539816), 2.0)), len = mix(0.56, 0.40, odd); vec2 q = vec2(abs(sin(k8)) * r, cos(k8) * r);
  float w = mix(0.105, 0.075, odd), petal = min(w * (1.0 - q.y / len) - q.x, q.y / len * 0.9 - q.x * 1.0); float in_ = smoothstep(-px, px, petal); vec3 leaf = k8 > 0.0 ? vec3(0.90, 0.72, 0.38) * 0.55 + g * 0.45 : vec3(0.016, 0.150, 0.105); c = mix(c, leaf, in_); c = mix(c, g, (1.0 - smoothstep(px * 0.6, px * 1.8, abs(petal))) * 0.9);
  float t5 = abs(mod(a + 0.02181662, 0.04363323) - 0.02181662) * r, t30 = abs(mod(a + 0.26179939, 0.52359878) - 0.26179939) * r;
  float line = smoothstep(px, 0.0, t5 - 0.0035) * step(0.915, r) * step(r, 0.965); line = max(line, smoothstep(px, 0.0, t30 - 0.010) * step(0.875, r) * step(r, 0.965)); line = max(line, smoothstep(px * 1.2, 0.0, abs(r - 0.975) - 0.005)); line = max(line, smoothstep(px * 1.2, 0.0, abs(r - 0.84) - 0.003) * 0.7); line = max(line, smoothstep(px, 0.0, abs(r - 0.60) - 0.0025) * 0.45);
  c = mix(c, g * 1.1, line); float ink = texture2D(uMap, vUv).r; c = mix(c, vec3(1.0, 0.90, 0.66) * 0.92, ink);
  // Dell d l-ibra (d-dow jay mn l-fo9 l-iser) w l-7afa
  vec2 s = p + uSun * 0.075, d = vec2(sin(uB), cos(uB)); float sh = seg(s, -d * 0.40, d * 0.58); c *= 1.0 - 0.62 * smoothstep(0.075, 0.010, sh); c *= 1.0 - 0.55 * smoothstep(0.86, 1.0, length(p + uSun * 0.055)); c *= mix(0.62, 1.0, smoothstep(1.0, 0.90, r));
  // T-tejwih s7i7: chou3a3 khder mn l-west l Kaaba
  float da = abs(mod(a - uB + 3.14159265, 6.2831853) - 3.14159265); c += EM * uOk * (0.36 * smoothstep(0.30, 0.0, da) * smoothstep(0.0, 0.5, r) + 0.045);
  gl_FragColor = vec4(ton(c * 1.12) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
const NEEDLE = COMMON + /* glsl */ `
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; float tail = step(vO.y, 0.0); vec3 R = reflect(-V, N);
  vec3 gold = env(R, 0.9) * vec3(1.25, 0.92, 0.46) * 1.25 + vec3(0.16, 0.11, 0.035), em = vec3(0.016, 0.300, 0.190) * (0.5 + 0.8 * max(N.y * 0.5 + 0.5, 0.0)) + env(R, 0.4) * 0.22;
  gl_FragColor = vec4(ton(mix(gold + EM * uOk * 0.10, em, tail)), 1.0);
}`;
const KAABA = COMMON + /* glsl */ `
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), n = abs(normalize(vO)); float z = vO.z; vec3 c = vec3(0.020, 0.021, 0.019) * (0.7 + 1.6 * max(dot(N, normalize(vec3(-0.5, 0.6, 0.6))), 0.0)) + 0.030 * vnoise(vO.xz * 60.0) * vec3(1.0, 0.95, 0.8); c += env(reflect(-V, N), 0.3) * 0.10;
  float side = step(abs(N.y * 0.0 + dot(N, normalize(vec3(0.0, 0.61, 0.79)))), 0.8), band = smoothstep(0.020, 0.012, abs(z - 0.085)), hair = smoothstep(0.008, 0.003, abs(abs(z - 0.085) - 0.034)); vec3 g = env(reflect(-V, N), 0.9) * BRASS * 1.3 + vec3(0.20, 0.13, 0.04);
  c = mix(c, g, clamp(band * (0.75 + 0.25 * sin((vO.x + vO.y) * 190.0)) + hair * 0.8, 0.0, 1.0) * side); c += EM * uOk * 0.035; gl_FragColor = vec4(ton(c), 1.0);
}`;
/** L-9a3ida: najma d zellige, 7afa d n7as, w dell d l-boussole */
const BASE = COMMON + /* glsl */ `
uniform vec2 uTip; varying float vTop;
void main() {
  vec2 p = vO.xy; float r = length(p); vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float top = smoothstep(0.75, 0.95, dot(N, normalize(vec3(0.0, 0.644, 0.765))));
  vec4 z = zellige(p * 3.4); float aa = fwidth(p.x) * 3.4, line = 1.0 - smoothstep(0.028, 0.028 + aa * 1.4, z.x), e = star8(p, 1.32); vec3 g = env(reflect(-V, N), 0.6) * BRASS * 1.05;
  line = max(line * step(e, -0.13), smoothstep(0.014, 0.006, abs(e + 0.12))); vec3 c = mix(mix(vec3(0.010, 0.110, 0.076), vec3(0.024, 0.225, 0.152), z.y), vec3(0.012, 0.130, 0.090), step(-0.12, e)); c = mix(c, g * 0.95, max(line, step(-0.035, e)));
  vec2 s = p - vec2(0.16, -0.24) + uTip * 0.3; float d = length(s); c *= 1.0 - 0.74 * smoothstep(1.34, 0.86, d); c *= 1.0 - 0.45 * smoothstep(0.10, 0.02, abs(d - 1.40));
  c += EM * uOk * (0.10 + 0.20 * exp(-abs(r - 1.2) * 5.0)); gl_FragColor = vec4(ton(mix(g, c, top)), 1.0);
}`.replace("varying float vTop;", "");
const GLASS = COMMON + /* glsl */ `
void main() { vec2 p = vO.xy; float r = length(p); vec3 V = normalize(cameraPosition - vP), N = normalize(vec3(p.x * 0.42, 0.61 + p.y * 0.28, 0.79)), R = reflect(-V, N); float f = 0.05 + 0.5 * pow(1.0 - max(dot(N, V), 0.0), 3.0); vec3 c = env(R, 0.2) * f; c += vec3(0.75, 0.95, 0.85) * 0.16 * smoothstep(0.10, 0.0, abs(length(p - vec2(0.12, -0.10)) - 0.86)) * smoothstep(0.1, 0.8, dot(normalize(p + 1e-4), vec2(-0.6, 0.8))); gl_FragColor = vec4(c, 0.0); }`;
const HALO = COMMON + `void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q); gl_FragColor = vec4(mix(${GOLD} * 0.09, EM * 0.42, uOk) * exp(-d * d * 3.6) * smoothstep(1.0, 0.5, d), 0.0); }`;

/** Ibra: 4 wjouh m-7dodin (hrem mellès) */
const needleGeo = () => {
  const A = [0, 0.60, 0.012], B = [0, -0.44, 0.012], L = [-0.074, 0, 0.004], R = [0.074, 0, 0.004], T = [0, 0, 0.050], tri = [[A, L, T], [A, T, R], [B, T, L], [B, R, T]], pos = tri.flat(2), g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(24), 2)); g.computeVertexNormals(); return g;
};

export const makeBoussole: Make<BoussoleData> = (env: Env): Piece<BoussoleData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), body = new Group(), base = new Group(), ring = new Group(), bowl = new Group(), spin = new Group(), aim = new Group(), RAD = Math.PI / 180;
  const uOk = { value: 0 }, uB = { value: 0 }, uSun = { value: new Vector2(0.5, -0.8) }, uTip = { value: new Vector2() }, uMap = { value: T.keep(paint(4, 4, () => undefined)) }, uKnurl = { value: 1 }, seg = env.lite ? 64 : 110;
  const lathe = (pts: [number, number][]) => { const g = new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg); g.rotateX(Math.PI / 2); return T.keep(g); };
  const add = (to: Group | Scene, g: BufferGeometry, m: ReturnType<typeof T.mat>, order = 0) => { const x = new Mesh(T.keep(g), m); x.frustumCulled = false; x.renderOrder = order; to.add(x); return x; };
  const brass = T.mat(METAL, { uOk, uKnurl }, T.two), plain = T.mat(METAL, { uOk, uKnurl: { value: 0 } }, T.two);
  const halo = add(scene, new PlaneGeometry(1, 1), T.mat(HALO, { uOk }, { ...T.soft, depthTest: false }), -5), dark = add(scene, new PlaneGeometry(1, 1), T.mat(SHADOW_FRAG, { uDark: { value: 0.8 } }, { ...T.soft, depthTest: false }), -4);
  scene.add(body); body.rotation.x = LEAN; body.add(base, ring); ring.add(bowl); bowl.add(spin);
  add(bowl, lathe([[0, -0.44], [0.52, -0.42], [0.88, -0.33], [1.08, -0.21], [1.16, -0.13], [1.175, -0.10], [1.175, 0.03], [1.15, 0.075], [1.10, 0.10], [1.05, 0.10], [1.012, 0.075], [1.0, 0.02], [1.0, -0.03]]), brass);
  const dial = new CircleGeometry(1.004, seg); add(spin, dial, T.mat(DIAL, { uMap, uB, uSun, uOk }));
  spin.add(aim); const needle = add(aim, needleGeo(), T.mat(NEEDLE, { uOk }, T.two)); add(aim, lathe([[0.052, 0], [0.052, 0.05], [0.036, 0.075], [0, 0.088]]), plain);
  // Kaaba: wa9fa fo9 l-7achiya d n7as, w ma3aha chrit sghir kay-zle9
  const cube = new BoxGeometry(0.30, 0.30, 0.32); cube.translate(0, 0, 0); const kaaba = add(aim, cube, T.mat(KAABA, { uOk })); kaaba.position.set(0, 1.085, 0.272);
  const foot = add(aim, lathe([[0, 0.10], [0.22, 0.10], [0.22, 0.112], [0, 0.112]]), plain); foot.position.set(0, 1.085, -0.005);
  // 7al9a (kat-tmayel ymin/iser) + mssamer li chaddin fiha l-boussole (kat-tmayel fo9/te7t), w 2 swari li chaddin l-7al9a
  const oval = (r: number, k: number) => { const g = new TorusGeometry(r, k, 10, seg); g.scale(1, 1, 1.5); return g; };
  add(ring, oval(RING, 0.042), plain); const pin = (to: Group, x: number, y: number, len: number) => { const g = new LatheGeometry([[0, -0.5], [0.030, -0.5], [0.030, 0.5], [0, 0.5]].map(([a, b]) => new Vector2(a, b * len)), 10); if (!y) g.rotateZ(Math.PI / 2); g.translate(x, y, 0); add(to, g, plain); };
  pin(ring, 1.26, 0, 0.24); pin(ring, -1.26, 0, 0.24); pin(base, 0, 1.47, 0.20); pin(base, 0, -1.47, 0.20);
  [1, -1].forEach((k) => { const g = new LatheGeometry([[0, 0.10], [0.055, 0.09], [0.075, 0.02], [0.050, -0.06], [0.042, -0.34], [0.075, -0.42], [0.095, -0.46], [0, -0.46]].map(([x, y]) => new Vector2(x, y)), 16); g.rotateX(Math.PI / 2); g.translate(0, k * 1.56, 0); add(base, g, plain); });
  const star = new Shape(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, k = i % 2 ? 1.429 : 1.867; return new Vector2(Math.sin(a) * k, Math.cos(a) * k); })), slab = new ExtrudeGeometry(star, { depth: 0.13, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 }); slab.translate(0, 0, -0.62);
  add(base, slab, T.mat(BASE, { uOk, uTip }));
  const glass = new CircleGeometry(1.0, seg); add(bowl, glass, T.mat(GLASS, { uOk }, T.soft), 5).position.z = 0.085;

  let data: BoussoleData = { bearing: 0, heading: null, letters: [], aligned: false }, w = 1, h = 1, R = 100, opened = 0, inked = ""; const turn: Spring = { x: 0, v: 0 }, shake: Spring = { x: 0, v: 0 }, rockX: Spring = { x: 0, v: 0 }, rockY: Spring = { x: 0, v: 0 }; let goal = 0; const v = new Vector3();
  const ink = () => {
    const key = data.letters.join("|"); if (!key || key === inked) return; inked = key;
    const S = env.lite ? 384 : 640, tex = paint(S, S, (c) => {
      c.fillStyle = "#000"; c.fillRect(0, 0, S, S); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; const cs = getComputedStyle(env.host);
      data.letters.forEach((l, i) => { c.save(); c.translate(S / 2, S / 2); c.rotate((i * Math.PI) / 2); c.font = `700 ${S * (i ? 0.086 : 0.108)}px ${cs.getPropertyValue("--font-display") || "serif"}`; c.fillText(l, 0, -S * 0.5 * 0.725); c.restore(); });
    }, 4);
    uMap.value.dispose(); uMap.value = T.keep(tex);
  };
  return {
    scene, cam, restore: () => { inked = ""; ink(); },
    set: (d) => {
      data = d; ink(); uB.value = d.bearing * RAD; aim.rotation.z = -d.bearing * RAD;
      // L-9ors kay-dour mn t-tri9 l-9sira
      const to = (d.heading ?? 0) * RAD; goal += Math.atan2(Math.sin(to - goal), Math.cos(to - goal));
    },
    size: (a, b) => {
      w = a; h = b; cam.size(w, h, Math.max(520, h * 2.3)); R = Math.min(w / 3.9, h / 3.42); body.scale.setScalar(R); body.position.set(0, R * 0.26, 0);
      halo.scale.set(R * 4.6, R * 4.4, 1); halo.position.set(0, body.position.y, -R * 1.9); dark.scale.set(R * 4.2, R * 2.4, 1); dark.position.set(0, body.position.y - R * 1.05, -R * 0.9);
    },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; opened += dt; const calm = env.reduced;
      cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.55 + 0, hand.on * clamp(hand.y, -h / 2, h / 2) * 0.35 + R * 0.2);
      let live = false; if (calm) turn.x = goal; else if (spring(turn, goal, 46, 9, dt)) live = true;
      // L-boussole kat-tmayel l jihet s-sba3 (w kat-t-herrez mor ma tellqha); bla lmes: mouja khfifa, b7al 3la l-b7er
      const reach = R * 1.7, hx = clamp(hand.x / reach, -1, 1) * hand.on, hy = clamp((hand.y - body.position.y) / reach, -1, 1) * hand.on, sway = calm ? 0 : 1 - hand.on * 0.8;
      if (opened < 0.1 && !calm) rockX.v = 1.9;
      if (spring(rockY, hx * 0.30 + sway * 0.035 * Math.sin(t * 0.9), 38, 2.7, dt)) live = live || hand.on > 0.01 || Math.abs(rockY.v) > 0.08; if (spring(rockX, -hy * 0.30 + sway * 0.035 * Math.sin(t * 1.15 + 1), 38, 2.7, dt)) live = live || hand.on > 0.01 || Math.abs(rockX.v) > 0.08;
      ring.rotation.y = rockY.x; bowl.rotation.x = rockX.x; uTip.value.set(rockY.x, rockX.x); spin.rotation.z = turn.x;
      if (hand.on > 0.05) shake.v += clamp(hand.dx, -24, 24) * 0.012; const kick = Math.abs(turn.v) * 0.02; if (spring(shake, 0, 34, 1.5, dt)) live = true;
      needle.rotation.z = shake.x + (calm ? 0 : (0.016 + kick) * Math.sin(t * 2.3) * (0.6 + 0.4 * Math.sin(t * 0.7))); uB.value = data.bearing * RAD - needle.rotation.z;
      const was = uOk.value; uOk.value = damp(uOk.value, data.aligned ? 0.85 + 0.15 * Math.sin(t * 3) : 0, 5, calm ? 1 : dt); if (Math.abs(was - uOk.value) > 0.01) live = true;
      // Ch-chems tabta f l-bit: f l-9ors (li kay-dour) khassha t-dour 3aks
      v.set(-0.35, 0.94, 0).applyAxisAngle(v.clone().set(0, 0, 1), -turn.x); uSun.value.set(v.x, v.y);
      return live || opened < 1.5;
    },
    dispose: () => T.empty(),
  };
};
