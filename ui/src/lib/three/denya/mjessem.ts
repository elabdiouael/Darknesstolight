// "L-mjessem": bni m-sawb f Blender (tools/denya): l-chkel (glb), l-lewn, n-n9ch + lem3a, w d-dow m7soub b chou3a3 f Cycles (sma, fnanes, dow li kay-n9ez).
// L-page kat-zid ghir li kay-t-7errek: ch-chems, d-dell, l-lil, ch-chrajem. T-tsawer kay-dkhlou l-GPU merra we7da w kay-t-msa7o mn la mémoire.
import { BufferAttribute, BufferGeometry, Camera, DataTexture, DoubleSide, InterleavedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, RGFormat, Scene, ShaderMaterial, Texture, Vector3, WebGLRenderTarget, WebGLRenderer, type IUniform } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { DELL, HEAVEN, HGLSL } from "./glsl";
import { WARM } from "./khebz";

export const image = (src: string, tries = 3): Promise<HTMLImageElement> => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.decoding = "async"; im.onload = () => ok(im); im.onerror = () => no(new Error(src)); im.src = src; }).catch((e) => { if (tries < 2) throw e; return new Promise<void>((go) => setTimeout(go, 700)).then(() => image(src, tries - 1)); });
const pics = async (path: string) => { const [c, n, l] = await Promise.all(["c", "n", "l"].map((k) => image(`${path}-${k}.webp`))); return { c, n, l }; };
const retry = <T,>(f: () => Promise<T>, n = 3): Promise<T> => f().catch((e) => { if (n < 2) throw e; return new Promise<void>((go) => setTimeout(go, 700)).then(() => retry(f, n - 1)); });
export interface Cooked { path: string; glb: GLTF; c: HTMLImageElement; n: HTMLImageElement; l: HTMLImageElement }
/** Bda y-telecharger; `path` bla extension (matalan "/salat/triya") */
/** Nouskha m-dghouta b gzip (3 merrat khef) ila l-navigateur kay-3ref y-7ell-ha, sinon l-GLB nefso */
const glb_ = async (path: string): Promise<GLTF> => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); if (typeof DecompressionStream === "undefined") return loader.loadAsync(`${path}.glb`);
  const res = await fetch(`${path}.glb.gz`); if (!res.ok || !res.body) return loader.loadAsync(`${path}.glb`); const raw = await res.arrayBuffer(), two = new Uint8Array(raw, 0, 2), ready = two[0] === 0x1f && two[1] === 0x8b ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : raw; return loader.parseAsync(ready, "");
};
export const cooked = async (path: string): Promise<Cooked> => { const [glb, p] = await Promise.all([retry(() => glb_(path)), pics(path)]); return { path, glb, ...p }; };

type Any = BufferAttribute | InterleavedBufferAttribute;
/** Mn l-GLB (m-dghout) l geometrie khfifa: blassa 12 octets, jiha 4, tangente 4, uv + uv d d-dow 8 */
export const unpack = (glb: GLTF, name: string): BufferGeometry | null => {
  const o = glb.scene.getObjectByName(name) as Mesh | undefined; if (!o) return null; o.updateMatrixWorld(true); const s = o.geometry as BufferGeometry, at = (k: string) => s.attributes[k] as Any | undefined, p = at("position")!, n = at("normal")!, t = at("tangent"), a = at("uv")!, b = at("uv1"), m = at("_am"), N = p.count, g = new BufferGeometry(), v = new Vector3();
  const P = new Float32Array(N * 3), D = new Int8Array(N * 4); for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.set([v.x, v.y, v.z], i * 3); D.set([n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, 0], i * 4); } g.setAttribute("position", new BufferAttribute(P, 3)); g.setAttribute("normal", new BufferAttribute(D, 4, true));
  if (t && b) { const T = new Int8Array(N * 4), Q = new Uint16Array(N * 4), q = (x: number) => Math.max(0, Math.min(65535, Math.round(x * 65535))); for (let i = 0; i < N; i++) { T.set([t.getX(i) * 127, t.getY(i) * 127, t.getZ(i) * 127, Math.sign(t.getW(i)) * (Math.abs(t.getW(i)) < 0.75 ? 64 : 127)], i * 4); Q.set([q(a.getX(i)), q(a.getY(i)), q(b.getX(i)), q(b.getY(i))], i * 4); } g.setAttribute("aT", new BufferAttribute(T, 4, true)); g.setAttribute("aQ", new BufferAttribute(Q, 4, true)); }
  if (m) { const A = new Float32Array(N * 4), U = new Float32Array(N * 2); for (let i = 0; i < N; i++) { A.set([m.getX(i), m.getY(i), m.getZ(i), m.getW(i)], i * 4); U.set([a.getX(i), a.getY(i)], i * 2); } g.setAttribute("aM", new BufferAttribute(A, 4)); g.setAttribute("uv", new BufferAttribute(U, 2)); }
  const ix = s.index!, I = N < 65536 ? new Uint16Array(ix.count) : new Uint32Array(ix.count); for (let i = 0; i < ix.count; i++) I[i] = ix.getX(i); g.setIndex(new BufferAttribute(I, 1)); s.dispose(); return g;
};

const COPY = "varying vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
export interface Skin { u: { uBake: IUniform; uBump: IUniform; uDow: IUniform }; again: () => void; dispose: () => void }
/** T-tsawer: lewn + lem3a f we7da (RGBA), n-n9ch f we7da b jouj 9nawat, d-dow f we7da bla mipmaps. `size`, `fine`: l-kobr f l-GPU */
export const skin = (renderer: WebGLRenderer, s: Cooked, o: { size: number; fine: number }): Skin => {
  const most = renderer.capabilities.maxTextureSize, make = (n: number, two: boolean) => new WebGLRenderTarget(n, n, { depthBuffer: false, format: two ? RGFormat : RGBAFormat, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: Math.min(o.size > 2048 ? 8 : 4, renderer.capabilities.getMaxAnisotropy()) }), side = (im: HTMLImageElement, n: number) => Math.min(n, most, im.naturalWidth || n), col = make(side(s.c, o.size), false), nor = make(side(s.n, o.fine), true), dow = { value: null as Texture | null }; let gone = false;
  const paint = (c: HTMLImageElement, n: HTMLImageElement, l: HTMLImageElement) => {
    const tex = (im: HTMLImageElement, mip: boolean) => { const t = new Texture(im); t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true; return t; }, small = (im: HTMLImageElement, to: number) => im.naturalWidth > to, C = tex(c, small(c, col.width)), N = tex(n, small(n, nor.width)), scene = new Scene(), cam: Camera = new OrthographicCamera(), g = new PlaneGeometry(2, 2), was = renderer.getRenderTarget();
    ([[col, "gl_FragColor = vec4(texture2D(uC, vU).rgb, texture2D(uN, vU).b);"], [nor, "gl_FragColor = vec4(texture2D(uN, vU).rg, 0.0, 1.0);"]] as const).forEach(([to, f]) => { const mat = new ShaderMaterial({ uniforms: { uC: { value: C }, uN: { value: N } }, vertexShader: COPY, fragmentShader: `varying vec2 vU; uniform sampler2D uC, uN; void main() { ${f} }`, depthTest: false, depthWrite: false }), m = new Mesh(g, mat); m.frustumCulled = false; scene.clear(); scene.add(m); renderer.setRenderTarget(to); renderer.render(scene, cam); mat.dispose(); });
    renderer.setRenderTarget(was); g.dispose(); C.dispose(); N.dispose(); dow.value?.dispose(); const L = tex(l, false); renderer.initTexture(L); dow.value = L; [c, n, l].forEach((im) => { im.onload = im.onerror = null; im.src = "data:image/gif;base64,R0lGODlhAQABAAAAACw="; }); // l-GPU 3endo n-nouskha dyalo
  };
  paint(s.c, s.n, s.l);
  return { u: { uBake: { value: col.texture }, uBump: { value: nor.texture }, uDow: dow }, /** l-context t-rejje3: t-tsawer mn l-cache d l-navigateur */ again: () => { void pics(s.path).then(({ c, n, l }) => { if (!gone) paint(c, n, l); }, () => {}); }, dispose: () => { gone = true; col.dispose(); nor.dispose(); dow.value?.dispose(); } };
};

/** 7jer, zellige, 9ermoud, khcheb: kolchi f modda we7da. `world`: matrice (instances) */
export const castMaterial = (uniforms: Record<string, IUniform>, o: { head?: string; glow?: string; vert?: string; vertHead?: string; world?: string; out?: string } = {}) =>
  new ShaderMaterial({
    uniforms, side: DoubleSide, defines: { FINE: "" },
    vertexShader: /* glsl */ `
attribute vec4 aT, aQ; varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vL; ${o.vertHead ?? ""}
void main() { vB = aQ.xy; vL = aQ.zw; vec3 p = position; ${o.vert ?? ""} vO = p; mat4 m_ = ${o.world ?? "modelMatrix"}; vec4 w = m_ * vec4(p, 1.0); vP = w.xyz; mat3 r = mat3(m_); vN = r * normal; vT = r * aT.xyz; vS = cross(vN, vT) * sign(aT.w) * sign(determinant(r)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
${HGLSL}
${DELL}
${HEAVEN}
varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vL; uniform sampler2D uBake, uBump, uDow; uniform float uLampK; ${o.head ?? ""}
void main() {
  vec4 t = texture2D(uBake, vB); vec2 b = uEco > 0.5 ? vec2(0.5) : texture2D(uBump, vB).rg; vec3 l = texture2D(uDow, vL).rgb, col = t.rgb * t.rgb, e = vec3(0.0), V = normalize(cameraPosition - vP), G = normalize(vN), N; float gloss = t.a, side = dot(G, V) < 0.0 ? -1.0 : 1.0; l *= l;
  vec2 s = (b - 0.5) / 0.3; N = normalize(G + normalize(vT) * s.x + normalize(vS) * s.y) * side; G *= side; ${o.glow ?? ""}
  float sky = l.r * 1.15, sun = max(dot(N, uSun), 0.0), sh = max(dot(G, uSun), 0.0) > 0.0 ? shaded(vP, G) * smoothstep(0.0, 0.10, dot(G, uSun)) : 0.0;
  vec3 L = uSunCol * (sun * sh + l.b * 0.70) + mix(uFloor, uSky, N.y * 0.5 + 0.5) * sky * 1.05 + ${WARM} * l.g * uLampK * 1.5 * (0.70 + 0.30 * dot(N, G)), c = col * L + e;
  if (uEco < 0.5 && gloss > 0.05) { vec3 R = reflect(-V, N), H = normalize(uSun + V); float f = min(0.045 + 0.955 * pow(1.0 - max(dot(N, V), 0.0), 5.0), 0.12 + 0.88 * pow(1.0 - max(dot(G, V), 0.0), 5.0)), nh = max(dot(N, H), 0.0); R.y = max(R.y, 0.02); c += gloss * (veil(R) * f * min(sky, 1.0) * 0.9 + uSunCol * sh * (pow(nh, 160.0) * 1.7 + pow(nh, 28.0) * 0.10) * (0.4 + f)); }
  ${o.out ?? "gl_FragColor = vec4(ton(c), 1.0);"}
}`,
  });
/** Deffat (instances): khcheb m-3echche9 m-sbough. aOn.x = l-bit dawi (mli kat-t-7ell), aOn.y = d-dow kay-khrej mn l-khwa bin l-3wad. D-dow dyalhom ma m-khebbi-ch f t-tsswira (kay-t-7errkou) */
export const SHUTTER = { vertHead: "attribute vec2 aOn; varying vec2 vOn;", vert: "vOn = aOn;", world: "modelMatrix * instanceMatrix", head: "varying vec2 vOn;", glow: "l = vec3(0.62, 0.05, 0.12); float hole_ = smoothstep(0.10, 0.02, gloss); e += col * vec3(1.0, 0.62, 0.25) * vOn.x * 2.2 * (0.4 + 0.6 * abs(N.x)) + hole_ * vec3(1.0, 0.56, 0.18) * vOn.y * 1.5;" };
/** Dow m-3tel: bla tsswira (matalan wra9 bo7dhom) */
export const plainLight = () => { const t = new DataTexture(new Uint8Array([235, 0, 90, 255]), 1, 1, RGBAFormat); t.needsUpdate = true; return t; };
