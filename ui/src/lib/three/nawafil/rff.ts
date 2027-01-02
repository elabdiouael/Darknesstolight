// R-reff: 5 tou7af sghar f l-bar d les onglets (Blender: tools/denya/tohaf.py, nefs li fo9 l-jouzour). Li m-khtara kat-tla3 w kat-dour; li t7t s-sba3 kat-miyyel. Blasst kol we7da = [data-tohfa] f l-HTML.
import { Mesh, Scene, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { WindowCamera, damp, newBin } from "../kit";
import { Cooked, skin, unpack } from "../denya/mjessem";
import { spotsIn } from "../place";
import { toolbox } from "../today/studio";
import { li7ayMaterial, sakinMaterial } from "./sakin";
import { TOHAF } from "./tohaf";

export interface RffData { sel: number; dir: string }
const LEAN = [0.42, 0.66, 0.05, 0.10, 0.22], REST = [0.35, 0.25, 0.30, 0.35, 0.45];

export const makeRff = (src: Cooked): Make<RffData> => (env: Env): Piece<RffData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), V3 = (x: number, y: number, z: number) => ({ value: new Vector3(x, y, z) }), SUN = [-0.45, 0.70, 0.75] as const;
  const G = { uTime: T.time, uSun: { value: new Vector3(...SUN).normalize() }, uSunCol: V3(1.55, 1.28, 0.88), uSky: V3(0.44, 0.56, 0.48), uFloor: V3(0.24, 0.22, 0.13), uLampK: { value: 0.6 } }, b = bin.keep(skin(env.renderer, src, { size: env.lite ? 512 : 1024, fine: 512 }));
  // Kay-douro: d-dow d s-sma m-tboukh, ch-chems kat-t-7seb hna
  const stone = bin.keep(sakinMaterial({ ...G, ...b.u }, { sun: SUN, glow: "l.b = 0.7 * max(dot(G, S), 0.0) + l.b * 0.3;" })), shine = bin.keep(li7ayMaterial(G, { glow: "e = mix(vec3(1.0, 0.50, 0.14), vec3(1.0, 0.80, 0.46), pow(max(dot(N, V), 0.0), 2.0)) * 1.5;" }));
  const list = TOHAF.map((id) => { const mesh = new Mesh(bin.keep(unpack(src.glb, `stone_${id}`)!), stone), live = new Mesh(bin.keep(unpack(src.glb, `live_${id}`)!), shine); mesh.add(live); mesh.frustumCulled = live.frustumCulled = false; scene.add(mesh); return { mesh, x: 0, y: 0, s: 1, up: 0, near: 0, spin: 0, vel: 0 }; });
  let data: RffData = { sel: 0, dir: "" }, w = 1, h = 1, clock = 0;
  const place = () => { spotsIn(env.host, "[data-tohfa]").forEach((e, i) => { const o = list[i]; if (!o) return; o.x = e.x + e.w / 2 - w / 2; o.y = h / 2 - e.y - e.h / 2; o.s = Math.min(e.w, e.h) / 2; }); };
  return {
    scene, cam, still: env.lite, // tilifoun d3if: 0 frame ila ma tbeddel walou
    set: (d) => { const kick = d.sel !== data.sel, turned = d.dir !== data.dir; data = d; if (kick && list[d.sel]) list[d.sel].vel = 7; if (turned) requestAnimationFrame(() => { place(); env.wake(0.6); }); },
    size: (a, b) => { w = a; h = b; cam.size(a, b, 700); cam.eye(0, 0); place(); },
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; clock += dt; let live = clock < 1.6;
      list.forEach((o, i) => {
        const on = i === data.sel ? 1 : 0, was = o.up; o.up = damp(o.up, on, 8, dt); if (Math.abs(was - o.up) > 1e-3) live = true;
        const near = hand.on * Math.max(0, 1 - Math.abs(hand.x - o.x) / (o.s * 1.9)); o.near = damp(o.near, near, 10, dt); o.vel = damp(o.vel, on * 0.5, 2.6, dt); if (o.vel > 0.6 || Math.abs(near - o.near) > 0.01) live = true; o.spin = on || o.vel > 0.05 ? o.spin + o.vel * dt : damp(o.spin, Math.round(o.spin / (Math.PI * 2)) * Math.PI * 2, 4, dt);
        const book = i === 1 && on ? Math.sin(o.spin) * 0.6 : o.spin; o.mesh.position.set(o.x, o.y + o.up * o.s * 0.16 + (on ? Math.sin(t * 1.6) * 0.7 : 0), 0); o.mesh.rotation.set(LEAN[i], REST[i] * (1 - o.up) + book + o.near * 0.9, 0); o.mesh.scale.setScalar(o.s * (1 + 0.20 * o.up + 0.12 * o.near) * Math.min(1, 0.4 + clock * 1.4));
      });
      return live;
    },
    restore: b.again, dispose: () => { bin.empty(); T.empty(); },
  };
};
