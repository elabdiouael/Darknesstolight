"use client";

import { GOTO_KEY } from "@/lib/quranGoto";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AnimatePresence, motion, MotionConfig, PanInfo, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform, Variants,
} from "framer-motion";
import {
  ArrowLeft, BookOpen, Bookmark, ChevronLeft, ChevronRight, List, Search, Share2, Activity as ActivityIcon,
  X, Check, Crown, Headphones, Mic, Maximize2, Minimize2, ChevronsDown, Compass, Heart, Timer, Highlighter, History, Target, EyeOff, Moon,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { useMe } from "@/components/layout/AppShell/AppShell";
import { useToast } from "@/components/common/Toast/Toast";
import { useCelebrate } from "@/components/common/Celebration/Celebration";
import { PageLoader } from "@/components/common/NourLoader/NourLoader";
import { Activity, Khatma, hifdService, khatmaService, khawatirService } from "@/services/api/khatmaService";
import {
  Chapter, DEFAULT_RECITER, fetchChapter, fetchTajweed, normalizeReciter, TajweedSeg, Verse,
} from "@/services/quran/quranText";
import { SURAHS, getSurah, globalIndex, juzOf, juzStart, khatmaProgress, toArabicDigits } from "@/lib/quran";
import { pageOf, pageStart, TOTAL_PAGES } from "@/lib/mushafPages";
import { isSajda, quarterStart } from "@/lib/quranMeta";
import {
  hizbStart, hizbThumnStart, MushafSlice, resolveMushafView, thumnOf, thumnStartAt, TOTAL_HIZBS,
} from "@/lib/mushafUnits";
import { setAmbient, stopAmbient } from "@/lib/ambientAudio";
import { ACCENTS, MUSHAF_FONTS, PageFlip, themeTone, useFavorites, useHighlights, useReaderPrefs } from "@/lib/readerPrefs";
import { useLocalState } from "@/lib/localStore";
import { useToday } from "@/lib/adhkarStore";
import { timesForDate } from "@/lib/prayerTimes";
import { toPrayerInput, useSalatSettings } from "@/lib/salatStore";
import { useReadingLog } from "@/lib/readingLog";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { TasmiaModal } from "@/components/features/hifd/TasmiaModal/TasmiaModal";
import { TasmiaItem } from "@/components/features/hifd/TasmiaSession/TasmiaSession";
import { getTemplate } from "@/lib/templates";
import { ShareKhatmaModal } from "@/components/features/khatma/KhatmaModals/KhatmaModals";
import { AtelierBar } from "../AtelierBar/AtelierBar";
import { AyahActionSheet } from "../AyahActionSheet/AyahActionSheet";
import { RecitationDock, RecitationHandle } from "../RecitationDock/RecitationDock";
import { ReaderSettings, THEME_LOOK } from "../ReaderSettings/ReaderSettings";
import { AyahMarker, CornerOrnament, MorphMedallion, SilkBookmarkRibbon, SurahBanner } from "../Ornaments/Ornaments";
import styles from "./MushafReader.module.css";

/** Mchhed 3D dyal thème "Riya7" (Three kay-t-telecharja ghir mli kay-t-khtar) */
const WindLattice = dynamic(() => import("@/components/three/WindLattice/WindLattice").then((m) => m.WindLattice), { ssr: false });

type Mode = "mushaf" | "translation";
type GotoTab = "juz" | "hizb" | "thumn";
const RECITER_KEY = "ltd.reciter";
const POINTS_PER_AYAH = 5;
const EASE = [0.22, 1, 0.36, 1] as const;
const QUARTER_GLYPH = ["", "¼", "½", "¾"];

/** 9 animations dyal t-teqlab (including Spring Physics & Liquid Silk) */
const flipVariants = (flip: PageFlip, sp: number): Variants => {
  const d = (x: number) => x / Math.max(0.3, sp);
  switch (flip) {
    case "spring": return {
      enter: (dir: number) => ({ opacity: 0, x: dir * -110, rotateY: dir * -14, scale: 0.94 }),
      center: {
        opacity: 1, x: 0, rotateY: 0, scale: 1,
        transition: { type: "spring", stiffness: 210 * Math.max(0.6, sp), damping: 24, mass: 0.85 },
      },
      exit: (dir: number) => ({
        opacity: 0, x: dir * 95, rotateY: dir * 12, scale: 0.95,
        transition: { duration: d(0.24), ease: [0.5, 0, 0.9, 0.5] },
      }),
    };
    case "silk": return {
      enter: (dir: number) => ({ opacity: 0, y: 26, x: dir * -36, scale: 0.975 }),
      center: {
        opacity: 1, y: 0, x: 0, scale: 1,
        transition: { duration: d(0.64), ease: EASE },
      },
      exit: (dir: number) => ({
        opacity: 0, y: -18, x: dir * 32, scale: 1.015,
        transition: { duration: d(0.28), ease: EASE },
      }),
    };
    case "book": return {
      enter: (dir: number) => ({ opacity: 0.25, rotateY: dir * -86, originX: dir > 0 ? 1 : 0, x: 0, scale: 0.985 }),
      center: { opacity: 1, rotateY: 0, x: 0, scale: 1, transition: { duration: d(0.68), ease: EASE, opacity: { duration: d(0.25) } } },
      exit: (dir: number) => ({ opacity: 0.2, rotateY: dir * 86, originX: dir > 0 ? 0 : 1, x: 0, scale: 0.985, transition: { duration: d(0.32), ease: [0.55, 0, 0.9, 0.6], opacity: { duration: d(0.32), ease: [0.9, 0, 1, 1] } } }),
    };
    case "slide": return {
      enter: (dir: number) => ({ opacity: 0, x: dir * -90 }),
      center: { opacity: 1, x: 0, transition: { duration: d(0.5), ease: EASE } },
      exit: (dir: number) => ({ opacity: 0, x: dir * 90, transition: { duration: d(0.26), ease: EASE } }),
    };
    case "cube": return {
      enter: (dir: number) => ({ opacity: 0, rotateY: dir * -72, x: dir * -160, scale: 0.84 }),
      center: { opacity: 1, rotateY: 0, x: 0, scale: 1, transition: { duration: d(0.62), ease: EASE } },
      exit: (dir: number) => ({ opacity: 0, rotateY: dir * 72, x: dir * 160, scale: 0.84, transition: { duration: d(0.34), ease: [0.5, 0, 0.9, 0.5] } }),
    };
    case "zoom": return {
      enter: { opacity: 0, scale: 0.86 },
      center: { opacity: 1, scale: 1, transition: { duration: d(0.5), ease: EASE } },
      exit: { opacity: 0, scale: 1.1, transition: { duration: d(0.26), ease: EASE } },
    };
    case "rise": return {
      enter: { opacity: 0, y: 70, rotateX: -16 },
      center: { opacity: 1, y: 0, rotateX: 0, transition: { duration: d(0.6), ease: EASE } },
      exit: { opacity: 0, y: -50, rotateX: 12, transition: { duration: d(0.28), ease: EASE } },
    };
    case "fade": return {
      enter: { opacity: 0 },
      center: { opacity: 1, transition: { duration: d(0.45) } },
      exit: { opacity: 0, transition: { duration: d(0.2) } },
    };
    default: return {
      enter: { opacity: 1 },
      center: { opacity: 1, transition: { duration: 0 } },
      exit: { opacity: 1, transition: { duration: 0 } },
    };
  }
};

/** La page fin kaybda kol juz2 (l-3alamat dyal l-scrubber) */
const JUZ_PAGES = Array.from({ length: 30 }, (_, i) => { const s = juzStart(i + 1); return pageOf(s.surah, s.ayah); });
const NO_POS: Record<string, { surah: number; ayah: number }> = {};
/** 9raya 7orra (/quran, bla khatma): blasst "ltd.reader.pos" + 3lamat l-wqof dyal l-user (localStorage, bla serveur) */
const FREE_KEY = "quran";
const MARK_KEY = "ltd.quran.mark";
type Pos = { surah: number; ayah: number };
const validPos = (p: unknown): Pos | null => {
  const x = p as Partial<Pos> | null;
  if (!x || !Number.isInteger(x.surah) || !Number.isInteger(x.ayah)) return null;
  const s = x.surah as number, a = x.ayah as number;
  return s >= 1 && s <= 114 && a >= 1 && a <= getSurah(s).verses ? { surah: s, ayah: a } : null;
};
/** Lien direct (/quran?s=67&a=1): mn sessionStorage (navigation client) wla mn l-URL (chargement direct) */
const readGoto = (): Pos | null => {
  try {
    const goto = validPos(JSON.parse(sessionStorage.getItem(GOTO_KEY) ?? "null"));
    if (goto) return goto;
    const q = new URLSearchParams(window.location.search);
    return q.has("s") ? validPos({ surah: Number(q.get("s")), ayah: Number(q.get("a") ?? 1) }) : null;
  } catch { return null; }
};
const NO_REVEAL = new Set<string>();

/** Bach l-ba7t f l-ayat ykhdem bla tachkil */
const stripAr = (x: string) => x
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
  .replace(/[ٱأإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

/** Sawt khfif dyal wr9a kat-tqleb (bruit filtré, WebAudio) */
const paperSound = () => {
  try {
    const ctx = new AudioContext();
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass"; filter.frequency.value = 2600; filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.16;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    setTimeout(() => ctx.close(), 500);
  } catch { /* audio bloqué */ }
};

/** Wach daba lil (mn l-maghrib l l-fajr) 7sab les réglages dyal s-salat */
const isNightNow = (inputJson: string) => {
  try {
    const tt = timesForDate(new Date(), JSON.parse(inputJson) as ReturnType<typeof toPrayerInput>);
    const n = Date.now();
    return !!tt.maghrib && !!tt.fajr && (n >= tt.maghrib.getTime() || n < tt.fajr.getTime());
  } catch { return false; }
};

const fmtTime = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

/** Chrono dyal s-session (component sghir bo7do) */
const SessionChip = ({ pages, onTick }: { pages: number; onTick: (seconds: number) => void }) => {
  const { t } = useI18n();
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) setSec((x) => x + 1); }, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { if (sec > 0 && sec % 15 === 0) onTick(15); }, [sec, onTick]);
  return (
    <div className={styles.sess} title={t("reader.session", { time: fmtTime(sec), pages })}>
      <Timer size={15} />
      <strong>{fmtTime(sec)}</strong>
      <small>{t("reader.hud.pagesRead", { n: pages })}</small>
    </div>
  );
};

/** `khatmaId` ma kaynch = 9raya 7orra dyal l-mushaf (page /quran): bla checkpoint dyal serveur, 3lama local */
export const MushafReader = ({ khatmaId }: { khatmaId?: string }) => {
  const free = !khatmaId;
  const posKey = khatmaId ?? FREE_KEY;
  // 9raya 7orra: nbdaw mn akhir page t-7lat, wla l-3lama, wla l-Fati7a (AppShell kay-rendri ghir f l-client -> localStorage dghya)
  const [freeStart] = useState<Pos | null>(() => {
    if (khatmaId) return null;
    try {
      const target = readGoto();
      if (target) return target;
      const pos = (JSON.parse(localStorage.getItem("ltd.reader.pos") ?? "{}") as typeof NO_POS)[FREE_KEY];
      return validPos(pos) ?? validPos(JSON.parse(localStorage.getItem(MARK_KEY) ?? "null")) ?? { surah: 1, ayah: 1 };
    } catch { return { surah: 1, ayah: 1 }; }
  });
  const { t, lang, surahName, surahMeaning } = useI18n();
  const { refreshMe } = useMe();
  const toast = useToast();
  const celebrate = useCelebrate();
  const [prefs, setPrefs, resetPrefs] = useReaderPrefs();
  const { add: addLog, log } = useReadingLog();
  const today = useToday();
  const highlights = useHighlights();

  const [, setPositions] = useLocalState<Record<string, { surah: number; ayah: number }>>("ltd.reader.pos", NO_POS);
  const [resume, setResume] = useState<{ surah: number; ayah: number } | null>(() => {
    if (!khatmaId) return null;
    try { return (JSON.parse(localStorage.getItem("ltd.reader.pos") ?? "{}") as typeof NO_POS)[posKey] ?? null; } catch { return null; }
  });
  const [mark, setMark] = useLocalState<Pos | null>(MARK_KEY, null);

  // Mode mémorisation: clés "surah:ayah"
  const [revealed, setRevealed] = useState<{ key: string; ids: Set<string> }>({ key: "", ids: NO_REVEAL });
  const [scrub, setScrub] = useState<number | null>(null);
  const [salat] = useSalatSettings();
  const salatKey = JSON.stringify(toPrayerInput(salat));
  const [night, setNight] = useState(() => isNightNow(salatKey));
  useEffect(() => {
    const id = setInterval(() => setNight(isNightNow(salatKey)), 60_000);
    return () => clearInterval(id);
  }, [salatKey]);

  // Wake Lock
  useEffect(() => {
    if (!prefs.wakeLock || !("wakeLock" in navigator)) return;
    let alive = true;
    let lock: WakeLockSentinel | null = null;
    const request = () => navigator.wakeLock.request("screen").then((l) => { if (alive) lock = l; else l.release().catch(() => {}); }).catch(() => {});
    const onVisible = () => { if (!document.hidden) request(); };
    request();
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVisible); lock?.release().catch(() => {}); };
  }, [prefs.wakeLock]);

  // Ambient WebAudio Soundscape
  useEffect(() => {
    setAmbient(prefs.ambientSound, prefs.ambientVolume);
    return () => stopAmbient();
  }, [prefs.ambientSound, prefs.ambientVolume]);

  const logSeconds = useCallback((seconds: number) => addLog({ seconds }), [addLog]);
  const favorites = useFavorites();
  const wide = useMediaQuery("(min-width: 1280px)");
  // Niveau dyal l-7araka: off = bla teqlab, soft = fade khfif, full = l-animation li khtar l-user
  const motionLevel = prefs.motion ?? "full";
  const flipV = useMemo(() => {
    const f: PageFlip = motionLevel === "off" ? "none" : motionLevel === "soft" ? (prefs.flip === "none" ? "none" : "fade") : prefs.classicLook ? "book" : prefs.flip;
    return flipVariants(f, prefs.flipSpeed);
  }, [prefs.flip, prefs.flipSpeed, prefs.classicLook, motionLevel]);

  const [dir, setDir] = useState(1);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [lastClick, setLastClick] = useState<{ x: number; y: number } | null>(null);
  const dock = useRef<RecitationHandle>(null);

  const [khatma, setKhatma] = useState<Khatma | null>(null);
  const [notFound, setNotFound] = useState(false);

  // Unified anchor (surah, ayah) -> stays anchored seamlessly across ALL page units (Madani, Thumn, Rub', Hizb, Multi-Page, Custom Ayahs, Surah)
  const [anchor, setAnchor] = useState<{ surah: number; ayah: number } | null>(freeStart);
  const [reciteSurah, setReciteSurah] = useState<number>(freeStart?.surah ?? 1);
  const pendingPlayAyah = useRef<number | null>(null);

  // Multi-chapter cache (key = `${lang}:${surahId}`) + multi-surah Tajweed map
  const [chapters, setChapters] = useState<Record<string, Chapter>>({});
  const [tajweedMap, setTajweedMap] = useState<Record<number, Record<number, TajweedSeg[]>>>({});

  const [tasmia, setTasmia] = useState<{ items: TasmiaItem[]; title: string } | null>(null);
  const [mode, setMode] = useState<Mode>("mushaf");
  const [focus, setFocus] = useState(false);
  const [selected, setSelected] = useState<{ surah: number; verse: Verse } | null>(null);
  const [busy, setBusy] = useState<"hifd" | "checkpoint" | "khatira" | null>(null);
  const [reciter, setReciter] = useState<string>(() => {
    try { return normalizeReciter(localStorage.getItem(RECITER_KEY)); } catch { return DEFAULT_RECITER; }
  });
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [query, setQuery] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [burst, setBurst] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"surahs" | "ayat" | "fav" | "marks">("surahs");
  const [ayahQuery, setAyahQuery] = useState("");
  const [gotoOpen, setGotoOpen] = useState(false);
  const [gotoTab, setGotoTab] = useState<GotoTab>("juz");
  const [gotoPage, setGotoPage] = useState("");
  const [gotoHizbPick, setGotoHizbPick] = useState(() => (freeStart ? thumnOf(freeStart.surah, freeStart.ayah).hizb : 1));
  const [autoScroll, setAutoScroll] = useState(false);
  const [sessionPages, setSessionPages] = useState(0);

  const gotoBox = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // Lampe + mstra: kan-7errkouhom b transform 3la l-element dyalhom bo7dou (machi variables 3la l-stage kamla
  // -> ma kayn 7ta recalcul dyal style l l-ktab kaml f kol 7araka dyal souris)
  const lampRef = useRef<HTMLSpanElement>(null);
  const rulerRef = useRef<HTMLSpanElement>(null);
  const [pendingScroll, setPendingScroll] = useState<{ surah: number; ayah: number } | null>(freeStart);

  // Scroll-Triggered + Parallax + Spring Physics Motion Values
  // (scroll dyal l-page kamla: l-ktab howa l-page — target: stageRef kan kay-tlanca 9bel ma l-ref yt-hydrata)
  const { scrollYProgress: stageProgress } = useScroll();
  const smoothStage = useSpring(stageProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  const watermarkY = useTransform(smoothStage, [0, 1], [-44, 44]);
  const bannerY = useTransform(smoothStage, [0, 1], [-10, 10]);

  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 150, damping: 22 });
  const tiltY = useSpring(rawTiltY, { stiffness: 150, damping: 22 });

  const tpl = getTemplate(khatma?.template);

  // ---------- Chargement khatma + polling ----------
  const loadActivity = useCallback(() => {
    if (!khatmaId) return;
    khatmaService.activity(Number(khatmaId)).then(setActivity).catch(() => {});
  }, [khatmaId]);

  useEffect(() => {
    if (!khatmaId) return; // 9raya 7orra: l-bdya f freeStart
    let alive = true;
    khatmaService.get(khatmaId)
      .then((k) => {
        if (!alive) return;
        setKhatma(k);
        setAnchor({ surah: k.currentSurah, ayah: k.currentAyah });
        setReciteSurah(k.currentSurah);
        setGotoHizbPick(thumnOf(k.currentSurah, k.currentAyah).hizb);
        setPendingScroll({ surah: k.currentSurah, ayah: k.currentAyah });
      })
      .catch(() => { if (alive) setNotFound(true); });
    loadActivity();
    const id = setInterval(() => {
      khatmaService.get(khatmaId).then((k) => { if (alive) setKhatma(k); }).catch(() => {});
      loadActivity();
    }, 20000);
    return () => { alive = false; clearInterval(id); };
  }, [khatmaId, loadActivity]);

  // View Mode + Spread eligibility
  const viewMode: Mode = lang === "ar" ? "mushaf" : mode;
  const spreadEligible = prefs.pageUnit === "mushaf" || prefs.pageUnit === "thumn" || prefs.pageUnit === "customAyahs";
  const spreadOn = prefs.spread && wide && viewMode === "mushaf" && spreadEligible;

  // ---------- Universal Pagination View ----------
  const view = useMemo(() => {
    if (!anchor) return null;
    return resolveMushafView(prefs.pageUnit, anchor.surah, anchor.ayah, {
      pagesPerView: prefs.pagesPerView,
      ayahsPerPage: prefs.ayahsPerPage,
      spread: spreadOn,
    });
  }, [anchor, prefs.pageUnit, prefs.pagesPerView, prefs.ayahsPerPage, spreadOn]);

  const leaves = useMemo(() => view?.leaves ?? [], [view]);
  const firstLeaf = leaves[0];
  const lastLeaf = leaves[leaves.length - 1];
  const primarySurah = firstLeaf?.segments[0]?.surah ?? anchor?.surah ?? 1;
  const primaryAyah = firstLeaf?.segments[0]?.from ?? anchor?.ayah ?? 1;

  // Unique surah IDs needed to render all visible leaves (supports cross-surah Thumn/Rub'/Hizb/Multi-Page!)
  const neededSurahs = useMemo(() => {
    const s = new Set<number>();
    leaves.forEach((lf) => lf.segments.forEach((seg) => s.add(seg.surah)));
    return Array.from(s);
  }, [leaves]);

  // Fetch all chapters needed for current view
  useEffect(() => {
    if (!neededSurahs.length) return;
    let alive = true;
    const missing = neededSurahs.filter((s) => !chapters[`${lang}:${s}`]);
    if (!missing.length) return;
    Promise.all(missing.map((s) => fetchChapter(s, lang).then((ch) => [s, ch] as const)))
      .then((pairs) => {
        if (!alive) return;
        setChapters((prev) => {
          const next = { ...prev };
          pairs.forEach(([s, ch]) => { next[`${lang}:${s}`] = ch; });
          return next;
        });
      })
      .catch(() => alive && toast(t("common.error"), "error"));
    return () => { alive = false; };
  }, [neededSurahs, lang, chapters, toast, t]);

  // Fetch Tajweed for all visible surahs when active
  useEffect(() => {
    if (!prefs.tajweed || !neededSurahs.length) return;
    let alive = true;
    const missing = neededSurahs.filter((s) => !tajweedMap[s]);
    if (!missing.length) return;
    Promise.all(missing.map((s) => fetchTajweed(s).then((m) => [s, m] as const)))
      .then((pairs) => {
        if (!alive) return;
        setTajweedMap((prev) => {
          const next = { ...prev };
          pairs.forEach(([s, m]) => { next[s] = m; });
          return next;
        });
      })
      .catch(() => alive && toast(t("reader.tajweedError"), "error"));
    return () => { alive = false; };
  }, [prefs.tajweed, neededSurahs, tajweedMap, toast, t]);

  // Play pending ayah after reciteSurah switch
  useEffect(() => {
    if (pendingPlayAyah.current == null) return;
    const a = pendingPlayAyah.current;
    pendingPlayAyah.current = null;
    requestAnimationFrame(() => dock.current?.playFrom(a));
  }, [reciteSurah]);

  // Scroll to target ayah once its chapter loads
  useEffect(() => {
    if (!pendingScroll || !chapters[`${lang}:${pendingScroll.surah}`]) return;
    const target = pendingScroll;
    requestAnimationFrame(() => {
      // Dkhla mn lien (transition bin l-pages khddama): l-blassa khass t-koun wajda, bla scroll fo9 l-7araka
      const arriving = !!(document as Document & { activeViewTransition?: unknown }).activeViewTransition;
      document.getElementById(`ayah-${target.surah}-${target.ayah}`)?.scrollIntoView({ behavior: arriving ? "instant" : "smooth", block: "center" });
      setPendingScroll((cur) => (cur === target ? null : cur));
    });
  }, [chapters, lang, view, mode, pendingScroll]);

  // Save last opened position
  useEffect(() => {
    if (!anchor || !chapters[`${lang}:${primarySurah}`]) return;
    setPositions((p) => (p[posKey]?.surah === primarySurah && p[posKey]?.ayah === primaryAyah
      ? p
      : { ...p, [posKey]: { surah: primarySurah, ayah: primaryAyah } }));
  }, [anchor, chapters, lang, primarySurah, primaryAyah, posKey, setPositions]);

  // Mode focus (Khalwa)
  useEffect(() => {
    document.body.classList.toggle("ltd-focus", focus);
    if (focus) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    return () => document.body.classList.remove("ltd-focus");
  }, [focus]);
  const [zenHidden, setZenHidden] = useState(false);
  const [zenDim, setZenDim] = useState(false);
  useEffect(() => {
    if (!focus) return;
    let id = window.setTimeout(() => setZenHidden(true), 3200);
    const wake = () => { setZenHidden(false); clearTimeout(id); id = window.setTimeout(() => setZenHidden(true), 2800); };
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    return () => {
      clearTimeout(id);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      setZenHidden(false);
    };
  }, [focus]);
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setFocus(false); };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Wird
  const wirdGoal = khatma ? Math.max(1, Math.ceil(TOTAL_PAGES / Math.max(1, khatma.targetDays))) : 0;
  const wirdDone = log[today]?.pages ?? 0;
  const revealKey = leaves.map((l) => l.key).join("|");
  const revealedIds = revealed.key === revealKey ? revealed.ids : NO_REVEAL;

  // ---------- Navigation ----------
  const navigateTo = useCallback((target: { surah: number; ayah: number }, direction?: number, scrollToTarget = false) => {
    if (direction !== undefined) setDir(direction);
    else if (anchor) setDir(globalIndex(target.surah, target.ayah) >= globalIndex(anchor.surah, anchor.ayah) ? 1 : -1);
    setSelected(null);
    if (target.surah !== reciteSurah) setPlayingAyah(null);
    if (scrollToTarget) setPendingScroll(target);
    else window.scrollTo({ top: 0, behavior: "smooth" });
    setAnchor(target);
  }, [anchor, reciteSurah]);

  // cacheComponents: /quran kat-b9a 7ayya (Activity) mli kan-khrjou mnha -> useState ma kay-t-3awdch, walakin l-effects
  // kay-t-3awdou f kol rjou3. Hna kan-9raw l-lien jdid; bla hadi l-mushaf kan kay-b9a 3la s-soura l-lewla.
  const openLink = (target: Pos) => {
    navigateTo(target, undefined, true);
    setReciteSurah(target.surah);
    setDrawer(false);
    setGotoOpen(false);
  };
  const openLinkRef = useRef(openLink);
  useEffect(() => { openLinkRef.current = openLink; });
  useEffect(() => {
    if (khatmaId) return;
    const target = readGoto();
    try { sessionStorage.removeItem(GOTO_KEY); } catch { /* ignore */ }
    // N-n9iw l-URL: refresh ykemmel mn l-blassa l-jdida, machi mn l-lien
    if (window.location.search.includes("s=")) window.history.replaceState(window.history.state, "", window.location.pathname);
    if (target) openLinkRef.current(target);
  }, [khatmaId]);

  const turnPage = (delta: number) => {
    if (!view) return;
    const target = delta > 0 ? view.nextTarget : view.prevTarget;
    if (!target) return;
    if (prefs.flipSound) paperSound();
    if (delta > 0) {
      const pagesAdvanced = Math.max(1, (lastLeaf?.pageTo ?? 1) - (firstLeaf?.pageFrom ?? 1) + 1);
      setSessionPages((n) => n + pagesAdvanced);
      addLog({ pages: pagesAdvanced });
      if (wirdGoal > 0 && wirdDone < wirdGoal && wirdDone + pagesAdvanced >= wirdGoal) {
        toast(t("reader.wird.done"));
        celebrate({});
      }
    }
    navigateTo(target, delta > 0 ? 1 : -1, false);
  };

  // Keyboard shortcuts
  const turnRef = useRef(turnPage);
  const keysRef = useRef<(e: KeyboardEvent) => void>(() => {});
  const goCheckpointRef = useRef<() => void>(() => {});
  useEffect(() => {
    turnRef.current = turnPage;
    keysRef.current = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, [role=dialog]")) return;
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft") turnPage(1);
      else if (e.key === "ArrowRight") turnPage(-1);
      else if (k === "f") setFocus((v) => !v);
      else if (e.key === "Escape") { setFocus(false); setAutoScroll(false); setGotoOpen(false); }
      else if (e.key === "+" || e.key === "=") setPrefs({ fontSize: Math.min(3.6, +(prefs.fontSize + 0.1).toFixed(1)) });
      else if (e.key === "-") setPrefs({ fontSize: Math.max(1.4, +(prefs.fontSize - 0.1).toFixed(1)) });
      else if (k === "t") setPrefs({ tajweed: !prefs.tajweed });
      else if (k === "s") setAutoScroll((v) => !v);
      else if (k === "h") setPrefs({ hide: prefs.hide === "off" ? "all" : prefs.hide === "all" ? "first" : "off" });
      else if (k === "g") { e.preventDefault(); setGotoOpen((v) => !v); }
      else if (k === "b") goCheckpointRef.current();
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keysRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Auto-scroll
  const speedRef = useRef(prefs.autoSpeed);
  useEffect(() => { speedRef.current = prefs.autoSpeed; }, [prefs.autoSpeed]);
  useEffect(() => {
    if (!autoScroll) return;
    let raf = 0, last = performance.now(), acc = 0, wait = 0;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= max - 2) {
        wait += dt;
        if (wait > 1.6) { wait = 0; turnRef.current(1); }
        return;
      }
      wait = 0;
      acc += speedRef.current * dt;
      if (acc >= 1) { const px = Math.floor(acc); acc -= px; window.scrollBy({ top: px, behavior: "instant" }); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoScroll]);

  // Close Go-To on outside click
  useEffect(() => {
    if (!gotoOpen) return;
    const onDown = (e: MouseEvent) => { if (!gotoBox.current?.contains(e.target as Node)) setGotoOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [gotoOpen]);

  // Swipe (mobile)
  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) < 80 || Math.abs(info.offset.y) > Math.abs(info.offset.x)) return;
    turnPage(info.offset.x > 0 ? 1 : -1);
  };

  const isVisible = useCallback((s: number, a: number) => {
    const g = globalIndex(s, a);
    return leaves.some((lf) => g >= lf.globalFrom && g <= lf.globalTo);
  }, [leaves]);

  // Recitation sync
  const onRecitedAyah = (a: number | null) => {
    setPlayingAyah(a);
    if (!a) return;
    if (!isVisible(reciteSurah, a)) {
      navigateTo({ surah: reciteSurah, ayah: a }, undefined, true);
    } else {
      document.getElementById(`ayah-${reciteSurah}-${a}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const startRecitation = (targetSurah: number, ayah: number) => {
    setSelected(null);
    if (targetSurah !== reciteSurah) {
      pendingPlayAyah.current = ayah;
      setReciteSurah(targetSurah);
    } else {
      dock.current?.playFrom(ayah);
    }
  };

  const openTasmia = (scope: "ayah" | "page") => {
    if (!selected) return;
    const { surah: s, verse } = selected;
    const seg = leaves.flatMap((lf) => lf.segments).find((sg) => sg.surah === s && verse.id >= sg.from && verse.id <= sg.to);
    const to = scope === "ayah" || !seg ? verse.id : seg.to;
    const items = Array.from({ length: to - verse.id + 1 }, (_, i) => ({ surah: s, ayah: verse.id + i }));
    setTasmia({ items, title: `${t("tasmia.title")} · ${surahName(getSurah(s))}` });
    setSelected(null);
  };

  const changeReciter = useCallback((id: string) => {
    setReciter(id);
    try { localStorage.setItem(RECITER_KEY, id); } catch {}
  }, []);

  // ---------- Calculs ----------
  // Checkpoint: dyal l-khatma (serveur) wla l-3lama dyal l-9raya l-7orra (local)
  const cp: Pos | null = khatma ? { surah: khatma.currentSurah, ayah: khatma.currentAyah } : free ? validPos(mark) : null;
  const checkpointG = cp ? globalIndex(cp.surah, cp.ayah) : 0;
  const progress = cp ? khatmaProgress(cp.surah, cp.ayah, !!khatma?.completed) : 0;
  const hasStarted = free ? !!cp : progress > 0;

  const pointsFor = (s: number, ayah: number) => {
    const target = globalIndex(s, ayah);
    const base = hasStarted ? checkpointG : 0;
    return Math.max(0, target - base) * POINTS_PER_AYAH;
  };

  const ayahState = (s: number, ayah: number) => {
    if (!cp) return "";
    if (s === cp.surah && ayah === cp.ayah && hasStarted) return styles.isCheckpoint;
    // 9raya 7orra: l-3lama ghir blassa, machi "9rit kolchi 9bel"
    if (!free && hasStarted && globalIndex(s, ayah) < checkpointG) return styles.isRead;
    return "";
  };

  // ---------- Actions ----------
  const pickAyah = (s: number, v: Verse, e?: React.MouseEvent) => {
    const key = `${s}:${v.id}`;
    if (prefs.hide !== "off" && !revealedIds.has(key)) {
      setRevealed({ key: revealKey, ids: new Set(revealedIds).add(key) });
      return;
    }
    setSelected({ surah: s, verse: v });
    if (e) {
      const id = e.timeStamp + e.clientX;
      setLastClick({ x: e.clientX, y: e.clientY });
      setRipples((r) => [...r, { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => setRipples((r) => r.filter((x) => x.id !== id)), 900);
    }
  };

  const goSurah = useCallback((n: number, scrollTo?: number) => {
    if (n < 1 || n > 114) return;
    const targetAyah = scrollTo ?? 1;
    if (isVisible(n, targetAyah) && scrollTo) {
      document.getElementById(`ayah-${n}-${scrollTo}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      navigateTo({ surah: n, ayah: targetAyah }, undefined, !!scrollTo);
    }
    setDrawer(false);
  }, [isVisible, navigateTo]);

  useEffect(() => {
    goCheckpointRef.current = () => { if (cp) goSurah(cp.surah, cp.ayah); };
  });

  const saveKhatira = async (content: string) => {
    if (!selected) return false;
    setBusy("khatira");
    try {
      await khawatirService.add(selected.surah, selected.verse.id, content);
      toast(t("toast.khatira"));
      return true;
    } catch {
      toast(t("common.error"), "error");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const doHifd = async () => {
    if (!selected) return;
    setBusy("hifd");
    try {
      const res = await hifdService.start(selected.surah, selected.verse.id);
      toast(t("toast.hifd", { count: res.count, surah: surahName(getSurah(selected.surah)) }));
      setSelected(null);
    } catch {
      toast(t("common.error"), "error");
    } finally {
      setBusy(null);
    }
  };

  const doCheckpoint = async () => {
    if (!selected) return;
    const { surah: s, verse } = selected;
    if (free) {
      setMark({ surah: s, ayah: verse.id });
      setBurst(`${s}:${verse.id}`);
      setTimeout(() => setBurst(null), 1400);
      toast(t("quran.marked"));
      setSelected(null);
      return;
    }
    if (!khatma) return;
    const pts = pointsFor(s, verse.id);
    const ayahsRead = pts / POINTS_PER_AYAH;
    setBusy("checkpoint");
    try {
      const k = await khatmaService.checkpoint(khatma.id, s, verse.id, ayahsRead);
      setKhatma(k);
      setBurst(`${s}:${verse.id}`);
      setTimeout(() => setBurst(null), 1400);
      if (ayahsRead > 0) addLog({ ayahs: ayahsRead });
      if (k.completed) celebrate({ big: true, title: t("toast.completed"), subtitle: k.title });
      else if (pts > 0) celebrate({ x: lastClick?.x, y: lastClick?.y });
      toast(k.completed ? t("toast.completed") : pts > 0 ? t("toast.checkpoint", { points: pts }) : t("toast.checkpointMoved"));
      setSelected(null);
      refreshMe();
      loadActivity();
    } catch {
      toast(t("common.error"), "error");
    } finally {
      setBusy(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter((s) =>
      String(s.id) === q || s.translit.toLowerCase().includes(q) || s.fr.toLowerCase().includes(q) ||
      s.en.toLowerCase().includes(q) || s.ar.includes(query.trim()));
  }, [query]);

  const primaryChapter = chapters[`${lang}:${primarySurah}`] ?? null;
  const ayahResults = useMemo(() => {
    const q = ayahQuery.trim();
    if (!q || !primaryChapter) return [];
    if (/^\d+$/.test(q)) return primaryChapter.verses.filter((v) => String(v.id).startsWith(q)).slice(0, 60);
    const qa = stripAr(q), ql = q.toLowerCase();
    return primaryChapter.verses.filter((v) => stripAr(v.text).includes(qa) || (v.translation ?? "").toLowerCase().includes(ql)).slice(0, 60);
  }, [ayahQuery, primaryChapter]);

  // ---------- Early states ----------
  if (notFound) {
    return (
      <div className={`glass-panel ${styles.notFound}`}>
        <p>{t("common.error")}</p>
        <Link href="/khatma" className="btn-ghost"><ArrowLeft size={16} /> {t("reader.back")}</Link>
      </div>
    );
  }

  if ((!free && !khatma) || !anchor || !view || !firstLeaf || !lastLeaf) {
    return <PageLoader label={t("common.loadingShort")} />;
  }

  const meta = getSurah(primarySurah);
  const atStart = !view.prevTarget;
  const atEnd = !view.nextTarget;
  const currentPageNo = firstLeaf.pageFrom;
  const currentPageEnd = lastLeaf.pageTo;
  const currentJuz = juzOf(primarySurah, primaryAyah);
  const currentThumn = thumnOf(primarySurah, primaryAyah);
  const isCp = (s: number, id: number) => !!cp && cp.surah === s && cp.ayah === id && hasStarted;
  const hasCpOnView = leaves.some((lf) => hasStarted && checkpointG >= lf.globalFrom && checkpointG <= lf.globalTo);

  const goPage = (n: number) => {
    if (!Number.isFinite(n)) return;
    const st = pageStart(Math.min(TOTAL_PAGES, Math.max(1, Math.round(n))));
    goSurah(st.surah, st.ayah);
    setGotoOpen(false);
    setGotoPage("");
  };
  const goJuz = (j: number) => { const st = juzStart(j); goSurah(st.surah, st.ayah); setGotoOpen(false); };
  const goHizb = (h: number) => { const st = hizbStart(h); goSurah(st.surah, st.ayah); setGotoOpen(false); };
  const goThumnInHizb = (h: number, th: number) => { const st = hizbThumnStart(h, th); goSurah(st.surah, st.ayah); setGotoOpen(false); };

  // Unit display headline & subtitle (for AtelierBar, Running Header, Sticky Header & Pager)
  const unitHeadline = (() => {
    switch (prefs.pageUnit) {
      case "thumn":
        return t("unit.label.thumn", { h: firstLeaf.hizb, t: firstLeaf.thumnInHizb });
      case "rub":
        return t("unit.label.rub", { h: firstLeaf.hizb, q: firstLeaf.quarterInHizb });
      case "nisf":
        return t("unit.label.nisf", { h: firstLeaf.hizb, n: firstLeaf.quarterInHizb <= 2 ? 1 : 2 });
      case "hizb":
        return t("unit.label.hizb", { h: firstLeaf.hizb });
      case "multiPage":
        return t("unit.label.multiPage", { from: firstLeaf.pageFrom, to: lastLeaf.pageTo });
      case "customAyahs":
        return t("unit.label.customAyahs", { from: firstLeaf.segments[0].from, to: lastLeaf.segments.at(-1)!.to });
      case "surah":
        return `${surahName(meta)} · ${t("unit.label.surah")}`;
      default:
        return currentPageNo === currentPageEnd
          ? `${t("reader.page")} ${currentPageNo}`
          : `${t("reader.page")} ${currentPageNo}–${currentPageEnd}`;
    }
  })();

  const unitSub = `${surahName(meta)} · ${t("common.juz")} ${currentJuz} · ${t("studio.hizb")} ${currentThumn.hizb}`;

  // ---------- HUD ----------
  const cpJuz = khatma?.completed ? 31 : hasStarted && cp ? juzOf(cp.surah, cp.ayah) : 0;
  const scrubPage = scrub ?? currentPageNo;
  const scrubStart = pageStart(scrubPage);
  const scrubJuz = juzOf(scrubStart.surah, scrubStart.ayah);
  const scrubPct = ((scrubPage - 1) / (TOTAL_PAGES - 1)) * 100;
  const readFrac = (currentPageNo - 1) / (TOTAL_PAGES - 1);
  const wirdSegs = Math.min(wirdGoal, 24);
  const wirdLit = wirdGoal > 0 ? Math.round((Math.min(wirdDone, wirdGoal) / wirdGoal) * wirdSegs) : 0;
  const prevLabel = t("reader.prevPage");
  const nextLabel = t("reader.nextPage");
  const theme = prefs.autoNight && night ? (prefs.nightTheme ?? "night") : prefs.theme;
  const accent = prefs.accent !== "auto" ? ACCENTS[prefs.accent] : null;
  const effectiveParallax = !prefs.classicLook && prefs.parallax && motionLevel !== "off";
  const effectiveTilt = !prefs.classicLook && prefs.tilt3d && prefs.depth && motionLevel === "full";
  const effectiveReveal = prefs.reveal && motionLevel !== "off";
  const ambienceColor = THEME_LOOK[theme]?.frame ?? "#d4af37";

  /** Step ayah inside AyahActionSheet */
  const stepAyah = (d: number) => {
    if (!selected) return;
    const ch = chapters[`${lang}:${selected.surah}`];
    if (!ch) return;
    const v = ch.verses.find((x) => x.id === selected.verse.id + d);
    if (!v) return;
    if (!isVisible(selected.surah, v.id)) {
      navigateTo({ surah: selected.surah, ayah: v.id }, d > 0 ? 1 : -1, true);
    } else {
      document.getElementById(`ayah-${selected.surah}-${v.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setSelected({ surah: selected.surah, verse: v });
  };

  /** Pointer lamp + gentle spring 3D micro-tilt */
  const onStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" && !(prefs.ruler && e.type === "pointerdown")) return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const rx = px / Math.max(1, r.width);
    const ry = py / Math.max(1, r.height);
    // transform ghir (compositor): 0 layout, 0 repaint dyal l-ktab
    if (lampRef.current) lampRef.current.style.transform = `translate3d(${px.toFixed(0)}px, ${py.toFixed(0)}px, 0)`;
    if (rulerRef.current) rulerRef.current.style.transform = `translate3d(0, ${py.toFixed(0)}px, 0) translateY(-50%)`;
    if (effectiveTilt && e.pointerType === "mouse") {
      rawTiltY.set((rx - 0.5) * 2.4);
      rawTiltX.set(-(ry - 0.5) * 1.8);
    }
  };
  const onStageLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const ayahText = (s: number, v: Verse) => {
    const tj = prefs.tajweed ? tajweedMap[s] : null;
    const segs = tj?.[v.id];
    if (segs) return segs.map((sg, i) => (sg.rule ? <span key={i} className={`tj tj-${sg.rule}`}>{sg.text}</span> : <React.Fragment key={i}>{sg.text}</React.Fragment>));
    if (prefs.wordHover) return v.text.split(" ").map((w, i) => <React.Fragment key={i}>{i > 0 && " "}<span className={styles.w}>{w}</span></React.Fragment>);
    return v.text;
  };

  const formatFootNum = (lf: MushafSlice) => {
    const fmt = (n: number) => (prefs.digits === "latin" ? String(n) : toArabicDigits(n));
    if (lf.unit === "thumn") return `${fmt(lf.hizb)}·${fmt(lf.thumnInHizb)}`;
    if (lf.pageFrom === lf.pageTo) return fmt(lf.pageFrom);
    return `${fmt(lf.pageFrom)}–${fmt(lf.pageTo)}`;
  };

  /** Render one Mushaf leaf (supports single OR multi-surah segments for Thumn / Rub' / Hizb / Multi-Page!) */
  const renderLeaf = (lf: MushafSlice, side: "single" | "right" | "left") => {
    const headSurahMeta = getSurah(lf.segments[0].surah);
    const headJuz = juzOf(lf.segments[0].surah, lf.segments[0].from);
    const isAnyLoading = lf.segments.some((seg) => !chapters[`${lang}:${seg.surah}`]);

    const headRightText = (() => {
      if (lf.unit === "thumn") return t("unit.label.thumn", { h: lf.hizb, t: lf.thumnInHizb });
      if (lf.unit === "rub") return t("unit.label.rub", { h: lf.hizb, q: lf.quarterInHizb });
      if (lf.unit === "nisf") return t("unit.label.nisf", { h: lf.hizb, n: lf.quarterInHizb <= 2 ? 1 : 2 });
      if (lf.unit === "hizb") return t("unit.label.hizb", { h: lf.hizb });
      if (lf.pageFrom !== lf.pageTo) return `${t("reader.page")} ${lf.pageFrom}–${lf.pageTo}`;
      return `${t("reader.page")} ${lf.pageFrom}`;
    })();

    let verseStaggerIdx = 0;

    return (
      <div key={lf.key} className={`${styles.leaf} ${styles[`leaf_${side}`]} ${prefs.ornaments ? "" : styles.plain}`}>
        <div className={styles.sheen} aria-hidden />
        {/* Parallax breathing sacred medallion watermark */}
        {effectiveParallax && prefs.ornaments && (
          <motion.div className={styles.watermark} style={{ y: watermarkY }} aria-hidden>
            <MorphMedallion className={styles.watermarkSvg} />
          </motion.div>
        )}
        {/* Interactive Silk Bookmark Ribbon */}
        {prefs.bookmarkRibbon && !prefs.classicLook && side !== "left" && (
          <SilkBookmarkRibbon
            active={hasCpOnView}
            title={t("reader.goCheckpoint")}
            onClick={() => cp && goSurah(cp.surah, cp.ayah)}
            className={styles.silkRibbon}
          />
        )}
        <div className={styles.frame} aria-hidden>
          {(["tl", "tr", "bl", "br"] as const).map((c) => <CornerOrnament key={c} className={`${styles.corner} ${styles[`corner_${c}`]}`} />)}
        </div>

        {/* Running header */}
        {prefs.runHead && (
          <div className={styles.runHead}>
            <span>{t("common.juz")} {headJuz} · {t("studio.hizb")} {lf.hizb}</span>
            <span className="quran-text">سُورَةُ {headSurahMeta.ar}</span>
            <span>{headRightText}</span>
          </div>
        )}

        {isAnyLoading ? (
          <div className={styles.textLoading}>
            {[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ width: `${92 - i * 11}%` }} />)}
          </div>
        ) : (
          lf.segments.map((seg, segIdx) => {
            const segMeta = getSurah(seg.surah);
            const ch = chapters[`${lang}:${seg.surah}`];
            const verses = ch ? ch.verses.filter((v) => v.id >= seg.from && v.id <= seg.to) : [];
            const startsSurah = seg.from === 1;
            const segTj = prefs.tajweed ? tajweedMap[seg.surah] : null;

            return (
              <div key={`${seg.surah}-${seg.from}`} className={segIdx > 0 ? styles.segBlock : undefined}>
                {startsSurah && (
                  <motion.header
                    className={styles.surahHead}
                    style={effectiveParallax ? { y: bannerY } : undefined}
                    initial={{ opacity: 0, scale: 0.94, y: 12 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                  >
                    <div className={styles.banner}>
                      <SurahBanner
                        name={`سُورَةُ ${segMeta.ar}`}
                        left={`${toArabicDigits(segMeta.verses)} آية`}
                        right={segMeta.type === "mk" ? "مكية" : "مدنية"}
                      />
                    </div>
                    <p className={styles.surahInfo}>
                      {segMeta.id}. {segMeta.translit}{lang !== "ar" && <> — {surahMeaning(segMeta)}</>} · {segMeta.verses} {t("common.ayahs")} · {t(`common.${segMeta.type}` as DictKey)}
                    </p>
                  </motion.header>
                )}
                {startsSurah && seg.surah !== 1 && seg.surah !== 9 && (
                  <p className={`quran-text ${styles.basmala}`} data-reveal="soft">
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </p>
                )}

                {viewMode === "mushaf" ? (
                  <p
                    className={`quran-text ${styles.mushaf} ${prefs.wordHover && !segTj ? styles.wordMode : ""} ${prefs.ayahLines ? styles.ayahLines : ""} ${prefs.spotlight ? styles.spot : ""} ${prefs.dimRead ? styles.dimRead : ""} ${prefs.ayahNumbers ? "" : styles.noNums} ${effectiveReveal ? styles.reveal : ""} ${prefs.inkFx === "glow" || (prefs.inkGlow && prefs.inkFx === "flat") ? styles.inkGlow : ""}`}
                    style={{
                      fontSize: `calc(${spreadOn ? prefs.fontSize * 0.86 : prefs.fontSize}rem * var(--fs-k, 1))`,
                      lineHeight: prefs.lineHeight,
                      textAlign: prefs.align,
                      textAlignLast: "center",
                      wordSpacing: prefs.wordSpacing ? `${prefs.wordSpacing}em` : undefined,
                      paddingInline: 6 + prefs.pagePad,
                    }}
                  >
                    {verses.map((v) => {
                      const vi = verseStaggerIdx++;
                      const qs = prefs.markers ? quarterStart(seg.surah, v.id) : null;
                      const ts = prefs.thumnMarkers && !qs ? thumnStartAt(seg.surah, v.id) : null;
                      const fav = favorites.has(seg.surah, v.id);
                      const hlc = highlights.get(seg.surah, v.id);
                      const vKey = `${seg.surah}:${v.id}`;
                      const veiled = prefs.hide !== "off" && !revealedIds.has(vKey);
                      const words = veiled && prefs.hide === "first" ? v.text.split(" ") : null;
                      const isSel = selected?.surah === seg.surah && selected.verse.id === v.id;
                      const isPl = playingAyah === v.id && reciteSurah === seg.surah;

                      return (
                        <span
                          key={vKey}
                          id={`ayah-${seg.surah}-${v.id}`}
                          className={`${styles.ayah} ${ayahState(seg.surah, v.id)} ${isSel ? styles.isSelected : ""} ${isPl ? styles.isPlaying : ""} ${fav ? styles.isFav : ""} ${hlc ? styles[`hl_${hlc}`] : ""}`}
                          onClick={(e) => pickAyah(seg.surah, v, e)}
                          style={effectiveReveal ? { ["--i" as string]: Math.min(vi, 28) } : undefined}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && pickAyah(seg.surah, v)}
                        >
                          {qs && (v.id !== 1 || seg.surah === 1) && (
                            <span className={styles.rub} title={`${t("studio.hizb")} ${qs.hizb} ${QUARTER_GLYPH[qs.quarter]}`}>
                              ۞<small>{qs.quarter === 0 ? `${t("studio.hizb")} ${qs.hizb}` : QUARTER_GLYPH[qs.quarter]}</small>
                            </span>
                          )}
                          {ts && (
                            <span className={styles.thumnTag} title={t("unit.label.thumn", { h: ts.hizb, t: ts.thumnInHizb })}>
                              ✦<small>{t("reader.thumn")} {ts.thumnInHizb}/8</small>
                            </span>
                          )}
                          {!veiled ? ayahText(seg.surah, v) : words
                            ? <>{words[0]} <span className={styles.veil}>{words.slice(1).join(" ")}</span></>
                            : <span className={styles.veil}>{v.text}</span>}
                          <AyahMarker n={v.id} shape={prefs.marker} latin={prefs.digits === "latin"} className={styles.marker2}>
                            {isCp(seg.surah, v.id) && <Bookmark className={styles.ribbon} size={18} />}
                            {fav && <i className={styles.favDot} aria-hidden />}
                            {burst === vKey && <Burst />}
                          </AyahMarker>
                          {prefs.markers && isSajda(seg.surah, v.id) && <span className={styles.sajda} title={t("studio.sajda")}>۩</span>}{" "}
                          {prefs.inlineTr && !veiled && v.translation && <span className={styles.inTr} dir="auto">{v.translation}</span>}
                        </span>
                      );
                    })}
                  </p>
                ) : (
                  <ol className={styles.list}>
                    {verses.map((v) => {
                      const vKey = `${seg.surah}:${v.id}`;
                      const isSel = selected?.surah === seg.surah && selected.verse.id === v.id;
                      const isPl = playingAyah === v.id && reciteSurah === seg.surah;
                      return (
                        <li
                          key={vKey}
                          id={`ayah-${seg.surah}-${v.id}`}
                          data-reveal="soft"
                          className={`fx-card ${styles.card} ${ayahState(seg.surah, v.id)} ${isSel ? styles.isSelected : ""} ${isPl ? styles.isPlaying : ""}`}
                          onClick={(e) => pickAyah(seg.surah, v, e)}
                        >
                          <div className={styles.cardHead}>
                            <AyahMarker n={v.id} shape={prefs.marker} latin={prefs.digits === "latin"} className={styles.num} />
                            {isCp(seg.surah, v.id) && <span className={styles.cpTag}><Bookmark size={12} /> {t("card.at")}</span>}
                            {favorites.has(seg.surah, v.id) && <i className={styles.favDot} aria-hidden />}
                            {burst === vKey && <Burst />}
                          </div>
                          <p className="quran-text" style={{ fontSize: `calc(${prefs.fontSize * 0.9}rem * var(--fs-k, 1))` }}>{ayahText(seg.surah, v)}</p>
                          {v.translation && <p className={styles.trans}>{v.translation}</p>}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            );
          })
        )}

        <footer className={styles.pageFoot}>
          <span className={styles.pageNum}>{formatFootNum(lf)}</span>
          {lf.segments[0].from === 1 && side !== "left" && <p className={styles.hint}>{t("reader.hint")}</p>}
        </footer>
      </div>
    );
  };

  // All ayahs currently shown for Tasmia button
  const allShownTasmiaItems = (): TasmiaItem[] =>
    leaves.flatMap((lf) =>
      lf.segments.flatMap((seg) =>
        Array.from({ length: seg.to - seg.from + 1 }, (_, i) => ({ surah: seg.surah, ayah: seg.from + i }))
      )
    );

  const selectedSegEnd = selected
    ? (leaves.flatMap((lf) => lf.segments).find((sg) => sg.surah === selected.surah && selected.verse.id >= sg.from && selected.verse.id <= sg.to)?.to ?? getSurah(selected.surah).verses)
    : 0;

  return (
    <MotionConfig reducedMotion={motionLevel === "off" ? "always" : "user"}>
    <div
      data-motion={motionLevel}
      className={`${styles.wrap} ${focus ? styles.focus : ""} ${focus && zenHidden ? styles.zenHidden : ""} ${focus && zenDim ? styles.zenDim : ""}`}
      style={{
        ["--acc" as string]: tpl.accent,
        ["--glow" as string]: tpl.glow,
        ["--tpl-from" as string]: tpl.from,
        ["--tpl-to" as string]: tpl.to,
      }}
    >
      {/* Halo dyal t-thème mor l-ktab: CSS tabt (bla canvas, bla animation) -> 0 khdma l l-GPU f kol frame */}
      {theme === "riyah" ? <WindLattice color={accent ?? ambienceColor} motion={motionLevel} page={`${leaves.map((l) => l.key).join("+")}-${viewMode}`} dir={dir} /> : prefs.ambience && !prefs.classicLook && (
        <div className={styles.ambience} style={{ ["--amb" as string]: ambienceColor }} aria-hidden />
      )}

      {/* Spring-smoothed top reading filament */}
      <motion.div className={styles.readBar} style={{ scaleX: smoothStage }} aria-hidden />

      {/* Scroll-Triggered Sticky Floating Mini-Header (component bo7do: l-scroll ma kay-rendrich l-mushaf kaml) */}
      {!focus && !prefs.classicLook && (
        <StickyHud
          title={meta.ar}
          headline={unitHeadline}
          playing={playingAyah !== null}
          atStart={atStart}
          atEnd={atEnd}
          prevLabel={prevLabel}
          nextLabel={nextLabel}
          onTurn={turnPage}
        />
      )}

      {/* Luminous click ripples */}
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          className={styles.ripple}
          style={{ left: r.x, top: r.y }}
          initial={{ scale: 0, opacity: 0.9 }}
          animate={{ scale: 1, opacity: 0 }}
          transition={{ duration: 0.85, ease: EASE }}
          aria-hidden
        />
      ))}

      {/* ===== Bandeau dyal l-khatma ===== */}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        className={`glass-panel ${styles.top}`}
      >
        {khatma ? (
          <>
            <Link href="/khatma" className={styles.back} aria-label={t("reader.back")}><ArrowLeft size={17} /> <span className={styles.hideSm}>{t("reader.back")}</span></Link>
            <div className={styles.titleBox}>
              <span className={styles.tplName}>{tpl.glyph} {t(`tpl.${tpl.id}` as DictKey)}</span>
              <h1 className={styles.title}>{khatma.title}</h1>
            </div>
          </>
        ) : (
          <>
            <Link href="/home" className={styles.back} aria-label={t("nav.home")}><ArrowLeft size={17} /> <span className={styles.hideSm}>{t("nav.home")}</span></Link>
            <div className={styles.titleBox} data-free="">
              <span className={styles.tplName}>{t("quran.kicker")}</span>
              <h1 className={styles.title}>{t("quran.title")}</h1>
            </div>
          </>
        )}
        {lang !== "ar" && (
          <div className={styles.segment}>
            {(["mushaf", "translation"] as Mode[]).map((m) => (
              <button key={m} type="button" className={mode === m ? styles.segOn : ""} onClick={() => setMode(m)}>
                {mode === m && <motion.span layoutId="modePill" className={styles.segPill} transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                <span>{t(`reader.mode.${m}` as DictKey)}</span>
              </button>
            ))}
          </div>
        )}
        {khatma ? <div className={styles.topActions}>
          <div className={styles.members}>
            {khatma.members.slice(0, 5).map((m) => (
              <span key={m.id} title={m.username} className={styles.mAvatar}>
                {m.username.slice(0, 1).toUpperCase()}
                {m.owner && <Crown size={9} className={styles.crown} />}
              </span>
            ))}
          </div>
          <button type="button" className="icon-btn" onClick={() => setActivityOpen((v) => !v)} title={t("reader.activity")} aria-label={t("reader.activity")}><ActivityIcon size={17} /></button>
          <button type="button" className="btn-gold" onClick={() => setShareOpen(true)}><Share2 size={16} /> <span className={styles.hideSm}>{t("share.title")}</span></button>
        </div> : (
          <div className={styles.topActions}>
            <Link href="/khatma" className="btn-ghost" title={t("nav.khatmas")}><BookOpen size={16} /> <span className={styles.hideSm}>{t("nav.short.khatmas")}</span></Link>
          </div>
        )}
        <span className={styles.topFill} style={{ transform: `scaleX(${progress / 100})` }} aria-hidden />
      </motion.header>

      <div className={`${styles.deck} ${prefs.showHud === false ? styles.noHud : ""}`}>
        {/* ===== Rail dyal l-outils ===== */}
        <motion.aside
          className={styles.rail}
          data-bottom-dock=""
          aria-label={t("settings.title")}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 28, delay: 0.06 }}
        >
          <button type="button" className={styles.rb} onClick={() => setDrawer(true)} aria-label={t("reader.surahs")}><List size={19} /><span>{t("reader.surahs")}</span></button>
          <div className={styles.gotoWrap} ref={gotoBox}>
            <button type="button" className={`${styles.rb} ${gotoOpen ? styles.rbOn : ""}`} onClick={() => setGotoOpen((v) => !v)} aria-expanded={gotoOpen} aria-label={t("reader.goto")}>
              <Compass size={19} /><span>{t("reader.goto")}</span>
            </button>
            <AnimatePresence>
              {gotoOpen && (
                <motion.div
                  className={`${styles.gotoPanel} ${styles.railPop}`}
                  role="dialog"
                  aria-label={t("reader.goto")}
                  initial={{ opacity: 0, scale: 0.94, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 4 }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                >
                  <div className={styles.gotoTabs} role="tablist">
                    {(["juz", "hizb", "thumn"] as GotoTab[]).map((gt) => (
                      <button key={gt} type="button" role="tab" aria-selected={gotoTab === gt} className={gotoTab === gt ? styles.gotoTabOn : ""} onClick={() => setGotoTab(gt)}>
                        {gotoTab === gt && <motion.span layoutId="gotoTabPill" className={styles.gotoTabPill} transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                        <span>{t(`reader.goto.tab.${gt}` as DictKey)}</span>
                      </button>
                    ))}
                  </div>

                  {gotoTab === "juz" && (
                    <>
                      <form className={styles.gotoForm} onSubmit={(e) => { e.preventDefault(); goPage(Number(gotoPage)); }}>
                        <label htmlFor="goto-page">{t("reader.goto.page")}</label>
                        <div>
                          <input id="goto-page" autoFocus type="number" inputMode="numeric" min={1} max={TOTAL_PAGES} value={gotoPage}
                            placeholder={String(currentPageNo)} onChange={(e) => setGotoPage(e.target.value)} />
                          <button className="btn-gold" type="submit" disabled={!gotoPage}>{t("reader.goto.go")}</button>
                        </div>
                      </form>
                      <span className={styles.gotoLabel}>{t("reader.goto.juz")}</span>
                      <div className={styles.juzGrid}>
                        {Array.from({ length: 30 }, (_, i) => (
                          <button key={i} type="button" className={currentJuz === i + 1 ? styles.juzOn : ""} onClick={() => goJuz(i + 1)}>{i + 1}</button>
                        ))}
                      </div>
                    </>
                  )}

                  {gotoTab === "hizb" && (
                    <>
                      <span className={styles.gotoLabel}>{t("reader.goto.hizb")}</span>
                      <div className={styles.hizbGrid}>
                        {Array.from({ length: TOTAL_HIZBS }, (_, i) => (
                          <button key={i} type="button" className={currentThumn.hizb === i + 1 ? styles.juzOn : ""} onClick={() => goHizb(i + 1)}>{i + 1}</button>
                        ))}
                      </div>
                    </>
                  )}

                  {gotoTab === "thumn" && (
                    <>
                      <div className={styles.hizbPickRow}>
                        <button type="button" onClick={() => setGotoHizbPick((h) => Math.max(1, h - 1))} aria-label="-">−</button>
                        <strong>{t("reader.goto.thumn", { h: gotoHizbPick })}</strong>
                        <button type="button" onClick={() => setGotoHizbPick((h) => Math.min(TOTAL_HIZBS, h + 1))} aria-label="+">+</button>
                      </div>
                      <div className={styles.thumnGrid}>
                        {Array.from({ length: 8 }, (_, i) => {
                          const isHere = currentThumn.hizb === gotoHizbPick && currentThumn.thumnInHizb === i + 1;
                          return (
                            <button key={i} type="button" className={isHere ? styles.juzOn : ""} onClick={() => goThumnInHizb(gotoHizbPick, i + 1)}>
                              <strong>{t("reader.thumn")} {i + 1}</strong>
                              <small>{i + 1}/8</small>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <i className={styles.railSep} aria-hidden />
          <button type="button" className={styles.rb} aria-label={t("audio.play")}
            onClick={() => startRecitation(
              primarySurah,
              cp && cp.surah === primarySurah && hasStarted ? cp.ayah : primaryAyah
            )}>
            <Headphones size={19} /><span>{t("audio.play")}</span>
          </button>
          <button type="button" className={styles.rb} aria-label={t("reader.tasmiaPage")} onClick={() => setTasmia({
            items: allShownTasmiaItems(),
            title: `${t("tasmia.title")} · ${unitHeadline}`,
          })}>
            <Mic size={19} /><span>{t("reader.tasmiaPage")}</span>
          </button>
          {cp && (
            <button type="button" className={`${styles.rb} ${styles.rbGold}`} aria-label={t(free ? "quran.goMark" : "reader.goCheckpoint")} onClick={() => goSurah(cp.surah, cp.ayah)}>
              <Bookmark size={19} /><span>{t(free ? "quran.goMark" : "reader.goCheckpoint")}</span>
            </button>
          )}
          <i className={styles.railSep} aria-hidden />
          <ReaderSettings prefs={prefs} onChange={setPrefs} onReset={resetPrefs} canSpread={wide}
            rail={{ wrap: styles.railItem, trigger: styles.rb, active: styles.rbOn, panel: styles.railPop }} />
          <button type="button" className={`${styles.rb} ${autoScroll ? styles.rbOn : ""}`} onClick={() => setAutoScroll((v) => !v)} aria-label={t("reader.autoScroll")} aria-pressed={autoScroll}>
            <ChevronsDown size={19} className={autoScroll ? styles.scrolling : ""} /><span>{t("reader.autoScroll")}</span>
          </button>
          <button type="button" className={`${styles.rb} ${styles.rbFocus}`} onClick={() => setFocus((v) => !v)} aria-label={t("reader.focus")} aria-pressed={focus}>
            {focus ? <Minimize2 size={18} /> : <Maximize2 size={18} />}<span>{t("reader.focus")}</span>
          </button>
        </motion.aside>

        {/* ===== L-ktab + Morphing Atelier Bar ===== */}
        <div className={styles.center}>
          {prefs.morphBar && !focus && (
            <AtelierBar
              prefs={prefs}
              onChange={setPrefs}
              unitHeadline={unitHeadline}
              unitSub={unitSub}
              estMinutes={view.estMinutes}
            />
          )}

          {prefs.hide !== "off" && <p className={styles.hideHint}><EyeOff size={15} /> {t("reader.hideHint")}</p>}

          <div
            ref={stageRef}
            className={styles.stage}
            data-theme={theme}
            data-tone={themeTone(theme)}
            data-frame={prefs.frame}
            data-depth={prefs.depth ? "on" : "off"}
            data-grain={prefs.grain === false ? "off" : "on"}
            data-paper={prefs.grain === false ? "plain" : prefs.paper}
            data-ink={prefs.inkGlow && prefs.inkFx === "flat" ? "glow" : prefs.inkFx}
            data-hl={prefs.hlStyle}
            data-corner={prefs.corner}
            onPointerMove={onStageMove}
            onPointerDown={onStageMove}
            onPointerLeave={onStageLeave}
            style={{
              ...(accent ? { ["--frame" as string]: accent, ["--frame-soft" as string]: `color-mix(in srgb, ${accent} 36%, transparent)` } : null),
              opacity: prefs.brightness,
              ["--font-quran" as string]: MUSHAF_FONTS[prefs.font],
              maxWidth: prefs.narrow && !spreadOn ? 880 : undefined,
              ["--measure" as string]: prefs.measure < 1 ? `${Math.round(prefs.measure * 100)}%` : undefined,
              width: "100%",
              marginInline: "auto",
            }}
          >
            <span className={styles.aura} aria-hidden />
            <span className={styles.cover} aria-hidden />
            <span className={`${styles.stack} ${styles.stackR}`} style={{ ["--k" as string]: readFrac }} aria-hidden />
            <span className={`${styles.stack} ${styles.stackL}`} style={{ ["--k" as string]: 1 - readFrac }} aria-hidden />
            {focus && <span className={styles.zenBg} aria-hidden />}
            {(prefs.tapZones || focus) && (
              <>
                <button type="button" className={`${styles.tap} ${styles.tapL}`} onClick={() => turnPage(1)} aria-label={t("reader.tapNext")} />
                <button type="button" className={`${styles.tap} ${styles.tapR}`} onClick={() => turnPage(-1)} aria-label={t("reader.tapPrev")} />
              </>
            )}

            <motion.div
              className={styles.tiltShell}
              style={effectiveTilt ? { rotateX: tiltX, rotateY: tiltY, transformPerspective: 2200 } : undefined}
            >
              <AnimatePresence mode="wait" custom={dir}>
                <motion.article
                  key={`${leaves.map((l) => l.key).join("+")}-${viewMode}-${lang}`}
                  className={`${styles.page} ${spreadOn && leaves.length === 2 ? styles.spread : ""}`}
                  custom={dir}
                  variants={flipV}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  onPanEnd={onPanEnd}
                  style={{ transformPerspective: 2200, touchAction: "pan-y" }}
                >
                  <span className={styles.curlShade} aria-hidden />
                  {leaves.length === 2 ? (
                    <div className={styles.book}>
                      {renderLeaf(leaves[0], "right")}
                      <span className={styles.spine} aria-hidden />
                      {renderLeaf(leaves[1], "left")}
                    </div>
                  ) : renderLeaf(leaves[0], "single")}
                </motion.article>
              </AnimatePresence>
            </motion.div>

            <span className={styles.lampClip} aria-hidden><span ref={lampRef} className={styles.lamp} /></span>
            {prefs.warmFilter > 0 && (
              <span className={styles.warmVeil} style={{ opacity: prefs.warmFilter }} aria-hidden />
            )}
            {prefs.ruler && (
              <span ref={rulerRef} className={styles.ruler} style={{ height: `calc(${(prefs.fontSize * prefs.lineHeight).toFixed(2)}rem * var(--fs-k, 1))` }} aria-hidden />
            )}
          </div>

          {/* ===== Teqlab + ruban dyal l-mushaf kaml ===== */}
          <nav className={styles.pager} dir="rtl">
            <motion.button
              type="button"
              className={styles.turn}
              disabled={atStart}
              onClick={() => turnPage(-1)}
              aria-label={prevLabel}
              title={prevLabel}
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
            >
              <ChevronRight size={22} /><small>{prevLabel}</small>
            </motion.button>
            <div className={styles.band}>
              <div className={styles.bandHead} dir="auto">
                <span className={styles.pagerNum}>{unitHeadline}</span>
                {view.dots && (
                  <div className={styles.dots}>
                    {view.dots.targets.map((tg, i) => {
                      const active = view.dots!.activeIndices.includes(i);
                      const past = i < Math.min(...view.dots!.activeIndices);
                      return (
                        <button
                          key={i}
                          type="button"
                          aria-label={view.dots!.labels[i]}
                          title={view.dots!.labels[i]}
                          className={`${styles.dot} ${active ? styles.dotOn : ""} ${past ? styles.dotPast : ""}`}
                          onClick={() => navigateTo(tg)}
                        />
                      );
                    })}
                  </div>
                )}
                <span className={styles.scrubLabel}>{t("reader.scrub", { p: scrubPage, j: scrubJuz })}</span>
              </div>
              <div className={styles.juzBar} dir="rtl">
                {JUZ_PAGES.map((pg, i) => (
                  <i key={i} style={{ flexGrow: (JUZ_PAGES[i + 1] ?? TOTAL_PAGES + 1) - pg }}
                    className={`${i + 1 < scrubJuz ? styles.jbPast : ""} ${i + 1 === scrubJuz ? styles.jbHere : ""} ${i + 1 === cpJuz ? styles.jbCp : ""}`}><b>{i + 1}</b></i>
                ))}
                <input type="range" min={1} max={TOTAL_PAGES} step={1} value={scrubPage} aria-label={t("reader.goto.page")}
                  onChange={(e) => setScrub(Number(e.target.value))}
                  onPointerUp={() => { if (scrub != null) { goPage(scrub); setScrub(null); } }}
                  onKeyUp={() => { if (scrub != null) { goPage(scrub); setScrub(null); } }}
                  onBlur={() => setScrub(null)} />
                <span className={`${styles.thumb} ${scrub != null ? styles.thumbOn : ""}`} style={{ left: `${100 - scrubPct}%` }} aria-hidden />
                {scrub != null && (
                  <em className={styles.bubble} style={{ ["--p" as string]: `${100 - scrubPct}%` }}>
                    {t("reader.page")} {scrubPage} · {surahName(getSurah(scrubStart.surah))}
                  </em>
                )}
              </div>
            </div>
            <motion.button
              type="button"
              className={styles.turn}
              disabled={atEnd}
              onClick={() => turnPage(1)}
              aria-label={nextLabel}
              title={nextLabel}
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
            >
              <ChevronLeft size={22} /><small>{nextLabel}</small>
            </motion.button>
          </nav>
        </div>

        {/* ===== HUD: Staggered entrance ===== */}
        {prefs.showHud !== false && <aside className={styles.lens} aria-label={t("reader.hud.progress")}>
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.05 }}
            className={`glass-panel fx-card ${styles.hCard} ${styles.hRing}`}
          >
            <div className={styles.ring}>
              <svg viewBox="0 0 120 120" aria-hidden>
                <defs>
                  <linearGradient id="rdRing" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#5fd3a0" /><stop offset="0.55" stopColor="#d4af37" /><stop offset="1" stopColor="#fff4d6" />
                  </linearGradient>
                </defs>
                <circle cx="60" cy="60" r="52" className={styles.ringBg} />
                <circle cx="60" cy="60" r="52" className={styles.ringFg} pathLength={100} style={{ strokeDashoffset: 100 - progress }} />
                <g className={styles.ringDot} style={{ rotate: `${progress * 3.6}deg` }}><circle cx="112" cy="60" r="4.5" /></g>
              </svg>
              <div className={`fx-pop ${styles.ringMid}`}><strong>{progress.toFixed(1)}<i>%</i></strong><small>{t("reader.hud.progress")}</small></div>
            </div>
            <div className={styles.hMeta}>
              <span className={styles.hLabel}><Bookmark size={12} /> {t(free ? "quran.mark" : "card.at")}</span>
              {cp ? (
                <>
                  <strong>{surahName(getSurah(cp.surah))} · {cp.ayah}</strong>
                  <small>{t("common.juz")} {juzOf(cp.surah, cp.ayah)}</small>
                </>
              ) : <small>{t("quran.noMark")}</small>}
            </div>
            {khatma?.completed && <div className={styles.completed}>✦ {t("reader.completedBanner")} ✦</div>}
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.11 }}
            className={`glass-panel fx-card ${styles.hCard} ${styles.hNow}`}
          >
            <span className={styles.hLabel}><Compass size={12} /> {t("reader.hud.now")}</span>
            <div className={styles.nowRow}>
              <strong className={`fx-pop ${styles.nowNum}`}>
                {prefs.pageUnit === "thumn" ? (
                  <>{currentThumn.thumn}<i>/480</i></>
                ) : prefs.pageUnit === "hizb" ? (
                  <>{currentThumn.hizb}<i>/60</i></>
                ) : (
                  <>{currentPageNo}<i>/{TOTAL_PAGES}</i></>
                )}
              </strong>
              <span className={`quran-text ${styles.nowAr}`}>{meta.ar}</span>
            </div>
            <i className={styles.nowBar}><b style={{ transform: `scaleX(${currentPageNo / TOTAL_PAGES})` }} /></i>
            <small>{t("unit.label.thumn", { h: currentThumn.hizb, t: currentThumn.thumnInHizb })} · {t("reader.hud.left", { n: TOTAL_PAGES - currentPageNo })}</small>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.17 }}
            className={`glass-panel fx-card ${styles.hCard} ${styles.hWird} ${wirdGoal > 0 && wirdDone >= wirdGoal ? styles.hDone : ""}`}
          >
            <span className={styles.hLabel}><Target size={12} /> {t("reader.wird")}</span>
            {wirdGoal > 0
              ? <strong className={`fx-pop ${styles.nowNum}`}>{Math.min(wirdDone, wirdGoal)}<i>/{wirdGoal}</i></strong>
              : <strong className={`fx-pop ${styles.nowNum}`}>{wirdDone}<i> {t("reader.page")}</i></strong>}
            <div className={styles.wirdSegs}>
              {Array.from({ length: wirdSegs }, (_, i) => <i key={i} className={i < wirdLit ? styles.wOn : ""} />)}
            </div>
            <SessionChip pages={sessionPages} onTick={logSeconds} />
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.23 }}
            className={`glass-panel fx-card ${styles.hCard} ${styles.hMap}`}
            data-fx-flat
          >
            <span className={styles.hLabel}>{t("reader.hud.map")}</span>
            <div className={styles.jMap}>
              {Array.from({ length: 30 }, (_, i) => (
                <button key={i} type="button" aria-label={`${t("common.juz")} ${i + 1}`} onClick={() => goJuz(i + 1)}
                  className={`${!free && i + 1 < cpJuz ? styles.jRead : ""} ${i + 1 === cpJuz ? styles.jCp : ""} ${currentJuz === i + 1 ? styles.jHere : ""}`}>{i + 1}</button>
              ))}
            </div>
          </motion.section>

          {resume && cp && pageOf(resume.surah, resume.ayah) !== pageOf(cp.surah, cp.ayah) && (
            <button type="button" className={`btn-ghost ${styles.resume}`} onClick={() => { goSurah(resume.surah, resume.ayah); setResume(null); }}>
              <History size={16} /> {t("reader.resume", { n: pageOf(resume.surah, resume.ayah) })}
            </button>
          )}
        </aside>}
      </div>

      {/* ===== Mode Khalwa (Focus) ===== */}
      <AnimatePresence>
        {focus && (
          <motion.div key="zen" className={styles.zen} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className={styles.zenTop}>
              <button type="button" className={styles.zenBtn} onClick={() => setFocus(false)} aria-label={t("reader.focusExit")} title={t("reader.focusExit")}><Minimize2 size={17} /></button>
              <div className={styles.zenTitle}>
                <span>{t("zen.title")}</span>
                <strong className="quran-text">سُورَةُ {meta.ar}</strong>
              </div>
              <button type="button" className={`${styles.zenBtn} ${zenDim ? styles.zenOn : ""}`} onClick={() => setZenDim((v) => !v)} aria-pressed={zenDim} title={t("zen.dim")} aria-label={t("zen.dim")}><Moon size={16} /></button>
            </div>
            <div className={styles.zenBottom} dir="ltr">
              <button type="button" className={styles.zenBtn} disabled={atEnd} onClick={() => turnPage(1)} aria-label={nextLabel}><ChevronLeft size={20} /></button>
              <div className={styles.zenMid}>
                <div className={styles.zenMeta}>
                  <strong>{unitHeadline}</strong>
                  <span>{t("common.juz")} {currentJuz} · {Math.round(readFrac * 100)}%</span>
                </div>
                <i className={styles.zenBar}><b style={{ transform: `scaleX(${currentPageNo / TOTAL_PAGES})` }} /></i>
              </div>
              <button type="button" className={styles.zenBtn} disabled={atStart} onClick={() => turnPage(-1)} aria-label={prevLabel}><ChevronRight size={20} /></button>
            </div>
            <p className={styles.zenHint}>{t("zen.hint")}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== Drawer dyal s-souwar ===== */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className={styles.scrim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              className={styles.drawer}
              initial={{ x: lang === "ar" ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: lang === "ar" ? "100%" : "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 34 }}
            >
              <div className={styles.drawerHead}>
                <h3>{t("reader.surahs")}</h3>
                <button type="button" className="icon-btn" onClick={() => setDrawer(false)}><X size={17} /></button>
              </div>
              <div className={styles.dTabs} role="tablist">
                {(["surahs", "ayat", "fav", "marks"] as const).map((tb) => (
                  <button key={tb} type="button" role="tab" aria-selected={drawerTab === tb} className={drawerTab === tb ? styles.dTabOn : ""} onClick={() => setDrawerTab(tb)}>
                    {drawerTab === tb && <motion.span layoutId="drawerTab" className={styles.dTabPill} transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                    <span>{tb === "fav" && <Heart size={13} />}{tb === "marks" && <Highlighter size={13} />} {t(`reader.tab.${tb}` as DictKey)}{tb === "fav" && favorites.list.length > 0 ? ` · ${favorites.list.length}` : ""}</span>
                  </button>
                ))}
              </div>
              {drawerTab === "surahs" && (
                <>
                  <label className={styles.search}>
                    <Search size={16} />
                    <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("reader.search")} />
                  </label>
                  <ul className={styles.surahList}>
                    {filtered.map((s) => {
                      const done = !free && hasStarted && !!cp && (s.id < cp.surah || (s.id === cp.surah && cp.ayah >= s.verses));
                      const here = !!cp && s.id === cp.surah && hasStarted;
                      return (
                        <li key={s.id}>
                          <button type="button" className={`${styles.surahItem} ${s.id === primarySurah ? styles.surahOn : ""}`} onClick={() => goSurah(s.id)}>
                            <span className={styles.diamond}><span>{s.id}</span></span>
                            <span className={styles.sName}>
                              <strong>{surahName(s)}</strong>
                              <small>{lang !== "ar" ? surahMeaning(s) : s.translit} · {s.verses}</small>
                            </span>
                            {here ? <Bookmark size={15} className={styles.sCp} /> : done ? <Check size={15} className={styles.sDone} /> : null}
                            <span className={`quran-text ${styles.sAr}`}>{s.ar}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              {drawerTab === "ayat" && (
                <>
                  <label className={styles.search}>
                    <Search size={16} />
                    <input autoFocus value={ayahQuery} onChange={(e) => setAyahQuery(e.target.value)} placeholder={t("reader.searchAyah")} />
                  </label>
                  <ul className={styles.surahList}>
                    {ayahQuery.trim() && ayahResults.length === 0 && <li className={styles.muted}>{t("reader.noResult")}</li>}
                    {ayahResults.map((v) => (
                      <li key={v.id}>
                        <button type="button" className={styles.resItem} onClick={() => goSurah(primarySurah, v.id)}>
                          <span className={styles.diamond}><span>{v.id}</span></span>
                          <span className={styles.resText}>
                            <span className="quran-text">{v.text}</span>
                            {v.translation && <small>{v.translation}</small>}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {drawerTab === "fav" && (
                <ul className={styles.surahList}>
                  {favorites.list.length === 0 && <li className={styles.muted}>{t("reader.noFav")}</li>}
                  {favorites.list.map((f) => {
                    const [fs, fa] = f.split(":").map(Number);
                    const sm = getSurah(fs);
                    return (
                      <li key={f}>
                        <button type="button" className={styles.surahItem} onClick={() => goSurah(fs, fa)}>
                          <span className={styles.diamond}><span>{fa}</span></span>
                          <span className={styles.sName}>
                            <strong>{surahName(sm)}</strong>
                            <small>{t("common.ayah")} {fa} · {t("reader.page")} {pageOf(fs, fa)}</small>
                          </span>
                          <Heart size={15} className={styles.sCp} />
                          <span className={`quran-text ${styles.sAr}`}>{sm.ar}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {drawerTab === "marks" && (
                <ul className={styles.surahList}>
                  {Object.keys(highlights.map).length === 0 && <li className={styles.muted}>{t("reader.noMarks")}</li>}
                  {Object.entries(highlights.map).map(([key, color]) => {
                    const [hs, ha] = key.split(":").map(Number);
                    const sm = getSurah(hs);
                    return (
                      <li key={key}>
                        <button type="button" className={styles.surahItem} onClick={() => goSurah(hs, ha)}>
                          <span className={`${styles.hlDot} ${styles[`hl_${color}`]}`} />
                          <span className={styles.sName}>
                            <strong>{surahName(sm)}</strong>
                            <small>{t("common.ayah")} {ha} · {t("reader.page")} {pageOf(hs, ha)}</small>
                          </span>
                          <span className={`quran-text ${styles.sAr}`}>{sm.ar}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ===== Activité ===== */}
      <AnimatePresence>
        {activityOpen && khatma && (
          <motion.aside
            className={`glass-panel ${styles.activity}`}
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className={styles.drawerHead}>
              <h3>{t("reader.activity")}</h3>
              <button type="button" className="icon-btn" onClick={() => setActivityOpen(false)}><X size={17} /></button>
            </div>
            {activity.length === 0 ? <p className={styles.muted}>{t("reader.noActivity")}</p> : (
              <ul className={styles.feed}>
                {activity.map((a) => (
                  <li key={a.id}>
                    <span className={styles.mAvatar}>{a.username.slice(0, 1).toUpperCase()}</span>
                    <div>
                      <p><strong>{a.username}</strong> {t(`act.${a.type}` as DictKey, { surah: surahName(getSurah(a.surah ?? 1)), ayah: a.ayah ?? 1 })}</p>
                      <small>{new Date(a.createdAt).toLocaleString(lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR", { dateStyle: "medium", timeStyle: "short" })}</small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      <AyahActionSheet
        surah={selected?.surah ?? primarySurah}
        verse={selected?.verse ?? null}
        isCheckpoint={!!selected && isCp(selected.surah, selected.verse.id)}
        pointsIfCheckpoint={selected && !free ? pointsFor(selected.surah, selected.verse.id) : 0}
        free={free}
        accent={tpl.accent}
        busy={busy}
        reciter={reciter}
        onReciterChange={changeReciter}
        onHifd={doHifd}
        onCheckpoint={doCheckpoint}
        onSaveKhatira={saveKhatira}
        onPlayFrom={(a) => startRecitation(selected?.surah ?? primarySurah, a)}
        onTasmia={openTasmia}
        pageEnd={selectedSegEnd}
        onClose={() => setSelected(null)}
        onStep={stepAyah}
        canPrev={!!selected && selected.verse.id > 1}
        canNext={!!selected && selected.verse.id < getSurah(selected.surah).verses}
      />

      <RecitationDock key={reciteSurah} ref={dock} surah={reciteSurah} reciter={reciter} onReciterChange={changeReciter} onAyah={onRecitedAyah} />

      <TasmiaModal open={!!tasmia} items={tasmia?.items ?? []} title={tasmia?.title} reciter={reciter} onClose={() => setTasmia(null)} />

      {khatma && <ShareKhatmaModal open={shareOpen} onClose={() => setShareOpen(false)} khatma={khatma} onUpdated={setKhatma} />}
    </div>
    </MotionConfig>
  );
};

/** Mini-header li kay-ban mli kat-hbet (Scroll-Triggered) — state dyalo bo7do */
const StickyHud = ({ title, headline, playing, atStart, atEnd, prevLabel, nextLabel, onTurn }: {
  title: string; headline: string; playing: boolean; atStart: boolean; atEnd: boolean;
  prevLabel: string; nextLabel: string; onTurn: (d: number) => void;
}) => {
  const { scrollY } = useScroll();
  const [shown, setShown] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => {
    const s = y > 260;
    setShown((cur) => (cur === s ? cur : s));
  });
  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          key="sticky-hud"
          className={styles.stickyHud}
          initial={{ y: -64, opacity: 0, scale: 0.94 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -64, opacity: 0, scale: 0.94 }}
          transition={{ type: "spring", stiffness: 360, damping: 30 }}
          dir="ltr"
        >
          <button type="button" className={styles.stickyBtn} disabled={atEnd} onClick={() => onTurn(1)} aria-label={nextLabel}>
            <ChevronLeft size={16} />
          </button>
          <div className={styles.stickyMid}>
            <strong className="quran-text">سُورَةُ {title}</strong>
            <span>{headline}</span>
            {playing && <i className={styles.eqBars} aria-hidden><b /><b /><b /></i>}
          </div>
          <button type="button" className={styles.stickyBtn} disabled={atStart} onClick={() => onTurn(-1)} aria-label={prevLabel}>
            <ChevronRight size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/** Explosion sghira dyal nour mli kaytsjel checkpoint */
const Burst = () => (
  <span className={styles.burst} aria-hidden>
    {Array.from({ length: 12 }).map((_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return (
        <motion.i
          key={i}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: Math.cos(a) * 46, y: Math.sin(a) * 46, opacity: 0, scale: 0.3 }}
          transition={{ duration: 1.1, ease: "easeOut" }}
        />
      );
    })}
  </span>
);
