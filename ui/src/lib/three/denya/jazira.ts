// "J-joujour" d les onglets: kol onglet = jazira f nefs l-bouhayra (najma d zellige b fnanes) w fo9ha t-to7fa dyalo kbira (ktab, hilal, sebha, najma). Kolhom f mjessam wa7ed d Blender (tools/denya/tohaf.py): nefs t-tsawer.
import { BufferGeometry, Mesh, Vector3 } from "three";
import { clamp, damp, ease, mix } from "../kit";
import type { TohfaId } from "../nawafil/tohaf";
import { makeHarf } from "./harf";
import { shineMaterial } from "./khebz";
import { Cooked, castMaterial, skin, unpack } from "./mjessem";
import type { World } from "./world";

export type IsleId = Exclude<TohfaId, "suivi">;
/** Zawiya 7da d-dar w b3d; l-camera kat-chouf l d-dakhel -> d-dar kat-ban mn b3id */
export const ISLES: Record<IsleId, { at: number; r: number; lean: number; y: number; swing: number; s: number; turn: number }> = {
  liste: { at: 0.72, r: 12.5, lean: 0.52, y: 1.28, swing: 0.50, s: 1.0, turn: 0.30 }, siyam: { at: -0.78, r: 12.5, lean: 0.02, y: 1.42, swing: 0.55, s: 1.02, turn: -0.30 },
  goul: { at: 1.42, r: 13.0, lean: 0.10, y: 1.42, swing: 0.7, s: 0.98, turn: 0.34 }, tests: { at: -1.46, r: 13.0, lean: 0.10, y: 1.40, swing: 0.9, s: 0.96, turn: -0.34 },
};
export const isleAt = (id: IsleId, v = new Vector3()) => v.set(Math.sin(ISLES[id].at) * ISLES[id].r, 0, Math.cos(ISLES[id].at) * ISLES[id].r);
export const makeJazira = (W: World, src: Cooked) => {
  const harf = W.keep(makeHarf(W)), U = { ...W.u, uBuild: { value: 9 } }, b = W.keep(skin(W.renderer, src, { size: W.mid, fine: W.far })), stone = W.keep(castMaterial({ ...U, ...b.u })), /** 7: 9endil l-hlal w 9elb n-najma, dima ch3alin (l-baqi kay-tbe3 d-dar) */ lit = new Array<number>(16).fill(0), live = W.keep(shineMaterial({ ...U, uLit: { value: lit } })), geo = new Map<string, BufferGeometry>(), part = (n: string) => { let g = geo.get(n); if (!g) { g = W.keep(unpack(src.glb, n)!); geo.set(n, g); } return g; };
  const isles: Partial<Record<IsleId, { group: ReturnType<World["group"]>; spin: Mesh; clock: number; yaw: number; vel: number }>> = {};
  const put = (n: string, to: ReturnType<World["group"]>, tag: string) => { const a = W.add(new Mesh(part(`stone_${n}`), stone), to, 2); W.add(new Mesh(part(`live_${n}`), live), a, 2); W.dell.add(a, undefined, undefined, tag); return a; };
  const build = (id: IsleId) => { if (isles[id]) return isles[id]!; const p = isleAt(id), group = W.group(p.x, 0, p.z); put("plinth", group, id); const spin = put(id, group, id); group.rotation.y = ISLES[id].at + ISLES[id].turn; group.updateMatrixWorld(true); return (isles[id] = { group, spin, clock: 0, yaw: 0, vel: 0 }); };
  const v = new Vector3();
  return {
    build, harf, again: b.again,
    /** active: l-jazira li l-camera fiha; hand: jerr (px) 3la t-to7fa */
    frame: (dt: number, t: number, active: IsleId | null, title: string, wide: number, hand: { drag: number; w: number; down: boolean }, cam: Vector3) => {
      let live = false; const all = W.u.uLit.value as number[]; for (let i = 0; i < 16; i++) lit[i] = all[i]; lit[7] = 1.25; (Object.keys(isles) as IsleId[]).forEach((id) => {
        const o = isles[id]!, on = id === active, c = ISLES[id]; if (!on) { o.clock = 0; return; } o.clock += dt; if (o.clock < 2.6) live = true;
        if (hand.down && hand.drag) { const s = (hand.drag / Math.max(260, Math.min(hand.w, 520))) * 4.4; o.yaw += s; o.vel = mix(o.vel, s / Math.max(dt, 0.004), 0.35); live = true; }
        else { o.vel = damp(o.vel, c.swing ? 0 : W.calm ? 0.16 : 0.32, 1.8, dt); o.yaw += o.vel * dt; if (c.swing) o.yaw = damp(o.yaw, Math.round(o.yaw / (Math.PI * 2)) * Math.PI * 2, 1.3, dt); if (Math.abs(o.vel) > 0.6) live = true; }
        const up = ease((o.clock - 0.25) / 1.5), a = o.yaw + (c.swing ? Math.sin(t * 0.5) * c.swing * 0.5 : 0) - (1 - up) * (W.calm ? 0.6 : 3.0); o.spin.rotation.set(c.lean + Math.sin(t * 0.7) * 0.03, a, 0); o.spin.position.y = c.y + Math.sin(t * 0.9) * 0.035 - (1 - up) * 0.9; o.spin.scale.setScalar(c.s * mix(0.55, 1, up)); o.group.updateMatrixWorld(true); W.dell.stale();
        // L-7orouf: 9eddam l-jazira, wejh-hom l l-camera
        harf.set(title, wide); harf.mesh.visible = !!title; v.copy(cam).sub(o.group.position).setY(0).normalize(); harf.mesh.position.copy(o.group.position).addScaledVector(v, 2.28); harf.mesh.rotation.y = Math.atan2(v.x, v.z); harf.u.uIn.value = mix(-0.05, 2.4, clamp(ease((o.clock - 0.5) / 1.3))) + (o.clock > 2 ? 9 : 0);
      }); if (!active) harf.mesh.visible = false; return live;
    },
  };
};
