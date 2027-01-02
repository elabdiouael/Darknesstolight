// "L-7ilya": 9eta3 sghar d dheb w mina m-sawbin f Blender (tools/denya/hilya.py), l l-atelier: boussole, njoum d les tests, siniya w tmer.
// Modda we7da: l-lewn, l-lem3a, n-n9ch w d-dell jayin mn t-tsswira; n3ikas d l-bit (env) mn l-kit.
import { BufferGeometry, DoubleSide, type IUniform } from "three";
import type { Env } from "../atelier";
import { Cooked, skin, unpack } from "../denya/mjessem";
import type { Tools } from "../today/studio";

const V = (x: { head?: string; body?: string; world?: string }) => /* glsl */ `
attribute vec4 aT, aQ; varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vL; ${x.head ?? ""}
void main() { vB = aQ.xy; vL = aQ.zw; vO = position; ${x.body ?? ""} mat4 m = ${x.world ?? "modelMatrix"}; vec4 w = m * vec4(position, 1.0); vP = w.xyz; mat3 r = mat3(m); vN = r * normal; vT = r * aT.xyz; vS = cross(vN, vT) * sign(aT.w); gl_Position = projectionMatrix * viewMatrix * w; }`;
/** col, gloss, ao, met (0 mina / 7jer, 1 dheb), N, V, R mwejdin; l-`body` d kol 9et3a kay-kteb c */
const HEAD = /* glsl */ `
varying vec3 vP, vN, vO, vT, vS; varying vec2 vB, vL; uniform sampler2D uBake, uBump, uDow; const vec3 KEY = vec3(-0.34, 0.74, 0.58);
vec3 jewel(vec3 col, vec3 N, vec3 V, float gloss, float ao, float met, float e) {
  vec3 R = reflect(-V, N), H = normalize(KEY + V); float d = max(dot(N, KEY), 0.0), f = 0.045 + 0.955 * pow(1.0 - max(dot(N, V), 0.0), 5.0), s = pow(max(dot(N, H), 0.0), 60.0); vec3 E = env(R, e), F = mix(vec3(f), col * vec3(1.0, 0.90, 0.80) * 1.15, met);
  return col * (1.0 - met) * (vec3(0.40, 0.48, 0.40) * ao * (0.6 + 0.4 * N.y) + vec3(1.45, 1.28, 1.0) * d * mix(0.5, 1.0, ao)) + F * gloss * (E * 1.7 * mix(0.35, 1.0, ao) + vec3(1.0, 0.85, 0.6) * s * 1.3) + col * met * 0.07 * ao;
}`;
const MAIN = "vec4 t = texture2D(uBake, vB); vec2 b = (texture2D(uBump, vB).rg - 0.5) / 0.3; vec3 l = texture2D(uDow, vL).rgb, col = t.rgb * t.rgb, V = normalize(cameraPosition - vP), N = normalize(normalize(vN) + normalize(vT) * b.x + normalize(vS) * b.y); if (dot(vN, V) < 0.0) N = -N; float gloss = t.a, ao = clamp(l.r * l.r * 1.3, 0.0, 1.0), met = smoothstep(0.04, 0.18, col.r - col.g) * smoothstep(0.40, 0.70, gloss);";

export interface HilyaMat { head?: string; /** kay-beddel `c` (w ay 7aja mwejda) */ body?: string; vertHead?: string; vertBody?: string; world?: string; uniforms?: Record<string, IUniform>; energy?: string; extra?: Record<string, unknown> }
export const makeHilya = (env: Env, T: Tools, src: Cooked, size: number) => {
  const k = T.keep(skin(env.renderer, src, { size, fine: size })), U = k.u as unknown as Record<string, IUniform>;
  return {
    /** 9et3a mn l-GLB; `up`: l-wejh li kan l-fo9 kay-welli l-9eddam */
    part: (n: string, up = true): BufferGeometry => { const g = T.keep(unpack(src.glb, `stone_${n}`)!); if (up) { g.rotateX(Math.PI / 2); const t = g.attributes.aT, a = t.array as Int8Array; for (let i = 0; i < t.count; i++) { const y = a[i * 4 + 1], z = a[i * 4 + 2]; a[i * 4 + 1] = -z; a[i * 4 + 2] = y; } } return g; },
    mat: (o: HilyaMat = {}) => T.mat(`${HEAD}${o.head ?? ""}\nvoid main() { ${MAIN} vec3 c = jewel(col, N, V, gloss, ao, met, ${o.energy ?? "0.7"}); ${o.body ?? ""} gl_FragColor = vec4(ton(c) + (hash21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); }`, { ...U, ...o.uniforms }, { vert: V({ head: o.vertHead, body: o.vertBody, world: o.world }), side: DoubleSide, ...o.extra }),
    again: k.again,
  };
};
