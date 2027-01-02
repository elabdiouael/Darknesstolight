// "D-denya": sma, jbal l-Atlas b telj, w bouhayra kat-3kess kolchi. 3 draw calls. L-9eta3 (dar, jbel, tou7af) kay-t7etto f-ha.
import { BufferAttribute, BufferGeometry, IUniform, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, Texture, Vector2, Vector3, WebGLRenderTarget, type WebGLRenderer } from "three";
import { HGLSL } from "./glsl";
import { HEAVEN, noiseTexture } from "./glsl";
import { image } from "./mjessem";

const SKY_V = "varying vec3 vDir; void main() { vec3 e = vec3((position.x + projectionMatrix[2][0]) / projectionMatrix[0][0], (position.y + projectionMatrix[2][1]) / projectionMatrix[1][1], -1.0); vDir = transpose(mat3(viewMatrix)) * e; gl_Position = vec4(position.xy, 0.999999, 1.0); }";
/** alpha = 0: l-film kay-3ref fin kayna s-sma (chou3a3 d ch-chems) */
const SKY_F = /* glsl */ `
${HGLSL}
${HEAVEN}
varying vec3 vDir; uniform float uPhase, uMoon;
float stars(vec3 d, float n, float dens) { vec2 q = d.xz / (1.0 + max(d.y, -0.5)) * n, i = floor(q), f = fract(q) - 0.5; float r = hash21(i), s = hash21(i + 17.3); vec2 o = (vec2(s, hash21(i + 41.7)) - 0.5) * 0.7; float l = length(f - o); return step(1.0 - dens, r) * smoothstep(0.085 + 0.06 * s, 0.0, l) * (0.35 + 1.4 * s * s) * (0.72 + 0.28 * sin(uClock * (1.0 + 3.0 * s) + r * 90.0)); }
void main() {
  vec3 d = normalize(vDir), c = veil(d); float up = smoothstep(0.0, 0.12, d.y);
  if (uDark > 0.02) {
    vec3 ax = normalize(vec3(0.55, 0.62, 0.56)); float band = dot(d, ax), mw = exp(-band * band * 26.0) * (0.35 + 0.95 * texture2D(uNz, d.xz * 1.1 + d.y).g) * smoothstep(0.35, 0.75, texture2D(uNz, d.xy * 1.7 + d.z * 0.4).r + 0.25);
    c += uDark * up * (vec3(0.80, 0.92, 1.0) * (stars(d, 95.0, 0.10) * 0.95 + stars(d, 190.0, 0.11 + 0.20 * mw) * 0.40) + vec3(0.050, 0.085, 0.082) * mw);
  }
  vec4 k = clouds(d); c = mix(c, k.rgb, k.a);
  // Ch-chems / l-9mar (b l-wejh d l-yum)
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), uOrb)), tp = cross(uOrb, rt); vec2 q = vec2(dot(d, rt), dot(d, tp)); float R = mix(0.026, 0.031, uMoon), r = length(q) / R, on = smoothstep(1.03, 0.97, r) * step(0.0, dot(d, uOrb));
  if (on > 0.0) { vec2 m = q / R; vec3 n = vec3(m, sqrt(max(0.0, 1.0 - r * r))); float t = uPhase * 6.2831853; vec3 L = normalize(vec3(sin(t), 0.12, -cos(t))); float cr = texture2D(uNz, m * 0.22 + 0.4).r * 0.6 + texture2D(uNz, m * 0.55 + 0.1).g * 0.4, lit = smoothstep(-0.05, 0.22, dot(n, L)); vec3 moon = mix(vec3(0.62, 0.62, 0.52), vec3(1.55, 1.48, 1.22), smoothstep(0.35, 0.62, cr)) * lit * 1.35 + vec3(0.010, 0.030, 0.032); vec3 sun = uGlow * 1.8 + vec3(5.0, 4.0, 2.4); c = mix(c, mix(sun, moon, uMoon), on * uDisc * (1.0 - k.a * 0.75)); }
  c += uGlow * exp(-max(r - 1.0, 0.0) * mix(0.34, 0.60, uMoon)) * mix(0.26, 0.42, uMoon) * uDisc * (1.0 - on) * (1.0 - k.a * 0.5);
  gl_FragColor = vec4(ton(c), 0.0);
}`;

/** Jbal l-Atlas: tsswira d 90 daraja kat-t-3awed 4 merrat (tools/denya/atlas.py: widan n9chou-ha, Blender dwwa-ha b 3 chmous). Dayra b l-camera: b3ida bezzaf, ma kat-t-7errek-ch */
const LAT = [-1.6, 11.2], belt = () => {
  const pos: number[] = [], uv: number[] = [], ix: number[] = [], A = 96, B = 6; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = (i / A - 0.5) * Math.PI * 2, e = ((LAT[0] + (LAT[1] - LAT[0]) * (j / B)) * Math.PI) / 180; pos.push(Math.sin(a), Math.tan(e), -Math.cos(a)); uv.push((i / A - 0.5) * 4 + 0.35, j / B); if (i < A && j < B) { const k = j * (A + 1) + i; ix.push(k, k + 1, k + A + 2, k, k + A + 2, k + A + 1); } }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); return g;
};
const HILL_V = "varying vec3 vD; varying vec2 vU; void main() { vU = uv; vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 118.0, 1.0); }";
const HILL_F = /* glsl */ `
${HGLSL}
${HEAVEN}
varying vec3 vD; varying vec2 vU; uniform vec3 uKeyD, uAmbC; uniform sampler2D uRock, uRay; uniform float uShow;
void main() {
  vec4 t = texture2D(uRock, vU), r = texture2D(uRay, vU); float a = smoothstep(0.30, 0.70, t.a) * uShow; if (a < 0.01) discard; vec3 d = normalize(vD), c = t.rgb * t.rgb, l = r.rgb * r.rgb;
  float s = clamp(uOrb.x * 1.7 + uKeyD.x * 0.6, -1.0, 1.0), lit = l.r * max(-s, 0.0) + l.b * max(s, 0.0) + l.g * (0.16 + 0.44 * (1.0 - abs(s))); c *= uKeyC * lit * 1.55 + uAmbC * 0.80;
  float dist = mix(30.0, 112.0, r.a); c = haze(c, d, dist, mix(0.0032, 0.0062, uDark)); c = mix(c, veil(normalize(vec3(d.x, 0.006, d.z))), exp(-max(d.y + 0.004, 0.0) * 70.0) * 0.55); gl_FragColor = vec4(ton(mix(veil(d), c, a)), 1.0);
}`;
/** T-tsswira (3 chrayt: lewn, chmous, jbel/sma + b3d) -> jouj textures b mipmaps, w n-nouskha l-kbira kat-t-ms7 */
const paintRock = (r: WebGLRenderer, im: HTMLImageElement) => {
  const w = Math.min(im.naturalWidth, r.capabilities.maxTextureSize), h = w / 8, src = new Texture(im); src.flipY = false; src.generateMipmaps = false; src.minFilter = LinearFilter; src.needsUpdate = true;
  const quad = new PlaneGeometry(2, 2), cam = new OrthographicCamera(), scene = new Scene(), was = r.getRenderTarget(), out = ["vec4(b(0.0).rgb, b(2.0).r)", "vec4(b(1.0).rgb, b(2.0).g)"].map((f) => {
    const t = new WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, anisotropy: 4 }), m = new ShaderMaterial({ uniforms: { uT: { value: src } }, vertexShader: "varying vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: `varying vec2 vU; uniform sampler2D uT; vec4 b(float k) { return texture2D(uT, vec2(vU.x, (k + 1.0 - clamp(vU.y, 0.002, 0.998)) / 3.0)); } void main() { gl_FragColor = ${f}; }`, depthTest: false, depthWrite: false }), q = new Mesh(quad, m); q.frustumCulled = false; scene.clear(); scene.add(q); r.setRenderTarget(t); r.render(scene, cam); m.dispose(); return t;
  }); r.setRenderTarget(was); quad.dispose(); src.dispose(); im.src = "data:image/gif;base64,R0lGODlhAQABAAAAACw="; return out;
};

const WATER_V = "varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
/** L-mouja d l-bouhayra (l-film kay-3awd y-7sebha bo7dha mli l-camera wa9fa) */
export const WAVES = "vec2 waves(vec2 p, float t, float near) { return (texture2D(uNz, p * 0.085 + t * vec2(0.0050, 0.0075)).ba - 0.5) * 1.15 + (texture2D(uNz, p * vec2(0.27, 0.36) + t * vec2(-0.011, 0.0085)).ba - 0.5) * 0.85 + (texture2D(uNz, p * 1.05 + t * vec2(0.019, -0.026)).ba - 0.5) * 0.42 * near; }";
const WATER_F = /* glsl */ `
${HGLSL}
${HEAVEN}
${WAVES}
varying vec3 vP; uniform sampler2D uMirror; uniform vec2 uRes; uniform vec3 uKeyD, uAmbC; uniform float uGlass, uEdge; uniform vec4 uDrop;
void main() {
  vec3 V = cameraPosition - vP; float dist = length(V); V /= dist; vec2 p = vP.xz; float t = uClock, near = 1.0 / (1.0 + dist * 0.055);
  vec2 n = waves(p, t, near);
  // 7al9at mli kat-t-lmess l-ma
  { vec2 q = p - uDrop.xy; float r = length(q), a = uDrop.z, w = sin((r - a * 1.15) * 22.0) * exp(-abs(r - a * 1.15) * 3.6) * exp(-a * 0.85) * uDrop.w; n += normalize(q + 1e-4) * w * 0.9; }
  vec3 N = normalize(vec3(n.x * 0.115, 1.0, n.y * 0.115)), R = reflect(-V, N); R.y = abs(R.y); float f = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0); f = max(f, 0.30);
  vec3 sky, c; if (uGlass > 0.5) { vec2 uv = gl_FragCoord.xy * uRes + N.xz * vec2(0.42, 0.95) * (0.35 + 0.65 * near) * min(1.0, 5.0 / dist); vec4 m = texture2D(uMirror, clamp(uv, vec2(0.002), vec2(0.998, uEdge))); sky = m.rgb; } else sky = heaven(R);
  vec3 deep = vec3(0.0035, 0.034, 0.028) * (uKeyC * 0.55 + uAmbC * 2.6) + uMid * 0.030; c = mix(deep, sky * vec3(0.90, 0.98, 0.93), f);
  vec3 H = normalize(uOrb + V); float gli = pow(max(dot(N, H), 0.0), 420.0) * 3.0 + pow(max(dot(N, normalize(uKeyD + V)), 0.0), 260.0) * 0.25; c += uGlow * gli * uDisc * (1.0 - 0.45 * uDark);
  c = haze(c, -V, dist, 0.010); gl_FragColor = vec4(ton(c), uHdr > 0.5 ? 0.6 : 1.0);
}`;

export type DU = Record<string, IUniform>;
/** Uniforms mechtarkin: kol modda f d-denya kat-akhod-hom mn hna (nefs l-objet) */
export const newAir = () => { const v = () => ({ value: new Vector3() }); const nz = noiseTexture(); return { nz, u: { uZen: v(), uMid: v(), uHor: v(), uGlow: v(), uOrb: { value: new Vector3(0, 0.3, -1) }, uKeyC: v(), uKeyD: { value: new Vector3(0, 1, 0) }, uAmbC: v(), uDark: { value: 0 }, uClock: { value: 0 }, uPhase: { value: 0.3 }, uMoon: { value: 0 }, uDisc: { value: 1 }, uNz: { value: nz as Texture }, uHdr: { value: 0 }, uMirror: { value: null as Texture | null }, uRes: { value: new Vector2(1, 1) }, uGlass: { value: 0 }, /** 7add l-ofo9 f t-tsswira d l-ma (ma fo9o walou m-rsoum) */ uEdge: { value: 1 }, /** 1 = bla n9ch d9i9 w bla lem3a: jihaz d3if, w dima f t-tsswira li kat-t3kess f l-ma */ uEco: { value: 0 }, uDrop: { value: { x: 0, y: 0, z: 9, w: 0 } } } }; };
export type Air = ReturnType<typeof newAir>;
export const makeArd = (air: Air, renderer: WebGLRenderer, lean: boolean, wake: (s?: number) => void) => {
  const u = air.u as unknown as DU, tri = new BufferGeometry(); tri.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const sky = new Mesh(tri, new ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: u, depthWrite: false })), rock: DU = { uRock: { value: null }, uRay: { value: null }, uShow: { value: 0 } }, hills = new Mesh(belt(), new ShaderMaterial({ vertexShader: HILL_V, fragmentShader: HILL_F, uniforms: { ...u, ...rock }, side: 2 })), flat = new PlaneGeometry(260, 260); flat.rotateX(-Math.PI / 2);
  const water = new Mesh(flat, new ShaderMaterial({ vertexShader: WATER_V, fragmentShader: WATER_F, uniforms: u })); [sky, hills, water].forEach((x, i) => { x.frustumCulled = false; x.renderOrder = [60, 50, 40][i]; });
  let gone = false, pics: WebGLRenderTarget[] = []; hills.visible = false; const load = () => { void image(`/nawafil/atlas${lean ? "-s" : ""}.webp`).then((im) => { if (gone) return; pics.forEach((t) => t.dispose()); pics = paintRock(renderer, im); rock.uRock.value = pics[0].texture; rock.uRay.value = pics[1].texture; hills.visible = true; wake(2); }, () => {}); }; load();
  return { sky, hills, water, all: [sky, hills, water], /** L-context t-rejje3 */ again: load, /** Jbal kay-banou chwiya b chwiya; kay-rejje3 wach mazal */ frame: (dt: number) => { const k = rock.uShow; if (!hills.visible || (k.value as number) >= 1) return false; k.value = Math.min(1, (k.value as number) + dt * 0.9); return true; }, dispose: () => { gone = true; pics.forEach((t) => t.dispose()); [sky, hills, water].forEach((x) => { x.geometry.dispose(); x.material.dispose(); }); air.nz.dispose(); } };
};
