// "Tawla": kan-7etto 3liha 7aja we7da 3D li l-user kay-dewwerha b yeddo (khizana d l-khatma, l-lou7 d l-7ifd, 7erf l-mushaf).
//  - Wa9fa = 0 rsem: l-canvas kat-t-rsem ghir mli chi 7aja kat-t7errek -> s-scroll w l-batterie rta7o.
//  - Jawda: f r-ra7a DIMA b di99a l-kamla d l-écran (7ta 3x). F l-7araka: nefs d-di99a, w ghir ila l-jihaz ma tab3-ch kat-hbet chwiya,
//    w mli kolchi y-wqef kat-rje3 kamla. Mli l-page kat-t-scrolla 3emmerha ma kat-hbet: kamla dima, w ila l-jihaz 3yan l-7araka kat-tsenna. Ya3ni l-blassa li kat-chouf fiha mzyan 3emmerha ma kat-dbab.
import { ACESFilmicToneMapping, Camera, PCFShadowMap, Scene, SRGBColorSpace, WebGLRenderer } from "three";
import { thrift } from "@/lib/lifeline";
import { tilt } from "@/lib/motion/tilt";
import { clamp, damp } from "./kit";
import { isNourHeld, onNourStill } from "./nourMood";

export interface TableHand { /** px jdad f had l-frame */ dx: number; down: boolean; /** px mn l-bdya d l-jerra */ pull: number; /** -1 .. 1: l-curseur wla mil d t-tilifoun */ lookX: number; lookY: number; /** t7t l-curseur (-1 .. 1), null = barra */ at: [number, number] | null }
export interface TableEnv { renderer: WebGLRenderer; lite: boolean; coarse: boolean; wake: (s?: number) => void; emit: (name: string, v: number) => void }
export interface TablePiece<D> {
  scene: Scene; cam: Camera; set: (d: D) => void; size: (w: number, h: number) => void;
  /** true = mazal kat-t7errek */ frame: (dt: number, t: number, hand: TableHand) => boolean;
  pick?: (x: number, y: number) => [string, number] | null; /** kolchi rah f l-GPU: tsawer l-mfekkin ma b9aw y-ssel7o l walo */ settled?: () => void; dispose: () => void;
}
export type TableMake<D> = (env: TableEnv) => TablePiece<D> | Promise<TablePiece<D>>;
export interface TableHandle<D> { set: (d: D) => void; dispose: () => void }

export const tableRenderer = (o: { canvas?: HTMLCanvasElement; context?: WebGL2RenderingContext; antialias?: boolean }) => {
  const r = new WebGLRenderer({ antialias: true, ...o, alpha: true, powerPreference: "high-performance" });
  r.setClearColor(0, 0); r.outputColorSpace = SRGBColorSpace; r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false;
  r.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  return r;
};

export const mountTable = <D,>(host: HTMLElement, make: TableMake<D>, data: D, o: { lite: boolean; memoKey: string; onReady: () => void; /** l-contexte rje3 mn b3d ma t-khser: textures mchaw, khass t-t-bna mn jdid */ onReborn: () => void; onEvent: (name: string, v: number) => void }): TableHandle<D> | null => {
  const coarse = window.matchMedia("(pointer: coarse)").matches, native = window.devicePixelRatio || 1;
  // Tilifoun b 3x: pixel sgher mn t-tahriss, w l-MSAA t-taklouf 32 octet l kol pixel (iPhone kay-3awed y-loadi s-sef7a)
  let renderer: WebGLRenderer; try { renderer = tableRenderer({ antialias: !(coarse && native >= 2.75) }); } catch { return null; }
  const el = renderer.domElement; el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"; el.setAttribute("aria-hidden", "true"); host.append(el);
  let piece: TablePiece<D> | null = null, latest = data, gone = false, lost = false, seen = true, w = 0, h = 0, raf = 0, last = 0, t = 0, awake = 0, ready = false;
  // ---- Di99a. `k`: ch7al mn l-kamla f l-7araka (1 = kolchi)
  let k = 1, dpr = 0, slow = 0, fast = 0, scrolled = -1e9; try { k = clamp(Number(localStorage.getItem(o.memoKey)) || 1, 0.4, 1); } catch { /* bla stockage */ }
  const full = () => Math.min(native, 3, Math.sqrt(((coarse ? 4.4e6 : 8.4e6) * thrift()) / Math.max(1, w * h)));
  const sharp = (q: number) => { const v = Math.max(Math.min(1, native) * 0.75, full() * q); if (Math.abs(v - dpr) < 0.01) return false; dpr = v; renderer.setPixelRatio(v); return true; };
  const hand: TableHand = { dx: 0, down: false, pull: 0, lookX: 0, lookY: 0, at: null }; let lx = 0, ly = 0;
  const run = () => { if (!raf && piece && w && !gone && !lost && seen && !document.hidden && !isNourHeld()) { last = 0; raf = requestAnimationFrame(tick); } };
  const wake = (s = 0.3) => { awake = Math.max(awake, s); run(); };
  const draw = (dt: number) => {
    t += dt; const gx = coarse ? tilt.x : lx, gy = coarse ? tilt.y : ly; hand.lookX = damp(hand.lookX, gx, 5, dt); hand.lookY = damp(hand.lookY, gy, 5, dt);
    const busy = piece!.frame(dt, t, hand); hand.dx = 0; renderer.render(piece!.scene, piece!.cam);
    if (!ready) { ready = true; o.onReady(); window.setTimeout(() => { if (!gone) piece?.settled?.(); }, 1500); }
    return busy || Math.abs(gx - hand.lookX) + Math.abs(gy - hand.lookY) > 0.012;
  };
  const learn = (ms: number) => { // nos tanya d l-7araka b lag -> 9ell chwiya; bezzaf d l-frames mzyanin -> zid
    if (ms > 200) return; if (ms > 24) { slow++; fast = 0; } else { fast++; slow = Math.max(0, slow - 0.34); }
    const was = k; if (slow > 9) { k = Math.max(0.4, k * 0.8); slow = 0; } else if (fast > 240 && k < 1) { k = Math.min(1, k * 1.15); fast = 0; }
    if (was !== k) try { localStorage.setItem(o.memoKey, k.toFixed(3)); } catch { /* bla stockage */ }
  };
  const tick = (now: number) => {
    raf = 0; const gap = last ? now - last : 16; last = now; const dt = clamp(gap / 1000, 0.001, 0.05);
    if (k < 1 && ready && !hand.down && now - scrolled < 150) { // s-scroll f jihaz m9ellel: t-tsewira b9at b di99a l-kamla, ghir l-7araka li kat-tsenna
      if (sharp(1)) renderer.render(piece!.scene, piece!.cam); last = 0; raf = requestAnimationFrame(tick); return;
    }
    awake -= dt; if (gap !== 16) learn(gap);
    sharp(k); const busy = draw(dt);
    if (busy || awake > 0 || hand.down) { raf = requestAnimationFrame(tick); return; }
    if (sharp(1)) renderer.render(piece!.scene, piece!.cam); // r-ra7a: d-di99a l-kamla, w n-wa9fo
  };
  // Barra l-écran: s-sat7 d r-rsem (kter mn ga3 t-textures) kay-t-sgher l walo, w kay-rje3 9bel ma y-ban
  let empty = false, leave = 0; const release = () => { leave = 0; if (seen || !piece || gone) return; empty = true; renderer.setPixelRatio(1); renderer.setSize(1, 1, false); };
  const sync = () => { cancelAnimationFrame(raf); raf = 0; run(); };
  const fit = () => { if (empty) return; const nw = host.clientWidth, nh = host.clientHeight; if (!piece || !nw || !nh || (nw === w && nh === h)) return; w = nw; h = nh; dpr = 0; renderer.setSize(w, h, false); sharp(k); piece.size(w, h); if (ready) draw(0.001); wake(); };

  let box: DOMRect | null = null, from = { x: 0, y: 0, t: 0, id: -1 }, lastX = 0, hovered = 0;
  const at = (e: PointerEvent): [number, number] => { box ??= host.getBoundingClientRect(); return [((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2]; };
  const down = (e: PointerEvent) => { if (hand.down || (e.target as HTMLElement).closest("button, a, input")) return; box = null; hand.down = true; hand.pull = 0; hand.at = at(e); lastX = e.clientX; from = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }; wake(); };
  const move = (e: PointerEvent) => {
    if (hand.down ? e.pointerId === from.id : e.pointerType === "mouse") hand.at = at(e);
    if (hand.down && e.pointerId === from.id) { const d = e.clientX - lastX; lastX = e.clientX; hand.dx += d; hand.pull += d; if (e.pointerType === "mouse" && Math.abs(hand.pull) > 6 && !host.hasPointerCapture(e.pointerId)) host.setPointerCapture(e.pointerId); wake(); }
    else if (e.pointerType === "mouse" && e.timeStamp - hovered > 50) { hovered = e.timeStamp; const hit = piece?.pick?.(...at(e)); host.style.cursor = hit ? "pointer" : "grab"; o.onEvent(`over:${hit?.[0] ?? ""}`, hit?.[1] ?? 0); wake(); }
  };
  const up = (e: PointerEvent) => {
    if (!hand.down || e.pointerId !== from.id) return; hand.down = false; const tap = e.type === "pointerup" && e.timeStamp - from.t < 600 && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 9; hand.pull = 0; if (e.pointerType !== "mouse") hand.at = null;
    if (tap) { box = null; const hit = piece?.pick?.(...at(e)); o.onEvent(hit ? `tap:${hit[0]}` : "tap:", hit?.[1] ?? 0); } else o.onEvent("drop", e.type === "pointerup" ? 1 : 0); wake(); // 0 = s-scroll khda l-lemsa
  };
  const out = (e: PointerEvent) => { if (hand.down && e.pointerId === from.id && !host.hasPointerCapture(e.pointerId)) up(e); // khrej w telle9 barra: ma n-b9aw-ch chaddin
    if (e.pointerType === "mouse" && !hand.down) { hand.at = null; o.onEvent("over:", 0); wake(); } };
  const on: [string, (e: PointerEvent) => void][] = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["pointerleave", out]];
  on.forEach(([n, f]) => host.addEventListener(n, f as EventListener, { passive: true })); host.style.touchAction = "pan-y"; host.style.cursor = "grab";
  const onLook = (e: PointerEvent) => { if (e.pointerType === "touch" || !seen) return; lx = (e.clientX / window.innerWidth) * 2 - 1; ly = 1 - (e.clientY / window.innerHeight) * 2; if (performance.now() - scrolled > 160) wake(0.05); };
  const onScroll = () => { scrolled = performance.now(); box = null; };
  if (!coarse) window.addEventListener("pointermove", onLook, { passive: true }); window.addEventListener("scroll", onScroll, { passive: true });
  // Tilifoun kay-mil f l-yed: n-fi9o ghir ila l-farq kay-ban
  const lean = coarse ? window.setInterval(() => { if (tilt.on && !raf && performance.now() - scrolled > 200 && Math.abs(tilt.x - hand.lookX) + Math.abs(tilt.y - hand.lookY) > 0.05) wake(0.1); }, 120) : 0;
  document.addEventListener("visibilitychange", sync); const off = onNourStill(sync);
  const io = new IntersectionObserver(([e]) => { if (seen !== e.isIntersecting) { seen = e.isIntersecting; clearTimeout(leave); if (seen && empty) { empty = false; w = h = 0; fit(); } else if (!seen) leave = window.setTimeout(release, 500); sync(); if (seen) wake(); } }, { rootMargin: "160px 0px" }); io.observe(host);
  const ro = new ResizeObserver(fit); ro.observe(host);
  const onLost = (e: Event) => { e.preventDefault(); lost = true; sync(); }, onBack = () => o.onReborn();
  el.addEventListener("webglcontextlost", onLost); el.addEventListener("webglcontextrestored", onBack);

  void (async () => {
    const p = await make({ renderer, lite: o.lite, coarse, wake, emit: (n, v) => o.onEvent(n, v) }); if (gone) { p.dispose(); return; }
    p.set(latest); const nw = host.clientWidth, nh = host.clientHeight; if (nw && nh) p.size(nw, nh); await renderer.compileAsync(p.scene, p.cam).catch(() => undefined); if (gone) { p.dispose(); return; }
    piece = p; p.set(latest); fit(); wake(0.5);
  })().catch(() => undefined); // l-version HTML kat-b9a
  return {
    set: (d) => { latest = d; piece?.set(d); wake(); },
    dispose: () => {
      gone = true; clearTimeout(leave); cancelAnimationFrame(raf); clearInterval(lean); off(); io.disconnect(); ro.disconnect(); on.forEach(([n, f]) => host.removeEventListener(n, f as EventListener)); window.removeEventListener("pointermove", onLook); window.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("webglcontextlost", onLost); el.removeEventListener("webglcontextrestored", onBack); piece?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.width = el.height = 0; el.remove();
    },
  };
};
