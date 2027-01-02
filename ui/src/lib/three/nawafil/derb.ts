// "Derb n-nawafil": kol nafila = dar m-sawba f Blender (tools/denya/derb.py), w ch-chrajem li chwaw homa rek3atha (12, 8, 4, 2 + 1...). D-dyour kay-t9ablo b7al f derb.
// Blasst kol dar = [data-dar] f l-HTML; [data-soukh] = l-7it li ta7t-ha, fih s-smiya mktouba (HTML fo9 l-7jer). 16 dar = tsswira we7da, 2 draw calls l kol dar.
import { DataTexture, Matrix4, Mesh, PlaneGeometry, Scene, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { Cooked, skin, unpack } from "../denya/mjessem";
import { WindowCamera, clamp, damp, ease, newBin } from "../kit";
import { MAT, Mason, masonMaterial } from "../mason";
import { spotsIn } from "../place";
import { GLOW_FRAG, SHADOW_FRAG, toolbox } from "../today/studio";
import { li7ayMaterial, sakinMaterial } from "./sakin";

export interface DerbData { ids: string[]; dir: string }
/** 3erd kol dar (nefs PLANS f tools/denya/derb.py: l-3adad d ch-chrajem temma, nefs li f lib/nawafil.ts) w ch7al khass 9eddam-ha */
const WIDE: Record<string, readonly [w: number, step?: number]> = { rawatib: [1.34], fajr: [0.92], asr: [0.92], duha: [1.30], witr: [0.94], qiyam: [0.90], wudu: [0.94, 0.10], masjid: [0.98], jumua: [0.96], istikhara: [1.10], tawba: [0.92], safar: [0.96, 0.07], kusuf: [1.04], istisqa: [0.96, 0.10], tarawih: [0.98], eid: [1.02] };
const { brass } = MAT, KERB = 37, D = 0.82, SUN = [-0.52, 0.62, 0.66] as const;

const X_ = /* glsl */ `
else if (id > 36.5) {                                          // s-setwan (y = 0) w l-7it li fih s-smiya (y = 1), b px
  if (vM.y < 0.5) { vec2 q = p / vec2(19.0, 11.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = abs(fract(q) - 0.5); float j = smoothstep(0.455, 0.49, max(f.x, f.y)); col = mix(vec3(0.42, 0.37, 0.26), vec3(0.58, 0.51, 0.36), hash21(floor(q) + 3.0)) * (0.85 + 0.25 * vnoise(p * 0.4)) * (1.0 - 0.5 * j); spec = 0.10; }
  else { vec4 z = zellige(p / 15.0); float l = 1.0 - smoothstep(0.022, 0.022 + aa / 15.0 * 1.4, z.x), r = hash21(z.zw + 1.7); col = mix(vec3(0.007, 0.066, 0.045), vec3(0.012, 0.098, 0.067), z.y * 0.6 + r * 0.4); col = mix(col, vec3(0.20, 0.17, 0.08), l * 0.42); spec = 0.22; }
}`;

/** Cherjem: d-dow men l-dakhel w chebka d l-khcheb 9eddamo. vM.y: 1 chawi, 0 "ila bghiti tzid", 2 fanous 7da l-bab */
const PANE = `if (vM.y > 1.5) { e = mix(vec3(1.0, 0.50, 0.14), vec3(1.0, 0.78, 0.42), pow(max(dot(N, V), 0.0), 2.0)) * (1.1 + 0.7 * uNear); }
else { float w = (fwidth(p.x) + fwidth(p.y)) * 3.4, on = vM.y; vec2 g = abs(fract(vec2(p.x + p.y, p.x - p.y) * 3.0) - 0.5); float bar = smoothstep(0.40 - w, 0.40 + w, max(g.x, g.y)) * smoothstep(1.3, 0.3, w); vec3 in_ = mix(vec3(2.60, 1.70, 0.72), vec3(1.50, 0.66, 0.17), smoothstep(0.1, 1.2, length(vec2(p.x * 1.2, p.y - 0.42)))); c = mix(vec3(0.010, 0.030, 0.022), vec3(0.090, 0.050, 0.020), bar) * uSky; e = in_ * on * (0.94 + 0.06 * sin(uTime * 2.1 + vO.x * 9.0)) * (1.0 - 0.86 * bar) * (1.0 + 0.55 * uNear) + vec3(0.020, 0.060, 0.045) * (1.0 - on) * (1.0 - bar) + env(reflect(-V, N), 0.6) * 0.05; }`;

export const makeDerb = (src: Cooked): Make<DerbData> => (env: Env): Piece<DerbData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), V3 = (x: number, y: number, z: number) => ({ value: new Vector3(x, y, z) }), none = bin.keep(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); none.needsUpdate = true;
  const base = { uTime: T.time, uSun: { value: new Vector3(-0.52, 0.62, 0.66).normalize() }, uSunCol: V3(2.05, 1.60, 1.02), uSky: V3(0.40, 0.54, 0.52), uFloor: V3(0.36, 0.28, 0.16), uShade: { value: none }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1, 0) }, uScale: { value: 60 }, uNight: { value: 0.35 }, uLit: { value: new Array<number>(16).fill(1.5) }, uPlaster: V3(0.88, 0.78, 0.58), uPlasterB: V3(0.70, 0.53, 0.33) };
  const plane = T.keep(new PlaneGeometry(1, 1)), PITCH = 0.30, HEAD = "uniform float uNear;";
  const stone = bin.keep(skin(env.renderer, src, { size: env.lite ? 1024 : env.coarse ? 1536 : 2048, fine: env.lite ? 1024 : 1536 })), kerbMat = bin.keep(masonMaterial({ ...base, uNear: { value: 0 } }, { fine: false, extra: X_, head: HEAD })), lampK = { value: 0.55 };
  interface Home { mesh: Mesh; dark: Mesh; glow: Mesh; heat: { value: number }; near: { value: number }; wide: number; tall: number; step: number; x: number; y: number; s: number; yaw: number; at: number }
  let homes: Home[] = [], rows: Mesh[] = [], data: DerbData = { ids: [], dir: "" }, w = 1, h = 1, clock = 0;
  const rowGeo = new Map<string, ReturnType<Mason["build"]>>();
  const build = () => {
    homes.forEach((o) => { scene.remove(o.mesh, o.dark, o.glow); });
    homes = data.ids.flatMap((id) => {
      const plan = WIDE[id], g = plan && unpack(src.glb, `stone_${id}`), l = plan && unpack(src.glb, `live_${id}`); if (!plan || !g || !l) return [];
      const near = { value: 0 }, heat = { value: 0.3 }, u = { ...base, ...stone.u, uNear: near, uLampK: lampK }, mesh = new Mesh(bin.keep(g), bin.keep(sakinMaterial(u, { sun: SUN, head: HEAD, glow: "e = col * vec3(1.0, 0.56, 0.20) * 0.10 * (0.4 + uNear);" }))), live = new Mesh(bin.keep(l), bin.keep(li7ayMaterial(u, { head: HEAD, glow: PANE }))); mesh.add(live); g.computeBoundingBox(); l.computeBoundingBox();
      const dark = new Mesh(plane, T.mat(SHADOW_FRAG, { uDark: { value: 0.72 } }, { ...T.soft, depthTest: false })), light = new Mesh(plane, T.mat(GLOW_FRAG, { uE: heat, uTint: { value: new Vector3(1.0, 0.66, 0.26) } }, { ...T.soft, depthTest: false }));
      mesh.frustumCulled = live.frustumCulled = dark.frustumCulled = light.frustumCulled = false; dark.renderOrder = 1; light.renderOrder = 1; mesh.renderOrder = live.renderOrder = 2; scene.add(dark, light, mesh);
      return [{ mesh, dark, glow: light, heat, near, wide: plan[0], step: plan[1] ?? 0, tall: Math.max(g.boundingBox!.max.y, l.boundingBox!.max.y), x: 0, y: 0, s: 1, yaw: 0, at: 0 }];
    });
  };
  const measure = () => {
    const plots = spotsIn(env.host, "[data-dar]"), walls = spotsIn(env.host, "[data-soukh]"); if (!plots.length) return;
    const lines = new Map<number, { top: number; h: number }>();
    homes.forEach((o, i) => {
      const e = plots[i], f = walls[i]; if (!e) return; const k = (e.x + e.w / 2 - w / 2) / (w / 2), side = k < 0 ? 1 : -1; o.yaw = side * (0.24 + 0.30 * Math.abs(k)); const wide = (o.wide * Math.cos(o.yaw) + D * Math.sin(Math.abs(o.yaw))) * 1.06;
      o.s = Math.min((e.w * 0.90) / wide, (e.h * 0.93) / (o.tall * 0.955 + 0.26), e.h * 0.66); o.x = e.x + e.w / 2 - w / 2 + side * o.s * 0.04; o.y = h / 2 - e.y - e.h + 11 + o.s * o.step; o.at = Math.abs(k) * 0.16 + (e.y / Math.max(1, h)) * 0.5;
      if (f) lines.set(Math.round(e.y), { top: h / 2 - e.y - e.h, h: f.h });
    });
    rows.forEach((r) => scene.remove(r)); rows = [...lines.values()].map(({ top, h: fh }) => {
      const key = `${w}/${Math.round(fh)}`; let g = rowGeo.get(key);
      if (!g) { const m = new Mason(), dp = 74, x = w / 2; m.use(KERB, 0).quad([-x, 0, 0], [x, 0, 0], [x, 30, -dp], [-x, 30, -dp], [[-x, 0], [x, 0], [x, 72], [-x, 72]], [1, 0.35]); m.use(brass).quad([-x, -3, 0.6], [x, -3, 0.6], [x, 0, 0.6], [-x, 0, 0.6]); m.use(KERB, 1).quad([-x, -fh, 0], [x, -fh, 0], [x, -3, 0], [-x, -3, 0], [[-x, -fh], [x, -fh], [x, -3], [-x, -3]], [0.55, 1]); m.use(brass).quad([-x, -fh - 2, 0.6], [x, -fh - 2, 0.6], [x, -fh, 0.6], [-x, -fh, 0.6]); g = bin.keep(m.build()); rowGeo.set(key, g); }
      const mesh = new Mesh(g, kerbMat); mesh.frustumCulled = false; mesh.renderOrder = 0; mesh.position.set(0, top, 0); scene.add(mesh); return mesh;
    });
  };
  return {
    scene, cam, still: true,
    set: (d) => { const fresh = d.ids.join() !== data.ids.join(), turned = d.dir !== data.dir; data = d; if (fresh) build(); if (fresh || turned) requestAnimationFrame(() => { measure(); env.wake(0.8); }); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(1500, h * 2.4, w * 3.2)); cam.eye(0, 0); measure(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 1.9;
      for (const o of homes) {
        const cy = o.y + (o.tall * o.s) / 2, dx = (hand.x - o.x) / (o.s * 0.8), dy = (hand.y - cy) / (o.s * 0.9), goal = hand.on * clamp(1.35 - Math.hypot(dx, dy)), was = o.near.value; o.near.value = damp(was, goal, 9, dt); if (Math.abs(was - o.near.value) > 0.002) live = true;
        const n = o.near.value, k = env.reduced ? 1 : clamp((clock - 0.1 - o.at) / 0.75), up = env.reduced ? 1 : k >= 1 ? 1 : 1 + Math.sin(k * Math.PI) * 0.06 - Math.pow(1 - k, 3);
        o.mesh.position.set(o.x, o.y + n * o.s * 0.045, 0); o.mesh.rotation.set(PITCH + o.y / cam.dist, o.yaw * (1 - 0.55 * n) + clamp(dx, -1, 1) * n * 0.30, 0); const sq = Math.max(0.001, up); o.mesh.scale.set(o.s * (0.86 + 0.14 * ease(k)) * (1 + 0.045 * n), o.s * sq * (1 + 0.045 * n), o.s * (0.86 + 0.14 * ease(k)) * (1 + 0.045 * n));
        o.dark.position.set(o.x + o.s * 0.16, o.y + o.s * 0.05, -1); o.dark.scale.set(o.s * (o.wide + 1.15) * sq, o.s * 0.66 * sq, 1); o.glow.position.set(o.x, o.y - o.s * 0.02, -1); o.glow.scale.set(o.s * (o.wide + 0.7), o.s * 0.42, 1); o.heat.value = (0.34 + 0.75 * n) * ease(k);
      }
      return live;
    },
    restore: stone.again, dispose: () => { bin.empty(); T.empty(); },
  };
};
