"use client";

// Select "m9ellech": dropdown dyalna f blasst <select> dyal l-navigateur.
//  - PC: liste kat-t7ell t7t l-bouton (wla fo9o ila ma kaynch l-blassa), b ba7t ila kanou l-ikhtiyarat bezzaf
//  - Tilifoun: kat-wlli bottom sheet b scrim
//  - Clavier: ↑ ↓ Home End Entrée Échap, w l-ktaba kat-filtri
// Kat-t-renda f portal (document.body) bach ma t-t9ta3ch dakhel les panels li fihom scroll.
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import styles from "./Select.module.css";

export interface SelectOption { value: string; label: string; hint?: string; tag?: string }

interface Props {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  id?: string;
  ariaLabel?: string;
  placeholder?: string;
  /** Par défaut: ba7t ila kter mn 8 ikhtiyarat */
  searchable?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

interface Pos { left: number; top: number; width: number; maxH: number; up: boolean }

export const Select = ({ value, options, onChange, id, ariaLabel, placeholder, searchable, icon, className }: Props) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [pos, setPos] = useState<Pos | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const listId = useId();
  const withSearch = searchable ?? options.length > 8;
  const current = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return options;
    return options.filter((o) => o.label.toLowerCase().includes(s) || o.hint?.toLowerCase().includes(s) || o.tag?.toLowerCase().includes(s));
  }, [options, q]);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 14, above = r.top - 14;
    const up = below < 260 && above > below;
    const width = Math.max(r.width, 240);
    setPos({
      left: Math.min(Math.max(8, r.left), window.innerWidth - width - 8),
      top: up ? r.top - 8 : r.bottom + 8,
      width, maxH: Math.max(180, Math.min(400, up ? above : below)), up,
    });
  }, []);

  const show = () => {
    place();
    setQ("");
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = useCallback((focus = true) => { setOpen(false); if (focus) btn.current?.focus(); }, []);
  const pick = (o: SelectOption) => { onChange(o.value); close(); };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!btn.current?.contains(n) && !pop.current?.contains(n)) close(false);
    };
    const onScroll = (e: Event) => { if (!pop.current?.contains(e.target as Node)) place(); };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place, close]);

  const move = (to: number) => {
    const n = Math.max(0, Math.min(filtered.length - 1, to));
    setHi(n);
    requestAnimationFrame(() => pop.current?.querySelector(`[data-i="${n}"]`)?.scrollIntoView({ block: "nearest" }));
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); }
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); move(hi + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(hi - 1); }
    else if (e.key === "Home") { e.preventDefault(); move(0); }
    else if (e.key === "End") { e.preventDefault(); move(filtered.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); const o = filtered[hi]; if (o) pick(o); }
    else if (e.key === "Tab") close(false);
  };

  return (
    <>
      <button ref={btn} id={id} type="button" className={`${styles.trigger} ${open ? styles.open : ""} ${className ?? ""}`}
        role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-label={ariaLabel}
        onClick={() => (open ? close() : show())} onKeyDown={onKey}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <span className={styles.value}>
          {current ? current.label : <em>{placeholder ?? "—"}</em>}
          {current?.tag && <i className={styles.tag}>{current.tag}</i>}
        </span>
        <ChevronDown size={16} className={styles.chev} />
      </button>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open && pos && (
            <>
              <motion.div className={styles.scrim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => close(false)} />
              <motion.div ref={pop} className={styles.pop} data-up={pos.up}
                style={{ ["--l" as string]: `${pos.left}px`, ["--t" as string]: `${pos.top}px`, ["--w" as string]: `${pos.width}px`, ["--mh" as string]: `${pos.maxH}px` }}
                initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
                <span className={styles.grab} aria-hidden />
                {withSearch && (
                  <label className={styles.search}>
                    <Search size={15} />
                    <input autoFocus value={q} placeholder={t("select.search")} onKeyDown={onKey}
                      onChange={(e) => { setQ(e.target.value); setHi(0); }} aria-controls={listId} />
                  </label>
                )}
                <div className={styles.list} id={listId} role="listbox" aria-label={ariaLabel}>
                  {filtered.length === 0 && <p className={styles.empty}>{t("select.empty")}</p>}
                  {filtered.map((o, i) => (
                    <button key={o.value} type="button" role="option" aria-selected={o.value === value} data-i={i}
                      className={`${styles.opt} ${i === hi ? styles.hi : ""} ${o.value === value ? styles.sel : ""}`}
                      onPointerMove={() => { if (hi !== i) setHi(i); }} onClick={() => pick(o)}>
                      {o.tag && <i className={styles.tag}>{o.tag}</i>}
                      <span className={styles.optTxt}>
                        <strong>{o.label}</strong>
                        {o.hint && <small>{o.hint}</small>}
                      </span>
                      {o.value === value && <Check size={15} className={styles.check} />}
                    </button>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
};
