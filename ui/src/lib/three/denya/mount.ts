// "Mesre7 d d-denya": canvas WebGL WA7ED l l-page kamla d Nawafil. Kay-mchi l ch-chrjem li kay-ban ktar (l-hero l-fo9, j-jbel l-ta7t); f l-akhor kat-b9a akher tsswira.
//  - J-jawda: kolchi b l-max mn l-lewwel, 7ta f tilifoun. Governor (frameGovernor.ts) kay-hbet daraja b daraja (n3ikas, di99a...) ghir ila l-jihaz ma tab3-ch
//  - Barra l-écran / onglet m-khebbi / overlay: 0 khdma. Kolchi hani: 40 fps (tilifoun: 30)
import { isLean } from "@/lib/perf";
import { isCalm } from "@/lib/motionPref";
import { tilt } from "@/lib/motion/tilt";
import type { WebGLRenderer } from "three";
import { createFrameGovernor } from "../frameGovernor";
import { clamp, damp, newRenderer } from "../kit";
import { isNourHeld, onNourStill } from "../nourMood";
import { Denya, DenyaData, Hand, Place, makeDenya } from "./denya";

const gpuName = (r: WebGLRenderer) => { const gl = r.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ""); };
export type WindowName = "hero" | "jbel";
/** px li mghettiyin b l-ktaba f kol jiha */
export interface Inset { top: number; bottom: number; left: number; right: number }
export interface DenyaHandle { set: (d: DenyaData) => void; attach: (name: WindowName, el: HTMLElement, clip: HTMLElement, inset: () => Inset) => () => void; /** L-blassat tbeddlat (ktaba, onglet) */ measure: () => void; dispose: () => void }
interface Win { el: HTMLElement; clip: HTMLElement; inset: () => Inset; poster: HTMLCanvasElement; top: number; w: number; h: number; tall: number; pad: Inset; off: () => void }

export const mountDenya = (o: { data: DenyaData; big: boolean; memoKey: string; onReady: () => void; onEvent: (name: string, v: number) => void }): DenyaHandle | null => {
  const calm = isCalm(), coarse = window.matchMedia("(pointer: coarse)").matches, weak = isLean();
  let renderer: WebGLRenderer; try { renderer = newRenderer({ alpha: true, antialias: false }); } catch { return null; }
  const el = renderer.domElement; el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"; el.setAttribute("aria-hidden", "true");
  const wins = new Map<WindowName, Win>(); let on: WindowName | null = null, data = o.data, awake = 5, gone = false, built = false, live = false, lost = false, raf = 0, acc = 0, t = 20, scrolled = -1e9, looks = 0, lx = 0, ly = 0;
  const wake = (s = 0.4) => { awake = Math.max(awake, s); }, rest = () => new Promise<void>((go) => { setTimeout(go, 0); });
  let dirty = false; // l-canvas t-kebber / t-sgher = khawi: khass y-t-rsem f nefs l-frame
  const world: Denya = makeDenya({ renderer, calm, big: o.big, phone: coarse, wake, emit: (n, v) => o.onEvent(n, v), small: weak || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2 });
  const hand: Hand = { dx: 0, pull: 0, down: false, lookX: 0, lookY: 0 }, native = window.devicePixelRatio || 1;
  /** Di99a l-3adiya (2x f tilifoun, 1.75x f PC) w l-kamla (pixel b pixel d l-écran, 7ta l 4K) */
  const cut = (w: number, h: number, most: number, px: number) => Math.max(Math.min(1, native), Math.min(native, most, Math.sqrt(px / Math.max(1, w * h))));
  const usual = (w: number, h: number) => cut(w, h, coarse ? 2 : 1.75, o.big ? 3.4e6 : 1.75e6), whole = (w: number, h: number) => cut(w, h, 3, coarse ? 4.2e6 : 8.4e6);
  /** Écran d9i9: 2 darajat fo9 l-3adiya. Apple: l-GPU 9ad, nbdaw mn l-fo9; l-ba9i kay-tla3 bo7do f chi tawani */
  const fine = native > (coarse ? 2 : 1.75) * 1.04, top = fine ? 1 : 0.75, apple = /Apple/.test(gpuName(renderer));
  const gov = createFrameGovernor({ maxFps: coarse ? 60 : 90, dprMax: top, dprMin: 0.125, start: weak ? 0.375 : apple ? top : 0.75, memoKey: o.memoKey, setDpr: (q) => { run = q; world.quality((1 - q) * 8); dirty = true; wake(0.3); } }); world.quality((1 - gov.dpr) * 8);
  // ---- Jihaz li ma y9der-ch 3la l-kamla f l-7araka: mli kolchi y-wqef, nefs t-tsswira b di99a kbar (w 15 .. 30 fps l l-ma w s-sma); lamsa wla scroll -> t-7arrak f l-7in.
  // `still`: ch7al mn di99a kay-t7emmel had l-jihaz (1 = l-kamla). Kay-t-t3ellem merra w kay-t-7fed.
  const STILL = [1, 0.66, 0.36, 0.14, 0], memo = `${o.memoKey}.still`; let run = gov.dpr, still = 0, resting = false, quiet = 0, past = 0, painted = false, beat = 1 / 15, slow: number[] = []; try { still = clamp(Number(localStorage.getItem(memo)) || 0, 0, STILL.length - 1); } catch { /* bla stockage */ }
  const settle = (on_: boolean) => { if (resting === on_) return; resting = on_; quiet = 0; slow = []; painted = false; world.rest(on_ ? STILL[still] : 0); dirty = true; if (!on_) { gov.reset(); acc = 0; } };
  /** Frame d r-ra7a t-ta2khret (l-GPU mazal khddam) -> di99a 9ell, w n-3e9lou 3liha */
  const learn = (ms: number) => { if (ms > 400) return; slow.push(ms); if (slow.length < 4) return; const m = [...slow].sort((a, b) => a - b)[2]; slow = []; if (m > 45 && still < STILL.length - 1) { still++; try { localStorage.setItem(memo, String(still)); } catch { /* bla stockage */ } world.rest(STILL[still]); dirty = true; } else beat = clamp((m * 1.6) / 1000, 1 / 30, 1 / 15); };

  const place = (): Place => (on === "jbel" ? "jbel" : data.place);
  const seen = (x: Win) => { const y = window.scrollY, a = Math.max(x.top, y), b = Math.min(x.top + x.tall, y + window.innerHeight); return Math.max(0, b - a); };
  const measure = () => { wins.forEach((x) => { const r = x.clip.getBoundingClientRect(); x.top = r.top + window.scrollY; x.tall = r.height; x.w = x.el.clientWidth; x.h = x.el.clientHeight; x.pad = x.inset(); }); choose(); fit(); wake(0.6); };
  const view = (x: Win) => ({ w: x.w, h: x.h, ...x.pad, scroll: on === "hero" ? clamp((window.scrollY - x.top) / Math.max(1, x.tall * 0.9)) : clamp((window.scrollY - x.top + 60) / Math.max(1, x.h)), low: Math.max(0, x.h - x.tall) });
  const fit = () => { const x = on && wins.get(on); if (!x || !built || !x.w || !x.h) return; if (world.size(view(x), usual(x.w, x.h), whole(x.w, x.h)) && live) paint(0.001); };
  const paint = (dt: number) => {
    const x = on && wins.get(on); if (!x) return; t += dt; hand.lookX = damp(hand.lookX, coarse ? tilt.x : lx, 3.2, dt); hand.lookY = damp(hand.lookY, coarse ? tilt.y : ly, 3.2, dt);
    world.look(view(x)); if (world.frame(dt, t, hand)) wake(0.25); hand.dx = 0; world.draw({ fade: on === "hero" ? (data.place === "dar" ? 90 : 54) : 80, top: on === "hero" ? 0 : 80 });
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
    raf = requestAnimationFrame(tick); const gap = now - past; past = now;
    if (resting) {
      if (painted) { painted = false; learn(gap); } const g = Math.min(gap, 100) / 1000; acc += g; if (awake > 0 || hand.down || now - scrolled < 140 || leaning()) { settle(false); paint(Math.max(0.001, Math.min(acc, 0.1))); dirty = false; acc = 0; return; }
      if (!dirty && acc < beat - 0.004) return; const dt = Math.max(0.001, Math.min(acc, 0.1)); acc = 0; dirty = false; paint(dt); painted = true; return;
    }
    const g = gov.tick(now); acc += g; awake -= g; if (!g && !dirty) return; const busy = awake > 0 || hand.down || now - scrolled < 140 || leaning(); quiet = busy ? 0 : quiet + g; if (!dirty && !busy && acc < (coarse ? 1 / 30 : 1 / 40)) return; const dt = Math.max(0.001, Math.min(acc, 0.1)); acc = 0; dirty = false; paint(dt);
    if (quiet > 0.35 && run < top && STILL[still] > 0) { settle(true); paint(0.001); dirty = false; painted = true; }
  };
  const sync = () => { cancelAnimationFrame(raf); raf = 0; if (gone || lost || !live || !visible || document.hidden || isNourHeld()) return; gov.reset(); acc = 0; past = performance.now(); painted = false; raf = requestAnimationFrame(tick); };

  const onScroll = () => { scrolled = performance.now(); choose(); }, onLook = (e: PointerEvent) => { if (e.pointerType === "touch") return; const n = performance.now(); if (n - looks < 24) return; looks = n; lx = (e.clientX / window.innerWidth) * 2 - 1; ly = 1 - (e.clientY / window.innerHeight) * 2; wake(0.8); };
  window.addEventListener("scroll", onScroll, { passive: true }); if (!coarse) window.addEventListener("pointermove", onLook, { passive: true }); document.addEventListener("visibilitychange", sync); const off = onNourStill(sync);
  const ro = new ResizeObserver(measure); ro.observe(document.body); const onSize = () => measure(); window.addEventListener("resize", onSize);
  const onLost = (e: Event) => { e.preventDefault(); lost = true; sync(); }, onBack = () => { lost = false; world.again(); wake(1); sync(); }; el.addEventListener("webglcontextlost", onLost); el.addEventListener("webglcontextrestored", onBack);

  /** Jerr (dawra) w lamsa f kol chrjem. Tilifoun: s-scroll 3adi (touch-action: pan-y) */
  const listen = (name: WindowName, box: HTMLElement) => {
    let from = { x: 0, y: 0, t: 0 }, last = 0, rect: DOMRect | null = null, hovered = 0; const at = (e: PointerEvent): [number, number] => { rect ??= box.getBoundingClientRect(); return [((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2]; };
    const down = (e: PointerEvent) => { if (on !== name || (e.target as HTMLElement).closest("button, a, [data-over]")) return; rect = null; hand.down = true; hand.pull = 0; last = e.clientX; from = { x: e.clientX, y: e.clientY, t: e.timeStamp }; wake(1.2); };
    const drag = (e: PointerEvent) => { if (on !== name) return; if (hand.down) { const d = e.clientX - last; last = e.clientX; hand.dx += d; hand.pull += d; wake(1.2); if (e.pointerType === "mouse" && Math.abs(hand.pull) > 6 && !box.hasPointerCapture(e.pointerId)) box.setPointerCapture(e.pointerId); } else if (e.pointerType === "mouse" && e.timeStamp - hovered > 60) { hovered = e.timeStamp; rect = null; box.style.cursor = (e.target as HTMLElement).closest("button, a") ? "" : world.pick(...at(e), false) ? "pointer" : ""; } };
    const up = (e: PointerEvent) => { if (!hand.down) return; hand.down = false; hand.pull = 0; if (on === name && e.type === "pointerup" && e.timeStamp - from.t < 600 && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 9) { rect = null; const hit = world.pick(...at(e), true); if (hit) o.onEvent(`tap:${hit[0]}`, hit[1]); } wake(1.5); };
    const list: [string, (e: PointerEvent) => void][] = [["pointerdown", down], ["pointermove", drag], ["pointerup", up], ["pointercancel", up], ["pointerleave", (e) => { if (e.pointerType !== "mouse" || !box.hasPointerCapture(e.pointerId)) up(e); }]]; list.forEach(([k, f]) => box.addEventListener(k, f as EventListener, { passive: true })); return () => list.forEach(([k, f]) => box.removeEventListener(k, f as EventListener));
  };
  const start = async () => {
    await world.build(data, rest); if (gone) return; built = true; measure(); if (on) world.go(place(), true); await renderer.compileAsync(world.scene, world.cam).catch(() => undefined); if (gone) return; live = true; if (on) paint(0.016); o.onReady(); sync();
    // Li b9a: mli l-page mrta7a
    await new Promise((go) => setTimeout(go, 2200)); if (gone) return; const idle = () => new Promise<void>((go) => { const f = () => { if (gone) return go(); if (performance.now() - scrolled < 400 || hand.down) { setTimeout(f, 200); return; } if ("requestIdleCallback" in window) window.requestIdleCallback(() => go(), { timeout: 1500 }); else setTimeout(go, 60); }; f(); }); await world.later(idle, () => gone); if (!gone) void renderer.compileAsync(world.scene, world.cam).catch(() => undefined);
  };
  void start().catch(() => undefined);
  return {
    set: (d) => { const was = data.place; data = d; if (!built) return; world.set(d); if (d.place !== was && on === "hero") world.go(d.place, false); wake(1); },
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
