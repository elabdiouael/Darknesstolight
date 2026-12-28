"use client";

// "Made by Elabdi Ouail": bsat (zerbiya) tayer li kay-tbe3 l-user f ga3 l-pages.
// Ma kay-berzetch: pointer-events: none, kay-t-khba mli s-souris kat-9erreb lih, f tilifoun kay-tir mli kat-hbet
// w kay-rje3 mli kat-tla3, w f l-9raya (mushaf, khatma, adhkar) kay-sellem 5 s w kay-mchi.
// T-touj: chrayet b CSS transforms (compositor) — 0 JS ila ma kan la scroll la souris.
import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { isStill } from "@/lib/motionPref";
import { syncRug } from "@/lib/useRug";
import { useUncovered } from "@/lib/useUncovered";
import styles from "./FlyingBanner.module.css";

const STRIPS = 16;
const NEAR = 70;
const reading = (p: string) => p === "/quran" || /^\/(khatma|adhkar)\/./.test(p);

export const FlyingBanner = () => {
  const path = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const shown = useUncovered(900);

  useEffect(syncRug, [path]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !shown) return;
    el.removeAttribute("data-away");
    if (!isStill() && document.documentElement.dataset.perf !== "low") {
      el.animate([{ transform: "none" }, { transform: "translate(46px, -40px) rotate(-11deg)" }, { transform: "translate(84px, -8px) rotate(7deg)" }, { transform: "none" }], { duration: 1500, easing: "cubic-bezier(0.4, 0, 0.3, 1)" });
    }
    if (!reading(path)) return;
    const id = window.setTimeout(() => el.setAttribute("data-away", ""), 5000);
    return () => clearTimeout(id);
  }, [path, shown]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const phone = window.matchMedia("(max-width: 900px)");
    let raf = 0, last = window.scrollY, lean = 0, box = el.getBoundingClientRect(), mx = -999, my = -999;
    // L-bsat kay-mil m3a sor3a dyal scroll, w kay-rje3 b chwiya — l-boucle kat-wqef mli kay-stakker
    const tick = () => {
      raf = 0;
      lean *= 0.88;
      if (Math.abs(lean) < 0.1) lean = 0;
      el.style.setProperty("--lean", lean.toFixed(2));
      if (lean) raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      const y = window.scrollY, dy = y - last;
      last = y;
      if (phone.matches && Math.abs(dy) > 2) el.toggleAttribute("data-hide", dy > 0 && y > 60);
      lean = Math.max(-14, Math.min(14, lean + dy * 0.09));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const near = () => {
      const x = Math.max(box.left - mx, 0, mx - box.right), y = Math.max(box.top - my, 0, my - box.bottom);
      el.toggleAttribute("data-near", Math.hypot(x, y) < NEAR);
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; near(); } };
    const ro = new ResizeObserver(() => { box = { left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight } as DOMRect; });
    ro.observe(el);
    ro.observe(document.documentElement);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { ro.disconnect(); cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("pointermove", onMove); };
  }, [path]);

  if (path.startsWith("/promo")) return null;
  return (
    <div ref={ref} className={styles.banner} data-flying-banner="" data-in={shown || undefined} data-bare={path === "/auth" || undefined} role="note" aria-label="Made by Elabdi Ouail" dir="ltr">
      <div className={styles.lean} aria-hidden>
        <div className={styles.cloth}>
          {Array.from({ length: STRIPS }, (_, i) => (
            <span key={i} className={styles.strip} style={{ "--i": i } as React.CSSProperties}>
              <span><small>Made by</small> Elabdi Ouail</span>
            </span>
          ))}
        </div>
      </div>
      <span className={styles.roll} aria-hidden />
      <span className={styles.shadow} aria-hidden />
    </div>
  );
};
