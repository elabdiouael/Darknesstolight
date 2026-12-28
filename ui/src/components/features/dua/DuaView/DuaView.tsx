"use client";

// Page dyal d-dou3a: ad3iya mn l-Qur2an w s-Sunna (ba7t, catégories, favoris, 3eddad, Mode Sanctuaire 3D),
// aw9at l-ijaba (m7souba mn aw9at s-salat), adab d-dou3a, w deftar khass (kay-b9a f had l-jihaz).
// L-khizana 3D (lib/three/dua/khizana.ts): kol tasnif = dorj. Kat-7ell dorj -> bra kat-tla3 mno b n-nass, w l-lista t7t kat-tbe3 nefs d-dorj.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search, Heart, Copy, Maximize2, X, Plus, Check, ChevronDown, ChevronLeft, ChevronRight, MailOpen, Trash2, MoonStar, BellRing, Sunset, CalendarHeart,
  ArrowDownToDot, RotateCcw, NotebookPen, ScrollText,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { useToast } from "@/components/common/Toast/Toast";
import { useLocalState } from "@/lib/localStore";
import { DUAS, DUA_CATS, Dua, DuaCat } from "@/lib/duas";
import { FARD, timesForDate } from "@/lib/prayerTimes";
import { DEFAULT_IQAMA, toPrayerInput, useSalatSettings } from "@/lib/salatStore";
import { haptic } from "@/lib/motion/haptics";
import { trOf } from "@/lib/typo";
import { FocusSanctuary3D } from "@/components/three/FocusSanctuary3D/FocusSanctuary3D";
import { L3, pick } from "@/lib/adhkar";
import { Inset, Scene } from "@/components/three/Scene/Scene";
import { useClaim } from "@/components/three/Scene/useClaim";
import theme from "@/components/common/Theme/theme.module.css";
import styles from "./DuaView.module.css";

const loadKhizana = () => import("@/lib/three/dua/khizana").then((m) => m.loadKhizana());
const FAV = 10, BOOK = 11;
/** Ktaba 9sira 3la n-n7as d kol dorj (l-asma2 l-kamla f d-dekka) */
const PLATES: L3[] = [
  { fr: "Toutes", en: "All", ar: "الكل" }, { fr: "Du Coran", en: "Quran", ar: "من القرآن" }, { fr: "Pardon", en: "Forgiveness", ar: "المغفرة" }, { fr: "Guidée", en: "Guidance", ar: "الهداية" },
  { fr: "Protection", en: "Protection", ar: "الحفظ" }, { fr: "Épreuves", en: "Hardship", ar: "الكرب" }, { fr: "Famille", en: "Family", ar: "الأهل" }, { fr: "Savoir", en: "Knowledge", ar: "العلم" },
  { fr: "Quotidien", en: "Daily", ar: "اليومية" }, { fr: "Lumière", en: "Light", ar: "النور" }, { fr: "Favoris", en: "Favourites", ar: "المفضلة" }, { fr: "Carnet", en: "Journal", ar: "دفتري" },
];
const S = {
  hint: { fr: "Touche un tiroir : une lettre en sort.", en: "Tap a drawer: a letter comes out.", ar: "المس دُرجًا: تخرج منه رسالة." },
  read: { fr: "Lire", en: "Read", ar: "اقرأ" },
  write: { fr: "Écrire", en: "Write", ar: "اكتب" },
  noFav: { fr: "Ce tiroir attend tes invocations préférées : touche ♥ sur l'une d'elles.", en: "This drawer is waiting for your favourite duas: tap ♥ on one of them.", ar: "هذا الدرج ينتظر أدعيتك المفضلة: المس ♥ على أحدها." },
} satisfies Record<string, L3>;

const DAY = 86_400_000;
const NO_FAVS: string[] = [];
interface Entry { id: number; text: string; createdAt: string; answeredAt: string | null }
const NO_ENTRIES: Entry[] = [];
const stripAr = (x: string) => x.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ۝]/g, "").replace(/[ٱأإآ]/g, "ا").toLowerCase();

export const DuaView = () => {
  const { t, lang, formatDate } = useI18n();
  const toast = useToast();
  const [favs, setFavs] = useLocalState<string[]>("ltd.dua.fav", NO_FAVS);
  const [journal, setJournal] = useLocalState<Entry[]>("ltd.dua.journal", NO_ENTRIES);
  const [settings] = useSalatSettings();
  const [cat, setCat] = useState<DuaCat | "all">("all");
  const [query, setQuery] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [focus, setFocus] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const locale = lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR";

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(id); }, []);

  const [unfolded, setUnfolded] = useState<string | null>(null);
  const tr = (d: Dua) => trOf(d, lang);
  const shown = useMemo(() => {
    const q = stripAr(query.trim());
    return DUAS.filter((d) => (cat === "all" || d.cats.includes(cat)) && (!favOnly || favs.includes(d.id))
      && (!q || stripAr(d.ar).includes(q) || d.fr.toLowerCase().includes(q) || d.en.toLowerCase().includes(q) || d.src.toLowerCase().includes(q)));
  }, [cat, query, favOnly, favs]);

  const toggleFav = (id: string) => setFavs((l) => (l.includes(id) ? l.filter((x) => x !== id) : [id, ...l]));
  const copy = async (d: Dua) => {
    const text = `${d.ar}${lang === "ar" ? "" : `\n\n${tr(d)}`}\n\n— ${lang === "ar" ? d.srcAr : d.src}`;
    try { await navigator.clipboard.writeText(text); toast(t("common.copied")); } catch { /* bloqué */ }
  };
  const bump = (id: string) => setCounts((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));

  // Dou3a dyal l-la7da: kaytbeddel 4 merrat f n-nhar
  const moment = DUAS[(Math.floor(now / DAY) * 4 + Math.floor(new Date(now).getHours() / 6)) % DUAS.length];

  // ---------- Aw9at l-ijaba (mn aw9at s-salat) ----------
  const input = toPrayerInput(settings);
  const base = new Date(now);
  const yT = timesForDate(new Date(now - DAY), input), tT = timesForDate(base, input), nT = timesForDate(new Date(now + DAY), input);
  const fmt = (ms: number | null | undefined) => ms == null ? "—" : new Date(ms).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: !settings.h24, timeZone: input.timeZone });
  const ms = (x: Date | null | undefined) => x?.getTime() ?? null;
  const fajrToday = ms(tT.fajr), beforeFajr = fajrToday != null && now < fajrToday;
  const nightStart = beforeFajr ? ms(yT.maghrib) : ms(tT.maghrib);
  const nightEnd = beforeFajr ? fajrToday : ms(nT.fajr);
  const thirdStart = nightStart != null && nightEnd != null ? nightStart + ((nightEnd - nightStart) * 2) / 3 : null;
  const seq = [...FARD.map((p) => ({ p, at: ms(tT[p]) })), { p: "fajr" as const, at: ms(nT.fajr) }].filter((e): e is { p: typeof FARD[number]; at: number } => e.at != null);
  const nextAdhan = seq.find((e) => e.at > now);
  const lastAdhan = [...seq].reverse().find((e) => e.at <= now);
  const betweenNow = !!lastAdhan && now - lastAdhan.at < (settings.iqama[lastAdhan.p] ?? DEFAULT_IQAMA[lastAdhan.p]) * 60_000;
  const maghrib = ms(tT.maghrib), asr = ms(tT.asr);
  const isFriday = base.getDay() === 5;
  const times: { icon: React.ElementType; title: DictKey; desc: string; active: boolean }[] = [
    { icon: MoonStar, title: "dua.times.lastThird", desc: t("dua.times.lastThird.d", { from: fmt(thirdStart), to: fmt(nightEnd) }), active: thirdStart != null && nightEnd != null && now >= thirdStart && now < nightEnd },
    { icon: BellRing, title: "dua.times.adhan", desc: nextAdhan ? t("dua.times.adhan.d", { p: t(`salat.p.${nextAdhan.p}` as DictKey), time: fmt(nextAdhan.at) }) : "—", active: betweenNow },
    { icon: ArrowDownToDot, title: "dua.times.sujud", desc: t("dua.times.sujud.d"), active: false },
    { icon: CalendarHeart, title: "dua.times.friday", desc: t("dua.times.friday.d", { time: fmt(maghrib) }), active: isFriday && asr != null && maghrib != null && now >= asr && now < maghrib },
    { icon: Sunset, title: "dua.times.iftar", desc: t("dua.times.iftar.d", { time: fmt(maghrib) }), active: maghrib != null && Math.abs(now - maghrib) < 10 * 60_000 },
  ];

  // ---------- Deftar ----------
  const addEntry = () => {
    const text = draft.trim();
    if (!text) return;
    setJournal((l) => [{ id: Date.now(), text, createdAt: new Date().toISOString(), answeredAt: null }, ...l]);
    setDraft("");
  };
  const toggleAnswered = (id: number) => setJournal((l) => l.map((e) => (e.id === id ? { ...e, answeredAt: e.answeredAt ? null : new Date().toISOString() } : e)));
  const removeEntry = (id: number) => setJournal((l) => l.filter((e) => e.id !== id));
  const answered = journal.filter((e) => e.answeredAt).length;

  // ---------- Sanctuaire 3D Focus ----------
  const focused = focus != null ? shown[Math.min(focus, shown.length - 1)] : null;
  const step = (dlt: number) => setFocus((i) => (i == null || shown.length === 0 ? i : (i + dlt + shown.length) % shown.length));

  // ---------- L-khizana ----------
  const top = useRef<HTMLDivElement>(null), book = useRef<HTMLElement>(null), rtl = lang === "ar", Prev = rtl ? ChevronRight : ChevronLeft, Next = rtl ? ChevronLeft : ChevronRight;
  useClaim(top);
  const [atBook, setAtBook] = useState(false), [out, setOut] = useState(true), [li, setLi] = useState<number | null>(null); // null = dou3a d had l-la7da
  const pile = useMemo(() => DUAS.filter((d) => (cat === "all" || d.cats.includes(cat)) && (!favOnly || favs.includes(d.id))), [cat, favOnly, favs]);
  const drawer = atBook ? BOOK : favOnly ? FAV : cat === "all" ? 0 : DUA_CATS.indexOf(cat) + 1;
  const seat = li ?? Math.max(0, pile.findIndex((x) => x.id === moment.id)), letter = atBook ? undefined : pile[Math.min(seat, pile.length - 1)], isMoment = !!letter && letter.id === moment.id && drawer === 0;
  const pull = (i: number) => { setAtBook(i === BOOK); setFavOnly(i === FAV); setCat(i > 0 && i < FAV ? DUA_CATS[i - 1] : "all"); setLi(i === 0 ? null : 0); setQuery(""); setOut(i !== BOOK); };
  const turn = (d: number) => { if (!pile.length) return; setLi((seat + d + pile.length) % pile.length); setOut(true); };
  const read = () => { setQuery(""); setFocus(Math.min(seat, pile.length - 1)); };
  const toBook = () => book.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const onScene = (name: string, v: number) => {
    if (name === "tap:bra") { haptic("open"); read(); }
    else if (name === "tap:dorj") { haptic("open"); if (v === drawer) setOut((o) => !o && v !== BOOK); else pull(v); }
  };
  const scene = (i: Inset) => ({ labels: PLATES.map((l) => pick(l, lang)), open: drawer, text: letter?.ar ?? "", out: out && !!letter, rtl, top: i.top, bottom: i.bottom });
  const drawerName = atBook ? t("dua.journal") : favOnly ? t("dua.favOnly") : t(`dua.cat.${cat}` as DictKey), letterFav = !!letter && favs.includes(letter.id);

  return (
    <div className={`${theme.theme} ${styles.page}`} data-flow>
      {/* ===== L-khizana ===== */}
      <div ref={top}>
        <Scene className={styles.khizana} load={loadKhizana} data={scene} memoKey="ltd.gov.khizana" onEvent={onScene} label={t("dua.title")}
          flat={letter && <span className={styles.flat}><span className="quran-text">{letter.ar}</span></span>}>
          <header className={styles.head} data-over-top>
            <h1>{t("dua.title")}</h1>
            <p className="quran-text">{t("dua.kicker")}</p>
          </header>
          <div className={styles.deck} data-over-bottom>
            <button type="button" className={styles.arrow} onClick={() => turn(-1)} disabled={!letter} aria-label={t("adhkar.prev")}><Prev size={24} /></button>
            <div className={styles.now} key={`${drawer}-${letter?.id}`} aria-live="polite">
              <small>{isMoment ? t("dua.moment") : drawerName}{letter && !isMoment && ` · ${Math.min(seat, pile.length - 1) + 1}/${pile.length}`}</small>
              {letter ? <><p className={rtl ? "quran-text" : ""}>{rtl ? letter.ar : tr(letter)}</p><cite>{rtl ? letter.srcAr : letter.src}</cite></> : <p>{atBook ? t("dua.journal.stats", { n: journal.length - answered, a: answered }) : pick(S.noFav, lang)}</p>}
            </div>
            <button type="button" className={styles.arrow} onClick={() => turn(1)} disabled={!letter} aria-label={t("adhkar.next")}><Next size={24} /></button>
            <div className={styles.dActs}>
              {atBook ? <button type="button" className={styles.main} onClick={toBook}><NotebookPen size={19} /> {pick(S.write, lang)}</button> : (
                <>
                  <button type="button" className={styles.main} onClick={read} disabled={!letter}><MailOpen size={19} /> {pick(S.read, lang)}</button>
                  <button type="button" className={styles.side} data-on={letterFav || undefined} disabled={!letter} onClick={() => { if (letter) { haptic(letterFav ? "tap" : "win"); toggleFav(letter.id); } }} aria-pressed={letterFav} aria-label={t("dua.fav")} title={t("dua.fav")}><Heart size={20} fill={letterFav ? "currentColor" : "none"} /></button>
                  <button type="button" className={styles.side} disabled={!letter} onClick={() => { if (letter) void copy(letter); }} aria-label={t("common.copy")} title={t("common.copy")}><Copy size={19} /></button>
                </>
              )}
            </div>
          </div>
        </Scene>
        <p className={styles.sub} data-bare>{pick(S.hint, lang)} {t("dua.subtitle")}</p>
      </div>

      {/* ===== Aw9at l-ijaba ===== */}
      <section>
        <h2 className={styles.h2}>{t("dua.times")}</h2>
        <ul className={styles.times} data-bare>
          {times.map((x) => (
            <li key={x.title} data-on={x.active || undefined} data-reveal="side">
              <x.icon size={22} strokeWidth={1.7} />
              <span><strong>{t(x.title)}{x.active && <em>{t("dua.times.now")}</em>}</strong><small>{x.desc}</small></span>
            </li>
          ))}
        </ul>
      </section>

      {/* ===== Ad3iya: bra mtwiya, lmesha kat-t7ell ===== */}
      <section>
        <div className={styles.listHead} data-bare>
          <h2 className={styles.h2}>{t("dua.count", { n: shown.length })}</h2>
          <button className={styles.favs} data-on={favOnly || undefined} onClick={() => { setAtBook(false); setLi(0); setFavOnly((v) => !v); }} aria-pressed={favOnly}>
            <Heart size={18} fill={favOnly ? "currentColor" : "none"} /> {t("dua.favOnly")} {favs.length}
          </button>
          <label className={styles.search}>
            <Search size={18} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("dua.search")} aria-label={t("dua.search")} />
            {query && <button onClick={() => setQuery("")} aria-label={t("common.close")}><X size={16} /></button>}
          </label>
        </div>
        <div className={styles.cats} role="tablist" data-bare>
          {(["all", ...DUA_CATS] as const).map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={(e) => { setAtBook(false); setLi(c === "all" ? null : 0); setCat(c); e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); }}>{t(`dua.cat.${c}` as DictKey)}</button>
          ))}
        </div>

        {shown.length === 0 ? <p className={styles.empty}>{t("dua.empty")}</p> : (
          <div className={styles.letters}>
            {shown.map((d, i) => {
              const fav = favs.includes(d.id), isOpen = unfolded === d.id, n = counts[d.id] ?? 0;
              return (
                <article key={d.id} className={styles.letter} data-open={isOpen || undefined} data-land="deal">
                  <button className={styles.face} onClick={() => { haptic(isOpen ? "tap" : "open"); setUnfolded(isOpen ? null : d.id); }} aria-expanded={isOpen}>
                    <span className={styles.tags}>{d.cats.map((c) => <span key={c}>{t(`dua.cat.${c}` as DictKey)}</span>)}</span>
                    <span className={`quran-text ${styles.ar}`}>{d.ar}</span>
                    <span className={styles.crease} aria-hidden><ChevronDown size={18} /></span>
                  </button>
                  <div className={styles.fold} inert={!isOpen}>
                    <div>
                      {lang !== "ar" && <p className={styles.tr}>{tr(d)}</p>}
                      <cite>{lang === "ar" ? d.srcAr : d.src}</cite>
                      <div className={styles.acts}>
                        <button className={styles.counter} data-on={n > 0 || undefined} onClick={() => { haptic("tick"); bump(d.id); }} aria-label={`${t("dua.counter")}: ${n}`}><b key={n}>{n}</b> {t("dua.counter")}</button>
                        <button className={fav ? styles.favOn : ""} onClick={() => { haptic(fav ? "tap" : "win"); toggleFav(d.id); }} aria-pressed={fav} aria-label={t("dua.fav")} title={t("dua.fav")}><Heart size={19} fill={fav ? "currentColor" : "none"} /></button>
                        <button onClick={() => copy(d)} aria-label={t("common.copy")} title={t("common.copy")}><Copy size={19} /></button>
                        <button onClick={() => setFocus(i)} aria-label={t("dua.focus")} title={t("dua.focus")}><Maximize2 size={19} /></button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ===== Deftar + Adab ===== */}
      <div className={styles.row} data-stagger data-lands="door">
        <section ref={book} id="deftar" className={`${theme.slab} ${styles.panel}`}>
          <header className={styles.panelHead}>
            <h2><NotebookPen size={20} /> {t("dua.journal")}</h2>
            <small>{t("dua.journal.stats", { n: journal.length - answered, a: answered })}</small>
          </header>
          <form className={styles.form} onSubmit={(e) => { e.preventDefault(); addEntry(); }}>
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("dua.journal.placeholder")} rows={3} maxLength={600} aria-label={t("dua.journal.placeholder")}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) addEntry(); }} />
            <button className="btn-gold" type="submit" disabled={!draft.trim()}><Plus size={16} /> {t("dua.journal.add")}</button>
          </form>
          <small className={styles.hint}>{t("dua.journal.hint")}</small>
          {journal.length === 0 ? <p className={styles.muted}>{t("dua.journal.empty")}</p> : (
            <ul className={styles.entries}>
              <AnimatePresence initial={false}>
                {journal.map((e) => (
                  <motion.li key={e.id} layout className={`${styles.entry} ${e.answeredAt ? styles.entryDone : ""}`}
                    initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}>
                    <motion.button whileTap={{ scale: 0.8 }} className={`${styles.check} ${e.answeredAt ? styles.checkOn : ""}`} onClick={() => toggleAnswered(e.id)}
                      aria-pressed={!!e.answeredAt} aria-label={t("dua.journal.mark")} title={t("dua.journal.mark")}>
                      {e.answeredAt ? <Check size={15} /> : <RotateCcw size={13} />}
                    </motion.button>
                    <div>
                      <p>{e.text}</p>
                      <small>{formatDate(e.createdAt)}{e.answeredAt && <> · <b>{t("dua.journal.answered")}</b></>}</small>
                    </div>
                    <button className="icon-btn" onClick={() => removeEntry(e.id)} aria-label={t("profile.delete")} title={t("profile.delete")}><Trash2 size={14} /></button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>

        <section className={`${theme.slab} ${styles.panel}`}>
          <header className={styles.panelHead}><h2><ScrollText size={20} /> {t("dua.adab")}</h2></header>
          <ol className={styles.adab}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <li key={n} data-reveal="side">
                <b>{n}</b><span>{t(`dua.adab.${n}` as DictKey)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* ===== Sanctuaire 3D Focus l-Dou'a ===== */}
      <FocusSanctuary3D
        open={!!focused}
        mode="dua"
        position={focused ? { i: Math.min(focus ?? 0, shown.length - 1) + 1, n: shown.length } : undefined}
        arText={focused?.ar ?? ""}
        trText={focused && lang !== "ar" ? tr(focused) : undefined}
        source={focused ? (lang === "ar" ? focused.srcAr : focused.src) : undefined}
        count={focused ? (counts[focused.id] ?? 0) : 0}
        target={33}
        onTap={() => { if (focused) bump(focused.id); }}
        onReset={() => { if (focused) setCounts((c) => ({ ...c, [focused.id]: 0 })); }}
        onPrev={() => step(-1)}
        onNext={() => step(1)}
        onClose={() => setFocus(null)}
      />
    </div>
  );
};