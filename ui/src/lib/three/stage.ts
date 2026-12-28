// "Mesre7": canvas WebGL bo7do l l-9et3a l-kbira d l-page (l-falak d s-salat, l-9sar d n-nawafil...). Nefs l-contrat d l-atelier (Piece), walakin
// kat-t-rsem nichan f l-canvas dyalha (bla kopia) w kat-tbe3 s-scroll.
//  - Résolution + frame b frame: governor (kay-n9es r-résolution f tilifoun d3if, w 3emmro ma kay-w9ef l-7araka)
//  - Barra l-écran / onglet m-khebbi / overlay: 0 khdma. Kolchi hani: 30 fps (tilifoun d3if: 20)
//  - "calm" (réduire les animations): l-7araka l-hadya kat-b9a, ghir d-dawrat l-kbar d l-camera kay-t-7eyydou
import type { Camera, WebGLRenderer } from "three";
import { isCalm } from "@/lib/motionPref";
import { tilt } from "@/lib/motion/tilt";
import type { Env, Hand, Make, Piece } from "./atelier";
import { createFrameGovernor, fullDpr } from "./frameGovernor";
import { clamp, damp, newRenderer } from "./kit";
import { nap } from "./nap";
import { isNourHeld, onNourStill } from "./nourMood";

export interface StageHand extends Hand { /** 0 = l-9et3a f blasstha, 1 = khrejt mn l-fo9 */ scroll: number; /** -1 .. 1: mil d t-tilifoun wla l-curseur 3la l-page */ lookX: number; lookY: number; /** l-yed kat-jerr l-maquette (px mn l-bdya) */ pull: number }
export interface StageEnv extends Env { calm: boolean; /** L-9et3a kat-goul l React chno w9e3 (dawrat 7ta l chi wjeh...) */ emit: (name: string, value: number) => void }
export interface StagePiece<D> extends Omit<Piece<D>, "frame" | "cam"> { cam: Camera; /** Chno kayn t7t s-sba3 (x, y: -1 .. 1) */ pick?: (x: number, y: number) => [string, number] | null; frame: (dt: number, t: number, hand: StageHand) => boolean }
export type StageMake<D> = (env: StageEnv) => StagePiece<D>;
export interface StageHandle<D> { set: (d: D) => void; dispose: () => void }
export interface StageOptions { lite: boolean; memoKey: string; /** ch7al mn px (canvas) kat-t-rsem */ onReady: () => void; /** 7adat mn l-9et3a; "tap:..." = lamsa (bla jerr) 3la chi 7aja fiha */ onEvent?: (name: string, value: number) => void }

export const mountStage = <D,>(host: HTMLElement, make: StageMake<D> | Make<D>, data: D, o: StageOptions): StageHandle<D> | null => {
  const calm = isCalm(), coarse = window.matchMedia("(pointer: coarse)").matches;
  let renderer: WebGLRenderer;
  try { renderer = newRenderer({ alpha: true, antialias: true }); } catch { return null; }
  const el = renderer.domElement; el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"; el.setAttribute("aria-hidden", "true"); host.append(el);
  const touch = host.closest<HTMLElement>("[data-card]") ?? host;
  let awake = 4, w = 1, h = 1, gone = false, ready = false;
  const wake = (s = 0.4) => { awake = Math.max(awake, s); };
  const piece = (make as StageMake<D>)({ renderer, lite: o.lite, reduced: false, calm, coarse, host, wake, emit: (n, v) => o.onEvent?.(n, v) });
  piece.set(data);

  const hand: StageHand = { x: 0, y: 0, on: 0, over: false, down: false, dx: 0, dy: 0, scroll: 0, lookX: 0, lookY: 0, pull: 0 };
  // R-résolution dyal l-écran kamla (7ta 3x); l-governor kay-n9es ghir mli kat-t7errek w l-jihaz ma l7e9ch
  const native = window.devicePixelRatio || 1, dprMax = fullDpr(host.clientWidth, host.clientHeight, coarse ? 3.4e6 : 4.8e6, o.lite || coarse ? 0 : 2), low = Math.min(dprMax, 1);
  const first = Math.min(dprMax, coarse ? 1.75 : native);
  let must = false;
  const gov = createFrameGovernor({ maxFps: o.lite ? 60 : 120, dprMax, dprMin: low, start: first, memoKey: o.memoKey, setDpr: (x) => { must = true; renderer.setPixelRatio(x); } });
  renderer.setPixelRatio(gov.dpr);

  let t = 0, raf = 0, acc = 0, seen = true, lost = false, top = 0, scrolled = -1e9, looks = 0, lx = 0, ly = 0;
  const place = () => { const r = host.getBoundingClientRect(); top = r.top + window.scrollY; };
  const draw = (dt: number) => {
    t += dt; hand.on = damp(hand.on, hand.over ? 1 : 0, 7, dt);
    const goal = clamp((window.scrollY - top + 90) / Math.max(1, h * 0.92)); hand.scroll = damp(hand.scroll, goal, 12, dt); if (Math.abs(goal - hand.scroll) > 0.002) wake(0.15);
    hand.lookX = damp(hand.lookX, coarse ? tilt.x : lx, 3.2, dt); hand.lookY = damp(hand.lookY, coarse ? tilt.y : ly, 3.2, dt);
    if (coarse && tilt.on && Math.abs(tilt.x - hand.lookX) > 0.02) wake(0.1);
    if (piece.frame(dt, t, hand)) wake(0.25);
    hand.dx = hand.dy = 0;
    renderer.render(piece.scene, piece.cam);
    if (!ready) { ready = true; o.onReady(); }
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const g = gov.tick(now); if (!g) return;
    acc += g; awake -= g;
    const rolling = now - scrolled < 140 + g;
    // Hani: r-résolution l-kamla, b iqa3 li y-9der 3lih l-jihaz. Scroll f jihaz d3if: s-sora n-na9iya kat-b9a, l-7araka kat-tsenna
    const wait = rolling && !gov.able && ready;
    gov.rest(wait || (awake <= 0 && !rolling), now, rolling);
    if (!must && (wait || (awake <= 0 && !rolling && acc < gov.pause * 0.9))) return;
    must = false;
    const dt = Math.min(acc, 0.1); acc = 0; draw(dt);
  };
  const sync = () => {
    cancelAnimationFrame(raf); raf = 0;
    if (gone || lost || document.hidden || !seen || isNourHeld()) return;
    gov.reset(); acc = 0; raf = requestAnimationFrame(tick);
  };
  // B3ida mn l-écran: l-canvas kay-rejje3 l-mémoire dyalo (texture w geometrie kay-b9aw), w kat-t-rsem 9bel ma t-dkhol
  const surface = nap(() => renderer.setSize(1, 1, false), () => { renderer.setSize(w, h, false); if (!gone && !lost && ready) draw(0.001); must = true; });
  const fit = () => {
    const nw = host.clientWidth, nh = host.clientHeight; place();
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = nw; h = nh; if (!surface.slept()) renderer.setSize(w, h, false); piece.size(w, h); must = true; wake(0.5); // canvas khawi: rasm daba, 7ta f west s-scroll (l-bar d Safari)
  };
  let box: DOMRect | null = null;
  const at = (e: PointerEvent) => {
    box ??= host.getBoundingClientRect(); const x = e.clientX - box.left - box.width / 2, y = box.height / 2 - (e.clientY - box.top);
    if (hand.over) { hand.dx += x - hand.x; hand.dy += y - hand.y; if (hand.down) hand.pull += x - hand.x; }
    hand.x = x; hand.y = y; wake(1.2);
  };
  const enter = (e: PointerEvent) => { box = null; hand.over = false; at(e); hand.over = true; }, leave = () => { hand.over = hand.down = false; hand.pull = 0; box = null; wake(1.5); };
  let from = { x: 0, y: 0, t: 0 };
  const down = (e: PointerEvent) => { if (!hand.over) enter(e); hand.down = true; hand.pull = 0; from = { x: e.clientX, y: e.clientY, t: e.timeStamp }; };
  let hovered = 0;
  const drag = (e: PointerEvent) => { at(e); if (piece.pick && box && e.pointerType === "mouse" && !hand.down && e.timeStamp - hovered > 60) { hovered = e.timeStamp; touch.style.cursor = piece.pick(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2) ? "pointer" : ""; } if (hand.down && e.pointerType === "mouse" && Math.abs(hand.pull) > 6 && !touch.hasPointerCapture(e.pointerId)) touch.setPointerCapture(e.pointerId); };
  const up = (e: PointerEvent) => {
    if (piece.pick && box && hand.down && e.timeStamp - from.t < 600 && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 9) { const hit = piece.pick(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2); if (hit) o.onEvent?.(`tap:${hit[0]}`, hit[1]); }
    hand.down = false; hand.pull = 0; if (e.pointerType !== "mouse") leave();
  };
  const onScroll = () => { scrolled = performance.now(); box = null; };
  let seenX = -1, seenY = -1; // pointermove dyal s-scroll (souris wa9fa): machi 7araka
  const onLook = (e: PointerEvent) => { if (e.pointerType === "touch" || (e.clientX === seenX && e.clientY === seenY)) return; const n = performance.now(); if (n - looks < 24) return; looks = n; seenX = e.clientX; seenY = e.clientY; lx = (e.clientX / window.innerWidth) * 2 - 1; ly = 1 - (e.clientY / window.innerHeight) * 2; if (seen) wake(0.8); };
  const on: [string, (e: PointerEvent) => void][] = [["pointerenter", enter], ["pointermove", drag], ["pointerleave", leave], ["pointerdown", down], ["pointerup", up], ["pointercancel", leave]];
  on.forEach(([k, f]) => touch.addEventListener(k, f as EventListener, { passive: true }));
  window.addEventListener("scroll", onScroll, { passive: true }); if (!coarse) window.addEventListener("pointermove", onLook, { passive: true });
  document.addEventListener("visibilitychange", sync);
  const off = onNourStill(sync);
  const io = new IntersectionObserver(([e]) => { if (seen !== e.isIntersecting) { seen = e.isIntersecting; place(); sync(); } }, { rootMargin: "40px" }); io.observe(host);
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) surface.show(); else surface.hide(); }, { rootMargin: "60% 0px" }); near.observe(host);
  const ro = new ResizeObserver(fit); ro.observe(host); ro.observe(document.body);
  const onLost = (e: Event) => { e.preventDefault(); lost = true; sync(); }, onBack = () => { lost = false; piece.restore?.(); wake(1); sync(); };
  el.addEventListener("webglcontextlost", onLost); el.addEventListener("webglcontextrestored", onBack);
  fit();
  // Shaders f l-background dyal l-GPU, mn b3d awwel rasm
  void renderer.compileAsync(piece.scene, piece.cam).then(() => { if (!gone) sync(); }, () => { if (!gone) sync(); });

  return {
    set: (d) => { piece.set(d); wake(0.8); },
    dispose: () => {
      gone = true; cancelAnimationFrame(raf); off(); surface.end(); io.disconnect(); near.disconnect(); ro.disconnect(); on.forEach(([k, f]) => touch.removeEventListener(k, f as EventListener));
      window.removeEventListener("scroll", onScroll); window.removeEventListener("pointermove", onLook); document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("webglcontextlost", onLost); el.removeEventListener("webglcontextrestored", onBack);
      piece.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove();
    },
  };
};
