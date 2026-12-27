// D-dell dyal l-maquettes: shadow map wa7da (depth) mn jihet ch-chems. Kat-t-3awd t-trsem GHIR mli ch-chems wla l-maquette kay-t7errko
// -> mli kolchi wa9ef, d-dell b 0 khdma. Tilifoun: 512 px, PC: 1024.
import { BufferGeometry, DepthTexture, IUniform, Matrix4, Mesh, NearestFilter, Object3D, OrthographicCamera, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, WebGLRenderer, Scene, DoubleSide } from "three";
import { mix } from "./kit";

const DEPTH_V = "void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }";

export interface Shade { uniforms: Record<string, IUniform>; /** dir: mn l-maquette l ch-chems. Kay-rsem ghir ila tbeddel chi haja */ cast: (dir: Vector3, center: Vector3, radius: number, stamp: number) => void; dispose: () => void; stale: () => void }

export const newShade = (renderer: WebGLRenderer, casters: { geo: BufferGeometry; like: Object3D }[], size: number): Shade => {
  const target = new WebGLRenderTarget(size, size, { depthBuffer: true, stencilBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  target.depthTexture = new DepthTexture(size, size, UnsignedIntType); target.depthTexture.minFilter = target.depthTexture.magFilter = NearestFilter;
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 4), scene = new Scene(), mat = new ShaderMaterial({ vertexShader: DEPTH_V, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }", side: DoubleSide });
  const twins = casters.map(({ geo, like }) => { const m = new Mesh(geo, mat); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; scene.add(m); return { m, like }; });
  scene.matrixWorldAutoUpdate = false;
  const uniforms = { uShade: { value: target.depthTexture as unknown }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1 / size, 0) }, uSun: { value: new Vector3(0, 1, 0) } };
  const was = new Vector3(9, 9, 9); let mark = NaN;
  return {
    uniforms, stale: () => { mark = NaN; },
    cast: (dir, center, radius, stamp) => {
      uniforms.uSun.value.copy(dir);
      if (was.distanceToSquared(dir) < 6e-5 && Math.abs(stamp - mark) < 2e-3) return;
      was.copy(dir); mark = stamp;
      cam.left = cam.bottom = -radius; cam.right = cam.top = radius; cam.near = radius * 0.2; cam.far = radius * 4; cam.up.set(0, 0, dir.y > 0.96 ? -1 : 0).setY(dir.y > 0.96 ? 0 : 1);
      cam.position.copy(dir).multiplyScalar(radius * 2.1).add(center); cam.lookAt(center); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      uniforms.uShadeM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); uniforms.uShadeK.value.y = 1;
      twins.forEach(({ m, like }) => { like.updateWorldMatrix(true, false); m.matrixWorld.copy(like.matrixWorld); m.visible = like.visible; });
      const old = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.clear(true, true, false); renderer.render(scene, cam); renderer.setRenderTarget(old);
    },
    dispose: () => { target.depthTexture?.dispose(); target.dispose(); mat.dispose(); },
  };
};

/* ---------- Alwan n-nhar: nefs l-palette dyal bab l'accueil (khder l-mushaf + dhab) ---------- */
export type RGB = readonly [number, number, number];
export interface Hour { top: RGB; mid: RGB; low: RGB; edge: RGB; sun: RGB; sky: RGB; floor: RGB; power: number }
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as RGB;
const NIGHT: Hour = { top: hex("#020f0a"), mid: hex("#06281b"), low: hex("#0d4430"), edge: hex("#1f6a4d"), sun: [0.34, 0.50, 0.46], sky: [0.115, 0.215, 0.180], floor: [0.040, 0.085, 0.062], power: 0.62 };
const LOW: Hour = { top: hex("#06281c"), mid: hex("#14563c"), low: hex("#9a9048"), edge: hex("#f6cf7c"), sun: [1.75, 1.02, 0.46], sky: [0.29, 0.32, 0.22], floor: [0.20, 0.14, 0.07], power: 1 };
const DAY: Hour = { top: hex("#0c4c37"), mid: hex("#1d7c59"), low: hex("#7dbb93"), edge: hex("#f3e8bd"), sun: [1.62, 1.36, 0.94], sky: [0.40, 0.52, 0.42], floor: [0.22, 0.24, 0.15], power: 1 };
const blend = (a: Hour, b: Hour, t: number): Hour => {
  const m = (x: RGB, y: RGB): RGB => [mix(x[0], y[0], t), mix(x[1], y[1], t), mix(x[2], y[2], t)];
  return { top: m(a.top, b.top), mid: m(a.mid, b.mid), low: m(a.low, b.low), edge: m(a.edge, b.edge), sun: m(a.sun, b.sun), sky: m(a.sky, b.sky), floor: m(a.floor, b.floor), power: mix(a.power, b.power, t) };
};
const st = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** alt: 3louw ch-chems (-1 .. 1, 0 = l-ofo9) */
export const hourAt = (alt: number): Hour => (alt < 0.04 ? blend(NIGHT, LOW, st(-0.30, 0.04, alt)) : blend(LOW, DAY, st(0.04, 0.42, alt)));
export const nightAt = (alt: number) => 1 - st(-0.22, 0.10, alt);

/** Dow mn ch-chems l-7a9i9iya (n-nhar) wla mn l-9mar (l-lil). angle: 0 = d-dohr (l-fo9), +90 = l-imin. `out` = jihet d-dow; kay-rejje3 l-9owwa */
export const lightFrom = (out: Vector3, angle: number, alt: number, front = 0.78) => {
  if (alt > -0.02) { out.set(Math.sin(angle), Math.max(0.16, Math.cos(angle)), front).normalize(); return st(-0.02, 0.10, alt); }
  out.set(-0.52, 0.80, 0.62).normalize(); return st(-0.02, -0.20, alt);
};
