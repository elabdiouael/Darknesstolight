// "L-qoubba" (page Khatma): vitrina b 6 d l-wjouh li kat-dour, f kol wejh khatma: mus7af wa9ef 3la kersi mn9ouch, smiytha f l-lou7a l-fo9aniya w l-mi'awiya f n-n7as.
//  - L-model w d-dow mn Blender (tools/khizana): wejh wa7ed m-3awed 6 d l-merrat, w l-qoubba kat-dour t7t d-daw d l-bit.
//  - Lwan l-jeld = template d l-khatma, w d-dhab d l-ghlaf kay-dwi 9ed ma t9ra (mn t7t l fo9).
//  - Jerr -> kat-dour w kat-wqef 3la wejh. Lamsa f l-wejh l-9eddami -> l-mus7af kay-khrej w kat-t7ell l-khatma. Lamsa f wejh akhor -> kay-ji l l-9eddam. Wejh khawi = khatma jdida.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, DirectionalLight, DoubleSide, Euler, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor,
  PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, Scene, ShaderMaterial, Texture, Vector2, Vector3,
} from "three";
import type { TemplateId } from "@/lib/templates";
import { EMBOSS, NORMAL, TILE, brassOf, forget, geoOf, litKit, model, photo, room, texOf, velvetOf, woodOf } from "./dow";
import { C2D, sheet, star8 } from "./khcheb";
import { Spring, clamp, damp, ease, fontsReady, mix, spring } from "./kit";
import type { TableHand, TableMake, TablePiece } from "./tawla";

export interface QoubbaItem { id: number; title: string; pct: number; label: string; tpl: TemplateId; done: boolean }
export interface QoubbaData { items: QoubbaItem[]; /** l-wejh l-9eddami: index f items; >= items.length = wejh khawi */ front: number; /** ktaba d l-wejh l-khawi */ add: string; rtl: boolean; /** id li kay-t7ell (0 = walo) */ opening: number; /** id li kay-tmse7 */ leaving: number }

// Nefs l-9yasat d l-model (tools/khizana/modelq.py)
const N = 6, A = 1.06, HW = A * Math.tan(Math.PI / 6), STEP = Math.PI / 3, FLOOR = -0.61, TOP = 3.76, BAND = 1.93, BOOK = { s: [0.165 / 0.31, 1.06, 1], lean: (7 * Math.PI) / 180, at: [0, 0.186, 0.955] } as const;
/** Lwan l-jeld (linear) */
const HIDE: Record<TemplateId, [number, number, number]> = { fajr: [0.0050, 0.088, 0.046], ramadan: [0.006, 0.026, 0.074], usra: [0.115, 0.030, 0.012], sakina: [0.050, 0.105, 0.082] };
const BLANK: [number, number, number] = [0.105, 0.070, 0.036], ORDER: TemplateId[] = ["fajr", "ramadan", "usra", "sakina"];
const CELL = 640, TALL = 960, SPINE = 320, SHEET = CELL * 5 + SPINE;

/** D-dhab d 5 d l-ghlafat (4 templates + khawi) w dher: abyed = dhab. L-ghlaf kay-tchaf m-9loub, dakchi 3lach kan-rsemo m-9loub */
const covers = (aniso: number, k: number) => sheet(SHEET * k, TALL * k, (c) => {
  c.scale(k, k); c.fillStyle = "#000"; c.fillRect(0, 0, SHEET, TALL); c.strokeStyle = c.fillStyle = "#fff"; const w = CELL, h = TALL, star = (x: number, y: number, r: number, l: number, q = 0.765, a = 0) => { star8(c, x, y, r, q, a); if (l) { c.lineWidth = l; c.stroke(); } else c.fill(); };
  for (let i = 0; i < 5; i++) {
    c.save(); c.beginPath(); c.rect(i * w, 0, w, h); c.clip(); c.translate((i + 1) * w, 0); c.scale(-1, 1); const box = (d: number, l: number) => { c.lineWidth = l; c.strokeRect(d, d, w - 2 * d, h - 2 * d); }, X = w / 2, Y = h / 2;
    box(24, 8); box(40, 2.5); box(84, 2.5); box(96, 5);
    if (i === 4) { star(X, Y, 118, 6); star(X, Y, 98, 2.5, 0.765, Math.PI / 8); c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.moveTo(X - 38, Y); c.lineTo(X + 38, Y); c.moveTo(X, Y - 38); c.lineTo(X, Y + 38); c.stroke(); c.restore(); continue; }
    for (let j = 0; j < 40; j++) for (const s of [0, 1]) { const t = (j + 0.5) / 40; for (const [x, y] of [[mix(62, w - 62, t), s ? h - 62 : 62], [s ? w - 62 : 62, mix(62, h - 62, t)]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } }
    c.save(); c.beginPath(); c.rect(99, 99, w - 198, h - 198); c.clip();
    for (const x of [99, w - 99]) for (const y of [99, h - 99]) { const rs: [number, number][] = i === 1 ? [[150, 5], [132, 2.5], [64, 4], [26, 0]] : i === 2 ? [[168, 5], [120, 3], [104, 2.5], [40, 0]] : i === 3 ? [[126, 5], [112, 2.5], [92, 2.5], [40, 4], [16, 0]] : [[140, 5], [122, 2.5], [70, 4], [30, 0]]; for (const [r, l] of rs) star(x, y, r, l, i === 1 ? 0.82 : 0.765, i === 3 ? Math.PI / 8 : 0); }
    c.restore();
    if (i === 0) { for (const [r, l, q, a] of [[186, 6, 0.86, 0], [168, 2.5, 0.86, 0], [132, 5, 0.765, 0], [114, 2.5, 0.765, Math.PI / 8], [76, 5, 0.765, 0], [38, 0, 0.765, 0]]) star(X, Y, r, l, q, a); }
    if (i === 1) { star(X, Y, 186, 6, 0.9); star(X, Y, 170, 2.5, 0.9); for (let j = 0; j < 16; j++) { const a = (j / 16) * Math.PI * 2; star(X + Math.cos(a) * 138, Y + Math.sin(a) * 138, 12, 0); } c.beginPath(); c.arc(X, Y, 96, 0.9, Math.PI * 2 - 0.9); c.arc(X + 42, Y, 76, Math.PI * 2 - 1.12, 1.12, true); c.closePath(); c.fill(); star(X + 52, Y, 30, 0); }
    if (i === 2) { for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; c.save(); c.translate(X, Y); c.rotate(a); c.lineWidth = 5; c.beginPath(); c.moveTo(0, -52); c.quadraticCurveTo(64, -118, 0, -190); c.quadraticCurveTo(-64, -118, 0, -52); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -78); c.quadraticCurveTo(34, -120, 0, -164); c.quadraticCurveTo(-34, -120, 0, -78); c.stroke(); c.restore(); } star(X, Y, 50, 5); star(X, Y, 28, 0); }
    if (i === 3) { for (const r of [184, 168]) { c.lineWidth = r === 184 ? 6 : 2.5; c.beginPath(); for (let j = 0; j <= 120; j++) { const a = (j / 120) * Math.PI * 2, q = r * (0.90 + 0.10 * Math.abs(Math.cos(a * 6))); c.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } c.closePath(); c.stroke(); } for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2; c.lineWidth = 3; c.beginPath(); c.arc(X + Math.cos(a) * 66, Y + Math.sin(a) * 66, 66, 0, 7); c.stroke(); } star(X, Y, 34, 0); }
    for (const s of [-1, 1]) { const y = Y + s * 272; star(X, y, 40, 4); star(X, y, 20, 0); c.lineWidth = 3; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(X + e * 58, y); c.bezierCurveTo(X + e * 100, y - 34, X + e * 128, y + 34, X + e * 160, y); c.stroke(); c.beginPath(); c.arc(X + e * 168, y, 6, 0, 7); c.fill(); } }
    c.restore();
  }
  const x = CELL * 5, m = x + SPINE / 2, at = (v: number) => h * (1 - v), rule = (v: number, l: number) => { c.lineWidth = l; c.beginPath(); c.moveTo(x, at(v)); c.lineTo(x + SPINE, at(v)); c.stroke(); };
  for (const b of [0.13, 0.32, 0.51, 0.70, 0.89]) for (const s of [-1, 1]) { rule(b + s * 0.030, 6); rule(b + s * 0.038, 2.5); } rule(0.030, 9); rule(0.970, 9); for (const v of [0.225, 0.415, 0.605, 0.795]) { star(m, at(v), 66, 6); star(m, at(v), 46, 3, 0.765, Math.PI / 8); star(m, at(v), 19, 0); }
}, { mask: true, aniso });

const ARABIC = /[\u0600-\u06ff]/, BW = 1280, BH = 296, PH = 128, PW = 440;
/** Lou7a d wejh wa7ed: s-smiya (fo9) w l-mi'awiya (te7t) */
const writePlate = (c: C2D, title: string, label: string, blank: boolean) => {
  c.fillStyle = "#000"; c.fillRect(0, 0, BW, BH + PH); c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 6; c.strokeRect(16, 16, BW - 32, BH - 32); c.lineWidth = 2.5; c.strokeRect(30, 30, BW - 60, BH - 60);
  for (const x of [104, BW - 104]) { c.lineWidth = 6; star8(c, x, BH / 2, 46); c.stroke(); star8(c, x, BH / 2, 19); c.fill(); }
  const font = (s: string, px: number) => `700 ${px}px ${ARABIC.test(s) ? '"Amiri", serif' : '"Amiri", Georgia, serif'}`, max = BW - 2 * 176, fits = (s: string, px: number) => { c.font = font(s, px); return c.measureText(s).width <= max; };
  c.textAlign = "center"; c.textBaseline = "alphabetic"; c.direction = ARABIC.test(title) ? "rtl" : "ltr"; const one = (s: string, from: number, to: number) => { let px = from; while (px > to && !fits(s, px)) px -= 3; return px; };
  const px = one(title, 142, 88); if (fits(title, px)) c.fillText(title, BW / 2, BH / 2 + px * 0.30); else { // twila: jouj sterra, m-9souma f l-west
    const w = title.split(/\s+/); let cut = 1, best = Infinity; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(" ").length - w.slice(i).join(" ").length); if (d < best) { best = d; cut = i; } }
    const a = w.slice(0, cut).join(" "), b = w.slice(cut).join(" "), p = Math.min(one(a, 112, 40), one(b, 112, 40)); c.font = font(title, p); c.fillText(a, BW / 2, BH / 2 - p * 0.13, max); if (b) c.fillText(b, BW / 2, BH / 2 + p * 0.80, max);
  }
  if (!blank) { c.direction = "ltr"; c.font = '700 104px "Amiri", serif'; c.fillText(label, PW / 2, BH + PH / 2 + 34, PW - 40); }
  else { star8(c, PW / 2, BH + PH / 2, 40); c.lineWidth = 6; c.stroke(); star8(c, PW / 2, BH + PH / 2, 17); c.fill(); }
};
/** L-blayess f l-GLB m-kemmchin f int16: n-refdohom float 9bel ma n-7errko l-geometrie */
const settle = (g: BufferGeometry, m: Matrix4) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i); a[i * 3 + 1] = p.getY(i); a[i * 3 + 2] = p.getZ(i); } g.setAttribute("position", new BufferAttribute(a, 3)); g.applyMatrix4(m); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

const LIGHT = /* glsl */ `varying float vBay; vec3 dow(vec3 k) { vec3 q = k * k; return q.r * 2.6 * vec3(1.0, 0.845, 0.68) * 0.78 + q.g * 3.0 * vBay * vec3(1.0, 0.66, 0.34) * 1.05; }`;

export const makeQoubba: TableMake<QoubbaData> = async ({ renderer, lite, emit }) => {
  const names = ["qdow.webp", "qdow-ktab.webp", "qdell.webp", "khcheb.webp", "khcheb-n.webp", "jeld.webp", "thoub.webp", "bit.webp"];
  const [pics, glb] = await Promise.all([Promise.all(names.map(photo)), model("qoubba.glb"), fontsReady([['700 104px "Amiri"', "الختمة Khatma 0123%"]])]);
  const scene = new Scene(), cam = new PerspectiveCamera(24, 1, 0.5, 40), bin: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; };
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), root = new Group(); scene.add(root); renderer.toneMappingExposure = 0.80; renderer.shadowMap.enabled = false;
  const load = texOf(keep, aniso), tex = (i: number, o: { srgb?: boolean; tile?: number } = {}) => load(pics[i], o); room(renderer, scene, pics[7], keep);
  const key = new DirectionalLight(0xffdcae, 1.55); key.position.set(-3.6, 4.4, 6); scene.add(key);

  // ---- Kol wejh 3ndo lamba dyalo (aBay)
  const bay = new InstancedBufferAttribute(new Float32Array(N), 1), geo = geoOf(glb, keep), lit = litKit({ uniforms: {}, light: LIGHT, baked: tex(0), keep, each: { head: "attribute float aBay; varying float vBay;", vert: "vBay = aBay;", frag: "" }, direct: "*= o * 0.9" });
  const spin = Array.from({ length: N }, (_, i) => new Matrix4().makeRotationY(i * STEP)), six = (g: BufferGeometry, m: MeshStandardMaterial, at?: Matrix4) => { if (at) settle(g, at); g.setAttribute("aBay", bay); const o = keep(new InstancedMesh(g, m, N)); spin.forEach((q, i) => o.setMatrixAt(i, q)); o.frustumCulled = false; root.add(o); return o; };
  const wood = woodOf(lit, tex(3, { srgb: true, tile: TILE }), tex(4, { tile: TILE })), brass = brassOf(lit), part = (n: string, m: MeshStandardMaterial) => { const { g, m: at } = geo(n); return six(g, m, at); };
  part("qwood", wood("map")); part("qrelief", wood("vert")); part("qbrass", brass);
  const stars = keep(sheet(256, 256, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 256, 256); c.strokeStyle = c.fillStyle = "#fff"; for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) { c.lineWidth = 5; star8(c, x, y, 34); c.stroke(); star8(c, x, y, 12); c.fill(); } for (const [x, y] of [[128, 0], [128, 256], [0, 128], [256, 128]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } }, { mask: true, aniso, repeat: [1, 1] }));
  part("qcloth", velvetOf(lit, tex(6, { tile: TILE * 1.4 }), stars, { pile: "vec3(0.010, 0.050, 0.034)", size: 3.6 }));
  // L-qoubba l-khedra: zellij lamme3 b njoum d dhab
  part("qdome", lit(new MeshStandardMaterial({ normalMap: tex(5, { tile: TILE * 1.2 }), normalScale: new Vector2(0.10, 0.10) }), "vert", { head: "uniform sampler2D uStar; varying vec2 vRaw;", vert: `vRaw = uv * ${TILE}.0 - 3.0;`, uniforms: { uStar: { value: stars } }, body: "vec2 g_ = vRaw * vec2(1.0, 0.92); float s_ = texture2D(uStar, g_).r * smoothstep(0.10, 0.35, vRaw.y) * smoothstep(3.9, 3.1, vRaw.y); diffuseColor.rgb = mix(vec3(0.004, 0.072, 0.042) * (0.75 + 0.5 * texture2D(normalMap, vNormalMapUv).b) * (1.0 - 0.6 * max(-wear_, 0.0)), vec3(0.72, 0.42, 0.13), s_ * 0.85);", rough: "mix(0.17, 0.28, s_)", metal: "mix(0.0, 0.95, s_)" }));
  { const { g, m } = geo("qfinial"); settle(g, m); g.setAttribute("aBay", new BufferAttribute(new Float32Array(g.attributes.position.count), 1)); scene.add(new Mesh(g, brass)); } // l-hlal ma kay-dour-ch: dima m9abel

  // ---- Lou7at: smiya + mi'awiya
  const plateGeo = keep((() => { const g = new BufferGeometry(), V = BH + PH, P: number[] = [], U: number[] = [], quad = (w: number, h: number, y: number, z: number, u0: number, v0: number, u1: number, v1: number) => { P.push(-w / 2, y - h / 2, z, w / 2, y - h / 2, z, w / 2, y + h / 2, z, -w / 2, y + h / 2, z); U.push(u0, v0, u1, v0, u1, v1, u0, v1); }; quad(1.07, 1.07 * (BH / BW), BAND, A + 0.001, 0, PH / V, 1, 1); quad(0.342, 0.0995, 0.086, 0.9875, 0, 0, PW / BW, PH / V);
    g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("uv", new Float32BufferAttribute(U, 2)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.computeVertexNormals(); g.setAttribute("aBay", new Float32BufferAttribute(new Float32Array(8), 1)); return g; })());
  const plates = spin.map((q) => { const u = { uInk: { value: null as Texture | null } }, m = new Mesh(plateGeo, lit(new MeshStandardMaterial({ normalMap: tex(5, { tile: 1 }), normalScale: new Vector2(0.04, 0.04) }), "flat", { head: "uniform sampler2D uInk;", uniforms: u, body: "float i_ = texture2D(uInk, vNormalMapUv).r; diffuseColor.rgb = mix(vec3(0.004, 0.058, 0.034), vec3(0.86, 0.52, 0.17), i_); bake_.r = 0.60;", rough: "mix(0.22, 0.30, i_)", metal: "i_ * 0.92", normal: NORMAL(EMBOSS("uInk", "vNormalMapUv", "vec2(1.5 / 1280.0, 1.5 / 424.0)", "0.5")) })); m.applyMatrix4(q); root.add(m); return { m, u, sig: "" }; });

  // ---- 6 msa7ef
  const { g: bg, m: bm } = geo("book"); settle(bg, bm); bg.setAttribute("aZone", bg.attributes.color as BufferAttribute); const tint = new InstancedBufferAttribute(new Float32Array(N * 4), 4), state = new InstancedBufferAttribute(new Float32Array(N * 4), 4); bg.setAttribute("aTint", tint); bg.setAttribute("aOn", state);
  const leather = lit(new MeshStandardMaterial({ normalMap: tex(5, { tile: 1 }), normalScale: new Vector2(1.2, 1.2), side: DoubleSide }), "map", {
    head: "attribute vec4 aZone; attribute vec4 aTint; attribute vec4 aOn; varying float vZ; varying vec4 vTint; varying vec4 vOn; varying vec2 vRaw; uniform sampler2D uGilt, uBook; float g_, read_, lum_;",
    vert: "vZ = floor(aZone.r * 3.0 + 0.5); vTint = aTint; vOn = aOn; vRaw = uv; vNormalMapUv = (vZ < 0.5 ? vec2(uv.x * 0.40, uv.y) : vec2(uv.x * 0.66, uv.y)) * 1.7 + aTint.w * 1.7;", uniforms: { uGilt: { value: keep(covers(aniso, lite ? 0.8 : 1)) }, uBook: { value: tex(1) } },
    // vOn: x = 9ed ma t9ra, y = mkhtar, z = khawi, w = khrej mn blassto (d-dell kay-7eyyed)
    read: "mix(texture2D(uBook, vLm).rgb, vec3(0.62, 0.20, 0.5), vOn.w * 0.8)",
    body: /* glsl */ `lum_ = texture2D(normalMap, vNormalMapUv).b; vec2 gu_ = vZ < 0.5 ? vec2((${CELL * 5}.0 + clamp(vRaw.x, 0.01, 0.99) * ${SPINE}.0) / ${SHEET}.0, vRaw.y) : vec2((vTint.w + clamp(vRaw.x, 0.002, 0.998)) * ${CELL}.0 / ${SHEET}.0, vRaw.y);
  read_ = smoothstep(vRaw.y - 0.03, vRaw.y + 0.012, vOn.x * 1.05); g_ = vZ < 1.5 ? texture2D(uGilt, gu_).r : 0.0; float w_ = max(wear_, 0.0), d_ = max(-wear_, 0.0), cloud = texture2D(normalMap, vNormalMapUv * 0.23 + 0.37).b, grain_ = smoothstep(0.40, 0.88, lum_);
  vec3 c = vTint.rgb * (0.50 + 0.75 * grain_) * (0.60 + 0.60 * smoothstep(0.5, 0.85, cloud)); c = mix(c, c * 0.42, d_); c = mix(c, c * 1.9 + vec3(0.020, 0.012, 0.005), w_ * 0.45); float shine = max(read_, vOn.z); g_ *= 0.55 + 0.45 * smoothstep(0.45, 0.75, lum_); c = mix(c, mix(vTint.rgb * 1.2 + vec3(0.15, 0.085, 0.032), vec3(0.95, 0.58, 0.19), shine), g_);
  if (vZ > 1.5 && vZ < 2.5) c = vec3(0.60, 0.47, 0.29) * (0.80 + 0.20 * sin(vRaw.x * 260.0) * sin(vRaw.x * 91.0 + 2.0)); else if (vZ > 2.5) c = vTint.rgb * 0.8; diffuseColor.rgb = c;`,
    rough: "vZ > 1.5 && vZ < 2.5 ? 0.92 : mix(0.64 - 0.24 * lum_, mix(0.48, 0.26, read_), g_)", metal: "g_ * mix(0.55, 0.95, read_)",
    normal: NORMAL(`if (vZ < 1.5) ${EMBOSS("uGilt", "gu_", `vec2(1.5 / ${SHEET}.0, 1.5 / ${TALL}.0)`, "-0.35")} else mapN.xy *= 0.0;`),
  });
  { const was = leather.onBeforeCompile; leather.onBeforeCompile = (s, r) => { was.call(leather, s, r); s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "{ float edge = vOn.x > 0.004 && vOn.x < 0.996 && vZ < 1.5 ? exp(-abs(vRaw.y - vOn.x) * 60.0) : 0.0; totalEmissiveRadiance += vec3(1.0, 0.62, 0.20) * edge * 0.30 + diffuseColor.rgb * vec3(1.0, 0.76, 0.46) * (vOn.y * 0.30 + g_ * read_ * (0.30 + 0.45 * vOn.y)); }"); }; }
  const books = six(bg, leather);

  // ---- Zjaj: khtout d daw li kat-zle9 mli kat-dour
  const glassM = keep(new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: "varying vec2 vQ; varying vec3 vV, vNn; void main() { vQ = position.xy; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vV = p.xyz; vNn = mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0); gl_Position = projectionMatrix * p; }", fragmentShader: "varying vec2 vQ; varying vec3 vV, vNn; void main() { vec3 v = normalize(-vV), n = normalize(vNn); float c = clamp(dot(v, n), 0.0, 1.0), f = pow(1.0 - c, 3.0), a = vQ.x * 0.9 + vQ.y * 0.55 + reflect(-v, n).x * 1.35 - 0.95; float b = smoothstep(0.17, 0.15, abs(a)) * 0.8 + smoothstep(0.035, 0.025, abs(a - 0.27)); float e = smoothstep(0.0, 0.5, vQ.y); gl_FragColor = vec4(vec3(1.0, 0.95, 0.84) * (b * 0.050 * e + f * 0.10) * step(0.0, c), 1.0); }" }));
  const pane = keep(new PlaneGeometry(2 * HW - 0.1, 1.74).translate(0, 0.89, A - 0.045)), glass = keep(new InstancedMesh(pane, glassM, N)); spin.forEach((q, i) => glass.setMatrixAt(i, q)); glass.frustumCulled = false; glass.renderOrder = 3; root.add(glass);
  const floor = new Mesh(keep(new PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2)), keep(new ShaderMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uT: { value: tex(2) } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform sampler2D uT; varying vec2 vUv; void main() { vec3 t = texture2D(uT, vUv).rgb; float f = smoothstep(1.0, 0.45, length(vUv * 2.0 - 1.0)); gl_FragColor = vec4(vec3(1.0, 0.60, 0.26) * t.b * 0.10 * f, t.r * 0.8 * f); }" }))); floor.position.y = FLOOR; floor.renderOrder = -2; scene.add(floor);

  /* ---- 7araka: `pos` = l-wejh l-9eddami (b l-ksour f west d-doura) ---- */
  let data: QoubbaData | null = null, pos = 0, target = 0, vel = 0, held = false, vw = 1, age = 0, begun = false, sent = -1; const out: Spring[] = spin.map(() => ({ x: 0, v: 0 })), fills = new Float32Array(N), lamps = new Float32Array(N), alive = new Float32Array(N).fill(1), P = new Vector2(), ray = new Raycaster(), o = new Matrix4(), q1 = new Matrix4(), q2 = new Matrix4();
  const size = () => Math.max(N, data!.items.length + 1), side = () => (data!.rtl ? -1 : 1), slotOf = (f: number) => f + N * Math.round((pos - f) / N), itemOf = (f: number) => mod(slotOf(f), size()), aim = (i: number) => { const L = size(); target = i + L * Math.round((pos - i) / L); };
  /** l-wejh f (instance) kay-t7ett f z-zawya side * f */ const angle = (f: number) => side() * f * STEP;
  const setFaces = () => { for (let f = 0; f < N; f++) { q1.makeRotationY(angle(f)); spin[f].copy(q1); plates[f].m.matrixAutoUpdate = false; plates[f].m.matrix.copy(q1); plates[f].m.matrixWorldNeedsUpdate = true; } root.children.forEach((m) => { if (m instanceof InstancedMesh && m !== books) { spin.forEach((s, i) => m.setMatrixAt(i, s)); m.instanceMatrix.needsUpdate = true; } }); };
  const write = (f: number) => { const it = data!.items[itemOf(f)], sig = it ? `${it.title}|${it.label}` : `+${data!.add}`, p = plates[f]; if (p.sig === sig) return false; p.sig = sig; p.u.uInk.value?.dispose(); p.u.uInk.value = sheet(BW, BH + PH, (c) => writePlate(c, it?.title ?? data!.add, it?.label ?? "", !it), { mask: true, aniso }); return true; };
  const [bs, by] = [new Vector3(...BOOK.s), BOOK.lean], quarter = new Matrix4().makeRotationY(Math.PI / 2), inner = new Matrix4().makeTranslation(0.33, 0, (-0.31 / 2) * bs.x), rot = new Quaternion(), eu = new Euler();
  const frame = (dt: number, _t: number, hand: TableHand): boolean => {
    const d = data!; let busy = age < 2.2; age += dt; if (!begun) { begun = true; aim(d.front); pos = target - 1.7; }
    if (hand.down) { const s = (-hand.dx / Math.max(1, vw)) * 2.1 * side(); pos += s; vel = mix(vel, s / Math.max(dt, 0.008), 0.35); held = true; busy = true; }
    else { if (held) { held = false; target = Math.round(clamp(pos + vel * 0.22, pos - 2, pos + 2)); const i = mod(target, size()); if (i !== sent) { sent = i; emit("front", i); } } const s = { x: pos, v: vel }; if (spring(s, target, age < 2.2 ? 9 : 34, age < 2.2 ? 5.4 : 10.5, dt)) busy = true; pos = s.x; vel = s.v; }
    root.rotation.y = -pos * STEP * side() + hand.lookX * 0.12; root.rotation.x = 0; cam.position.y = camY - hand.lookY * 0.18; cam.lookAt(0, look, 0);
    let hot = -1; if (hand.at && !hand.down) { const hit = pick(hand.at[0], hand.at[1]); hot = hit ? hit[1] : -1; }
    for (let f = 0; f < N; f++) {
      if (write(f)) { busy = true; const it0 = d.items[itemOf(f)], c = it0 ? HIDE[it0.tpl] ?? HIDE.fajr : BLANK; tint.setXYZW(f, c[0], c[1], c[2], it0 ? Math.max(0, ORDER.indexOf(it0.tpl)) : 4); tint.needsUpdate = true; if (age > 2.2) fills[f] = it0 ? it0.pct / 100 : 0; }
      const idx = itemOf(f), it = d.items[idx], near = clamp(1 - Math.abs(slotOf(f) - pos)), up = ease((age - 0.35 - 0.12 * Math.abs(slotOf(f) - target)) / 0.8), open = !!it && d.opening === it.id, gone = !!it && d.leaving === it.id;
      const f0 = fills[f], l0 = lamps[f], a0 = alive[f]; fills[f] = damp(f0, up > 0.2 && it ? (it.done ? 1 : it.pct / 100) : 0, 3.2, dt); lamps[f] = damp(l0, up * (gone ? 0.05 : it ? 0.42 + 0.58 * near : 0.24 + 0.22 * near), 6, dt); alive[f] = damp(a0, gone ? 0 : 1, gone ? 6 : 9, dt); if (Math.abs(fills[f] - f0) + Math.abs(lamps[f] - l0) + Math.abs(alive[f] - a0) > 0.0006) busy = true;
      if (spring(out[f], open ? 1 : near > 0.5 && hot === idx ? 0.16 : near * 0.07, open ? 60 : 80, open ? 13 : 15, dt)) busy = true; bay.setX(f, lamps[f]); state.setXYZW(f, fills[f], near * 0.6 + (hot === idx ? 0.4 : 0), it ? 0 : 0.35, clamp(out[f].x)); const p = out[f].x, s = 0.0001 + alive[f];
      eu.set(-by * (1 - 0.8 * p) , 0.10 * Math.sin(Math.min(1, p) * Math.PI) , 0); rot.setFromEuler(eu); o.compose(new Vector3(BOOK.at[0], BOOK.at[1] + p * 0.10 - (1 - alive[f]) * 0.25, BOOK.at[2] + p * 0.62), rot, new Vector3(s, s, s)); o.multiply(inner).multiply(quarter).multiply(q2.makeScale(bs.x, bs.y, bs.z)); books.setMatrixAt(f, q1.multiplyMatrices(spin[f], o));
    }
    bay.needsUpdate = state.needsUpdate = books.instanceMatrix.needsUpdate = true; books.boundingSphere = null; glass.visible = d.opening === 0; return busy;
  };
  let camY = 2, look = 1.5;
  /** Kay-rejje3 l-index d l-khatma (wla d l-wejh l-khawi) */
  const pick = (x: number, y: number): [string, number] | null => { root.updateMatrixWorld(); ray.setFromCamera(P.set(x, y), cam); const hit = ray.intersectObject(glass, false)[0]; return hit?.instanceId === undefined ? null : ["item", itemOf(hit.instanceId)]; };
  const piece: TablePiece<QoubbaData> = {
    scene, cam, frame, pick, settled: () => forget(pics),
    set: (d: QoubbaData) => { const was = data; data = d; if (!was || was.rtl !== d.rtl) setFaces(); if (was && (was.front !== d.front || was.items.length !== d.items.length)) { if (was.items.length !== d.items.length) { pos = d.front + (pos - Math.round(pos)); alive.fill(1); } aim(d.front); } sent = d.front; },
    size: (w: number, h: number) => { vw = w; cam.aspect = w / h; const hh = (TOP - FLOOR + 0.16) / 2, vf = Math.tan((cam.fov * Math.PI) / 360), dist = Math.max(hh / vf, 1.44 / (vf * cam.aspect)) + 0.62; look = (TOP + FLOOR) / 2 - 0.05; camY = look + 0.75; cam.position.set(0, camY, dist); cam.lookAt(0, look, 0); cam.updateProjectionMatrix(); },
    dispose: () => { plates.forEach((p) => p.u.uInk.value?.dispose()); bin.forEach((x) => x.dispose()); },
  };
  return piece;
};
