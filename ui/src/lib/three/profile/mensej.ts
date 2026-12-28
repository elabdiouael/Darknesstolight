// "L-mensej": l-menzej d l-khcheb w fih zerbiya dyal iyyamek. Kol 3o9da = nhar, kol ster = simana: l-9dima l-te7t, simana dyal daba hiya li mazal kat-t-nsej l-fo9.
//  - Souf dyal bes7: tba9i (shells) fo9 ba3diyathom, kol khit b 3louh w b dellou. Loun l-3o9da = ch7al dert dak n-nhar
//  - Dow dakhel mn mchrebbiya (njoum d dow 3la l-7it w 3la z-zerbiya). Jerra = kat-dour chwiya, lamsa 3la 3o9da = n-nhar dyalha
//  - Tbeddel l-9iyas (dhikr / d9aye9 / ayat): n-nezg kay-dour w z-zerbiya kat-t-3awd t-t-nsej ster b ster
import { BufferAttribute, BufferGeometry, DataTexture, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NearestFilter, PerspectiveCamera, PlaneGeometry, RGBAFormat, Scene, Vector3, Vector4 } from "three";
import { clamp, damp, ease, mix } from "../kit";
import { MAT, SUNLIGHT, masonMaterial } from "../mason";
import { EXTRA, EXTRA_HEAD, INK, Sculpt, X, at } from "../qissas/sculpt";
import type { StageMake, StagePiece } from "../stage";
import { newShade } from "../sunlight";
import { toolbox } from "../today/studio";
import { makeVeil } from "../veil";

export interface MensejData { /** 16 x 7 (simana, nhar): -1 = mazal ma ja, 0 .. 4 = ch7al */ cells: number[]; /** l-3o9da m-khtara */ at: number; /** kol tbeddel d l-9iyas */ weave: number; rtl: boolean; /** PC: l-mensej f l-jenb */ side: boolean; top: number; bottom: number }

const WEEKS = 16, CW = 0.26, CH = 0.158, BORD = 0.15, FW = CW * 7, FH = CH * WEEKS, Y0 = 0.46, YF = Y0 + 0.13, YT = YF + FH, TOP = 3.62, CY = 1.95;
const f3 = (n: number) => n.toFixed(4);
/** Dow d l-mchrebbiya: njoum f 2 9was */
const GOBO = /* glsl */ `
float gobo(vec3 P) { vec2 q = P.xy - uSun.xy / uSun.z * (P.z + 0.9) - vec2(-0.05, 1.80); vec2 w = vec2(mod(q.x + 1.12, 2.24) - 1.12, q.y); float arch = max(length(vec2(w.x, max(w.y - 0.95, 0.0))) - 0.98, -w.y - 1.55); arch = max(arch, abs(q.x) - 3.3); float in_ = smoothstep(0.05, -0.05, arch); vec2 g = q * 3.1; vec2 f = fract(g) - 0.5; float s = min(star8(f, 0.27), star8(fract(g + 0.5) - 0.5, 0.115)); return in_ * smoothstep(0.045, -0.045, s); }`;
const HEAD = EXTRA_HEAD + GOBO, POST = "col *= mix(0.62, 1.75, gobo(vP)); col *= 1.0 - 0.50 * smoothstep(2.0, 5.4, length(vP.xy - vec2(0.0, 1.8)));";
const YARN = /* glsl */ `
  else if (id > 39.5) { float s = sin((p.x + p.y * 0.22 * (vM.z > 0.5 ? -1.0 : 1.0)) * 95.0 + 2.0 * sin(p.y * 9.0)), k = 0.5 + 0.5 * s; col = ink(vM.y) * mix(0.42, 1.15, k); N = normalize(N + vec3(0.0, s, 0.0) * 0.35); }`;

/** Z-zerbiya: loun kol khit mn blasstou f r-resma */
const RUG_G = /* glsl */ `uniform sampler2D uCells; uniform float uRow, uPick, uPulse;
vec4 cell(vec2 c) { return texelFetch(uCells, ivec2(int(c.x), int(c.y)), 0); }
vec3 wool(float l) { vec3 a = vec3(0.115, 0.013, 0.014); if (l < 0.01) return a; vec3 b = vec3(0.290, 0.040, 0.020), c = vec3(0.520, 0.140, 0.035), d = vec3(0.740, 0.390, 0.080), e = vec3(0.930, 0.780, 0.440); return l < 0.25 ? mix(a, b, l * 4.0) : l < 0.5 ? mix(b, c, l * 4.0 - 1.0) : l < 0.75 ? mix(c, d, l * 4.0 - 2.0) : mix(d, e, l * 4.0 - 3.0); }
/** p: mn z-zawya l-te7tanya d l-field. .a = m-nsouj wla la, lift = 3louw zayd */
vec4 design(vec2 p, out float lift) { lift = 0.0; const vec2 F = vec2(${f3(FW)}, ${f3(FH)}); float on = step(p.y, uRow); vec3 red = vec3(0.150, 0.016, 0.018), green = vec3(0.012, 0.105, 0.068), gold = vec3(0.720, 0.420, 0.100), ivory = vec3(0.800, 0.690, 0.460);
  if (p.x > 0.0 && p.x < F.x && p.y > 0.0) { vec2 g = p / vec2(${f3(CW)}, ${f3(CH)}), c = floor(g); if (c.y > ${WEEKS - 1}.5) return vec4(0.0); vec4 d = cell(c); vec2 q = abs(fract(g) - 0.5) * 2.0; float r = q.x + q.y; vec3 w = wool(d.r); vec3 col = mix(red * 0.72, w, step(r, 0.98)); if (d.r > 0.01) { col = mix(col, mix(w, vec3(0.05, 0.012, 0.010), 0.62), step(r, 0.58)); col = mix(col, mix(w, ivory, 0.25 * d.r), step(r, 0.30)); } else col = mix(col, red * 1.35, step(r, 0.36));
    col = mix(col, gold * 0.55, step(1.62, r)); if (d.b > 0.5) { float b = max(q.x, q.y); lift = 0.5 * uPulse; col = mix(col * 1.35 + 0.02, vec3(1.0, 0.82, 0.42) * 1.25, step(0.80, b)); } return vec4(col, on * step(0.5, d.g)); }
  float o = p.x < 0.0 ? -p.x : p.x > F.x ? p.x - F.x : 0.0; bool low = p.y <= 0.0; if (low) o = max(o, -p.y); float along = low && -p.y >= max(-p.x, p.x - F.x) ? p.x : p.y; vec3 col = green; if (o < 0.018 || o > ${f3(BORD - 0.02)}) col = gold; else { float t = abs(fract(along / 0.0790) - 0.5) * 2.0, h = (o - 0.018) / ${f3(BORD - 0.038)}; col = h < 0.5 ? (t > h * 2.0 ? ivory * 0.86 : green) : (t > 2.0 - h * 2.0 ? red * 1.5 : green); if (abs(h - 0.5) < 0.09) col = gold; } return vec4(col, on); }`;
const RUG_V = /* glsl */ `attribute float aK; varying vec3 vP; varying float vK; uniform float uTime; void main() { vK = aK; vP = position; vP.z += aK * 0.034 + 0.012 * sin(position.y * 1.9 + 0.6) + 0.010 * sin(position.x * 2.3); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const RUG_F = SUNLIGHT + GOBO + RUG_G + /* glsl */ `varying vec3 vP; varying float vK; uniform float uTime; uniform vec4 uLamp[2];
void main() { vec2 p = vP.xy - vec2(${f3(-FW / 2)}, ${f3(YF)}); const float S = 0.02635; vec2 g = p / S, id = floor(g), f = fract(g) - 0.5; float h = hash21(id + 3.0), h2 = hash21(id + 19.0), lift; f += (vec2(h, h2) - 0.5) * 0.30; vec4 d = design((id + 0.5) * S, lift); if (d.a < 0.5) discard;
  float tall = 0.62 + 0.38 * h, r = length(f) * 1.62; if (vK > 0.001 && vK > tall * (1.0 - r * r) + lift * 0.4) discard;
  float strand = 0.5 + 0.5 * sin(atan(f.y, f.x) * 7.0 + h * 20.0); vec3 c = d.rgb * (0.78 + 0.34 * h2) * (0.86 + 0.24 * strand); vec3 N = normalize(vec3(f * 1.5 + (vec2(h2, h) - 0.5) * 0.5, 0.9)), V = normalize(cameraPosition - vP); float ao = mix(0.26, 1.0, clamp(vK * 1.15, 0.0, 1.0)); float sh = shaded(vP + vec3(0.0, 0.0, 0.03), vec3(0.0, 0.0, 1.0)); vec3 L = daylight(N, sh, ao) * mix(0.62, 1.75, gobo(vP));
  vec3 col = c * L * mix(0.5, 1.0, ao); col += c * vec3(1.0, 0.82, 0.55) * pow(1.0 - max(dot(N, V), 0.0), 2.5) * 0.35 * ao * L; for (int i = 0; i < 2; i++) { vec3 q = uLamp[i].xyz - vP; float R = length(q); col += c * ${"vec3(1.0, 0.72, 0.36)"} * uLamp[i].w * (0.3 + 0.7 * max(dot(N, q / R), 0.0)) * 0.9 / (1.0 + R * R * 2.2) * ao; } col += d.rgb * lift * 0.5;
  gl_FragColor = vec4(ton(col), 1.0); }`;
const WARP_F = SUNLIGHT + GOBO + /* glsl */ `varying vec3 vP; varying float vK; void main() { float s = vP.x / 0.0407, f = fract(s) - 0.5; if (abs(f) > 0.17) discard; float n = sqrt(1.0 - f * f * 30.0); vec3 c = vec3(0.66, 0.55, 0.36) * (0.75 + 0.25 * sin(vP.y * 210.0 + floor(s) * 2.0)); gl_FragColor = vec4(ton(c * daylight(normalize(vec3(f * 4.0, 0.0, n)), shaded(vP + vec3(0.0, 0.0, 0.02), vec3(0.0, 0.0, 1.0)), 0.8) * mix(0.62, 1.75, gobo(vP))), 1.0); }`;

const room3 = (lite: boolean) => {
  const s = new Sculpt(lite), m = s.m, { plaster, wood, brass, zellige } = MAT; s.ground = () => 0;
  // L-7it, l-l3eb d zellige, w l-9a3
  m.use(plaster, 0.2).quad([-7, 0, -0.9], [7, 0, -0.9], [7, 7, -0.9], [-7, 7, -0.9], [[-7, 0], [7, 0], [7, 7], [-7, 7]]); m.use(zellige, 4.2).quad([-7, 0, -0.885], [7, 0, -0.885], [7, 0.98, -0.885], [-7, 0.98, -0.885], [[-7, 0], [7, 0], [7, 0.98], [-7, 0.98]]); m.use(brass).in(0, 0.98, -0.88, 0, () => m.box(14, 0.03, 0.03)); m.use(zellige, 2.7, -1).quad([-7, 0, 9], [7, 0, 9], [7, 0, -0.9], [-7, 0, -0.9], [[-7, -9], [7, -9], [7, 0.9], [-7, 0.9]]);
  // L-khcheb d l-mensej
  const px = 1.27; for (const e of [-1, 1]) { m.use(wood).in(e * px, 0, 0, 0, () => { m.box(0.60, 0.09, 0.80); m.in(0, 0.09, 0, 0, () => m.box(0.15, TOP + 0.10, 0.17)); m.in(0, 0.09, 0.20, 0, () => m.box(0.11, 0.26, 0.24, { taper: 0.4 })); }); m.use(brass).in(e * px, TOP + 0.19, 0, 0, () => { m.box(0.17, 0.03, 0.19); m.in(0, 0.03, 0, 0, () => m.lathe([[0.02, 0], [0.055, 0.05], [0.050, 0.09], [0.012, 0.15], [0.002, 0.19]], 16)); }); for (const y of [0.55, 3.40]) m.use(brass).in(e * px, y, 0, 0, () => m.box(0.165, 0.035, 0.185)); for (const y of [Y0 - 0.06, TOP - 0.06]) { s.tube([[e * (px + 0.06), y, 0], [e * (px + 0.17), y, 0]], 0.075, 0.075, [brass], undefined, 18); s.tube([[e * (px + 0.17), y, 0], [e * (px + 0.20), y, 0]], 0.10, 0.07, [wood], undefined, 14); } }
  s.tube([[-px, TOP - 0.06, 0], [px, TOP - 0.06, 0]], 0.072, 0.072, [wood], undefined, 20); s.tube(Array.from({ length: 2 }, (_, i) => [(-1 + 2 * i) * 1.08, TOP - 0.06, 0] as const), 0.105, 0.105, [40, INK.wheat], undefined, 26); s.tube([[-px, Y0 - 0.06, 0], [px, Y0 - 0.06, 0]], 0.07, 0.07, [wood], undefined, 20); s.tube([[-1.06, Y0 - 0.07, -0.02], [1.06, Y0 - 0.07, -0.02]], 0.155, 0.155, [40, INK.red], undefined, 30);
  // L-9esba d l-khyout + m-chet
  s.tube([[-1.16, YT + 0.21, 0.07], [1.16, YT + 0.21, 0.07]], 0.020, 0.020, [wood], undefined, 12); for (let i = 0; i < (lite ? 22 : 44); i++) { const x = -1.03 + (2.06 * i) / (lite ? 21 : 43); s.tube([[x, YT + 0.21, 0.09], [x, YT + 0.12, 0.03], [x, YT + 0.19, -0.01]], 0.0045, 0.0045, [40, INK.white], undefined, 4); }
  // S-sella d s-souf, l-koret, w l-kersi s-sghir
  const bx = 0.98, bz = 0.86; m.down(bx, 0, bz); m.use(X.trunk).lathe([[0.23, 0], [0.31, 0.13], [0.325, 0.25], [0.335, 0.27], [0.300, 0.265], [0.28, 0.12]], 30); m.up(); ([[0, 0.29, 0, 0.145, INK.red], [0.17, 0.27, 0.07, 0.115, INK.gold], [-0.16, 0.27, 0.05, 0.12, INK.green], [0.05, 0.26, 0.18, 0.105, INK.wheat], [0.05, 0.27, -0.16, 0.12, INK.slate], [0.03, 0.43, 0.06, 0.10, INK.wheat]] as const).forEach(([x, y, z, r, c], i) => s.blob(r, [40, c === INK.gold ? INK.date : c, i % 2], at(bx + x, y, bz + z, { ry: i * 2, rx: i }), { rough: 0.02, seg: 20 }));
  ([[-0.98, 0.10, 0.92, 0.10, INK.red], [-1.18, 0.085, 0.76, 0.085, INK.green], [0.52, 0.075, 1.02, 0.075, INK.wheat]] as const).forEach(([x, y, z, r, c], i) => s.blob(r, [40, c, i % 2], at(x, y, z, { ry: i, rx: 0.6 * i }), { rough: 0.02, seg: 18 })); s.tube([[0.52, 0.01, 1.09], [0.40, 0.008, 1.20], [0.20, 0.008, 1.12], [0.02, 0.008, 1.24], [-0.22, 0.008, 1.16]], 0.007, 0.007, [40, INK.wheat], undefined, 5);
  // Fnar 3la l-9a3
  m.down(-0.62, 0, 0.98); m.use(brass).lathe([[0.10, 0], [0.105, 0.02], [0.075, 0.035], [0.072, 0.05]], 8); m.lathe([[0.090, 0.215], [0.095, 0.23], [0.045, 0.29], [0.015, 0.32]], 8); m.in(0, 0.33, 0, 0, () => m.ball(0.018, 8)); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; m.in(Math.sin(a) * 0.080, 0.045, Math.cos(a) * 0.080, a, () => m.box(0.010, 0.175, 0.010)); } m.use(X.glow, 1.5).lathe([[0.060, 0.05], [0.072, 0.13], [0.062, 0.21]], 8); m.up();
  return s.build();
};

export const makeMensej: StageMake<MensejData> = (env): StagePiece<MensejData> => {
  const T = toolbox(env), scene = new Scene(), cam = new PerspectiveCamera(30, 1, 0.1, 60), DIST = 9.6, lamps = [new Vector4(-0.62, 0.16, 1.02, 1.1), new Vector4(-1.5, 3.2, 1.8, 0.35)];
  const data = new Float32Array(7 * WEEKS * 4), tex = T.keep(new DataTexture(data, 7, WEEKS, RGBAFormat, FloatType)); tex.minFilter = tex.magFilter = NearestFilter;
  const L = { uSunCol: { value: new Vector3(1.95, 1.50, 0.92) }, uSky: { value: new Vector3(0.46, 0.50, 0.40) }, uFloor: { value: new Vector3(0.20, 0.18, 0.12) }, uScale: { value: 1 }, uLamp: { value: lamps } };
  const geo = T.keep(room3(env.lite)), shade = newShade(env.renderer, [], 8); shade.dispose();
  const U = { uTime: T.time, uNight: { value: 0.2 }, uLit: { value: new Array(16).fill(1.2) }, uPlaster: { value: new Vector3(0.060, 0.205, 0.145) }, uPlasterB: { value: new Vector3(0.035, 0.125, 0.088) }, ...L };
  const RW = FW + BORD * 2, rugH = YT - Y0, base = new PlaneGeometry(RW, rugH, 12, 24).translate(0, Y0 + rugH / 2, 0);
  const sun = new Vector3(-0.50, 0.62, 0.74).normalize(), rugGeo = T.keep(base), house = new Mesh<BufferGeometry>(geo), rugLike = new Mesh(rugGeo); const S = newShade(env.renderer, [{ geo, like: house }, { geo: rugGeo, like: rugLike }], env.lite ? 1024 : 2048);
  const mat = T.keep(masonMaterial({ ...U, ...S.uniforms } as never, { fine: !env.lite, lamps: 2, head: HEAD, extra: EXTRA + YARN, post: POST })); house.material = mat; house.frustumCulled = false; scene.add(house);
  const ru = { ...L, ...S.uniforms, uCells: { value: tex }, uRow: { value: 0 }, uPick: { value: 0 }, uPulse: { value: 1 } };
  const N = env.lite ? 9 : 16, g = T.keep(new InstancedBufferGeometry()); g.setAttribute("position", rugGeo.attributes.position); g.setIndex(rugGeo.index); g.setAttribute("aK", new InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => i / (N - 1))), 1)); g.instanceCount = N; const rug = new Mesh(g, T.mat(RUG_F, ru, { vert: RUG_V, ...T.two })); rug.frustumCulled = false; scene.add(rug);
  const wg = T.keep(new PlaneGeometry(RW - 0.03, TOP - Y0 - 0.08, 1, 1).translate(0, (TOP - 0.08 + Y0) / 2, -0.035)); wg.setAttribute("aK", new BufferAttribute(new Float32Array(4), 1)); const warp = new Mesh(wg, T.mat(WARP_F, { ...L, ...S.uniforms }, { vert: "varying vec3 vP; varying float vK; void main() { vP = position; vK = 0.0; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }", ...T.two })); warp.frustumCulled = false; scene.add(warp);
  // N-nezg: kay-dour bin l-khyout
  const sh = new Sculpt(env.lite); sh.sheet(12, 14, (u, v) => { const a = u * Math.PI * 2, r = 0.034 * Math.pow(Math.sin(Math.PI * (0.02 + 0.96 * v)), 0.6); return [(v - 0.5) * 0.36, Math.sin(a) * r, Math.cos(a) * r]; }, [MAT.wood], { close: true, scale: [0.1, 0.3] }); sh.sheet(10, 8, (u, v) => { const a = u * Math.PI * 2; return [(v - 0.5) * 0.15, Math.sin(a) * 0.037, Math.cos(a) * 0.037]; }, [40, INK.wheat], { close: true, scale: [0.3, 0.4] }); const shuttle = new Mesh(T.keep(sh.build()), mat); shuttle.frustumCulled = false; scene.add(shuttle);
  const veil = T.keep(makeVeil(0.12)); scene.add(veil.mesh);

  let D: MensejData | null = null, W = 1, H = 1, yaw = 0, row = 0, was = -1, wave = 9, first = true; const now = new Float32Array(7 * WEEKS), from = new Float32Array(7 * WEEKS), o = new Vector3(), q = new Vector3();
  const slot = (i: number) => { const w = Math.floor(i / 7), d = i % 7; return w * 7 + (D?.rtl ? 6 - d : d); };
  const lay = () => { const top = D?.top ?? 0, room = Math.max(200, H - top - (D?.bottom ?? 0)), side = !!D?.side, tall = side ? 4.35 : 3.62, px = Math.min(room / tall, (W * (side ? 0.52 : 1)) / (side ? 3.3 : 2.96), 330), t = H / px / 2 / DIST, cy = top + room * (side ? 0.5 : 0.555), cx = side ? W * (D!.rtl ? 0.29 : 0.71) : W / 2; cam.fov = (Math.atan(t) * 360) / Math.PI; cam.aspect = W / H; cam.setViewOffset(W, H, Math.round(W / 2 - cx), Math.round(H / 2 - cy), W, H); cam.updateProjectionMatrix(); };
  return {
    scene, cam,
    set: (d) => { D = d; if (d.weave !== was) { was = d.weave; from.set(now); wave = first ? 9 : 0; if (first) row = 0; } if (first) { first = false; d.cells.forEach((v, i) => { now[slot(i)] = from[slot(i)] = Math.max(0, v) / 4; }); } lay(); env.wake(3); },
    size: (w, h) => { W = w; H = h; lay(); },
    pick: (x, y) => { if (!D) return null; o.copy(cam.position); q.set(x, y, 0.5).unproject(cam).sub(o); const t = (0.03 - o.z) / q.z, c = Math.floor((o.x + q.x * t + FW / 2) / CW), r = Math.floor((o.y + q.y * t - YF) / CH); if (c < 0 || c > 6 || r < 0 || r >= WEEKS) return null; const i = r * 7 + (D.rtl ? 6 - c : c); return (D.cells[i] ?? -1) >= 0 ? ["3o9da", i] : null; },
    frame: (dt, t, hand) => {
      if (!D) return false; T.time.value = t; let moving = false; S.cast(sun, o.set(0, 1.75, 0), 2.9, 1);
      if (row < 1) { row = Math.min(1, row + dt / 1.5); moving = true; } if (wave < 3) { wave += dt; moving = true; } ru.uRow.value = ease(row) * (FH + 0.01);
      for (let i = 0; i < 7 * WEEKS; i++) { const s = slot(i), v = D.cells[i] ?? -1, r = Math.floor(i / 7), k = clamp((wave - r * 0.075) / 0.35), g_ = mix(from[s], Math.max(0, v) / 4, k); now[s] = g_; data[s * 4] = g_; data[s * 4 + 1] = v < 0 ? 0 : 1; data[s * 4 + 2] = i === D.at ? 1 : 0; } tex.needsUpdate = true; ru.uPulse.value = 0.55 + 0.25 * Math.sin(t * 2.2);
      const busy = wave < 1.7 ? wave / 1.7 : row < 1 ? row : 1, line = busy < 1 ? YF + ease(busy) * FH : YT; shuttle.position.set(busy < 1 ? Math.sin(busy * 34) * 0.92 : (D.rtl ? -1 : 1) * 0.62, line + (busy < 1 ? 0.05 : 0.055), busy < 1 ? 0.11 : 0.055); shuttle.rotation.z = busy < 1 ? 0 : (D.rtl ? -1 : 1) * 0.07;
      const g_ = hand.down ? clamp(hand.pull / Math.max(200, W * 0.6), -1, 1) * 0.55 : 0; if (Math.abs(yaw - g_) > 0.001) { yaw = damp(yaw, g_, hand.down ? 12 : 3.2, dt); moving = true; }
      const a = -yaw + (D.rtl ? 0.10 : -0.10) - hand.lookX * 0.06 + 0.03 * Math.sin(t * 0.25), e = 0.10 + hand.lookY * 0.03; cam.position.set(Math.sin(a) * Math.cos(e) * DIST, CY + Math.sin(e) * DIST, Math.cos(a) * Math.cos(e) * DIST); cam.lookAt(0, CY, 0); return moving;
    },
    restore: () => { tex.needsUpdate = true; S.stale(); },
    dispose: () => { S.dispose(); T.empty(); },
  };
};
