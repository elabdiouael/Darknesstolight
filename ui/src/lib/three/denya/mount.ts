// "Mesre7 d d-denya": canvas WebGL WA7ED l l-page kamla d Nawafil. Kay-mchi l ch-chrjem li kay-ban ktar (l-hero l-fo9, j-jbel l-ta7t); f l-akhor kat-b9a akher tsswira.
//  - Pixels: DIMA pixel b pixel d l-écran, mn l-frame l-lowwel, wa9fa w f l-7araka w f s-scroll (/mnt/project-files/3d-budget.md). L-GPU t9il -> kan-n9so l-7araka (frame mn jouj, mn tlata), machi l-wdo7
//  - Kol frame li kay-3ti l-écran (60 / 90 / 120 Hz), 7ta wa9fa. Kan-7esbou b sa7 ch7al kat-takhod tsswira (fence d l-GPU) 9bel ma t-ban l-page, w kan-3awdou n-9iso f t-tri9 (skhouna)
//  - Scroll: jihaz li ma kay-l7e9-ch (`holds`): akher tsswira l-kamla kat-b9a kif-ma hiya w L-7ARAKA hiya li kat-we9ef (0 khdma l l-GPU -> scroll rteb), w ch-chrjem l-akhor
//    mwejjed mn 9bel f l-poster dyalo (`prime`), l-canvas kay-mchi lih mli s-scroll y-sali. Wa9fa 3la jihaz d3if bezzaf: tsswira wa7da kamla, w fo9ha l-ma w n-njoum (film.ripple)
//  - Barra l-écran / onglet m-khebbi / overlay: 0 khdma
import { thrift } from "@/lib/lifeline";
import { isLean, isSaver } from "@/lib/perf";
import { isCalm } from "@/lib/motionPref";
import { tilt } from "@/lib/motion/tilt";
import type { WebGLRenderer } from "three";
import { clamp, damp, mix, newRenderer } from "../kit";
import { isNourHeld, onNourStill } from "../nourMood";
import { createPace } from "../pace";
import type { StageOptions } from "./denya";
import { Hand, LADDER, Stage } from "./lens";

export type WindowName = "hero" | "jbel";
/** px li mghettiyin b l-ktaba f kol jiha */
export interface Inset { top: number; bottom: number; left: number; right: number }
/** L-3alam li kay-t-rsem: denya.ts (NAWAFIL) wla salat/dounya.ts (SALAT) */
export interface World3D<D> { make: (o: StageOptions) => Stage<D>; /** fin l-camera f had ch-chrjem */ where: (on: WindowName, d: D) => string; /** 7afat l-canvas li kay-dkhlou f l-page (px) */ skirt: (on: WindowName, d: D) => { fade: number; top: number } }
export interface DenyaHandle<D> { set: (d: D) => void; attach: (name: WindowName, el: HTMLElement, clip: HTMLElement, inset: () => Inset) => () => void; /** L-blassat tbeddlat (ktaba, onglet) */ measure: () => void; dispose: () => void }
interface Win { el: HTMLElement; clip: HTMLElement; inset: () => Inset; poster: HTMLCanvasElement; top: number; w: number; h: number; tall: number; pad: Inset; /** l-poster fih tsswira kamla */ ready: boolean; off: () => void }

export const mountDenya = <D,>(o: { world: World3D<D>; data: D; big: boolean; memoKey: string; onReady: () => void; onEvent: (name: string, v: number) => void }): DenyaHandle<D> | null => {
  const calm = isCalm(), coarse = window.matchMedia("(pointer: coarse)").matches, weak = isLean();
  let renderer: WebGLRenderer; try { renderer = newRenderer({ alpha: true, antialias: false }); } catch { return null; }
  const el = renderer.domElement; el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"; el.setAttribute("aria-hidden", "true");
  const wins = new Map<WindowName, Win>(); let on: WindowName | null = null, data = o.data, awake = 3.2, gone = false, built = false, live = false, lost = false, loading = true, raf = 0, acc = 0, t = 20, scrolled = -1e9, looks = 0, lx = 0, ly = 0;
  const wake = (s = 0.4) => { awake = Math.max(awake, s); }, rest = () => new Promise<void>((go) => { setTimeout(go, 0); });
  let dirty = false; // l-canvas t-kebber / t-sgher = khawi: khass y-t-rsem f nefs l-frame
  /** L-7issab mechtarek d l-app: l-background w les cartes kay-khelliw l-we9t l had l-mechhed, w l-menu kay-goul l-fps dyalo (pace.ts) */
  const tell = createPace({ name: o.memoKey.includes("dounya") ? "salat" : "nawafil", rank: 2, gl: null });
  const world = o.world.make({ renderer, calm, big: o.big, phone: coarse, wake, emit: (n, v) => o.onEvent(n, v), small: weak || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2 });
  const hand: Hand = { dx: 0, pull: 0, down: false, lookX: 0, lookY: 0, x: 0, y: 0 }, native = window.devicePixelRatio || 1;
  /** Di99a l-3adiya (2x f tilifoun, 1.75x f PC) w l-kamla: pixel b pixel d l-écran, 7ta l 4K. Écran d PC 3adi (1x): kan-resmou 1.5x w kan-seghrou, bach l-khtout y-koun-ou rta9 */
  const cut = (w: number, h: number, most: number, px: number) => Math.max(Math.min(1, native), Math.min(most, Math.sqrt((px * thrift()) / Math.max(1, w * h))));
  const usual = (w: number, h: number) => cut(w, h, Math.min(native, coarse ? 2 : 1.75), o.big ? 3.4e6 : 1.75e6), whole = (w: number, h: number) => cut(w, h, Math.min(3, coarse ? native : Math.max(native, Math.min(1.75, native * 1.5))), coarse ? 4.2e6 : 8.4e6);
  // ---- Ch7al kat-takhod tsswira f had l-jihaz: ms = fix + mega * k (k: ms l kol megapixel). Kay-t-7fed l l-merra j-jaya
  type Cost = { fix: number; k: number }; const memo = `${o.memoKey}.ms`; let cost: Cost | null = null; try { const c = JSON.parse(localStorage.getItem(memo) ?? "null") as Cost | null; if (c && c.fix >= 0 && c.k > 0) cost = c; } catch { /* bla stockage */ }
  const keep = (c: Cost) => { cost = { fix: +c.fix.toFixed(2), k: +c.k.toFixed(3) }; try { localStorage.setItem(memo, JSON.stringify(cost)); } catch { /* bla stockage */ } };
  const guess = (n: number) => (cost ? cost.fix + cost.k * world.mega(n) : 0), LAST = LADDER.length - 1;
  /** L-iqa3: kan-resmou kol 1, 2, 3.. frames d l-écran, b l-9yas. vs = ms bin jouj frames d l-écran (kay-t-3ellem mn rAF: 16.7, 11.1, 8.3) */
  let level = 0, vs = 16.7, missed = 0; const gaps: number[] = [], hear = (ms: number) => { if (ms < 4 || ms > 60) return; gaps.push(ms); if (gaps.length < 24) return; gaps.sort((a, b) => a - b); vs = clamp(gaps[4], 6.5, 34); gaps.length = 0; }, every = (ms: number) => clamp(Math.ceil((ms * 1.04 - 0.8) / vs), isSaver() ? Math.max(1, Math.round(33 / vs)) : 1, Math.max(1, Math.round(50 / vs)));
  /** 7araka: kol l-pixels, kol t-tfassel; ila daraja 1 kat-rebbe7 frames (matalan 30 -> 60), hiya. Ghir jihaz ta7t 30 fps kay-khfef (bla ma y-mess l-pixels), w ghir li ta7t 20 fps b hadchi kollo kay-hbet l 2x */
  const plan = () => { if (!cost) return weak ? 2 : 0; if (every(guess(1)) < every(guess(0)) && guess(1) < 34) return 1; if (guess(0) < 34) return 0; for (let n = 1; n < LAST; n++) if (guess(n) < 50) return n; return LAST; };
  /** Jihaz li ma y-9der-ch y-3awd t-tsswira l-kamla f kol frame: f s-scroll kan-jemdou-ha */
  let holds = false; const holder = () => (holds = !cost || weak || guess(-1) > (holds ? 13 : 16)), want = () => (holder() ? plan() : 0), rolling = (now: number) => now - scrolled < 160;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  /** Mn bdyt r-rasm 7ta l-GPU kay-sali (ms). 0: ma 3refna-ch */
  const timed = (draw: () => void) => new Promise<number>((go) => {
    const t0 = performance.now(); draw(); const s = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return go(0); gl.flush();
    const look = () => { if (gone || lost) return go(0); const d = performance.now() - t0; if (gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(s); go(d); } else if (d > 1200) { gl.deleteSync(s); go(document.hidden ? 0 : d); } else setTimeout(look, 2); }; setTimeout(look, 1);
  });
  const aim = () => { level = want(); if (world.quality(level)) dirty = true; };
  // ---- Wa9fa: `resting`. live = l-jihaz 9ader y-3awd kolchi b di99a l-kamla; sinon tsswira wa7da + film.ripple
  let resting = false, quiet = 0, past = 0, full = false, busyGpu = false, count = 0, nth = 0, seenLow = 1e9;
  const live_ = () => !!cost && !weak && guess(-1) < 30, settle = (on_: boolean) => { if (resting === on_) return; resting = on_; quiet = 0; missed = 99; full = false; if (!on_) { if (want() !== level) aim(); acc = 0; } if (world.rest(on_)) dirty = true; };
  /** 9yas wa7ed f nefs l-we9t; mn kol 3 kan-akhdou s-sghir (l-kbir = l-page kant khddama f chi 7aja khra). L-jihaz skhoun wla berred -> `cost` kay-tbe3 b chwiya */
  const gauge = (draw: () => void) => {
    if (busyGpu || loading || (live_() && nth++ % 8)) { draw(); return; } busyGpu = true; const at = resting ? -1 : level, was = el.width;
    void timed(draw).then((ms) => { busyGpu = false; if (!ms || at !== (resting ? -1 : level) || was !== el.width) return; seenLow = Math.min(seenLow, ms); if (++count < 3 || !cost) return; const by = seenLow / Math.max(1, guess(at)); count = 0; seenLow = 1e9; if (Math.abs(by - 1) > 0.15) { const m = mix(1, clamp(by, 0.25, 4), 0.5); keep({ fix: cost.fix * m, k: cost.k * m }); } });
  };

  const place = () => o.world.where(on ?? "hero", data);
  const seen = (x: Win) => { const y = window.scrollY, a = Math.max(x.top, y), b = Math.min(x.top + x.tall, y + window.innerHeight); return Math.max(0, b - a); };
  const measure = (force = false) => {
    let was = force; wins.forEach((x) => { const r = x.clip.getBoundingClientRect(), w = x.el.clientWidth, h = x.el.clientHeight, pad = x.inset(); x.top = r.top + window.scrollY; if (w !== x.w || h !== x.h || Math.abs(r.height - x.tall) > 0.5 || (["top", "bottom", "left", "right"] as const).some((k) => Math.abs(pad[k] - x.pad[k]) > 0.5)) { was = true; x.ready = false; } x.tall = r.height; x.w = w; x.h = h; x.pad = pad; });
    choose(); if (was) { fit(); wake(0.6); } // l-page tewlat wla l-bar d Safari t-khebbat: walou tbeddel hna
  };
  /** Jihaz d3if: l-camera ma kat-tbe3-ch s-scroll (t-tsswira wa9fa) */
  let roll = -1; const scroll_ = (v: number) => clamp(v) * Math.max(0, roll);
  const view = (x: Win) => ({ w: x.w, h: x.h, ...x.pad, scroll: on === "hero" ? scroll_((window.scrollY - x.top) / Math.max(1, x.tall * 0.9)) : scroll_((window.scrollY - x.top + 60) / Math.max(1, x.h)), low: Math.max(0, x.h - x.tall) });
  const sized = (x: Win) => world.size(view(x), usual(x.w, x.h), whole(x.w, x.h), native);
  const fit = () => { const x = on && wins.get(on); if (!x || !built || dozing || !x.w || !x.h) return; if (sized(x) && live) { paint(0.001); full = false; } };
  const paint = (dt: number) => {
    const x = on && wins.get(on); if (!x) return; t += dt; roll = roll < 0 ? (holds ? 0 : 1) : damp(roll, holds ? 0 : 1, 2.5, dt); hand.lookX = damp(hand.lookX, coarse ? tilt.x : lx, 3.2, dt); hand.lookY = damp(hand.lookY, coarse ? tilt.y : ly, 3.2, dt);
    world.look(view(x)); if (world.frame(dt, t, hand)) wake(0.25); hand.dx = 0; world.draw(o.world.skirt(on!, data)); tell.size(el.width / Math.max(1, x.w)); tell.note(guess(resting ? -1 : level));
  };
  /** Akher tsswira kat-t-nsekh f l-poster (pixel b pixel): hiya li kat-ban mli l-canvas f chrjem akhor */
  const snap = (x: Win) => { const p = x.poster; p.width = el.width; p.height = el.height; p.getContext("2d")?.drawImage(el, 0, 0); x.ready = true; };
  /** L-canvas khddam fo9 had l-poster: n-khwiw-h (12 MB f tilifoun) */
  const empty = (x: Win) => { x.poster.width = x.poster.height = 1; x.ready = false; };
  /** L-mechhed b3id 3la ch-chacha: tsswirto kat-b9a f l-poster, w la mémoire d r-rasm kat-t-redd. Mli y-9erreb kay-fi9 */
  let dozing = false, nap = 0; const doze = () => { const x = on && wins.get(on); if (gone || lost || !live || dozing || !x || !x.w || !x.h || !away()) return; if (!(holds && resting && full && !dirty && world.ripple(t))) paint(0.001); snap(x); el.style.visibility = "hidden"; dozing = true; world.doze(); };
  const away = () => { const y = window.scrollY; return [...wins.values()].every((x) => x.top > y + window.innerHeight + 500 || x.top + x.tall < y - 500); };
  const rouse = () => { const x = on && wins.get(on); if (!dozing || !x) return; dozing = false; if (x.w && x.h) { sized(x); dirty = false; full = holds; paint(0.001); } el.style.visibility = ""; empty(x); };
  const still_: Hand = { dx: 0, pull: 0, down: false, lookX: 0, lookY: 0, x: 0, y: 0 };
  /** Naqza l chrjem `on`, bla 7araka: l-camera, l-we9t w l-iftita7 kolchi wasel l blasto 9bel ma n-resmou */
  const jump = (n: number) => { const x = wins.get(on!)!; sized(x); world.look(view(x)); world.go(place(), true); for (let i = 0; i < n; i++) world.frame(0.1, t, still_); awake = 0; };
  const move = (to: WindowName) => {
    const x = wins.get(to)!, was = on && wins.get(on), slept = dozing; dozing = false; el.style.visibility = ""; if (was && live && was.w && !slept) { if (!(holds && resting && full && !dirty && world.ripple(t))) paint(0.001); snap(was); }
    on = to; hand.down = false; hand.dx = hand.pull = 0; x.el.append(el); if (!built || !x.w) return; if (live && holds) { jump(40); dirty = false; full = true; paint(0.001); empty(x); return; } sized(x); world.go(place(), true); if (live) { paint(0.016); empty(x); wake(1.5); }
  };
  /** Chrjem li mazal ma t-ftech: kan-resmou-h mn 9bel f l-poster (l-page wa9fa), bach mli y-dkhel b s-scroll y-koun wajed w wade7 */
  const prime = () => { for (const [k, x] of wins) if (k !== on && !x.ready && x.w && x.h) { const was = on!; on = k; jump(40); paint(0.001); snap(x); on = was; jump(6); paint(0.001); full = true; dirty = false; return; } };
  /** S-scroll 9ta3 chi 7araka (l-iftita7, tayaran) f jihaz d3if: ma n-kmmlou-ha-ch b di99a n9assa, kan-douzou l l-akher b "fondu" bin jouj tsawer kamlin */
  let short = false; const dissolve = () => { short = false; const x = wins.get(on!)!; if (!world.ripple(t)) paint(0.001); snap(x); jump(40); paint(0.001); full = true; dirty = false; el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: "ease-in-out" }); setTimeout(() => { if (!gone && wins.get(on!) === x && live && !dozing) empty(x); }, 700); };
  /** late: chrjem akhor bda kay-ban f west s-scroll, w l-poster dyalo wajed */
  let late = false; const choose = () => { let best: WindowName | null = null, most = 0; wins.forEach((x, k) => { const s = seen(x) * (k === on ? 1.12 : 1); if (s > most) { most = s; best = k; } }); late = false; if (best && best !== on) { if (on && live && holds && rolling(performance.now()) && wins.get(best)!.ready) late = true; else move(best); } const show = most > 0; clearTimeout(nap); if (live) { if (!show && !dozing) nap = window.setTimeout(doze, 1200); else if (dozing && !holds && !away()) rouse(); } if (show !== visible) { visible = show; sync(); } };
  let visible = false;
  /** Tilifoun kay-t-mayel f l-yed: l-camera kat-tbe3-ha, khass-ha 7araka smooth */
  const leaning = () => coarse && tilt.on && Math.abs(tilt.x - hand.lookX) > 0.06;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick); tell.tick(now); if (tell.hush) return; hear(now - past); const gap = Math.min(0.1, (now - past) / 1000); past = now; const pan = rolling(now), moving = awake > 0 || (hand.down && (!coarse || pulled)) || pan, peek = coarse ? leaning() : now - looks < 500;
    if (dozing) { if (pan && holds) return; if (late) choose(); rouse(); acc = 0; return; }
    if (pan && holds) { acc = 0; if (!resting) { short = awake > 0; settle(true); } if (!full || dirty) { full = true; dirty = false; paint(0.001); } return; } // tsswira wa7da kamla, w l-page kat-zle9
    if (late) { short = false; choose(); return; }
    if (short && resting && holds) { dissolve(); return; }
    if (resting) {
      acc += gap; const free = live_(); if (moving || (peek && free && level === 0)) { const dt = Math.max(0.001, Math.min(acc, 0.1)); settle(false); paint(dt); dirty = false; acc = 0; return; }
      if (holds && !loading && full && !dirty && !moving && !busyGpu && now - scrolled > 700) prime();
      if (!dirty && ++missed < every(free || !full ? guess(-1) : guess(-1) * 0.15)) return; missed = 0; const dt = Math.max(0.001, Math.min(acc, 0.1)); acc = 0;
      if (free || !full || dirty) { dirty = false; full = true; gauge(() => paint(dt)); } else { t += dt; if (!world.ripple(t)) full = false; else tell.note(guess(-1) * 0.15); }
      return;
    }
    acc += gap; if (!dirty && ++missed < every(guess(level))) return; missed = 0; awake -= acc; quiet = moving || (peek && level === 0) ? 0 : quiet + acc; const dt = Math.max(0.001, Math.min(acc, 0.1)); acc = 0; dirty = false;
    if (quiet > 0.18) { settle(true); acc = dt; dirty = true; return tickNow(now); } gauge(() => paint(dt));
  };
  const tickNow = (now: number) => { cancelAnimationFrame(raf); past = now; tick(now); };
  const sync = () => { cancelAnimationFrame(raf); raf = 0; if (gone || lost || !live || !visible || document.hidden || isNourHeld()) return; acc = 0; missed = 99; gaps.length = 0; past = performance.now(); full = false; raf = requestAnimationFrame(tick); };

  const onScroll = () => { scrolled = performance.now(); choose(); }, onLook = (e: PointerEvent) => { if (e.pointerType === "touch") return; const n = performance.now(); if (n - looks < 24) return; looks = n; lx = (e.clientX / window.innerWidth) * 2 - 1; ly = 1 - (e.clientY / window.innerHeight) * 2; };
  window.addEventListener("scroll", onScroll, { passive: true }); if (!coarse) window.addEventListener("pointermove", onLook, { passive: true }); document.addEventListener("visibilitychange", sync); const off = onNourStill(sync);
  const ro = new ResizeObserver(() => measure()); ro.observe(document.body); const onSize = () => measure(); window.addEventListener("resize", onSize);
  const onLost = (e: Event) => { e.preventDefault(); lost = true; sync(); }, onBack = () => { lost = false; world.again(); wake(1); sync(); }; el.addEventListener("webglcontextlost", onLost); el.addEventListener("webglcontextrestored", onBack);

  /** Jerr (dawra) w lamsa f kol chrjem. Tilifoun: s-scroll 3adi (touch-action: pan-y); s-sba3 li ghadi l t7t ma kay-fiye9 walou (`pulled` = jerr b sa7) */
  let pulled = false;
  const listen = (name: WindowName, box: HTMLElement) => {
    let from = { x: 0, y: 0, t: 0 }, last = 0, rect: DOMRect | null = null, hovered = 0; const at = (e: PointerEvent): [number, number] => { rect ??= box.getBoundingClientRect(); return [((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2]; };
    const down = (e: PointerEvent) => { if (on !== name || (e.target as HTMLElement).closest("button, a, [data-over]")) return; rect = null; [hand.x, hand.y] = at(e); hand.down = true; hand.pull = 0; pulled = false; last = e.clientX; from = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (!coarse) wake(1.2); };
    const drag = (e: PointerEvent) => { if (on !== name) return; if (hand.down) { const d = e.clientX - last; last = e.clientX; hand.dx += d; hand.pull += d; if (!pulled) pulled = Math.abs(hand.pull) > 4 && Math.abs(e.clientX - from.x) > Math.abs(e.clientY - from.y); if (pulled) wake(1.2); if (e.pointerType === "mouse" && Math.abs(hand.pull) > 6 && !box.hasPointerCapture(e.pointerId)) box.setPointerCapture(e.pointerId); } else if (e.pointerType === "mouse" && e.timeStamp - hovered > 60) { hovered = e.timeStamp; rect = null; box.style.cursor = (e.target as HTMLElement).closest("button, a") ? "" : world.pick(...at(e), false) ? "pointer" : ""; } };
    const up = (e: PointerEvent) => { if (!hand.down) return; hand.down = false; hand.pull = 0; if (!pulled) hand.dx = 0; if (on === name && e.type === "pointerup" && e.timeStamp - from.t < 600 && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 9) { rect = null; const hit = world.pick(...at(e), true); if (hit) o.onEvent(`tap:${hit[0]}`, hit[1]); } if (pulled || !holds) wake(1.5); };
    const list: [string, (e: PointerEvent) => void][] = [["pointerdown", down], ["pointermove", drag], ["pointerup", up], ["pointercancel", up], ["pointerleave", (e) => { if (e.pointerType !== "mouse" || !box.hasPointerCapture(e.pointerId)) up(e); }]]; list.forEach(([k, f]) => box.addEventListener(k, f as EventListener, { passive: true })); return () => list.forEach(([k, f]) => box.removeEventListener(k, f as EventListener));
  };
  /** Awwel ziyara (l-page mazal ma banet): kobr l-kamel w kobr sgher, bach n-3erfou t-temen d kol megapixel */
  const learn = async () => {
    if (cost) return; const best = async (n: number, times: number) => { world.quality(Math.max(0, n)); world.rest(n < 0); let low = 1e9; for (let i = 0; i < times && !gone; i++) { const ms = await timed(() => paint(0.001)); if (!ms) return 0; low = Math.min(low, ms); } return low; };
    await best(LAST, 1); let small = await best(LAST, 2); if (small && small < 40) small = Math.min(small, (await best(LAST, 4)) || small); const big = small > 90 ? 0 : await best(-1, small < 20 ? 3 : 2), a = world.mega(LAST), b = world.mega(-1); world.rest(false); if (!small) return; const k = big > small && b > a * 1.3 ? (big - small) / (b - a) : (small * 0.7) / a; keep({ fix: Math.max(0, small - k * a), k });
  };
  const start = async () => {
    await world.build(data, rest); if (gone) return; built = true; measure(true); if (on) world.go(place(), true); await renderer.compileAsync(world.scene, world.cam).catch(() => undefined); if (gone) return; if (on) await learn(); if (gone) return; aim(); live = true; if (on) paint(0.016); o.onReady(); sync();
    // Li b9a: mli l-page mrta7a
    await new Promise((go) => setTimeout(go, 2200)); if (gone) return; const idle = () => new Promise<void>((go) => { const f = () => { if (gone) return go(); if (performance.now() - scrolled < 400 || hand.down) { setTimeout(f, 200); return; } if ("requestIdleCallback" in window) window.requestIdleCallback(() => go(), { timeout: 1500 }); else setTimeout(go, 60); }; f(); }); await world.later(idle, () => gone); loading = false; if (!gone) void renderer.compileAsync(world.scene, world.cam).catch(() => undefined);
  };
  void start().catch(() => undefined);
  return {
    set: (d) => { const was = place(); data = d; if (!built) return; world.set(d); if (place() !== was) world.go(place(), false); wake(1); },
    attach: (name, box, clip, inset) => {
      const poster = document.createElement("canvas"); poster.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"; poster.setAttribute("aria-hidden", "true"); poster.width = poster.height = 1; box.append(poster); const x: Win = { el: box, clip, inset, poster, top: 0, w: 0, h: 0, tall: 0, pad: { top: 0, bottom: 0, left: 0, right: 0 }, ready: false, off: listen(name, box) }; wins.set(name, x); ro.observe(clip); measure();
      return () => { x.off(); ro.unobserve(clip); poster.remove(); if (wins.get(name) === x) wins.delete(name); if (on === name) { on = null; if (el.parentElement === box) el.remove(); if (!gone) choose(); } };
    },
    measure: () => measure(), dispose: () => {
      gone = true; tell.end(); clearTimeout(nap); cancelAnimationFrame(raf); off(); ro.disconnect(); window.removeEventListener("resize", onSize); window.removeEventListener("scroll", onScroll); window.removeEventListener("pointermove", onLook); document.removeEventListener("visibilitychange", sync); el.removeEventListener("webglcontextlost", onLost); el.removeEventListener("webglcontextrestored", onBack);
      [...wins.values()].forEach((x) => { x.off(); x.poster.remove(); }); wins.clear(); world.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove();
    },
  };
};
