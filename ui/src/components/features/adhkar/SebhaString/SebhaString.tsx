"use client";

// Khit dyal sebha: kol catégorie = 7ebba dyal zjaj. L-khit kay-douz mn wa7da l wa7da
//   tele: kay-hbet m3a l-page (iser / imin)   ·   PC: kay-lwi b7al lef3a (4 f s-ster)
// L-7ebba li kemmelti = dhab, w l-khit li mouraha kay-dwi.
import React, { useState, ViewTransition } from "react";
import Link from "next/link";
import { Check, Pencil, Plus } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { AdhkarCategory, pick, suggestedCategory } from "@/lib/adhkar";
import { useAdhkarProgress } from "@/lib/adhkarStore";
import { CustomCategory, isCustom } from "@/lib/adhkarCustom";
import { CATEGORY_ICONS } from "../AdhkarNow/AdhkarNow";
import styles from "./SebhaString.module.css";

const Thread = () => (
  <>
    <svg className={`${styles.thread} ${styles.along}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M0 0 Q50 130 100 0" /></svg>
    <svg className={`${styles.thread} ${styles.down}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M0 0 C120 8 120 92 0 100" /></svg>
    <svg className={`${styles.thread} ${styles.zig}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M0 0 C0 50 100 50 100 100" /></svg>
  </>
);

export const SebhaString = ({ cats, onEdit, onNew }: { cats: AdhkarCategory[]; onEdit: (c: CustomCategory) => void; onNew: () => void }) => {
  const { t } = useI18n();
  const [nowId] = useState(() => suggestedCategory());
  return (
    <ol className={styles.string} data-bare>
      {cats.map((c, i) => <Bead key={c.id} c={c} i={i} named={c.id !== nowId} onEdit={onEdit} />)}
      <li className={styles.knot} data-reveal="stamp">
        <button type="button" className={styles.link} onClick={onNew}>
          <span className={`${styles.bead} ${styles.add}`}><Plus size={28} /></span>
          <span className={styles.txt}><strong>{t("custom.new")}</strong><small>{t("custom.newHint")}</small></span>
        </button>
      </li>
    </ol>
  );
};

const Bead = ({ c, i, named, onEdit }: { c: AdhkarCategory; i: number; named: boolean; onEdit: (c: CustomCategory) => void }) => {
  const { t, lang } = useI18n();
  const p = useAdhkarProgress().catProgress(c);
  const Icon = CATEGORY_ICONS[c.icon];
  const done = p.pct >= 100, mine = isCustom(c);
  const bead = <span className={styles.bead}>{done ? <Check size={34} strokeWidth={2.4} /> : <Icon size={32} strokeWidth={1.6} />}</span>;
  return (
    <li className={styles.knot} data-done={done || undefined} style={{ ["--h" as string]: c.hue, ["--pct" as string]: `${p.pct}%` }}>
      <Thread />
      {/* L-7ebba kat-zle9 3la l-khit men blasst li 9bel menha */}
      <Link href={`/adhkar/${c.id}`} className={styles.link} data-land="bead" data-land-from={i % 2 ? "start" : "end"}>
        <span className={styles.halo}>{named ? <ViewTransition name={`bead-${c.id}`} share="morph" default="none">{bead}</ViewTransition> : bead}</span>
        <span className={styles.txt}>
          <strong>{pick(c.title, lang)}</strong>
          {lang !== "ar" && !mine && <span className="quran-text">{c.title.ar}</span>}
          <small>{p.items ? `${p.items}/${c.items.length}` : t("adhkar.items", { n: c.items.length })}</small>
        </span>
      </Link>
      {mine && <button type="button" className={styles.edit} onClick={() => onEdit(c as CustomCategory)} aria-label={t("custom.edit")} title={t("custom.edit")}><Pencil size={15} /></button>}
    </li>
  );
};
