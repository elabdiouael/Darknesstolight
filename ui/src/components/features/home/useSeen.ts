"use client";

// true mli l-3onsor kay-dkhol l l-écran (merra wa7da): l-7araka dyal l-cartes kat-bda mli tchoufha, machi 9bel.
import { RefObject, useEffect, useState } from "react";

export const useSeen = (ref: RefObject<HTMLElement | null>, threshold = 0.35) => {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold]);
  return seen;
};
