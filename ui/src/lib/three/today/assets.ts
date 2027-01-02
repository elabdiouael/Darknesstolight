// Tsawer w l-modèle d "L-yawm" mn Blender (tools/yawm): zellij l-7it, wejh s-sekka, lwa7 l-msid. Kol renderer 3ndo nosskha wa7da d kol teswira.
import { LinearMipmapLinearFilter, RedFormat, RepeatWrapping, SRGBColorSpace, Texture, WebGLRenderer } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { model, photo } from "../dow";
import { dense } from "../nap";

type Pic = "jidar" | "jidar-m" | "sekka" | "mdina" | "khcheb" | "khcheb-n" | "selsal";
const pics = new Map<Pic, HTMLImageElement>(), coming = new Map<string, Promise<unknown>>(), shelf = new WeakMap<WebGLRenderer, Map<Pic, Texture>>();
let pieces: GLTF | null = null;
/** Merra wa7da l kolchi; ila r-réseau ma-khdamch, l-merra jaya kay-t-3awd */
const once = (k: string, f: () => Promise<unknown>) => { let p = coming.get(k); if (!p) { p = f().catch((e) => { coming.delete(k); throw e; }); coming.set(k, p); } return p; };
export const yawmGlb = () => once("glb", async () => { pieces = await model("yawm.glb"); }).then(() => pieces!);
/** L-7it (l kol 9et3a) + li khass had l-9et3a */
export const ready = (...more: Pic[]) => Promise.all((["jidar", "jidar-m", ...more] as Pic[]).map((n) => once(n, async () => { pics.set(n, await photo(`${n}.webp`)); })));
export const pic = (r: WebGLRenderer, n: Pic) => {
  let all = shelf.get(r); if (!all) shelf.set(r, all = new Map());
  let t = all.get(n); if (t) return t;
  all.set(n, t = new Texture(pics.get(n))); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = Math.min(dense() ? 4 : 8, r.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
  if (n === "mdina") t.format = RedFormat; if (n === "khcheb" || n === "selsal") t.colorSpace = SRGBColorSpace;
  return t;
};
