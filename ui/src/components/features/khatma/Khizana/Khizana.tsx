"use client";

// L-hero d la page Khatma: khizana 3D (30 joz2 f 30 mjelled) w 7daha chno khassek ta3ref 3la l-khatma li mkhtara. Bla 3D: Rabaa (CSS) f blasstha.
import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, KeyRound, Library, Plus, X } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import type { DictKey } from "@/i18n/dictionaries";
import type { Khatma } from "@/services/api/khatmaService";
import { Table3D } from "@/components/three/Table3D/Table3D";
import { getSurah } from "@/lib/quran";
import { getTemplate } from "@/lib/templates";
import { juzSpan, khatmaPlace } from "@/lib/khatmaPace";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import { haptic } from "@/lib/motion/haptics";
import { useWords } from "@/lib/words";
import { Rabaa } from "../Rabaa/Rabaa";
import { KHIZANA_WORDS } from "./words";
import styles from "./Khizana.module.css";

/** Al-Muzzammil 4 (akhir l-aya), nefs l-7orouf d quran-json */
const LINE = "وَرَتِّلِ ٱلۡقُرۡءَانَ تَرۡتِيلًا";
const loadScene = () => import("@/lib/three/khizana").then((m) => m.makeKhizana);

interface Props { list: Khatma[]; ready: boolean; failed: boolean; onRetry: () => void; onNew: () => void; onJoin: () => void }

export const Khizana = ({ list, ready, failed, onRetry, onNew, onJoin }: Props) => {
  const { t, surahName, formatDate, lang } = useI18n(), w = useWords(KHIZANA_WORDS);
  const [picked, setPicked] = useState<number | null>(null), [sel, setSel] = useState(0);
  const khatma = list.find((k) => k.id === picked) ?? list.find((k) => !k.completed) ?? list[0], at = khatmaPlace(khatma), started = at.pct > 0;
  const open = (n: number) => { haptic("tap"); setSel((s) => (s === n || n < 1 || n > 30 ? 0 : n)); };
  const step = (d: number) => { haptic("tick"); setSel((s) => ((s - 1 + d + 30) % 30) + 1); };
  const onEvent = (name: string, v: number) => { if (name === "tap:juz") open(v); else if (name === "tap:") setSel(0); };
  const span = sel ? juzSpan(sel) : null, state = !sel ? "" : at.done || sel < at.juz ? "read" : sel === at.juz && started ? "now" : "wait";
  const pct = at.pct.toLocaleString(lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: at.pct < 10 ? 1 : 0 });
  const place = (s: { surah: number; ayah: number }) => `${surahName(getSurah(s.surah))} ${s.ayah}`;

  return (
    <section className={styles.hero} data-sel={sel ? "" : undefined}>
      <header className={styles.head} data-bare>
        <h1 className={styles.title}>{t("home.title")}</h1>
        <div className={styles.make}>
          <button type="button" className={styles.tool} onClick={onNew} aria-label={t("home.new")}><Plus size={19} /><span>{t("home.new")}</span></button>
          <button type="button" className={styles.tool} onClick={onJoin} aria-label={t("home.join")}><KeyRound size={17} /><span>{t("home.join")}</span></button>
        </div>
      </header>

      {list.length > 1 && (
        <div className={styles.tabs} role="group" aria-label={w("pick")}>
          {list.map((k) => { const tpl = getTemplate(k.template), p = khatmaPlace(k); return (
            <button key={k.id} type="button" aria-pressed={k.id === khatma?.id} className={styles.tab} style={{ ["--a" as string]: tpl.from, ["--b" as string]: tpl.to, ["--c" as string]: tpl.accent }} onClick={() => { haptic("tick"); setPicked(k.id); setSel(0); }}>
              <i aria-hidden>{tpl.glyph}</i><span><b>{k.title}</b><small>{k.completed ? w("done") : `${Math.floor(p.pct)}%`}</small></span>
            </button>
          ); })}
        </div>
      )}

      <div className={styles.case} data-bare data-no-wind data-reveal-off>
        <Table3D load={loadScene} data={{ juz: started ? at.juz : 0, fill: at.fill, done: at.done, sel, line: LINE }} memoKey="ltd.tawla.khizana" className={styles.table} onEvent={onEvent}>
          <div className={styles.flat}><Rabaa khatma={khatma} /></div>
        </Table3D>
      </div>

      <div className={styles.info} data-bare aria-live="polite">
        {sel && span ? (
          <div key={`j${sel}`} className={styles.panel}>
            <div className={styles.juzHead}>
              <button type="button" className="icon-btn" onClick={() => step(-1)} aria-label={w("prev")}><ChevronLeft size={19} className={styles.flip} /></button>
              <strong>{w("juz", { n: sel })}</strong>
              <button type="button" className="icon-btn" onClick={() => step(1)} aria-label={w("next")}><ChevronRight size={19} className={styles.flip} /></button>
              <button type="button" className={`icon-btn ${styles.close}`} onClick={() => setSel(0)} aria-label={w("close")}><X size={18} /></button>
            </div>
            <p className={styles.line}>{w("from", { a: place(span.from), b: place(span.to) })}</p>
            <p className={styles.soft}>{w("pages", { a: span.pages[0], b: span.pages[1] })} <span data-state={state}>{w(`state.${state}` as "state.read", { p: Math.round(at.fill * 100) })}</span></p>
            {state === "now" && khatma
              ? <Link href={`/khatma/${khatma.id}`} className="btn-gold">{t("home.continue")} <ArrowRight size={17} className={styles.flip} /></Link>
              : <Link href={quranHref(span.from.surah, span.from.ayah)} onClick={() => setQuranGoto(span.from.surah, span.from.ayah)} className="btn-gold"><BookOpen size={17} /> {w("read")}</Link>}
          </div>
        ) : khatma ? (
          <div key={`k${khatma.id}`} className={styles.panel}>
            <div className={styles.now}>
              <strong className={styles.pct}>{pct}<small>%</small></strong>
              <div className={styles.what}>
                <b>{khatma.title}</b>
                <span>{surahName(getSurah(khatma.currentSurah))}, {t("common.ayah")} {khatma.currentAyah}</span>
              </div>
            </div>
            <Link href={`/khatma/${khatma.id}`} className={`btn-gold ${styles.go}`}>{khatma.completed && <CheckCircle2 size={17} />}{t(started ? "home.continue" : "home.stat.none")} <ArrowRight size={17} className={styles.flip} /></Link>
            <ul className={styles.facts}>
              <li>{khatma.completed ? w("done") : `${w("juz", { n: at.juz })}, ${w("page", { n: at.page })}`}</li>
              {!khatma.completed && <li>{w("wird", { n: at.wird })}</li>}
              {at.end && <li>{w("end", { d: formatDate(at.end) })}</li>}
              {khatma.members.length > 1
                ? <li className={styles.people}><span className={styles.avatars} aria-hidden>{khatma.members.slice(0, 5).map((m) => <i key={m.id} title={m.username}>{m.username.slice(0, 1).toUpperCase()}</i>)}</span>{w("members", { n: khatma.members.length })}</li>
                : <li>{t(`tpl.${getTemplate(khatma.template).id}` as DictKey)}{khatma.inviteCode ? `, ${t("card.shared").toLocaleLowerCase()}` : ""}</li>}
            </ul>
          </div>
        ) : failed ? (
          <div className={styles.panel}>
            <p className={styles.soft}>{t("common.error")}</p>
            <button type="button" className="btn-gold" onClick={onRetry}>{t("error.retry")}</button>
          </div>
        ) : ready ? (
          <div className={styles.panel}>
            <b className={styles.first}>{t("home.empty.title")}</b>
            <p className={styles.soft}>{t("home.empty.text")}</p>
            <button type="button" className="btn-gold" onClick={onNew}><Plus size={18} /> {t("home.new")}</button>
          </div>
        ) : <div className={styles.wait} aria-hidden><i /><i /><i /></div>}
        {!sel && <button type="button" className={styles.explore} onClick={() => open(at.juz || 1)}><Library size={17} /> {w("explore")}<small>{w("hint")}</small></button>}
      </div>
    </section>
  );
};
