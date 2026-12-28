// "J-joujour" d les onglets: kol onglet = jazira f nefs l-bouhayra (najma d zellige b fnanes) w fo9ha t-to7fa dyalo kbira (ktab, hilal, sebha, najma). Kat-t-bna mli n-we9lo liha.
import { Mesh, Vector3 } from "three";
import { clamp, damp, ease, mix } from "../kit";
import { Mason, MAT } from "../mason";
import { TohfaId, tohfaMason } from "../nawafil/tohaf";
import { makeHarf } from "./harf";
import { PLUS, bodyMaterial, bread, shineMaterial } from "./khebz";
import type { World } from "./world";

export type IsleId = Exclude<TohfaId, "suivi">;
/** Zawiya 7da d-dar w b3d; l-camera kat-chouf l d-dakhel -> d-dar kat-ban mn b3id */
export const ISLES: Record<IsleId, { at: number; r: number; lean: number; y: number; swing: number; s: number; turn: number }> = {
  liste: { at: 0.72, r: 12.5, lean: 0.52, y: 1.28, swing: 0.50, s: 1.0, turn: 0.30 }, siyam: { at: -0.78, r: 12.5, lean: 0.02, y: 1.42, swing: 0.55, s: 1.02, turn: -0.30 },
  goul: { at: 1.42, r: 13.0, lean: 0.10, y: 1.42, swing: 0.7, s: 0.98, turn: 0.34 }, tests: { at: -1.46, r: 13.0, lean: 0.10, y: 1.40, swing: 0.9, s: 0.96, turn: -0.34 },
};
export const isleAt = (id: IsleId, v = new Vector3()) => v.set(Math.sin(ISLES[id].at) * ISLES[id].r, 0, Math.cos(ISLES[id].at) * ISLES[id].r);
const plinth = () => {
  const m = new Mason(), { brass, zellige, glow, stone } = MAT; m.in(0, -0.32, 0, 0, () => m.use(MAT.brick).star(1.70, 0.34)); m.in(0, 0.02, 0, 0, () => m.use(PLUS.white).star(1.74, 0.035)); m.in(0, 0.055, 0, 0, () => m.use(zellige, 6.5).star(1.60, 0.13)); m.in(0, 0.185, 0, 0, () => m.use(brass).star(1.62, 0.016)); m.in(0, 0.20, 0, 0, () => m.use(PLUS.white).star(1.14, 0.05)); m.in(0, 0.25, 0, Math.PI / 8, () => m.use(zellige, 9, 1).star(1.04, 0.10)); m.in(0, 0.35, 0, Math.PI / 8, () => m.use(brass).star(1.06, 0.016)); m.in(0, 0.366, 0, 0, () => m.use(PLUS.floor, 2).disc(0.66, 0.001, 40)); m.use(brass).in(0, 0.366, 0, 0, () => m.lathe([[0.70, 0], [0.70, 0.02], [0.655, 0.02]], 40));
  m.again(Array.from({ length: 8 }, (_, i) => [Math.sin((i / 8) * Math.PI * 2) * 1.36, 0.20, Math.cos((i / 8) * Math.PI * 2) * 1.36, (i / 8) * Math.PI * 2] as const), () => { m.use(stone).box(0.11, 0.06, 0.11); m.in(0, 0.06, 0, 0, () => { m.use(glow, 10).box(0.080, 0.135, 0.080, { ao: 1 }); m.use(brass); [-1, 1].forEach((x) => [-1, 1].forEach((z) => m.in(x * 0.042, 0, z * 0.042, 0, () => m.box(0.012, 0.135, 0.012, { ao: 1 })))); m.in(0, 0.135, 0, 0, () => { m.hip(0.14, 0.14, 0.09); m.in(0, 0.08, 0, 0, () => m.ball(0.015, 6)); }); }); });
  return m;
};
export const makeJazira = (W: World) => {
  const px = Math.min(1024, W.px), any = () => 1; let base: ReturnType<typeof bread> | null = null; const harf = W.keep(makeHarf(W));
  const isles: Partial<Record<IsleId, { group: ReturnType<World["group"]>; spin: Mesh; again: () => void; grain: (k: number) => void; clock: number; yaw: number; vel: number }>> = {};
  const U = { ...W.u, uBuild: { value: 9 } }, put = (b: ReturnType<typeof bread>, to: ReturnType<World["group"]> | Mesh, tag: string) => { const a = W.add(new Mesh(b.geo, W.keep(bodyMaterial({ ...U, ...b.u }))), to, 2); W.add(new Mesh(b.live, W.keep(shineMaterial({ ...U, ...b.u }))), to, 2); W.dell.add(a, undefined, b.full, tag); return a; };
  const build = (id: IsleId) => { if (isles[id]) return isles[id]!; const p = isleAt(id), group = W.group(p.x, 0, p.z); base ??= W.keep(bread(W.renderer, plinth(), { size: px, weight: any })); put(base, group, id); const m = W.keep(bread(W.renderer, tohfaMason(id, false), { size: px, weight: any })), spin = put(m, group, id); spin.parent!.children.slice(-1)[0].visible = true; const live = spin.parent!.children[spin.parent!.children.length - 1] as Mesh; group.remove(live); spin.add(live); group.rotation.y = ISLES[id].at + ISLES[id].turn; group.updateMatrixWorld(true); return (isles[id] = { group, spin, again: () => { base!.again(); m.again(); }, grain: m.grain, clock: 0, yaw: 0, vel: 0 }); };
  const v = new Vector3();
  return {
    build, harf, /** Di99a kamla ghir l l-jazira li 7na fiha (wla ghadyin liha); alone = l-khrin y-rej3ou sghar */ focus: (id: IsleId | null, alone: boolean) => { if (id) { base?.grain(1); isles[id]?.grain(1); } if (alone) { if (!id) base?.grain(0.25); (Object.keys(isles) as IsleId[]).forEach((k) => { if (k !== id) isles[k]!.grain(0.25); }); } }, again: () => Object.values(isles).forEach((x) => x?.again()),
    /** active: l-jazira li l-camera fiha; hand: jerr (px) 3la t-to7fa */
    frame: (dt: number, t: number, active: IsleId | null, title: string, wide: number, hand: { drag: number; w: number; down: boolean }, cam: Vector3) => {
      let live = false; (Object.keys(isles) as IsleId[]).forEach((id) => {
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
