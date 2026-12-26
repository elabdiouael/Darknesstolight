"use client";
// "Scrub": 7araka mrbouta b blasst s-scroll (machi b l-wa9t). Boucle wa7da l l-page kamla, w kat-khdem ghir mli s-scroll kay-t7errek:
// l-blassat m-9riyin merra (offsetTop), w kol 3onsor kay-7seb l-7ala dyalo w kay-kteb ghir transform / opacity.
import { useEffect, useRef } from "react";

export interface ScrubBox { /** ch7al t-scrolla mn mli l-fo9 dyal l-3onsor wsel l l-fo9 d l-écran */ y: number; h: number; vh: number; vw: number }
type Item = { el: HTMLElement; fn: (b: ScrubBox) => void; top: number; h: number; near: boolean };

const items = new Set<Item>();
let raf = 0, stale = true, vh = 0, vw = 0, ro: ResizeObserver | null = null;

const pageTop = (el: HTMLElement) => { let y = 0; for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop; return y; };
const run = () => {
  raf = 0;
  if (stale) {
    stale = false;
    // iOS: l-bar dyal Safari kat-t-khebba f s-scroll w innerHeight kay-tbeddel -> ma n-9efzouch 3la chi 120px
    if (vw !== window.innerWidth || Math.abs(vh - window.innerHeight) > 120) { vw = window.innerWidth; vh = window.innerHeight; }
    items.forEach((i) => { i.top = pageTop(i.el); i.h = i.el.offsetHeight; });
  }
  const sy = window.scrollY;
  items.forEach((i) => {
    const y = sy - i.top, near = y > -vh * 1.25 && y < i.h + vh * 0.25;
    if (near || i.near) i.fn({ y, h: i.h, vh, vw }); // merra wa7da mn ba3d ma yeb3ed -> l-7ala l-lekhra
    i.near = near;
  });
};
const ask = () => { if (!raf) raf = requestAnimationFrame(run); };
const remeasure = () => { stale = true; ask(); };

export const scrub = (el: HTMLElement, fn: (b: ScrubBox) => void) => {
  const item: Item = { el, fn, top: 0, h: 0, near: true };
  if (!items.size) {
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", remeasure);
    ro = new ResizeObserver(remeasure); ro.observe(document.body);
  }
  items.add(item); remeasure();
  return () => {
    items.delete(item);
    if (items.size) return;
    window.removeEventListener("scroll", ask); window.removeEventListener("resize", remeasure);
    ro?.disconnect(); ro = null; cancelAnimationFrame(raf); raf = 0; vh = vw = 0;
  };
};

/** `on` = false: 7tta style ma kay-t-kteb (reduced motion, niveau khfif...) */
export const useScrub = <T extends HTMLElement>(on: boolean, fn: (b: ScrubBox, el: T) => void) => {
  const ref = useRef<T>(null), last = useRef(fn);
  useEffect(() => { last.current = fn; });
  useEffect(() => { const el = ref.current; return on && el ? scrub(el, (b) => last.current(b, el)) : undefined; }, [on]);
  return ref;
};

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 0 -> 1 bin a w b, b bdya w nihaya rtebin */
export const smooth = (v: number, a: number, b: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
