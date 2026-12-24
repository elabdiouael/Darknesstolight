"use client";

import { startWind } from "@/lib/motion/wind";
import { isNourHeld, onNourStill } from "@/lib/three/nourMood";

// Nour Reveal — système wa7ed dyal l-"fade-in" f ga3 l-pages (PC + tilifoun), kay-3awwed:
//  - les reveals mrboutin b scroll (animation-timeline: view(): kay-kallfou style f kol frame, w m9to3in f tilifoun / iOS)
//  - w les whileInView dyal framer-motion (kol wa7ed b IntersectionObserver dyalo + animation JS).
// Kifach khddam:
//  - IntersectionObserver + CSS keyframes (opacity + transform = compositor) -> 0 JS f kol frame dyal scroll.
//  - F navigation: ma kan-khbbiw 7ta 3onsor kayban daba, ghir li ta7t l-écran -> bla flash f iOS,
//    w l-page ma "kat-ghberch w t-rje3" (l-page kamla 3endha dkhla dyalha: pageIn).
//  - Contenu jdid f nefs l-page (filtre, catégorie, data li wselat mn ba3d): li f l-écran kay-dkhol b fade.
//  - Cascade sghira ghir bin l-3anasir li dkhlou m3a ba3d (max 5 drajat), b tartib l-9raya (RTL: mn l-imin).
//  - Off: prefers-reduced-motion w data-perf="low" (CSS + JS).
// Candidates: [data-reveal] (explicite), .fx-card, h2, [data-stagger] > *, w [data-flow] > * ghir ila ma fihch candidates sghar.
//   data-reveal="soft"  : dkhla khfifa (listes twal: ayat, adhkar)
//   data-reveal="side"  : mn l-jenb (listes dyal stour)
//   data-reveal="group" : l-wlad dyalo kay-dkhlou b cascade (grilles sghar: juz2, badges...)
//   data-reveal-off     : ma t-animi 7ta 7aja f had l-far3
// "L-7etta" (tilifoun): kifach l-carte kat-t7ett f blasstha, wa7da mor wa7da (keyframes f motion.css):
//   data-land="deal | hinge | door | drop | swing | spin | bead | hop" : l-3onsor b nefso
//   data-lands="..."                                       : l-wlad dyalo (cartes, stour)
//   data-land-from="start | end"                           : mn ina jiha (sinon merra mn hna merra mn hna)
//   .fx-rail                                               : l-carrousel kay-t-ferre9 b7al wra9 l-carta
//   Mn ba3d ma t7ettou: "rri7" (motion/wind.ts) = kay-milou w kay-t-tewaw m3a s-scroll. data-no-wind: l-wlad ma kay-t-hezzouch.
//   data-beat="28"                                         : ch7al ms bin wa7da w li mouraha (3anasir sghar bezzaf)
//   data-reveal="roll"                                     : 7zam / sebniya kat-t-frech mn jihet l-9raya

const FINE = "[data-reveal], .fx-card, main h2, [data-stagger] > *, [data-land], [data-lands] > *";
const ALL = `${FINE}, [data-flow] > *`;
const MAX_STEPS = 5;
/** Ba3d navigation: had l-modda (ms) kolchi "dkhla dyal l-page" (pageIn), machi contenu jdid */
const NAV_QUIET = 700;
/** Tilifoun: bin 7etta w li mouraha (ms), 7ta bin jouj "batchat" -> i9a3 wa7ed m3a s-scroll */
const BEAT = 85, MAX_WAIT = 620;
const WINDY = ".fx-card, [data-stagger] > *, [data-land], [data-lands] > *, [data-reveal=side]";

type Item = { el: HTMLElement; r: DOMRect };
export type RevealEngine = { stop: () => void; nav: () => void };

export const startReveal = (root: HTMLElement): RevealEngine => {
  const html = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const STEP = 70;
  const off = () => reduce.matches || html.dataset.perf === "low" || html.hasAttribute("data-calm-cards");
  const wind = coarse ? startWind() : null;
  const blow = (el: HTMLElement) => { if (wind && !off() && el.matches(WINDY) && !el.parentElement?.closest(`${WINDY}, [data-no-wind]`)) wind.add(el); };
  let beat = 0, turn = 0;
  const seen = new WeakSet<Element>();
  const timers = new Map<Element, number>();
  let navAt = performance.now();

  const isRail = (el: Element) => el.classList.contains("fx-rail");
  /** L-wlad kay-t-animaw wa7ed mor wa7ed, machi l-container */
  const kidsOf = (el: HTMLElement) => el.dataset.reveal === "group" || isRail(el);
  const landOf = (el: HTMLElement) => (!coarse || el.dataset.reveal ? "" : isRail(el) ? "rail" : el.dataset.land ?? el.parentElement?.dataset.lands ?? "");

  /** -1 = jaya men l-iser, 1 = men l-imin. data-land-from="start | end" ila l-jiha mhemma, sinon merra merra */
  const sideOf = (el: HTMLElement, rtl: boolean) => { const f = el.dataset.landFrom; return f ? ((f === "end") !== rtl ? 1 : -1) : turn++ % 2 ? 1 : -1; };

  const finish = (el: HTMLElement) => {
    const t = timers.get(el);
    if (t) { clearTimeout(t); timers.delete(el); }
    if (el.dataset.rv !== "in") return;
    delete el.dataset.rv;
    delete el.dataset.ld;
    el.style.removeProperty("--rv-d");
    el.style.removeProperty("--ld-s");
    if (isRail(el)) wind?.rail(el); else blow(el);
    if (kidsOf(el)) for (const k of Array.from(el.children) as HTMLElement[]) k.style.removeProperty("--rv-i");
  };

  /** Kay-tla9 l-animation dyal batch (tartib l-9raya + cascade) */
  const play = (items: Item[]) => {
    if (!items.length) return;
    const rtl = html.dir === "rtl";
    items.sort((a, b) => (Math.abs(a.r.top - b.r.top) > 12 ? a.r.top - b.r.top : rtl ? b.r.right - a.r.right : a.r.left - b.r.left));
    const t = performance.now();
    items.forEach(({ el }, i) => {
      let d = Math.min(i, MAX_STEPS) * STEP;
      if (coarse) { // Saff wa7ed: li dkhel daba kay-tsenna li 9bel menno, walakin 3emmro ma kay-t3ettel bezzaf
        d = Math.min(MAX_WAIT, Math.max(0, beat - t));
        beat = t + d + (Number(el.parentElement?.dataset.beat) || BEAT);
      }
      el.style.setProperty("--rv-d", `${Math.round(d)}ms`);
      const land = landOf(el);
      if (land) { el.dataset.ld = land; el.style.setProperty("--ld-s", String(sideOf(el, rtl))); }
      let span = land ? 1500 : 1000;
      if (kidsOf(el)) {
        const kids = Array.from(el.children) as HTMLElement[];
        kids.forEach((k, j) => k.style.setProperty("--rv-i", String(Math.min(j, 16))));
        span += Math.min(kids.length, 16) * (land ? 90 : 30);
      }
      el.dataset.rv = "in";
      // Filet: ila animationend ma jach (3onsor mkhbi, animation m9to3a) -> n-n9iw b l-wa9t
      timers.set(el, window.setTimeout(() => finish(el), d + span));
    });
  };

  const onIntersect = (entries: IntersectionObserverEntry[]) => {
    const items: Item[] = [];
    for (const e of entries) {
      const el = e.target as HTMLElement;
      if (!e.isIntersecting || el.dataset.rv !== "w") continue;
      io.unobserve(el);
      ioFull.unobserve(el);
      items.push({ el, r: e.boundingClientRect });
    }
    play(items);
  };
  // 1) kay-dkhol chwiya l l-écran (6%) -> l-7araka kat-ban; 2) filet: 3onsor sghir f 9a3 l-page (ma y-wselch l 6%) -> mli y-ban kaml
  const io = new IntersectionObserver(onIntersect, { rootMargin: `0px 0px -${coarse ? 13 : 6}% 0px` }); // tilifoun: fo9 d-dock
  const ioFull = new IntersectionObserver(onIntersect, { threshold: 0.98 });

  const onEnd = (e: AnimationEvent) => {
    const el = e.target as HTMLElement;
    if (!/^(rv|ld)/.test(e.animationName)) return;
    if (el.dataset?.rv === "in" && !kidsOf(el)) finish(el);
  };
  root.addEventListener("animationend", onEnd);

  const excluded = (el: HTMLElement) => {
    if (el.closest("[data-hero], [data-reveal-off]") || el.querySelector("[data-hero]")) return true;
    // Framer-motion kay-sayer had l-3onsor (style inline) -> ma n-t9atlouch m3ah
    if (el.style.opacity || el.style.transform) return true;
    // Dakhel carrousel horizontal (fx-rail f tilifoun): 3endo 7araka dyalo (coverflow) -> ma nmessouch
    const rail = el.closest(".fx-rail, .fx-rail2");
    if (rail && rail !== el && getComputedStyle(rail).overflowX !== "visible") return true;
    const cs = getComputedStyle(el);
    return cs.position === "fixed" || cs.position === "sticky" || cs.transform !== "none" || cs.display === "contents";
  };

  /** Chi jedd kay-tsenna wla kay-dkhol (kay-t-animi kamel) -> had l-3onsor kay-dkhol m3ah */
  const busyAncestor = (el: Element, pend: Set<Element>) => {
    for (let p = el.parentElement; p && p !== root; p = p.parentElement) if (pend.has(p) || p.hasAttribute("data-rv")) return true;
    return false;
  };

  // S-splash baqi msdoud f d-dkhla l-lowla: les cartes dyal l-écran kay-tsennaw morah, w kay-t7ettou mli kay-t-7ell
  let curtain = coarse;
  let behind: HTMLElement[] = [];
  const raise = () => {
    if (!curtain || isNourHeld()) return;
    curtain = false;
    beat = performance.now() + 260;
    for (const el of behind) if (el.dataset.rv === "w") { io.observe(el); ioFull.observe(el); }
    behind = [];
  };
  const offHold = onNourStill(raise);
  const firstFrame = requestAnimationFrame(raise);
  const failSafe = window.setTimeout(() => { for (const el of behind) finishNow(el); curtain = false; behind = []; }, 9000);
  const finishNow = (el: HTMLElement) => { delete el.dataset.rv; };

  const PICK = coarse ? `${ALL}, .fx-rail` : ALL;
  const scan = (base: Element, live: boolean) => {
    const list: HTMLElement[] = [];
    if (base !== root && base.matches(PICK)) list.push(base as HTMLElement);
    base.querySelectorAll<HTMLElement>(PICK).forEach((el) => list.push(el));
    if (!list.length) return;
    const vh = window.innerHeight;
    const disabled = off();
    // Qraya kamla 3ad l-kitaba (bla layout thrash)
    const pend = new Set<Element>();
    const hide: HTMLElement[] = [];
    const now: Item[] = [];
    for (const el of list) {
      if (seen.has(el) || !el.isConnected) continue;
      // [data-flow] > * : ghir ila ma fihch 3anasir sghar (cartes, 3anawin) -> hado kay-dkhlou bo7dhom
      if (!el.matches(FINE) && !isRail(el) && el.querySelector(PICK)) continue;
      seen.add(el);
      if (disabled || busyAncestor(el, pend) || excluded(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue; // ma m-rendrich
      if (r.top >= vh - 2) { hide.push(el); pend.add(el); } // ta7t l-écran: kay-tsenna
      // Contenu jdid f l-écran: daba. Tilifoun: 7ta f d-dkhla l l-page (microtask 9bel l-paint -> bla flash)
      // (l-9ism l-lowel dyal l-page kay-b9a: chi 7aja t-t9ra men l-frame l-lowla)
      else if ((live || (coarse && !el.matches("[data-flow] > :first-child"))) && r.bottom > 0) { if (curtain) { el.dataset.rv = "w"; behind.push(el); } else now.push({ el, r }); pend.add(el); }
      // sinon: kayban mn l-bdya (dkhla dyal l-page) -> ma nmessouh
    }
    for (const el of hide) {
      el.dataset.rv = "w";
      io.observe(el);
      ioFull.observe(el);
    }
    if (coarse && !live && now.length) beat = Math.max(beat, performance.now() + 170); // l-page kat-zle9 9bel
    play(now);
  };

  // Contenu li kay-tzad (navigation, data li jat mn l-API, filtres): MutationObserver = microtask, 9bel l-paint -> bla flash
  const mo = new MutationObserver((recs) => {
    const t = performance.now();
    // Page jdida (template tbeddel ta7t <main> directement) -> navigation
    for (const rec of recs) if (rec.target === root && rec.addedNodes.length) navAt = t;
    const live = t - navAt > NAV_QUIET;
    for (const rec of recs) {
      rec.removedNodes.forEach((n) => {
        if (n.nodeType !== 1) return;
        const el = n as HTMLElement;
        const gone = Array.from(el.querySelectorAll("[data-rv]"));
        if (el.dataset?.rv) gone.push(el);
        wind?.remove(el);
        gone.forEach((x) => { io.unobserve(x); ioFull.unobserve(x); const tm = timers.get(x); if (tm) { clearTimeout(tm); timers.delete(x); } });
      });
      rec.addedNodes.forEach((n) => { if (n.nodeType === 1 && (n as Element).isConnected) scan(n as Element, live); });
    }
  });
  mo.observe(root, { childList: true, subtree: true });
  scan(root, false);

  return {
    nav: () => { navAt = performance.now(); },
    stop: () => {
      mo.disconnect();
      io.disconnect();
      ioFull.disconnect();
      root.removeEventListener("animationend", onEnd);
      wind?.stop();
      offHold();
      cancelAnimationFrame(firstFrame);
      clearTimeout(failSafe);
      timers.forEach((tm) => clearTimeout(tm));
      timers.clear();
      root.querySelectorAll<HTMLElement>("[data-rv]").forEach((el) => { delete el.dataset.rv; el.style.removeProperty("--rv-d"); });
    },
  };
};
