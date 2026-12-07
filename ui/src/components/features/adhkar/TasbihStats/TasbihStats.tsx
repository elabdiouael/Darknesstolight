"use client";

// Statistiques dyal t-tasbi7: total b l-période (nhar / simana / chhar / 3am / kolchi), graph, w 7sab kol tasbi7a.
// Kayban ta7t l-misbaha (/adhkar) w f l-profil.
import React, { useState } from "react";
import Link from "next/link";
import { BarChart3, Flame, TrendingDown, TrendingUp } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { MISBAHA_PHRASES } from "@/lib/adhkar";
import { TASBIH_PERIODS, TasbihPeriod, useTasbihSummary } from "@/lib/tasbihStats";
import styles from "./TasbihStats.module.css";

interface Props {
  /** T-tasbi7a li m-khtara daba f l-misbaha (kat-tban m-dawya) */
  selected?: string;
  defaultPeriod?: TasbihPeriod;
  /** Profil: lien l l-misbaha */
  withLink?: boolean;
  id?: string;
}

export const TasbihStats = ({ selected, defaultPeriod = "day", withLink, id }: Props) => {
  const { t, lang } = useI18n();
  const [period, setPeriod] = useState<TasbihPeriod>(defaultPeriod);
  const sum = useTasbihSummary(period, lang);
  const loc = lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR";
  const fmt = (n: number) => n.toLocaleString(loc);

  const rows = MISBAHA_PHRASES.map((p) => ({ ...p, n: sum.by[p.id] ?? 0 })).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...rows.map((r) => r.n));
  const active = rows.filter((r) => r.n > 0);
  const rest = rows.filter((r) => r.n === 0);
  // 38 tasbi7a: l-ba9i (0) kay-ban ghir 8 + l-m-khtara, w zarr "+N" l l-ba9i
  const [allRest, setAllRest] = useState(false);
  const REST_MAX = 8;
  const restShown = allRest ? rest : rest.filter((r, i) => i < REST_MAX || r.id === selected);
  const barMax = Math.max(1, ...sum.bars.map((b) => b.value));
  const delta = sum.prev != null && sum.prev > 0 ? Math.round(((sum.total - sum.prev) / sum.prev) * 100) : null;
  const dense = sum.bars.length > 12;

  return (
    <section id={id} className={`glass-panel ${styles.wrap}`}>
      <header className={styles.head}>
        <div className={styles.titles}>
          <span className={styles.kicker}><BarChart3 size={13} /> {t("tstats.kicker")}</span>
          <h3>{t("tstats.title")}</h3>
        </div>
        <div className={styles.periods} role="tablist" aria-label={t("tstats.kicker")}>
          {TASBIH_PERIODS.map((p) => (
            <button key={p} role="tab" aria-selected={period === p} className={period === p ? styles.pOn : ""} onClick={() => setPeriod(p)}>
              {t(`tstats.p.${p}` as DictKey)}
            </button>
          ))}
        </div>
      </header>

      <div className={styles.hero}>
        <div className={styles.big}>
          <strong>{fmt(sum.total)}</strong>
          <span>{t("tstats.unit")} · {t(`tstats.total.${period}` as DictKey)}</span>
        </div>
        <div className={styles.chips}>
          {delta != null && (
            <span className={delta >= 0 ? styles.up : styles.down}>
              {delta >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              <bdi dir="ltr">{delta >= 0 ? "+" : ""}{delta}%</bdi> {t(`tstats.vs.${period}` as DictKey)}
            </span>
          )}
          {period !== "day" && sum.activeDays > 0 && (
            <span className={styles.days}><Flame size={13} /> {t("tstats.days", { n: sum.activeDays })}</span>
          )}
        </div>
      </div>

      {/* Graph: kol bar = nhar (simana / chhar) wla chhar (3am) wla 3am */}
      <div className={styles.chart} data-dense={dense ? "" : undefined} aria-hidden>
        {sum.bars.map((b, i) => (
          <div key={b.key} className={`${styles.col} ${b.current ? styles.colNow : ""}`}>
            <i style={{ ["--v" as string]: Math.max(0.035, b.value / barMax) }} data-zero={b.value === 0 ? "" : undefined} />
            <small>{!dense || i === 0 || (i + 1) % 5 === 0 || b.current ? b.label : ""}</small>
          </div>
        ))}
      </div>

      {sum.total === 0 ? (
        <p className={styles.empty}>{t("tstats.empty")}</p>
      ) : null}

      {/* 7sab kol tasbi7a: li fihom 3add (bar + %), w l-ba9i pills sghar (0) */}
      {active.length > 0 && (
        <ul className={styles.list}>
          {active.map((r) => (
            <li key={r.id} dir="rtl" className={r.id === selected ? styles.sel : ""}>
              <span className={`quran-text ${styles.ar}`}>{r.ar}</span>
              <strong dir="ltr">{fmt(r.n)}</strong>
              <span className={styles.track} aria-hidden><i style={{ ["--v" as string]: r.n / max }} /></span>
              <small>{t("tstats.share", { p: Math.round((r.n / sum.total) * 100) })}</small>
            </li>
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <div className={styles.rest} dir="rtl">
          {restShown.map((r) => (
            <span key={r.id} className={r.id === selected ? styles.sel : ""}><b className="quran-text">{r.ar}</b> <em>0</em></span>
          ))}
          {rest.length > restShown.length || allRest ? (
            <button type="button" className={styles.restMore} aria-expanded={allRest} onClick={() => setAllRest((v) => !v)} dir="ltr">
              {allRest ? "−" : `+${rest.length - restShown.length}`}
            </button>
          ) : null}
        </div>
      )}

      {withLink && <Link href="/adhkar#misbaha" className={`btn-ghost ${styles.link}`}>{t("tstats.open")}</Link>}
    </section>
  );
};
