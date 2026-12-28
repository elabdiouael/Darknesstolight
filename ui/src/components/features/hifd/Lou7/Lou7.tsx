"use client";

// Ras l-page Hifd: lou7 d l-msid b 3D (wejh = dars l-yawm, wejh l-akhor = l-mouraja3a) w 7dah chno kat-dir b l-wejh li 9eddamek.
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpenText, Brain, Check, ChevronDown, Layers, Mic, Pause, Play, Plus, Settings2 } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import type { DictKey } from "@/i18n/dictionaries";
import type { HifdToday, ReviewGroup, ReviewItem } from "@/services/api/khatmaService";
import { fetchChapter, Verse } from "@/services/quran/quranText";
import { Table3D } from "@/components/three/Table3D/Table3D";
import { CountUp } from "@/components/common/Motion/Motion";
import { getSurah, toArabicDigits } from "@/lib/quran";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import { haptic } from "@/lib/motion/haptics";
import { useWords } from "@/lib/words";
import { Lawha } from "../Lawha/Lawha";
import { TasmiaItem } from "../TasmiaSession/TasmiaSession";
import { HIFD_WORDS } from "../words";
import styles from "./Lou7.module.css";

const loadScene = () => import("@/lib/three/lou7a").then((m) => m.makeLou7);
const TONE: Record<ReviewGroup, number> = { WEAK: 2, DUE: 1, SABQI: 1, MANZIL: 0 };
const LINES = 8;
export const scoreTone = (s: number | null) => (s == null ? "var(--text-dim)" : s >= 90 ? "#5fd3a0" : s >= 70 ? "#ecd08a" : "#ff9d8f");
/** Ayat metab3in f nefs s-soura = ster wa7ed 3la l-lou7 */
const runs = (items: ReviewItem[]) => [...items].sort((a, b) => a.surah - b.surah || a.ayah - b.ayah).reduce<{ surah: number; from: number; to: number; tone: number }[]>((o, i) => {
  const last = o[o.length - 1], tone = TONE[i.group]; if (last && last.surah === i.surah && last.to >= i.ayah - 1) { last.to = Math.max(last.to, i.ayah); last.tone = Math.max(last.tone, tone); } else o.push({ surah: i.surah, from: i.ayah, to: i.ayah, tone }); return o;
}, []);

interface Props { today: HifdToday; avg: number; playAyah: number; onListen: () => void; onRecite: () => void; onReview: (items: TasmiaItem[], title: string) => void; onPlan: () => void; onAdd: () => void }

export const Lou7 = ({ today, avg, playAyah, onListen, onRecite, onReview, onPlan, onAdd }: Props) => {
  const { t, surahName, lang } = useI18n(), w = useWords(HIFD_WORDS);
  const { plan, items, sabaq } = today, [chosen, setFace] = useState<0 | 1 | null>(null), face = chosen ?? (!sabaq && items.length ? 1 : 0);
  const [text, setText] = useState<{ key: string; verses: Verse[] } | null>(null), key = sabaq ? `${sabaq.surah}:${sabaq.fromAyah}-${sabaq.toAyah}` : "";
  useEffect(() => {
    if (!key) return; let alive = true; const [s, r] = key.split(":"), [from, to] = r.split("-").map(Number);
    fetchChapter(+s, lang).then((c) => { if (alive) setText({ key, verses: c.verses.slice(from - 1, to) }); }).catch(() => { /* offline: l-lo7a kat-b9a b smiyt s-soura */ });
    return () => { alive = false; };
  }, [key, lang]);
  const verses = text?.key === key ? text.verses : null;
  const lines = useMemo(() => runs(items), [items]);
  const groups = (plan.method === "MANZIL" ? ["SABQI", "MANZIL"] : ["WEAK", "DUE"]) as ReviewGroup[];
  const goal = today.doneToday + items.length, dots = Math.min(goal, 28), lit = goal ? Math.round((today.doneToday / goal) * dots) : 0;
  const flip = (f: 0 | 1) => { haptic("tick"); setFace(f); };
  const onEvent = (name: string, v: number) => { if (name === "tap:lou7") flip(face ? 0 : 1); else if (name === "face") setFace(v ? 1 : 0); };
  const board = {
    front: sabaq ? { surah: sabaq.surah, from: sabaq.fromAyah, to: sabaq.toAyah } : null, face, play: playAyah, title: "مراجعة اليوم",
    back: lines.length ? lines.slice(0, LINES).map((l) => ({ text: `${getSurah(l.surah).ar} ${l.from === l.to ? toArabicDigits(l.from) : `${toArabicDigits(l.from)} – ${toArabicDigits(l.to)}`}`, tone: l.tone })) : [{ text: "تمّت المراجعة", tone: 0 }], more: Math.max(0, lines.length - LINES),
  };
  const stats = [{ k: "memorized", v: today.memorized }, { k: "due", v: today.dueTotal }, { k: "done", v: today.doneToday }, { k: "avg", v: avg, s: "%" }];
  const asItems = (list: ReviewItem[]): TasmiaItem[] => list.map((i) => ({ surah: i.surah, ayah: i.ayah }));

  return (
    <section className={styles.hero}>
      <header className={styles.head} data-bare>
        <h1 className={styles.title}>{t("hifd.title")}</h1>
        <button type="button" className={styles.plan} onClick={onPlan}>
          {plan.method === "MANZIL" ? <Layers size={17} /> : <Brain size={17} />}
          <span>{t(`plan.method.${plan.method}` as DictKey)}, {t(`plan.preset.${plan.preset}` as DictKey)}</span><Settings2 size={16} />
        </button>
      </header>

      <div className={styles.board} data-bare data-no-wind data-reveal-off>
        <Table3D load={loadScene} data={board} memoKey="ltd.tawla.lou7" className={styles.table} onEvent={onEvent}>
          <div className={styles.flat}><Lawha sabaq={sabaq} verses={verses} /></div>
        </Table3D>
      </div>

      <div className={styles.side} data-bare>
        <div className={styles.faces} role="group" aria-label={w("hint")}>
          {([0, 1] as const).map((f) => <button key={f} type="button" aria-pressed={face === f} onClick={() => flip(f)}>{w(`face.${f}`)}{f === 1 && items.length > 0 && <em>{items.length}</em>}</button>)}
        </div>

        {face === 0 ? (
          <div key="front" className={styles.panel}>
            {sabaq ? (
              <>
                <div className={styles.what}><b>{surahName(getSurah(sabaq.surah))}</b><span>{sabaq.fromAyah === sabaq.toAyah ? w("one", { a: sabaq.fromAyah }) : w("range", { a: sabaq.fromAyah, b: sabaq.toAyah })}</span></div>
                <p className={styles.soft}>{t("hifd.sabaq.desc", { n: sabaq.toAyah - sabaq.fromAyah + 1 })}</p>
                <div className={styles.acts}>
                  <button type="button" className="btn-gold" onClick={onRecite}><Mic size={18} /> {t("hifd.sabaq.tasmia")}</button>
                  <button type="button" className="btn-ghost" onClick={onListen}>{playAyah ? <Pause size={17} /> : <Play size={17} />} {t("hifd.sabaq.listen")}</button>
                </div>
                <Link className={styles.link} href={quranHref(sabaq.surah, sabaq.fromAyah)} onClick={() => setQuranGoto(sabaq.surah, sabaq.fromAyah)}><BookOpenText size={16} /> <span>{t("hifd.act.read")}</span></Link>
              </>
            ) : (
              <>
                <div className={styles.what}><b>{w("none")}</b></div>
                <p className={styles.soft}>{today.memorized ? t("hifd.sabaq.none") : w("noneText")}</p>
                <div className={styles.acts}><button type="button" className="btn-gold" onClick={onAdd}><Plus size={18} /> {t("hifd.add")}</button></div>
              </>
            )}
          </div>
        ) : (
          <div key="back" className={styles.panel}>
            {items.length ? (
              <>
                <div className={styles.count}><strong>{items.length}</strong><div className={styles.what}><b>{w("left")}</b><span>{w("day", { a: today.doneToday, b: goal })}</span></div></div>
                <span className={styles.dots} aria-hidden>{Array.from({ length: dots }, (_, i) => <i key={i} data-on={i < lit || undefined} />)}</span>
                <div className={styles.acts}><button type="button" className="btn-gold" onClick={() => onReview(asItems(items), t("hifd.queue.title"))}><Mic size={18} /> {t("hifd.start", { n: items.length })}</button></div>
                <ul className={styles.groups}>
                  {groups.map((g) => { const list = items.filter((i) => i.group === g); return list.length > 0 && (
                    <li key={g} data-tone={g}>
                      <details>
                        <summary><i aria-hidden /><b>{t(`hifd.group.${g}` as DictKey)}</b><em>{list.length}</em><ChevronDown size={17} aria-hidden /></summary>
                        <p>{t(`hifd.group.${g}.desc` as DictKey)}</p>
                        <div className={styles.ayat}>
                          {list.slice(0, 40).map((i) => <span key={`${i.surah}:${i.ayah}`} style={{ ["--sc" as string]: scoreTone(i.lastScore) }} title={i.lastScore != null ? `${i.lastScore}%` : undefined}>{surahName(getSurah(i.surah))} {i.ayah}</span>)}
                          {list.length > 40 && <small>+{list.length - 40}</small>}
                        </div>
                        <button type="button" className="btn-ghost" onClick={() => onReview(asItems(list), t(`hifd.group.${g}` as DictKey))}><Mic size={16} /> {t("hifd.group.review")}</button>
                      </details>
                    </li>
                  ); })}
                </ul>
              </>
            ) : (
              <>
                <div className={styles.what}><b className={styles.clear}><Check size={24} /> {w("clear")}</b></div>
                <p className={styles.soft}>{today.memorized ? w("clearText") : t("hifd.empty.text")}</p>
              </>
            )}
          </div>
        )}
        <p className={styles.hint}>{w("hint")}</p>
      </div>

      <dl className={styles.stats} data-bare>
        {stats.map((s) => <div key={s.k}><dd><CountUp value={s.v} />{s.s && <small>{s.s}</small>}</dd><dt>{t(`hifd.stat.${s.k}` as DictKey)}</dt></div>)}
      </dl>
    </section>
  );
};
