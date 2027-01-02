// "L-film": r-rasm d d-denya kamla b HDR, w mn b3d l-3adasa: n3ikas f l-ma, bloom, chou3a3 d ch-chems, t-ton d s-sinima, vignette.
// Kolchi wa9ef = tsswira wa7da kamla kat-t-7fed, w `ripple` kay-khelli ghir l-ma w n-njoum y-t-7errkou (rasma wa7da khfifa): di99a kamla w 7ayat 7ta f jihaz d3if.
// Niveau (3 .. 0) kay-t-beddel bla ma n-3awdou walou: 3 = kolchi, 2 = n3ikas sgher, 1 = bla n3ikas 7a9i9i (l-ma kay-3kess ghir s-sma), 0 = nichan l l-canvas.
import { BufferAttribute, BufferGeometry, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PerspectiveCamera, Plane, Scene, ShaderMaterial, Texture, UnsignedByteType, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, Matrix4 } from "three";
import { clamp } from "../kit";
import { Air, WAVES } from "./ard";

const V = "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
/** Dual kawase: 5 9rayat f n-nzoul, 8 f t-tlou3 */
const DOWN = "varying vec2 vUv; uniform sampler2D uT; uniform vec2 uPx; uniform float uCut; vec3 s(vec2 o) { vec3 c = texture2D(uT, vUv + o * uPx).rgb; if (uCut > 0.0) { c = min(c, vec3(14.0)); float b = max(c.r, max(c.g, c.b)), k = clamp(b - uCut + 0.35, 0.0, 0.70); k = max(k * k / 1.4, b - uCut) / max(b, 1e-4); c *= k; } return c; } void main() { gl_FragColor = vec4((s(vec2(0.0)) * 4.0 + s(vec2(-1.0, -1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0, 1.0))) / 8.0, 1.0); }";
const UP = "varying vec2 vUv; uniform sampler2D uT, uB; uniform vec2 uPx; uniform float uK; vec3 s(float x, float y) { return texture2D(uT, vUv + vec2(x, y) * uPx).rgb; } void main() { vec3 c = (s(-2.0, 0.0) + s(2.0, 0.0) + s(0.0, 2.0) + s(0.0, -2.0) + 2.0 * (s(-1.0, 1.0) + s(1.0, 1.0) + s(1.0, -1.0) + s(-1.0, -1.0))) / 12.0; gl_FragColor = vec4(texture2D(uB, vUv).rgb + c * uK, 1.0); }";
const RAYS = "varying vec2 vUv; uniform sampler2D uT; uniform vec2 uSunAt; uniform float uK, uAsp; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main() { vec2 d = (uSunAt - vUv) / 22.0, q = vUv + d * h(gl_FragCoord.xy); vec3 c = vec3(0.0); float w = 1.0; for (int i = 0; i < 22; i++) { vec4 t = texture2D(uT, q); c += min(t.rgb, vec3(3.0)) * max(0.0, 1.0 - t.a * 2.0) * w; q += d; w *= 0.955; } vec2 e = (vUv - uSunAt) * vec2(uAsp, 1.0); gl_FragColor = vec4(c / 22.0 * uK * exp(-dot(e, e) * 1.6), 1.0); }";
const FINAL = /* glsl */ `
varying vec2 vUv; uniform sampler2D uT, uBloom, uRays; uniform float uB, uR, uExp, uFade, uH, uVig, uSat, uLow, uTop, uDip, uSharp, uLife, uNow, uThen, uDark; uniform vec2 uOne; uniform vec3 uEye; uniform mat4 uInv; uniform sampler2D uNz;
${WAVES}
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
/** Di99a: kol khett kay-t-7edded 3la 7sab l-contraste dyalo (bla halat 3la li fih b-zaf) */
vec2 gAt; vec3 sq(vec2 o) { vec3 c = texture2D(uT, gAt + o * uOne).rgb; return c / (1.0 + max(c.r, max(c.g, c.b))); }
vec3 crisp(vec3 c) { float b = max(c.r, max(c.g, c.b)); vec3 m = c / (1.0 + b), n = sq(vec2(0.0, 1.0)), s = sq(vec2(0.0, -1.0)), e = sq(vec2(1.0, 0.0)), w = sq(vec2(-1.0, 0.0)), lo = min(m, min(min(n, s), min(e, w))), hi = max(m, max(max(n, s), max(e, w))), k = -uSharp * sqrt(clamp(min(lo, 1.0 - hi) / max(hi, vec3(1e-4)), 0.0, 1.0)); m = clamp((m + (n + s + e + w) * k) / (1.0 + 4.0 * k), 0.0, 0.985); return m / (1.0 - max(m.r, max(m.g, m.b))); }
/** Tsswira wa9fa: l-ma (alpha 0.6) kay-t-7errek b nefs l-mouja, mn nefs l-blassa (bla 9efza) */
vec4 alive(vec4 t) {
  if (abs(t.a - 0.6) < 0.05) {
    vec4 q = uInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(q.xyz / q.w - uEye); if (d.y > -0.002) return t; float s = -uEye.y / d.y, near = 1.0 / (1.0 + s * 0.055); vec2 p = uEye.xz + d.xz * s;
    vec2 o = (waves(p, uNow, near) - waves(p, uThen, near)) * 0.115 * vec2(0.42, 0.95) * (0.35 + 0.65 * near) * min(1.0, 5.0 / s); for (int i = 0; i < 3; i++) { vec4 m = texture2D(uT, vUv + o); if (abs(m.a - 0.6) < 0.05) { gAt = vUv + o; return m; } o *= 0.45; }
  } else if (t.a < 0.02 && uDark > 0.2) { float b = smoothstep(0.25, 0.9, max(t.r, max(t.g, t.b))), r = h(floor(vUv / (uOne * 9.0))); t.rgb *= 1.0 + uDark * b * 0.45 * (sin(uNow * (1.0 + 3.0 * r) + r * 90.0) - sin(uThen * (1.0 + 3.0 * r) + r * 90.0)); }
  return t;
}
void main() {
  gAt = vUv; vec4 t = texture2D(uT, vUv); if (uLife > 0.5) t = alive(t); vec3 c = crisp(max(t.rgb, 0.0)) + texture2D(uBloom, vUv).rgb * uB + texture2D(uRays, vUv).rgb * uR; c *= uExp; vec2 q = vUv - 0.5; c *= 1.0 - uVig * dot(q, q) * 1.5;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, uSat), 0.0); c = film(c * 0.82); c = pow(c, vec3(0.4545)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); c += (h(gl_FragCoord.xy) - 0.5) / 255.0;
  c *= uDip; float a = smoothstep(uLow, uLow + uFade, vUv.y * uH) * (uTop > 0.5 ? smoothstep(0.0, uTop, (1.0 - vUv.y) * uH) : 1.0); gl_FragColor = vec4(c, 1.0) * a;
}`;

export interface Film { level: number; /** cap: l-canvas ma kay-foutch pixel b pixel; l-ba9i (écran 1x) = kan-resmou kbar w kan-seghrou */ size: (w: number, h: number, dpr: number, cap: number) => void; /** Ghir l-ma w n-njoum, fo9 akher tsswira */ ripple: (cam: PerspectiveCamera, now: number, then: number) => boolean; setLevel: (n: number) => void; /** L-mechhed b3id 3la ch-chacha: r-redd d l-mémoire d r-rasm (~70 MB f tilifoun) 7ta l `size` j-jaya */ doze: () => void; render: (scene: Scene, cam: PerspectiveCamera, o: { /** kay-t-khbbaw f l-ma */ hide: { visible: boolean }[]; exposure: number; bloom: number; rays: number; /** px CSS: l-canvas kay-dkhel f l-page mn t7t (w mn l-fo9) */ fade: number; low?: number; top?: number; dip?: number; }) => void; /** Rasma khfifa fo9 l-film (tyour): kat-t-3awd 7ta mli l-ba9i wa9ef. `u` kay-khod tsswirt l-3alam (alpha 0 = s-sma) */ over: (scene: Scene, u: { uSkyT: { value: unknown }; uOne: { value: Vector2 } }) => void; dispose: () => void; again: () => void }
export const makeFilm = (r: WebGLRenderer, air: Air, dry = false, phone = false): Film => {
  const half = r.extensions.has("EXT_color_buffer_float") || r.extensions.has("EXT_color_buffer_half_float"), type = half ? HalfFloatType : UnsignedByteType, opt = { type, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false } as const;
  const main = new WebGLRenderTarget(4, 4, { ...opt, depthBuffer: true, samples: 4 }), mirror = new WebGLRenderTarget(4, 4, { ...opt, depthBuffer: true }), chain = Array.from({ length: 6 }, () => new WebGLRenderTarget(4, 4, opt)), up = Array.from({ length: 5 }, () => new WebGLRenderTarget(4, 4, opt)), rays = new WebGLRenderTarget(4, 4, opt);
  const geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const quad = new Scene(), flat = new OrthographicCamera(), val = <T,>(value: T) => ({ value }), mat = (f: string, uniforms: Record<string, { value: unknown }>) => new ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms, depthTest: false, depthWrite: false });
  const none = val(null as Texture | null), D = mat(DOWN, { uT: val(null), uPx: val(new Vector2()), uCut: val(0) }), U = mat(UP, { uT: val(null), uB: val(null), uPx: val(new Vector2()), uK: val(1) }), R = mat(RAYS, { uT: val(null), uSunAt: val(new Vector2()), uK: val(1), uAsp: val(1) }), F = mat(FINAL, { uT: val(null), uBloom: none, uRays: val(null), uB: val(0.1), uR: val(0), uExp: val(1), uFade: val(1), uH: val(1), uVig: val(0.55), uSat: val(1.10), uLow: val(0), uTop: val(0), uDip: val(1), uSharp: val(0.13), uOne: val(new Vector2()), uLife: val(0), uNow: val(0), uThen: val(0), uEye: val(new Vector3()), uInv: val(new Matrix4()), uNz: air.u.uNz, uDark: air.u.uDark });
  const mesh = new Mesh(geo, D); mesh.frustumCulled = false; quad.add(mesh); const pass = (m: ShaderMaterial, to: WebGLRenderTarget | null) => { mesh.material = m; r.setRenderTarget(to); r.render(quad, flat); };
  const mc = new PerspectiveCamera(), flip = new Matrix4().makeScale(1, -1, 1), plane = new Plane(), pn = new Vector4(), qv = new Vector4(), sun = new Vector3(), far = new Vector3(), eye = new Vector3(); mc.matrixAutoUpdate = false; mc.matrixWorldAutoUpdate = false;
  let w = 1, h = 1, tall = 1, ratio = 1, level = 3, frame = 0, kept = false, top: { scene: Scene; u: { uSkyT: { value: unknown }; uOne: { value: Vector2 } } } | null = null; const sizeAll = () => { const s = level > 2 ? (phone && ratio > 2.2 ? 0.4 : 0.5) : 0.34; if (level) { /* Tilifoun 3x: kol pixel tolt d px, l-7wafi ma kay-banou-ch m-senninin; MSAA kan kay-akhod 58 MB zayda */ const n = phone ? (ratio > 2.2 ? 0 : 2) : w * h > 3.2e6 || ratio > 2.4 ? 2 : 4; if (n !== main.samples) { main.samples = n; main.dispose(); } main.setSize(w, h); } if (!dry) mirror.setSize(Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s))); /* l-hala (bloom) b nefs l-kobr, ay di99a kant */ const f = Math.min(0.5, 840 / h); let a = w * f * 2, b = h * f * 2; chain.forEach((t, i) => { a = Math.max(2, Math.round(a / 2)); b = Math.max(2, Math.round(b / 2)); t.setSize(a, b); if (i < 5) up[i].setSize(a, b); }); rays.setSize(Math.max(2, Math.round((w * f) / 2)), Math.max(2, Math.round((h * f) / 2))); };
  const birds = (cam: PerspectiveCamera) => { if (!top) return; top.u.uSkyT.value = main.texture; top.u.uOne.value.set(1 / r.domElement.width, 1 / r.domElement.height); const was = r.autoClear; r.autoClear = false; r.setRenderTarget(null); r.render(top.scene, cam); r.autoClear = was; };
  const reflect = (scene: Scene, cam: PerspectiveCamera, hide: { visible: boolean }[]) => {
    mc.matrixWorld.multiplyMatrices(flip, cam.matrixWorld); mc.matrixWorldInverse.copy(mc.matrixWorld).invert(); mc.projectionMatrix.copy(cam.projectionMatrix);
    // Ma ta7t l-ma ma kay-t3kess-ch: l-9erb d l-camera = sat7 d l-ma (projection mayla)
    plane.set(new Vector3(0, 1, 0), -0.004).applyMatrix4(mc.matrixWorldInverse); pn.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = mc.projectionMatrix.elements; qv.set((Math.sign(pn.x) + e[8]) / e[0], (Math.sign(pn.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); pn.multiplyScalar(2 / pn.dot(qv)); e[2] = pn.x; e[6] = pn.y; e[10] = pn.z + 1; e[14] = pn.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
    // L-ma ma kay-t-9ra-ch fo9 l-ofo9: kan-resmou ghir li ta7to, w b shader khfif (l-mouja kat-khebbi t-tfassel)
    far.set(0, 0, -1).transformDirection(cam.matrixWorld).setY(0); const mh = mirror.height, top_ = far.lengthSq() > 1e-4 ? clamp(far.normalize().multiplyScalar(200).add(eye.setFromMatrixPosition(cam.matrixWorld)).setY(0).project(cam).y * 0.5 + 0.55, 0.06, 1) : 1, rows = Math.min(mh, Math.ceil(top_ * mh)); air.u.uEdge.value = Math.max(0.01, (rows - 1.5) / mh);
    const was = hide.map((x) => x.visible), eco = air.u.uEco.value; hide.forEach((x) => { x.visible = false; }); air.u.uEco.value = 1; mirror.scissorTest = true; mirror.scissor.set(0, 0, mirror.width, rows); r.setRenderTarget(mirror); r.clear(true, true, false); r.render(scene, mc); hide.forEach((x, i) => { x.visible = was[i]; }); air.u.uEco.value = eco;
  };
  return {
    get level() { return level; },
    size: (a, b, dpr, cap) => { kept = false; tall = b; ratio = dpr; r.setPixelRatio(Math.min(dpr, cap)); r.setSize(a, b, false); w = Math.max(2, Math.floor(a * dpr)); h = Math.max(2, Math.floor(b * dpr)); sizeAll(); },
    doze: () => { kept = false; [main, mirror, rays, ...chain, ...up].forEach((t) => t.setSize(2, 2)); r.setSize(2, 2, false); },
    setLevel: (n) => { if (n === level) return; kept = false; level = n; sizeAll(); },
    again: () => { frame = 0; kept = false; },
    ripple: (cam, now, then) => { if (!kept) return false; const f = F.uniforms; f.uLife.value = 1; f.uNow.value = now; f.uThen.value = then; (f.uEye.value as Vector3).setFromMatrixPosition(cam.matrixWorld); (f.uInv.value as Matrix4).multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); pass(F, null); f.uLife.value = 0; birds(cam); return true; },
    over: (scene, u) => { top = { scene, u }; },
    render: (scene, cam, o) => {
      const u = air.u; u.uHdr.value = level ? 1 : 0; u.uGlass.value = level > 1 && !dry ? 1 : 0; u.uMirror.value = null; frame++;
      if (!dry && level > 1 && (level > 2 || frame % 2 || frame < 3 || !kept)) reflect(scene, cam, o.hide); u.uMirror.value = mirror.texture; u.uRes.value.set(1 / w, 1 / h);
      if (!level) { r.setRenderTarget(null); r.render(scene, cam); return; }
      r.setRenderTarget(main); r.clear(true, true, false); r.render(scene, cam);
      D.uniforms.uT.value = main.texture; chain.forEach((t, i) => { const s = i ? chain[i - 1] : main; D.uniforms.uT.value = s.texture; (D.uniforms.uPx.value as Vector2).set(0.5 / t.width, 0.5 / t.height); D.uniforms.uCut.value = i ? 0 : 1.05; pass(D, t); });
      for (let i = 4; i >= 0; i--) { const s = i === 4 ? chain[5] : up[i + 1]; U.uniforms.uT.value = s.texture; U.uniforms.uB.value = chain[i].texture; (U.uniforms.uPx.value as Vector2).set(0.5 / s.width, 0.5 / s.height); U.uniforms.uK.value = 0.92; pass(U, up[i]); }
      sun.copy(u.uOrb.value).multiplyScalar(50).add(cam.position).project(cam); const seen = o.rays > 0.001 && sun.z < 1 && Math.abs(sun.x) < 1.6 && Math.abs(sun.y) < 1.6; if (seen) { R.uniforms.uT.value = main.texture; (R.uniforms.uSunAt.value as Vector2).set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5); R.uniforms.uAsp.value = w / h; pass(R, rays); }
      const f = F.uniforms; f.uT.value = main.texture; f.uBloom.value = up[0].texture; f.uRays.value = rays.texture; f.uB.value = o.bloom; f.uR.value = seen ? o.rays : 0; f.uExp.value = o.exposure; const k = h / Math.max(1, tall); f.uFade.value = Math.max(1, o.fade * k); f.uLow.value = (o.low ?? 0) * k; f.uTop.value = (o.top ?? 0) * k; f.uDip.value = o.dip ?? 1; (f.uOne.value as Vector2).set(1 / w, 1 / h); f.uH.value = h; pass(F, null); kept = true; birds(cam);
    },
    dispose: () => { [main, mirror, rays, ...chain, ...up].forEach((t) => t.dispose()); [D, U, R, F].forEach((m) => m.dispose()); geo.dispose(); },
  };
};
