// "7erf l-mushaf" (reader): l-wra9 d l-mushaf mchouf mn l-7afa d dheb, f kersi d l-khcheb l-mn9och (mn Blender). Jerr b sba3: l-wra9 kay-t-9elleb t7t yeddek w l-ktab kay-t-7el f s-sef7a li wselti liha.
//  - Kol wer9a = instance; l-7enya f l-vertex shader (0 khdma d l-CPU). N-n9ich mderob 3la 7afet l-wra9: kay-t-ferre9 mli l-ktab kay-t-7el, b7al l-kotob l-9dam.
//  - 30 lsan d l-ajza2 (jeld w n7as), w chrit 7rir f l-3lama dyalek. S-sef7a 1 3la l-imin (b7al l-mushaf). L-lon d dheb = dakchi li fat.
import { BoxGeometry, DirectionalLight, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Material, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Scene, ShaderMaterial, Vector2, Vector3 } from "three";
import { sheet, star8 } from "./khcheb";
import { TILE, brassOf, forget, geoOf, litKit, model, photo, room, settle, texOf, woodOf } from "./dow";
import { Spring, clamp, damp, fontsReady, spring } from "./kit";
import type { TableHand, TableMake, TablePiece } from "./tawla";

export interface HarfData { page: number; /** sef7at l-3lama (0 = walo) */ mark: number; juz: number; /** awel sef7a d kol joz2 */ starts: number[] }
const LAST = 604, H = 1, D = 0.62, MAX = 302, PW = 0.5, VH = 2.2;
/** 7enya: l-wra9 9dam l-blassa l-me7loula kay-mil l barra, w kay-n9es m3a l-bo3d (w >= H * open -> l-wra9 3emmro ma kay-t9ate3) */
const BEND = /* glsl */ `uniform float uL, uFocus, uOpen, uFlut, uT; const float WID = 0.98;
float lean(float x) { float s = x - uFocus, e = exp(-abs(s) / WID); return sign(s) * uOpen * e * clamp((uL * 0.5 - uFocus * sign(s)) / 1.5, 0.0, 1.0) * clamp((uL * 0.5 - x * sign(s)) / 0.8, 0.0, 1.0) + uFlut * e * sin(s * 9.0 - uT * 16.0) * 0.12; }
vec3 bend(vec3 p, float x) { float a = lean(x) * (0.35 + 0.65 * p.y); return vec3(x + p.x * cos(a) + sin(a) * p.y, cos(a) * p.y - p.x * sin(a), p.z); }`;

const LIGHT = /* glsl */ `vec3 dow(vec3 k) { return k.r * k.r * 2.6 * vec3(1.0, 0.845, 0.68) * 0.86; }`;
/** N-n9ich 3la 7afet l-wra9: R = khett mderob, G = mina khedra */
const TOOL = 512, tooling = (c: CanvasRenderingContext2D) => {
  const S = TOOL, R = "#f00", G = "#0f0", star = (x: number, y: number, r: number, col: string, l = 0, k = 0.765, t = 0) => { star8(c, x, y, r, k, t); if (l) { c.lineWidth = l; c.strokeStyle = col; c.stroke(); } else { c.fillStyle = col; c.fill(); } };
  for (const [x, y] of [[S / 2, S / 2], [0, S / 2], [S, S / 2]]) { star(x, y, 150, G); star(x, y, 150, R, 9); star(x, y, 116, "#000"); star(x, y, 116, R, 5, 0.765, Math.PI / 8); star(x, y, 74, G); star(x, y, 74, R, 6); star(x, y, 30, "#000"); star(x, y, 30, R, 5); }
  for (const x of [S / 4, (3 * S) / 4]) for (const q of [-1, 1]) { const y = S / 2 + q * 118; c.fillStyle = G; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-20, -20, 40, 40); c.lineWidth = 6; c.strokeStyle = R; c.strokeRect(-20, -20, 40, 40); c.restore(); c.fillStyle = R; c.beginPath(); c.arc(x, S / 2, 9, 0, 7); c.fill(); }
  for (const q of [-1, 1]) { const y = S / 2 + q * 196; c.fillStyle = R; c.fillRect(0, y - 4, S, 8); c.fillRect(0, y + q * 38 - 3, S, 6); for (let i = 0; i < 16; i++) { c.beginPath(); c.arc((i + 0.5) * (S / 16), y + q * 19, 6.5, 0, 7); c.fill(); } }
};

export const makeHarf: TableMake<HarfData> = async ({ renderer, wake, emit }) => {
  const [pics, glb] = await Promise.all([Promise.all(["khcheb.webp", "khcheb-n.webp", "bit.webp"].map(photo)), model("kersi.glb"), fontsReady([['700 40px "Amiri"', "٠١٢٣٤٥٦٧٨٩"]])]);
  const scene = new Scene(), cam = new PerspectiveCamera(13, 1, 1, 60), bin: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; }, root = new Group(); scene.add(root); renderer.toneMappingExposure = 0.80; renderer.shadowMap.enabled = false;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), tex = texOf(keep, aniso); room(renderer, scene, pics[2], keep); const key = new DirectionalLight(0xffdcae, 1.5); key.position.set(-3.0, 4.2, 5.6); scene.add(key);
  const u = { uL: { value: 8 }, uFocus: { value: 0 }, uOpen: { value: 0 }, uFlut: { value: 0 }, uT: { value: 0 }, uN: { value: MAX }, uThin: { value: 0.02 }, uCur: { value: 0 } }, eye = new Matrix4();
  const none = keep(sheet(4, 4, () => undefined)), lit = litKit({ uniforms: {}, light: LIGHT, baked: none, keep, direct: "*= o * 0.85" }), geo = geoOf(glb, keep), part = (n: string) => { const { g, m } = geo(n); settle(g, m); return g; };

  // ---- L-wra9
  const page = keep(sheet(384, 384, (c) => { c.fillStyle = "#f3e7c8"; c.fillRect(0, 0, 384, 384); const box = (d: number, l: number, col: string) => { c.lineWidth = l; c.strokeStyle = col; c.strokeRect(d, d, 384 - 2 * d, 384 - 2 * d); }; box(24, 14, "#17644a"); box(24, 3, "#e0b252"); box(38, 4, "#c4933a"); box(46, 1.5, "#7a2f16"); for (const x of [24, 360]) for (const y of [24, 360]) { c.fillStyle = "#c4933a"; star8(c, x, y, 18); c.fill(); c.fillStyle = "#17644a"; star8(c, x, y, 9); c.fill(); } c.fillStyle = "rgba(48, 32, 12, 0.55)"; for (let i = 0; i < 11; i++) c.fillRect(66, 70 + i * 23, 252, 6); }, { aniso })), tools = keep(sheet(TOOL, TOOL, tooling, { duo: true, aniso, repeat: [1, 1] }));
  const leaves = new InstancedMesh(keep(new BoxGeometry(1, H, D, 1, 10, 1).translate(0, H / 2, 0)), lit(new MeshStandardMaterial({ metalness: 0 }), "flat", {
    uniforms: { ...u, uPage: { value: page }, uTool: { value: tools } },
    head: `${BEND} uniform float uN, uThin, uCur; uniform sampler2D uPage, uTool; varying vec3 vFn; varying vec2 vPg; varying float vX, vY, vId; float r_, edge_, read_, tool_; float h1(float x) { return fract(sin(x * 91.7) * 4375.5); }`,
    vert: `float x_ = uL * (0.5 - (float(gl_InstanceID) + 0.5) / uN), a_ = lean(x_) * (0.35 + 0.65 * position.y); vId = float(gl_InstanceID); vX = x_ + position.x * uThin; vY = position.y; vPg = uv; vFn = normal; transformed = bend(vec3(position.x * uThin, position.y, position.z), x_); vNormal = normalize(normalMatrix * vec3(normal.x * cos(a_) + normal.y * sin(a_), normal.y * cos(a_) - normal.x * sin(a_), normal.z));`,
    read: "vec3(0.0, 0.0, 0.5)",
    body: /* glsl */ `r_ = h1(floor(vId)); edge_ = abs(vFn.x) > 0.5 ? 0.0 : 1.0; read_ = step(uCur - 0.0001, vX); float s_ = vX - uFocus, near_ = exp(-abs(s_) * 5.0), side_ = smoothstep(0.0, 0.34, uL * 0.5 - abs(vX)); tool_ = 0.0;
  if (edge_ < 0.5) { diffuseColor.rgb = texture2D(uPage, vPg).rgb; bake_.r = 0.16 + 0.44 * smoothstep(0.0, 0.95, vY) * smoothstep(0.0, 0.45, uOpen); }
  else { bool top_ = vFn.y > 0.5; vec2 t_ = top_ ? vec2(0.0) : texture2D(uTool, vec2(vX * 1.02, (vY - 0.02) * 0.98)).rg; tool_ = t_.r; float gap_ = smoothstep(0.0, 0.32, 0.5 - abs(vPg.x - 0.5));
    vec3 gilt = mix(vec3(0.56, 0.315, 0.085), vec3(0.80, 0.50, 0.17), r_), raw = mix(vec3(0.235, 0.135, 0.052), vec3(0.375, 0.235, 0.105), r_); vec3 c = mix(raw, gilt, read_); c = mix(c, mix(vec3(0.030, 0.062, 0.036), vec3(0.004, 0.115, 0.062), read_), t_.g * 0.88); c = mix(c, mix(vec3(0.52, 0.32, 0.12), vec3(0.98, 0.66, 0.25), read_), t_.r); c *= 0.62 + 0.38 * gap_; diffuseColor.rgb = c;
    bake_.r = top_ ? 0.60 : (0.30 + 0.27 * smoothstep(0.06, 0.42, vY)) * (0.72 + 0.28 * side_); totalEmissiveRadiance += vec3(1.0, 0.62, 0.22) * near_ * (top_ ? 0.10 : 0.07 * vY); }`,
    metal: "edge_ * mix(0.45, 0.90, read_)", rough: "edge_ > 0.5 ? mix(0.50, 0.27 + 0.14 * r_, read_) - 0.06 * tool_ : 0.80",
    normal: `if (edge_ > 0.5) normal = normalize(normal + vec3((r_ - 0.5) * 0.34, (h1(vId + 7.0) - 0.5) * 0.16, 0.0) + vec3(texture2D(uTool, vec2((vX - 0.004) * 1.02, (vY - 0.02) * 0.98)).r - texture2D(uTool, vec2((vX + 0.004) * 1.02, (vY - 0.02) * 0.98)).r, texture2D(uTool, vec2(vX * 1.02, (vY - 0.024) * 0.98)).r - texture2D(uTool, vec2(vX * 1.02, (vY - 0.016) * 0.98)).r, 0.0) * 0.35);`,
  }), MAX); leaves.frustumCulled = false; for (let i = 0; i < MAX; i++) leaves.setMatrixAt(i, eye); root.add(leaves);

  // ---- L-kersi: 3aredda (lou7at metkerrin) w jouj jnab
  const wood = woodOf(lit, tex(pics[0], { srgb: true, tile: TILE }), tex(pics[1], { tile: TILE }))("vert"), brass = brassOf(lit), rows = (["hwood", "hbrass"] as const).map((n, i) => { const o = keep(new InstancedMesh(part(n), i ? brass : wood, 24)); o.frustumCulled = false; root.add(o); return o; });
  const ends = (["l", "r"] as const).map((k, i) => { const g = new Group(), add = (n: string, m: Material) => g.add(new Mesh(part(n), m)); add(`hcheek${k}`, wood); add(`hcbrass${k}`, brass); root.add(g); return { g, s: i ? 1 : -1 }; });
  const ground = new Mesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), keep(new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 vUv; void main() { vec2 q = abs(vUv); float a = smoothstep(1.0, 0.80, q.x) * smoothstep(1.0, 0.45, q.y); gl_FragColor = vec4(0.0, 0.0, 0.0, a * 0.55); }" }))); ground.position.y = -0.302; ground.renderOrder = -2; root.add(ground);

  // ---- L-ajza2: lsan d l-jeld b 7afa d n-n7as
  const CELL = 96, nums = keep(sheet(CELL * 6, CELL * 5, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, CELL * 6, CELL * 5); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = '700 62px "Amiri", serif'; for (let i = 0; i < 30; i++) c.fillText(String(i + 1).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]), (i % 6) * CELL + CELL / 2, Math.floor(i / 6) * CELL + CELL * 0.54); }, { mask: true, aniso }));
  const tabG = part("htab"), at = new InstancedBufferAttribute(new Float32Array(30 * 3), 3), tabs = keep(new InstancedMesh(tabG, lit(new MeshStandardMaterial(), "vert", {
    uniforms: { ...u, uNums: { value: nums } }, head: `${BEND} uniform sampler2D uNums; attribute vec3 aTab; varying vec2 vQ, vCell; varying float vOn, vNum, vRim; float n_;`,
    vert: `float x_ = aTab.x, i_ = float(gl_InstanceID), a_ = lean(x_); vRim = aBake.a; vOn = floor(aTab.z); vNum = fract(aTab.z) * 2.0; vQ = vec2(position.x + 0.5, position.y); vCell = vec2(mod(i_, 6.0), 4.0 - floor(i_ / 6.0)); transformed = bend(vec3(0.0, ${H.toFixed(1)}, 0.0), x_) + vec3(position.x * aTab.y + sin(a_) * position.y * 0.23, position.y * 0.23 * cos(a_), ${(D / 2 - 0.045).toFixed(3)} + position.z + 0.016 * vNum + 0.012 * step(1.5, vOn));`,
    body: "n_ = vRim > 0.5 ? 0.0 : vNum * texture2D(uNums, (vCell + vec2(vQ.x, clamp(vQ.y * 0.98 + 0.02, 0.0, 1.0))) / vec2(6.0, 5.0)).r; vec3 f_ = vOn > 1.5 ? vec3(0.90, 0.56, 0.16) : vOn > 0.5 ? vec3(0.010, 0.135, 0.075) : vec3(0.050, 0.075, 0.055); diffuseColor.rgb = vRim > 0.5 ? vec3(0.62, 0.36, 0.11) : mix(f_, vOn > 1.5 ? vec3(0.045, 0.018, 0.004) : vec3(0.92, 0.74, 0.42), n_); bake_.r = 0.66;",
    metal: "vRim > 0.5 ? 1.0 : vOn > 1.5 ? 0.75 * (1.0 - n_) : 0.0", rough: "vRim > 0.5 ? 0.24 : 0.38",
  }), 30)); tabG.setAttribute("aTab", at); tabs.frustumCulled = false; for (let i = 0; i < 30; i++) tabs.setMatrixAt(i, eye); root.add(tabs);

  // ---- Chrit l-3lama: 7rir nazel mn bin l-wra9, b chorraba
  const END = D / 2 + 0.05, uX = { value: 0 }, ribbon = new Mesh(keep(new PlaneGeometry(1, 1, 2, 26)), lit(new MeshStandardMaterial({ side: DoubleSide }), "flat", {
    uniforms: { ...u, uX }, head: `${BEND} uniform float uX; varying vec2 vR;`,
    vert: `vR = uv; vec3 b_ = bend(vec3(0.0, 1.0, 0.0), uX); float k_ = 1.0 - uv.y; transformed = k_ < 0.28 ? vec3(b_.x, b_.y + 0.012, mix(-0.10, ${END.toFixed(3)}, k_ / 0.28)) : vec3(mix(b_.x, uX, (k_ - 0.28) * 1.1), b_.y - (k_ - 0.28) * 0.90, ${END.toFixed(3)} + 0.012 * sin(k_ * 9.0)); transformed.x += position.x * 0.092 * (1.0 - 0.55 * smoothstep(0.93, 1.0, k_)); vNormal = normalize(normalMatrix * vec3(0.0, k_ < 0.28 ? 1.0 : 0.12 + 0.35 * cos(k_ * 9.0), k_ < 0.28 ? 0.15 : 1.0));`,
    body: "float e_ = step(0.36, abs(vR.x - 0.5)), w_ = 0.5 + 0.5 * sin(vR.y * 520.0); diffuseColor.rgb = mix(vec3(0.006, 0.150, 0.078) * (0.86 + 0.28 * w_), vec3(0.80, 0.50, 0.16), e_); bake_.r = 0.62;", rough: "mix(0.42, 0.30, e_)", metal: "e_ * 0.8",
  })); ribbon.frustumCulled = false; root.add(ribbon);
  const tass = new Mesh(part("htass"), lit(new MeshStandardMaterial(), "vert", { head: "varying float vTone;", vert: "vTone = aBake.a;", body: "diffuseColor.rgb = vTone > 0.5 ? vec3(0.62, 0.36, 0.11) : vec3(0.005, 0.135, 0.068) * (1.0 + 0.8 * max(wear_, 0.0)); bake_.r = max(bake_.r, 0.42);", metal: "step(0.5, vTone)", rough: "mix(0.55, 0.24, step(0.5, vTone))" })); root.add(tass);
  /** Nefs `lean` d sh-shader, l tarf l-chrit */
  const hang = () => { const x = uX.value, f0 = u.uFocus.value, s = x - f0, e = Math.exp(-Math.abs(s) / 0.98), a = Math.sign(s) * u.uOpen.value * e * clamp((L * 0.5 - f0 * Math.sign(s)) / 1.5) * clamp((L * 0.5 - x * Math.sign(s)) / 0.8) + u.uFlut.value * e * Math.sin(s * 9 - u.uT.value * 16) * 0.12, bx = x + Math.sin(a), by = Math.cos(a); tass.position.set(bx + (x - bx) * 0.792, by - 0.648 - 0.006, END + 0.012 * Math.sin(9)); tass.visible = ribbon.visible; };

  let data: HarfData | null = null, w = 1, L = 8, seen = 0, live = 0, follow = false, was = "", num5 = false; const f: Spring = { x: 0, v: 0 }, ray = new Raycaster(), V2 = new Vector2(), P = new Vector3(), front = new Plane(new Vector3(0, 0, 1), -D / 2);
  const xOf = (p: number) => L * (0.5 - (p - 1) / (LAST - 1)), pageAt = (x: number, y: number) => { ray.setFromCamera(V2.set(x, y), cam); return ray.ray.intersectPlane(front, P) ? clamp(Math.round(1 + (0.5 - P.x / L) * (LAST - 1)), 1, LAST) : 0; };
  const label = () => { if (!data) return; const step = L / 30; num5 = step * w < 17; data.starts.forEach((p, i) => { const big = !num5 || (i + 1) % 5 === 0 || i === 0, on = i + 1 === data!.juz ? 2 : i + 1 < data!.juz ? 1 : 0; const tw = num5 ? (big ? step * 1.7 : step * 0.62) : Math.min(0.27, step * 0.86); at.setXYZ(i, clamp(xOf(p), (tw - L) / 2, (L - tw) / 2), tw, on + (big ? 0.5 : 0)); }); at.needsUpdate = true; ribbon.visible = data.mark > 0; uX.value = xOf(data.mark || 1); u.uCur.value = xOf(data.page); };
  const frame = (dt: number, t: number, hand: TableHand): boolean => {
    seen += dt; const mouse = hand.at && !hand.down, on = !!hand.at && (mouse || follow || Math.abs(hand.pull) > 4); if (hand.down && Math.abs(hand.pull) > 4) follow = true; if (!hand.down) follow = false;
    if (on && hand.at) { const p = pageAt(...hand.at); if (p && p !== live) { live = p; emit("page", p); } } else if (live) { live = 0; emit("page", 0); }
    const goal = xOf(live || data?.page || 1); let busy = spring(f, goal, live ? 240 : 70, live ? 27 : 14, dt);
    u.uFocus.value = f.x; const open = seen < 0.25 ? 0 : live ? 0.86 : 0.46, o = damp(u.uOpen.value, open, 6, dt); u.uOpen.value = o; const fl = damp(u.uFlut.value, Math.min(1, Math.abs(f.v) * 0.32), 9, dt); u.uFlut.value = fl < 0.004 ? 0 : fl; u.uT.value = t; if (Math.abs(o - open) > 0.003 || u.uFlut.value > 0) busy = true;
    hang(); root.rotation.y = hand.lookX * 0.022; root.rotation.x = -hand.lookY * 0.03; return busy;
  };
  const piece: TablePiece<HarfData> = {
    scene, cam, frame, pick: (x, y) => { const p = pageAt(x, y); return p ? ["page", p] : null; },
    set: (d) => { const first = !data; data = d; label(); const k = `${d.page}`; if (first) { f.x = xOf(d.page); } if (k !== was) { was = k; wake(0.3); } },
    size: (pw, ph) => {
      const dist = VH / 2 / Math.tan((cam.fov * Math.PI) / 360), el = 0.44, my = 0.47; cam.aspect = pw / ph; w = ph / VH; L = Math.max(2, VH * cam.aspect * 0.955 - 0.36); u.uL.value = L; const n = Math.round(clamp(L / 0.034, 90, MAX)); u.uN.value = n; leaves.count = n; u.uThin.value = (L / n) * 1.04;
      cam.position.set(0, my + Math.sin(el) * dist, Math.cos(el) * dist); cam.lookAt(0, my, 0); cam.updateProjectionMatrix();
      const q = clamp(Math.round(L / PW), 1, 24), sx = L / (q * PW), M = new Matrix4(); for (const o of rows) { o.count = q; for (let i = 0; i < q; i++) o.setMatrixAt(i, M.makeScale(sx, 1, 1).setPosition((i + 0.5) * PW * sx - L / 2, 0, 0)); o.instanceMatrix.needsUpdate = true; } for (const { g, s } of ends) g.position.x = s * (L / 2 + 0.055); ground.scale.set(L + 0.7, 1, 1.7);
      if (data) { label(); f.x = xOf(data.page); f.v = 0; }
    },
    settled: () => forget(pics), dispose: () => { leaves.dispose(); bin.forEach((x) => x.dispose()); },
  };
  return piece;
};
