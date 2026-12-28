"use client";

// 3onsor 3la 3erd l-page kamel, mn t7t l-bar: --up (3louw li fo9o) w --w (3erd l-page bla scrollbar)
import { RefObject, useLayoutEffect } from "react";

export const useBleed = (ref: RefObject<HTMLElement | null>) => {
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return; let up = 0;
    const run = () => { const y = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY + up)); if (y !== up) { up = y; el.style.setProperty("--up", `${y}px`); } el.style.setProperty("--w", `${document.documentElement.clientWidth}px`); };
    el.style.setProperty("--up", "0px"); run(); run();
    const ro = new ResizeObserver(run); ro.observe(document.documentElement); return () => ro.disconnect();
  }, [ref]);
};
