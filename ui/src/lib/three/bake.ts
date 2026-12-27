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

/** Li 7ay f tilifoun: n7as (n3ikas mebni f tsswira sghira = matcap), dow d ch-chrajem w l-ma. extra: ids zaydin */
export const liveMaterial = (uniforms: Record<string, IUniform>, o: { head?: string; extra?: string; post?: string; vert?: string; vertHead?: string } = {}) =>
  new ShaderMaterial({
    uniforms, side: DoubleSide,
    vertexShader: /* glsl */ `
attribute vec4 aM; uniform vec3 uSun, uSunCol, uSky, uFloor; varying vec3 vP, vN, vO, vDay, vAmb; varying vec2 vUv; varying vec4 vM; ${o.vertHead ?? ""}
void main() { vM = aM; vUv = uv; vec3 p = position; ${o.vert ?? ""} vO = p; vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec3 V = cameraPosition - vP; if (dot(vN, V) < 0.0) vN = -vN; vDay = uSunCol * max(dot(vN, uSun), 0.0); vAmb = mix(uFloor, uSky, vN.y * 0.5 + 0.5) * aM.w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
${GLSL}
varying vec3 vP, vN, vO, vDay, vAmb; varying vec2 vUv; varying vec4 vM; uniform vec3 uSun, uSunCol, uSky, uFloor; uniform sampler2D uShine; uniform float uTime, uNight, uLit[16]; ${o.head ?? ""}
void main() {
  float id = vM.x; vec2 p = vUv; vec3 c, e = vec3(0.0), V = normalize(cameraPosition - vP);
  if (id < 3.5) { vec3 R = reflect(-V, vN); c = texture2D(uShine, R.xy * 0.5 + 0.5).rgb; c *= c * 2.2 * (1.0 + 0.35 * uNight) * (0.55 + 0.5 * (vDay.g * 0.8 + vAmb.g)); }
  else if (id < 4.5) { c = vec3(0.020, 0.030, 0.020) * vAmb; float on = uLit[int(vM.y + 0.5)], q = 1.0 / (1.0 + max(p.y, 0.0) * 9.0); e = mix(vec3(1.0, 0.50, 0.13), vec3(1.0, 0.66, 0.28), clamp(on - 1.0, 0.0, 1.0)) * on * (0.72 + 0.75 * q * q); }
  else if (id < 6.5) { float t = uTime * 0.9, a = sin(p.x * 61.0 + t * 2.0) + sin(p.y * 53.0 - t * 1.7 + p.x * 20.0), b = sin(p.y * 67.0 + t * 1.5) + sin(p.x * 47.0 + p.y * 31.0 - t); vec3 N = normalize(vN + vec3(a, 0.0, b) * 0.07), R = reflect(-V, N); float f = 1.0 - max(dot(N, V), 0.0); c = vec3(0.010, 0.130, 0.105) * (vDay + vAmb); e = mix(uFloor, uSky, R.y * 0.5 + 0.5) * (0.35 + 0.65 * f * f * f) * 0.8; float s = max(dot(N, normalize(uSun + V)), 0.0); s *= s; s *= s; s *= s; s *= s; s *= s; c += uSunCol * s * 0.9; }
  ${o.extra ?? ""}
  ${o.post ?? ""}
  gl_FragColor = vec4(ton(c + e), 1.0);
}`,
  });
/** N3ikas d n-n7as (kit.ts: env) mebni merra we7da: tsswira 64 px b jihet R (xy) */
export const bakeShine = (renderer: WebGLRenderer) => {
  const target = new WebGLRenderTarget(64, 64, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }), uniform = { value: target.texture as unknown };
  const again = () => { const mat = new ShaderMaterial({ vertexShader: "varying vec2 vUv; void main() { vUv = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: `${GLSL} varying vec2 vUv; void main() { vec2 q = vUv; float l = min(length(q), 0.999); q *= l / max(length(q), 1e-4); vec3 R = vec3(min(q.x, 0.62), q.y, sqrt(1.0 - l * l)); gl_FragColor = vec4(sqrt(env(R, 0.45) * BRASS / 2.2), 1.0); }`, depthTest: false, depthWrite: false }), g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const scene = new Scene(), mesh = new Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh); const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.render(scene, new Camera()); renderer.setRenderTarget(was); mat.dispose(); g.dispose(); };
  again(); return { uniform, again, dispose: () => target.dispose() };
};
