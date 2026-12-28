"use client";

// L-khzana: jrourat dyal l-khcheb m-zewwe9. Lamsa -> l-jerr kay-khrej w l-war9a kat-t-7ell mennou. Kay-sta3melha s-siyam (l-fihris wella derb d dyour: Derb.tsx).
import React, { useId, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { haptic } from "@/lib/motion/haptics";
import { srcOf } from "@/lib/nawafil";
import { CopyBtn } from "../CopyBtn/CopyBtn";
import styles from "./Drawers.module.css";

export interface DrawerItem { id: string; name: string; side: string; rows: { label: string; text: string }[]; ar: string; virtue?: string; src: string; tip?: string; tipLabel?: string; link?: { label: string; run: () => void } }

export const Drawers = ({ items, tone = 0 }: { items: DrawerItem[]; tone?: number }) => {
  const { lang } = useI18n();
  const base = useId();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className={styles.cabinet} data-lands="deal">
      {items.map((it, i) => {
        const on = open === it.id;
        return (
          <div key={it.id} className={styles.drawer} data-open={on || undefined} data-glaze={(i + tone) % 4}>
            <h3>
              <button type="button" aria-expanded={on} aria-controls={`${base}-${it.id}`} onClick={() => { haptic(on ? "tick" : "open"); setOpen(on ? null : it.id); }}>
                <span className={styles.name}>{it.name}</span><small>{it.side}</small><i className={styles.ring} aria-hidden />
              </button>
            </h3>
            <div id={`${base}-${it.id}`} className={styles.slot} inert={!on}>
              <div>
                <div className={styles.paper}>
                  {it.rows.map((r) => <p key={r.label}><strong>{r.label}</strong>{r.text}</p>)}
                  <blockquote>
                    <p className="quran-text" lang="ar" dir="rtl">{it.ar}</p>
                    {it.virtue && <p>{it.virtue}</p>}
                    <footer><cite>{srcOf(it.src, lang)}</cite><CopyBtn text={it.ar} /></footer>
                  </blockquote>
                  {it.tip && <p className={styles.tip}><strong>{it.tipLabel}</strong>{it.tip}</p>}
                  {it.link && <button type="button" className={styles.link} onClick={it.link.run}>{it.link.label}</button>}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
