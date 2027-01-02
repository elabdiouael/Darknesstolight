// "Dounya d s-salat": som3a b 5 tab9at (kol tab9a = sala b smiytha w we9tha) wast mdina 9dima kbira, w ch-chems / l-9mar li kay-diro d-dewra d 24 sa3a mora l-fanous.
//  - Jerr s-sma: ch-chems kat-tbe3 s-sba3, d-dell w l-alwan kaytbeddlou, w l-page kat-goul ina we9t ("scrub"). Jerr s-som3a: l-mdina kat-dour
//  - Kol sala t-sellat: ch-chrajem d tab9at-ha kay-t-7ellou, w mouja d d-dow kat-khrej 3la khoms d l-mdina. L-adhan: 7al9at d d-dhab fo9 s-stou7a
import { PerspectiveCamera, Raycaster, Scene, Vector2, Vector3 } from "three";
import { clamp, damp, ease, mix } from "../kit";
import { makeArd, newAir } from "../denya/ard";
import type { StageOptions } from "../denya/denya";
import { makeFilm } from "../denya/film";
import { Hand, Stage, View, makeLens } from "../denya/lens";
import { lightsAt, moodAt } from "../denya/mood";
import type { World3D } from "../denya/mount";
import { cooked } from "../denya/mjessem";
import { makeWorld, stoneSizes } from "../denya/world";
import { makeMdina } from "./mdinaKbira";
import { TF, tierY } from "./mdina";
import { makeSnounou } from "./snounou";
import { Som3aData, makeSom3a } from "./som3a";

export interface SalatWorld extends Som3aData {
  /** Blasst ch-chems (wla l-9mar) f d-dewra: -1 = tlou3, 0 = l-west, 1 = ghroub. night: l-9mar */ sun: number; night: boolean; /** nefs l-ma3na d Nawafil (mood.ts) */ angle: number; alt: number; phase: number;
  /** Tab9a li tbeddlat daba (-1: walou); go kay-tzad b 1 kol merra */ aim: number; go: number; /** l-adhan khddam */ ring: boolean; /** s-sba3 kay-7errek l-we9t: ch-chems kat-tbe3 bla t-ta2khir */ held: boolean;
}
const FOV = 34, T2 = 2 * Math.tan((FOV * Math.PI) / 360), FIT = [2.35, 5.30, 2.62] as const;
export const makeDounya = (o: StageOptions): Stage<SalatWorld> => {
  const air = newAir(), ard = makeArd(air), film = makeFilm(o.renderer, air, true, o.phone), lens = makeLens(film), scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, 0.3, 260), most = o.renderer.capabilities.maxTextureSize; scene.add(ard.sky, ard.hills); ard.sky.material.fragmentShader = ard.sky.material.fragmentShader.replace("mix(0.026, 0.031, uMoon)", "mix(0.0165, 0.023, uMoon)"); // tilifoun: ch-chrjem day9
  const W = makeWorld({ renderer: o.renderer, air, scene, calm: o.calm, ...stoneSizes(o, most), wake: o.wake }), U = W.u, birds = W.keep(makeSnounou());
  // L-mjessmat d Blender kay-bdaw y-telecharjiw mn l-lewwel, f nefs l-we9t
  let gone = false; const models = Promise.all(["som3a", "jami3", "dyour"].map((n) => cooked(`/salat/${n}`))); models.catch(() => {});
  let tower: ReturnType<typeof makeSom3a>, town: ReturnType<typeof makeMdina> | undefined, data!: SalatWorld, view: View = lens.view, first = true, clock = 0, yaw = 0, vel = 0, hold = 0, zoomT = 0, zoom = 0, high = 2.6, alt = 0.4, angle = 0, sun = 0, night = 0, froze = 0, mode: "" | "turn" | "sky" = "", ring = 0, ringT = 0;
  const wave = [0, 0, 0, 0, 0], shot = { ox: 0, oy: 0 }, v = new Vector3(), key = new Vector3(), ray = new Raycaster(), nd = new Vector2(), C = new Vector3(0, 1.0, -2.2), thin = () => town?.thin(lens.step > 4 ? 0.6 : 1), eco = () => { U.uEco.value = lens.eco ? 1 : 0; };
  const wide = () => view.w > 820, far = (w: number, h: number) => { const W_ = Math.max(80, view.w - view.left - view.right), H_ = Math.max(80, view.h - view.top - view.bottom - view.low); return Math.max((w * view.h) / (T2 * W_), (h * view.h) / (T2 * H_)); }, aimRay = (x: number, y: number) => { ray.setFromCamera(nd.set(x, y), cam); return ray.ray; };
  /** S-sma: l-9ows d ch-chems kay-b9a dakhel ch-chrjem (tilifoun day9) */
  const orbAt = (s: number, out: Vector3) => { s *= data.rtl ? -1 : 1; const half = Math.atan((T2 / 2) * (view.w / view.h)), off = Math.atan((shot.ox / view.h) * T2), az = (off + s * half * (wide() ? 0.62 : 0.80)), up = 0.030 + (wide() ? 0.112 : 0.072) * Math.cos((s * Math.PI) / 2); return out.set(Math.sin(az), Math.tan(up), -Math.cos(az)).normalize().applyAxisAngle(v.set(0, 1, 0), yaw + base()); };
  const base = () => 0.10 * (wide() ? 1.6 : 1) + Math.sin(clock * 0.32) * 0.030 * (o.calm ? 0.6 : 1);
  return {
    scene, cam,
    build: async (d, rest) => { data = d; const [som3a, jami3, dyour] = await models; if (gone) return; tower = makeSom3a(W, { som3a, jami3 }); await rest(); town = makeMdina(W, dyour); thin(); film.over(birds.scene, birds.u); await rest(); tower.set(d); alt = d.alt; angle = d.angle; sun = d.sun; night = d.night ? 1 : 0; d.state.forEach((s, i) => { wave[i] = s === 1 ? 40 : 0; }); },
    later: async () => {},
    set: (d) => { const kick = !!data && d.go !== data.go; data = d; tower.set(d); if (kick && d.aim >= 0) { zoomT = 1.9; high = tierY(d.aim) + TF * 0.5; hold = 0; } if (d.ring) ringT = 0; },
    go: (_where, cut) => { if (cut) first = true; },
    size: (x, usual, most_, native) => { view = x; return lens.size(x, usual, most_, native); }, mega: lens.mega, doze: lens.doze, look: (x) => { view = x; lens.look(x); },
    rest: (on) => { const y = lens.rest(on); eco(); return y; }, quality: (n) => { const was = lens.step > 4, y = lens.quality(n); eco(); if (lens.step > 4 !== was) thin(); return y; },
    ripple: (t) => { birds.u.uT.value = t; return film.ripple(cam, t, froze); }, again: () => { tower.again(); town?.again(); W.dell.stale(); },
    pick: (x, y) => tower.pick(aimRay(x, y)),
    frame: (dt, t, hand: Hand) => {
      U.uClock.value = t; birds.u.uT.value = t; clock += dt; let live = clock < 3.4; const calm = o.calm;
      // ---- L-yed: fo9 s-som3a kat-dour l-mdina; f s-sma kat-jerr ch-chems
      if (hand.down && Math.abs(hand.pull) > 3) { if (!mode) { mode = tower.near(aimRay(hand.x, hand.y)) ? "turn" : "sky"; if (mode === "sky") o.emit("sky", 1); } } else if (mode) { if (mode === "sky") o.emit("sky", 0); mode = ""; }
      if (mode === "turn") { const soft = Math.max(0.10, 1 - Math.pow(Math.min(1, Math.abs(yaw) / 1.25), 2)), out = Math.sign(yaw) === -Math.sign(hand.dx) ? soft : 1, s = (-hand.dx / Math.max(320, Math.min(view.w, 900))) * 2.6 * out; yaw += s; vel = mix(vel, s / Math.max(dt, 0.004), 0.35); hold = 1.8; zoomT = 0; live = true; }
      else { if (mode === "sky" && hand.dx) { o.emit("scrub", ((data.rtl ? -2 : 2) * hand.dx) / Math.max(1, view.w * (wide() ? 0.62 : 0.80))); live = true; } if (Math.abs(vel) > 0.25) { yaw += vel * dt; vel = damp(vel, 0, Math.abs(yaw) > 1 && Math.sign(yaw) === Math.sign(vel) ? 9 : 3, dt); live = true; } else { vel = 0; hold -= dt; if (hold <= 0) { const was = yaw; yaw = damp(yaw, 0, 1.8, dt); if (Math.abs(was - yaw) > 4e-4) live = true; } } }
      zoomT -= dt; zoom = damp(zoom, zoomT > 0 ? 1 : 0, zoomT > 0 ? 2.6 : 1.5, dt); if (zoom > 0.01 && zoom < 0.99) live = true;
      // ---- L-camera
      const intro = 1 - ease(clock / 3.0), s = view.scroll, az = yaw + base() * (1 - 0.5 * zoom) + hand.lookX * 0.07 + intro * (calm ? 0 : -0.55), pitch = 0.105 + hand.lookY * 0.025 + s * 0.16 + intro * (calm ? 0 : 0.10), d = far(FIT[0], FIT[1]) * (1 + 0.05 * Math.abs(Math.sin(yaw))) * mix(1, wide() ? 0.90 : 0.80, zoom) * (1 + intro * (calm ? 0 : 0.40) + s * 0.08), ty = mix(FIT[2], high, zoom * (wide() ? 0.25 : 0.55)) + s * 0.4;
      cam.position.set(Math.sin(az) * Math.cos(pitch) * d, ty + Math.sin(pitch) * d, Math.cos(az) * Math.cos(pitch) * d); const gx = view.w / 2 - (view.left + view.w - view.right) / 2, gy = view.h / 2 - (view.top + view.h - view.bottom - view.low) / 2, l = first ? 60 : 4; shot.ox = damp(shot.ox, gx, l, dt); shot.oy = damp(shot.oy, gy, l, dt); cam.aspect = view.w / view.h; cam.setViewOffset(view.w, view.h, shot.ox, shot.oy, view.w, view.h); cam.lookAt(v.set(0, ty, 0)); cam.updateMatrixWorld(true); U.uPt.value = (view.h * lens.res() * 0.115) / T2;
      // ---- S-sma w d-dow
      const q = first ? 60 : data.held || mode === "sky" ? 14 : 2.2, was = alt + angle + sun; alt = damp(alt, data.alt, q, dt); angle = damp(angle, data.angle, q, dt); const flip = night > 0.5 !== data.night; if (flip && !first) { night = data.night ? 1 : 0; sun = data.sun; } else { night = data.night ? 1 : 0; sun = damp(sun, data.sun, q, dt); } if (Math.abs(was - alt - angle - sun) > 4e-4) live = true;
      const m = moodAt(alt), f = lightsAt(key, U.uOrb.value, data.rtl ? -angle : angle, alt, 0.12, 0); orbAt(sun, U.uOrb.value); const low = clamp((1 - Math.abs(sun)) * 14 + 0.05); U.uMoon.value = night; U.uDisc.value = Math.min(low, 1) * (night ? 1 : 1) * (f.disc * 0 + 1); U.uKeyD.value.copy(key); U.uZen.value.fromArray(m.zen as unknown as number[]); U.uMid.value.fromArray(m.mid as unknown as number[]); U.uHor.value.fromArray(m.hor as unknown as number[]); U.uGlow.value.fromArray(m.glow as unknown as number[]); U.uKeyC.value.fromArray(m.key as unknown as number[]); U.uAmbC.value.fromArray(m.amb as unknown as number[]); U.uFloor.value.fromArray(m.flo as unknown as number[]); U.uDark.value = m.night; U.uLampK.value = m.lamp; U.uPhase.value = data.phase;
      const day = clamp(1 - m.night * 1.6); birds.day(day * 0.92); birds.u.uInk.value = [0.05 + 0.10 * m.night, 0.07, 0.07 - 0.03 * m.night];
      // ---- Mouja d d-dow (kol sala = khoms d l-mdina), w 7al9at l-adhan
      ring = damp(ring, data.ring ? 1 : 0, 1.6, dt); if (data.ring) { ringT += dt; live = true; } if (town) { town.U.uRing.value = ring > 0.02 ? Math.max(0.01, ringT + 0.01) : 0; data.state.forEach((x, i) => { const on = x === 1, was_ = wave[i]; wave[i] = on ? Math.min(40, was_ + dt * (first ? 400 : 7.5)) : damp(was_, 0, 5, dt); if (on ? was_ < 27 : was_ > 0.05) live = true; town!.U.uWave.value[i] = wave[i]; }); town.chjer.frame(); }
      if (tower.frame(dt, t, az, ring)) live = true; scene.updateMatrixWorld(true); W.dell.cast(key, C, 8.6); first = false; return live;
    },
    draw: (x) => { froze = U.uClock.value; film.render(scene, cam, { hide: [], exposure: mix(0.56, 0.86, U.uDark.value), bloom: 0.085, rays: 0.5 * (1 - 0.6 * U.uMoon.value) * U.uDisc.value, fade: x.fade, low: view.low, top: x.top }); },
    dispose: () => { gone = true; film.dispose(); ard.dispose(); W.dispose(); },
  };
};
export const SALAT: World3D<SalatWorld> = { make: makeDounya, where: () => "salat", skirt: () => ({ fade: 96, top: 0 }) };
