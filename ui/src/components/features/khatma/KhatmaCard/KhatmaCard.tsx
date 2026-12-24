"use client";

// Khatma = ktab b ghlaf dyal t-template dyalha.
import React from "react";
import Link from "next/link";
import { Users, CheckCircle2, Bookmark } from "lucide-react";
import { Khatma } from "@/services/api/khatmaService";
import { getTemplate } from "@/lib/templates";
import { getSurah, khatmaProgress, TOTAL_AYAHS, globalIndex } from "@/lib/quran";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import styles from "./KhatmaCard.module.css";

interface Props { khatma: Khatma; actions?: React.ReactNode }

export const KhatmaCard = ({ khatma, actions }: Props) => {
  const { t, surahName } = useI18n();
  const tpl = getTemplate(khatma.template);
  const surah = getSurah(khatma.currentSurah);
  const progress = khatmaProgress(khatma.currentSurah, khatma.currentAyah, khatma.completed);
  const remaining = TOTAL_AYAHS - globalIndex(khatma.currentSurah, khatma.currentAyah);
  const pace = Math.max(1, Math.ceil(TOTAL_AYAHS / khatma.targetDays));

  return (
    <article className={`fx-card ${styles.card}`} data-fx-flat style={{ ["--tpl-from" as string]: tpl.from, ["--tpl-to" as string]: tpl.to, ["--tpl-accent" as string]: tpl.accent }}>
      <Link href={`/khatma/${khatma.id}`} className={styles.body}>
        {/* L-ktab: l-ghlaf kay-t7ell f hover / lamsa w kat-ban s-sfe7a li wselti liha */}
        <span className={styles.book} aria-hidden>
          <span className={styles.leaf}><b className="quran-text">{surah.ar}</b><small>{khatma.currentAyah}</small></span>
          <span className={styles.cover}><i>{tpl.glyph}</i></span>
        </span>
        <span className={styles.info}>
          <strong className={styles.title}>{khatma.title}</strong>
          <span className={styles.at}><Bookmark size={14} /> {surahName(surah)}, {khatma.currentAyah}</span>
          <span className={styles.bar}><i style={{ transform: `scaleX(${progress / 100})` }} /></span>
          <span className={styles.meta}>
            <b>{Math.floor(progress)}%</b>
            {khatma.completed
              ? <span className={styles.done}><CheckCircle2 size={14} /> {t("card.completed")}</span>
              : <span>{t("card.pace", { n: pace })}{remaining > 0 && <>, {khatma.targetDays} {t("common.days")}</>}</span>}
          </span>
          <span className={styles.foot}>
            <span>{t(`tpl.${tpl.id}` as DictKey)}</span>
            {khatma.members.length > 1
              ? <span className={styles.avatars}>{khatma.members.slice(0, 4).map((m) => <i key={m.id} title={m.username}>{m.username.slice(0, 1).toUpperCase()}</i>)}</span>
              : khatma.inviteCode && <span className={styles.shared}><Users size={13} /> {t("card.shared")}</span>}
          </span>
        </span>
      </Link>
      {actions && <div className={styles.actions}>{actions}</div>}
    </article>
  );
};
