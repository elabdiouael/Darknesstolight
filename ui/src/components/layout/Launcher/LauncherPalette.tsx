"use client";

// PC: palette dyal l-awamir (Ctrl / ⌘ + K) f west l-écran: clavier w ba7t (espaces, actions, adhkar, 114 soura).
// F tilifoun kayna "l-qobba" (LauncherPanel.tsx).
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CornerDownLeft, Flame, LogOut, Search, Sparkles, X } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { logout } from "@/services/api/axiosConfig";
import { LangSwitcher } from "@/components/common/LangSwitcher/LangSwitcher";
import { Quality } from "@/components/common/Quality/Quality";
import { sd } from "@/lib/reveal";
import { Group, useItems, useSearch } from "./items";
import type { LauncherProps } from "./Launcher";
import styles from "./LauncherPalette.module.css";

export const LauncherPalette = ({ open, onClose, me }: LauncherProps) => {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const { items, go } = useItems(onClose);
  const filtered = useSearch(items, q);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(filtered.length - 1, h + 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
      else if (e.key === "Enter" && (e.target as Element | null)?.tagName !== "BUTTON") { const it = filtered[hi]; if (it) { e.preventDefault(); go(it); } }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  });
  useEffect(() => { listRef.current?.querySelector(`[data-i="${hi}"]`)?.scrollIntoView({ block: "nearest" }); }, [hi]);

  const groups: { id: Group; label: DictKey }[] = [
    { id: "pages", label: "launch.pages" }, { id: "surahs", label: "launch.surahs" }, { id: "actions", label: "launch.actions" }, { id: "adhkar", label: "launch.adhkar" },
  ];
  let idx = -1;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className={styles.scrim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div className={styles.sheet} role="dialog" aria-modal="true" aria-label={t("launch.title")}
            initial={{ opacity: 0, y: 60, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 60, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}>
            <header className={styles.head}>
              <label className={styles.search}>
                <Search size={17} />
                <input value={q} onChange={(e) => { setQ(e.target.value); setHi(0); }} placeholder={t("launch.search")} aria-label={t("launch.search")}
                  ref={(el) => { if (el && open) el.focus({ preventScroll: true }); }} />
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
                  <Quality live />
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
