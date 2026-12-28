"use client";

// Ras l-page: l-3alam 3D kamel 3la 3erd l-écran, mn t7t l-bar 7ta l l-ma. F "Suivi" fih d-dar w l-ktaba dyalha (children); f les onglets khrin l-camera kat-tir l jazira khra.
import React, { useCallback, useLayoutEffect, useRef } from "react";
import { DenyaWindow, useDenya } from "@/components/three/Denya/Denya";
import { useI18n } from "@/i18n/I18nProvider";
import styles from "./Hero.module.css";

export const Hero = ({ home, title, icon: Icon, children }: { home: boolean; title: string; icon: React.ElementType; children: React.ReactNode }) => {
  const clip = useRef<HTMLElement>(null), { on, measure } = useDenya(), { dir } = useI18n();
  // L-hero kay-tla3 mora l-bar w les onglets (up) w kay-akhod 3erd l-page bla scrollbar (w)
  useLayoutEffect(() => {
    const el = clip.current; if (!el) return; let up = 0;
    const lay = () => { const w = document.documentElement.clientWidth, y = Math.round(el.getBoundingClientRect().top + window.scrollY + up); if (y !== up) { up = y; el.style.setProperty("--up", `${up}px`); } el.style.setProperty("--w", `${w}px`); };
    lay(); const ro = new ResizeObserver(() => { lay(); measure(); }); ro.observe(document.documentElement); return () => ro.disconnect();
  }, [measure]);
  const inset = useCallback(() => {
    const el = clip.current!, r = el.getBoundingClientRect(), up = parseFloat(el.style.getPropertyValue("--up")) || 150, side = el.querySelector<HTMLElement>("[data-side-text]"), deck = el.querySelector<HTMLElement>("[data-deck]"), wide = r.width >= 1080;
    if (!home) return { top: up + (wide ? 10 : 2), bottom: wide ? 74 : 56, left: 0, right: 0 };
    const s = side?.getBoundingClientRect(), text = wide && s ? (dir === "rtl" ? r.right - s.left : s.right - r.left) + 20 : 0;
    return { top: up + (wide ? 6 : 0), bottom: wide ? 84 : deck ? Math.max(60, r.bottom - deck.getBoundingClientRect().top + 4) : 100, left: dir === "rtl" ? 0 : text, right: dir === "rtl" ? text : 0 };
  }, [home, dir]);
  useLayoutEffect(() => { measure(); }, [measure, home, dir]);
  return (
    <section ref={clip} className={styles.hero} data-home={home || undefined} data-on={on || undefined}>
      <DenyaWindow name="hero" clip={clip} inset={inset} className={styles.stage} />
      <div className={styles.over} inert={!home} data-show={home || undefined}>{children}</div>
      {!home && <h1 className={styles.title}><Icon size={104} strokeWidth={1} aria-hidden /><span>{title}</span></h1>}
    </section>
  );
};
