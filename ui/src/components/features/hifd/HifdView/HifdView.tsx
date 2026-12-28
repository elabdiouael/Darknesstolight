"use client";

// Page dyal l-7ifd: plan dyal l-youm (Sabaq + mouraja3a), tasmi3 b s-sawt, programme configurable
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpenText, Flame, Headphones, ListChecks, Mic, MoreHorizontal, Pause, Pencil, Plus, RotateCcw, Search, Shuffle, Trash2, X } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { HifdPlan, HifdSurah, HifdToday, hifdService } from "@/services/api/khatmaService";
import { ayahAudioUrl, DEFAULT_RECITER } from "@/services/quran/quranText";
import { getSurah } from "@/lib/quran";
import { useWords } from "@/lib/words";
import { Lou7, scoreTone } from "../Lou7/Lou7";
import { MiniLou7, SouwarWall } from "../Souwar/Souwar";
import { HIFD_WORDS } from "../words";
import { TasmiaItem } from "../TasmiaSession/TasmiaSession";
import { TasmiaModal, loadPlanCached } from "../TasmiaModal/TasmiaModal";
import { HifdPlanModal } from "../HifdPlanModal/HifdPlanModal";
import { HifdSurahForm, SurahFormTarget } from "../HifdSurahForm/HifdSurahForm";
import { Select } from "@/components/common/Select/Select";
import { useToast } from "@/components/common/Toast/Toast";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import styles from "./HifdView.module.css";

const range = (surah: number, from: number, to: number): TasmiaItem[] =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => ({ surah, ayah: from + i }));

type SortKey = "mushaf" | "progress" | "due" | "score";
type FilterKey = "all" | "due" | "weak" | "done";
const QURAN_AYAT = 6236;
const isWeak = (h: HifdSurah) => (h.avgScore != null && h.avgScore < 80) || (h.weak?.length ?? 0) > 0;
/** N-khtaro n ayat 3achwa2iya mn l-7ifd kaml (bla tekrar) */
const pickRandom = (list: HifdSurah[], n: number): TasmiaItem[] => {
  const pool = list.flatMap((h) => range(h.surah, h.fromAyah, h.toAyah));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n).sort((a, b) => a.surah - b.surah || a.ayah - b.ayah);
};

export const HifdView = () => {
  const { t, surahName, lang } = useI18n(), w = useWords(HIFD_WORDS);
  const toast = useToast();
  const [form, setForm] = useState<SurahFormTarget | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("mushaf");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [menu, setMenu] = useState<number | null>(null);
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [playKey, setPlayKey] = useState<string | null>(null);
  const [today, setToday] = useState<HifdToday | null>(null);
  const [surahs, setSurahs] = useState<HifdSurah[]>([]);
  const [session, setSession] = useState<{ items: TasmiaItem[]; title: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [playAyah, setPlayAyah] = useState(0);
  const [planOpen, setPlanOpen] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  const reload = useCallback(() => {
    Promise.all([hifdService.today(), hifdService.summary()])
      .then(([td, s]) => { setToday(td); setSurahs(s); setFailed(false); })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([hifdService.today(), hifdService.summary()])
      .then(([td, s]) => { if (alive) { setToday(td); setSurahs(s); } })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; audio.current?.pause(); };
  }, []);

  // N-sem3o ayat wa7da mor wa7da (Sabaq wla sourate mn l-programme)
  const playRange = (key: string, surah: number, from: number, to: number) => {
    if (playKey === key) { audio.current?.pause(); setPlayKey(null); return; }
    let ayah = from;
    if (!audio.current) audio.current = new Audio();
    audio.current.pause();
    audio.current.onended = () => {
      ayah += 1;
      const el = audio.current;
      if (!el || ayah > to) { setPlayKey(null); return; }
      setPlayAyah(ayah);
      el.src = ayahAudioUrl(surah, ayah, DEFAULT_RECITER);
      el.play().catch(() => setPlayKey(null));
    };
    audio.current.src = ayahAudioUrl(surah, ayah, DEFAULT_RECITER);
    setPlayKey(key); setPlayAyah(ayah);
    audio.current.play().catch(() => setPlayKey(null));
  };
  const playSabaq = () => { const sb = today?.sabaq; if (sb) playRange("sabaq", sb.surah, sb.fromAyah, sb.toAyah); };

  const removeSurah = async (surah: number) => {
    try {
      await hifdService.removeSurah(surah);
      if (playKey === `s${surah}`) { audio.current?.pause(); setPlayKey(null); }
      setConfirmDel(null); setMenu(null);
      toast(t("hifd.deleted"));
      reload();
    } catch { toast(t("common.error"), "error"); }
  };
  const resetSurah = async (surah: number) => {
    try {
      await hifdService.resetSurah(surah);
      setMenu(null);
      toast(t("hifd.resetDone"));
      reload();
    } catch { toast(t("common.error"), "error"); }
  };

  // L-liste dyal s-souwar: ba7t + filtre + tartib
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = surahs.filter((h) => {
      const s = getSurah(h.surah);
      if (q && !(`${h.surah} ${s.translit} ${s.fr} ${s.en} ${s.ar}`.toLowerCase().includes(q))) return false;
      if (filter === "due") return h.due > 0;
      if (filter === "weak") return isWeak(h);
      if (filter === "done") return h.count >= s.verses;
      return true;
    });
    const pct = (h: HifdSurah) => h.count / getSurah(h.surah).verses;
    return [...list].sort((a, b) =>
      sort === "progress" ? pct(b) - pct(a) || a.surah - b.surah
        : sort === "due" ? b.due - a.due || a.surah - b.surah
          : sort === "score" ? (a.avgScore ?? 101) - (b.avgScore ?? 101) || a.surah - b.surah
            : a.surah - b.surah);
  }, [surahs, query, filter, sort]);

  const onPlanSaved = (p: HifdPlan) => {
    loadPlanCached(true);
    setToday((td) => (td ? { ...td, plan: p } : td));
    reload();
  };

  if (!today && failed) {
    return <div className={styles.fail}><p>{w("failed")}</p><button type="button" className="btn-gold" onClick={reload}>{t("error.retry")}</button></div>;
  }
  if (!today) {
    return (
      <div className={styles.page}>
        <div className={styles.skelHero} />
        <div className={styles.skelRow}><span /><span /></div>
      </div>
    );
  }

  const { plan, sabaq } = today;
  const scored = surahs.filter((s) => s.avgScore != null);
  const avg = scored.length ? Math.round(scored.reduce((s, x) => s + (x.avgScore ?? 0) * x.count, 0) / scored.reduce((s, x) => s + x.count, 0)) : 0;
  const weakItems: TasmiaItem[] = surahs.flatMap((h) => (h.weak ?? []).map((ayah) => ({ surah: h.surah, ayah })));
  const drills = [
    { k: "random", icon: Shuffle, on: today.memorized > 0, n: 0, items: () => pickRandom(surahs, 7) },
    { k: "weak", icon: Flame, on: weakItems.length > 0, n: weakItems.length, items: () => weakItems },
    { k: "all", icon: ListChecks, on: shown.length > 0, n: 0, items: () => shown.flatMap((h) => range(h.surah, h.fromAyah, h.toAyah)) },
  ];
  // Lemsa 3la lou7 sghir: soura kayna -> n-7ellou l-actions dyalha f l-liste, jdida -> l-form dyalha
  const pickTablet = (surah: number, has: boolean) => {
    if (!has) { setForm({ kind: "add", surah }); return; }
    setQuery(""); setFilter("all"); setConfirmDel(null); setMenu(surah);
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`hifd-${surah}`)?.scrollIntoView({ behavior: "smooth", block: "center" })));
  };

  return (
    <div className={styles.page} data-flow>
      <Lou7 today={today} avg={avg} playAyah={playKey === "sabaq" ? playAyah : 0} onListen={playSabaq} onPlan={() => setPlanOpen(true)} onAdd={() => setForm({ kind: "add" })}
        onRecite={() => { if (sabaq) setSession({ items: range(sabaq.surah, sabaq.fromAyah, sabaq.toAyah), title: t("hifd.sabaq") }); }}
        onReview={(list, title) => setSession({ items: list, title })} />

      {/* ===== Entraînements: test mfaje2, nu9at d-du3f, kolchi ===== */}
      <section>
        <h2 className={styles.h2}>{t("hifd.quick.title")}</h2>
        <div className={styles.drills} data-bare>
          {drills.map((d) => (
            <button key={d.k} type="button" className={styles.drill} disabled={!d.on} onClick={() => setSession({ items: d.items(), title: t(`hifd.quick.${d.k}` as DictKey) })}>
              <d.icon size={24} aria-hidden /><span><strong>{t(`hifd.quick.${d.k}` as DictKey)}{d.n ? <em>{d.n}</em> : null}</strong><small>{t(`hifd.quick.${d.k}.desc` as DictKey, { n: Math.min(7, today.memorized) })}</small></span>
            </button>
          ))}
        </div>
      </section>

      {/* ===== Souwar ===== */}
      <section>
        <div className={styles.sectionHead}>
          <div><h2 className={styles.h2}>{w("wall")}</h2><p className={styles.wallText}>{w("wallText")}</p></div>
          <button className="btn-ghost" onClick={() => setForm({ kind: "add" })}><Plus size={16} /> {t("hifd.add")}</button>
        </div>
        <p className={styles.coverage} data-bare>
          <span className={styles.covBar}><i style={{ transform: `scaleX(${Math.min(1, today.memorized / QURAN_AYAT)})` }} /></span>
          {t("hifd.coverage", { pct: `${((today.memorized / QURAN_AYAT) * 100).toLocaleString(lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 1 })}%` })}
        </p>
        <SouwarWall surahs={surahs} onPick={pickTablet} />
        {surahs.length > 0 && <h3 className={styles.h3}>{t("hifd.surahs")} <small>{surahs.length}</small></h3>}

        {surahs.length === 0 ? (
          <p className={styles.none}><strong>{t("hifd.none.title")}</strong> {t("hifd.quick.add.desc")}</p>
        ) : (
          <>
            <div className={styles.toolbar}>
              <label className={styles.search}>
                <Search size={16} />
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("hifd.search")} aria-label={t("hifd.search")} />
                {query && <button type="button" onClick={() => setQuery("")} aria-label="✕"><X size={14} /></button>}
              </label>
              <Select className={styles.sortSel} value={sort} onChange={(v) => setSort(v as SortKey)} ariaLabel={t("hifd.sort")} searchable={false}
                options={(["mushaf", "progress", "due", "score"] as SortKey[]).map((k) => ({ value: k, label: t(`hifd.sort.${k}` as DictKey) }))} />
            </div>
            <div className={styles.filters} role="tablist" data-bare>
              {(["all", "due", "weak", "done"] as FilterKey[]).map((f) => (
                <button key={f} type="button" role="tab" aria-selected={filter === f} className={`${styles.fChip} ${filter === f ? styles.fOn : ""}`} onClick={() => setFilter(f)}>
                  {t(`hifd.filter.${f}` as DictKey)}
                </button>
              ))}
            </div>

            {shown.length === 0 ? <p className={`glass-panel ${styles.noMatch}`}>{t("hifd.filter.none")}</p> : (
              <div className={styles.surahGrid} data-bare>
                {shown.map((h) => {
                  const s = getSurah(h.surah);
                  const open = menu === h.surah;
                  const asking = confirmDel === h.surah;
                  const pKey = `s${h.surah}`;
                  return (
                    <div key={h.surah} id={`hifd-${h.surah}`} className={`${styles.surahCard} ${open ? styles.cardOpen : ""}`}>
                      <div className={styles.cardMain}>
                        <MiniLou7 item={h} />
                        <div className={styles.sInfo}>
                          <strong>{surahName(s)}</strong>
                          <small>{h.fromAyah === h.toAyah ? w("one", { a: h.fromAyah }) : w("range", { a: h.fromAyah, b: h.toAyah })}, {h.count}/{s.verses}</small>
                          <span className={styles.badges}>
                            {h.avgScore != null && <i style={{ color: scoreTone(h.avgScore) }}>{t("hifd.avg", { n: h.avgScore })}</i>}
                            {h.due > 0 && <i className={styles.due}>{t("profile.hifd.due", { n: h.due })}</i>}
                            {(h.weak?.length ?? 0) > 0 && <i style={{ color: "#ff9d8f" }}>{t("hifd.act.weak")}: {h.weak?.length}</i>}
                          </span>
                        </div>
                        <span className={`quran-text ${styles.sAr}`}>{s.ar}</span>
                        <button className="icon-btn" title={t("hifd.surah.tasmia")} aria-label={t("hifd.surah.tasmia")}
                          onClick={() => setSession({ items: range(h.surah, h.fromAyah, h.toAyah), title: surahName(s) })}>
                          <Mic size={17} />
                        </button>
                        <button className={`icon-btn ${open ? styles.moreOn : ""}`} title={t("hifd.act.more")} aria-label={t("hifd.act.more")} aria-expanded={open}
                          onClick={() => { setMenu(open ? null : h.surah); setConfirmDel(null); }}>
                          <MoreHorizontal size={17} />
                        </button>
                      </div>
                      {open && (
                        <div className={styles.actions}>
                          {asking ? (
                            <div className={styles.confirm}>
                              <span>{t("hifd.confirm.delete", { name: surahName(s) })}</span>
                              <button className={styles.danger} onClick={() => removeSurah(h.surah)}><Trash2 size={14} /> {t("hifd.confirm.yes")}</button>
                              <button className={styles.act} onClick={() => setConfirmDel(null)}>{t("hifd.confirm.no")}</button>
                            </div>
                          ) : (
                            <>
                              <button className={styles.act} onClick={() => playRange(pKey, h.surah, h.fromAyah, h.toAyah)}>
                                {playKey === pKey ? <Pause size={14} /> : <Headphones size={14} />} {t("hifd.act.listen")}
                              </button>
                              <Link className={styles.act} href={quranHref(h.surah, h.fromAyah)} onClick={() => setQuranGoto(h.surah, h.fromAyah)}><BookOpenText size={14} /> {t("hifd.act.read")}</Link>
                              {(h.weak?.length ?? 0) > 0 && (
                                <button className={styles.act} onClick={() => setSession({ items: (h.weak ?? []).map((ayah) => ({ surah: h.surah, ayah })), title: `${surahName(s)}, ${t("hifd.act.weak")}` })}>
                                  <Flame size={14} /> {t("hifd.act.weak")}
                                </button>
                              )}
                              <button className={styles.act} onClick={() => { setForm({ kind: "edit", item: h }); setMenu(null); }}><Pencil size={14} /> {t("hifd.act.edit")}</button>
                              <button className={styles.act} onClick={() => resetSurah(h.surah)}><RotateCcw size={14} /> {t("hifd.act.reset")}</button>
                              <button className={`${styles.act} ${styles.actDanger}`} onClick={() => setConfirmDel(h.surah)}><Trash2 size={14} /> {t("hifd.act.delete")}</button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      <HifdSurahForm target={form} existing={surahs} onClose={() => setForm(null)} onSaved={reload} />
      <TasmiaModal open={!!session} items={session?.items ?? []} title={session?.title} onClose={() => setSession(null)} onDone={reload} />
      <HifdPlanModal open={planOpen} plan={plan} onClose={() => setPlanOpen(false)} onSaved={onPlanSaved} onWiped={reload} />
    </div>
  );
};