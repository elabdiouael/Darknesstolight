// Midalyat d l-profil: njoum tmaniya mn dhab, kol wa7da mcherrka b chrit w mn9ouch fiha r-re9m li khass t-wsel lih.
//  - Mazal ma weslti: n7as mzenjer, w d-dhab kay-tla3 fih 3la 9ed ch7al derti. Weslti: dhab kamel kay-lme3
//  - L-blays (px) kay-jiw mn l-HTML (kol midalya fo9 smiytha). Lamsa = kat-dour 3la rasha
import { ExtrudeGeometry, Mesh, OrthographicCamera, Path, PlaneGeometry, Scene, Shape, ShaderMaterial } from "three";
import { damp, fontsReady, paint } from "../kit";
import type { StageMake, StagePiece } from "../stage";
import { toolbox } from "../today/studio";

export interface MidalyatData { /** wast kol midalya, px */ at: { x: number; y: number }[]; r: number; /** 0 .. 1 */ done: number[]; nums: string[]; /** [midalya, 3addad d l-lamsat] */ spin: [number, number] }
const N = 10;
const V = `varying vec3 vO, vN, vP; void main() { vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const F = /* glsl */ `varying vec3 vO, vN, vP; uniform sampler2D uNum; uniform float uI, uDone, uTime;
float num(vec2 p) { vec2 q = p / vec2(1.24, 0.62) + 0.5; if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0; return texture2D(uNum, vec2((mod(uI, 2.0) + q.x) * 0.5, 1.0 - (floor(uI / 2.0) + 1.0 - q.y) / 5.0)).a; }
float high(vec2 p) { float s = min(star8(p, 0.70), 9.0), e = abs(s + 0.10) - 0.022, r = abs(length(p) - 0.505) - 0.018; float a = atan(p.y, p.x), b = abs(length(p) - 0.575) < 0.045 ? smoothstep(0.20, 0.0, abs(fract(a * 5.0929) - 0.5) - 0.18) : 0.0; return smoothstep(0.02, -0.02, e) * 0.028 + smoothstep(0.02, -0.02, r) * 0.026 + b * 0.012 + num(p) * 0.040; }
void main() { vec3 N = normalize(vN), V = vec3(0.0, 0.0, 1.0); vec2 p = vO.xy; float ink = 0.0; bool face = abs(vO.z) > 0.099; if (face) { p.x *= sign(vO.z); vec2 e = vec2(0.012, 0.0); float h = high(p); vec2 g = vec2(high(p + e) - h, high(p + e.yx) - h) / e.x; g.x *= sign(vO.z); N = normalize(N * 1.0 + vec3(-g.x * N.z * sign(vO.z), -g.y, g.x * N.x * 0.0) * 0.62); ink = num(p); }
  if (N.z < 0.0 && vN.z > 0.0) N.z = 0.01; vec3 R = reflect(-V, N); float d = max(dot(N, normalize(vec3(-0.45, 0.75, 0.62))), 0.0), full = step(0.999, uDone);
  float wave = 0.02 * sin(p.x * 9.0 + uTime * 1.6), on = max(full, smoothstep(0.012, -0.012, vO.y - (-0.78 + 1.56 * uDone) - wave) * step(0.001, uDone));
  vec3 gold = env(R, 0.62) * vec3(1.05, 0.76, 0.36) + vec3(1.0, 0.74, 0.32) * (0.10 + 0.52 * d) + vec3(1.0, 0.90, 0.62) * pow(max(dot(N, normalize(vec3(-0.45, 0.75, 1.62))), 0.0), 40.0) * 0.9;
  vec3 old = env(R, 0.30) * vec3(0.25, 0.42, 0.32) + vec3(0.050, 0.150, 0.110) * (0.35 + 0.95 * d) * (0.75 + 0.5 * vnoise(vO.xy * 9.0)); vec3 c = mix(old, gold * mix(0.72, 1.0, full), on); c = mix(c, mix(vec3(0.42, 0.50, 0.40) * (0.4 + d), vec3(0.10, 0.045, 0.010), on), ink * 0.86);
  float s = vP.x * 0.006 + vP.y * 0.004 - mod(uTime * 0.5, 7.0) + 2.0; c += vec3(1.0, 0.90, 0.6) * exp(-s * s * 60.0) * 0.55 * full; gl_FragColor = vec4(ton(c), 1.0); }`;
/** Chrit: 7rir khder b tarf dhab */
const RIB = `varying vec2 vUv; uniform float uDone; void main() { vec2 p = vUv; float cut = p.y - 0.16 + abs(p.x - 0.5) * 0.30; if (cut < 0.0) discard; float e = min(p.x, 1.0 - p.x), k = 0.5 + 0.5 * sin(p.y * 160.0); vec3 g = mix(vec3(0.030, 0.120, 0.085), vec3(0.020, 0.260, 0.150), step(0.999, uDone)); vec3 c = mix(g, vec3(0.80, 0.56, 0.22) * mix(0.4, 1.0, step(0.999, uDone)), step(0.07, e) * step(e, 0.17)); c *= (0.75 + 0.2 * k) * (0.55 + 0.6 * smoothstep(0.0, 0.7, p.y) - 0.3 * exp(-pow((p.x - 0.32) * 7.0, 2.0)) * 0.5); gl_FragColor = vec4(ton(c), 1.0); }`;

export const makeMidalyat: StageMake<MidalyatData> = (env): StagePiece<MidalyatData> => {
  const T = toolbox(env), scene = new Scene(), cam = new OrthographicCamera(0, 1, 0, 1, -400, 400), nums = T.keep(paint(1024, 1280, () => {}, 8)), s = new Shape();
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, r = i % 2 ? 0.76 : 0.99; if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(0, r); } s.closePath(); const eye = new Path(); eye.absarc(0, 0.845, 0.042, 0, Math.PI * 2, true); s.holes.push(eye);
  const g = T.keep(new ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.035, bevelOffset: -0.035, bevelSegments: env.lite ? 2 : 4, curveSegments: 10 }).translate(0, 0, -0.07)), rg = T.keep(new PlaneGeometry(0.44, 1.15));
  const M = Array.from({ length: N }, (_, i) => { const u = { uNum: { value: nums }, uI: { value: i }, uDone: { value: 0 } }, mesh = new Mesh(g, T.mat(F, u, { vert: V })), rib = new Mesh(rg, T.mat(RIB, u, { vert: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", ...T.two }) as ShaderMaterial); mesh.frustumCulled = rib.frustumCulled = false; mesh.renderOrder = 2; rib.renderOrder = 1; scene.add(rib, mesh); return { mesh, rib, u, a: 0.5 - 0.1 * i, v: 0, done: 0 }; });
  let D: MidalyatData | null = null, H = 1, ready = false, tag = "", seen = -1, near = -1;
  const draw = () => { if (!D || !ready) return; const k = D.nums.join("|"); if (k === tag) return; tag = k; const c = (nums.image as HTMLCanvasElement).getContext("2d")!; c.clearRect(0, 0, 1024, 1280); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#000"; D.nums.forEach((x, i) => { let px = 190; do { c.font = `700 ${px}px "Aref Ruqaa", "Amiri", serif`; px -= 6; } while (c.measureText(x).width > 400 && px > 60); c.fillText(x, (i % 2) * 512 + 256, Math.floor(i / 2) * 256 + 134); }); nums.needsUpdate = true; };
  void fontsReady([['700 60px "Aref Ruqaa"', "1234567890 ٠١٢٣٤٥٦٧٨٩"]]).then(() => { ready = true; draw(); env.wake(1); });
  return {
    scene, cam,
    set: (d) => { D = d; if (seen < 0) seen = d.spin[1]; else if (d.spin[1] !== seen) { seen = d.spin[1]; const m = M[d.spin[0]]; if (m) m.v = 15; } draw(); env.wake(2.5); },
    size: (w, h) => { H = h; cam.left = 0; cam.right = w; cam.top = h; cam.bottom = 0; cam.updateProjectionMatrix(); },
    pick: (x, y) => { if (!D) return null; const px = ((x + 1) / 2) * cam.right, py = ((1 - y) / 2) * H; const i = D.at.findIndex((q) => Math.hypot(q.x - px, q.y - py) < D!.r * 1.15); near = i; return i < 0 ? null : ["midalya", i]; },
    frame: (dt, t, hand) => {
      if (!D) return false; T.time.value = t; let moving = false;
      M.forEach((m, i) => { const q = D!.at[i]; m.mesh.visible = m.rib.visible = !!q; if (!q) return; if (Math.abs(m.done - D!.done[i]) > 0.002) { m.done = damp(m.done, D!.done[i], 1.8, dt); if (D!.done[i] - m.done < 0.004) m.done = D!.done[i]; moving = true; } m.u.uDone.value = m.done;
        if (hand.down && near === i && hand.dx) { m.v = (hand.dx / Math.max(dt, 0.008)) * 0.022; } if (Math.abs(m.v) > 0.02) { m.a += m.v * dt; m.v = damp(m.v, 0, 1.5, dt); moving = true; } const rest = Math.round(m.a / (Math.PI * 2)) * Math.PI * 2 + 0.42 * Math.sin(t * 0.55 + i * 1.3); if (Math.abs(m.v) < 1.2) m.a = damp(m.a, rest, 1.6, dt);
        m.mesh.position.set(q.x, H - q.y, 0); m.mesh.scale.setScalar(D!.r); m.mesh.rotation.set(0.05, m.a, 0); m.rib.position.set(q.x, H - q.y + D!.r * 1.32, -D!.r); m.rib.scale.set(D!.r, D!.r, 1); });
      return moving;
    },
    restore: () => { nums.needsUpdate = true; },
    dispose: () => T.empty(),
  };
};
