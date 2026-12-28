"use client";

// Saf7a kamla d l-ktaba: l-bsat "Made by" (useRug.ts) kay-t-twa mli chi wa7ed mn had l-9et3at (selector) kay-wsel l blassto. IntersectionObserver wa7ed l-kolchi.
// L-contenu kay-t-beddel (tabs): kay-t-9ra mn jdid mli toul d l-page kay-t-beddel.
import { RefObject, useEffect } from "react";
import { claimRug } from "./useRug";

export const useRugIn = (root: RefObject<HTMLElement | null>, selector: string) => {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let io: IntersectionObserver | undefined, mine = false, wide = 0; const under = new Set<Element>(), watched = new Set<Element>();
    const claim = () => { const on = under.size > 0; if (on !== mine) { mine = on; claimRug(on ? 1 : -1); } };
    const scan = () => {
      const w = window.innerWidth * 1e4 + window.innerHeight;
      if (w !== wide || !io) {
        wide = w; io?.disconnect(); watched.clear(); under.clear(); const [foot, tall] = window.innerWidth <= 900 ? [76, 44] : [20, 64];
        io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) under.add(e.target); else under.delete(e.target); }); claim(); }, { rootMargin: `-${Math.max(0, window.innerHeight - foot - tall)}px 0px -${foot}px 0px` });
      }
      watched.forEach((e) => { if (!e.isConnected) { io!.unobserve(e); watched.delete(e); under.delete(e); } });
      el.querySelectorAll(selector).forEach((e) => { if (!watched.has(e)) { watched.add(e); io!.observe(e); } }); claim();
    };
    const ro = new ResizeObserver(scan); ro.observe(el); window.addEventListener("resize", scan);
    return () => { ro.disconnect(); io?.disconnect(); window.removeEventListener("resize", scan); if (mine) claimRug(-1); };
  }, [root, selector]);
};
