"use client";

// L-bsat "Made by" (fixed, l-ta7t) ma kay-ghattich l-ktaba: mli chi 3onsor m3ellem b had l-hook kay-wsel l blassto,
// PC: l-bsat kay-t-twa l l-jenb (data-roll) — tilifoun: kay-ghber chwiya (data-veil). Kay-rje3 bo7do mn ba3d.
import { RefObject, useEffect } from "react";

let claims = 0;
/** +1 / -1: chi 7aja 7tajat (wla sallat) l-blassa dyal l-bsat */
export const claimRug = (d: 1 | -1) => apply(d);
/** L-bsat t-rekkeb mor l-page (Suspense): kay-9ra wach chi 7aja deja 7tajat blassto */
export const syncRug = () => apply(0);
const apply = (d: number) => {
  claims = Math.max(0, claims + d);
  const el = document.querySelector("[data-flying-banner]"), phone = window.innerWidth <= 900;
  el?.toggleAttribute("data-veil", claims > 0 && phone);
  el?.toggleAttribute("data-roll", claims > 0 && !phone);
};

export const useRug = (ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let io: IntersectionObserver | undefined, mine = false;
    const claim = (on: boolean) => { if (on !== mine) { mine = on; apply(on ? 1 : -1); } };
    const watch = () => {
      io?.disconnect();
      const [foot, tall] = window.innerWidth <= 900 ? [76, 44] : [20, 64];
      io = new IntersectionObserver(([e]) => claim(e.isIntersecting), { rootMargin: `-${Math.max(0, window.innerHeight - foot - tall)}px 0px -${foot}px 0px` });
      io.observe(el);
    };
    watch();
    window.addEventListener("resize", watch);
    return () => { io?.disconnect(); window.removeEventListener("resize", watch); claim(false); };
  }, [ref]);
};
