// "Derb n-nawafil": kol nafila = dar 3D, w ch-chrajem li chwaw homa rek3atha (12, 8, 4, 2 + 1...). D-dyour kay-t9ablo b7al f derb: l-iser mdowwer l l-imen w l-3eks.
// Blasst kol dar = [data-dar] f l-HTML; [data-soukh] = l-7it li ta7t-ha, fih s-smiya mktouba (HTML fo9 l-7jer). Geometrie wa7da l kol dar -> 1 draw call.
import { DataTexture, Matrix4, Mesh, PlaneGeometry, Scene, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { WindowCamera, clamp, damp, ease, newBin } from "../kit";
import { MAT, Mason, masonMaterial } from "../mason";
import { spotsIn } from "../place";
import { GLOW_FRAG, SHADOW_FRAG, toolbox } from "../today/studio";

export interface DerbData { ids: string[]; dir: string }
type Extra = "som3a" | "khessa" | "khayma" | "rayat" | "9obba";
interface Plan { /** chrajem f kol tabe9 (mn t-ta7t) */ floors: number[]; /** ch7al chawi mn t-ta7t; l-ba9i = "ila bghiti tzid" */ lit: number; roof: "flat" | "hip" | "dome"; tint: number; w: number; doors?: 2; extra?: Extra }
/** Nefs l-3adad li f lib/nawafil.ts (rakat). "2 à 8" -> 8 chrajem, 2 chaw2in */
export const PLANS: Record<string, Plan> = {
  rawatib: { floors: [4, 4, 4], lit: 12, roof: "dome", tint: 0, w: 1.34 },
  fajr: { floors: [2], lit: 2, roof: "hip", tint: 1, w: 0.92 },
  asr: { floors: [2, 2], lit: 2, roof: "flat", tint: 2, w: 0.92 },
  duha: { floors: [4, 4], lit: 2, roof: "hip", tint: 0, w: 1.30 },
  witr: { floors: [2, 1], lit: 3, roof: "dome", tint: 3, w: 0.94 },
  qiyam: { floors: [2, 2, 2], lit: 2, roof: "flat", tint: 1, w: 0.90 },
  wudu: { floors: [2], lit: 2, roof: "flat", tint: 3, w: 0.94, extra: "khessa" },
  masjid: { floors: [2], lit: 2, roof: "hip", tint: 0, w: 0.98, extra: "som3a" },
  jumua: { floors: [2, 2], lit: 4, roof: "dome", tint: 0, w: 0.96, extra: "som3a" },
  istikhara: { floors: [2], lit: 2, roof: "flat", tint: 2, w: 1.10, doors: 2 },
  tawba: { floors: [2], lit: 2, roof: "dome", tint: 1, w: 0.92 },
  safar: { floors: [2], lit: 2, roof: "flat", tint: 1, w: 0.96, extra: "khayma" },
  kusuf: { floors: [2], lit: 2, roof: "dome", tint: 3, w: 1.04, extra: "9obba" },
  istisqa: { floors: [2], lit: 2, roof: "hip", tint: 2, w: 0.96, extra: "khessa" },
  tarawih: { floors: [2, 2, 2], lit: 2, roof: "dome", tint: 0, w: 0.98, extra: "som3a" },
  eid: { floors: [2], lit: 2, roof: "hip", tint: 3, w: 1.02, extra: "rayat" },
};
const { tile, zellige, brass, wood, stone, sebka, water, glow } = MAT;
/** 34: cherjem b chebka, 36: jidar (y = loun, z = 3louw t-tabe9), 35: toub m-khettet, 37: l-7it w s-setwan d l-derb (px) */
const PANE = 34, CLOTH = 35, WALL = 36, KERB = 37, D = 0.82, G = 0.47, F = 0.37, DEEP = 0.055;

export const heightOf = (p: Plan) => 0.05 + G + p.floors.length * F + (p.roof === "dome" ? 0.52 : p.roof === "hip" ? 0.40 : 0.20) + (p.extra === "som3a" ? 0.28 : 0);

const dar = (p: Plan, lite: boolean) => {
  const m = new Mason(), ev = lite ? 6 : 4, W = p.w; let y = 0.05, lit = p.lit;
  m.use(stone, 1).in(0, 0, -D / 2 + 0.03, 0, () => m.box(W + 0.12, 0.05, D + 0.16));
  // T-tabe9 l-lowwel: bab (wla jouj), zellige t7t, 9nadel
  const doors = p.doors === 2 ? [-0.25, 0.25] : [0], dw = 0.27, dh = 0.37;
  m.in(0, y, 0, 0, () => {
    m.arcade(W, G, doors.map((x) => ({ x, w: dw, h: dh, back: false })), { deep: DEEP, every: ev, wall: [WALL, p.tint, G] });
    doors.forEach((x) => { [-1, 1].forEach((s) => { m.use(wood).quad([x + (s < 0 ? -dw / 2 : 0.004), 0, -DEEP], [x + (s < 0 ? -0.004 : dw / 2), 0, -DEEP], [x + (s < 0 ? -0.004 : dw / 2), dh, -DEEP], [x + (s < 0 ? -dw / 2 : 0.004), dh, -DEEP]); m.in(x + s * 0.035, 0.17, -DEEP + 0.008, 0, () => { m.use(brass); m.down(0, 0, 0, 0, 1, Math.PI / 2).disc(0.013, 0, 8).up(); }); }); m.use(stone, 1).in(x, -0.002, 0.075, 0, () => m.box(dw + 0.10, 0.03, 0.15)); });
    const edge = (a: number, b: number) => { if (b - a > 0.03) { m.use(zellige, 13).quad([a, 0, 0.006], [b, 0, 0.006], [b, 0.145, 0.006], [a, 0.145, 0.006], [[a, 0], [b, 0], [b, 0.145], [a, 0.145]], [0.7, 1]); m.use(brass).quad([a, 0.145, 0.009], [b, 0.145, 0.009], [b, 0.158, 0.009], [a, 0.158, 0.009]); } };
    let from = -W / 2; doors.forEach((x) => { edge(from, x - dw / 2 - 0.012); from = x + dw / 2 + 0.012; }); edge(from, W / 2);
    (p.doors === 2 ? [0] : [-1, 1]).forEach((s) => m.in(s * (W / 2 - 0.13), 0.23, 0.035, 0, () => { m.use(brass).lathe([[0.004, 0.13], [0.03, 0.10], [0.035, 0.095]], 6); m.use(glow, 3).lathe([[0.026, 0.02], [0.034, 0.055], [0.030, 0.095]], 6); m.use(brass).lathe([[0.002, -0.012], [0.028, 0.018], [0.030, 0.024]], 6); }));
  });
  m.in(0, y, -D / 2, 0, () => m.use(WALL, p.tint, G).box(W, G, D, { faces: "blr", top: false }));
  y += G;
  // T-tabe9at: kol cherjem = rek3a
  p.floors.forEach((n) => {
    const band = 0.055, ww = Math.min(0.20, ((W - 0.12) / n) * 0.66), step = Math.min(0.32, (W - 0.12) / n), wh = 0.235, X = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step);
    m.in(0, y, 0, 0, () => {
      m.in(0, 0, -D / 2, 0, () => { m.use(brass).box(W + 0.035, 0.012, D + 0.035); m.use(sebka, 15, 1); m.in(0, 0.012, 0, 0, () => m.box(W + 0.014, band - 0.012, D + 0.014, { top: false, ao: 0.9 })); });
      m.in(0, band, 0, 0, () => {
        m.arcade(W, F - band, X.map((x) => ({ x, w: ww, h: wh, y: 0.03, back: false })), { deep: DEEP, every: ev, wall: [WALL, p.tint, F - band] });
        X.forEach((x) => { const on = lit-- > 0 ? 1 : 0; m.use(PANE, on, x * 7 + y).quad([x - ww / 2, 0.03, -DEEP + 0.004], [x + ww / 2, 0.03, -DEEP + 0.004], [x + ww / 2, 0.03 + wh, -DEEP + 0.004], [x - ww / 2, 0.03 + wh, -DEEP + 0.004], [[-0.5, 0], [0.5, 0], [0.5, wh / ww], [-0.5, wh / ww]]); m.use(wood).in(x, 0.012, 0.016, 0, () => m.box(ww + 0.05, 0.014, 0.05)); });
      });
      m.in(0, band, -D / 2, 0, () => m.use(WALL, p.tint, F - band).box(W, F - band, D, { faces: "blr", top: false }));
      // Janb: zewa9 bla chrajem (l-3adad kay-b9a s7i7)
      [-1, 1].forEach((s) => m.in(s * (W / 2 + 0.004), band + 0.06, -D / 2, (s * Math.PI) / 2, () => m.use(sebka, 11, 1).quad([-0.20, 0, 0], [0.20, 0, 0], [0.20, 0.18, 0], [-0.20, 0.18, 0])));
    });
    y += F;
  });
  // S-sta7
  if (p.roof === "hip") m.in(0, y, -D / 2, 0, () => { m.use(wood).box(W + 0.16, 0.022, D + 0.16); m.in(0, 0.022, 0, 0, () => m.use(tile).hip(W + 0.18, D + 0.18, 0.30, W * 0.45)); m.use(brass).in(0, 0.31, 0, 0, () => m.lathe([[0.004, 0], [0.022, 0.02], [0.004, 0.045], [0.014, 0.06], [0.001, 0.09]], 8)); });
  else {
    m.in(0, y, -D / 2, 0, () => m.use(WALL, p.tint, 9).box(W, 0.02, D));
    m.in(0, y, 0, 0, () => m.use(WALL, p.tint, 9).in(0, 0, -0.03, 0, () => m.merlons(W, 0.105, Math.round(W / 0.15)))); [-1, 1].forEach((s) => m.in(s * (W / 2 - 0.03), y, -D / 2, (s * Math.PI) / 2, () => m.use(WALL, p.tint, 9).merlons(D - 0.06, 0.105, 5)));
    if (p.roof === "dome") m.in(0, y + 0.02, -D * 0.52, 0, () => { const r = Math.min(0.30, W * 0.30); m.use(WALL, p.tint, 9).box(r * 2.12, 0.10, r * 2.12); m.use(brass).in(0, 0.10, 0, 0, () => m.lathe([[r + 0.012, 0], [r + 0.012, 0.016]], 20)); m.in(0, 0.115, 0, 0, () => m.use(tile).lathe([[r * 0.94, 0], [r * 1.02, 0.05], [r * 0.99, 0.11], [r * 0.80, 0.20], [r * 0.50, 0.275], [r * 0.20, 0.325], [0.004, 0.355]], lite ? 16 : 24, { flute: 0.5 })); m.use(brass).in(0, 0.45, 0, 0, () => m.lathe([[0.004, 0], [0.026, 0.024], [0.004, 0.055], [0.017, 0.072], [0.001, 0.12]], 8)); });
    else m.in(W * 0.18, y + 0.02, -D * 0.62, 0, () => { m.use(WALL, p.tint, 9).box(0.34, 0.15, 0.32); m.in(0, 0.15, 0, 0, () => m.use(tile).hip(0.42, 0.40, 0.13)); });
  }
  if (p.extra === "som3a") m.in(W / 2 - 0.13, 0.03, -D + 0.10, 0, () => { const H = y + (p.roof === "hip" ? 0.62 : 0.52), a = 0.23; m.use(WALL, p.tint, 9).box(a, H, a); [0.30, 0.62].forEach((k) => m.in(0, H * k + 0.1, 0, 0, () => { m.use(sebka, 10, 1).box(a + 0.012, H * 0.20, a + 0.012, { top: false }); })); m.in(0, H - 0.09, 0, 0, () => { m.use(zellige, 13).box(a + 0.016, 0.07, a + 0.016, { top: false }); }); m.in(0, H, a / 2 - 0.02, 0, () => m.use(WALL, p.tint, 9).merlons(a, 0.07, 3)); m.in(0, H, 0, 0, () => { m.use(WALL, p.tint, 9).box(0.13, 0.12, 0.13); m.in(0, 0.12, 0, 0, () => { m.use(tile).dome(0.075, 0.09, 12, 4, 0.5); m.use(brass).in(0, 0.085, 0, 0, () => m.lathe([[0.003, 0], [0.018, 0.018], [0.003, 0.04], [0.011, 0.052], [0.001, 0.09]], 8)); }); }); });
  if (p.extra === "khessa") m.in(-W / 2 + 0.14, 0, 0.22, 0, () => { m.use(zellige, 13).in(0, 0, 0, 0, () => m.star(0.165, 0.085)); m.use(stone, 1).in(0, 0.085, 0, 0, () => m.star(0.176, 0.016)); m.use(water).disc(0.128, 0.104, 20); m.use(stone, 1).lathe([[0.03, 0.10], [0.022, 0.17], [0.085, 0.205], [0.088, 0.215], [0.0, 0.205]], 12); });
  if (p.extra === "khayma") m.in(0, 0.05 + G - 0.03, 0.012, 0, () => { const w = W * 0.98, d = 0.24, h = 0.10, n = 7; for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, b = a + w / n; m.use(CLOTH, i % 2).quad([a, -h, d], [b, -h, d], [b, 0, 0], [a, 0, 0]); m.quad([a, -h - 0.035, d + 0.004], [b, -h - 0.035, d + 0.004], [b, -h, d], [a, -h, d]); } m.use(brass); [-1, 1].forEach((s) => m.in((s * w) / 2.04, -G + 0.03, d - 0.01, 0, () => m.lathe([[0.009, 0], [0.009, G - 0.03 - h]], 6))); });
  if (p.extra === "rayat") for (let i = 0; i < 11; i++) { const at = (k: number): readonly [number, number] => [(k / 10 - 0.5) * (W - 0.04), 0.05 + G - 0.015 - Math.sin((k / 10) * Math.PI) * 0.06], [x, yy] = at(i), z = 0.05; if (i < 10) { const [x1, y1] = at(i + 1); m.use(wood).quad([x, yy - 0.004, z], [x1, y1 - 0.004, z], [x1, y1 + 0.004, z], [x, yy + 0.004, z]); } m.use(CLOTH, i % 3 === 2 ? 2 : i % 2).tri([x - 0.026, yy, z], [x + 0.026, yy, z], [x, yy - 0.075, z + 0.006], [[0, 0], [1, 0], [0.5, 1]]); }
  if (p.extra === "9obba") m.in(-W * 0.36, y + 0.02, -D * 0.24, 0, () => { m.use(tile).dome(0.095, 0.115, 12, 5, 0.5); m.use(brass).in(0, 0.11, 0, 0, () => m.lathe([[0.003, 0], [0.013, 0.014], [0.001, 0.05]], 8)); m.in(W * 0.72, 0, 0, 0, () => { m.use(tile).dome(0.095, 0.115, 12, 5, 0.5); m.use(brass).in(0, 0.11, 0, 0, () => m.lathe([[0.003, 0], [0.013, 0.014], [0.001, 0.05]], 8)); }); });
  return m.build();
};

const X_ = /* glsl */ `
else if (id > 33.5 && id < 34.5) {                             // cherjem: d-dow men l-dakhel, w chebka d l-khcheb 9eddamo
  float t = p.y; vec2 g = abs(fract(vec2(p.x + p.y, p.x - p.y) * 3.0) - 0.5); float w = aa * 3.4, bar = smoothstep(0.40 - w, 0.40 + w, max(g.x, g.y)) * smoothstep(1.3, 0.3, w), on = vM.y, fl = 0.94 + 0.06 * sin(uTime * 2.1 + vM.z * 9.0);
  vec3 in_ = mix(vec3(2.60, 1.70, 0.72), vec3(1.50, 0.66, 0.17), smoothstep(0.1, 1.2, length(vec2(p.x * 1.2, t - 0.42)))); col = mix(vec3(0.010, 0.030, 0.022), vec3(0.090, 0.050, 0.020), bar); spec = 0.25 * (1.0 - on);
  e = in_ * on * fl * (1.0 - 0.86 * bar) * (1.0 + 0.55 * uNear) + vec3(0.020, 0.060, 0.045) * (1.0 - on) * (1.0 - bar);
}
else if (id > 34.5 && id < 35.5) { col = vM.y < 0.5 ? vec3(0.020, 0.190, 0.120) : vM.y < 1.5 ? vec3(0.80, 0.72, 0.52) : vec3(0.74, 0.46, 0.12); col *= 0.88 + 0.2 * vnoise(p * 60.0); ao = 1.0; }
else if (id > 35.5 && id < 36.5) {                             // jidar: jir 9dim, rtouba mn t-ta7t, dell t7t l-ifriz
  vec3 T = vM.y < 0.5 ? vec3(0.88, 0.78, 0.58) : vM.y < 1.5 ? vec3(0.80, 0.62, 0.41) : vM.y < 2.5 ? vec3(0.66, 0.74, 0.60) : vec3(0.70, 0.78, 0.76);
  float a = vnoise(p * 9.0) * 0.55 + vnoise(p * 31.0) * 0.30 + vnoise(p * 92.0) * 0.15, run = vnoise(vec2(p.x * 26.0, p.y * 2.2)); col = T * (0.84 + 0.26 * a) * (1.0 - 0.12 * run * smoothstep(0.0, 0.3, p.y)); N = normalize(N + (vec3(a, vnoise(p * 31.0 + 7.0), 0.5) - 0.5) * 0.16);
  ao *= mix(0.55, 1.0, smoothstep(0.0, 0.10, vM.z - p.y)); spec = 0.04; e = T * vec3(1.0, 0.56, 0.20) * 0.10 * (0.4 + uNear);
}
else if (id > 36.5) {                                          // s-setwan (y = 0) w l-7it li fih s-smiya (y = 1), b px
  if (vM.y < 0.5) { vec2 q = p / vec2(19.0, 11.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = abs(fract(q) - 0.5); float j = smoothstep(0.455, 0.49, max(f.x, f.y)); col = mix(vec3(0.42, 0.37, 0.26), vec3(0.58, 0.51, 0.36), hash21(floor(q) + 3.0)) * (0.85 + 0.25 * vnoise(p * 0.4)) * (1.0 - 0.5 * j); spec = 0.10; }
  else { vec4 z = zellige(p / 15.0); float l = 1.0 - smoothstep(0.022, 0.022 + aa / 15.0 * 1.4, z.x), r = hash21(z.zw + 1.7); col = mix(vec3(0.007, 0.066, 0.045), vec3(0.012, 0.098, 0.067), z.y * 0.6 + r * 0.4); col = mix(col, vec3(0.20, 0.17, 0.08), l * 0.42); spec = 0.22; }
}`;

export const makeDerb: Make<DerbData> = (env: Env): Piece<DerbData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), V3 = (x: number, y: number, z: number) => ({ value: new Vector3(x, y, z) }), none = bin.keep(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); none.needsUpdate = true;
  const base = { uTime: T.time, uSun: { value: new Vector3(-0.52, 0.62, 0.66).normalize() }, uSunCol: V3(2.05, 1.60, 1.02), uSky: V3(0.40, 0.54, 0.52), uFloor: V3(0.36, 0.28, 0.16), uShade: { value: none }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1, 0) }, uScale: { value: 60 }, uNight: { value: 0.35 }, uLit: { value: new Array<number>(16).fill(1.5) }, uPlaster: V3(0.88, 0.78, 0.58), uPlasterB: V3(0.70, 0.53, 0.33) };
  const plane = T.keep(new PlaneGeometry(1, 1)), PITCH = 0.30, HEAD = "uniform float uNear;";
  const make = () => { const near = { value: 0 }; return { near, mat: bin.keep(masonMaterial({ ...base, uNear: near }, { fine: !env.lite, extra: X_, head: HEAD })) }; };
  interface Home { mesh: Mesh; dark: Mesh; glow: Mesh; heat: { value: number }; near: { value: number }; plan: Plan; x: number; y: number; s: number; yaw: number; at: number }
  let homes: Home[] = [], rows: Mesh[] = [], data: DerbData = { ids: [], dir: "" }, w = 1, h = 1, clock = 0;
  const kerb = make(), rowGeo = new Map<string, ReturnType<Mason["build"]>>();
  const build = () => {
    homes.forEach((o) => { scene.remove(o.mesh, o.dark, o.glow); });
    homes = data.ids.filter((id) => PLANS[id]).map((id) => {
      const plan = PLANS[id], { near, mat } = make(), mesh = new Mesh(bin.keep(dar(plan, env.lite)), mat), heat = { value: 0.3 };
      const dark = new Mesh(plane, T.mat(SHADOW_FRAG, { uDark: { value: 0.72 } }, { ...T.soft, depthTest: false })), light = new Mesh(plane, T.mat(GLOW_FRAG, { uE: heat, uTint: { value: new Vector3(1.0, 0.66, 0.26) } }, { ...T.soft, depthTest: false }));
      mesh.frustumCulled = dark.frustumCulled = light.frustumCulled = false; dark.renderOrder = 1; light.renderOrder = 1; mesh.renderOrder = 2; scene.add(dark, light, mesh);
      return { mesh, dark, glow: light, heat, near, plan, x: 0, y: 0, s: 1, yaw: 0, at: 0 };
    });
  };
  const measure = () => {
    const plots = spotsIn(env.host, "[data-dar]"), walls = spotsIn(env.host, "[data-soukh]"); if (!plots.length) return;
    const lines = new Map<number, { top: number; h: number }>();
    homes.forEach((o, i) => {
      const e = plots[i], f = walls[i]; if (!e) return; const k = (e.x + e.w / 2 - w / 2) / (w / 2), side = k < 0 ? 1 : -1; o.yaw = side * (0.24 + 0.30 * Math.abs(k)); const wide = (o.plan.w * Math.cos(o.yaw) + D * Math.sin(Math.abs(o.yaw))) * 1.06;
      o.s = Math.min((e.w * 0.90) / wide, (e.h * 0.93) / (heightOf(o.plan) * 0.955 + 0.30), e.h * 0.66); o.x = e.x + e.w / 2 - w / 2 + side * o.s * 0.04; o.y = h / 2 - e.y - e.h + 11 + (o.plan.extra === "khessa" ? o.s * 0.10 : o.plan.extra === "khayma" ? o.s * 0.07 : 0); o.at = Math.abs(k) * 0.16 + (e.y / Math.max(1, h)) * 0.5;
      if (f) lines.set(Math.round(e.y), { top: h / 2 - e.y - e.h, h: f.h });
    });
    rows.forEach((r) => scene.remove(r)); rows = [...lines.values()].map(({ top, h: fh }) => {
      const key = `${w}/${Math.round(fh)}`; let g = rowGeo.get(key);
      if (!g) { const m = new Mason(), dp = 74, x = w / 2; m.use(KERB, 0).quad([-x, 0, 0], [x, 0, 0], [x, 30, -dp], [-x, 30, -dp], [[-x, 0], [x, 0], [x, 72], [-x, 72]], [1, 0.35]); m.use(brass).quad([-x, -3, 0.6], [x, -3, 0.6], [x, 0, 0.6], [-x, 0, 0.6]); m.use(KERB, 1).quad([-x, -fh, 0], [x, -fh, 0], [x, -3, 0], [-x, -3, 0], [[-x, -fh], [x, -fh], [x, -3], [-x, -3]], [0.55, 1]); m.use(brass).quad([-x, -fh - 2, 0.6], [x, -fh - 2, 0.6], [x, -fh, 0.6], [-x, -fh, 0.6]); g = bin.keep(m.build()); rowGeo.set(key, g); }
      const mesh = new Mesh(g, kerb.mat); mesh.frustumCulled = false; mesh.renderOrder = 0; mesh.position.set(0, top, 0); scene.add(mesh); return mesh;
    });
  };
  return {
    scene, cam, still: true,
    set: (d) => { const fresh = d.ids.join() !== data.ids.join(), turned = d.dir !== data.dir; data = d; if (fresh) build(); if (fresh || turned) requestAnimationFrame(() => { measure(); env.wake(0.8); }); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(1500, h * 2.4, w * 3.2)); cam.eye(0, 0); measure(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 1.9;
      for (const o of homes) {
        const cy = o.y + (heightOf(o.plan) * o.s) / 2, dx = (hand.x - o.x) / (o.s * 0.8), dy = (hand.y - cy) / (o.s * 0.9), goal = hand.on * clamp(1.35 - Math.hypot(dx, dy)), was = o.near.value; o.near.value = damp(was, goal, 9, dt); if (Math.abs(was - o.near.value) > 0.002) live = true;
        const n = o.near.value, k = env.reduced ? 1 : clamp((clock - 0.1 - o.at) / 0.75), up = env.reduced ? 1 : k >= 1 ? 1 : 1 + Math.sin(k * Math.PI) * 0.06 - Math.pow(1 - k, 3);
        o.mesh.position.set(o.x, o.y + n * o.s * 0.045, 0); o.mesh.rotation.set(PITCH + o.y / cam.dist, o.yaw * (1 - 0.55 * n) + clamp(dx, -1, 1) * n * 0.30, 0); const sq = Math.max(0.001, up); o.mesh.scale.set(o.s * (0.86 + 0.14 * ease(k)) * (1 + 0.045 * n), o.s * sq * (1 + 0.045 * n), o.s * (0.86 + 0.14 * ease(k)) * (1 + 0.045 * n));
        o.dark.position.set(o.x + o.s * 0.16, o.y + o.s * 0.05, -1); o.dark.scale.set(o.s * (o.plan.w + 1.15) * sq, o.s * 0.66 * sq, 1); o.glow.position.set(o.x, o.y - o.s * 0.02, -1); o.glow.scale.set(o.s * (o.plan.w + 0.7), o.s * 0.42, 1); o.heat.value = (0.34 + 0.75 * n) * ease(k);
      }
      return live;
    },
    dispose: () => { bin.empty(); T.empty(); },
  };
};
