// "Qorb": l-7wayej li 9rab mn s-sba3 (wla l-curseur) kay-7essou bih. Kay-kteb --near (0 -> 1) 3la kol weld,
// w l-CSS kay-9rrer: kay-tla3, kay-kber, kay-dwi... Zelle9 sba3k = mouja kat-tbe3ek. Bla re-render.
import { RefObject, useEffect } from "react";
import { haptic } from "./haptics";

/** `onBest`: l-weld li 9rab ktar (null mli s-sba3 kay-khrouj) */
export const useNear = (ref: RefObject<HTMLElement | null>, selector: string, radius = 90, onBest?: (el: HTMLElement | null) => void) => {
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let spots: { el: HTMLElement; x: number; y: number }[] = [];
    let lit: HTMLElement[] = [], raf = 0, px = 0, py = 0, best: HTMLElement | null = null;
    // Coordonnées dyal l-page: t-t9ra merra f d-dkhla, w s-scroll ma kay-khserhach
    const measure = () => {
      spots = [...box.querySelectorAll<HTMLElement>(selector)].map((el) => {
        const r = el.getBoundingClientRect();
        return { el, x: r.left + r.width / 2 + window.scrollX, y: r.top + r.height / 2 + window.scrollY };
      });
    };
    const paint = () => {
      raf = 0;
      const next: HTMLElement[] = [];
      let top = 0, who: HTMLElement | null = null;
      for (const s of spots) {
        const n = 1 - Math.hypot(s.x - px, s.y - py) / radius;
        if (n <= 0) continue;
        s.el.style.setProperty("--near", n.toFixed(2));
        next.push(s.el);
        if (n > top) { top = n; who = s.el; }
      }
      lit.forEach((el) => { if (!next.includes(el)) el.style.removeProperty("--near"); });
      lit = next;
      if (who !== best) { if (best && who) haptic("tick"); best = who; onBest?.(who); }
    };
    const track = (e: PointerEvent) => { px = e.clientX + window.scrollX; py = e.clientY + window.scrollY; if (!raf) raf = requestAnimationFrame(paint); };
    const start = (e: PointerEvent) => { measure(); track(e); };
    const move = (e: PointerEvent) => { if (spots.length) track(e); };
    const end = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; spots = [];
      if (best) onBest?.(null);
      best = null;
      lit.forEach((el) => el.style.removeProperty("--near"));
      lit = [];
    };
    box.addEventListener("pointerenter", start);
    box.addEventListener("pointerdown", start);
    box.addEventListener("pointermove", move, { passive: true });
    box.addEventListener("pointerleave", end);
    box.addEventListener("pointercancel", end);
    return () => {
      end();
      box.removeEventListener("pointerenter", start);
      box.removeEventListener("pointerdown", start);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", end);
      box.removeEventListener("pointercancel", end);
    };
  }, [ref, selector, radius, onBest]);
};
