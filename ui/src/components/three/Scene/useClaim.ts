"use client";

// Mli had l-3onsor f l-écran, l-bsat "Made by" kay-3tih l-blassa
import { RefObject, useEffect } from "react";
import { claimRug } from "@/lib/useRug";

export const useClaim = (ref: RefObject<HTMLElement | null>, foot = "-30%") => {
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let on = false; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting !== on) { on = e.isIntersecting; claimRug(on ? 1 : -1); } }, { rootMargin: `0px 0px ${foot} 0px` });
    io.observe(el); return () => { io.disconnect(); if (on) claimRug(-1); };
  }, [ref, foot]);
};
