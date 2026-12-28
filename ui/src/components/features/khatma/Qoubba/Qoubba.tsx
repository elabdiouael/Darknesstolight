"use client";

// L-vitrina d l-khattamat: qoubba 3D kat-dour, f kol wejh khatma (lib/three/qoubba.ts), w 7daha chno khassek 3la li f l-9eddam. T7tha: ga3 l-khattamat b ghlafathom (clavier w lecteur d'écran).
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound, LogOut, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import type { DictKey } from "@/i18n/dictionaries";
import type { Khatma } from "@/services/api/khatmaService";
import { Table3D } from "@/components/three/Table3D/Table3D";
import { getSurah } from "@/lib/quran";
import { getTemplate } from "@/lib/templates";
import { khatmaPlace } from "@/lib/khatmaPace";
import { haptic } from "@/lib/motion/haptics";
import { useWords } from "@/lib/words";
import { Ktab } from "./Ktab";
import { RemoveKhatma } from "./RemoveKhatma";
import { QOUBBA_WORDS } from "./words";
import styles from "./Qoubba.module.css";

const loadScene = () => import("@/lib/three/qoubba").then((m) => m.makeQoubba);

interface Props {
  list: Khatma[]; ready: boolean; failed: boolean; /** index d l-wejh l-9eddami; >= list.length = blassa khawya */ front: number; onFront: (i: number) => void;
  onRetry: () => void; onNew: () => void; onJoin: () => void; onFresh: (k: Khatma) => void; onGone: (id: number) => void;
}

export const Qoubba = ({ list, ready, failed, front, onFront, onRetry, onNew, onJoin, onFresh, onGone }: Props) => {
  const { t, surahName, formatDate, lang } = useI18n(), w = useWords(QOUBBA_WORDS), router = useRouter();
  const [opening, setOpening] = useState(0), [leaving, setLeaving] = useState(0), [asking, setAsking] = useState<number | null>(null), strip = useRef<HTMLDivElement>(null), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const khatma = list[front] as Khatma | undefined, at = khatmaPlace(khatma), mine = khatma?.owner !== false;
  const num = (v: number) => v.toLocaleString(lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: v > 0 && v < 10 ? 1 : 0 });
  const go = (i: number) => { haptic("tick"); onFront(i); };
  const open = (k: Khatma) => { if (opening) return; haptic("tap"); setOpening(k.id); router.prefetch(`/khatma/${k.id}`); timer.current = window.setTimeout(() => { router.push(`/khatma/${k.id}`); timer.current = window.setTimeout(() => setOpening(0), 2500); }, 520); };
  const onEvent = (name: string, v: number) => { if (name === "front") go(v); else if (name === "tap:item") { if (v !== front) go(v); else if (khatma) open(khatma); else if (ready && !failed) { haptic("tap"); onNew(); } } };
  // L-ghlaf d li f l-9eddam dima bayen f l-list (bla ma n-7errko l-page)
  useEffect(() => { const box = strip.current, el = box?.children[Math.min(front, list.length)] as HTMLElement | undefined; if (box && el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: "smooth" }); }, [front, list.length]);
  const removed = useCallback((k: Khatma) => { setAsking(null); setLeaving(k.id); timer.current = window.setTimeout(() => { setLeaving(0); onGone(k.id); }, 700); }, [onGone]);

  return (
    <section className={styles.hero}>
      <header className={styles.head} data-bare>
        <h1 className={styles.title}>{t("home.title")}</h1>
        <div className={styles.make}>
          <button type="button" className={styles.tool} onClick={onNew} aria-label={t("home.new")}><Plus size={19} /><span>{t("home.new")}</span></button>
          <button type="button" className={styles.tool} onClick={onJoin} aria-label={t("home.join")}><KeyRound size={17} /><span>{t("home.join")}</span></button>
        </div>
      </header>

      <div className={styles.case} data-bare data-no-wind data-reveal-off>
        <Table3D load={loadScene} memoKey="ltd.tawla.qoubba" className={styles.table} onEvent={onEvent}
          data={{ items: list.map((k) => ({ id: k.id, title: k.title, pct: khatmaPlace(k).pct, label: `${num(khatmaPlace(k).pct)}%`, tpl: getTemplate(k.template).id, done: k.completed })), front, add: w("add"), rtl: lang === "ar", opening, leaving }}>
          <div className={styles.flat}><Ktab khatma={khatma} big /></div>
        </Table3D>
      </div>

      {ready && list.length > 0 && (
        <div ref={strip} className={styles.strip} role="group" aria-label={w("shelf")} data-bare>
          {list.map((k, i) => (
            <button key={k.id} type="button" className={styles.pick} aria-pressed={i === front} data-gone={leaving === k.id || undefined} onClick={() => go(i)}>
              <Ktab khatma={k} /><span><b dir="auto">{k.title}</b><small>{k.completed ? w("done") : `${num(khatmaPlace(k).pct)}%`}</small></span>
            </button>
          ))}
          <button type="button" className={styles.pick} aria-pressed={front >= list.length} onClick={onNew}><Ktab /><span><b>{w("add")}</b></span></button>
        </div>
      )}

      <div className={styles.info} data-bare aria-live="polite">
        {khatma ? (
          <div key={khatma.id} className={styles.panel}>
            <b className={styles.name} dir="auto">{khatma.title}</b>
            <div className={styles.now}>
              <strong className={styles.pct}>{num(at.pct)}<small>%</small></strong>
              <span>{khatma.completed ? <><CheckCircle2 size={17} /> {w("done")}</> : `${surahName(getSurah(khatma.currentSurah))}, ${t("common.ayah")} ${khatma.currentAyah}`}</span>
            </div>
            <Link href={`/khatma/${khatma.id}`} className={`btn-gold ${styles.go}`} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(khatma); }}>{t(at.pct > 0 ? "home.continue" : "home.stat.none")} <ArrowRight size={17} className={styles.flip} /></Link>
            <ul className={styles.facts}>
              <li>{khatma.members.length > 1 ? w("readers", { n: khatma.members.length, names: khatma.members.map((m) => m.username).join(", ") }) : w("solo")}</li>
              <li>{t(`tpl.${getTemplate(khatma.template).id}` as DictKey)}</li>
              <li>{w("goal", { n: khatma.targetDays })}</li>
              {khatma.startedAt && <li>{w("since", { d: formatDate(khatma.startedAt) })}</li>}
            </ul>
            <button type="button" className={styles.remove} onClick={() => setAsking(khatma.id)}>{mine ? <Trash2 size={17} /> : <LogOut size={17} className={styles.flip} />} {w(mine ? "del" : "leave")}</button>
          </div>
        ) : failed ? (
          <div className={styles.panel}>
            <p className={styles.soft}>{t("common.error")}</p>
            <button type="button" className="btn-gold" onClick={onRetry}>{t("error.retry")}</button>
          </div>
        ) : ready ? (
          <div className={styles.panel}>
            <b className={styles.name}>{list.length ? w("free") : t("home.empty.title")}</b>
            <p className={styles.soft}>{list.length ? w("freeText") : t("home.empty.text")}</p>
            <button type="button" className="btn-gold" onClick={onNew}><Plus size={18} /> {t("home.new")}</button>
          </div>
        ) : <div className={styles.wait} aria-hidden><i /><i /><i /></div>}
        <p className={styles.hint}>{w("hint")}</p>
      </div>
      <RemoveKhatma khatma={list.find((k) => k.id === asking) ?? null} onClose={() => setAsking(null)} onFresh={onFresh} onRemoved={removed} />
    </section>
  );
};
