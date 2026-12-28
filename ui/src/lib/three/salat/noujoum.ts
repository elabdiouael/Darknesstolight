// Suivi: najmat d zellige (Salat: 5 x 7, Nawafil: 14 x 7). T-sellat: n-najma kat-t-9leb 3la wjehha d dhab. L-blassa dyalhom kat-t-9ra mn [data-cell] f DOM
// (les boutons homa homa: l-clavier, l-lmes w l-lecteur d'écran khdamin kima kano). 2 draw calls.
import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, Scene, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Spring, WindowCamera, clamp, damp, spring } from "../kit";
import { spotsIn } from "../place";
import { toolbox } from "../today/studio";

/** 0 = mazal, 1 = t-sellat, 2 = mazal ma wsel we9tha. `dir`: bach n-3awdo n-9iso ila tbeddlat l-lougha */
export interface NoujoumData { cells: number[]; dir: string; /** 3adad l-a3mida (dkhla b mouja) */ cols?: number; /** kobr n-najma nisbatan l l-khana */ fill?: number }

/** Najma d tmenya b 7afa m-ma2la, jouj wjouh: aF = 1 mina khedra, -1 dhab, 0 l-7afa d n7as */
const tileGeo = () => {
  const pt = (i: number, k: number) => { const a = (i / 16) * Math.PI * 2, r = (i % 2 ? 0.3827 : 0.5) * k; return [Math.sin(a) * r, Math.cos(a) * r] as const; }, pos: number[] = [], nor: number[] = [], f: number[] = [], D = 0.075, E = 0.028, IN = 0.86;
  const tri = (a: number[], b: number[], c: number[], face: number) => { const u = new Vector3().fromArray(b).sub(new Vector3().fromArray(a)), n = new Vector3().fromArray(c).sub(new Vector3().fromArray(a)); n.crossVectors(u, n).normalize(); pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { nor.push(n.x, n.y, n.z); f.push(face); } };
  for (let i = 0; i < 16; i++) {
    const [ax, ay] = pt(i, 1), [bx, by] = pt((i + 1) % 16, 1), [cx, cy] = pt(i, IN), [dx, dy] = pt((i + 1) % 16, IN);
    tri([0, 0, D], [dx, dy, D], [cx, cy, D], 1); tri([0, 0, -D], [cx, cy, -D], [dx, dy, -D], -1);
    tri([cx, cy, D], [bx, by, E], [ax, ay, E], 0); tri([cx, cy, D], [dx, dy, D], [bx, by, E], 0); tri([cx, cy, -D], [ax, ay, -E], [bx, by, -E], 0); tri([cx, cy, -D], [bx, by, -E], [dx, dy, -D], 0);
    tri([ax, ay, E], [bx, by, E], [bx, by, -E], 0); tri([ax, ay, E], [bx, by, -E], [ax, ay, -E], 0);
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setAttribute("aF", new BufferAttribute(new Float32Array(f), 1)); return g;
};
const V = /* glsl */ `
attribute float aF; attribute vec3 aC; varying vec3 vP, vN, vO, vC; varying float vF; varying vec2 vUv;
void main() { vF = aF; vC = aC; vO = position; vUv = uv; mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
// aC = (ndeh, dim, sba3)
const TILE = /* glsl */ `
varying vec3 vP, vN, vO, vC; varying float vF;
void main() {
  vec3 N = normalize(vN), E = normalize(cameraPosition - vP), R = reflect(-E, N); float s = star8(vO.xy, 0.150), s2 = star8(vO.xy * mat2(0.92388, -0.38268, 0.38268, 0.92388), 0.092), aa = fwidth(vO.x) * 1.2, line = max(smoothstep(0.010 + aa, 0.010, abs(s)), smoothstep(0.008 + aa, 0.008, abs(s2)) * 0.8);
  vec3 brass = env(R, 0.7) * BRASS * 1.15, G = reflect(vec3(0.0, 0.0, -1.0), N), green = mix(vec3(0.016, 0.150, 0.102), vec3(0.030, 0.255, 0.172), step(s, 0.0)) * (0.85 + 0.5 * max(G.y, 0.0)) + env(G, 0.2) * 0.12; // G: nefs l-lewn f ga3 l-jedwal, mahma kant l-blassa
  vec3 gold = env(R, 1.0) * vec3(0.85, 0.62, 0.30) + vec3(0.50, 0.345, 0.125) * (0.85 - 0.45 * dot(vO.xy, vec2(-0.5, -1.0))); gold = mix(gold, vec3(0.20, 0.115, 0.022), line * 0.55); green = mix(green, env(G, 0.7) * BRASS * 1.15, line * 0.85);
  vec3 c = vF > 0.5 ? green : vF < -0.5 ? gold : brass; c *= 1.0 - 0.45 * vC.y; c += ${GOLD} * (vC.x * 0.16 + vC.z * 0.12); gl_FragColor = vec4(ton(c), 1.0);
}`;
const DARK = /* glsl */ `
varying vec2 vUv; varying vec3 vC; void main() { vec2 q = (vUv - 0.5) * 2.0; float a = exp(-dot(q, q) * 3.0) * smoothstep(1.0, 0.6, length(q)); gl_FragColor = vec4(vec3(0.0, 0.012, 0.007), 1.0) * a * 0.75; }`;

export const makeNoujoum: Make<NoujoumData> = (env: Env): Piece<NoujoumData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), MAX = 98, info = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3), geo = T.keep(tileGeo()), flat = T.keep(new PlaneGeometry(1, 1));
  geo.setAttribute("aC", info); flat.setAttribute("aC", info); flat.setAttribute("aF", new BufferAttribute(new Float32Array(4), 1));
  const dark = T.keep(new InstancedMesh(flat, T.mat(DARK, {}, { vert: V, ...T.soft, depthTest: false }), MAX)), tiles = T.keep(new InstancedMesh(geo, T.mat(TILE, {}, { vert: V }), MAX)); dark.frustumCulled = tiles.frustumCulled = false; tiles.renderOrder = 1; scene.add(dark, tiles);
  let data: NoujoumData = { cells: [], dir: "" }, w = 1, h = 1, size = 30, n = 0, clock = 0; const flip: Spring[] = Array.from({ length: MAX }, () => ({ x: 0, v: 0 })), px = new Float32Array(MAX), py = new Float32Array(MAX), dim = new Float32Array(MAX), m = new Matrix4(), q = new Quaternion(), q2 = new Quaternion(), p = new Vector3(), k = new Vector3(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
  const measure = () => {
    const list = spotsIn(env.host, "[data-cell]"); if (!list.length) return;
    n = Math.min(MAX, list.length); list.forEach((e, i) => { if (i >= MAX) return; px[i] = e.x + e.w / 2 - w / 2; py[i] = h / 2 - e.y - e.h / 2; size = Math.min(e.w, e.h); }); size *= data.fill ?? 1; dark.count = tiles.count = n;
  };
  return {
    scene, cam,
    set: (d) => { const turned = d.dir !== data.dir; data = d; if (turned) requestAnimationFrame(() => { measure(); env.wake(0.6); }); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(620, h * 1.9)); /* jedwal twil: nefs d-dow mn l-fo9 l l-te7t */ measure(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 1.8; cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.5, hand.on * clamp(hand.y, -h / 2, h / 2) * 0.5 + 40);
      for (let i = 0; i < n; i++) {
        const c = data.cells[i] ?? 0, wait = !env.reduced && clock < 0.25 + (i % (data.cols ?? 7)) * 0.07 + Math.floor(i / (data.cols ?? 7)) * 0.04, to = c === 1 && !wait ? 1 : 0, s = flip[i];
        if (env.reduced) s.x = to; else if (spring(s, to, 62, 8.5, dt)) live = true;
        const dx = hand.x - px[i], dy = hand.y - py[i], near = hand.on * Math.exp(-(dx * dx + dy * dy) / (size * size * 1.5)), was = dim[i]; dim[i] = damp(dim[i], c === 2 ? 1 : 0, 6, env.reduced ? 1e3 : dt); if (Math.abs(was - dim[i]) > 0.004) live = true;
        const lift = Math.sin(clamp(s.x) * Math.PI) * size * 0.75, idle = env.reduced ? 0 : 0.10 * Math.sin(t * 0.8 + i * 0.7) * clamp(s.x); // ghir li t-dar kay-tmayel: l-khawyin kamlin b nefs l-lewn
        q.setFromAxisAngle(Y, s.x * Math.PI + idle + clamp(dx / size, -1.4, 1.4) * near * 0.45); q.premultiply(q2.setFromAxisAngle(X, -0.12 - clamp(dy / size, -1.4, 1.4) * near * 0.45));
        m.compose(p.set(px[i], py[i], size * 0.12 + lift + near * size * 0.22), q, k.setScalar(size)); tiles.setMatrixAt(i, m);
        const z = size * (1.42 + lift / size * 0.6); m.makeScale(z, z, 1); m.setPosition(px[i] + size * 0.05, py[i] - size * (0.13 + lift / size * 0.25), -2); dark.setMatrixAt(i, m); info.setXYZ(i, clamp(s.x) * 0.25, dim[i], near);
      }
      info.needsUpdate = tiles.instanceMatrix.needsUpdate = dark.instanceMatrix.needsUpdate = true; return live;
    },
    dispose: () => T.empty(),
  };
};
