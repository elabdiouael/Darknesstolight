"use client";
// Zwaq li kay-dour dayma (fwanis, chrayet, 7wachi): kol animation CSS khddama = 7sab d style f kol frame, 7ta barra l-écran (tilifoun d3if: ~9 ms).
//  - useNap: kol 9ism barra l-écran -> l-animations dyalo wa9fin (data-asleep), w kay-kemmlo mn blassthom mli y-ban
//  - watchRolling: f west s-scroll (tilifoun) z-zwaq d l-qaleb kay-tsenna (html[data-rolling]) -> l-frame kaml l s-scroll
import { useEffect, useRef } from "react";

export const useNap = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  useEffect(() => {
    const kids = [...(ref.current?.children ?? [])].filter((e) => getComputedStyle(e).display !== "contents");
    const io = new IntersectionObserver((list) => list.forEach((e) => e.target.toggleAttribute("data-asleep", !e.isIntersecting)), { rootMargin: "80px" });
    kids.forEach((e) => io.observe(e));
    return () => { io.disconnect(); kids.forEach((e) => e.removeAttribute("data-asleep")); };
  }, []);
  return ref;
};

export const watchRolling = () => {
  if (!window.matchMedia("(pointer: coarse)").matches) return () => {};
  const html = document.documentElement;
  let timer = 0, on = false;
  const rest = () => { on = false; html.removeAttribute("data-rolling"); };
  const roll = () => { if (!on) { on = true; html.setAttribute("data-rolling", ""); } clearTimeout(timer); timer = window.setTimeout(rest, 180); };
  window.addEventListener("scroll", roll, { passive: true });
  return () => { window.removeEventListener("scroll", roll); clearTimeout(timer); rest(); };
};
