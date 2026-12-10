"use client";

// Page dyal l-7ifd: plan dyal l-youm (Sabaq + mouraja3a), tasmi3 b s-sawt, programme configurable
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Brain, CalendarCheck, Gauge, Mic, Pause, Play, Settings2, Sparkles, Target, Layers, Plus, MoreHorizontal, Search, Shuffle, Flame,
  ListChecks, Pencil, RotateCcw, Trash2, BookOpenText, Headphones, X,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { HifdPlan, HifdSurah, HifdToday, ReviewGroup, hifdService } from "@/services/api/khatmaService";
import { ayahAudioUrl, DEFAULT_RECITER } from "@/services/quran/quranText";
import { getSurah } from "@/lib/quran";
import { KhatmaOrb3D } from "@/components/three/KhatmaOrb3D/KhatmaOrb3D";
import { CountUp, Magnetic } from "@/components/common/Motion/Motion";
import { ProgressRing } from "@/components/common/ProgressRing/ProgressRing";
import { TasmiaItem } from "../TasmiaSession/TasmiaSession";
import { TasmiaModal, loadPlanCached } from "../TasmiaModal/TasmiaModal";
import { HifdPlanModal } from "../HifdPlanModal/HifdPlanModal";
import { HifdSurahForm, SurahFormTarget } from "../HifdSurahForm/HifdSurahForm";
import { Select } from "@/components/common/Select/Select";
import { useToast } from "@/components/common/Toast/Toast";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import styles from "./HifdView.module.css";
import { sd } from "@/lib/reveal";

const EASE = [0.22, 1, 0.36, 1] as const;
const fadeUp = {
  // transform b string -> framer kay-animi b WAAPI (compositor), machi JS f kol frame
  hidden: { opacity: 0, transform: "translateY(26px)" },
  show: (i: number) => ({ opacity: 1, transform: "translateY(0px)", transition: { delay: sd(i * 0.08), duration: 0.8, ease: EASE } }),
};

const GROUP_TONE: Record<ReviewGroup, string> = { WEAK: "#ff9d8f", DUE: "#ecd08a", SABQI: "#5fd3a0", MANZIL: "#9fc3ff" };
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

const scoreTone = (s: number | null) => (s == null ? "var(--text-dim)" : s >= 90 ? "#5fd3a0" : s >= 70 ? "#ecd08a" : "#ff9d8f");

export const HifdView = () => {
  const { t, surahName, lang } = useI18n();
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
  const [planOpen, setPlanOpen] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  const reload = useCallback(() => {
    Promise.all([hifdService.today(), hifdService.summary()])
      .then(([td, s]) => { setToday(td); setSurahs(s); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([hifdService.today(), hifdService.summary()])
      .then(([td, s]) => { if (alive) { setToday(td); setSurahs(s); } })
      .catch(() => { /* ignore */ });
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
      el.src = ayahAudioUrl(surah, ayah, DEFAULT_RECITER);
      el.play().catch(() => setPlayKey(null));
    };
    audio.current.src = ayahAudioUrl(surah, ayah, DEFAULT_RECITER);
    setPlayKey(key);
    audio.current.play().catch(() => setPlayKey(null));
  };
  const playSabaq = () => { const sb = today?.sabaq; if (sb) playRange("sabaq", sb.surah, sb.fromAyah, sb.toAyah); };
  const playing = playKey === "sabaq";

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

  if (!today) {
    return (
      <div className={styles.page}>
        <div className={styles.skelHero} />
        <div className={styles.skelRow}><span /><span /></div>
      </div>
    );
  }

  const { plan, items, sabaq } = today;
  const remaining = items.length;
  const goal = today.doneToday + remaining;
  const dailyPct = goal ? (today.doneToday / goal) * 100 : 100;
  const scored = surahs.filter((s) => s.avgScore != null);
  const avg = scored.length ? Math.round(scored.reduce((s, x) => s + (x.avgScore ?? 0) * x.count, 0) / scored.reduce((s, x) => s + x.count, 0)) : 0;

  const weakItems: TasmiaItem[] = surahs.flatMap((h) => (h.weak ?? []).map((ayah) => ({ surah: h.surah, ayah })));
  const weakCount = weakItems.length;
  const groups = (plan.method === "MANZIL" ? ["SABQI", "MANZIL"] : ["WEAK", "DUE"]) as ReviewGroup[];

  const stats = [
    { icon: Brain, label: t("hifd.stat.memorized"), value: today.memorized, suffix: "" },
    { icon: Target, label: t("hifd.stat.due"), value: today.dueTotal, suffix: "" },
    { icon: CalendarCheck, label: t("hifd.stat.done"), value: today.doneToday, suffix: "" },
    { icon: Gauge, label: t("hifd.stat.avg"), value: avg, suffix: "%" },
  ];

  return (
    <div className={styles.page} data-flow>
      {/* ===== Hero ===== */}
      <section className={styles.heroWrap}>
        <div className={styles.hero} data-hero>
          <span className="fx-morph" aria-hidden />
          <motion.button custom={0} variants={fadeUp} initial="hidden" animate="show" className={styles.planPill} onClick={() => setPlanOpen(true)}>
            {plan.method === "MANZIL" ? <Layers size={14} /> : <Brain size={14} />}
            {t(`plan.method.${plan.method}` as DictKey)} · {t(`plan.preset.${plan.preset}` as DictKey)}
            <Settings2 size={14} />
          </motion.button>
          <motion.h1 custom={1} variants={fadeUp} initial="hidden" animate="show" className={`${styles.title} gold-text`}>
            {t("hifd.title")}
          </motion.h1>
          <motion.p custom={2} variants={fadeUp} initial="hidden" animate="show" className={styles.sub}>{t("hifd.subtitle")}</motion.p>
          <motion.div custom={3} variants={fadeUp} initial="hidden" animate="show" className={styles.ctas}>
            <Magnetic>
              <button className="btn-gold" disabled={!remaining}
                onClick={() => setSession({ items: items.map((i) => ({ surah: i.surah, ayah: i.ayah })), title: t("hifd.queue.title") })}>
                <Mic size={18} /> {remaining ? t("hifd.start", { n: remaining }) : t("hifd.allDone")}
              </button>
            </Magnetic>
            <Magnetic strength={0.25}>
              <button className="btn-ghost" onClick={() => setPlanOpen(true)}><Settings2 size={17} /> {t("hifd.settings")}</button>
            </Magnetic>
          </motion.div>
          <motion.div custom={4} variants={fadeUp} initial="hidden" animate="show" className={styles.stats}>
            {stats.map((s) => (
              <div key={s.label} className={`glass-panel fx-card ${styles.stat}`}>
                <s.icon size={18} />
                <strong><CountUp value={s.value} />{s.suffix && <small>{s.suffix}</small>}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </motion.div>
        </div>

        <motion.div className={styles.orbCol} initial={{ opacity: 0, transform: "scale(0.8) rotate(8deg)" }} animate={{ opacity: 1, transform: "scale(1) rotate(0deg)" }}
          transition={{ duration: 1.4, delay: 0.2, ease: EASE }}>
          <KhatmaOrb3D progress={dailyPct} juz={Math.round((dailyPct / 100) * 30)} accent="#5fd3a0">
            <div className={styles.orbPct}><CountUp value={today.doneToday} /><small>/{goal}</small></div>
            <div className={styles.orbMeta}>{t("hifd.today")}</div>
          </KhatmaOrb3D>
        </motion.div>
      </section>

      {/* ===== Sabaq ===== */}
      <motion.section custom={5} variants={fadeUp} initial="hidden" animate="show" className={`glass-panel nour-border ${styles.sabaq}`}>
        <span className={styles.sabaqGlyph} aria-hidden>۞</span>
        <div className={styles.sabaqTxt}>
          <span className={styles.kicker}><Sparkles size={13} /> {t("hifd.sabaq")}</span>
          {sabaq ? (
            <>
              <h2>{surahName(getSurah(sabaq.surah))} <em>· {sabaq.fromAyah === sabaq.toAyah ? sabaq.fromAyah : `${sabaq.fromAyah} → ${sabaq.toAyah}`}</em></h2>
              <p>{t("hifd.sabaq.desc", { n: sabaq.toAyah - sabaq.fromAyah + 1 })}</p>
            </>
          ) : <p>{t("hifd.sabaq.none")}</p>}
        </div>
        {sabaq && (
          <>
            <span className={`quran-text ${styles.sabaqAr}`}>{getSurah(sabaq.surah).ar}</span>
            <div className={styles.sabaqBtns}>
              <button className="btn-ghost" onClick={playSabaq}>{playing ? <Pause size={16} /> : <Play size={16} />} {t("hifd.sabaq.listen")}</button>
              <button className="btn-gold" onClick={() => setSession({ items: range(sabaq.surah, sabaq.fromAyah, sabaq.toAyah), title: t("hifd.sabaq") })}>
                <Mic size={16} /> {t("hifd.sabaq.tasmia")}
              </button>
            </div>
          </>
        )}
      </motion.section>

      {/* ===== File dyal l-mouraja3a ===== */}
      <section>
        <div className={styles.sectionHead}><h2>{t("hifd.queue.title")}</h2></div>
        {remaining === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`glass-panel ${styles.empty}`}>
            <span className="quran-text">وَرَتِّلِ ٱلْقُرْءَانَ تَرْتِيلًا</span>
            <p>{today.memorized ? t("hifd.queue.empty") : t("hifd.empty.text")}</p>
          </motion.div>
        ) : (
          <div className={styles.groups}>
            {groups.map((g) => {
              const list = items.filter((i) => i.group === g);
              return (
                <article key={g} className={`glass-panel fx-card ${styles.group}`} style={{ ["--tone" as string]: GROUP_TONE[g] }}>
                  <header>
                    <span className={styles.gDot} />
                    <div>
                      <h3>{t(`hifd.group.${g}` as DictKey)} <small>{list.length}</small></h3>
                      <p>{t(`hifd.group.${g}.desc` as DictKey)}</p>
                    </div>
                  </header>
                  {list.length === 0 ? <p className={styles.muted}>—</p> : (
                    <div className={styles.chips}>
                      {list.slice(0, 40).map((i) => (
                        <span key={`${i.surah}:${i.ayah}`} className={styles.chipA} style={{ ["--sc" as string]: scoreTone(i.lastScore) }}
                          title={i.lastScore != null ? `${i.lastScore}%` : ""}>
                          {getSurah(i.surah).translit} {i.ayah}
                        </span>
                      ))}
                      {list.length > 40 && <span className={styles.more}>+{list.length - 40}</span>}
                    </div>
                  )}
                  <button className="btn-ghost" disabled={!list.length}
                    onClick={() => setSession({ items: list.map((i) => ({ surah: i.surah, ayah: i.ayah })), title: t(`hifd.group.${g}` as DictKey) })}>
                    <Mic size={15} /> {t("hifd.group.review")}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ===== Entraînements: zid, test mfaje2, nu9at d-du3f, kolchi ===== */}
      <section>
        <div className={styles.sectionHead}><h2>{t("hifd.quick.title")}</h2></div>
        <div className={styles.workouts} data-stagger>
          <button type="button" className={`glass-panel fx-card ${styles.work} ${styles.workAdd}`} onClick={() => setForm({ kind: "add" })}>
            <span className={styles.wIcon}><Plus size={20} /></span>
            <strong>{t("hifd.add")}</strong>
            <small>{t("hifd.quick.add.desc")}</small>
          </button>
          <button type="button" className={`glass-panel fx-card ${styles.work}`} style={{ ["--tone" as string]: "#9fc3ff" }} disabled={!today.memorized}
            onClick={() => setSession({ items: pickRandom(surahs, 7), title: t("hifd.quick.random") })}>
            <span className={styles.wIcon}><Shuffle size={19} /></span>
            <strong>{t("hifd.quick.random")}</strong>
            <small>{t("hifd.quick.random.desc", { n: Math.min(7, today.memorized) })}</small>
          </button>
          <button type="button" className={`glass-panel fx-card ${styles.work}`} style={{ ["--tone" as string]: "#ff9d8f" }} disabled={!weakCount}
            onClick={() => setSession({ items: weakItems, title: t("hifd.quick.weak") })}>
            <span className={styles.wIcon}><Flame size={19} /></span>
            <strong>{t("hifd.quick.weak")} <em>{weakCount}</em></strong>
            <small>{t("hifd.quick.weak.desc")}</small>
          </button>
          <button type="button" className={`glass-panel fx-card ${styles.work}`} style={{ ["--tone" as string]: "#ecd08a" }} disabled={!shown.length}
            onClick={() => setSession({ items: shown.flatMap((h) => range(h.surah, h.fromAyah, h.toAyah)), title: t("hifd.quick.all") })}>
            <span className={styles.wIcon}><ListChecks size={19} /></span>
            <strong>{t("hifd.quick.all")}</strong>
            <small>{t("hifd.quick.all.desc")}</small>
          </button>
        </div>
      </section>

      {/* ===== Souwar ===== */}
      <section>
        <div className={styles.sectionHead}>
          <h2>{t("hifd.surahs")} {surahs.length > 0 && <small className={styles.headCount}>{surahs.length}</small>}</h2>
          <button className={`btn-ghost ${styles.addHead}`} onClick={() => setForm({ kind: "add" })}><Plus size={16} /> {t("hifd.add")}</button>
        </div>
        <p className={styles.coverage}>
          <span className={styles.covBar}><i style={{ transform: `scaleX(${Math.min(1, today.memorized / QURAN_AYAT)})` }} /></span>
          {t("hifd.coverage", { pct: `${((today.memorized / QURAN_AYAT) * 100).toLocaleString(lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 1 })}%` })}
        </p>

        {surahs.length === 0 ? (
          <div className={`glass-panel ${styles.empty}`}>
            <span className="quran-text">وَلَقَدْ يَسَّرْنَا ٱلْقُرْءَانَ لِلذِّكْرِ</span>
            <p><strong>{t("hifd.none.title")}</strong><br />{t("hifd.quick.add.desc")}</p>
            <button className="btn-gold" onClick={() => setForm({ kind: "add" })}><Plus size={17} /> {t("hifd.add")}</button>
          </div>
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
            <div className={styles.filters} role="tablist">
              {(["all", "due", "weak", "done"] as FilterKey[]).map((f) => (
                <button key={f} type="button" role="tab" aria-selected={filter === f} className={`${styles.fChip} ${filter === f ? styles.fOn : ""}`} onClick={() => setFilter(f)}>
                  {t(`hifd.filter.${f}` as DictKey)}
                </button>
              ))}
            </div>

            {shown.length === 0 ? <p className={`glass-panel ${styles.noMatch}`}>{t("hifd.filter.none")}</p> : (
              <div className={styles.surahGrid}>
                {shown.map((h) => {
                  const s = getSurah(h.surah);
                  const pct = (h.count / s.verses) * 100;
                  const open = menu === h.surah;
                  const asking = confirmDel === h.surah;
                  const pKey = `s${h.surah}`;
                  return (
                    <div key={h.surah} className={`glass-panel nour-border fx-card ${styles.surahCard} ${open ? styles.cardOpen : ""}`}>
                      <div className={styles.cardMain}>
                        <ProgressRing value={pct} size={62} stroke={5} color="#5fd3a0"><span className={styles.ringPct}>{Math.round(pct)}%</span></ProgressRing>
                        <div className={styles.sInfo}>
                          <strong>{surahName(s)}</strong>
                          <small>{h.fromAyah} → {h.toAyah} · {h.count}/{s.verses}</small>
                          <span className={styles.badges}>
                            {h.avgScore != null && <i style={{ color: scoreTone(h.avgScore) }}>{t("hifd.avg", { n: h.avgScore })}</i>}
                            {h.due > 0 && <i className={styles.due}>{t("profile.hifd.due", { n: h.due })}</i>}
                            {(h.weak?.length ?? 0) > 0 && <i style={{ color: "#ff9d8f" }}>{t("hifd.act.weak")} · {h.weak?.length}</i>}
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
                                <button className={styles.act} onClick={() => setSession({ items: (h.weak ?? []).map((ayah) => ({ surah: h.surah, ayah })), title: `${surahName(s)} · ${t("hifd.act.weak")}` })}>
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