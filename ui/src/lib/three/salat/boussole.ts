// Boussole d dheb m3ell9a f 7al9a (b7al dyal s-sfoun l-9dam), 3la 9a3ida b najma d zellige, m-sawba f Blender (tools/denya/hilya.py): l-ibra kat-choufe l Kaaba, w Kaaba wa9fa
// 3la l-7achiya f l-jiha dyalha. Lmesha: l-boussole kat-tmayel f l-7al9a dyalha b ressort.
//  - Bla capteur: ch-chamal l-fo9, l-ibra kat-t-herrez chwiya b7al mghnatis (lmes = zelzla).
//  - B capteur (tilifoun): l-9ors kay-dour m3a t-tilifoun b ressort. Mli t-wejjeh s7i7: d-dow d z-zmourrod kay-che3el.
// 9 draw calls. Local: l-9ors f XY, z = l-fo9. Kolchi b "R" = 1.
import { BufferGeometry, CircleGeometry, Group, Mesh, PlaneGeometry, Scene, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Spring, WindowCamera, clamp, damp, paint, spring } from "../kit";
import { SHADOW_FRAG, toolbox } from "../today/studio";
import type { Cooked } from "../denya/mjessem";
import { makeHilya } from "./hilya";

export interface BoussoleData { bearing: number; heading: number | null; letters: string[]; aligned: boolean }
const LEAN = -0.70;

const COMMON = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform float uOk; const vec3 EM = vec3(0.10, 0.95, 0.55);`;
const OK = "uniform float uOk; const vec3 EM = vec3(0.10, 0.95, 0.55);";
/** Fo9 l-wejh: l-7orouf (texture), dell d l-ibra w d l-7afa, chou3a3 khder mli t-tejwih s7i7 */
const DIAL = { head: `${OK} uniform sampler2D uMap; uniform float uB; uniform vec2 uSun; float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }`, body: /* glsl */ `
  vec2 p = vO.xy; float r = length(p), a = atan(p.x, p.y), ink = texture2D(uMap, p / 2.008 + 0.5).r; c = mix(c, vec3(1.0, 0.90, 0.66) * 0.95, ink);
  vec2 s = p + uSun * 0.075, d = vec2(sin(uB), cos(uB)); float sh = seg(s, -d * 0.40, d * 0.58); c *= 1.0 - 0.60 * smoothstep(0.075, 0.010, sh); c *= 1.0 - 0.55 * smoothstep(0.86, 1.0, length(p + uSun * 0.055));
  float da = abs(mod(a - uB + 3.14159265, 6.2831853) - 3.14159265); c += EM * uOk * (0.36 * smoothstep(0.30, 0.0, da) * smoothstep(0.0, 0.5, r) + 0.045);` };
/** L-9a3ida: dell d l-boussole (kat-t-7errek m3aha) */
const BASE = { head: `${OK} uniform vec2 uTip;`, body: "vec2 p = vO.xy; if (vO.z < -0.40) { float q = length((p - vec2(uTip.x, -uTip.y) * 0.20 + vec2(-0.05, 0.10)) / vec2(1.02, 0.98)); c *= 1.0 - 0.62 * smoothstep(1.42, 0.90, q); } c += EM * uOk * 0.030 * exp(-dot(p, p) * 0.4);" };
const GLASS = COMMON + /* glsl */ `
void main() { vec2 p = vO.xy; float r = length(p); vec3 V = normalize(cameraPosition - vP), N = normalize(vec3(p.x * 0.42, 0.61 + p.y * 0.28, 0.79)), R = reflect(-V, N); float f = 0.05 + 0.5 * pow(1.0 - max(dot(N, V), 0.0), 3.0); vec3 c = env(R, 0.2) * f; c += vec3(0.75, 0.95, 0.85) * 0.16 * smoothstep(0.10, 0.0, abs(length(p - vec2(0.12, -0.10)) - 0.86)) * smoothstep(0.1, 0.8, dot(normalize(p + 1e-4), vec2(-0.6, 0.8))); gl_FragColor = vec4(c, 0.0); }`;
const HALO = COMMON + `void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q); gl_FragColor = vec4(mix(${GOLD} * 0.09, EM * 0.42, uOk) * exp(-d * d * 3.6) * smoothstep(1.0, 0.5, d), 0.0); }`;

export const makeBoussole = (src: Cooked): Make<BoussoleData> => (env: Env): Piece<BoussoleData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), body = new Group(), base = new Group(), ring = new Group(), bowl = new Group(), spin = new Group(), aim = new Group(), RAD = Math.PI / 180;
  const uOk = { value: 0 }, uB = { value: 0 }, uSun = { value: new Vector2(0.5, -0.8) }, uTip = { value: new Vector2() }, uMap = { value: T.keep(paint(4, 4, () => undefined)) }, seg = env.lite ? 64 : 110;
  const add = (to: Group | Scene, g: BufferGeometry, m: ReturnType<typeof T.mat>, order = 0) => { const x = new Mesh(T.keep(g), m); x.frustumCulled = false; x.renderOrder = order; to.add(x); return x; };
  const K = makeHilya(env, T, src, env.lite ? 1024 : 1536), glow = { head: OK, uniforms: { uOk }, body: "c += EM * uOk * 0.035 * (0.4 + 0.6 * max(N.y, 0.0));" }, gold = K.mat(glow);
  const halo = add(scene, new PlaneGeometry(1, 1), T.mat(HALO, { uOk }, T.soft), -5), dark = add(scene, new PlaneGeometry(1, 1), T.mat(SHADOW_FRAG, { uDark: { value: 0.8 } }, T.soft), -4);
  scene.add(body); body.rotation.x = LEAN; body.add(base, ring); ring.add(bowl); bowl.add(spin);
  add(base, K.part("base"), K.mat({ ...BASE, uniforms: { uOk, uTip } })); add(ring, K.part("ring"), gold); add(bowl, K.part("bowl"), gold); add(spin, K.part("dial"), K.mat({ ...DIAL, uniforms: { uOk, uMap, uB, uSun } }));
  spin.add(aim); const needle = add(aim, K.part("needle"), gold), kaaba = add(aim, K.part("kaaba"), gold); needle.position.z = -0.026; kaaba.position.set(0, 1.095, 0.100);
  const glass = new CircleGeometry(1.0, seg); add(bowl, glass, T.mat(GLASS, { uOk }, T.soft), 5).position.z = 0.085;

  let data: BoussoleData = { bearing: 0, heading: null, letters: [], aligned: false }, w = 1, h = 1, R = 100, opened = 0, inked = ""; const turn: Spring = { x: 0, v: 0 }, shake: Spring = { x: 0, v: 0 }, rockX: Spring = { x: 0, v: 0 }, rockY: Spring = { x: 0, v: 0 }; let goal = 0; const v = new Vector3();
  const ink = () => {
    const key = data.letters.join("|"); if (!key || key === inked) return; inked = key;
    const S = env.lite ? 768 : 1280, tex = paint(S, S, (c) => {
      c.fillStyle = "#000"; c.fillRect(0, 0, S, S); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; const cs = getComputedStyle(env.host);
      data.letters.forEach((l, i) => { c.save(); c.translate(S / 2, S / 2); c.rotate((i * Math.PI) / 2); c.font = `700 ${S * (i ? 0.086 : 0.108)}px ${cs.getPropertyValue("--font-display") || "serif"}`; c.fillText(l, 0, -S * 0.5 * 0.725); c.restore(); });
    }, 8);
    uMap.value.dispose(); uMap.value = T.keep(tex);
  };
  return {
    scene, cam, restore: () => { inked = ""; ink(); K.again(); },
    set: (d) => {
      data = d; ink(); uB.value = d.bearing * RAD; aim.rotation.z = -d.bearing * RAD;
      // L-9ors kay-dour mn t-tri9 l-9sira
      const to = (d.heading ?? 0) * RAD; goal += Math.atan2(Math.sin(to - goal), Math.cos(to - goal));
    },
    size: (a, b) => {
      w = a; h = b; cam.size(w, h, Math.max(520, h * 2.3)); R = Math.min(w / 3.95, h / 3.62); body.scale.setScalar(R); body.position.set(0, R * 0.33, 0);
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
