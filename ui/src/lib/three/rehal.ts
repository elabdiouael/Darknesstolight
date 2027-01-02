// L-kersi d l-mushaf w t-tabla dyalo (l'accueil), mn Blender (tools/bab/modelr.py): jouj lou7at m-3echqin b nefs l-khecba, n7as, zellij, w tasbi7 7da l-ktab.
//  - D-dow m7soub men 9bel jouj merrat (l-ktab mesdoud / me7loul) w kan-khelltohom m3a l-7alla. L-ktab b rasso b9a 7ay: wra9ou kay-t-9elleb (mushaf3d.ts).
import { Color, Group, Mesh, MeshStandardMaterial, WebGLRenderer } from "three";
import { TILE, type Bake, type Keep, type LitExtra, album, brassOf, geoOf, litKit, model, photo, woodOf } from "./dow";

const NAMES = ["kdow.webp", "khcheb.webp", "khcheb-n.webp", "jeld.webp"];
export const rehalNet = () => Promise.all([Promise.all(NAMES.map(photo)), model("rehal.glb")]);
export type RehalNet = Awaited<ReturnType<typeof rehalNet>>;

const LIGHT = /* glsl */ `uniform float uTurn, uBeam; varying vec3 vAt;
  vec3 dow(vec3 k) { float d = length(vAt - vec3(0.0, 0.35, 0.0)); return k.r * k.r * 2.6 * vec3(1.0, 0.85, 0.66) * 0.80 + vec3(1.0, 0.66, 0.30) * uBeam * (0.4 + 0.6 * clamp(k.b * 2.0, 0.0, 1.0)) * 0.42 / (0.35 + d * d); }`;
/** Zellij: 0 = laymouni fate7, 1 = zmerred, 2 = khder ghame9, 3 = dhab */
const GLAZE = /* glsl */ `float c_ = floor(vTone * 8.0), r_ = fract(vTone * 8.0); vec3 z_ = c_ < 0.5 ? vec3(0.66, 0.60, 0.45) : c_ < 1.5 ? vec3(0.004, 0.135, 0.066) : c_ < 2.5 ? vec3(0.003, 0.036, 0.024) : vec3(0.62, 0.36, 0.10); diffuseColor.rgb = z_ * (0.70 + 0.60 * r_) * (1.0 - 0.40 * max(-wear_, 0.0)) + vec3(0.05, 0.04, 0.03) * max(wear_, 0.0);`;

export const makeRehal = (renderer: WebGLRenderer, [pics, glb]: RehalNet, keep: Keep) => {
  const { tex, settled, revive } = album(NAMES, pics, keep, Math.min(8, renderer.capabilities.getMaxAnisotropy())), u = { uTurn: { value: 0 }, uBeam: { value: 0 } };
  const base = litKit({ uniforms: u, light: LIGHT, baked: tex(0), keep, direct: "*= 0.0" });
  // R = mesdoud, G = me7loul
  const lit = (m: MeshStandardMaterial, from: Bake, x: LitExtra = {}) => { const k = from === "map" ? "texture2D(uBake, vLm)" : "vBk"; return base(m, from, { ...x, read: `vec3(mix(${k}.r, ${k}.g, uTurn), 0.0, ${k}.b)` }); };
  const geo = geoOf(glb, keep), wood = woodOf(lit, tex(1, { srgb: true, tile: TILE }), tex(2, { tile: TILE })), flat = wood("map"), carved = wood("vert"), brass = brassOf(lit), group = new Group();
  const put = (n: string, m: MeshStandardMaterial) => { const { g, m: at } = geo(n), o = new Mesh(g, m); o.applyMatrix4(at); group.add(o); };
  put("rwood", flat); put("rtab", flat); put("rcarv", carved); put("rgold", brass); put("rtgold", brass);
  put("rtile", lit(new MeshStandardMaterial(), "vert", { head: "varying float vTone;", vert: "vTone = aBake.a;", body: GLAZE, rough: "c_ > 2.5 ? 0.26 : 0.12 + 0.18 * r_ + 0.3 * max(-wear_, 0.0)", metal: "c_ > 2.5 ? 1.0 : 0.0" }));
  put("rbead", lit(new MeshStandardMaterial({ color: new Color(0.115, 0.022, 0.010), roughness: 0.20 }), "vert", { body: "diffuseColor.rgb *= 1.0 + 0.4 * wear_;" }));
  put("rsilk", lit(new MeshStandardMaterial({ color: new Color(0.004, 0.115, 0.055), roughness: 0.55 }), "vert", { body: "diffuseColor.rgb *= 0.75 + 0.9 * max(wear_, 0.0) + 0.25 * (1.0 + min(wear_, 0.0));" }));
  return { group, /** 7bibat d l-jeld (normale f RG) */ leather: (tile: number) => tex(3, { tile }), pose: (open: number, beam: number) => { u.uTurn.value = open; u.uBeam.value = beam; }, settled, revive };
};
