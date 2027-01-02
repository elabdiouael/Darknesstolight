// "L-khlwa": page d l-werd = nti dakhel l-7ebba. Nefs d-denya d worlds.ts, 3la 3erd l-écran.
//  - `k` (0 .. 1) = ch7al kemmelti: ch-chems kat-tla3, l-9mar kay-kber, ch-chta kat-w9ef, chrajem j-jam3 kay-dwiw...
//  - Kol tasbi7a (`beat`) = noqta d dow kat-tla3 mn l-ofo9 l s-sma w kat-welli njma, w l-ofo9 kay-n9i b d-dow
import { BufferAttribute, BufferGeometry, Mesh, PerspectiveCamera, Scene, Vector4 } from "three";
import type { CategoryIcon } from "@/lib/adhkar";
import { clamp, damp } from "../kit";
import type { StageMake, StagePiece } from "../stage";
import { toolbox } from "../today/studio";
import { WORLDS, WORLD_GLSL, newAtlas } from "./worlds";

export interface KhlwaData { icon: CategoryIcon; k: number; beat: number }

const N = 8;
const F = WORLD_GLSL + /* glsl */ `varying vec2 vUv; uniform float uTime, uBeat, uHor, uAsp, uFov, uWide; uniform vec2 uLook; uniform vec4 uS[${N}];
void main() {
  vec2 q = vec2((vUv.x - 0.5) * uAsp, vUv.y - uHor) * uFov; q.x -= uWide; float yaw = uLook.x * 0.045; vec3 rd = normalize(vec3(q.x, q.y + uLook.y * 0.02, -1.0)); rd = vec3(rd.x * cos(yaw) - rd.z * sin(yaw), rd.y, rd.x * sin(yaw) + rd.z * cos(yaw));
  Wd k = wd(0); vec3 c = world(0, rd, uTime, 2.3); vec2 s = vec2(atan(rd.x, -rd.z), rd.y);
  c += k.glow * uBeat * (0.30 * exp(-abs(s.y) * 9.0) + 0.06);
  for (int i = 0; i < ${N}; i++) { vec4 a = uS[i]; if (a.w <= 0.001) continue; vec2 d = s - a.xy; float r = length(d); float tail = exp(-abs(d.x) * 260.0) * smoothstep(0.0, -0.16 * a.z, d.y) * smoothstep(-0.18 * a.z - 0.001, 0.0, d.y) * step(d.y, 0.0); c += vec3(1.0, 0.86, 0.55) * a.w * (0.00042 / (r * r + 0.00014) + 0.35 * tail * a.z); vec2 m = vec2(d.x, s.y + a.y); c += vec3(1.0, 0.80, 0.45) * a.w * 0.00020 / (dot(m, m) * 1.0 + 0.0006) * step(s.y, 0.0); }
  gl_FragColor = vec4(ton(c), 1.0); }`;

export const makeKhlwa: StageMake<KhlwaData> = (env): StagePiece<KhlwaData> => {
  const T = toolbox(env), scene = new Scene(), cam = new PerspectiveCamera(), atlas = newAtlas(1), S = Array.from({ length: N }, () => new Vector4(0, 0, 0, 0)); T.keep(atlas.tex);
  const u = { uW: { value: atlas.data }, uBeat: { value: 0 }, uHor: { value: 0.6 }, uAsp: { value: 1 }, uFov: { value: 1 }, uWide: { value: 0 }, uLook: { value: { x: 0, y: 0 } }, uS: { value: S } };
  const g = T.keep(new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new Mesh(g, T.mat(F, u, { defines: { ONE_WORLD: "" }, vert: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", depthTest: false, depthWrite: false })); mesh.frustumCulled = false; scene.add(mesh);
  let D: KhlwaData | null = null, k = 0, seen = -1, next = 0, rtl = false; const sparks = Array.from({ length: N }, () => ({ t: 9, x: 0, y: 0.4 }));
  const paint = () => { if (D) atlas.set(0, WORLDS[D.icon] ? D.icon : "sparkle", k, 1); };
  return {
    scene, cam,
    set: (d) => { const was = D; D = d; if (!was) { k = d.k; seen = d.beat; paint(); } else if (was.icon !== d.icon) paint(); if (d.beat > seen) { const s = sparks[next++ % N]; s.t = 0; s.x = (Math.random() - 0.5) * 0.5 - (rtl ? -u.uWide.value : u.uWide.value); s.y = 0.24 + Math.random() * 0.3; u.uBeat.value = 1; } seen = d.beat; env.wake(2.5); },
    // Tele: l-ofo9 t7t l-3onwan, l-carte mn ta7to. PC: l-carte f jiha w l-mandar f j-jiha lokhra
    size: (w, h) => { rtl = document.documentElement.dir === "rtl"; const pc = w > 1000; u.uAsp.value = w / h; u.uHor.value = pc ? 0.30 : 1 - clamp(352 / h, 0.3, 0.62); u.uFov.value = pc ? 1.12 : 1.42; u.uWide.value = pc ? (w / h) * 1.12 * 0.24 * (rtl ? 1 : -1) : 0; },
    frame: (dt, t, hand) => {
      if (!D) return false; T.time.value = t; let moving = false;
      if (Math.abs(k - D.k) > 0.0008) { k = damp(k, D.k, 1.8, dt); paint(); moving = true; } else if (k !== D.k) { k = D.k; paint(); }
      if (u.uBeat.value > 0.004) { u.uBeat.value = damp(u.uBeat.value, 0, 2.6, dt); moving = true; } else u.uBeat.value = 0;
      sparks.forEach((s, i) => { const v = S[i]; if (s.t > 3.4) { v.w = 0; return; } s.t += dt; const p = 1 - Math.pow(1 - clamp(s.t / 1.5), 3); v.set(s.x + Math.sin(s.t * 2.2 + i) * 0.012 * (1 - p), 0.004 + s.y * p, 1 - p, Math.min(1, s.t * 5) * (1 - clamp((s.t - 2.2) / 1.2))); moving = true; });
      u.uLook.value = { x: hand.lookX, y: hand.lookY }; return moving;
    },
    restore: () => { atlas.tex.needsUpdate = true; },
    dispose: () => T.empty(),
  };
};
