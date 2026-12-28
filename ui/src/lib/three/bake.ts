// "L-khebz": l-maquette d Mason kat-t-tebkh merra we7da f tsswira (zellige, tadelakt, 9ermoud, khcheb...), w mn b3d kol frame = 9raya we7da mn t-tsswira + dow.
// Nefs l-chkel, walakin l-shader khfif b bezzaf: hadchi li kay-khelli maquette kbira smooth f tele d3if (w f PC bla carte graphique).
//  - Li kay-t-beddel (n7as, dow d ch-chrajem, l-ma) kay-b9a b l-shader d l-m3allem (geometrie `live`)
//  - D-dow kay-t-7seb f les sommets (l-7yout msettaḥin), d-dell ghir f l-pixel
import { BufferAttribute, BufferGeometry, Camera, DoubleSide, IUniform, LinearFilter, LinearMipmapLinearFilter, Mesh, Scene, ShaderMaterial, WebGLRenderTarget, WebGLRenderer } from "three";
import { GLSL } from "./kit";
import { MAT, Mason, SUNLIGHT, masonFrag } from "./mason";

const LIVE: readonly number[] = [MAT.brass, MAT.glow, MAT.water];
export interface Baked { /** li matboukh */ geo: BufferGeometry; /** li 7ay (n7as, dow, ma...) */ live: BufferGeometry; uniform: IUniform; /** contexte daya3: n-3awdou */ again: () => void; dispose: () => void }

/** full: l-geometrie kamla (l-dell kay-sta3melha). live: ids zaydin li ma kay-t-tebkho-ch */
export const bakeMason = (renderer: WebGLRenderer, m: Mason, full: BufferGeometry, o: { size: number; uniforms: Record<string, IUniform>; head?: string; extra?: string; live?: readonly number[]; weight?: (n: readonly [number, number, number], at: readonly [number, number, number]) => number }): Baked => {
  const alive = (id: number) => LIVE.includes(id) || !!o.live?.includes(id), { aB, rects } = m.atlas(o.size, alive, o.weight ?? (() => 1)), split = (keep: boolean) => { const g = new BufferGeometry(), src = full.index!.array, id = full.attributes.aM, ix: number[] = []; for (const k of ["position", "normal", "uv", "aM"]) g.setAttribute(k, full.attributes[k] as BufferAttribute); g.setAttribute("aB", aB); for (let i = 0; i < src.length; i += 3) if (alive(id.getX(src[i])) === keep) ix.push(src[i], src[i + 1], src[i + 2]); g.setIndex(ix); return g; };
  const target = new WebGLRenderTarget(o.size, o.size, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: o.size > 2048 ? 4 : 2 }), uniform = { value: target.texture as unknown };
  const oven = () => {
    const mat = new ShaderMaterial({ vertexShader: "attribute vec4 aM; varying vec3 vP, vN, vO; varying vec2 vUv; varying vec4 vM; void main() { vM = aM; vUv = uv; vP = vO = vec3(uv, 0.0); vN = vec3(0.0, 0.0, 1.0); gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: masonFrag({ bake: true, head: o.head, extra: o.extra }), uniforms: o.uniforms, depthTest: false, depthWrite: false, side: DoubleSide }), scene = new Scene(), mesh = new Mesh(rects, mat); mesh.frustumCulled = false; scene.add(mesh);
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.render(scene, new Camera()); renderer.setRenderTarget(was); mat.dispose();
  };
  oven();
  return { geo: split(false), live: split(true), uniform, again: oven, dispose: () => { target.dispose(); rects.dispose(); } };
};

/** L-modda l-khfifa. glow: chi dow zayed (col, e, vM, vUv mewjoudin). vert: kay-9der y-beddel `p` (blassa) */
export const bakedMaterial = (uniforms: Record<string, IUniform>, o: { head?: string; glow?: string; vert?: string; vertHead?: string; /** dell rtab (9 n9at) */ fine?: boolean; /** InstancedMesh */ many?: boolean } = {}) =>
  new ShaderMaterial({
    uniforms, side: DoubleSide, defines: o.fine ? { FINE: "" } : {},
    vertexShader: /* glsl */ `
attribute vec4 aM; attribute vec2 aB; uniform vec3 uSun, uSunCol, uSky, uFloor; varying vec3 vP, vN, vO, vDay, vAmb; varying vec2 vB, vUv; varying vec4 vM; ${o.vertHead ?? ""}
void main() {
  vM = aM; vB = aB; vUv = uv; vec3 p = position; mat4 M_ = modelMatrix${o.many ? " * instanceMatrix" : ""}; ${o.vert ?? ""} vO = p; vec4 w = M_ * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(M_) * normal); if (dot(vN, cameraPosition - vP) < 0.0) vN = -vN;
  vDay = uSunCol * max(dot(vN, uSun), 0.0); vAmb = mix(uFloor, uSky, vN.y * 0.5 + 0.5) * aM.w; gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: /* glsl */ `
${GLSL}
${SUNLIGHT}
varying vec3 vP, vN, vO, vDay, vAmb; varying vec2 vB, vUv; varying vec4 vM; uniform sampler2D uBake; ${o.head ?? ""}
void main() {
  vec4 t = texture2D(uBake, vB); vec3 col = t.rgb * t.rgb, e = vec3(0.0); float sh = vDay.g > 0.004 ? shaded(vP, vN) : 0.0, id = vM.x; ${o.glow ?? ""}
  vec3 c = col * (vDay * sh + vAmb) + e;
  if (t.a > 0.25 && sh > 0.0) { float s = max(dot(vN, normalize(uSun + normalize(cameraPosition - vP))), 0.0); s *= s; s *= s; s *= s; s *= s; c += uSunCol * (sh * t.a * 0.6) * s * s; }
  gl_FragColor = vec4(ton(c), 1.0);
}`,
  });

