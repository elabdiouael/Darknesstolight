// Midalyat d l-profil: njoum tmaniya mn dhab, kol wa7da mcherrka b chrit w mn9ouch fiha r-re9m li khass t-wsel lih.
//  - Mazal ma weslti: n7as mzenjer, w d-dhab kay-tla3 fih 3la 9ed ch7al derti. Weslti: dhab kamel kay-lme3
//  - L-wjeh m-n9ouch f Blender (tools/profile): midalya.webp = ness: normale (x, y), ness: dell l-7ofar (r), mina khedra (g), l-wast (b). D-dhab: dhab.webp, kora m-rsoma f l-bit
//  - L-blays (px) kay-jiw mn l-HTML (kol midalya fo9 smiytha). Lamsa = kat-dour 3la rasha
import { ExtrudeGeometry, LinearMipmapLinearFilter, Mesh, OrthographicCamera, Path, PlaneGeometry, Scene, Shape, ShaderMaterial, Texture } from "three";
import { damp, fontsReady, paint } from "../kit";
import type { StageMake, StagePiece } from "../stage";
import { toolbox } from "../today/studio";

export interface MidalyatData { /** wast kol midalya, px */ at: { x: number; y: number }[]; r: number; /** 0 .. 1 */ done: number[]; nums: string[]; /** [midalya, 3addad d l-lamsat] */ spin: [number, number] }
const N = 10;
const V = `varying vec3 vO, vN, vP; void main() { vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const F = /* glsl */ `varying vec3 vO, vN, vP; uniform sampler2D uNum, uFace, uDhab; uniform float uI, uDone, uTime;
float num(vec2 p) { vec2 q = p / vec2(1.16, 0.58) + 0.5; if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0; return texture2D(uNum, vec2((mod(uI, 2.0) + q.x) * 0.5, 1.0 - (floor(uI / 2.0) + 1.0 - q.y) / 5.0)).a; }
vec3 ball(vec3 n) { vec3 c = texture2D(uDhab, n.xy * 0.485 + 0.5).rgb; return -log(1.0 - min(pow(c, vec3(1.35, 1.45, 1.5)), 0.985)) / 1.5; }
void main() { vec3 N = normalize(vN); vec2 p = vO.xy; float ink = 0.0, ao = 1.0, mina = 0.0, bed = 0.0; bool face = abs(vO.z) > 0.099;
  if (face) { float s = sign(vO.z); p.x *= s; vec2 q = clamp(p / 2.04 + 0.5, 0.004, 0.996); vec3 n = texture2D(uFace, vec2(q.x * 0.5, q.y)).rgb, m = texture2D(uFace, vec2(q.x * 0.5 + 0.5, q.y)).rgb; vec2 g = n.rg * 2.0 - 1.0; ao = m.r; mina = m.g; bed = m.b; g *= mix(1.0, 0.50, bed);
    vec2 e = vec2(0.010, 0.0); ink = num(p); g -= vec2(num(p + e) - num(p - e), num(p + e.yx) - num(p - e.yx)) * 0.55; g *= smoothstep(0.0, 0.04, 1.0 - max(abs(q.x - 0.5), abs(q.y - 0.5)) * 2.0);
    float z = sqrt(max(0.06, 1.0 - dot(g, g))); vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N)); vec3 B = cross(N, T); N = normalize(T * g.x + B * g.y + N * z); }
  if (N.z < 0.0) N.z = 0.01; float d = max(dot(N, normalize(vec3(-0.45, 0.75, 0.62))), 0.0), full = step(0.999, uDone);
  float wave = 0.02 * sin(p.x * 9.0 + uTime * 1.6), on = max(full, smoothstep(0.012, -0.012, vO.y - (-0.78 + 1.56 * uDone) - wave) * step(0.001, uDone));
  vec3 b = ball(N), gold = b * vec3(1.22, 1.20, 1.15) * mix(0.42, 1.0, ao) + vec3(1.0, 0.90, 0.62) * pow(max(dot(N, normalize(vec3(-0.45, 0.75, 1.62))), 0.0), 60.0) * 0.8; float l = dot(b, vec3(0.45, 0.45, 0.10));
  vec3 enamel = mix(vec3(0.004, 0.110, 0.066), vec3(0.012, 0.26, 0.15), d) * (0.35 + 0.95 * d) * ao + vec3(0.75, 0.95, 0.85) * l * l * 0.55; gold = mix(gold, enamel, mina); gold *= 1.0 - 0.10 * bed;
  float pat = vnoise(vO.xy * 9.0) * 0.6 + vnoise(vO.xy * 23.0) * 0.4; vec3 old = mix(vec3(0.150, 0.105, 0.052), vec3(0.055, 0.200, 0.150), 0.45 + 0.55 * smoothstep(0.25, 0.85, pat + (1.0 - ao) * 0.7)) * (0.30 + 1.5 * l) * mix(0.45, 1.0, ao); old = mix(old, vec3(0.010, 0.050, 0.038) * (0.5 + d) + l * l * 0.18, mina);
  vec3 c = mix(old, gold * mix(0.78, 1.0, full), on); c = mix(c, mix(vec3(0.62, 0.70, 0.56) * (0.45 + d), vec3(0.060, 0.026, 0.006) * (0.6 + 0.8 * l), on), ink * 0.92);
  float s = vP.x * 0.006 + vP.y * 0.004 - mod(uTime * 0.5, 7.0) + 2.0; c += vec3(1.0, 0.90, 0.6) * exp(-s * s * 60.0) * 0.50 * full * (0.4 + 0.6 * ao); gl_FragColor = vec4(ton(c), 1.0); }`;
/** Chrit: 7rir khder b tarf dhab */
const RIB = `varying vec2 vUv; uniform float uDone; void main() { vec2 p = vUv; float cut = p.y - 0.16 + abs(p.x - 0.5) * 0.30; if (cut < 0.0) discard; float e = min(p.x, 1.0 - p.x), k = 0.5 + 0.5 * sin(p.y * 160.0); vec3 g = mix(vec3(0.030, 0.120, 0.085), vec3(0.020, 0.260, 0.150), step(0.999, uDone)); vec3 c = mix(g, vec3(0.80, 0.56, 0.22) * mix(0.4, 1.0, step(0.999, uDone)), step(0.07, e) * step(e, 0.17)); c *= (0.75 + 0.2 * k) * (0.55 + 0.6 * smoothstep(0.0, 0.7, p.y) - 0.3 * exp(-pow((p.x - 0.32) * 7.0, 2.0)) * 0.5); gl_FragColor = vec4(ton(c), 1.0); }`;

const photo = async (src: string) => { const im = new Image(); im.src = src; await im.decode().catch(() => new Promise<void>((ok, no) => { if (im.complete && im.naturalWidth) return ok(); im.onload = () => ok(); im.onerror = () => no(new Error(src)); })); return im; };
export const loadMidalyat = async () => makeMidalyat(await photo("/profile/midalya.webp"), await photo("/qobba/dhab.webp"));
export const makeMidalyat = (facePic: HTMLImageElement, dhabPic: HTMLImageElement): StageMake<MidalyatData> => (env): StagePiece<MidalyatData> => {
  const T = toolbox(env), scene = new Scene(), cam = new OrthographicCamera(0, 1, 0, 1, -400, 400), nums = T.keep(paint(1024, 1280, () => {}, 8)), s = new Shape(), pic = (im: HTMLImageElement) => { const t = T.keep(new Texture(im)); t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }, face = pic(facePic), dhab = pic(dhabPic);
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, r = i % 2 ? 0.76 : 0.99; if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(0, r); } s.closePath(); const eye = new Path(); eye.absarc(0, 0.845, 0.042, 0, Math.PI * 2, true); s.holes.push(eye);
  const g = T.keep(new ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.035, bevelOffset: -0.035, bevelSegments: env.lite ? 2 : 4, curveSegments: 10 }).translate(0, 0, -0.07)), rg = T.keep(new PlaneGeometry(0.44, 1.15));
  const M = Array.from({ length: N }, (_, i) => { const u = { uNum: { value: nums }, uFace: { value: face }, uDhab: { value: dhab }, uI: { value: i }, uDone: { value: 0 } }, mesh = new Mesh(g, T.mat(F, u, { vert: V })), rib = new Mesh(rg, T.mat(RIB, u, { vert: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", ...T.two }) as ShaderMaterial); mesh.frustumCulled = rib.frustumCulled = false; mesh.renderOrder = 2; rib.renderOrder = 1; scene.add(rib, mesh); return { mesh, rib, u, a: 0.5 - 0.1 * i, v: 0, done: 0 }; });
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
    restore: () => { nums.needsUpdate = face.needsUpdate = dhab.needsUpdate = true; },
    dispose: () => T.empty(),
  };
};
