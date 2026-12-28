// "L-khizana" (page Khatma): khizana d l-3er3ar b jouj deffat mkherrmin, fiha r-reb3a: 30 joz2 f 30 mjelled.
//  - L-model, d-dow, d-dell w l-wsekh d z-zwaya m7soubin men 9bel f Blender (public/khizana, tools/khizana): hna kan-9rawhom ghir, bla shadow map -> wa9i3i w khfif.
//  - Li t-9raw: jeld khder b dhab. L-7ali: khrej mn s-saff, w d-dhab tale3 fih 9ed ma 9riti. Li b9aw: jeld 9ehwi, bla dow.
//  - Yed / sba3: jerr -> l-khizana kat-dour. Lamsa 3la mjelled -> kay-khrej w kay-werri wejho.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, DataTexture, DataUtils, DirectionalLight, DoubleSide, EquirectangularReflectionMapping, Float32BufferAttribute, Group, HalfFloatType, InstancedBufferAttribute, InstancedMesh,
  LinearFilter, LinearSRGBColorSpace, Material, Mesh, MeshStandardMaterial, Object3D, OneFactor, OneMinusSrcAlphaFactor, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Raycaster, RepeatWrapping, SRGBColorSpace, Scene, ShaderMaterial, Sprite, SpriteMaterial, Texture, Vector2, Vector3, Vector4,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { toArabicDigits } from "@/lib/quran";
import { createGlowTexture } from "./nour3d";
import { C2D, sheet, star8 } from "./khcheb";
import { Spring, clamp, damp, ease, fontsReady, mix, spring } from "./kit";
import type { TableHand, TableMake, TablePiece } from "./tawla";

export interface KhizanaData { /** l-joz2 li 7na fih (0 = mazal ma bdina) */ juz: number; /** ch7al t9ra mnno (0..1) */ fill: number; done: boolean; /** l-mjelled li khtar l-user (0 = walo) */ sel: number; /** aya mektouba 3la l-3ouloww d l-khizana */ line: string }

// Nefs l-9yasat d l-model (Blender)
const COLS = 10, ROWS = 3, TH = 0.31, GAP = 0.012, SH = 1.27, IW = COLS * (TH + GAP) + 0.10, IH = ROWS * SH, FR = 0.17, TK = 0.07, OD = 0.98, W = IW + 2 * FR, TY = IH / 2 + TK, PH = 0.52, PY = -IH / 2 - TK - PH / 2 + 0.03, FLOOR = PY - PH / 2 - 0.25, HINGE = W / 2 + 0.012;
const seat = (i: number): [number, number] => { const row = Math.floor(i / COLS), col = i % COLS; return [IW / 2 - 0.05 - (col + 0.5) * (TH + GAP), IH / 2 - (row + 1) * SH + TK / 2]; };
/** Kol mjelled: [toul, ch7al rje3 l l-lor, l-mila] (nefs l-ar9am li t-7seb bihom d-dow f Blender) */
const LOOKS = [[0.997, 0.022, 0.012], [0.998, 0.001, -0.009], [0.961, 0.01, -0.013], [1.012, 0.018, 0.009], [1.025, 0.002, -0.01], [0.956, 0.023, 0.016], [0.98, 0.024, 0.007], [0.997, 0.02, 0.002], [0.98, 0.024, -0.0], [0.958, 0.008, -0.0], [0.968, 0.007, -0.003], [0.972, 0.021, -0.018], [0.964, 0.006, -0.005], [0.963, 0.015, -0.013], [1.023, 0.02, -0.009], [1.007, 0.001, 0.01], [0.958, 0.005, -0.003], [0.96, 0.019, -0.019], [1.01, 0.004, -0.005], [0.959, 0.025, 0.013], [0.967, 0.02, -0.005], [1.0, 0.008, 0.0], [0.977, 0.005, -0.008], [0.966, 0.027, 0.011], [0.988, 0.008, 0.016], [1.021, 0.024, -0.001], [1.025, 0.004, 0.012], [0.982, 0.029, 0.005], [0.983, 0.014, -0.02], [0.957, 0.013, 0.01]];
const dir = "/khizana/";
const photo = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(src)); im.src = dir + src; });

const CW = 200, CH = 640;
/** D-dhab d 30 dher f teswira we7da (10 x 3), bla lon: l-jeld w d-dhab kay-t-loonou f l-shader */
const spines = (aniso: number) => sheet(CW * COLS, CH * ROWS, (c) => {
  c.fillStyle = "#000"; c.fillRect(0, 0, CW * COLS, CH * ROWS); c.strokeStyle = c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = "rtl";
  for (let i = 0; i < 30; i++) {
    const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, m = x + CW / 2, at = (v: number) => y + CH * (1 - v), rule = (v: number, w: number) => { c.lineWidth = w; c.beginPath(); c.moveTo(x, at(v)); c.lineTo(x + CW, at(v)); c.stroke(); };
    for (const b of [0.13, 0.32, 0.51, 0.70, 0.89]) for (const s of [-1, 1]) { rule(b + s * 0.030, 4); rule(b + s * 0.038, 1.5); }
    rule(0.030, 6); rule(0.044, 2); rule(0.970, 6); rule(0.956, 2); for (let k = 0; k < 11; k++) { c.save(); c.translate(x + (k + 0.5) * CW / 11, at(0.070)); c.rotate(Math.PI / 4); c.fillRect(-4, -4, 8, 8); c.restore(); }
    c.font = '700 104px "Amiri", serif'; c.fillText(toArabicDigits(i + 1), m, at(0.605) + 4); c.font = '700 54px "Amiri", serif'; c.fillText("الجزء", m, at(0.795) + 2);
    for (const v of [0.415, 0.225]) {
      c.lineWidth = 4; star8(c, m, at(v), 42); c.stroke(); c.lineWidth = 2.5; star8(c, m, at(v), 29, 0.765, Math.PI / 8); c.stroke(); star8(c, m, at(v), 12); c.fill();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const px = m + sx * 74, py = at(v) + sy * 34; c.lineWidth = 2.5; c.beginPath(); c.moveTo(px, py - sy * 20); c.quadraticCurveTo(px, py, px - sx * 20, py); c.stroke(); c.beginPath(); c.arc(px - sx * 5, py - sy * 5, 3.6, 0, 7); c.fill(); }
    }
  }
}, { srgb: false, aniso });
/** L-wejh d l-mjelled (nefs l-wa7ed l 30) */
const face = (aniso: number) => sheet(672, 960, (c) => {
  c.fillStyle = "#000"; c.fillRect(0, 0, 672, 960); c.scale(1.5, 1.5); const w = 448, h = 640; c.strokeStyle = c.fillStyle = "#fff"; const box = (d: number, l: number) => { c.lineWidth = l; c.strokeRect(d, d, w - 2 * d, h - 2 * d); }; box(18, 5); box(29, 1.6); box(52, 1.6); box(60, 3.4);
  for (let k = 0; k < 34; k++) for (const s of [0, 1]) { const t = (k + 0.5) / 34; for (const [x, y] of [[mix(40, w - 40, t), s ? h - 40.5 : 40.5], [s ? w - 40.5 : 40.5, mix(40, h - 40, t)]]) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } }
  c.save(); c.beginPath(); c.rect(62, 62, w - 124, h - 124); c.clip(); for (const x of [62, w - 62]) for (const y of [62, h - 62]) for (const [r, l] of [[90, 3.4], [78, 1.6], [44, 2.6], [20, 2]]) { star8(c, x, y, r, 0.82); c.lineWidth = l; c.stroke(); } c.restore();
  for (const [r, l, k, a] of [[122, 4, 0.86, 0], [110, 1.6, 0.86, 0], [86, 3.4, 0.765, 0], [74, 1.6, 0.765, Math.PI / 8], [50, 3, 0.765, 0]]) { star8(c, w / 2, h / 2, r, k, a); c.lineWidth = l; c.stroke(); } star8(c, w / 2, h / 2, 24); c.fill();
  for (const s of [-1, 1]) { star8(c, w / 2, h / 2 + s * 152, 16); c.fill(); star8(c, w / 2, h / 2 + s * 152, 25); c.lineWidth = 2; c.stroke(); }
}, { srgb: false, aniso });

/** D-dow l-m7soub: R = l-berra + d-daw l-kbir, G = l-lambat d r-rfouf, B = wsekh d z-zwaya (< .5) / 7ruf memsou7in (> .5) */
const LIGHT = /* glsl */ `uniform vec3 uLamp, uGlowAt, uGone; uniform float uGlow, uShade; varying vec3 vAt;
vec3 dow(vec3 k) { vec3 q = k * k; float r = clamp((${(IH / 2).toFixed(3)} - vAt.y) / ${SH.toFixed(2)}, 0.0, 2.999), on = r < 1.0 ? uLamp.x : r < 2.0 ? uLamp.y : uLamp.z; vec3 d = vAt - uGlowAt;
  vec3 e = q.r * 2.6 * vec3(1.0, 0.845, 0.68) * 0.92 + q.g * 3.0 * on * vec3(1.0, 0.64, 0.32) * 1.35; vec2 g = (vAt.xy - uGone.xy) / vec2(0.62, 0.72);
  return e * (1.0 - uShade * exp(-dot(g, g)) * step(vAt.z, 0.46)) + vec3(1.0, 0.70, 0.34) * uGlow * exp(-dot(d, d) * 2.6) * (0.25 + 0.75 * smoothstep(0.0, 0.35, k.r + k.g)); }`;
const FINISH = /* glsl */ `#include <lights_fragment_end>
  { vec3 E = dow(bake_); float o = clamp(bake_.r * bake_.r * 2.6 * 1.15 + bake_.g * 0.12, 0.0, 1.0); o *= sqrt(o); reflectedLight.directDiffuse = vec3(0.0); reflectedLight.indirectDiffuse = material.diffuseColor * E; reflectedLight.indirectSpecular *= mix(o, 1.0, 0.05) * (0.45 + 0.55 * clamp(bake_.b * 2.0, 0.0, 1.0)); reflectedLight.directSpecular *= o * o; reflectedLight.indirectSpecular = mix(min(reflectedLight.indirectSpecular, E * 0.10 + 0.002), reflectedLight.indirectSpecular, metalnessFactor); }`;
const NORMAL = (extra = "") => /* glsl */ `{ vec3 mapN = vec3((texture2D(normalMap, vNormalMapUv).xy * 2.0 - 1.0) * normalScale, 0.0); ${extra} mapN.z = sqrt(max(0.05, 1.0 - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN); }`;

export const makeKhizana: TableMake<KhizanaData> = async ({ renderer, lite, emit }) => {
  const names = [lite ? "dow-s.webp" : "dow.webp", "dow-ktoub.webp", "dell.webp", "khcheb.webp", "khcheb-n.webp", "jeld.webp", "thoub.webp", "bit.webp"];
  const [pics, glb] = await Promise.all([Promise.all(names.map(photo)), new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${dir}khizana.glb`), fontsReady([['700 104px "Amiri"', "الجزء ٠١٢٣"], ['80px "Amiri Quran"', "وَرَتِّلِ ٱلْقُرْءَانَ"]])]);
  const scene = new Scene(), cam = new PerspectiveCamera(24, 1, 0.5, 40), bin: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; };
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), root = new Group(); scene.add(root); renderer.toneMappingExposure = 0.80; renderer.shadowMap.enabled = false;
  const tex = (i: number, o: { srgb?: boolean; tile?: number } = {}) => { const t = keep(new Texture(pics[i])); if (o.srgb) t.colorSpace = SRGBColorSpace; if (o.tile) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.setScalar(o.tile); } t.anisotropy = aniso; t.needsUpdate = true; return t; };

  // ---- L-bit li kat-t3kes f n-n7as w l-khcheb (HDR m-kemmech f teswira sghira)
  { const w = 256, h = 128, cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d", { willReadFrequently: true })!; c.drawImage(pics[7], 0, 0, w, h); const px = c.getImageData(0, 0, w, h).data, half = DataUtils.toHalfFloat, hdr = new Uint16Array(w * h * 4); for (let i = 0; i < w * h; i++) { const s = (h - 1 - Math.floor(i / w)) * w + (i % w); for (let k = 0; k < 3; k++) hdr[i * 4 + k] = half(Math.pow(px[s * 4 + k] / 255, 2.6) * 12); hdr[i * 4 + 3] = half(1); }
    const t = new DataTexture(hdr, w, h, undefined, HalfFloatType); t.mapping = EquirectangularReflectionMapping; t.colorSpace = LinearSRGBColorSpace; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; const pm = new PMREMGenerator(renderer); scene.environment = keep(pm.fromEquirectangular(t)).texture; pm.dispose(); t.dispose(); scene.environmentIntensity = 0.50; scene.environmentRotation.y = 2.3; }
  const key = new DirectionalLight(0xffdcae, 1.5); key.position.set(-3.4, 4.8, 6); scene.add(key);

  const U = { uLamp: { value: new Vector3() }, uGlowAt: { value: new Vector3() }, uGlow: { value: 0 }, uGone: { value: new Vector3() }, uShade: { value: 0 } };
  const geo = (n: string) => { const g = keep((glb.scene.getObjectByName(n) as Mesh).geometry as BufferGeometry), o = glb.scene.getObjectByName(n)!; o.updateMatrixWorld(true); return { g, m: o.matrixWorld }; };
  type Bake = "map" | "vert" | "flat"; const baked = tex(0);
  /** Material 3adi, walakin d-dow dyalo ja mn Blender */
  const lit = (m: MeshStandardMaterial, from: Bake, o: { head?: string; vert?: string; body?: string; rough?: string; metal?: string; normal?: string; uniforms?: object; read?: string } = {}) => {
    m.defines = { ...m.defines, [`BAKE_${from.toUpperCase()}`]: "" }; m.customProgramCacheKey = () => from + (o.body ?? "") + (o.head ?? "");
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, { uBake: { value: baked } }, o.uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt, vBk; varying vec2 vLm; ${from === "vert" ? "attribute vec4 aBake;" : from === "map" ? "attribute vec2 aLm;" : ""} ${o.head ?? ""}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>\n${from === "vert" ? "vBk = aBake.rgb;" : from === "map" ? "vLm = aLm;" : ""} { vec4 at_ = vec4(position, 1.0);\n#ifdef USE_INSTANCING\nat_ = instanceMatrix * at_;\n#endif\nvAt = (modelMatrix * at_).xyz; } ${o.vert ?? ""}`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D uBake; varying vec3 vBk; varying vec2 vLm; vec3 bake_; ${LIGHT} ${o.head?.replace(/attribute[^;]+;/g, "") ?? ""}`)
        .replace("#include <map_fragment>", `#include <map_fragment>\nbake_ = ${o.read ?? (from === "map" ? "texture2D(uBake, vLm).rgb" : from === "vert" ? "vBk" : "vec3(0.56, 0.0, 0.5)")}; float wear_ = bake_.b * 2.0 - 1.0; ${o.body ?? ""}`)
        .replace("#include <normal_fragment_maps>", o.normal ?? (m.normalMap ? NORMAL() : "")).replace("#include <roughnessmap_fragment>", `float roughnessFactor = ${o.rough ?? "roughness"};`).replace("#include <metalnessmap_fragment>", `float metalnessFactor = ${o.metal ?? "metalness"};`).replace("#include <lights_fragment_end>", FINISH);
    };
    return keep(m);
  };
  const mesh = (n: string, m: Material, p: Object3D = root) => { const { g, m: at } = geo(n); if (g.attributes.color) g.setAttribute("aBake", g.attributes.color as BufferAttribute); if (g.attributes.uv1) g.setAttribute("aLm", g.attributes.uv1 as BufferAttribute); const o = new Mesh(g, m); o.applyMatrix4(at); p.add(o); return o; };

  // ---- Khcheb, thoub, n7as
  const TILE = 18, grain = tex(3, { srgb: true, tile: TILE }), grainN = tex(4, { tile: TILE }), WOOD = /* glsl */ `float w_ = max(wear_, 0.0), d_ = max(-wear_, 0.0); { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(l), c, 0.88) * vec3(0.98, 0.94, 0.92); c = mix(c, c * vec3(0.30, 0.24, 0.20), d_ * 0.95); c *= vec3(1.14, 1.38, 1.36); diffuseColor.rgb = mix(c, c * 1.5 + vec3(0.014, 0.008, 0.003), w_ * 0.40); }`, WR = "clamp(0.26 + 0.42 * texture2D(normalMap, vNormalMapUv).b + 0.22 * max(-wear_, 0.0) - 0.05 * max(wear_, 0.0), 0.12, 1.0)";
  const wood = (from: Bake) => lit(new MeshStandardMaterial({ map: grain, normalMap: grainN, normalScale: new Vector2(0.55, 0.55) }), from, { body: WOOD, rough: WR });
  const woodV = wood("vert"), brass = lit(new MeshStandardMaterial({ color: new Color(0.50, 0.285, 0.080), metalness: 1, roughness: 0.19 }), "vert", { body: "diffuseColor.rgb *= mix(vec3(1.0), vec3(0.34, 0.24, 0.14), max(-wear_, 0.0)); diffuseColor.rgb += vec3(0.12, 0.09, 0.04) * max(wear_, 0.0);", rough: "roughness + 0.30 * max(-wear_, 0.0)" });
  mesh("wood", wood("map")); mesh("relief", woodV); mesh("brass", brass);
  const hinges = [-1, 1].map((s) => { const g = new Group(); g.position.set(s * HINGE, 0, OD / 2 + 0.012); g.scale.x = -s; root.add(g); mesh("door", woodV, g); mesh("dbrass", brass, g); return g; });
  const stars = keep(sheet(256, 256, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 256, 256); c.strokeStyle = c.fillStyle = "#fff"; for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) { c.lineWidth = 5; star8(c, x, y, 34); c.stroke(); star8(c, x, y, 12); c.fill(); } for (const [x, y] of [[128, 0], [128, 256], [0, 128], [256, 128]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } }, { srgb: false, aniso, repeat: [1, 1] }));
  const pile = tex(6, { tile: TILE * 1.4 }); mesh("cloth", lit(new MeshStandardMaterial({ normalMap: pile, normalScale: new Vector2(0.8, 0.8) }), "map", { head: "uniform sampler2D uStar;", uniforms: { uStar: { value: stars } }, body: `vec2 st_ = vNormalMapUv / ${(1.4).toFixed(1)} * 2.4; float s_ = texture2D(uStar, st_).r; diffuseColor.rgb = mix(vec3(0.012, 0.115, 0.066) * (0.55 + 0.9 * texture2D(normalMap, vNormalMapUv).b), vec3(0.58, 0.38, 0.13), s_ * 0.75);`, rough: "mix(0.95, 0.42, s_)", metal: "s_ * 0.6" }));

  // ---- L-aya f l-taj: mina khedra w 7rouf d dhab bareez
  const LW = W - 0.10, LH = 0.36, words = { text: "" }, lineU = { uInk: { value: null as Texture | null } }, writeLine = (c: C2D) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, 2048, 208); c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 5; c.strokeRect(14, 14, 2020, 180); c.lineWidth = 2; c.strokeRect(26, 26, 1996, 156); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.direction = "rtl"; let px = 98; do { c.font = `${px}px "Amiri Quran", "Amiri", serif`; px -= 2; } while (c.measureText(words.text).width > 1540 && px > 40); c.fillText(words.text, 1024, 136);
    for (const x of [122, 1926]) { c.lineWidth = 5; star8(c, x, 104, 52); c.stroke(); c.lineWidth = 3; star8(c, x, 104, 38, 0.765, Math.PI / 8); c.stroke(); star8(c, x, 104, 18); c.fill(); }
  };
  const EMBOSS = (s: string, uv: string, e: string, k: string) => `{ vec2 e_ = ${e}; mapN.xy -= vec2(texture2D(${s}, ${uv} + vec2(e_.x, 0.0)).r - texture2D(${s}, ${uv} - vec2(e_.x, 0.0)).r, texture2D(${s}, ${uv} + vec2(0.0, e_.y)).r - texture2D(${s}, ${uv} - vec2(0.0, e_.y)).r) * ${k}; }`;
  const enamel = lit(new MeshStandardMaterial({ normalMap: tex(5), normalScale: new Vector2(0.05, 0.05) }), "flat", { head: "uniform sampler2D uInk;", uniforms: lineU, body: "float i_ = texture2D(uInk, vNormalMapUv).r; diffuseColor.rgb = mix(vec3(0.004, 0.058, 0.034), vec3(0.80, 0.47, 0.145), i_); bake_.r *= 0.92 + 0.08 * vNormalMapUv.y;", rough: "mix(0.20, 0.27, i_)", metal: "i_", normal: NORMAL(EMBOSS("uInk", "vNormalMapUv", "vec2(1.6 / 2048.0, 1.6 / 208.0)", "0.55")) });
  const band = new Mesh(keep(new PlaneGeometry(LW, LH)), enamel); band.position.set(0, TY + 0.255, OD / 2 + 0.044); root.add(band);

  // ---- 30 mjelled
  const gilt = keep(spines(aniso)), cover = keep(face(aniso)), hide = tex(5, { tile: 1 }), { g: bg, m: bm } = geo("book"); bg.applyMatrix4(bm); const cells = new Float32Array(120), on = new InstancedBufferAttribute(new Float32Array(120), 4);
  for (let i = 0; i < 30; i++) cells.set([(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / ROWS, i % 8, Math.floor(i / 8)], i * 4);
  bg.setAttribute("aZone", bg.attributes.color as BufferAttribute); bg.setAttribute("aLm2", bg.attributes.uv1 as BufferAttribute); bg.setAttribute("aCell", new InstancedBufferAttribute(cells, 4)); bg.setAttribute("aOn", on);
  const leather = lit(new MeshStandardMaterial({ normalMap: hide, normalScale: new Vector2(1.5, 1.5), side: DoubleSide }), "flat", {
    head: "attribute vec4 aZone; attribute vec2 aLm2; attribute vec4 aCell; attribute vec4 aOn; varying float vZ; varying vec4 vOn; varying vec4 vCell; varying vec2 vRaw, vOpen; uniform sampler2D uGilt, uFace, uBooks; float read_, g_, n_, lum_;",
    vert: `vZ = floor(aZone.r * 3.0 + 0.5); vOn = aOn; vCell = aCell; vRaw = uv; vLm = (aLm2 + aCell.zw) / vec2(8.0, 4.0); vOpen = (aLm2 + vec2(6.0, 3.0)) / vec2(8.0, 4.0); vNormalMapUv = (vZ < 0.5 ? vec2(uv.x * 0.40, uv.y) : vec2(uv.x * 0.66, uv.y)) * 1.9 + aCell.xy * 3.7 + aCell.z * 0.31;`,
    uniforms: { uGilt: { value: gilt }, uFace: { value: cover }, uBooks: { value: tex(1) } }, read: "mix(texture2D(uBooks, vLm).rgb, texture2D(uBooks, vOpen).rgb, smoothstep(0.15, 0.95, vOn.w))",
    // vOn: x = 9ed ma t9ra (0..1), y = lamba d r-reff, z = mkhtar / t7t s-sba3, w = khrej mn s-saff
    body: /* glsl */ `vec4 hide_ = texture2D(normalMap, vNormalMapUv); n_ = fract(dot(floor(vCell.zw + 0.5), vec2(0.618, 0.377)) + 0.21); lum_ = hide_.b; read_ = smoothstep(vRaw.y - 0.02, vRaw.y + 0.004, vOn.x * 1.03); g_ = 0.0;
  if (vZ < 0.5) g_ = texture2D(uGilt, vCell.xy + vec2(clamp(vRaw.x, 0.01, 0.99), clamp(vRaw.y, 0.002, 0.998)) / vec2(${COLS}.0, ${ROWS}.0)).r; else if (vZ < 1.5) { g_ = texture2D(uFace, vRaw).r; read_ = max(step(0.001, vOn.x) * read_, smoothstep(0.55, 0.95, vOn.z)); }
  float w_ = max(wear_, 0.0), d_ = max(-wear_, 0.0); float cloud = texture2D(normalMap, vNormalMapUv * 0.23 + 0.37).b, grain_ = smoothstep(0.45, 0.88, lum_); vec3 green = vec3(0.004, 0.066, 0.036) * (0.80 + 0.45 * n_), tan_ = mix(vec3(0.058, 0.021, 0.0085), vec3(0.092, 0.040, 0.017), n_), c = mix(tan_, green, read_) * (0.35 + 0.85 * grain_) * (0.45 + 0.80 * smoothstep(0.55, 0.85, cloud)); c = mix(c, c * 0.42, d_); c = mix(c, c * 1.9 + vec3(0.020, 0.012, 0.005), w_ * 0.45);
  float leaf = g_ * mix(0.35 + 0.65 * smoothstep(0.55, 0.80, lum_ + n_ * 0.06), 0.72 + 0.28 * smoothstep(0.45, 0.70, lum_), read_); g_ = leaf * step(vZ, 1.5); c = mix(c, mix(vec3(0.30, 0.165, 0.060), vec3(0.80, 0.47, 0.145), read_), g_);
  if (vZ > 1.5 && vZ < 2.5) { float s = 0.80 + 0.20 * sin(vRaw.x * 260.0) * sin(vRaw.x * 91.0 + 2.0); c = vec3(0.60, 0.47, 0.29) * s; } else if (vZ > 2.5) c = mix(vec3(0.05, 0.022, 0.010), vec3(0.006, 0.055, 0.030), read_);
  diffuseColor.rgb = c;`,
    rough: "vZ > 1.5 && vZ < 2.5 ? 0.92 : mix(0.66 - 0.26 * lum_ + 0.1 * max(-wear_, 0.0), mix(0.46, 0.27, read_), g_)", metal: "g_ * mix(0.70, 1.0, read_)",
    normal: NORMAL(`if (vZ < 0.5) ${EMBOSS("uGilt", "(vCell.xy + vec2(clamp(vRaw.x, 0.01, 0.99), clamp(vRaw.y, 0.004, 0.996)) / vec2(10.0, 3.0))", "vec2(1.2 / 2000.0, 1.2 / 1920.0)", "-0.38")} else if (vZ < 1.5) ${EMBOSS("uFace", "vRaw", "vec2(1.4 / 672.0, 1.4 / 960.0)", "-0.38")} else mapN.xy *= 0.0;`),
  });
  { const was = leather.onBeforeCompile; leather.onBeforeCompile = (s, r) => { was.call(leather, s, r); s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "{ float edge = vOn.x > 0.001 && vOn.x < 0.999 && vZ < 0.5 ? exp(-abs(vRaw.y - vOn.x) * 46.0) : 0.0; totalEmissiveRadiance += vec3(1.0, 0.62, 0.20) * edge * 0.55 + diffuseColor.rgb * vec3(1.0, 0.74, 0.42) * (vOn.z * 0.32 + g_ * read_ * 0.10); }"); }; }
  const books = keep(new InstancedMesh(bg, leather, 30)); books.frustumCulled = false; root.add(books);

  // ---- Chrit d l-mjelled l-7ali, hala, w d-dell 3la l-ard
  const silk = lit(new MeshStandardMaterial({ color: new Color(0.34, 0.155, 0.022), roughness: 0.38, side: DoubleSide }), "flat", { head: "attribute vec2 aSide; varying vec2 vSide;", vert: "vSide = aSide;", body: "diffuseColor.rgb *= (0.93 + 0.07 * sin(vSide.y * 420.0)) * (0.55 + 0.45 * smoothstep(1.0, 0.72, abs(vSide.x))) * (0.75 + 0.45 * sin(vSide.y * 11.0 + 0.6)); bake_.r *= mix(0.55, 1.0, smoothstep(0.0, 0.3, vSide.y));" }), ribbon = new Mesh(keep((() => { const p: number[] = [], q: number[] = [], ix: number[] = [], n = 26; for (let i = 0; i <= n; i++) { const k = i / n, d = k * 0.98; for (const s of [-1, 1]) { q.push(s, k); p.push(0.086 + s * 0.016 + Math.sin(k * 5) * 0.010, d < 0.16 ? 0 : -(d - 0.16), d < 0.16 ? -0.08 + d : 0.082 + Math.sin(k * 7) * 0.008 + s * Math.sin(k * 9) * 0.004); } if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(p, 3)); g.setAttribute("aSide", new Float32BufferAttribute(q, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; })()), silk); root.add(ribbon);
  const halo = new Sprite(keep(new SpriteMaterial({ map: keep(createGlowTexture()), color: 0xffb95c, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }))); halo.scale.set(1.5, 2.2, 1); root.add(halo);
  const floor = new Mesh(keep(new PlaneGeometry(7.2, 4.4).rotateX(-Math.PI / 2)), keep(new ShaderMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uT: { value: tex(2) }, uK: { value: new Vector4(0.75, 0.10, 0, 0) } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform sampler2D uT; uniform vec4 uK; varying vec2 vUv; void main() { vec3 t = texture2D(uT, vUv).rgb; vec2 q = vUv * 2.0 - 1.0; float f = smoothstep(1.0, 0.45, length(q)); gl_FragColor = vec4(vec3(1.0, 0.60, 0.26) * t.b * uK.y * f, t.r * uK.x * f); }" }))); floor.position.y = FLOOR; floor.renderOrder = -2; scene.add(floor);

  /* ---- 7araka ---- */
  let data: KhizanaData | null = null, yaw = 0, spin = 0, opened = 0, begun = false, vw = 1, swing = 2.6; const pull: Spring[] = Array.from({ length: 30 }, () => ({ x: 0, v: 0 })), turn: Spring[] = Array.from({ length: 30 }, () => ({ x: 0, v: 0 })), lit_ = new Float32Array(30), fill = new Float32Array(30), doors: Spring = { x: 0, v: 0 }, o = new Object3D(), ray = new Raycaster(), P = new Vector2();
  const frame = (dt: number, _t: number, hand: TableHand): boolean => {
    const d = data!; let busy = !begun; if (!begun) { begun = true; opened = 0; } opened += dt;
    if (hand.down) { spin = hand.dx / Math.max(1, vw) / Math.max(dt, 0.008); yaw += (hand.dx / Math.max(1, vw)) * 1.9; } else { yaw += spin * dt * 1.2; spin *= Math.exp(-dt * 4.2); if (Math.abs(spin) < 0.35) yaw = damp(yaw, 0, 1.15, dt); }
    const lim = 0.72; if (Math.abs(yaw) > lim) yaw = damp(yaw, Math.sign(yaw) * lim, 14, dt); if (Math.abs(yaw) > 0.002 || Math.abs(spin) > 0.01) busy = true; else if (!hand.down) yaw = 0;
    busy = spring(doors, opened > 0.25 ? 1 : 0, 15, 6.4, dt) || busy; const a = doors.x * swing; hinges[0].rotation.y = -a; hinges[1].rotation.y = a;
    let hot = -1; if (hand.at && !hand.down) { const hit = pick(hand.at[0], hand.at[1]); hot = hit ? hit[1] - 1 : -1; }
    let gone = 0; for (let i = 0; i < 30; i++) {
      const n = i + 1, read = d.done || n < d.juz ? 1 : n === d.juz ? Math.max(0.05, d.fill) : 0, go = opened > 0.55 + i * 0.028; const f0 = fill[i], l0 = lit_[i]; fill[i] = go ? damp(f0, read, 5, dt) : f0; lit_[i] = go ? damp(l0, d.done || (n <= d.juz && d.juz > 0) ? 1 : 0.12, 5, dt) : l0; if (Math.abs(fill[i] - f0) + Math.abs(lit_[i] - l0) > 0.0004) busy = true;
      const sel = d.sel === n, now = n === d.juz && !d.done; if (spring(pull[i], go ? (sel ? 1 : now && !d.sel ? 0.42 : hot === i ? 0.2 : now ? 0.24 : 0) : 0, 62, 11, dt)) busy = true; if (spring(turn[i], sel && go ? 1 : 0, 34, 9.5, dt)) busy = true;
      const [x, y] = seat(i), p = pull[i].x, r = turn[i].x, [s, back, lean] = LOOKS[i]; o.position.set(mix(x, clamp(x, -IW / 2 + 0.55, IW / 2 - 0.55), r), y + p * 0.05 + r * 0.05, OD / 2 - 0.10 - back + p * 0.52 + r * 0.42); o.rotation.set(0, r * -0.95 + lean * (1 - r), 0); o.scale.set(1, s, 1); o.updateMatrix(); books.setMatrixAt(i, o.matrix); on.setXYZW(i, fill[i], lit_[i], clamp(sel ? 1 : hot === i ? 0.7 : now ? 0.35 : 0), clamp(p));
      if (p > gone) { gone = p; U.uGone.value.set(x, y + 0.45, 0); }
      if (now) { const [cx, cy, cz] = o.position.toArray(); ribbon.position.set(cx, cy + s + 0.004, cz); ribbon.visible = !sel; U.uGlowAt.value.set(cx, cy + 0.55, cz + 0.30); halo.position.set(cx, cy + 0.5, cz - 0.12); }
    }
    U.uShade.value = gone * 0.42; if (!d.juz || d.done) ribbon.visible = false; books.instanceMatrix.needsUpdate = on.needsUpdate = true; books.boundingSphere = null;
    const g = d.juz && !d.done ? ease((opened - 1) / 1.2) : 0; U.uGlow.value = g * 0.62; halo.material.opacity = g * 0.20; if (opened < 2.6) busy = true;
    const L = [0, 0, 0]; for (let i = 0; i < ROWS; i++) { let s = 0; for (let k = 0; k < COLS; k++) s += lit_[i * COLS + k]; L[i] = 0.42 + 0.58 * (s / COLS); } U.uLamp.value.set(L[0], L[1], L[2]);
    root.rotation.y = yaw + hand.lookX * 0.10; root.rotation.x = -hand.lookY * 0.03 + 0.012; floor.rotation.y = root.rotation.y;
    return busy;
  };
  const pick = (x: number, y: number): [string, number] | null => { root.updateMatrixWorld(); ray.setFromCamera(P.set(x, y), cam); const hit = ray.intersectObject(books, false)[0]; return hit?.instanceId === undefined ? null : ["juz", hit.instanceId + 1]; };
  const piece: TablePiece<KhizanaData> = {
    scene, cam, frame, pick,
    set: (d: KhizanaData) => { const was = data; data = d; if (was && was.sel !== d.sel) emit("sel", d.sel); if (words.text !== d.line) { words.text = d.line; lineU.uInk.value?.dispose(); lineU.uInk.value = sheet(2048, 208, writeLine, { srgb: false, aniso }); } },
    size: (w: number, h: number) => { vw = w; cam.aspect = w / h; const T = TY + 0.98, B = FLOOR - 0.06, hh = (T - B) / 2, vf = Math.tan((cam.fov * Math.PI) / 360), broad = w / h > 0.95, wide = W / 2 + (broad ? 1.34 : 0.26), dist = Math.max(hh / vf, wide / (vf * cam.aspect)) + OD / 2 + 0.12, my = (T + B) / 2; cam.position.set(0, my + 0.42, dist); cam.lookAt(0, my, 0); cam.updateProjectionMatrix(); swing = broad ? 2.16 : 2.6; },
    dispose: () => { lineU.uInk.value?.dispose(); bin.forEach((x) => x.dispose()); },
  };
  return piece;
};
