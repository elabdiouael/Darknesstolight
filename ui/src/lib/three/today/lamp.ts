// Fanous d l-wird: d-dhab d-dayeb li fih = ch7al 9riti lyoum. T-t9abi dyalo kay-rsmo njoum d d-dow 3la l-khlwa, w kay-dourou m3ah.
import { Euler, Group, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Scene, TorusGeometry, Vector3 } from "three";
import { lanternGeometry } from "../fanous";
import { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Spring, WindowCamera, clamp, damp, spring } from "../kit";
import { ready } from "./assets";
import { BRASS_FRAG, GLOW_FRAG, HOLES, niche, toolbox } from "./studio";

export interface LampData { fill: number; /** px l-ktaba t7t */ foot: number }
const BODY = HOLES + /* glsl */ `
varying vec3 vP, vN, vO; uniform vec3 uL; uniform float uE, uFill, uTime, uR;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), o = normalize(vO); float w = fwidth(o.y) + 0.004, hole = holes(o, w * 0.8), lip = holes(o, 0.05) - hole;
  N = normalize(N + 0.05 * vec3(sin(vO.y * 21.0 + 1.7 * sin(vO.x * 21.0)), sin(vO.z * 21.0), sin(vO.x * 21.0)));
  vec3 metal = env(reflect(-V, N), uE) * BRASS * (1.0 + 0.5 * lip) + ${GOLD} * uE * lip * 0.35;
  // Moustawa d-dhab: kay-tmewwej chwiya
  float y = vO.y + 0.02 * sin(uTime * 1.6 + vO.x * 5.0), top = mix(-0.92, 0.80, uFill), in_ = smoothstep(top + 0.02, top - 0.02, y), miss = 1.0 - max(dot(normalize(vN), V), 0.0);
  vec3 gold = vec3(1.0, 0.60, 0.17) * (1.5 + 1.4 * (1.0 - miss)) + vec3(1.0, 0.86, 0.5) * exp(-abs(y - top) * 26.0) * 1.8 * step(0.01, uFill);
  vec3 dark = vec3(0.10, 0.052, 0.014) * (1.0 + 6.0 * uE * exp(-max(y - top, 0.0) * 2.0));
  gl_FragColor = vec4(ton(mix(metal, mix(dark, gold, in_), hole)), 1.0);
}`;
export const makeLamp: Make<LampData> = (env: Env): Piece<LampData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), uL = { value: new Vector3() }, uE = { value: 0.3 }, uFill = { value: 0 }, geo = lanternGeometry(true); T.keep(geo.body); T.keep(geo.metal);
  const room = niche(T); room.u.uStars.value = 1; scene.add(room.mesh);
  const glow = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(GLOW_FRAG, { uE, uTint: { value: new Vector3(1.0, 0.70, 0.32) } }, T.soft)); glow.renderOrder = 5; scene.add(glow);
  const hang = new Group(), brass = T.mat(BRASS_FRAG, { uL, uE, uHot: { value: 0 } }); hang.add(new Mesh(geo.body, T.mat(BODY, { uL, uE, uFill, uR: { value: 1 } })), new Mesh(geo.metal, brass)); scene.add(hang);
  const LINKS = 26, link = T.keep(new TorusGeometry(0.075, 0.021, 6, 14)); link.scale(0.72, 1.18, 1); const chain = new InstancedMesh(link, brass, LINKS), m4 = new Matrix4(), eu = new Euler();
  for (let i = 0; i < LINKS; i++) { m4.makeRotationFromEuler(eu.set(0, i % 2 ? Math.PI / 2 : 0, 0)); m4.setPosition(0, 1.72 + i * 0.135, 0); chain.setMatrixAt(i, m4); }
  chain.frustumCulled = false; hang.add(chain); T.keep(chain);
  let data: LampData = { fill: 0, foot: 70 }, w = 1, h = 1, R = 40, yc = 0; const sx: Spring = { x: 0.16, v: 0 }, sz: Spring = { x: 0, v: 0 }, inv = new Matrix4(); let spin = 0;
  return {
    scene, cam,
    frame: (dt, t, hand: Hand) => {
      const was = uFill.value; uFill.value = env.reduced ? data.fill : damp(was, data.fill, 1.5, dt); T.time.value = t;
      if (hand.on > 0.1) { sx.v += clamp(hand.dx, -30, 30) * 0.022; sz.v += clamp(hand.dy, -30, 30) * 0.006; }
      const a = spring(sx, 0, 9, 0.75, dt), b = spring(sz, 0, 9, 0.9, dt), idle = env.reduced ? 0 : 0.03 * Math.sin(t * 0.8); spin += (env.reduced ? 0 : 0.10) * dt + sx.v * dt * 0.5;
      cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.4, hand.on * clamp(hand.y, -h / 2, h / 2) * 0.25);
      const len = R * 3.2; hang.rotation.set(sz.x, 0, sx.x + idle); hang.position.set(Math.sin(sx.x + idle) * len, yc + len - Math.cos(sx.x + idle) * len, -room.u.uDeep.value * 0.42); hang.scale.setScalar(R); hang.rotateY(spin); hang.updateMatrixWorld(true);
      uE.value = (0.34 + 0.86 * uFill.value) * (1 + (env.reduced ? 0 : 0.035 * Math.sin(t * 9.1) * Math.sin(t * 3.7)));
      uL.value.copy(hang.position); room.u.uL.value.copy(hang.position); room.u.uE.value = uE.value * 1.35; room.u.uInv.value.setFromMatrix4(inv.copy(hang.matrixWorld).invert().scale(zs.setScalar(R)));
      glow.position.copy(hang.position); glow.position.z += R; glow.scale.setScalar(R * 6.4);
      return (a || b) && Math.abs(sx.x) + Math.abs(sx.v) > 0.02 || Math.abs(was - uFill.value) > 0.0008;
    },
    set: (d) => { data = d; place(); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(560, h * 1.7)); room.size(w, h); room.u.uDeep.value = clamp(w * 0.55, 90, 190); room.u.uTile.value = clamp(w * 0.17, 26, 44); place(); },
    dispose: () => { chain.dispose(); T.empty(); },
  };
  function place() { const free = h - data.foot; R = Math.min(w * 0.24, free * 0.235); yc = h / 2 - free * 0.52; }
};
const zs = new Vector3();
export const loadLamp = () => ready().then(() => makeLamp);
