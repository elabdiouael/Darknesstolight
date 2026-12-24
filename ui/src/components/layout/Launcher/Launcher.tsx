"use client";

// "Launcher" — l-bab l-kolchi:
//   Tilifoun: bottom sheet kay-t7ell mn l-bouton d-dawra f west d-dock (kat-jbedha l-ta7t bach t-seddha)
//   PC     : palette dyal l-awamir (Ctrl / ⌘ + K) f west l-écran
// Fiha: ga3 les espaces (7tta li ma kaynin-ch f d-dock), actions sra3, catégories dyal adhkar (b ba7t),
// l-langue, l-performance, n-nour / s-silsila w déconnexion.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import {
  ArrowUp, BookOpen, BookOpenText, Brain, Clock, Compass, CornerDownLeft, Flame, HandHeart, HeartHandshake, Home, LogOut, Quote, Search,
  Sparkles, User, X, Orbit, ScrollText, Sparkle, Landmark,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { ADHKAR, pick } from "@/lib/adhkar";
import { logout } from "@/services/api/axiosConfig";
import { Me } from "@/services/api/khatmaService";
import { LangSwitcher } from "@/components/common/LangSwitcher/LangSwitcher";
import { PerfSwitch } from "@/components/common/Perf/Perf";
import { CATEGORY_ICONS } from "@/components/features/adhkar/AdhkarNow/AdhkarNow";
import { haptic } from "@/lib/motion/haptics";
import { navFrom } from "@/lib/motion/nav";
import { useNourHold } from "@/lib/three/useNourHold";
import styles from "./Launcher.module.css";
import { sd } from "@/lib/reveal";

interface Item { id: string; group: "pages" | "actions" | "adhkar"; label: string; hint?: string; icon: React.ElementType; href?: string; run?: () => void; tone?: string }

export const PAGES: { href: string; key: DictKey; icon: React.ElementType; tone: string; desc: DictKey }[] = [
  { href: "/home", key: "nav.home", icon: Home, tone: "#ecd08a", desc: "launch.d.home" },
  { href: "/quran", key: "nav.quran", icon: BookOpenText, tone: "#7fe0c4", desc: "launch.d.quran" },
  { href: "/khatma", key: "nav.khatmas", icon: BookOpen, tone: "#6fc8ff", desc: "launch.d.khatma" },
  { href: "/hifd", key: "nav.hifd", icon: Brain, tone: "#5fd3a0", desc: "launch.d.hifd" },
  { href: "/salat", key: "nav.salat", icon: Clock, tone: "#7fb2ff", desc: "launch.d.salat" },
  { href: "/adhkar", key: "nav.adhkar", icon: HandHeart, tone: "#c79bff", desc: "launch.d.adhkar" },
  { href: "/dua", key: "nav.dua", icon: HeartHandshake, tone: "#ff9fb8", desc: "launch.d.dua" },
  { href: "/asma", key: "nav.asma", icon: Sparkle, tone: "#ffe08a", desc: "launch.d.asma" },
  { href: "/qissas", key: "nav.qissas", icon: Landmark, tone: "#9fd0ff", desc: "launch.d.qissas" },
  { href: "/profile", key: "nav.profile", icon: User, tone: "#ffc27a", desc: "launch.d.profile" },
];

export const Launcher = ({ open, onClose, me }: { open: boolean; onClose: () => void; me: Me | null }) => {
  const { t, lang } = useI18n();
  const router = useRouter();
  const drag = useDragControls();
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  useNourHold(open);

  const items = useMemo<Item[]>(() => [
    ...PAGES.map((p) => ({ id: p.href, group: "pages" as const, label: t(p.key), hint: t(p.desc), icon: p.icon, href: p.href, tone: p.tone })),
    { id: "a-misbaha", group: "actions", label: t("launch.a.misbaha"), icon: Orbit, href: "/adhkar#misbaha" },
    { id: "a-qibla", group: "actions", label: t("launch.a.qibla"), icon: Compass, href: "/salat#qibla" },
    { id: "a-hadith", group: "actions", label: t("launch.a.hadith"), icon: Quote, href: "/salat#hadith" },
    { id: "a-ayah", group: "actions", label: t("launch.a.ayah"), icon: ScrollText, href: "/khatma#ayah" },
    { id: "a-top", group: "actions", label: t("launch.a.top"), icon: ArrowUp, run: () => window.scrollTo({ top: 0, behavior: "smooth" }) },
    ...ADHKAR.map((c) => ({ id: `c-${c.id}`, group: "adhkar" as const, label: pick(c.title, lang), hint: c.title.ar, icon: CATEGORY_ICONS[c.icon] ?? HandHeart, href: `/adhkar/${c.id}`, tone: `hsl(${c.hue} 70% 70%)` })),
  ], [t, lang]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((i) => i.label.toLowerCase().includes(s) || i.hint?.toLowerCase().includes(s));
  }, [items, q]);

  const go = (it: Item, from?: Element | null) => {
    haptic("tap");
    onClose();
    if (it.run) setTimeout(it.run, 120);
    else if (it.href) { navFrom(it.href, from); router.push(it.href); }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(filtered.length - 1, h + 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
      else if (e.key === "Enter") { const it = filtered[hi]; if (it) { e.preventDefault(); go(it); } }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  });
  useEffect(() => { listRef.current?.querySelector(`[data-i="${hi}"]`)?.scrollIntoView({ block: "nearest" }); }, [hi]);

  const groups: { id: Item["group"]; label: DictKey }[] = [
    { id: "pages", label: "launch.pages" }, { id: "actions", label: "launch.actions" }, { id: "adhkar", label: "launch.adhkar" },
  ];
  let idx = -1;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className={styles.scrim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div className={styles.sheet} role="dialog" aria-modal="true" aria-label={t("launch.title")}
            initial={{ opacity: 0, y: 60, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 60, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.8 }}
            onDragEnd={(_, i) => { if (i.offset.y > 100 || i.velocity.y > 650) onClose(); }}>
            <div className={styles.grab} onPointerDown={(e) => drag.start(e)} aria-hidden />
            <header className={styles.head}>
              <label className={styles.search}>
                <Search size={17} />
                <input value={q} onChange={(e) => { setQ(e.target.value); setHi(0); }} placeholder={t("launch.search")} aria-label={t("launch.search")}
                  // Clavier f PC direct; f tilifoun la (bach l-clavier ma y-ghettich l-sheet)
                  ref={(el) => { if (el && open && window.matchMedia("(pointer: fine)").matches) el.focus({ preventScroll: true }); }} />
                <kbd className={styles.kbd}>Esc</kbd>
              </label>
              <button className={styles.close} onClick={onClose} aria-label={t("common.close")}><X size={18} /></button>
            </header>

            {me && !q && (
              <div className={styles.me}>
                <span className={styles.avatar}>{(me.username ?? "?").slice(0, 1).toUpperCase()}</span>
                <div className={styles.meTxt}><strong>{me.username}</strong><small>{t("launch.greet")}</small></div>
                <span className={styles.stat}><Sparkles size={14} /> {me.nourPoints}</span>
                <span className={`${styles.stat} ${styles.streak}`}><Flame size={14} /> {me.currentStreak}</span>
              </div>
            )}

            <div className={styles.body} ref={listRef}>
              {filtered.length === 0 && <p className={styles.empty}>{t("launch.empty")}</p>}
              {groups.map((g) => {
                const list = filtered.filter((i) => i.group === g.id);
                if (!list.length) return null;
                return (
                  <section key={g.id} className={styles.group}>
                    <h3>{t(g.label)}</h3>
                    <div className={g.id === "pages" && !q ? styles.tiles : g.id === "adhkar" && !q ? styles.chips : styles.rows}>
                      {list.map((it) => {
                        idx += 1;
                        const i = idx, Icon = it.icon;
                        return (
                          <motion.button key={it.id} data-i={i} type="button" className={`${styles.item} ${hi === i ? styles.hi : ""}`}
                            style={{ ["--tone" as string]: it.tone ?? "var(--gold-300)" }}
                            initial={{ opacity: 0, scale: 0.7, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 26, delay: sd(Math.min(i, 14) * 0.02) }}
                            onPointerMove={() => { if (hi !== i) setHi(i); }} onClick={(e) => go(it, e.currentTarget)}>
                            <span className={styles.ic}><Icon size={19} /></span>
                            <span className={styles.txt}>
                              <strong>{it.label}</strong>
                              {it.hint && <small className={it.group === "adhkar" ? "quran-text" : ""}>{it.hint}</small>}
                            </span>
                            <CornerDownLeft size={14} className={styles.enter} />
                          </motion.button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}

              {!q && (
                <section className={`${styles.group} ${styles.settings}`}>
                  <h3>{t("launch.settings")}</h3>
                  <div className={styles.setRow}><LangSwitcher /></div>
                  <div className={styles.setRow}><PerfSwitch /></div>
                  <button className={styles.logout} onClick={logout}><LogOut size={16} /> {t("nav.logout")}</button>
                </section>
              )}
            </div>
            <footer className={styles.foot}>
              <span><kbd>↑</kbd><kbd>↓</kbd> {t("launch.k.move")}</span>
              <span><kbd>↵</kbd> {t("launch.k.open")}</span>
              <span><kbd>Ctrl</kbd><kbd>K</kbd> {t("launch.title")}</span>
            </footer>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
