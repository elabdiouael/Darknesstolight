"use client";

// Listener wa7ed l-app kamla — "moteur" dyal les cartes (.fx-card), bla state w bla re-render:
//   --px / --py   : blasst l-curseur (px) -> spotlight (souris) w dow dyal l-lamsa (téléphone)
//   --fx-x / --fx-y : mn -1 l 1 -> l-carte kat-mil f 3D m3a l-curseur, d-dell kay-t7errek, l-icônes kay-tel3ou (parallax)
//   --fx-amp      : ch7al kat-mil (degré) — les cartes sghar kay-milou bezzaf, les panels kbar ma kay-milouch
// Souris: l-mil kay-tbe3 l-curseur. Lamsa: l-carte kat-ghres l-jihet s-sba3 w kat-rje3 b spring (motion.css [data-touch]).
import { useEffect } from "react";
import { startNavMotion } from "@/lib/motion/nav";

const TILT_MAX_SIZE = 760; // fo9 had l-3ard l-carte ma kat-milch (n-nass kay-b9a wade7)

export const FxPointer = () => {
  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    let raf = 0;
    let ev: PointerEvent | null = null;
    let cur: HTMLElement | null = null;
    const cooling = new Map<HTMLElement, number>();

    const cardOf = (e: PointerEvent | null) => (e?.target as Element | null)?.closest?.<HTMLElement>(".fx-card") ?? null;
    const place = (el: HTMLElement, e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      el.style.setProperty("--px", `${x}px`);
      el.style.setProperty("--py", `${y}px`);
      return { r, x, y };
    };
    // Mli l-curseur kay-khrej: l-carte kat-rje3 l blasstha b chwiya, 3ad kan-7iydou l-7ala "hot"
    const release = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.setProperty("--fx-x", "0");
      el.style.setProperty("--fx-y", "0");
      cooling.set(el, window.setTimeout(() => { cooling.delete(el); el.removeAttribute("data-fx-hot"); }, 320));
    };
    const apply = () => {
      raf = 0;
      if (!ev) return;
      const el = cardOf(ev);
      if (el !== cur) {
        release(cur);
        cur = el;
        if (el) {
          const pending = cooling.get(el);
          if (pending) { clearTimeout(pending); cooling.delete(el); }
          const r0 = el.getBoundingClientRect();
          const size = Math.max(r0.width, r0.height, 1);
          const amp = r0.width > TILT_MAX_SIZE || el.hasAttribute("data-fx-flat") ? 0 : Math.min(9, 2400 / size);
          el.style.setProperty("--fx-amp", amp.toFixed(2));
          el.setAttribute("data-fx-hot", "");
        }
      }
      if (!el) return;
      const { r, x, y } = place(el, ev);
      el.style.setProperty("--fx-x", ((x / r.width) * 2 - 1).toFixed(3));
      el.style.setProperty("--fx-y", ((y / r.height) * 2 - 1).toFixed(3));
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      magnet(e);
      ev = e;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    // Boutons "magnétiques" (souris): l-bouton kay-mil chwiya l-jiht l-curseur
    let mag: HTMLElement | null = null;
    const magnet = (e: PointerEvent) => {
      const b = (e.target as Element | null)?.closest?.<HTMLElement>(".btn-gold, .btn-ghost, .icon-btn");
      if (mag && mag !== b) { mag.style.removeProperty("--mg-x"); mag.style.removeProperty("--mg-y"); }
      mag = b ?? null;
      if (!b || document.documentElement.dataset.perf === "low") return;
      const r = b.getBoundingClientRect();
      const k = Math.min(0.22, 14 / Math.max(r.width, 30));
      b.style.setProperty("--mg-x", `${((e.clientX - (r.left + r.width / 2)) * k).toFixed(1)}px`);
      b.style.setProperty("--mg-y", `${((e.clientY - (r.top + r.height / 2)) * k * 1.4).toFixed(1)}px`);
    };
    // Lamsa (wla click): d-dow kay-ban nichan t7t s-sba3 + mouja dyal nour f blasst l-click
    const onDown = (e: PointerEvent) => {
      const el = cardOf(e);
      const at = el ? place(el, e) : null;
      if (document.documentElement.dataset.perf === "low") return;
      if (el && at && e.pointerType === "touch" && at.r.height < 520 && !el.hasAttribute("data-fx-flat")) {
        lift();
        el.style.setProperty("--fx-x", ((at.x / at.r.width) * 2 - 1).toFixed(2));
        el.style.setProperty("--fx-y", ((at.y / at.r.height) * 2 - 1).toFixed(2));
        el.dataset.touch = "on";
        touched = el;
      }
      if (!(e.target as Element | null)?.closest?.("button, a, [role=button], .fx-card")) return;
      const s = document.createElement("span");
      s.className = "fx-tap";
      s.style.left = `${e.clientX}px`;
      s.style.top = `${e.clientY}px`;
      document.body.appendChild(s);
      window.setTimeout(() => s.remove(), 650);
    };
    // S-sba3 tle3 (wla bda s-scroll: pointercancel) -> l-carte kat-nettel l blasstha
    let touched: HTMLElement | null = null;
    const lift = () => {
      const el = touched;
      if (!el) return;
      touched = null;
      el.dataset.touch = "off";
      window.setTimeout(() => { if (el.dataset.touch === "off") delete el.dataset.touch; }, 720);
    };
    const onLeave = () => { release(cur); cur = null; ev = null; if (mag) { mag.style.removeProperty("--mg-x"); mag.style.removeProperty("--mg-y"); mag = null; } };

    if (fine) document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerup", lift, { passive: true });
    document.addEventListener("pointercancel", lift, { passive: true });
    const stopNav = startNavMotion();
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", lift);
      document.removeEventListener("pointercancel", lift);
      stopNav();
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      cooling.forEach((id) => clearTimeout(id));
    };
  }, []);
  return null;
};
