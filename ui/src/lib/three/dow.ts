// "Dow": l-khdma d Blender li kay-tcharko fiha l-khizana d l-ajza2 (khizana.ts) w l-qoubba d l-khattamat (qoubba.ts).
//  - D-dow, d-dell w wsekh d z-zwaya m7soubin men 9bel: R = l-bit, G = l-lambat, B = wsekh (< .5) / 7ruf memsou7in (> .5). Hna kan-khelltohom m3a lon l-khcheb, l-jeld w n-n7as.
//  - Bla shadow map: wa9i3i w khfif 7ta f tilifoun 3yan.
import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, MeshStandardMaterial, PMREMGenerator, RedFormat, RepeatWrapping, SRGBColorSpace, Scene, ShaderChunk, Texture, Vector2, WebGLRenderer,
} from "three";
import { dense } from "./nap";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const DIR = "/khizana/";
export const photo = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(src)); im.src = DIR + src; });
/** Teswira mfekka (4 octets l pixel) ma b9at t-sle7 mor l-upload */
export const forget = (pics: HTMLImageElement[]) => pics.forEach((p) => { p.onload = p.onerror = null; p.src = "data:image/gif;base64,R0lGODlhAQABAAAAACw="; });
export const model = (src: string) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(DIR + src);
/** Di99at l-9raya b l-mayla: 4 kafya 3la pixel d tilifoun (3x), 8 f écran kbir */
export const anisoOf = (r: WebGLRenderer) => Math.min(dense() ? 4 : 8, r.capabilities.getMaxAnisotropy());
export type Keep = <T extends { dispose: () => void }>(x: T) => T;

/** L-bit li kat-t3kes f n-n7as w l-khcheb (HDR m-kemmech f teswira sghira) */
export const room = (renderer: WebGLRenderer, scene: Scene, pic: HTMLImageElement, keep: Keep) => {
  const w = 256, h = 128, cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d", { willReadFrequently: true })!; c.drawImage(pic, 0, 0, w, h); const px = c.getImageData(0, 0, w, h).data, half = DataUtils.toHalfFloat, hdr = new Uint16Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { const s = (h - 1 - Math.floor(i / w)) * w + (i % w); for (let k = 0; k < 3; k++) hdr[i * 4 + k] = half(Math.pow(px[s * 4 + k] / 255, 2.6) * 12); hdr[i * 4 + 3] = half(1); }
  const t = new DataTexture(hdr, w, h, undefined, HalfFloatType); t.mapping = EquirectangularReflectionMapping; t.colorSpace = LinearSRGBColorSpace; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true;
  const pm = new PMREMGenerator(renderer); scene.environment = keep(pm.fromEquirectangular(t)).texture; pm.dispose(); t.dispose(); scene.environmentIntensity = 0.50; scene.environmentRotation.y = 2.3;
};
/** Teswira we7da = upload wa7ed: li kay-tbeddel ghir `tile` kay-t-9asem nefs l-mémoire (clone) */
export const texOf = (keep: Keep, aniso: number, first = new Map<HTMLImageElement, Texture>()) => (pic: HTMLImageElement, o: { srgb?: boolean; tile?: number } = {}) => { const was = first.get(pic), t = keep(was ? was.clone() : new Texture(pic)); if (!was) first.set(pic, t); if (o.srgb) t.colorSpace = SRGBColorSpace; if (o.tile) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.setScalar(o.tile); } t.anisotropy = aniso; t.needsUpdate = true; return t; };
/** Tsawer d scene: kay-t-uploadaw merra, l-version l-mfekka kat-t-mse7 (`settled`), w ila l-jihaz rma l-contexte kay-rej3o mn l-cache (`revive`) */
export const album = (names: string[], pics: HTMLImageElement[], keep: Keep, aniso: number) => {
  const load = texOf(keep, aniso), all: [number, Texture][] = [], note = (i: number, t: Texture) => { all.push([i, t]); return t; };
  return {
    tex: (i: number, o: { srgb?: boolean; tile?: number } = {}) => note(i, load(pics[i], o)),
    /** Lon wa7ed (1 octet) */
    grey: (i: number) => { const t = keep(new Texture(pics[i])); t.format = RedFormat; t.anisotropy = aniso; t.needsUpdate = true; return note(i, t); },
    settled: () => forget(pics),
    revive: async () => { const again = await Promise.all(names.map(photo)); all.forEach(([i, t]) => { t.source.data = again[i]; t.needsUpdate = true; }); return () => forget(again); },
  };
};
/** Geometrie mn l-GLB, b l-attributs li kay-tsennaw l-materials (aBake = d-dow f kol ras, aLm = blasset d-dow f t-teswira) */
export const geoOf = (glb: GLTF, keep: Keep) => (n: string) => { const o = glb.scene.getObjectByName(n) as Mesh; o.updateMatrixWorld(true); const g = keep(o.geometry as BufferGeometry); if (g.attributes.color) g.setAttribute("aBake", g.attributes.color as BufferAttribute); if (g.attributes.uv1) g.setAttribute("aLm", g.attributes.uv1 as BufferAttribute); return { g, m: o.matrixWorld }; };

/** L-blayess f l-GLB m-kemmchin f int16: n-refdohom float 9bel ma n-7errko l-geometrie */
export const settle = (g: BufferGeometry, m: Matrix4) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i); a[i * 3 + 1] = p.getY(i); a[i * 3 + 2] = p.getZ(i); } g.setAttribute("position", new BufferAttribute(a, 3)); g.applyMatrix4(m); };

/** D-dow l-hadi jay mn Blender (FINISH): 9raya d l-bit l dak d-dow (nos t-temen d l-materiel) kat-t-rma, donc ma n-9raw-ha-ch */
const NO_IRRADIANCE = ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", "");
const FINISH = (direct: string) => /* glsl */ `#include <lights_fragment_end>
  { vec3 E = dow(bake_); float o = clamp(bake_.r * bake_.r * 2.6 * 1.15 + bake_.g * 0.12, 0.0, 1.0); o *= sqrt(o); reflectedLight.directDiffuse ${direct}; reflectedLight.indirectDiffuse = material.diffuseColor * E; reflectedLight.indirectSpecular *= mix(o, 1.0, 0.05) * (0.45 + 0.55 * clamp(bake_.b * 2.0, 0.0, 1.0)); reflectedLight.directSpecular *= o * o; reflectedLight.indirectSpecular = mix(min(reflectedLight.indirectSpecular, E * 0.10 + 0.002), reflectedLight.indirectSpecular, metalnessFactor); }`;
export const NORMAL = (extra = "") => /* glsl */ `{ vec3 mapN = vec3((texture2D(normalMap, vNormalMapUv).xy * 2.0 - 1.0) * normalScale, 0.0); ${extra} mapN.z = sqrt(max(0.05, 1.0 - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN); }`;
export const EMBOSS = (s: string, uv: string, e: string, k: string) => `{ vec2 e_ = ${e}; mapN.xy -= vec2(texture2D(${s}, ${uv} + vec2(e_.x, 0.0)).r - texture2D(${s}, ${uv} - vec2(e_.x, 0.0)).r, texture2D(${s}, ${uv} + vec2(0.0, e_.y)).r - texture2D(${s}, ${uv} - vec2(0.0, e_.y)).r) * ${k}; }`;

export type Bake = "map" | "vert" | "flat";
export interface LitExtra { head?: string; vert?: string; body?: string; rough?: string; metal?: string; normal?: string; uniforms?: object; read?: string }
/** `light` = GLSL li fih `vec3 dow(vec3 k)`; `each` = attributs li 3nd kol material (vertex); `direct`: chno n-dirou b d-daw d temma w daba */
export const litKit = (o: { uniforms: object; light: string; baked: Texture; keep: Keep; each?: { head: string; vert: string; frag: string }; direct?: string }) => (m: MeshStandardMaterial, from: Bake, x: LitExtra = {}) => {
  m.defines = { ...m.defines, [`BAKE_${from.toUpperCase()}`]: "" }; m.customProgramCacheKey = () => o.light.length + from + (x.body ?? "") + (x.head ?? "");
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, o.uniforms, { uBake: { value: o.baked } }, x.uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt, vBk; varying vec2 vLm; ${from === "vert" ? "attribute vec4 aBake;" : from === "map" ? "attribute vec2 aLm;" : ""} ${o.each?.head ?? ""} ${x.head ?? ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${from === "vert" ? "vBk = aBake.rgb;" : from === "map" ? "vLm = aLm;" : ""} { vec4 at_ = vec4(position, 1.0);\n#ifdef USE_INSTANCING\nat_ = instanceMatrix * at_;\n#endif\nvAt = (modelMatrix * at_).xyz; } ${o.each?.vert ?? ""} ${x.vert ?? ""}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D uBake; varying vec3 vBk; varying vec2 vLm; vec3 bake_; ${o.each?.frag ?? ""} ${o.light} ${x.head?.replace(/attribute[^;]+;/g, "") ?? ""}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\nbake_ = ${x.read ?? (from === "map" ? "texture2D(uBake, vLm).rgb" : from === "vert" ? "vBk" : "vec3(0.56, 0.0, 0.5)")}; float wear_ = bake_.b * 2.0 - 1.0; ${x.body ?? ""}`)
      .replace("#include <normal_fragment_maps>", x.normal ?? (m.normalMap ? NORMAL() : "")).replace("#include <roughnessmap_fragment>", `float roughnessFactor = ${x.rough ?? "roughness"};`).replace("#include <metalnessmap_fragment>", `float metalnessFactor = ${x.metal ?? "metalness"};`).replace("#include <lights_fragment_maps>", NO_IRRADIANCE).replace("#include <lights_fragment_end>", FINISH(o.direct ?? "= vec3(0.0)"));
  };
  return o.keep(m);
};
export type Lit = ReturnType<typeof litKit>;

export const TILE = 18;
const WOOD = /* glsl */ `float w_ = max(wear_, 0.0), d_ = max(-wear_, 0.0); { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(l), c, 0.88) * vec3(0.98, 0.94, 0.92); c = mix(c, c * vec3(0.30, 0.24, 0.20), d_ * 0.95); c *= vec3(1.14, 1.38, 1.36); diffuseColor.rgb = mix(c, c * 1.5 + vec3(0.014, 0.008, 0.003), w_ * 0.40); }`;
const WOOD_ROUGH = "clamp(0.26 + 0.42 * texture2D(normalMap, vNormalMapUv).b + 0.22 * max(-wear_, 0.0) - 0.05 * max(wear_, 0.0), 0.12, 1.0)";
export const woodOf = (lit: Lit, map: Texture, normalMap: Texture) => (from: Bake) => lit(new MeshStandardMaterial({ map, normalMap, normalScale: new Vector2(0.55, 0.55) }), from, { body: WOOD, rough: WOOD_ROUGH });
export const brassOf = (lit: Lit) => lit(new MeshStandardMaterial({ color: new Color(0.50, 0.285, 0.080), metalness: 1, roughness: 0.19 }), "vert", { body: "diffuseColor.rgb *= mix(vec3(1.0), vec3(0.34, 0.24, 0.14), max(-wear_, 0.0)); diffuseColor.rgb += vec3(0.12, 0.09, 0.04) * max(wear_, 0.0);", rough: "roughness + 0.30 * max(-wear_, 0.0)" });
/** Thoub mkhemmel b njoum d dhab */
export const velvetOf = (lit: Lit, normalMap: Texture, stars: Texture, o = { pile: "vec3(0.012, 0.115, 0.066)", size: 2.4 }) => lit(new MeshStandardMaterial({ normalMap, normalScale: new Vector2(0.8, 0.8) }), "map", { head: "uniform sampler2D uStar;", uniforms: { uStar: { value: stars } }, body: `vec2 st_ = vNormalMapUv / 1.4 * ${o.size.toFixed(1)}; float s_ = texture2D(uStar, st_).r; diffuseColor.rgb = mix(${o.pile} * (0.55 + 0.9 * texture2D(normalMap, vNormalMapUv).b), vec3(0.58, 0.38, 0.13), s_ * 0.75);`, rough: "mix(0.95, 0.42, s_)", metal: "s_ * 0.6" });
