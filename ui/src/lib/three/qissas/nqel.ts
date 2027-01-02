// "N-n9el": l-maquettes d l-9issas m-9ewlba f Blender (tools/qissas). Kol wa7da = <id>.bin (chkel) + <id>.webp (mawad 7a9i9iya w dow m-7soub b ch-chou3a3).
//  - Kat-t-telecharja ghir mli kat-9erreb, w kan-7tafdou b chwiya mn-hom
import { BufferAttribute, BufferGeometry } from "three";

// Dow m-tbokh: l-lon f t-tswira howa li kay-ban 3la l-écran (ton). base: l-3aks dyalha, bach nzidou fo9ha
export const LIT = /* glsl */ `uniform vec3 uHaze; uniform float uTime, uFar; vec3 base(vec3 c) { return -log(1.0 - min(c, 0.992)) / 1.5; } vec4 out_(vec3 c) { return vec4(ton(mix(c, uHaze, uFar)) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); }`;
/** aK: 0 m-tbokh, 1 ma, 2 chellal, 3 dow, 4 dehb, 5 bellar, 6 zellige (t-tswira = d-dow bo7do, w z-zellige mn uZel) */
export const BODY_V = /* glsl */ `attribute float aK; varying vec3 vP, vN; varying vec2 vUv; varying float vK; void main() { vP = position; vN = normal; vUv = uv; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const BODY = LIT + /* glsl */ `varying vec3 vP, vN; varying vec2 vUv; varying float vK; uniform sampler2D uPic;
#ifdef ZEL
uniform sampler2D uZel;
#endif
uniform vec3 uEye, uSun, uSunCol, uSky, uFloor, uTint; void main() {
  vec3 c = base(texture2D(uPic, vUv).rgb) * uTint, V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float k = floor(vK + 0.5), l = max(c.r, max(c.g, c.b));
  if (k > 0.5 && k < 1.5) { float t = uTime * 0.8; vec2 q = vP.xz * 17.0 + vP.y * 9.0, w = vec2(vnoise(q + vec2(t, 0.0)) - vnoise(q * 1.7 - vec2(t * 0.7, 3.0)), vnoise(q + vec2(5.0, t)) - vnoise(q * 1.6 - vec2(9.0, t * 0.8))); N = normalize(N + vec3(w.x, 0.0, w.y) * 0.42); vec3 R = reflect(-V, N); float f = 0.05 + 0.95 * pow(1.0 - max(dot(N, V), 0.0), 4.0); c = c * (0.92 + 0.5 * w.x) + mix(uFloor, uSky, clamp(R.y * 0.7 + 0.4, 0.0, 1.0)) * f * 1.3 + uSunCol * pow(max(dot(R, uSun), 0.0), 70.0) * smoothstep(0.35, 0.95, normalize(vN).y * sign(normalize(vN).y)) * 0.9; }
  else if (k > 1.5 && k < 2.5) { float n = vnoise(vec2((vP.x + vP.z) * 34.0, vP.y * 9.0 + uTime * 2.6)) * 0.6 + vnoise(vec2((vP.x - vP.z) * 70.0, vP.y * 16.0 + uTime * 4.0)) * 0.4; c *= 0.55 + 0.95 * smoothstep(0.25, 0.75, n); }
  else if (k > 2.5 && k < 3.5) c *= 0.93 + 0.09 * sin(uTime * 3.1 + vP.x * 20.0) + 0.05 * sin(uTime * 7.3 + vP.z * 31.0);
#ifdef ZEL
  else if (k > 5.5) { vec3 G = cross(dFdx(vP), dFdy(vP)), z = texture2D(uZel, (abs(G.y) > max(abs(G.x), abs(G.z)) ? vP.xz : vP.xy) * 0.86).rgb; c *= 2.0 * base(z) * 1.9; }
#endif
  else if (k > 3.5) { vec3 R = reflect(-V, N); if (k < 4.5) { vec3 e = env(vec3(min(R.x, 0.62), R.yz), 0.6); c = c * 0.42 + e * BRASS * (0.10 + 1.15 * l) + uSunCol * l * pow(max(dot(R, uSun), 0.0), 26.0) * vec3(1.0, 0.77, 0.40) * 1.2; } else c += mix(uFloor, uSky, R.y * 0.5 + 0.5) * 0.7 + env(R, 0.5) * 0.35; }
  gl_FragColor = out_(c); }`;
export const LEAF_V = /* glsl */ `attribute vec4 aL; varying vec2 vUv; varying vec3 vL; uniform float uTime; void main() { vUv = uv; vL = aL.rgb; vec3 p = position; float h = max(p.y - 0.03, 0.0), a = uTime * 1.1 + p.x * 7.0 + p.z * 5.0; p.x += (sin(a) + 0.4 * sin(a * 2.7 + p.y * 30.0)) * h * 0.016; p.z += cos(a * 0.8 + 1.0) * h * 0.010; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
export const LEAF = LIT + /* glsl */ `varying vec2 vUv; varying vec3 vL; uniform sampler2D uWra9; void main() { vec4 t = texture2D(uWra9, vUv); float a = (t.a - 0.42) / max(fwidth(t.a), 0.02) + 0.5; if (a < 0.5) discard; gl_FragColor = out_(base(t.rgb) * vL * vL * 2.5); }`;

export interface Nqel { /** l-jism (uv: t-tswira, aK: naw3 l-modda) */ body: BufferGeometry; /** wra9 w 7chich (cartat, dow f l-wan) */ leaves: BufferGeometry; pic: HTMLImageElement }
export interface Qissas { dish: Nqel; wra9: HTMLImageElement; get: (id: string) => Promise<Nqel>; /** wajda f l-7in, wla null */ now: (id: string) => Nqel | null }

export const photo = async (n: string) => { const im = new Image(); im.src = `${n}.webp`; await im.decode().catch(() => new Promise<void>((ok, no) => { if (im.complete && im.naturalWidth) return ok(); im.onload = () => ok(); im.onerror = () => no(new Error(n)); })); return im; };
/** .bin: [rous, index, rous d l-wra9, wa7dat f l-metre] · jism: blassa + naw3 (Int16 x4), normale (Int8 x4), uv (Uint16 x2), index · wra9: blassa (Int16 x4), uv (Uint16 x2), dow (Uint8 x4) */
const shapes = (b: ArrayBuffer) => {
  const [n, m, k, sc] = new Uint32Array(b, 0, 4), body = new BufferGeometry(), leaves = new BufferGeometry(); let o = 16; const cut = (bytes: number) => { const at = o; o += Math.ceil(bytes / 4) * 4; return at; };
  const lay = (raw: Int16Array, count: number) => { const p = new Float32Array(count * 3), kind = new Uint8Array(count); for (let i = 0; i < count; i++) { p[i * 3] = raw[i * 4] / sc; p[i * 3 + 1] = raw[i * 4 + 1] / sc; p[i * 3 + 2] = raw[i * 4 + 2] / sc; kind[i] = raw[i * 4 + 3]; } return { p, kind }; };
  const a = lay(new Int16Array(b, cut(n * 8), n * 4), n); body.setAttribute("position", new BufferAttribute(a.p, 3)); body.setAttribute("aK", new BufferAttribute(a.kind, 1)); body.setAttribute("normal", new BufferAttribute(new Int8Array(b, cut(n * 4), n * 4), 4, true)); body.setAttribute("uv", new BufferAttribute(new Uint16Array(b, cut(n * 4), n * 2), 2, true)); body.setIndex(new BufferAttribute(new Uint16Array(b, cut(m * 2), m), 1));
  const l = lay(new Int16Array(b, cut(k * 8), k * 4), k), quads = k / 4, ix = k > 65535 ? new Uint32Array(quads * 6) : new Uint16Array(quads * 6); for (let i = 0; i < quads; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  leaves.setAttribute("position", new BufferAttribute(l.p, 3)); leaves.setAttribute("uv", new BufferAttribute(new Uint16Array(b, cut(k * 4), k * 2), 2, true)); leaves.setAttribute("aL", new BufferAttribute(new Uint8Array(b, cut(k * 4), k * 4), 4, true)); leaves.setIndex(new BufferAttribute(ix, 1));
  return { body, leaves };
};
/** id: triq bla extension (/qissas/adam) */
export const nqel = async (id: string): Promise<Nqel> => { const [pic, bin] = await Promise.all([photo(id), fetch(`${id}.bin`).then((f) => { if (!f.ok) throw new Error(id); return f.arrayBuffer(); })]); return { ...shapes(bin), pic }; };

const KEEP = 6;
export const openQissas = async (first: string): Promise<Qissas> => {
  const kept = new Map<string, { wait: Promise<Nqel>; done: Nqel | null }>();
  const ask = (id: string) => { let k = kept.get(id); if (!k) { k = { wait: nqel(`/qissas/${id}`), done: null }; const me = k; me.wait.then((v) => { me.done = v; }, () => kept.delete(id)); kept.set(id, k); if (kept.size > KEEP) kept.delete(kept.keys().next().value as string); } else { kept.delete(id); kept.set(id, k); } return k; };
  const [dish, wra9] = await Promise.all([nqel("/qissas/sniya"), photo("/qissas/wra9"), ask(first).wait]); return { dish, wra9, get: (id) => ask(id).wait, now: (id) => ask(id).done };
};
