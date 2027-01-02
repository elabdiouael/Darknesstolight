// "D-DENYA" d Nawafil: 3alam wa7ed fih d-dar w jnanha, 4 joujour (les onglets) w jbel d 30 yum, 3la nefs l-bouhayra, t7t nefs s-sma. L-mokhrij (camera) hna:
//  - Kol blassa = "wa9fa" (hadaf, jiha, 3louw, b3d). L-camera kat-tir mn wa7da l wa7da fo9 l-ma; b "Réduire les animations": ghir t-tfya w ch-che3la
//  - S-sma kat-tbe3 s-sa3a l-7a9i9iya f d-dar; kol jazira 3endha sa3a dyalha
//  - L-yed: f d-dar kat-dour l-camera 3liha (w kat-rje3 bo7dha), f l-jazira kat-dewwer t-to7fa, f j-jbel = safar bin l-iyam
import { PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from "three";
import { clamp, damp, ease, mix } from "../kit";
import { makeArd, newAir } from "./ard";
import { Y1, Y2, colX } from "./bni";
import { DarData, YH, makeDar } from "./dar";
import { makeFilm } from "./film";
import { JBEL_AT, JY, Jbal, JbelData, makeJbal } from "./jbal";
import { ISLES, IsleId, isleAt, makeJazira } from "./jazira";
import { makeJnan } from "./jnan";
import { Hand, Stage, View, makeLens } from "./lens";
import { cooked } from "./mjessem";
import { lightsAt, moodAt } from "./mood";
import { makeWorld, stoneSizes } from "./world";

export type Place = "dar" | IsleId | "jbel";
export interface DenyaData { place: Exclude<Place, "jbel">; dar: DarData; jbel: JbelData; /** 3lach n-chofo f d-dar: 0..5 sala, 10..17 nebta, 20 l-bab; go kay-tzad b 1 kol merra */ aim: number; go: number; zoom: boolean; /** ch-chems d daba */ angle: number; alt: number; phase: number; title: string }
interface Pose { t: Vector3; az: number; pitch: number; d: number }
const HOURS: Record<Exclude<Place, "dar">, readonly [alt: number, angle: number]> = { liste: [0.115, 0.95], siyam: [-0.62, 0], goul: [-0.015, -1.1], tests: [0.46, -0.75], jbel: [-0.15, 1.15] };
/** 9yas li khass y-dkhel f ch-chrjem: 3erd, 3louw, west (y) */
const FITS = { dar: [2.62, 3.90, 1.90], isle: [2.95, 2.95, 1.05], jbel: [4.60, 3.45, 1.12] } as const;
const FOV = 34, T2 = 2 * Math.tan((FOV * Math.PI) / 360), TAU = Math.PI * 2;
export const makeDenya = (o: { renderer: WebGLRenderer; calm: boolean; /** px l kbar: PC */ big: boolean; /** Tilifoun: l-mémoire d l-GPU sghira (iPhone kay-3awed y-charji l-page ila fatet) */ phone?: boolean; /** jihaz d3if bezzaf: tsawer sghar */ small?: boolean; wake: (s?: number) => void; emit: (name: string, v: number) => void }) => {
  const air = newAir(), ard = makeArd(air, o.renderer, !!(o.phone || o.small), o.wake), film = makeFilm(o.renderer, air, false, o.phone), lens = makeLens(film), scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, 0.3, 260); ard.all.forEach((x) => scene.add(x));
  const most = o.renderer.capabilities.maxTextureSize, W = makeWorld({ renderer: o.renderer, air, scene, calm: o.calm, ...stoneSizes(o, most), dense: !!o.phone && (globalThis.devicePixelRatio ?? 1) > 2.2, wake: o.wake }), U = W.u;
  // L-mjessmat d Blender kay-bdaw y-telecharjiw mn l-lewwel, f nefs l-we9t
  let gone = false; const models = Promise.all(["bayt", "jnan"].map((n) => cooked(`/nawafil/${n}`))); models.catch(() => {});
  let dar: ReturnType<typeof makeDar>, jnan: ReturnType<typeof makeJnan> | undefined, isles: ReturnType<typeof makeJazira> | undefined, jbal: Jbal | null = null;
  let data!: DenyaData, view: View = lens.view, place: Place = "dar", at: Place = "dar", first = true;
  let yaw = 0, vel = 0, goal = 0, hold = 0, sway = 1, zoomT = 0, zoom = 0, tx = 0, high = 1.9, clock = 0, froze = 0, dragging = false, alt = 0.4, angle = 0, face = 0, dip = 1, drop = 9, jbalYaw = 0;
  const cur: Pose = { t: new Vector3(0, 1.9, 0), az: 0, pitch: 0.05, d: 9 }, from: Pose = { t: new Vector3(), az: 0, pitch: 0, d: 0 }, to: Pose = { t: new Vector3(), az: 0, pitch: 0, d: 0 }, shot = { ox: 0, oy: 0 }, v = new Vector3(), a3 = new Vector3(), b3 = new Vector3(), key = new Vector3(), ray = new Raycaster(), nd = new Vector2(); let fly = 1;
  const wide = () => view.w > 820, turnOf = (id: IsleId) => ISLES[id].turn * (wide() ? 1 : 0.5);
  /** B3d li kay-khelli l-9yas y-dkhel f l-blassa l-khawya */
  const far = (w: number, h: number) => { const W_ = Math.max(80, view.w - view.left - view.right), H_ = Math.max(80, view.h - view.top - view.bottom - view.low); return Math.max((w * view.h) / (T2 * W_), (h * view.h) / (T2 * H_)); };
  const poseOf = (p: Place, out: Pose, hand: Hand, j: { yaw: number; up: number; close: number; intro: number } | null) => {
    const s = view.scroll, lx = hand.lookX, ly = hand.lookY;
    if (p === "dar") {
      const [w, h, y] = FITS.dar, rest = 0.17 * (wide() ? 1.5 : 1) + Math.sin(clock * 0.4) * 0.05 * sway, intro = 1 - ease(clock / 3.2), az = yaw + rest * (0.25 + 0.75 * sway) * (1 - 0.75 * zoom) + intro * (o.calm ? 0 : 0.95) + lx * 0.08; const d = far(w, h) * (1 + 0.13 * Math.abs(Math.sin(az)) * (1 - zoom)) * mix(1, wide() ? 0.86 : 0.72, zoom) * (1 + intro * (o.calm ? 0 : 0.55) + s * 0.10);
      out.t.set(tx * zoom * (wide() ? 0.4 : 1), mix(y, high, zoom * (wide() ? 0.3 : 0.8)) + s * 0.55, -0.15); out.az = az; out.pitch = 0.052 + ly * 0.03 + s * 0.20 + intro * 0.10; out.d = d;
    } else if (p === "jbel") {
      const [w, h, y] = FITS.jbel, k = j ?? { yaw: 0, up: 0, close: 0, intro: 0 }; out.t.set(JBEL_AT.x, mix(y, 0.80 + k.up * 0.85, k.close * 0.75) + JY - 0.1, JBEL_AT.z); out.az = k.yaw + lx * 0.08 + Math.sin(clock * 0.35) * 0.05; out.pitch = mix(0.235, 0.20, k.up) + ly * 0.04 + s * 0.3; out.d = far(w, h) * mix(1, 0.84, k.close) * (1 + k.intro * 0.16);
    } else { const [w, h, y] = FITS.isle; isleAt(p, out.t).setY(y + s * 0.25); out.az = ISLES[p].at + turnOf(p) + lx * 0.09 + Math.sin(clock * 0.3) * 0.02; out.pitch = 0.085 + ly * 0.04 + s * 0.16; out.d = far(w, h); }
    return out;
  };
  const eyeOf = (p: Pose, out: Vector3) => out.set(p.t.x + Math.sin(p.az) * Math.cos(p.pitch) * p.d, p.t.y + Math.sin(p.pitch) * p.d, p.t.z + Math.cos(p.az) * Math.cos(p.pitch) * p.d);
  const front = () => Math.round(yaw / TAU) * TAU;
  // L-jouzour w j-jbel: l-mjessam dyalhom kay-t-telecharja mor d-dar (wla nichan ila tleb-hom chi wa7ed)
  let isleWait: Promise<void> | null = null, hillWait: Promise<void> | null = null;
  const needIsles = () => (isleWait ??= cooked("/nawafil/tohaf").then((src) => { if (!gone) { isles = makeJazira(W, src); o.wake(1.5); } }, () => { isleWait = null; }));
  const needJbel = () => (hillWait ??= cooked("/nawafil/jbel").then((src) => { if (!gone) { jbal = makeJbal(W, src, data.jbel.rtl, o.emit); jbal.set(data.jbel); W.dell.stale(); o.wake(1.5); } }, () => { hillWait = null; }));
  const show = async (name: DenyaData["place"]) => { if (name === "dar") return; await needIsles(); if (!gone) isles?.build(name); };
  return {
    scene, cam, film, W,
    /** L-bni 3la derjat (bach l-page ma t-tbellokach). rest: kay-khelli l-navigateur y-tneffes */
    build: async (d: DenyaData, rest: () => Promise<void>) => { data = d; const [bayt, garden] = await models; if (gone) return; dar = makeDar(W, bayt); await rest(); jnan = makeJnan(W, garden); if (lens.step > 1) jnan.chjer.thin(0.5); await rest(); if (d.place !== "dar") { await show(d.place); await rest(); } dar.set(d.dar); alt = d.alt; angle = d.angle; place = at = d.place; },
    /** Li b9a (mli l-page tkoun mrta7a): joujour khrin, j-jbel */
    later: async (rest: () => Promise<void>, left: () => boolean) => { await rest(); if (left()) return; await needJbel(); await rest(); if (left()) return; await needIsles(); for (const id of Object.keys(ISLES) as IsleId[]) { await rest(); if (left()) return; isles?.build(id); } },
    set: (d: DenyaData) => { const kick = !!data && d.go !== data.go; data = d; dar.set(d.dar); jbal?.set(d.jbel); if (kick) { goal = d.aim >= 0 && d.aim < 6 ? clamp(colX(dar.bayAt(d.aim)), -0.7, 0.7) * 0.16 : 0; hold = 2.8; vel = 0; yaw -= front(); if (d.zoom) { zoomT = 2.4; const n = dar.bayAt(d.aim); tx = colX(n) * 0.62; high = (n < 3 ? Y2 : Y1) + 0.34 + YH; } } },
    /** where: fin 7na (chrjem d l-hero wla d j-jbel). cut: bla tayaran (l-canvas t-9elleb chrjem) */
    go: (to_: string, cut: boolean) => { const where = to_ as Place; if (where === "jbel") void needJbel(); else void show(where); if (where === place && !cut) return; place = where; if (cut) { at = where; fly = 1; first = true; } else { from.t.copy(cur.t); from.az = cur.az; from.pitch = cur.pitch; from.d = cur.d; fly = 0; } zoomT = 0; },
    size: (x: View, usual: number, most_: number, native: number) => { view = x; return lens.size(x, usual, most_, native); }, mega: lens.mega, doze: lens.doze, look: (x: View) => { view = x; lens.look(x); },
    rest: (on: boolean) => { const y = lens.rest(on); U.uEco.value = lens.eco; return y; },
    quality: (n: number) => { const was = lens.step > 1, y = lens.quality(n), now = lens.step > 1; U.uEco.value = lens.eco; if (now !== was) jnan?.chjer.thin(now ? 0.5 : 1); return y; },
    /** Ghir l-ma w n-njoum kay-t-7errkou fo9 akher tsswira */
    ripple: (t: number) => film.ripple(cam, t, froze),
    again: () => { ard.again(); dar.again(); jnan?.again(); isles?.again(); jbal?.again(); W.dell.stale(); },
    /** Chno kayn t7t s-sba3 (x, y: -1 .. 1); l-ma kay-t-7errek ila ma kan walou */
    pick: (x: number, y: number, touch: boolean): [string, number] | null => {
      if (fly < 0.9) return null; if (at === "jbel") return jbal?.pick(x, y, view.w, view.w / view.h, jbalYaw, (p) => p.project(cam)) ?? null; ray.setFromCamera(nd.set(x, y), cam); if (at === "dar") { const hit = dar.pick(ray.ray); if (hit) return hit; } if (touch && ray.ray.direction.y < -0.01) { const t = -ray.ray.origin.y / ray.ray.direction.y; if (t < 30) { U.uDrop.value = { x: ray.ray.origin.x + ray.ray.direction.x * t, y: ray.ray.origin.z + ray.ray.direction.z * t, z: 0, w: 1 }; drop = 0; o.wake(2); } } return null;
    },
    frame: (dt: number, t: number, hand: Hand) => {
      U.uClock.value = t; clock += dt; let live = clock < 3.4; if (ard.frame(dt)) live = true; if (drop < 5) { drop += dt; U.uDrop.value.z = drop; live = true; }
      // ---- L-yed 3la d-dar: l-camera kat-dour, l-7add 3la l-jnab, w kat-rje3 bo7dha
      const mine = at === "dar" && place === "dar"; if (mine && hand.down && Math.abs(hand.pull) > 3) dragging = true; if (!hand.down || !mine) dragging = false;
      if (dragging) { const soft = Math.max(0.12, 1 - Math.pow(Math.min(1, Math.abs(yaw - front()) / 1.75), 3)), out = Math.sign(yaw - front()) === -Math.sign(hand.dx) ? soft : 1, s = (-hand.dx / Math.max(320, Math.min(view.w, 900))) * 3.6 * out; yaw += s; vel = mix(vel, s / Math.max(dt, 0.004), 0.35); hold = 2.2; zoomT = 0; goal = yaw; live = true; }
      else if (Math.abs(vel) > 0.30) { yaw += vel * dt; vel = damp(vel, 0, Math.abs(yaw) > 1.5 && Math.sign(yaw) === Math.sign(vel) ? 9 : 2.8, dt); goal = yaw; live = true; }
      else { vel = 0; hold -= dt; if (hold <= 0) goal = front(); const was = yaw; yaw = damp(yaw, goal, hold <= 0 ? 1.7 : 3.4, dt); if (Math.abs(yaw - was) > 4e-4) live = true; }
      sway = damp(sway, dragging || Math.abs(vel) > 0.1 ? 0 : 1, 2, dt); zoomT -= dt; zoom = damp(zoom, zoomT > 0 ? 1 : 0, zoomT > 0 ? 2.8 : 1.6, dt); if (zoom > 0.01 && zoom < 0.99) live = true;
      // ---- L-9eta3
      const drag = hand.down && Math.abs(hand.pull) > 3 ? hand.dx : 0, j = jbal?.frame(dt, t, at === "jbel", { drag: at === "jbel" ? drag : 0, pull: hand.pull, w: view.w, down: hand.down, span: (T2 * cur.d * view.w) / view.h }) ?? null; if (j) { jbalYaw = j.yaw; if (j.live) live = true; }
      // ---- L-camera: wa9fa -> wa9fa (tayaran dayer 3la d-dar, bach ma n-douzouch mn-ha)
      poseOf(place, to, hand, j); const flat = o.calm || first; if (fly < 1) { live = true; fly = Math.min(1, fly + dt / (flat ? 0.75 : 1.9)); }
      if (fly >= 1) { cur.t.copy(to.t); cur.az = to.az; cur.pitch = to.pitch; cur.d = to.d; at = place; dip = damp(dip, 1, 7, dt); cam.position.copy(eyeOf(cur, v)); }
      else if (flat) { if (fly < 0.42) { dip = 1 - fly / 0.42; cur.t.copy(from.t); cur.az = from.az; cur.pitch = from.pitch; cur.d = from.d; } else { at = place; dip = (fly - 0.42) / 0.58; cur.t.copy(to.t); cur.az = to.az; cur.pitch = to.pitch; cur.d = to.d; } cam.position.copy(eyeOf(cur, v)); }
      else { const k = ease(fly), e = k * k * (3 - 2 * k) * 0.35 + k * 0.65; eyeOf(from, a3); eyeOf(to, b3); const r0 = Math.hypot(a3.x, a3.z), r1 = Math.hypot(b3.x, b3.z), g0 = Math.atan2(a3.x, a3.z); let g1 = Math.atan2(b3.x, b3.z) - g0; g1 -= Math.round(g1 / TAU) * TAU; const g = g0 + g1 * e, r = mix(r0, r1, e) + Math.sin(Math.PI * e) * 1.6; cam.position.set(Math.sin(g) * r, mix(a3.y, b3.y, e) + Math.sin(Math.PI * e) * 2.3, Math.cos(g) * r); cur.t.lerpVectors(from.t, to.t, ease(e)); v.copy(cam.position).sub(cur.t); cur.d = v.length(); cur.az = Math.atan2(v.x, v.z); cur.pitch = Math.asin(clamp(v.y / cur.d, -1, 1)); if (k > 0.5) at = place; }
      const W_ = view.w, H_ = view.h, gx = W_ / 2 - (view.left + W_ - view.right) / 2, gy = H_ / 2 - (view.top + H_ - view.bottom - view.low) / 2, l = first ? 60 : 4; shot.ox = damp(shot.ox, gx, l, dt); shot.oy = damp(shot.oy, gy, l, dt); cam.aspect = W_ / H_; cam.setViewOffset(W_, H_, shot.ox, shot.oy, W_, H_); cam.lookAt(cur.t); cam.updateMatrixWorld(true); U.uPt.value = (H_ * lens.res() * 0.115) / T2;
      // ---- S-sma d kol blassa
      const [ta, tg] = place === "dar" ? [data.alt, data.angle] : HOURS[place], was = alt, q = first ? 60 : fly < 1 ? 2.6 : 2.4; alt = damp(alt, ta, q, dt); angle = damp(angle, tg, q, dt); if (Math.abs(was - alt) > 4e-4) live = true; const look = place === "dar" ? 0.17 * (wide() ? 1.5 : 1) : place === "jbel" ? jbalYaw : ISLES[place].at + turnOf(place); let turn = look - face; turn -= Math.round(turn / TAU) * TAU; face += turn * (1 - Math.exp(-(first || at === "jbel" ? 60 : 3) * dt)); const stepF = at === "jbel" ? Math.round(face / 0.03) * 0.03 : face;
      const m = moodAt(alt), f = lightsAt(key, U.uOrb.value, angle, alt, stepF, at === "jbel" ? 0.35 : stepF); U.uKeyD.value.copy(key); U.uMoon.value = f.moon; U.uDisc.value = f.disc; U.uZen.value.fromArray(m.zen as unknown as number[]); U.uMid.value.fromArray(m.mid as unknown as number[]); U.uHor.value.fromArray(m.hor as unknown as number[]); U.uGlow.value.fromArray(m.glow as unknown as number[]); U.uKeyC.value.fromArray(m.key as unknown as number[]); U.uAmbC.value.fromArray(m.amb as unknown as number[]); U.uFloor.value.fromArray(m.flo as unknown as number[]); U.uDark.value = m.night; U.uLampK.value = m.lamp; U.uPhase.value = data.phase;
      if (dar.frame(dt, t, cur.az, zoomT)) live = true; jnan?.frame(t, 1); 
      const isle = at !== "dar" && at !== "jbel" ? at : null; if (isle && isles?.frame(dt, t, isle, data.title, Math.min(2.75, FITS.isle[0] * 0.86), { drag, w: view.w, down: hand.down }, cam.position)) live = true; if (!isle && isles) isles.harf.mesh.visible = false;
      scene.updateMatrixWorld(true); if (at === "dar") W.dell.cast(key); else if (at === "jbel") W.dell.cast(key, v.copy(JBEL_AT).setY(1.1), 2.75, "jbel"); else W.dell.cast(key, isleAt(at, v).setY(1.0), 2.1, at);
      first = false; return live;
    },
    draw: (o2: { fade: number; top: number }) => { froze = U.uClock.value; film.render(scene, cam, { hide: [ard.water], exposure: mix(0.56, 0.86, U.uDark.value), bloom: 0.085, rays: mix(0.5, 0.26, clamp((U.uOrb.value.y - 0.12) / 0.4)) * (1 - 0.6 * U.uMoon.value) * U.uDisc.value, fade: o2.fade, low: view.low, top: o2.top, dip }); },
    dispose: () => { gone = true; jbal?.dispose(); film.dispose(); ard.dispose(); W.dispose(); },
  };
};
/** L-3aqd m3a mount.ts */
export const NAWAFIL = { make: makeDenya as (o: StageOptions) => Stage<DenyaData>, where: (on: string, d: DenyaData) => (on === "jbel" ? "jbel" : d.place), skirt: (on: string, d: DenyaData) => (on === "hero" ? { fade: d.place === "dar" ? 90 : 54, top: 0 } : { fade: 80, top: 80 }) };
export type StageOptions = Parameters<typeof makeDenya>[0];
