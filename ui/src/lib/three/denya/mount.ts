// "Mesre7 d d-denya": canvas WebGL WA7ED l l-page kamla d Nawafil. Kay-mchi l ch-chrjem li kay-ban ktar (l-hero l-fo9, j-jbel l-ta7t); f l-akhor kat-b9a akher tsswira.
//  - Wa9fa: DIMA pixel b pixel d l-écran, ay jihaz kan, w 3emmerha ma t-hbet. Jihaz 9wi: denya kamla 7eyya. Jihaz d3if: tsswira wa7da kamla, w fo9ha l-ma w n-njoum kay-t-7errkou (film.ripple)
//  - 7araka (scroll, jerr, tayaran): b9ed ma y-9der l-jihaz. Kan-7esbou b sa7 ch7al kat-takhod tsswira (fence d l-GPU) 9bel ma t-ban l-page -> d-daraja s-s7i7a mn l-lewwel, bla tajriba 9eddam 3inik.
//    Governor (frameGovernor.ts) ghir l l-iqa3 w l-7imaya: kay-khdem f l-7araka bo7dha, 3emmro mli l-page wa9fa wla mazal kat-bni
//  - Barra l-écran / onglet m-khebbi / overlay: 0 khdma
import { isLean } from "@/lib/perf";
import { isCalm } from "@/lib/motionPref";
import { tilt } from "@/lib/motion/tilt";
import type { WebGLRenderer } from "three";
import { createFrameGovernor } from "../frameGovernor";
import { clamp, damp, mix, newRenderer } from "../kit";
import { isNourHeld, onNourStill } from "../nourMood";
import type { StageOptions } from "./denya";
import { Hand, LADDER, Stage } from "./lens";

export type WindowName = "hero" | "jbel";
/** px li mghettiyin b l-ktaba f kol jiha */
export interface Inset { top: number; bottom: number; left: number; right: number }
/** L-3alam li kay-t-rsem: denya.ts (NAWAFIL) wla salat/dounya.ts (SALAT) */
export interface World3D<D> { make: (o: StageOptions) => Stage<D>; /** fin l-camera f had ch-chrjem */ where: (on: WindowName, d: D) => string; /** 7afat l-canvas li kay-dkhlou f l-page (px) */ skirt: (on: WindowName, d: D) => { fade: number; top: number } }
export interface DenyaHandle<D> { set: (d: D) => void; attach: (name: WindowName, el: HTMLElement, clip: HTMLElement, inset: () => Inset) => () => void; /** L-blassat tbeddlat (ktaba, onglet) */ measure: () => void; dispose: () => void }
interface Win { el: HTMLElement; clip: HTMLElement; inset: () => Inset; poster: HTMLCanvasElement; top: number; w: number; h: number; tall: number; pad: Inset; off: () => void }

export const mountDenya = <D,>(o: { world: World3D<D>; data: D; big: boolean; memoKey: string; onReady: () => void; onEvent: (name: string, v: number) => void }): DenyaHandle<D> | null => {
  const calm = isCalm(), coarse = window.matchMedia("(pointer: coarse)").matches, weak = isLean();
  let renderer: WebGLRenderer; try { renderer = newRenderer({ alpha: true, antialias: false }); } catch { return null; }
  const el = renderer.domElement; el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"; el.setAttribute("aria-hidden", "true");
  const wins = new Map<WindowName, Win>(); let on: WindowName | null = null, data = o.data, awake = 3.2, gone = false, built = false, live = false, lost = false, loading = true, raf = 0, acc = 0, t = 20, scrolled = -1e9, looks = 0, lx = 0, ly = 0;
  const wake = (s = 0.4) => { awake = Math.max(awake, s); }, rest = () => new Promise<void>((go) => { setTimeout(go, 0); });
  let dirty = false; // l-canvas t-kebber / t-sgher = khawi: khass y-t-rsem f nefs l-frame
  const world = o.world.make({ renderer, calm, big: o.big, phone: coarse, wake, emit: (n, v) => o.onEvent(n, v), small: weak || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2 });
  const hand: Hand = { dx: 0, pull: 0, down: false, lookX: 0, lookY: 0, x: 0, y: 0 }, native = window.devicePixelRatio || 1;
  /** Di99a l-3adiya (2x f tilifoun, 1.75x f PC) w l-kamla: pixel b pixel d l-écran, 7ta l 4K. Écran d PC 3adi (1x): kan-resmou 1.5x w kan-seghrou, bach l-khtout y-koun-ou rta9 */
  const cut = (w: number, h: number, most: number, px: number) => Math.max(Math.min(1, native), Math.min(most, Math.sqrt(px / Math.max(1, w * h))));
  const usual = (w: number, h: number) => cut(w, h, Math.min(native, coarse ? 2 : 1.75), o.big ? 3.4e6 : 1.75e6), whole = (w: number, h: number) => cut(w, h, Math.min(3, coarse ? native : Math.max(native, Math.min(1.75, native * 1.5))), coarse ? 4.2e6 : 8.4e6);
  // ---- Ch7al kat-takhod tsswira f had l-jihaz: ms = fix + mega * k (k: ms l kol megapixel). Kay-t-7fed l l-merra j-jaya
  type Cost = { fix: number; k: number }; const memo = `${o.memoKey}.cost`; let cost: Cost | null = null; try { const c = JSON.parse(localStorage.getItem(memo) ?? "null") as Cost | null; if (c && c.fix >= 0 && c.k > 0) cost = c; } catch { /* bla stockage */ }
  const keep = (c: Cost) => { cost = { fix: +c.fix.toFixed(2), k: +c.k.toFixed(3) }; try { localStorage.setItem(memo, JSON.stringify(cost)); } catch { /* bla stockage */ } };
  const guess = (n: number) => (cost ? cost.fix + cost.k * world.mega(n) : 0), LAST = LADDER.length - 1;
  /** L-iftita7 (l-camera kat-9erreb, 7ta wa7ed ma kay-scrolli): 30 .. 40 fps w di99a kbar. Mn b3d: a3la daraja li t-7erreke 60 fps (ila ma kayna-ch, 35 .. 40) */
  let opening = true; const plan = () => { if (!cost) return weak ? 5 : 3; for (let n = 0; n < LAST; n++) if (guess(n) < (opening ? 26 : 15)) return n; for (let n = 5; n <= LAST; n++) if (guess(n) < 24) return n; return LAST; };
  const gl = renderer.getContext() as WebGL2RenderingContext;
  /** Mn bdyt r-rasm 7ta l-GPU kay-sali (ms). 0: ma 3refna-ch */
  const timed = (draw: () => void) => new Promise<number>((go) => {
    const t0 = performance.now(); draw(); const s = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return go(0); gl.flush();
    const look = () => { if (gone || lost) return go(0); const d = performance.now() - t0; if (gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(s); go(d); } else if (d > 1200) { gl.deleteSync(s); go(document.hidden ? 0 : d); } else setTimeout(look, 2); }; setTimeout(look, 1);
  });
  let level = 3, gov = createFrameGovernor({ maxFps: 60, dprMax: 1, dprMin: 1, setDpr: () => {} });
  /** Daraja d l-7araka. Governor y-9der y-hbet jouj darajat (jihaz skhoun); hadik l-merra kan-3e9lou beli t9al mn li 7sebna */
  const aim = () => { const n = plan(), q = 1 - n / 8; level = n; gov = createFrameGovernor({ maxFps: coarse ? 60 : 90, dprMax: q, dprMin: Math.max(0.125, q - 0.25), start: q, setDpr: (v) => { const to = Math.round((1 - v) * 8); if (to > level && cost) keep({ fix: cost.fix, k: cost.k * 1.12 }); level = to; if (world.quality(to)) dirty = true; wake(0.3); } }); if (world.quality(n)) dirty = true; };
  // ---- Wa9fa: `resting`. live = l-jihaz 9ader y-3awd kolchi b di99a l-kamla; sinon tsswira wa7da + film.ripple
  let resting = false, quiet = 0, past = 0, beat = 1 / 30, full = false, busyGpu = false, count = 0, nth = 0, seenLow = 1e9;
  const live_ = () => !!cost && !weak && guess(-1) < 30, settle = (on_: boolean) => { if (resting === on_) return; resting = on_; opening = false; quiet = 0; full = false; if (!on_) { if (plan() !== level) aim(); gov.reset(); acc = 0; } if (world.rest(on_)) dirty = true; };
  /** 9yas wa7ed f nefs l-we9t; mn kol 3 kan-akhdou s-sghir (l-kbir = l-page kant khddama f chi 7aja khra). L-jihaz skhoun wla berred -> `cost` kay-tbe3 b chwiya */
  const gauge = (draw: () => void) => {
    if (busyGpu || (live_() && nth++ % 8)) { draw(); return; } busyGpu = true;
    void timed(draw).then((ms) => { busyGpu = false; if (!ms || !resting) return; seenLow = Math.min(seenLow, ms); if (++count < 3 || !cost) return; const by = seenLow / Math.max(1, guess(-1)); count = 0; seenLow = 1e9; if (Math.abs(by - 1) > 0.15) { const m = mix(1, clamp(by, 0.25, 4), 0.5); keep({ fix: cost.fix * m, k: cost.k * m }); } });
  };

  const place = () => o.world.where(on ?? "hero", data);
  const seen = (x: Win) => { const y = window.scrollY, a = Math.max(x.top, y), b = Math.min(x.top + x.tall, y + window.innerHeight); return Math.max(0, b - a); };
  const measure = () => { wins.forEach((x) => { const r = x.clip.getBoundingClientRect(); x.top = r.top + window.scrollY; x.tall = r.height; x.w = x.el.clientWidth; x.h = x.el.clientHeight; x.pad = x.inset(); }); choose(); fit(); wake(0.6); };
  const view = (x: Win) => ({ w: x.w, h: x.h, ...x.pad, scroll: on === "hero" ? clamp((window.scrollY - x.top) / Math.max(1, x.tall * 0.9)) : clamp((window.scrollY - x.top + 60) / Math.max(1, x.h)), low: Math.max(0, x.h - x.tall) });
  const fit = () => { const x = on && wins.get(on); if (!x || !built || !x.w || !x.h) return; if (world.size(view(x), usual(x.w, x.h), whole(x.w, x.h), native) && live) { paint(0.001); full = false; } };
  const paint = (dt: number) => {
    const x = on && wins.get(on); if (!x) return; t += dt; hand.lookX = damp(hand.lookX, coarse ? tilt.x : lx, 3.2, dt); hand.lookY = damp(hand.lookY, coarse ? tilt.y : ly, 3.2, dt);
    world.look(view(x)); if (world.frame(dt, t, hand)) wake(0.25); hand.dx = 0; world.draw(o.world.skirt(on!, data));
  };
  /** L-canvas kay-mchi l chrjem akhor: akher tsswira kat-b9a f l-9dim */
  const move = (to: WindowName) => {
    const x = wins.get(to)!, was = on && wins.get(on); if (was && live && was.w) { const p = was.poster, k = Math.min(2, native); p.width = Math.round(was.w * k); p.height = Math.round(was.h * k); paint(0.001); p.getContext("2d")?.drawImage(el, 0, 0, p.width, p.height); }
    on = to; hand.down = false; hand.dx = hand.pull = 0; x.el.append(el); if (!built) return; fit(); world.go(place(), true); if (live) { paint(0.016); wake(1.5); }
  };
  const choose = () => { let best: WindowName | null = null, most = 0; wins.forEach((x, k) => { const s = seen(x) * (k === on ? 1.12 : 1); if (s > most) { most = s; best = k; } }); if (best && best !== on) move(best); const show = most > 0; if (show !== visible) { visible = show; sync(); } };
  let visible = false;
  /** Tilifoun kay-t-mayel f l-yed: l-camera kat-tbe3-ha, khass-ha 7araka smooth */
  const leaning = () => coarse && tilt.on && Math.abs(tilt.x - hand.lookX) > 0.06;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick); const gap = Math.min(0.1, (now - past) / 1000); past = now; const moving = awake > 0 || hand.down || now - scrolled < 120, peek = coarse ? leaning() : now - looks < 500;
    if (resting) {
      acc += gap; const free = live_(); if (moving || (peek && free && level === 0)) { const dt = Math.max(0.001, Math.min(acc, 0.1)); settle(false); paint(dt); dirty = false; acc = 0; return; }
      if (!dirty && acc < (free ? (peek ? 1 / 30 : beat) : 1 / 24) - 0.004) return; const dt = Math.max(0.001, Math.min(acc, 0.1)); acc = 0;
      if (free || !full || dirty) { dirty = false; full = true; gauge(() => paint(dt)); if (free) beat = clamp((guess(-1) * 1.7) / 1000, coarse ? 1 / 30 : 1 / 40, 1 / 20); } else { t += dt; if (!world.ripple(t)) full = false; }
      return;
    }
    const g = gov.tick(now); if (g && (loading || opening)) gov.reset(now); acc += g; if (!g && !dirty) return; awake -= acc; quiet = moving || (peek && level === 0) ? 0 : quiet + acc; const dt = Math.max(0.001, Math.min(acc, 0.1)); acc = 0; dirty = false;
    if (quiet > 0.18) { settle(true); acc = dt; dirty = true; return tickNow(now); } paint(dt);
  };
  const tickNow = (now: number) => { cancelAnimationFrame(raf); past = now; tick(now); };
  const sync = () => { cancelAnimationFrame(raf); raf = 0; if (gone || lost || !live || !visible || document.hidden || isNourHeld()) return; gov.reset(); acc = 0; past = performance.now(); full = false; raf = requestAnimationFrame(tick); };

  const touched = () => { if (!opening) return; opening = false; if (live && !resting && plan() !== level) aim(); };
  const onScroll = () => { touched(); scrolled = performance.now(); choose(); }, onLook = (e: PointerEvent) => { if (e.pointerType === "touch") return; const n = performance.now(); if (n - looks < 24) return; looks = n; lx = (e.clientX / window.innerWidth) * 2 - 1; ly = 1 - (e.clientY / window.innerHeight) * 2; };
  window.addEventListener("scroll", onScroll, { passive: true }); if (!coarse) window.addEventListener("pointermove", onLook, { passive: true }); document.addEventListener("visibilitychange", sync); const off = onNourStill(sync);
  const ro = new ResizeObserver(measure); ro.observe(document.body); const onSize = () => measure(); window.addEventListener("resize", onSize);
  const onLost = (e: Event) => { e.preventDefault(); lost = true; sync(); }, onBack = () => { lost = false; world.again(); wake(1); sync(); }; el.addEventListener("webglcontextlost", onLost); el.addEventListener("webglcontextrestored", onBack);

  /** Jerr (dawra) w lamsa f kol chrjem. Tilifoun: s-scroll 3adi (touch-action: pan-y) */
  const listen = (name: WindowName, box: HTMLElement) => {
    let from = { x: 0, y: 0, t: 0 }, last = 0, rect: DOMRect | null = null, hovered = 0; const at = (e: PointerEvent): [number, number] => { rect ??= box.getBoundingClientRect(); return [((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2]; };
    const down = (e: PointerEvent) => { if (on !== name || (e.target as HTMLElement).closest("button, a, [data-over]")) return; rect = null; touched(); [hand.x, hand.y] = at(e); hand.down = true; hand.pull = 0; last = e.clientX; from = { x: e.clientX, y: e.clientY, t: e.timeStamp }; wake(1.2); };
    const drag = (e: PointerEvent) => { if (on !== name) return; if (hand.down) { const d = e.clientX - last; last = e.clientX; hand.dx += d; hand.pull += d; wake(1.2); if (e.pointerType === "mouse" && Math.abs(hand.pull) > 6 && !box.hasPointerCapture(e.pointerId)) box.setPointerCapture(e.pointerId); } else if (e.pointerType === "mouse" && e.timeStamp - hovered > 60) { hovered = e.timeStamp; rect = null; box.style.cursor = (e.target as HTMLElement).closest("button, a") ? "" : world.pick(...at(e), false) ? "pointer" : ""; } };
    const up = (e: PointerEvent) => { if (!hand.down) return; hand.down = false; hand.pull = 0; if (on === name && e.type === "pointerup" && e.timeStamp - from.t < 600 && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 9) { rect = null; const hit = world.pick(...at(e), true); if (hit) o.onEvent(`tap:${hit[0]}`, hit[1]); } wake(1.5); };
    const list: [string, (e: PointerEvent) => void][] = [["pointerdown", down], ["pointermove", drag], ["pointerup", up], ["pointercancel", up], ["pointerleave", (e) => { if (e.pointerType !== "mouse" || !box.hasPointerCapture(e.pointerId)) up(e); }]]; list.forEach(([k, f]) => box.addEventListener(k, f as EventListener, { passive: true })); return () => list.forEach(([k, f]) => box.removeEventListener(k, f as EventListener));
  };
  /** Awwel ziyara (l-page mazal ma banet): kobr l-kamel w kobr sgher, bach n-3erfou t-temen d kol megapixel */
  const learn = async () => {
    if (cost) return; const best = async (n: number, times: number) => { world.quality(Math.max(0, n)); world.rest(n < 0); let low = 1e9; for (let i = 0; i < times && !gone; i++) { const ms = await timed(() => paint(0.001)); if (!ms) return 0; low = Math.min(low, ms); } return low; };
    await best(LAST, 1); const small = await best(LAST, 2), big = small > 90 ? 0 : await best(-1, 2), a = world.mega(LAST), b = world.mega(-1); world.rest(false); if (!small) return; const k = big > small && b > a * 1.3 ? (big - small) / (b - a) : (small * 0.7) / a; keep({ fix: Math.max(0, small - k * a), k });
  };
  const start = async () => {
    await world.build(data, rest); if (gone) return; built = true; measure(); if (on) world.go(place(), true); await renderer.compileAsync(world.scene, world.cam).catch(() => undefined); if (gone) return; if (on) await learn(); if (gone) return; aim(); live = true; if (on) paint(0.016); o.onReady(); sync();
    // Li b9a: mli l-page mrta7a
    await new Promise((go) => setTimeout(go, 2200)); if (gone) return; const idle = () => new Promise<void>((go) => { const f = () => { if (gone) return go(); if (performance.now() - scrolled < 400 || hand.down) { setTimeout(f, 200); return; } if ("requestIdleCallback" in window) window.requestIdleCallback(() => go(), { timeout: 1500 }); else setTimeout(go, 60); }; f(); }); await world.later(idle, () => gone); loading = false; if (!gone) void renderer.compileAsync(world.scene, world.cam).catch(() => undefined);
  };
  void start().catch(() => undefined);
  return {
    set: (d) => { const was = place(); data = d; if (!built) return; world.set(d); if (place() !== was) world.go(place(), false); wake(1); },
    attach: (name, box, clip, inset) => {
      const poster = document.createElement("canvas"); poster.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"; poster.setAttribute("aria-hidden", "true"); poster.width = poster.height = 1; box.append(poster); const x: Win = { el: box, clip, inset, poster, top: 0, w: 0, h: 0, tall: 0, pad: { top: 0, bottom: 0, left: 0, right: 0 }, off: listen(name, box) }; wins.set(name, x); ro.observe(clip); measure();
      return () => { x.off(); ro.unobserve(clip); poster.remove(); if (wins.get(name) === x) wins.delete(name); if (on === name) { on = null; if (el.parentElement === box) el.remove(); if (!gone) choose(); } };
    },
    measure, dispose: () => {
      gone = true; cancelAnimationFrame(raf); off(); ro.disconnect(); window.removeEventListener("resize", onSize); window.removeEventListener("scroll", onScroll); window.removeEventListener("pointermove", onLook); document.removeEventListener("visibilitychange", sync); el.removeEventListener("webglcontextlost", onLost); el.removeEventListener("webglcontextrestored", onBack);
      [...wins.values()].forEach((x) => { x.off(); x.poster.remove(); }); wins.clear(); world.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove();
    },
  };
};
