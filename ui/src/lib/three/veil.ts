// L-khtem d l-9et3a: l-canvas kay-dkhel f l-page bla 7afa (alpha kay-n9es f l-ta7t), bla mask CSS (li kay-t-3awd f kol frame f tilifoun).
import { BufferAttribute, BufferGeometry, CustomBlending, Mesh, ShaderMaterial, SrcAlphaFactor, ZeroFactor } from "three";

/** bottom, top: ch7al mn l-3louw (0 .. 1) kay-dkhel */
export const makeVeil = (bottom: number, top = 0) => {
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const u = { uK: { value: bottom }, uT: { value: top } };
  const m = new ShaderMaterial({ uniforms: u, vertexShader: "varying float vY; void main() { vY = position.y * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "varying float vY; uniform float uK, uT; void main() { float a = uK > 0.0 ? smoothstep(0.0, uK, vY) : 1.0; if (uT > 0.0) a *= smoothstep(1.0, 1.0 - uT, vY); gl_FragColor = vec4(0.0, 0.0, 0.0, a); }", transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: SrcAlphaFactor });
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 999;
  return { mesh, u, dispose: () => { g.dispose(); m.dispose(); } };
};
