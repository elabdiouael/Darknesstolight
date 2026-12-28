// "Atelier": WebGLRenderer WA7ED l ga3 l-9eta3 3D dyal les cartes (mushaf, riwaq, fanous, khatem, sebha, lou7...).
// Kol 9et3a kat-t-rsem f l-atelier w kat-t-kopia (drawImage, GPU -> GPU) l canvas 2D sghir dyalha f la page:
//  - context WebGL wa7ed machi 6 (tilifoun: mémoire w 7add dyal contexts), shaders kay-t-compilaw merra wa7da
//  - l-canvas dyal kol carte houwa 3onsor 3adi: kay-scrolli m3a l-ktaba bla ta2khir
//  - 9et3a barra l-écran: 0 khdma. Li ma kat-t7errek-ch: ma kat-t-rsem-ch. Li kat-tnefess ghir: ~24 fps, jouj f kol frame b tertib.
import { Scene, WebGLRenderer } from "three";
import { isStill } from "@/lib/motionPref";
import { thrift } from "@/lib/lifeline";
import { isLean, reportSlowFrames } from "@/lib/perf";
import { createFrameGovernor, fullDpr } from "./frameGovernor";
import { WindowCamera, damp, newRenderer } from "./kit";
import { isNourHeld, onNourStill } from "./nourMood";

export interface Env { renderer: WebGLRenderer; lite: boolean; reduced: boolean; coarse: boolean; /** L-carte (l-fonts w l-variables CSS dyalha) */ host: HTMLElement; /** Chi 7aja wejdat (texture, font...): 3awd rsem */ wake: (s?: number) => void }
/** L-yed fo9 l-carte. x, y: px mn l-west d l-canvas (y l-fo9); on: 0..1 (na3em); dx, dy: ch7al t7erket f had l-frame */
export interface Hand { x: number; y: number; on: number; over: boolean; down: boolean; dx: number; dy: number }
export interface Piece<D> {
  scene: Scene; cam: WindowCamera;
  /** Sakna = 0 frame (bla nefess) */
  still?: boolean;
  set: (d: D) => void;
  size: (w: number, h: number) => void;
  /** Kay-rejje3 true ila mazal kat-t7errek (-> 60+ fps), false: ghir nefess */
  frame: (dt: number, t: number, hand: Hand) => boolean;
  /** WebGL rje3 mor chi "context lost": li t-rsem merra wa7da khasso y-t-3awd */
  restore?: () => void;
  dispose: () => void;
}
export type Make<D> = (env: Env) => Piece<D>;
export interface Handle<D> { /** Shaders m-compilyin w awwel rasm dar */ warm: Promise<void>; set: (d: D) => void; dispose: () => void }

interface View { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; piece: Piece<unknown>; hand: Hand; w: number; h: number; pw: number; ph: number; dpr: number; seen: boolean; ready: boolean; dirty: boolean; awake: number; acc: number; t: number; shown: () => void; off: () => void }

interface Shop { renderer: WebGLRenderer; views: Set<View>; opts: { lite: boolean; reduced: boolean; coarse: boolean }; /** R-résolution d l-bdya */ first: number; sync: () => void; fit: (v: View) => void; paint: (v: View) => void; close: () => void }
let shop: Shop | null = null, closing = 0;
const REST = 1 / 24;

const openShop = (lite: boolean): Shop | null => {
  const coarse = window.matchMedia("(pointer: coarse)").matches, reduced = isStill();
  let renderer: WebGLRenderer;
  try { renderer = newRenderer({ alpha: true, antialias: true }); } catch { return null; }
  renderer.autoClear = false; renderer.setPixelRatio(1);
  const views = new Set<View>(), native = window.devicePixelRatio || 1, dprMax = fullDpr(1, 1, 1e9, lite || coarse ? 0 : 2);
  const first = Math.min(dprMax, coarse ? 1.75 : native);
  let raf = 0, lost = false, turn = 0, scrolled = -1e9, was = 0;

  // L-atelier kay-kber ghir (bla realloc f kol frame)
  const grow = (w: number, h: number) => { const el = renderer.domElement; if (w > el.width || h > el.height) renderer.setSize(Math.max(el.width, w), Math.max(el.height, h), false); };
  // 7tta carte ma katban (wla l-onglet f l-khelfiya): l-atelier kay-rejje3 l-mémoire. Carte kbira khrejt: kay-sgher 3la 9ed li b9aw. `draw` kay-kebbro ila 7taj.
  let trimT = 0;
  const trim = () => {
    clearTimeout(trimT);
    trimT = window.setTimeout(() => {
      const el = renderer.domElement, list = document.hidden ? [] : live(), w = Math.max(1, ...list.map((v) => v.pw)), h = Math.max(1, ...list.map((v) => v.ph));
      if (el.width * el.height > w * h * 1.5) renderer.setSize(w, h, false);
    }, 1500);
  };
  // Kol carte b r-résolution dyalha: hanya = l-écran kaml (w kat-b9a na9iya f s-scroll, bla rasm), mli kat-t7errek = dyal l-governor
  /** 7add d l-pixels l kol carte (mémoire d iPhone), nefs l-7add d stage.ts */
  const most = (v: View, k: number) => Math.min(k, Math.max(Math.min(1, native), Math.sqrt((coarse ? 3.4e6 : 4.8e6) * thrift() / Math.max(1, v.w * v.h))));
  const fit = (v: View) => {
    v.dpr = most(v, v.dpr);
    const w = Math.max(1, Math.round(v.w * v.dpr)), h = Math.max(1, Math.round(v.h * v.dpr));
    if (w !== v.pw || h !== v.ph) { v.pw = v.canvas.width = w; v.ph = v.canvas.height = h; v.dirty = true; }
  };
  const draw = (v: View, dt: number, rolling = false) => {
    v.t += opts.reduced ? 0 : dt;
    const k = most(v, v.awake > 0 && !opts.reduced && !rolling ? gov.quick : gov.fine); if (Math.abs(k - v.dpr) > 1e-3) { v.dpr = k; fit(v); }
    const h = v.hand; h.on = damp(h.on, h.over ? 1 : 0, 7, dt);
    const moving = v.piece.frame(dt, v.t, h); h.dx = h.dy = 0;
    if (moving || (h.on > 0.01 && h.on < 0.99)) v.awake = Math.max(v.awake, 0.25);
    grow(v.pw, v.ph); renderer.setViewport(0, 0, v.pw, v.ph); renderer.setScissor(0, 0, v.pw, v.ph); renderer.setScissorTest(true);
    renderer.clear(); renderer.render(v.piece.scene, v.piece.cam);
    v.ctx.globalCompositeOperation = "copy";
    v.ctx.drawImage(renderer.domElement, 0, renderer.domElement.height - v.ph, v.pw, v.ph, 0, 0, v.pw, v.ph);
    v.dirty = false;
    if (!v.ready) { v.ready = true; v.shown(); }
  };
  const gov = createFrameGovernor({
    maxFps: lite ? 60 : 120, dprMax, dprMin: Math.min(dprMax, coarse ? 1.25 : 1), start: first, memoKey: "ltd.gov.atelier",
    setDpr: () => { views.forEach((v) => { if (v.seen && !(v.awake > 0)) v.dirty = true; }); }, onSlow: () => reportSlowFrames(),
  });
  const live = () => [...views].filter((v) => v.seen && v.w > 1);
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = gov.tick(now); if (!dt) return;
    // F west s-scroll l-GPU dyal l-page: t-tsawer li f l-canvas kay-b9aw kima homa, ghir li mazal ma t-rsemt-ch kat-t-rsem (wa7da f kol frame).
    const list = live(), rolling = now - scrolled < 120 + (now - was); was = now;
    gov.rest(list.every((v) => v.awake <= 0), now, rolling);
    let quota = rolling || isLean() ? 0 : 2, heavy = rolling ? 1 : 9;
    for (let i = 0; i < list.length; i++) {
      const v = list[(i + turn) % list.length]; v.acc += dt; if (rolling && !v.dirty) continue;
      v.awake -= dt;
      if (v.awake <= 0 && !rolling && v.dpr < most(v, gov.fine) - 1e-3) v.dirty = true; // hdat: rasma wa7da na9iya
      if (v.awake > 0 || v.dirty) { if (heavy-- <= 0) { v.awake += dt; continue; } draw(v, Math.min(v.acc, 0.1), rolling); v.acc = 0; }
      else if (!v.piece.still && v.acc >= Math.max(REST, gov.pause) && quota > 0) { quota--; draw(v, Math.min(v.acc, 0.1)); v.acc = 0; }
    }
    turn++;
  };
  const sync = () => {
    cancelAnimationFrame(raf); raf = 0;
    trim(); if (lost || document.hidden || isNourHeld()) return;
    const list = live(); if (!list.length) return;
    if (opts.reduced) { list.forEach((v) => { if (v.dirty) draw(v, 4); }); return; }
    gov.reset(); raf = requestAnimationFrame(tick);
  };
  const opts = { lite, reduced, coarse };
  const onLost = (e: Event) => { e.preventDefault(); lost = true; sync(); }, onBack = () => { lost = false; views.forEach((v) => { v.piece.restore?.(); v.dirty = true; }); sync(); };
  renderer.domElement.addEventListener("webglcontextlost", onLost); renderer.domElement.addEventListener("webglcontextrestored", onBack);
  document.addEventListener("visibilitychange", sync);
  const onScroll = () => { scrolled = performance.now(); };
  window.addEventListener("scroll", onScroll, { passive: true });
  const offHold = onNourStill(sync);
  return {
    renderer, views, opts, first, sync, fit, paint: (v) => { if (!lost && v.w > 1) { draw(v, 0.001, true); trim(); } },
    close: () => {
      cancelAnimationFrame(raf); clearTimeout(trimT); offHold(); document.removeEventListener("visibilitychange", sync); window.removeEventListener("scroll", onScroll);
      renderer.domElement.removeEventListener("webglcontextlost", onLost); renderer.domElement.removeEventListener("webglcontextrestored", onBack);
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
};

/** Kay-3elle9 9et3a f `canvas` (2D). `onReady`: awwel rasm wajed -> l-version CSS t9der t-khba. `null`: bla WebGL. */
export const hang = <D,>(canvas: HTMLCanvasElement, make: Make<D>, data: D, lite: boolean, onReady: () => void): Handle<D> | null => {
  clearTimeout(closing);
  if (shop && shop.opts.lite !== lite && !shop.views.size) { shop.close(); shop = null; }
  shop ??= openShop(lite);
  const s = shop, ctx = canvas.getContext("2d");
  if (!s || !ctx) return null;
  const host = canvas.closest<HTMLElement>("[data-card]") ?? canvas.parentElement!, hand: Hand = { x: 0, y: 0, on: 0, over: false, down: false, dx: 0, dy: 0 };
  let gone = false;
  let later = 0;
  const wake = (sec = 0.3) => {
    v.awake = Math.max(v.awake, sec); v.dirty = true; if (s.opts.reduced) s.sync();
    // Mazal barra l-écran: kan-rsmo daba (texture + shader l l-GPU) bach s-scroll ma y-wsel-ha-ch b khdma ma-tsalat-ch
    if (!later) later = window.setTimeout(() => { later = 0; if (!gone && !v.seen && v.dirty && s.views.has(v)) s.paint(v); }, 30);
  };
  const piece = make({ renderer: s.renderer, ...s.opts, host, wake });
  piece.set(data);

  let box: DOMRect | null = null;
  const at = (e: PointerEvent) => {
    box ??= canvas.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2, y = box.height / 2 - (e.clientY - box.top);
    if (hand.over) { hand.dx += x - hand.x; hand.dy += y - hand.y; }
    hand.x = x; hand.y = y; v.awake = Math.max(v.awake, 1.2);
  };
  const onEnter = (e: PointerEvent) => { box = null; hand.over = false; at(e); hand.over = true; };
  const onLeave = () => { hand.over = hand.down = false; box = null; v.awake = Math.max(v.awake, 1.5); };
  const onDown = (e: PointerEvent) => { if (!hand.over) onEnter(e); hand.down = true; }, onUp = (e: PointerEvent) => { hand.down = false; if (e.pointerType !== "mouse") onLeave(); };
  const forget = () => { box = null; };
  const on: [string, (e: PointerEvent) => void][] = [["pointerenter", onEnter], ["pointermove", at], ["pointerleave", onLeave], ["pointerdown", onDown], ["pointerup", onUp], ["pointercancel", onLeave]];
  on.forEach(([n, f]) => host.addEventListener(n, f as EventListener, { passive: true }));
  window.addEventListener("scroll", forget, { passive: true });

  const v: View = {
    canvas, ctx, piece: piece as Piece<unknown>, hand, w: 0, h: 0, pw: 0, ph: 0, dpr: s.first, seen: false, ready: false, dirty: true, awake: 2.5, acc: 0, t: Math.random() * 20, shown: onReady,
    off: () => { on.forEach(([n, f]) => host.removeEventListener(n, f as EventListener)); window.removeEventListener("scroll", forget); io.disconnect(); ro.disconnect(); },
  };
  const io = new IntersectionObserver(([e]) => { if (v.seen === e.isIntersecting) return; v.seen = e.isIntersecting; if (v.seen && !v.ready) v.dirty = true; s.sync(); }, { rootMargin: "60px" });
  const ro = new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === v.w && h === v.h)) return;
    v.w = w; v.h = h; box = null;
    s.fit(v); piece.size(w, h); v.dirty = true; v.awake = Math.max(v.awake, 0.4); s.sync();
  });
  // Shaders kay-t-compilaw f l-background dyal l-GPU (bla ma y-w9ef s-scroll), mn ba3d l-carte kat-ban
  const start = () => {
    if (gone) return;
    s.views.add(v);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h) { v.w = w; v.h = h; s.fit(v); piece.size(w, h); s.paint(v); v.dirty = true; } // awwel rasm daba (geometrie l l-GPU), machi f west s-scroll
    io.observe(canvas); ro.observe(canvas);
  };
  piece.cam.size(100, 100, 1000);
  v.w = canvas.clientWidth; v.h = canvas.clientHeight; if (v.w && v.h) { s.fit(v); v.w = v.h = 0; } // l-blassa mn d-dekhla: bla realloc mn ba3d
  const warm = s.renderer.compileAsync(piece.scene, piece.cam).then(start, start);

  return {
    warm,
    set: (d) => { piece.set(d); wake(0.8); },
    dispose: () => {
      gone = true; clearTimeout(later); v.off(); s.views.delete(v); piece.dispose(); canvas.width = canvas.height = 0; s.sync(); // Next kay-khelli 3 pages mkhebbiyin: canvas b 9yaso = mémoire b9at
      closing = window.setTimeout(() => { if (shop === s && !s.views.size) { s.close(); shop = null; } }, 4000);
    },
  };
};
