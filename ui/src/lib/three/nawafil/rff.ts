// R-reff: 5 tou7af sghar f l-bar d les onglets. Li m-khtara kat-tla3 w kat-dour; li t7t s-sba3 kat-miyyel. Blasst kol we7da = [data-tohfa] f l-HTML.
import { DataTexture, Matrix4, Mesh, Scene, Vector2, Vector3 } from "three";
import type { Env, Hand, Make, Piece } from "../atelier";
import { WindowCamera, damp, newBin } from "../kit";
import { masonMaterial } from "../mason";
import { spotsIn } from "../place";
import { toolbox } from "../today/studio";
import { TOHAF, TOHFA_X, tohfaGeometry } from "./tohaf";

export interface RffData { sel: number; dir: string }
const LEAN = [0.42, 0.66, 0.05, 0.10, 0.22], REST = [0.35, 0.25, 0.30, 0.35, 0.45];

export const makeRff: Make<RffData> = (env: Env): Piece<RffData> => {
  const T = toolbox(env), bin = newBin(), scene = new Scene(), cam = new WindowCamera(), V3 = (x: number, y: number, z: number) => ({ value: new Vector3(x, y, z) }), none = bin.keep(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); none.needsUpdate = true;
  const G = { uTime: T.time, uSun: { value: new Vector3(-0.45, 0.70, 0.75).normalize() }, uSunCol: V3(1.35, 1.14, 0.80), uSky: V3(0.36, 0.48, 0.40), uFloor: V3(0.20, 0.19, 0.11), uShade: { value: none }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1, 0) }, uScale: { value: 24 }, uNight: { value: 0.4 }, uLit: { value: new Array<number>(16).fill(1.2) }, uPlaster: V3(0.92, 0.82, 0.62), uPlasterB: V3(0.70, 0.53, 0.33) };
  const mat = bin.keep(masonMaterial(G, { fine: false, extra: TOHFA_X })), list = TOHAF.map((id) => { const mesh = new Mesh(bin.keep(tohfaGeometry(id, true)), mat); mesh.frustumCulled = false; scene.add(mesh); return { mesh, x: 0, y: 0, s: 1, up: 0, near: 0, spin: 0, vel: 0 }; });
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
    dispose: () => { bin.empty(); T.empty(); },
  };
};
