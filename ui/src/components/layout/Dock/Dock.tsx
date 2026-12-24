"use client";

// Dock dyal tilifoun. Zyada 3la l-lamsa l-3adiya:
//   - zelle9 sba3k 3lih: l-lamba kat-tbe3 sba3k, l-icônes kay-kebrou 7daha, w fin tellqti = fin kan-mchiw
//   - jbed l-fo9: kay-t7ell l-Launcher
// Kolchi kay-t-kteb nichan f style (bla re-render) -> 7ta f tilifoun d3if kay-tbe3 sba3k.
import React, { useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { haptic } from "@/lib/motion/haptics";
import styles from "./Dock.module.css";

interface DockItem { href: string; label: string; icon: React.ElementType }
interface DockProps { items: DockItem[]; path: string; orb: DockItem | null; open: boolean; onOpen: () => void; openLabel: string }

const SCRUB = 12, LIFT = 40;

export const Dock = ({ items, path, orb, open, onOpen, openLabel }: DockProps) => {
  const nav = useRef<HTMLElement>(null);
  const g = useRef({ id: -1, x: 0, y: 0, on: false, at: -1, eat: 0, spots: [] as { el: HTMLElement; x: number }[] });

  const paint = (x: number) => {
    const el = nav.current, s = g.current;
    if (!el) return;
    el.style.setProperty("--lamp", `${x - el.getBoundingClientRect().left}px`);
    let best = 0;
    s.spots.forEach((p, i) => {
      const d = Math.abs(p.x - x);
      p.el.style.setProperty("--near", Math.max(0, 1 - d / 84).toFixed(2));
      if (d < Math.abs(s.spots[best].x - x)) best = i;
    });
    if (best !== s.at) {
      s.spots.forEach((p, i) => p.el.toggleAttribute("data-aim", i === best));
      if (s.at >= 0) haptic("tick");
      s.at = best;
    }
  };
  const stop = () => {
    const s = g.current;
    s.id = -1; s.on = false; s.at = -1;
    nav.current?.removeAttribute("data-scrub");
    s.spots.forEach((p) => { p.el.style.removeProperty("--near"); p.el.removeAttribute("data-aim"); });
  };
  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" || !nav.current) return;
    const spots = [...nav.current.querySelectorAll<HTMLElement>("[data-spot]")].map((el) => { const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2 }; });
    g.current = { ...g.current, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, at: -1, spots };
  };
  const move = (e: React.PointerEvent) => {
    const s = g.current;
    if (e.pointerId !== s.id) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.on && dy < -LIFT && Math.abs(dy) > Math.abs(dx) * 1.4) { s.eat = e.timeStamp; stop(); haptic("open"); onOpen(); return; }
    if (!s.on && Math.abs(dx) > SCRUB) {
      s.on = true;
      nav.current?.setAttribute("data-scrub", "");
      try { nav.current?.setPointerCapture(e.pointerId); } catch { /* l-lamsa salat */ }
    }
    if (s.on) paint(e.clientX);
  };
  const up = (e: React.PointerEvent) => {
    const s = g.current;
    if (e.pointerId !== s.id) return;
    const target = s.on ? s.spots[s.at]?.el : null;
    stop();
    if (!target) return;
    s.eat = 0;
    target.click();          // nefs tri9 l-lamsa l-3adiya (Link / bouton)
    s.eat = e.timeStamp;     // l-click li kay-sifet l-navigateur mor had l-7araka: ma 3endna ma ndiro bih
  };
  const click = (e: React.MouseEvent) => {
    if (e.isTrusted && g.current.eat && e.timeStamp - g.current.eat < 400) { e.preventDefault(); e.stopPropagation(); }
  };

  const link = (l: DockItem) => {
    const active = path.startsWith(l.href), Icon = l.icon;
    return (
      <Link key={l.href} href={l.href} data-spot="" draggable={false} onClick={() => haptic("tap")} className={`${styles.link} ${active ? styles.on : ""}`} aria-current={active ? "page" : undefined}>
        {active && <motion.span layoutId="dockArch" className={styles.arch} transition={{ type: "spring", stiffness: 420, damping: 30 }} />}
        <span className={styles.icon}><Icon size={20} /></span>
        <span className={styles.label}>{l.label}</span>
      </Link>
    );
  };

  return (
    <nav ref={nav} className={styles.dock} data-shell-dock aria-label="navigation"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={stop} onClickCapture={click}>
      <span className={styles.lamp} aria-hidden />
      {items.slice(0, 2).map(link)}
      <button type="button" data-spot="" className={`${styles.orb} ${orb ? styles.orbOn : ""}`} onClick={() => { haptic("tap"); onOpen(); }} aria-label={openLabel} aria-expanded={open}>
        <span className={styles.orbStar} aria-hidden>
          <svg viewBox="0 0 40 40"><path d="M20 2l5 8.5 9.5-2.5-2.5 9.5L40 20l-8 2.5 2.5 9.5-9.5-2.5L20 38l-5-8.5-9.5 2.5 2.5-9.5L0 20l8-2.5L5.5 8 15 10.5z" /></svg>
        </span>
        <span className={styles.orbIcon}>{orb ? <orb.icon size={21} /> : <Sparkles size={21} />}</span>
      </button>
      {items.slice(2).map(link)}
    </nav>
  );
};
