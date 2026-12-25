// Khatem d n-niveau: sekka d dhab 7a9i9iya, r-ra9m m-tbou3 fiha (relief SDF), l-7al9a li dayra biha = ch7al b9a l l-mertaba jaya.
// L-yed kat-meyyelha, w ila t-7errekti bzerba kat-dour.
import { BufferGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, PlaneGeometry, Scene, TorusGeometry, Vector3 } from "three";
import { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Relief, Spring, WindowCamera, bakeRelief, clamp, damp, fontsReady, spring } from "../kit";
import { GLOW_FRAG, SHADOW_FRAG, niche, toolbox } from "./studio";

export interface CoinData { level: number; pct: number; foot: number }
const FACE = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform sampler2D uS; uniform vec3 uL; uniform float uE, uPx;
float H(vec2 u) { float s = texture2D(uS, u).r; return smoothstep(-0.5, 3.4, s) * 2.4; }
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); vec2 u = gl_FrontFacing ? vUv : vUv; float e = 0.75 / uPx;
  vec2 g = vec2(H(u + vec2(e, 0.0)) - H(u - vec2(e, 0.0)), H(u + vec2(0.0, e)) - H(u - vec2(0.0, e))) / (2.0 * e * uPx);
  vec3 X = normalize(dFdx(vP) * dFdy(vUv.y) - dFdy(vP) * dFdx(vUv.y)), Y = normalize(cross(N, X)); if (dot(X, X) > 0.0) { X = normalize(X - N * dot(X, N)); }
  float sd = texture2D(uS, u).r, r = length(vUv - 0.5) * 2.0;
  vec3 n = normalize(N - (X * g.x + Y * g.y) * 1.25), R = reflect(-V, n);
  // Ch3a3 m-n9ouchin f l-khelfiya (guilloché)
  float a = atan(vUv.y - 0.5, vUv.x - 0.5), ray = sin(a * 72.0) * smoothstep(0.86, 0.80, r) * smoothstep(-0.2, -1.6, sd) * smoothstep(0.1, 0.3, r); R = normalize(R + 0.10 * ray * X);
  vec3 c = env(R, uE) * BRASS * mix(0.52, 1.25, smoothstep(-0.6, 1.4, sd)); vec3 Ld = normalize(uL - vP); c += ${GOLD} * (0.10 + 0.30 * max(dot(n, Ld), 0.0)) * uE + ${GOLD} * pow(max(dot(n, normalize(Ld + V)), 0.0), 40.0) * 1.1;
  c *= 1.0 - 0.45 * smoothstep(0.4, -0.8, sd) * smoothstep(-2.6, -0.8, sd);
  gl_FragColor = vec4(ton(c), 1.0);
}`;
const RIM = `varying vec3 vP, vN, vO; uniform float uE; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float a = atan(vO.z, vO.x); N = normalize(N + 0.45 * sin(a * 120.0) * normalize(vec3(-N.y, N.x, 0.001))); gl_FragColor = vec4(ton(env(reflect(-V, N), uE) * BRASS * 0.95), 1.0); }`;
const RING = /* glsl */ `
varying vec3 vP, vN; varying vec2 vUv; uniform float uPct, uTime;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float a = 1.0 - vUv.x, on = smoothstep(uPct + 0.002, uPct - 0.002, a), head = exp(-abs(a - uPct) * 60.0) * step(a, uPct + 0.01);
  vec3 off = vec3(0.02, 0.12, 0.085) + env(reflect(-V, N), 0.3) * 0.18, lit = vec3(1.0, 0.70, 0.27) * (0.95 + 0.7 * max(dot(N, V), 0.0)) + vec3(1.0, 0.9, 0.6) * head * (1.0 + 0.3 * sin(uTime * 3.0));
  float cut = smoothstep(0.42, 0.47, abs(fract(vUv.x * 24.0) - 0.5)); gl_FragColor = vec4(ton(mix(off, lit, on) * (1.0 - 0.75 * cut)), 1.0);
}`;
export const makeCoin: Make<CoinData> = (env: Env): Piece<CoinData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), uE = { value: 1 }, uL = { value: new Vector3() }, uPct = { value: 0 }, uS = { value: null as Relief["tex"] | null }, uPx = { value: 100 };
  const room = niche(T); scene.add(room.mesh);
  const family = getComputedStyle(env.host).getPropertyValue("--font-display").trim() || "serif";
  const g = new Group(), disc = T.keep(new CircleGeometry(1, 72)), face = T.mat(FACE, { uS, uL, uE, uPx }), front = new Mesh<BufferGeometry>(disc, face), back = new Mesh<BufferGeometry>(disc, face), TH = 0.13; front.position.z = TH / 2; back.position.z = -TH / 2; back.rotation.y = Math.PI;
  const rim = T.keep(new CylinderGeometry(1, 1, TH, 96, 1, true)), rimM = new Mesh(rim, T.mat(RIM, { uE })); rimM.rotation.x = Math.PI / 2; g.add(front, back, rimM); scene.add(g);
  const ringG = T.keep(new TorusGeometry(1, 0.042, 10, 120)); ringG.rotateZ(Math.PI / 2); const ring = new Mesh(ringG, T.mat(RING, { uPct })); scene.add(ring);
  const glow = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(GLOW_FRAG, { uE: { value: 0.5 }, uTint: { value: new Vector3(1, 0.72, 0.34) } }, T.soft)), shade = new Mesh(glow.geometry, T.mat(SHADOW_FRAG, { uDark: { value: 0.75 } }, T.soft)); glow.renderOrder = -4; shade.renderOrder = -3; scene.add(glow, shade);
  let data: CoinData = { level: 0, pct: 0, foot: 90 }, w = 1, h = 1, R = 50, baked = -1, gone = false, job = 0; const ry: Spring = { x: -2.4, v: 0 }, rx: Spring = { x: 0.2, v: 0 }; let turn = 0, relief: Relief | null = null, seen = false;
  const bake = () => {
    const n = data.level, my = ++job; if (n === baked) return;
    void fontsReady([[`700 60px ${family}`, String(n)]]).then(() => {
      if (gone || my !== job) return; baked = n; const S = 128, txt = String(n);
      const next = bakeRelief(S, S, env.lite ? 2.5 : 3.5, (c) => {
        const fs = txt.length > 2 ? 42 : txt.length > 1 ? 60 : 78; c.font = `700 ${fs}px ${family}`; c.textAlign = "center"; c.textBaseline = "alphabetic"; const m = c.measureText(txt); c.fillText(txt, S / 2, S / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
        // 7afa + 7al9a d njoum
        c.beginPath(); c.arc(S / 2, S / 2, 63.4, 0, 7); c.arc(S / 2, S / 2, 58.6, 7, 0, true); c.fill("evenodd");
        for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, x = S / 2 + Math.cos(a) * 51, y = S / 2 + Math.sin(a) * 51, r = i % 2 ? 1.5 : 4; c.beginPath(); for (let k = 0; k < 16; k++) { const b = (k * Math.PI) / 8 + a, q = k % 2 ? r : r * 0.76; c.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } c.closePath(); c.fill(); }
        c.lineWidth = 0.9; c.beginPath(); c.arc(S / 2, S / 2, 44.5, 0, 7); c.stroke();
      });
      relief?.tex.dispose(); relief = next; uS.value = next.tex; uPx.value = S; g.visible = true; env.wake(2);
    });
  };
  g.visible = false;
  const place = () => {
    const free = h - data.foot; R = Math.min(w * 0.27, free * 0.36); const y = h / 2 - free * 0.53, z = -room.u.uDeep.value * 0.30; g.position.set(0, y, z); g.scale.setScalar(R); ring.position.set(0, y, z - 6); ring.scale.setScalar(R * 1.22);
    glow.position.set(0, y, -room.u.uDeep.value + 6); glow.scale.setScalar(R * 5.4); shade.position.set(R * 0.10, y - R * 0.22, -room.u.uDeep.value + 8); shade.scale.setScalar(R * 3.1); uL.value.set(-w * 0.2, h * 0.7, 260); room.u.uL.value.set(0, y + R * 0.4, 40);
  };
  return {
    scene, cam, still: true,
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; if (!seen && g.visible) { seen = true; if (env.reduced) ry.x = 0; }
      if (Math.abs(hand.dx) > 26 && hand.on > 0.2 && Math.abs(ry.x - turn) < 0.8) turn += Math.sign(hand.dx) * Math.PI * 2;
      const a = spring(ry, turn + hand.on * clamp(hand.x / w, -0.5, 0.5) * 0.9 - (1 - hand.on) * 0.16, 26, 5.2, dt), b = spring(rx, -hand.on * clamp((hand.y - g.position.y) / h, -0.5, 0.5) * 0.7 + (1 - hand.on) * 0.07, 40, 7, dt);
      g.rotation.set(rx.x, ry.x, 0); const p = uPct.value; uPct.value = env.reduced ? data.pct : damp(p, data.pct, 2.2, dt); cam.eye(hand.on * clamp(hand.x, -w / 2, w / 2) * 0.3, hand.on * clamp(hand.y, -h / 2, h / 2) * 0.2);
      if (!a && Math.abs(turn) > 6) { ry.x -= turn; turn = 0; }
      return a || b || Math.abs(p - uPct.value) > 0.0006;
    },
    set: (d) => { data = d; bake(); if (w > 1) place(); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(520, h * 1.6)); room.size(w, h); room.u.uDeep.value = clamp(w * 0.42, 70, 150); room.u.uTile.value = clamp(w * 0.17, 26, 44); room.u.uE.value = 1.15; place(); },
    dispose: () => { gone = true; relief?.tex.dispose(); T.empty(); },
  };
};
