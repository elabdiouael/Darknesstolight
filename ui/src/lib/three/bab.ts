// "Bab" (l-hero d l'accueil): l-bab, l-fanous s-sghir, n-nafoura w l-mdina li mor l-bab, kolhom mn Blender (tools/bab).
//  - 1 we7da = 100 px f bab d 304 px. D-dow m7soub men 9bel: R = l-bit li 9eddam l-bab, G = s-sma li kat-dkhel mn l-bab l-me7loul, B = wsekh / 7ruf memsou7in.
//  - Hna ghir l-materials: hero.ts kay-7ell l-bab, kay-7erek l-kamira w kay-3ti lon s-sma.
import { BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, EqualStencilFunc, Group, IUniform, Mesh, MeshStandardMaterial, Points, RedFormat, Scene, ShaderMaterial, Texture, Vector3, WebGLRenderer } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { type Bake, type Keep, type LitExtra, TILE, forget, geoOf, litKit, model, photo, room, settle, texOf, woodOf } from "./dow";

export const BAB_W = 3.04, BAB_H = BAB_W / 0.72;
/** Nafoura: blassa f 3om9 l-bab; l-ard kat-wsel 7ta l BACK */
const FZ = -2.0, HINGE = -0.45; export const BACK = 4.6;
const NAMES = ["bdow-l.webp", "bdow-f.webp", "bdell.webp", "mdina.webp", "khcheb.webp", "khcheb-n.webp", "bit.webp"];
export interface BabNet { pics: HTMLImageElement[]; glb: GLTF }
export const babNet = (): Promise<BabNet> => Promise.all([Promise.all(NAMES.map(photo)), model("bab.glb")]).then(([pics, glb]) => ({ pics, glb }));

type U = Record<string, IUniform>;
export interface BabUniforms extends U { uTime: IUniform<number>; uOpen: IUniform<number>; uGlow: IUniform<Vector3>; uSunCol: IUniform<Vector3>; uDone: IUniform<number>; uDir: IUniform<number>; uNight: IUniform<number>; uC1: IUniform<Vector3>; uC3: IUniform<Vector3> }

/** L-bit: dow skhoun 3la l-wejh. S-sma: lon l-we9t (fjer, nhar, lil). L-fanous: skhoun, kay-ban f l-lil */
const LIGHT = (leaf: boolean) => /* glsl */ `varying vec3 vAt; uniform vec3 uGlow, uLampAt; uniform float uOpen, uNight, uUnit;
  vec3 dow(vec3 k) { float r = length(vAt - uLampAt) / uUnit; float room = k.r * k.r * 2.6${leaf ? " * (1.0 - 0.72 * uOpen)" : ""};
    return room * vec3(1.0, 0.86, 0.66) * (0.70 - 0.26 * uNight) + k.g * k.g * 3.0 * uOpen * (uGlow * 1.05 + 0.08) + vec3(1.0, 0.56, 0.20) * (0.10 + 1.0 * uNight) * (0.35 + 0.65 * clamp(k.b * 2.0, 0.0, 1.0)) * 0.55 / (0.30 + r * r); }`;
/** Zellij: 0 = laymouni fate7, 1 = zmerred, 2 = khder ghame9, 3 = dhab */
const GLAZE = /* glsl */ `float c_ = floor(vTone * 8.0), r_ = fract(vTone * 8.0); vec3 z_ = c_ < 0.5 ? vec3(0.66, 0.60, 0.45) : c_ < 1.5 ? vec3(0.004, 0.135, 0.066) : c_ < 2.5 ? vec3(0.003, 0.036, 0.024) : vec3(0.62, 0.36, 0.10); diffuseColor.rgb = z_ * (0.70 + 0.60 * r_) * (1.0 - 0.40 * max(-wear_, 0.0)) + vec3(0.05, 0.04, 0.03) * max(wear_, 0.0);`;
const OUT = /* glsl */ `{ vec3 x = gl_FragColor.rgb * 0.98; x = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); gl_FragColor.rgb = pow(x, vec3(1.0 / 2.2)); }`;

const WATER_F = /* glsl */ `
varying vec3 vP, vN, vO; uniform float uTime, uOpen, uUnit; uniform vec3 uC1, uC3, uSunCol, uAt;
void main() {
  vec2 p = vO.xz - vec2(0.0, ${FZ.toFixed(1)}); float r = length(p), up = step(-1.6, vO.y), t = uTime;
  vec2 g = vec2(0.0); for (int i = 0; i < 3; i++) { float a = float(i) * 2.1 + 0.4; vec2 d = vec2(cos(a), sin(a)); g += d * cos(dot(p, d) * (17.0 + 6.0 * float(i)) + t * (1.9 + 0.5 * float(i))); }
  g += normalize(p + 1e-4) * cos(r * 34.0 - t * 6.0) * mix(2.2, 0.8, up) * exp(-abs(r - 0.34) * 5.0);
  vec3 V = normalize(cameraPosition - vP), N = normalize(vec3(g.x * 0.035, 1.0, g.y * 0.035)); float f = pow(1.0 - max(dot(N, V), 0.0), 3.0); vec3 R = reflect(-V, N);
  vec3 sky = mix(uC3, uC1, smoothstep(0.02, 0.55, R.y)), c = mix(vec3(0.006, 0.085, 0.060) * (0.6 + 0.6 * uC1), sky, 0.18 + 0.72 * f);
  c += uSunCol * pow(max(0.0, 1.0 - abs(R.x * 1.6 + 0.02) - abs(R.y - 0.16) * 1.8), 6.0) * 0.9; c += sky * 0.5 * smoothstep(0.55, 1.6, abs(g.x + g.y) * 0.5) * 0.25;
  gl_FragColor = vec4(c * (0.2 + 0.8 * uOpen), 1.0);
}`;
/** Qetrat d l-ma: 8 khyout mn l-7afa d l-kas l l-7ewd, w fewwara sghira f l-west */
const DROP_V = /* glsl */ `
attribute vec4 aR; uniform float uTime, uPt, uUnit; varying float vA;
void main() {
  float t = fract(aR.x + uTime * (aR.w > 0.5 ? 0.95 : 1.25)), a = floor(aR.y * 8.0) * 0.7853982 + 0.3927 + (aR.z - 0.5) * 0.10; vec3 p;
  if (aR.w > 0.5) p = vec3(cos(a) * (0.283 + 0.075 * t), 0.735 - 0.45 * t * t, sin(a) * (0.283 + 0.075 * t));
  else { float b = aR.y * 6.2832; p = vec3(cos(b) * 0.10 * t, 0.80 + 0.62 * t * (0.98 - t) - 0.04 * t, sin(b) * 0.10 * t); }
  vA = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.85, t) * (0.5 + 0.5 * aR.z); vec4 m = modelViewMatrix * vec4(p + vec3(0.0, ${(-BAB_H / 2).toFixed(4)}, ${FZ.toFixed(1)}), 1.0); gl_Position = projectionMatrix * m; gl_PointSize = uPt * uUnit * (0.018 + 0.016 * aR.z);
}`;
const DROP_F = /* glsl */ `varying float vA; uniform vec3 uC3, uSunCol; uniform float uOpen; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4((uC3 * 0.5 + uSunCol * 0.4 + 0.15) * vA * smoothstep(0.5, 0.0, d) * uOpen, 0.0); }`;
const GLOW_F = /* glsl */ `varying vec2 vUv; uniform float uNight, uTime; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = length(q); gl_FragColor = vec4(vec3(1.0, 0.66, 0.28) * (0.55 * exp(-d * 5.0) + 0.16 * exp(-d * 2.2)) * smoothstep(1.0, 0.6, d) * (0.22 + 0.90 * uNight) * (0.94 + 0.06 * sin(uTime * 2.3)), 0.0); }`;

export interface Bab { group: Group; leaves: [Group, Group]; lamp: Group; /** L-mdina (R): 6 lou7at we7da t7t we7da */ city: Texture; /** Dell n-nafoura 3la l-ard */ shade: Texture; settled: () => void; revive: () => Promise<() => void>; unit: (k: number, at: Vector3) => void }
export const makeBab = (renderer: WebGLRenderer, scene: Scene, { pics, glb }: BabNet, G: BabUniforms, vert: string, keep: Keep, drops: number): Bab => {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), texs: [number, Texture][] = [], load = texOf(keep, aniso), note = (i: number, t: Texture) => { texs.push([i, t]); return t; }, tex = (i: number, o: { srgb?: boolean; tile?: number } = {}) => note(i, load(pics[i], o)), own = { uUnit: { value: 100 }, uLampAt: { value: new Vector3() } };
  room(renderer, scene, pics[6], keep); scene.environmentIntensity = 0.62; scene.environmentRotation.y = 1.55; const key = new DirectionalLight(0xffe2b8, 1.7); key.position.set(-3.4, 4.4, 3.2); scene.add(key);
  const grey = (i: number) => { const t = keep(new Texture(pics[i])); t.format = RedFormat; t.anisotropy = aniso; t.needsUpdate = true; return note(i, t); };
  const inside = { stencilWrite: true, stencilRef: 1, stencilFunc: EqualStencilFunc };
  const kit = (baked: Texture, leaf: boolean) => {
    const lit = litKit({ uniforms: { ...G, ...own }, light: LIGHT(leaf), baked, keep, direct: "*= 0.0" });
    return (m: MeshStandardMaterial, from: Bake, x: LitExtra = {}) => { const r = lit(m, from, x), was = r.onBeforeCompile; r.onBeforeCompile = (s, g) => { was.call(r, s, g); s.fragmentShader = s.fragmentShader.replace("material.diffuseColor * E", "material.diffuseColor * (1.0 - 0.80 * metalnessFactor) * E").replace("#include <tonemapping_fragment>", "").replace("#include <colorspace_fragment>", OUT); }; return r; };
  };
  const litF = kit(tex(1), false), litL = kit(tex(0), true), geo = geoOf(glb, keep), wmap = tex(4, { srgb: true, tile: TILE }), wnor = tex(5, { tile: TILE });
  const brass = (l: typeof litF, more: LitExtra = {}) => l(new MeshStandardMaterial({ color: new Color(0.56, 0.31, 0.085), metalness: 1, roughness: 0.24, side: DoubleSide }), "vert", { ...more, body: `diffuseColor.rgb *= mix(vec3(1.0), vec3(0.34, 0.24, 0.14), max(-wear_, 0.0)); diffuseColor.rgb += vec3(0.12, 0.09, 0.04) * max(wear_, 0.0); ${more.body ?? ""}`, rough: "roughness + 0.30 * max(-wear_, 0.0)" });
  const tile = () => litF(new MeshStandardMaterial(), "vert", { head: "varying float vTone;", vert: "vTone = aBake.a;", body: GLAZE, rough: "c_ > 2.5 ? 0.26 : 0.12 + 0.18 * r_ + 0.3 * max(-wear_, 0.0)", metal: "c_ > 2.5 ? 1.0 : 0.0" });
  const M = {
    // Khett n-nhar: li daz mn n-nhar kay-dwi
    rail: brass(litF, { head: "varying float vS; uniform float uDone, uDir; uniform vec3 uSunCol;", vert: "vS = uv.x;", body: "float s_ = uDir > 0.0 ? vS : 1.0 - vS, on_ = smoothstep(uDone + 0.004, uDone - 0.004, s_) * step(0.002, uDone); totalEmissiveRadiance += vec3(1.0, 0.60, 0.20) * 0.17 * on_ + uSunCol * exp(-abs(s_ - uDone) * 70.0) * 0.5 * step(0.002, uDone);" }),
    gold: brass(litF), goldO: brass(litF), goldL: brass(litL), tile: tile(), basin: tile(),
    stuc: litF(new MeshStandardMaterial({ color: new Color(0.62, 0.53, 0.38), roughness: 0.85 }), "vert", { body: "diffuseColor.rgb *= 1.0 - 0.45 * max(-wear_, 0.0);" }),
    // Gebs f l-jidar, rkham memsou7 f d-derja
    base: litF(new MeshStandardMaterial({ color: new Color(0.62, 0.55, 0.42), roughness: 0.8 }), "map", { head: "varying float vY;", vert: "vY = position.y;", body: `float m_ = step(vY, ${(-BAB_H / 2 + 0.31).toFixed(3)}); diffuseColor.rgb *= (1.0 - 0.45 * max(-wear_, 0.0)) * mix(vec3(1.0, 0.96, 0.90), vec3(1.0), m_);`, rough: "mix(0.86, 0.30 + 0.3 * max(-wear_, 0.0), m_)" }),
    stone: litF(new MeshStandardMaterial({ color: new Color(0.60, 0.56, 0.46), roughness: 0.34 }), "map", { body: "diffuseColor.rgb *= 1.0 - 0.45 * max(-wear_, 0.0);" }),
    wood: woodOf(litL, wmap, wnor)("map"), carv: woodOf(litL, wmap, wnor)("vert"),
    enam: litL(new MeshStandardMaterial({ color: new Color(0.006, 0.105, 0.055), roughness: 0.30 }), "map", { body: "diffuseColor.rgb *= 1.0 - 0.5 * max(-wear_, 0.0);" }),
    glass: litF(new MeshStandardMaterial({ color: new Color(0.5, 0.26, 0.08), roughness: 0.25, side: DoubleSide }), "vert", { body: "totalEmissiveRadiance += vec3(1.0, 0.56, 0.18) * (0.55 + 1.6 * uNight);" }),
  };
  const mk = (fragmentShader: string, o: object = {}, v = vert, u: U = {}) => keep(new ShaderMaterial({ vertexShader: v, fragmentShader, uniforms: { ...G, ...own, ...u }, ...inside, ...o }));
  Object.entries(M).forEach(([k, m]) => { if (!["rail", "gold", "tile", "base"].includes(k)) Object.assign(m, inside); });
  const group = new Group(), swing = [new Group(), new Group()] as [Group, Group], lamp = new Group();
  const put = (n: string, m: MeshStandardMaterial | ShaderMaterial, into: Group, order: number) => { const { g, m: at } = geo(n), o = new Mesh(g, m); o.applyMatrix4(at); o.frustumCulled = false; o.renderOrder = order; into.add(o); return o; };
  // L-9eta3 li fihom ktaba b `position` f sh-shader: float
  (["fbase", "nwat"] as const).forEach((n) => { const { g, m } = geo(n); settle(g, m); });
  put("frail", M.rail, group, 6); put("fgold", M.gold, group, 6); put("ftile", M.tile, group, 6); put("fstuc", M.stuc, group, 5);
  const base = new Mesh(geo("fbase").g, M.base); base.frustumCulled = false; base.renderOrder = 6; group.add(base);
  put("nston", M.stone, group, 4); put("ntile", M.basin, group, 4);
  const water = new Mesh(geo("nwat").g, mk(WATER_F)); water.frustumCulled = false; water.renderOrder = 4; group.add(water);
  const half = new Group(); put("lwood", M.wood, half, 4); put("lenam", M.enam, half, 4); put("lcarv", M.carv, half, 4); put("lgold", M.goldL, half, 4);
  const other = half.clone(); other.scale.x = -1; swing[0].add(half); swing[1].add(other); swing[0].position.set(-BAB_W / 2, 0, HINGE); swing[1].position.set(BAB_W / 2, 0, HINGE); group.add(...swing);
  put("ogold", M.goldO, lamp, 5); put("oglass", M.glass, lamp, 5); lamp.position.set(0, 1.93, -0.25); group.add(lamp);
  const glowG = keep(new BufferGeometry()); { const s = 0.62; glowG.setAttribute("position", new BufferAttribute(new Float32Array([-s, -s, 0, s, -s, 0, s, s, 0, -s, s, 0]), 3)); glowG.setAttribute("normal", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); glowG.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); glowG.setIndex([0, 1, 2, 0, 2, 3]); }
  const airy = { transparent: true, premultipliedAlpha: true, depthWrite: false };
  const glow = new Mesh(glowG, mk(GLOW_F, airy)); glow.position.set(0, -0.54, 0.16); glow.frustumCulled = false; glow.renderOrder = 7; lamp.add(glow);
  if (drops) { const g = keep(new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array(drops * 3), 3)); g.setAttribute("aR", new BufferAttribute(new Float32Array(drops * 4).map((_, i) => (i % 4 === 3 ? ((i >> 2) % 5 ? 1 : 0) : Math.random())), 4)); const p = new Points(g, mk(DROP_F, airy, DROP_V)); p.frustumCulled = false; p.renderOrder = 7; group.add(p); }
  /** Mor l-upload t-tsawer l-mfekkin ma b9aw y-sel7ou; ila l-jihaz rma l-contexte, kan-jibohom mn l-cache */
  const settled = () => forget(pics), revive = async () => { const again = await Promise.all(NAMES.map(photo)); texs.forEach(([i, t]) => { t.source.data = again[i]; t.needsUpdate = true; }); return () => forget(again); };
  return { group, leaves: swing, lamp, city: grey(3), shade: grey(2), settled, revive, unit: (k, at) => { own.uUnit.value = k; group.scale.setScalar(k); own.uLampAt.value.set(at.x, at.y + 1.38 * k, at.z - 0.25 * k); } };
};
