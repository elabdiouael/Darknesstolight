"use client";

// "L-yawm": kol carte = chi 7aja 7a9i9iya b 3D, machi nefs l-mourabba3: mushaf 3la rehal (khatma), riwaq d 5 9was (salawat),
// fanous (wird), khatem d dhab (niveau), sebha (adhkar), lwa7 l-msid (hifd). Kol wa7da kat-goul r-ra9m dyalha b chklha.
// Kolhom kay-t-rsmo b renderer WA7ED (lib/three/atelier.ts); bla 3D kay-b9aw n-nosakh CSS (Flats.tsx).
import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Flame, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { View3D } from "@/components/three/View3D/View3D";
import { CATEGORY_ICONS } from "@/components/features/adhkar/AdhkarNow/AdhkarNow";
import { getCategory, pick, suggestedCategory } from "@/lib/adhkar";
import { FARD } from "@/lib/prayerTimes";
import { getSurah } from "@/lib/quran";
import type { DoorState } from "@/lib/three/today/arcade";
import { useRug } from "@/lib/useRug";
import { SectionHead } from "../SectionHead/SectionHead";
import { DayTimes } from "../useDayTimes";
import { HomeData } from "../useHomeData";
import { FlatArches, FlatBeads, FlatBoards, FlatCoin, FlatLantern } from "./Flats";
import { MushafCard } from "./MushafCard";
import { usePhone } from "./usePhone";
import styles from "./TodayBoard.module.css";

interface Props { day: DayTimes; data: HomeData }

const loadArcade = () => import("@/lib/three/today/arcade").then((m) => m.makeArcade);
const loadLamp = () => import("@/lib/three/today/lamp").then((m) => m.makeLamp);
const loadCoin = () => import("@/lib/three/today/coin").then((m) => m.makeCoin);
const loadBeads = () => import("@/lib/three/today/beads").then((m) => m.makeBeads);
const loadBoards = () => import("@/lib/three/today/boards").then((m) => m.makeBoards);

/** Riwaq d 5 9was: wra kol 9ews s-sma dyal wa9to. T-sellat = l-9endil dyalha cha3el */
const Prayers = ({ day, data }: Props) => {
  const { t, dir } = useI18n(), phone = usePhone(), rtl = dir === "rtl";
  const cells = FARD.map((p, i) => {
    const at = day.times[p]?.getTime() ?? 0;
    const state: DoorState = data.prayed.has(p) ? "done" : day.next?.id === p && day.next.at === at ? "next" : at <= day.now ? "past" : "later";
    return { p, at, state, i };
  });
  const shown = rtl ? [...cells].reverse() : cells; // l-3D dima mn l-iser l l-imin
  return (
    <Link href="/salat" className={`${styles.card} ${styles.arcade}`} data-card>
      <View3D load={loadArcade} className={styles.view} data={{ states: shown.map((c) => c.state), phases: shown.map((c) => c.i), top: phone ? 66 : 78, foot: phone ? 70 : 82, side: phone ? 12 : 26 }}>
        <FlatArches states={shown.map((c) => c.state)} />
      </View3D>
      <span className={styles.arcHead}><strong>{t("home.prayers")}</strong><span>{t("home.prayers.done", { n: data.prayed.size })}</span></span>
      <span className={styles.arcFoot}>
        {cells.map(({ p, at, state }) => (
          <span key={p} data-state={state}><b>{state === "done" && <Check size={15} aria-hidden />}{t(`salat.p.${p}` as DictKey)}</b><small>{day.fmt(at || null)}</small></span>
        ))}
      </span>
    </Link>
  );
};

/** Fanous: d-dhab li fih = l-wird dyal l-yawm */
const Lantern = ({ data }: { data: HomeData }) => {
  const { t } = useI18n(), phone = usePhone();
  const { wirdDone, wirdGoal } = data, fill = wirdGoal ? Math.min(1, wirdDone / wirdGoal) : 0;
  return (
    <Link href={data.khatmaHref} className={`${styles.card} ${styles.lantern}`} data-card>
      <View3D load={loadLamp} className={styles.view} data={{ fill, foot: phone ? 84 : 92 }}><FlatLantern fill={fill} /></View3D>
      <span className={styles.under}>
        <strong dir="ltr">{wirdDone}<small> / {wirdGoal || "—"}</small></strong>
        <span>{t("home.wird")}</span>
      </span>
    </Link>
  );
};

/** Khatem d-dhab: niveau. L-7al9a = ch7al b9a l l-mertaba li jaya. */
const Coin = ({ data }: { data: HomeData }) => {
  const { t, lang } = useI18n(), phone = usePhone();
  const { level: lv, points, streak } = data;
  return (
    <Link href="/profile" className={`${styles.card} ${styles.coinCard}`} data-card aria-label={`${t("home.level.short")} ${lv.level}, ${lang === "ar" ? lv.rank.ar : lv.rank.latin}`}>
      <View3D load={loadCoin} className={styles.view} data={{ level: lv.level, pct: lv.pct / 100, foot: phone ? 106 : 118 }}><FlatCoin level={lv.level} pct={lv.pct} /></View3D>
      <span className={styles.under}>
        <strong>{lang === "ar" ? lv.rank.ar : lv.rank.latin}</strong>
        <span><Sparkles size={15} aria-hidden /> {points.toLocaleString("fr-FR")} {t("common.points")}</span>
        <span><Flame size={15} aria-hidden /> {streak === 1 ? t("home.streak.one") : t("home.streak", { n: streak })}</span>
      </span>
    </Link>
  );
};

/** Sebha: 33 7ebba, li t-tesb7o b d-dhab. L-ktaba dakhel l-9ews dyalha. */
const Beads = ({ data }: { data: HomeData }) => {
  const { t, lang, dir } = useI18n();
  const [cat] = useState(() => getCategory(suggestedCategory())!);
  const p = data.catProgress(cat), Icon = CATEGORY_ICONS[cat.icon], lit = Math.round((p.pct / 100) * 33), rtl = dir === "rtl";
  return (
    <Link href={`/adhkar/${cat.id}`} className={`${styles.card} ${styles.beads}`} data-card>
      <View3D load={loadBeads} className={styles.view} data={{ lit, rtl, top: 34, foot: 14 }}><FlatBeads lit={lit} rtl={rtl} /></View3D>
      <span className={styles.beadsTxt}>
        <Icon size={26} aria-hidden />
        <strong>{pick(cat.title, lang)}</strong>
        <span>{pick(cat.desc, lang)}</span>
        <span className={styles.beadsGo}>{p.pct >= 100 ? t("adhkar.done") : p.done ? t("adhkar.continue") : t("adhkar.start")} <ArrowRight size={16} aria-hidden /></span>
      </span>
    </Link>
  );
};

/** Lwa7 l-msid: souwar li khasshom mouraja3a, m-ktoubin b s-smegh */
const Boards = ({ data }: { data: HomeData }) => {
  const { t, dir } = useI18n(), phone = usePhone();
  const surahs = [...data.hifd].sort((a, b) => b.due - a.due).slice(0, 3).map((h) => h.surah);
  return (
    <Link href="/hifd" className={`${styles.card} ${styles.boards}`} data-card>
      <View3D load={loadBoards} className={styles.view} data={{ surahs, at: phone ? (dir === "rtl" ? 0.71 : 0.29) : 0.5 }}><FlatBoards names={surahs.map((s) => getSurah(s).ar)} /></View3D>
      <span className={styles.boardsTxt}>
        <strong>{t("home.hifd")}</strong>
        <span>{data.due === 1 ? t("home.hifd.due.one") : data.due > 1 ? t("home.hifd.due", { n: data.due }) : data.memorized ? t("home.hifd.none") : t("home.hifd.start")}</span>
      </span>
    </Link>
  );
};

export const TodayBoard = ({ day, data }: Props) => {
  const { t } = useI18n();
  const board = useRef<HTMLDivElement>(null);
  useRug(board);
  return (
    <section>
      <SectionHead title={t("home.today")} />
      <div ref={board} className={styles.board} data-stagger data-lands="deal">
        <div className={styles.aBook}><MushafCard data={data} /></div>
        <div className={styles.aWin}><Prayers day={day} data={data} /></div>
        <div className={styles.aLan}><Lantern data={data} /></div>
        <div className={styles.aCoin}><Coin data={data} /></div>
        <div className={styles.aBeads}><Beads data={data} /></div>
        <div className={styles.aFan}><Boards data={data} /></div>
      </div>
    </section>
  );
};
