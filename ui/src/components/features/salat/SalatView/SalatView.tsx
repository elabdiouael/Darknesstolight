"use client";

// Page dyal s-salat: aw9at (7sab falaki), 3add tanazoli l s-salat l-jaya, tanbih, qibla, suivi,
// 3alamat n-nhar w l-lil, rak'at, w a7adith.
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, LocateFixed, Settings2, Bell, BellOff, ChevronLeft, ChevronRight, Copy, Minus, Plus, HandHeart, MoonStar, Search } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { useToast } from "@/components/common/Toast/Toast";
import { dayKey } from "@/lib/adhkarStore";
import { CITIES, FARD, METHOD_IDS, MethodId, PRAYERS, PrayerId, timesForDate } from "@/lib/prayerTimes";
import { toPrayerInput, useSalatLog, useSalatSettings } from "@/lib/salatStore";
import { HADITHS_SALAT, HADITH_TOPICS, HadithTopic } from "@/lib/hadithSalat";
import { playAdhan } from "@/lib/adhan";
import { DEFAULT_IQAMA } from "@/lib/salatStore";
import { trOf } from "@/lib/typo";
import { useRugIn } from "@/lib/useRugIn";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import theme from "@/components/common/Theme/theme.module.css";
import { Falak } from "../Falak/Falak";
import { Sajjadat } from "../Sajjadat/Sajjadat";
import { Qibla } from "../Qibla/Qibla";
import { Suivi } from "../Suivi/Suivi";
import { AdhanPanel, AdhanRinging } from "../AdhanPanel/AdhanPanel";
import { Select } from "@/components/common/Select/Select";
import styles from "./SalatView.module.css";

const EASE = [0.22, 1, 0.36, 1] as const;
const DAY = 86_400_000;
const RAKAT: Record<Exclude<PrayerId, "sunrise">, [number, number, number]> = {
  fajr: [2, 2, 0], dhuhr: [4, 4, 2], asr: [0, 4, 0], maghrib: [0, 3, 2], isha: [0, 4, 2],
};

const stripAr = (x: string) => x.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[ٱأإآ]/g, "ا").toLowerCase();

const pad = (n: number) => String(n).padStart(2, "0");

export const SalatView = () => {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [settings, setSettings] = useSalatSettings();
  const salatLog = useSalatLog();
  const page = useRef<HTMLDivElement>(null);
  useRugIn(page, "[data-text]");
  const [now, setNow] = useState(() => Date.now());
  const [panel, setPanel] = useState(false);
  const [locating, setLocating] = useState(false);
  const [hIdx, setHIdx] = useState(() => Math.floor(Date.now() / DAY) % HADITHS_SALAT.length);
  const [hDir, setHDir] = useState(1);
  const [hTopic, setHTopic] = useState<HadithTopic | "all">("all");
  const [hQuery, setHQuery] = useState("");
  const [ringing, setRinging] = useState<{ id: PrayerId; at: number } | null>(null);
  const locale = lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR";

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 20_000); return () => clearInterval(id); }, []);

  const input = toPrayerInput(settings);
  const cityTz = input.timeZone;
  const today = dayKey(new Date(now));

  // 7sab khfif (8 ayam): kayt3awd m3a kol render, l-compilateur dyal React howa li kay-memoizi
  const base = new Date(`${today}T12:00:00`);
  const days = Array.from({ length: 8 }, (_, i) => { const d = new Date(base.getTime() + i * DAY); return { date: d, t: timesForDate(d, input) }; });
  const times = days[0].t, tomorrow = days[1].t, week = days.slice(0, 7);

  const seq = [
    ...PRAYERS.map((id) => ({ id, at: times[id]?.getTime() ?? NaN })),
    { id: "fajr" as PrayerId, at: tomorrow.fajr?.getTime() ?? NaN },
  ].filter((e) => Number.isFinite(e.at));
  const next = seq.find((e) => e.at > now) ?? null;
  const past = seq.filter((e) => e.at <= now);
  const current: PrayerId = past.length ? past[past.length - 1].id : "isha";
  const prevAt = past.length ? past[past.length - 1].at : now - 3_600_000;
  const isFriday = new Date(now).getDay() === 5;
  const pName = (id: PrayerId) => (id === "dhuhr" && isFriday ? t("salat.jumua") : t(`salat.p.${id}` as DictKey));
  const fmt = (d: Date | null | number) => d == null || Number.isNaN(d) ? "—"
    : new Date(d).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: !settings.h24, timeZone: cityTz });

  // ---------- Tanbih: tadkir 9bel l-we9t + l-adhan f l-we9t (ma dam l-onglet m7loul) ----------
  const upcoming = seq.filter((e) => e.id !== "sunrise" && settings.alertFor[e.id] !== false);
  const events = settings.alert ? [
    ...upcoming.map((e) => ({ kind: "adhan", id: e.id, fire: e.at, at: e.at })),
    ...(settings.preMin > 0 ? upcoming.map((e) => ({ kind: "pre", id: e.id, fire: e.at - settings.preMin * 60_000, at: e.at })) : []),
  ].filter((e) => e.fire > now).sort((x, y) => x.fire - y.fire) : [];
  const alertKey = events[0] ? `${events[0].kind}:${events[0].id}:${events[0].fire}:${events[0].at}` : "";
  const sound = { voice: settings.voice, fajrVoice: settings.fajrVoice, volume: settings.volume, customUrl: settings.customUrl, fadeIn: settings.fadeIn, vibrate: settings.vibrate, preMin: settings.preMin };
  const soundKey = JSON.stringify(sound);
  useEffect(() => {
    if (!alertKey) return;
    const [kind, id, fire, at] = alertKey.split(":");
    const ms = Number(fire) - Date.now();
    if (ms <= 0 || ms > 2_000_000_000) return;
    const cfg = JSON.parse(soundKey) as typeof sound;
    const timer = setTimeout(() => {
      const name = t(`salat.p.${id}` as DictKey);
      if (kind === "pre") {
        toast(t("adhan.pre.toast", { p: name, n: cfg.preMin }));
      } else {
        const title = t("salat.alert.title", { p: name });
        playAdhan(id === "fajr" && cfg.fajrVoice !== "same" ? cfg.fajrVoice : cfg.voice, { volume: cfg.volume, customUrl: cfg.customUrl, fadeIn: cfg.fadeIn });
        if (cfg.vibrate) { try { navigator.vibrate?.([300, 150, 300, 150, 600]); } catch { /* ma-kaynch */ } }
        try { if (Notification.permission === "granted") new Notification(title, { body: t("salat.alert.body") }); } catch { /* ma-kaynch */ }
        setRinging({ id: id as PrayerId, at: Number(at) });
      }
      setNow(Date.now());
    }, ms);
    return () => clearTimeout(timer);
  }, [alertKey, soundKey, t, toast]);

  const toggleAlert = async () => {
    if (!settings.alert) {
      try { if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission(); } catch { /* ignore */ }
    }
    setSettings({ alert: !settings.alert });
  };

  const locate = () => {
    if (!navigator.geolocation) { toast(t("salat.locateError"), "error"); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setSettings({ coords: { lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4) } }); setLocating(false); },
      () => { toast(t("salat.locateError"), "error"); setLocating(false); },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };

  // ---------- 3alamat n-nhar w l-lil ----------
  const sunrise = times.sunrise?.getTime(), maghrib = times.maghrib?.getTime(), fajrNext = tomorrow.fajr?.getTime();
  const night = maghrib && fajrNext ? fajrNext - maghrib : null;
  const dayLen = sunrise && maghrib ? maghrib - sunrise : null;
  const extras: { label: DictKey; value: string }[] = [
    { label: "salat.extra.duha", value: fmt(sunrise ? sunrise + 15 * 60_000 : null) },
    { label: "salat.extra.zawal", value: fmt(times.dhuhr) },
    { label: "salat.extra.midnight", value: fmt(maghrib && night ? maghrib + night / 2 : null) },
    { label: "salat.extra.lastThird", value: fmt(maghrib && night ? maghrib + (night * 2) / 3 : null) },
    { label: "salat.extra.dayLength", value: dayLen ? `${Math.floor(Math.round(dayLen / 60_000) / 60)} h ${pad(Math.round(dayLen / 60_000) % 60)}` : "—" },
  ];

  const hijri = useMemo(() => {
    try { return new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, { day: "numeric", month: "long", year: "numeric" }).format(new Date(now)); }
    catch { return ""; }
  }, [locale, now]);
  const gregorian = new Date(now).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });

  const doneToday = FARD.filter((p) => salatLog.has(today, p)).length;
  const last7 = Array.from({ length: 7 }, (_, i) => new Date(now - (6 - i) * DAY));
  const hadith = HADITHS_SALAT[hIdx];
  const moveHadith = (d: number) => { setHDir(d); setHIdx((i) => (i + d + HADITHS_SALAT.length) % HADITHS_SALAT.length); };
  const copyHadith = async (h: typeof hadith) => {
    const tr = lang === "ar" ? "" : `\n\n${lang === "en" ? h.en : h.fr}`;
    try { await navigator.clipboard.writeText(`${h.ar}${tr}\n\n— ${lang === "ar" ? h.srcAr : h.src}`); toast(t("common.copied")); } catch { /* bloqué */ }
  };
  const hq = stripAr(hQuery.trim());
  const shownHadiths = HADITHS_SALAT.filter((h) => (hTopic === "all" || h.topic === hTopic)
    && (!hq || stripAr(h.ar).includes(hq) || h.fr.toLowerCase().includes(hq) || h.en.toLowerCase().includes(hq) || h.src.toLowerCase().includes(hq)));
  const place = settings.coords ? `${t("salat.myPosition")} (${settings.coords.lat.toFixed(2)}, ${settings.coords.lng.toFixed(2)})` : lang === "ar" ? input.labelAr : input.label;

  return (
    <div className={`${theme.theme} ${styles.page}`} data-flow ref={page}>
      {/* ===== L-3onwan + falak (24 h, 3D) ===== */}
      <section className={styles.hero}>
        <div className={styles.heroTxt} data-bare data-text>
          <h1 className={styles.title}>{t("salat.title")}</h1>
          <p className={`quran-text ${styles.kicker}`}>{t("salat.kicker")}</p>
          <p className={styles.dates} data-text><span>{gregorian}</span>{hijri && <span>{hijri}</span>}</p>
          <button className={styles.place} data-text onClick={() => setPanel(true)}><MapPin size={17} /> {place}</button>
          {/* F tilifoun .heroTxt = display: contents (ma-3endou-ch blassa): kol wa7da b data-text dyalha bach l-bsat y-7eyyed mn fo9ha */}
          <div className={styles.heroBtns} data-text>
            <button className={settings.alert ? "btn-gold" : "btn-ghost"} onClick={toggleAlert} aria-pressed={settings.alert}>
              {settings.alert ? <Bell size={16} /> : <BellOff size={16} />} {t("salat.alert")}
            </button>
            <button className={`btn-ghost ${panel ? styles.on : ""}`} onClick={() => setPanel((v) => !v)} aria-expanded={panel}>
              <Settings2 size={16} /> {t("salat.settings")}
            </button>
          </div>
        </div>
        <Falak times={times} now={now} next={next} prevAt={prevAt} current={current} name={pName} fmt={fmt} done={(p) => p !== "sunrise" && salatLog.has(today, p)} />
      </section>

      {/* ===== Réglages ===== */}
      <AnimatePresence initial={false}>
        {panel && (
          <motion.section className={styles.settingsWrap} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <div className={`${theme.slab} ${styles.settings}`}>
              <div className={styles.field}>
                <label htmlFor="salat-city">{t("salat.location")}</label>
                <div className={styles.fieldRow}>
                  <Select id="salat-city" value={settings.coords ? "" : settings.cityId}
                    onChange={(v) => { const c = CITIES.find((x) => x.id === v); if (c) setSettings({ cityId: c.id, coords: null, method: c.method }); }}
                    options={[...(settings.coords ? [{ value: "", label: t("salat.myPosition") }] : []), ...CITIES.map((c) => ({ value: c.id, label: lang === "ar" ? c.ar : c.name }))]} />
                  <button className="btn-ghost" onClick={locate} disabled={locating}><LocateFixed size={15} /> {locating ? t("salat.locating") : t("salat.locate")}</button>
                </div>
              </div>
              <div className={styles.field}>
                <label htmlFor="salat-method">{t("salat.method")}</label>
                <Select id="salat-method" value={settings.method} onChange={(v) => setSettings({ method: v as MethodId })} searchable={false}
                  options={METHOD_IDS.map((m) => ({ value: m, label: t(`salat.method.${m}` as DictKey) }))} />
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>{t("salat.asr")}</span>
                <div className={styles.segs}>
                  {(["standard", "hanafi"] as const).map((a) => (
                    <button key={a} className={settings.asr === a ? styles.segOn : ""} onClick={() => setSettings({ asr: a })} aria-pressed={settings.asr === a}>{t(`salat.asr.${a}` as DictKey)}</button>
                  ))}
                </div>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>{t("salat.offsets")}</span>
                <div className={styles.offsets}>
                  {FARD.map((p) => {
                    const v = settings.offsets[p] ?? 0;
                    const set = (n: number) => setSettings({ offsets: { ...settings.offsets, [p]: Math.max(-30, Math.min(30, n)) } });
                    return (
                      <div key={p} className={styles.offset}>
                        <small>{t(`salat.p.${p}` as DictKey)}</small>
                        <div>
                          <button onClick={() => set(v - 1)} aria-label={`${t(`salat.p.${p}` as DictKey)} −1`}><Minus size={13} /></button>
                          <b>{v > 0 ? `+${v}` : v}</b>
                          <button onClick={() => set(v + 1)} aria-label={`${t(`salat.p.${p}` as DictKey)} +1`}><Plus size={13} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className={styles.field}>
                <div className={styles.fieldRow}>
                  <button className={`btn-ghost ${settings.h24 ? styles.on : ""}`} onClick={() => setSettings({ h24: !settings.h24 })} aria-pressed={settings.h24}>{t("salat.h24")}</button>
                </div>
                <small className={styles.hint}>{t("salat.alert.hint")}</small>
              </div>
              <p className={styles.note}>{t("salat.note")}</p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ===== 5 sajjadat: lmes wa7da mli tselli ===== */}
      <section data-text>
        <SectionHead title={t("salat.today")} sub={t("salat.tracker.today", { n: doneToday })} />
        <Sajjadat times={times} now={now} current={current} nextId={next?.at === (next && times[next.id]?.getTime()) ? next?.id : undefined} name={pName} fmt={fmt}
          done={(p) => salatLog.has(today, p)} onToggle={(p) => salatLog.toggle(today, p)}
          iqama={settings.showIqama ? (p, ms) => fmt(ms + (settings.iqama[p] ?? DEFAULT_IQAMA[p]) * 60_000) : undefined} />
        <div className={styles.links}>
          <Link href="/adhkar/salat" className="btn-ghost"><HandHeart size={16} /> {t("salat.afterAdhkar")}</Link>
          <Link href="/nawafil" className="btn-ghost"><MoonStar size={16} /> {t("salat.toNawafil")}</Link>
        </div>
      </section>

      {/* ===== Qibla + suivi ===== */}
      <div className={styles.duo} data-text>
        <Qibla lat={input.lat} lng={input.lng} />
        <Suivi days={last7} today={today} now={now} times={times} locale={locale} streak={salatLog.streak} has={salatLog.has} toggle={salatLog.toggle} />
      </div>

      {/* ===== 3alamat n-nhar w l-lil ===== */}
      <section data-text>
        <SectionHead title={t("salat.extra")} />
        <dl className={styles.extras}>
          {extras.map((e) => <div key={e.label}><dt>{t(e.label)}</dt><dd>{e.value}</dd></div>)}
        </dl>
      </section>

      {/* ===== Adhan ===== */}
      <AdhanPanel settings={settings} onChange={setSettings} />

      {/* ===== Hadith dyal l-yawm ===== */}
      <section id="hadith" className={styles.hadithDay} data-text>
        <header>
          <h2>{t("salat.hadith.today")}</h2>
          <div className={styles.hNav}>
            <button className="icon-btn" onClick={() => moveHadith(-1)} aria-label={t("salat.hadith.prev")}><ChevronLeft size={17} className={styles.flip} /></button>
            <small>{hIdx + 1} / {HADITHS_SALAT.length}</small>
            <button className="icon-btn" onClick={() => moveHadith(1)} aria-label={t("salat.hadith.next")}><ChevronRight size={17} className={styles.flip} /></button>
            <button className="icon-btn" onClick={() => copyHadith(hadith)} aria-label={t("common.copy")} title={t("common.copy")}><Copy size={15} /></button>
          </div>
        </header>
        <AnimatePresence mode="wait" custom={hDir}>
          <motion.blockquote key={hadith.id} custom={hDir}
            initial={{ opacity: 0, x: hDir * 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: hDir * -30 }} transition={{ duration: 0.35, ease: EASE }}>
            <p className={`quran-text ${styles.hAr}`}>{hadith.ar}</p>
            {lang !== "ar" && <p className={styles.hTr}>{trOf(hadith, lang)}</p>}
            <cite>{lang === "ar" ? hadith.srcAr : hadith.src}</cite>
          </motion.blockquote>
        </AnimatePresence>
      </section>

      {/* ===== Rak'at + 7 ayam ===== */}
      <div className={styles.tables} data-text>
        <section className={theme.slab}>
          <header className={theme.slabHead}><h2>{t("salat.rakat")}</h2></header>
          <table className={styles.table}>
            <thead><tr><th /><th>{t("salat.rakat.before")}</th><th>{t("salat.rakat.fard")}</th><th>{t("salat.rakat.after")}</th></tr></thead>
            <tbody>
              {FARD.map((p) => (
                <tr key={p}>
                  <th scope="row">{t(`salat.p.${p}` as DictKey)}</th>
                  <td>{RAKAT[p][0] || "·"}</td>
                  <td><b>{RAKAT[p][1]}</b></td>
                  <td>{RAKAT[p][2] || "·"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={styles.note}>{t("salat.rakat.note")}</p>
        </section>

        <section className={theme.slab}>
          <header className={theme.slabHead}><h2>{t("salat.week")}</h2></header>
          <div className={styles.tableScroll}>
            <table className={`${styles.table} ${styles.weekTable}`}>
              <thead><tr><th>{t("salat.date")}</th>{PRAYERS.map((p) => <th key={p}>{t(`salat.p.${p}` as DictKey)}</th>)}</tr></thead>
              <tbody>
                {week.map((w, i) => (
                  <tr key={w.date.getTime()} className={i === 0 ? styles.rowToday : ""}>
                    <th scope="row">{w.date.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" })}</th>
                    {PRAYERS.map((p) => <td key={p}>{fmt(w.t[p])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ===== Ga3 l-a7adith ===== */}
      <section data-text>
        <SectionHead title={t("salat.hadith.all")} sub={String(HADITHS_SALAT.length)} />
        <div className={styles.hFilters}>
          <label className={styles.hSearch}>
            <Search size={16} />
            <input value={hQuery} onChange={(e) => setHQuery(e.target.value)} placeholder={t("hadith.search")} aria-label={t("hadith.search")} />
          </label>
          <div className={styles.hTopics} data-bare>
            {(["all", ...HADITH_TOPICS] as const).map((tp) => (
              <button key={tp} className={hTopic === tp ? styles.hTopicOn : ""} aria-pressed={hTopic === tp} onClick={() => setHTopic(tp)}>{t(`hadith.topic.${tp}` as DictKey)}</button>
            ))}
          </div>
        </div>
        {shownHadiths.length === 0 && <p className={styles.note}>{t("hadith.none")}</p>}
        <div className={`fx-rail ${styles.hadiths}`}>
          {shownHadiths.map((h) => (
            <article key={h.id} className={`fx-card ${styles.hadith}`}>
              <p className={`quran-text ${styles.hAr}`}>{h.ar}</p>
              {lang !== "ar" && <p className={styles.hTr}>{trOf(h, lang)}</p>}
              <footer>
                <cite>{lang === "ar" ? h.srcAr : h.src}</cite>
                <span className={styles.hTag}>{t(`hadith.topic.${h.topic}` as DictKey)}</span>
                <button className="icon-btn" onClick={() => copyHadith(h)} aria-label={t("common.copy")} title={t("common.copy")}><Copy size={14} /></button>
              </footer>
            </article>
          ))}
        </div>
      </section>

      <AdhanRinging prayer={ringing ? pName(ringing.id) : null} time={ringing ? fmt(ringing.at) : ""}
        iqama={ringing && settings.showIqama ? fmt(ringing.at + (settings.iqama[ringing.id] ?? DEFAULT_IQAMA[ringing.id]) * 60_000) : null}
        onClose={() => setRinging(null)} />
    </div>
  );
};
