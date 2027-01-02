// "Dounya d s-salat": triya kbira d dheb w zjaj m-3ell9a wast 9a3a m-zouwwe9a. Kol 9endil = sala b smiytha w we9tha; kay-ch3el mli t-sellat.
//  - D-dow kay-tbe3 l-we9t: ch-chems (b lil l-9mar) kat-dkhel mn chrjem m-zouwwe9 w t-tsswira dyalo kat-mchi 3la l-7it, m3a dell d t-triya
//  - Jerr t-triya: kat-dour, w kol 9endil kay-ji l-9eddam. Jerr l-7it: l-we9t kay-t-7errek ("scrub"). L-adhan: mwaj d dheb 3la l-7itan
import { Group, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, Vector4, type IUniform } from "three";
import { clamp, damp, ease, mix } from "../kit";
import { newAir } from "../denya/ard";
import type { StageOptions } from "../denya/denya";
import { makeFilm } from "../denya/film";
import { Hand, Stage, View, makeLens } from "../denya/lens";
import { moodAt } from "../denya/mood";
import type { World3D } from "../denya/mount";
import { cooked } from "../denya/mjessem";
import { makeWorld, stoneSizes } from "../denya/world";
import { WIN } from "./dakhel";
import { makeQa3a } from "./qa3a";
import { TriyaData, makeGhobar, makeTriya } from "./triya";

export interface SalatWorld extends TriyaData {
  /** Blasst ch-chems (wla l-9mar) f d-dewra: -1 = tlou3, 0 = l-west, 1 = ghroub */ sun: number; night: boolean; /** nefs l-ma3na d Nawafil (mood.ts) */ angle: number; alt: number; phase: number;
  /** L-9endil li tbeddel daba (-1: walou); go kay-tzad b 1 kol merra */ aim: number; go: number; /** l-adhan khddam */ ring: boolean; /** s-sba3 kay-7errek l-we9t: d-dow kay-tbe3 bla t-ta2khir */ held: boolean;
}
const FOV = 34, T2 = 2 * Math.tan((FOV * Math.PI) / 360), /** 3erd, 3louw, l-west d li khass y-ban */ FIT = [3.02, 4.90, 2.72] as const, PC = [3.2, 5.40, 2.95] as const;
export const makeDounya = (o: StageOptions): Stage<SalatWorld> => {
  const air = newAir(), film = makeFilm(o.renderer, air, true, o.phone), lens = makeLens(film), scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, 0.5, 60), hall = new Group(), most = o.renderer.capabilities.maxTextureSize; scene.add(hall);
  const W = makeWorld({ renderer: o.renderer, air, scene, calm: o.calm, small: !!o.small, phone: !!o.phone, plants: false, ...stoneSizes(o, most), wake: o.wake }), U = { ...W.u, uQ: { value: Array.from({ length: 6 }, () => new Vector4(0, 3, 0, 0)) }, uWarm: { value: new Vector3(1.0, 0.56, 0.20) }, uAdhan: { value: 0 }, uStars: { value: 0 }, uSpin: { value: 0 }, uSpot: { value: new Vector3() } } as Record<string, IUniform> & typeof W.u & { uSpot: { value: Vector3 } }, dust = W.keep(makeGhobar(U.uQ, U.uWarm));
  // L-mjessmat d Blender kay-bdaw y-telecharjiw mn l-lewwel, f nefs l-we9t
  let gone = false; const models = Promise.all(["triya", "qa3a"].map((n) => cooked(`/salat/${n}`))); models.catch(() => {});
  let triya: ReturnType<typeof makeTriya>, room: ReturnType<typeof makeQa3a>, data!: SalatWorld, view: View = lens.view, first = true, clock = 0, zoomT = 0, zoom = 0, alt = 0.4, sun = 0, night = 0, froze = 0, mode: "" | "turn" | "sky" = "", ring = 0, seen = -9, due = 0;
  const shot = { ox: 0, oy: 0 }, v = new Vector3(), key = new Vector3(), ray = new Raycaster(), nd = new Vector2(), C = new Vector3(0, 2.9, -1.6), eco = () => { U.uEco.value = lens.eco ? 1 : 0; };
  const wide = () => view.w > 820, far = (w: number, h: number) => { const W_ = Math.max(80, view.w - view.left - view.right), H_ = Math.max(80, view.h - view.top - view.bottom - view.low); return Math.max((w * view.h) / (T2 * W_), (h * view.h) / (T2 * H_)); }, aimRay = (x: number, y: number) => { ray.setFromCamera(nd.set(x, y), cam); return ray.ray; };
  return {
    scene, cam,
    build: async (d, rest) => { data = d; const [a, b] = await models; if (gone) return; room = makeQa3a(W, b, U); hall.add(room.mesh); await rest(); triya = makeTriya(W, a, U, hall); film.over(dust.scene, dust.u); await rest(); triya.set(d); alt = d.alt; sun = d.sun; night = d.night ? 1 : 0; },
    later: async () => {},
    set: (d) => { const kick = !!data && d.go !== data.go; data = d; triya.set(d); if (kick && d.aim >= 0) zoomT = 2.2; },
    go: (_where, cut) => { if (cut) first = true; },
    size: (x, usual, most_, native) => { view = x; return lens.size(x, usual, most_, native); }, mega: lens.mega, doze: lens.doze, look: (x) => { view = x; lens.look(x); },
    rest: (on) => { const y = lens.rest(on); eco(); return y; }, quality: (n) => { const y = lens.quality(n); eco(); return y; },
    ripple: (t) => { dust.u.uT.value = t; return film.ripple(cam, t, froze); }, again: () => { triya.again(); room.again(); W.dell.stale(); seen = -9; },
    pick: (x, y) => triya.pick(aimRay(x, y)),
    frame: (dt, t, hand: Hand) => {
      U.uClock.value = t; dust.u.uT.value = t; clock += dt; let live = clock < 4.2; const calm = o.calm ? 0.6 : 1;
      // ---- L-yed: fo9 t-triya kat-dour; fo9 l-7it kay-t-7errek l-we9t
      if (hand.down && Math.abs(hand.pull) > 3) { if (!mode) { mode = triya.near(aimRay(hand.x, hand.y)) ? "turn" : "sky"; if (mode === "sky") o.emit("sky", 1); } } else if (mode) { if (mode === "sky") o.emit("sky", 0); mode = ""; }
      if (mode === "turn") { triya.drag((hand.dx * cam.position.z * T2) / view.h, dt); live = true; } else if (mode === "sky" && hand.dx) { o.emit("scrub", ((data.rtl ? -2 : 2) * hand.dx) / Math.max(1, view.w * (wide() ? 0.62 : 0.80))); live = true; }
      zoomT -= dt; zoom = damp(zoom, zoomT > 0 ? 1 : 0, zoomT > 0 ? 2.4 : 1.4, dt); if (zoom > 0.01 && zoom < 0.99) live = true;
      // ---- L-camera: ta7t chwiya, kat-hezz 3iniha l t-taj
      const intro = 1 - ease(clock / 3.2), s = view.scroll, az = (Math.sin(t * 0.21) * 0.022 * calm + hand.lookX * 0.10) - intro * 0.16, pitch = -0.055 - hand.lookY * 0.030 + s * 0.20 + intro * 0.05, fit = wide() ? PC : FIT, d = far(fit[0], fit[1]) * mix(1, wide() ? 0.94 : 0.90, zoom) * (1 + intro * 0.12 + s * 0.05), ty = fit[2] - 0.30 * zoom + s * 0.5;
      cam.position.set(Math.sin(az) * Math.cos(pitch) * d, ty + Math.sin(pitch) * d, Math.cos(az) * Math.cos(pitch) * d); const gx = view.w / 2 - (view.left + view.w - view.right) / 2, gy = view.h / 2 - (view.top + view.h - view.bottom - view.low) / 2, l = first ? 60 : 4; shot.ox = damp(shot.ox, gx, l, dt); shot.oy = damp(shot.oy, gy, l, dt); cam.aspect = view.w / view.h; cam.setViewOffset(view.w, view.h, shot.ox, shot.oy, view.w, view.h); cam.lookAt(v.set(0, ty, 0)); cam.updateMatrixWorld(true);
      // ---- D-dow: t-tsswira d ch-chrjem kat-mchi 3la l-7it mn tlou3 l ghroub (b lil: l-9mar)
      const q = first ? 60 : data.held || mode === "sky" ? 14 : 2.2, was = alt + sun; alt = damp(alt, data.alt, q, dt); if (night > 0.5 !== data.night) { night = data.night ? 1 : 0; sun = data.sun; } else sun = damp(sun, data.sun, q, dt); if (Math.abs(was - alt - sun) > 4e-4) live = true;
      const m = moodAt(alt), x = sun * (data.rtl ? -1 : 1), low = clamp((1 - Math.abs(sun)) * 16 + 0.10), spot = U.uSpot.value.set(x * (wide() ? 2.5 : 1.55), 2.35 + 1.25 * sun * sun, -4.45); key.set(WIN[0], WIN[1], WIN[2]).sub(spot).normalize(); U.uKeyD.value.copy(key); U.uOrb.value.copy(key);
      U.uKeyC.value.fromArray(m.key as unknown as number[]).multiplyScalar(low * mix(1, 1.9, m.night)); U.uAmbC.value.fromArray(m.amb as unknown as number[]).multiplyScalar(0.95).add(v.set(0.15, 0.130, 0.092).multiplyScalar(1 - 0.78 * m.night)); U.uFloor.value.fromArray(m.flo as unknown as number[]).multiplyScalar(0.80).add(v.set(0.070, 0.056, 0.034).multiplyScalar(1 - 0.7 * m.night)); U.uDark.value = m.night; U.uLampK.value = m.lamp;
      ring = damp(ring, data.ring ? 1 : 0, 1.6, dt); if (data.ring || ring > 0.02) live = true;
      if (triya.frame(dt, t, cam, m.lamp, ring, mode === "turn")) live = true; scene.updateMatrixWorld(true); W.dell.cast(key, C, 5.4);
      // ---- N3ikas d l-bit f d-dheb: ghir mli d-dow kay-t-beddel (wa7da f 0.12s)
      const Q = U.uQ.value as Vector4[], tint = alt * 3 + sun * 2 + night * 5 + ring + Q.reduce((a, b) => a + b.w, 0) * 0.6; due -= dt; if (Math.abs(tint - seen) > 0.03 && (due <= 0 || first)) { seen = tint; due = 0.12; triya.mirror(); }
      dust.u.uPt.value = 3.4 * lens.res() * (wide() ? 1.3 : 1); dust.u.uK.value = mix(0.55, 1, m.lamp); first = false; return live;
    },
    draw: (x) => { froze = U.uClock.value; film.render(scene, cam, { hide: [], exposure: mix(0.98, 0.92, U.uDark.value), bloom: 0.10, rays: 0, fade: x.fade, low: view.low, top: x.top }); },
    dispose: () => { gone = true; film.dispose(); W.dispose(); },
  };
};
export const SALAT: World3D<SalatWorld> = { make: makeDounya, where: () => "salat", skirt: () => ({ fade: 96, top: 0 }) };
