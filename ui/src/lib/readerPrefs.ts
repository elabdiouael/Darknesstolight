"use client";

// Réglages dyal l-9raya (persistés): thème, tajweed, division (page/thumn/rub/hizb/ayahs), 7araka, son...
import { useLocalState } from "./localStore";
import { PageUnit } from "./mushafUnits";
import { AmbientSound } from "./ambientAudio";

export type MushafTheme =
  | "emerald" | "parchment" | "sepia" | "night"
  | "madina" | "lapis" | "kiswa" | "andalus" | "rose"
  | "sahara" | "pearl" | "eink" | "firuz" | "amethyst" | "ottoman" | "aurora"
  | "majorelle" | "zaytoun" | "qamar" | "oled" | "nuhas" | "chefchaouen" | "fajr" | "naana" | "riyah";

/** Thèmes b mchhed 3D 7ay mor l-mushaf */
export const LIVE_THEMES: MushafTheme[] = ["riyah"];
/** Ga3 l-thèmes b t-tartib dyal l-affichage */
export const MUSHAF_THEMES: MushafTheme[] = [
  "riyah", "emerald", "lapis", "kiswa", "night", "firuz", "amethyst", "ottoman", "aurora",
  "majorelle", "zaytoun", "qamar", "nuhas", "oled",
  "madina", "parchment", "sepia", "andalus", "rose", "sahara", "pearl", "eink",
  "chefchaouen", "fajr", "naana",
];
/** Thèmes b wr9a fat7a (l-alwan dyal tajweed w d-dell kay-tbeddlou) */
export const LIGHT_THEMES: MushafTheme[] = ["madina", "parchment", "sepia", "andalus", "rose", "sahara", "pearl", "eink", "chefchaouen", "fajr", "naana"];
export const themeTone = (t: MushafTheme) => (LIGHT_THEMES.includes(t) ? "light" : "dark");

/** Niveau dyal l-7araka f l-mushaf: full (kolchi) / soft (ghir l-khfif) / off (bla animation) */
export type MotionLevel = "full" | "soft" | "off";
export const MOTION_LEVELS: MotionLevel[] = ["full", "soft", "off"];

export interface ReaderPrefs {
  theme: MushafTheme;
  tajweed: boolean;
  spread: boolean;          // double page (desktop)
  fontSize: number;         // rem
  lineHeight: number;
  wordHover: boolean;       // highlight kelma b kelma
  markers: boolean;         // rob3 / thumn l-hizb, sajda...
  font: MushafFont;         // khatt: uthmani / naskh / kufi
  align: "justify" | "center";
  flip: PageFlip;           // animation dyal t-teqlab dyal la page
  ayahLines: boolean;       // kol aya f ster
  spotlight: boolean;       // l-aya li t7t souris kat-ban, l-ba9i kay-ghber
  dimRead: boolean;         // li t9ra kay-ghber
  ornaments: boolean;       // cadre + zakharif
  ayahNumbers: boolean;
  narrow: boolean;          // page diy9a (ster 9sir = 9raya ashel)
  brightness: number;       // 0.45 .. 1
  autoSpeed: number;        // px / tanya (défilement auto)
  hide: HideMode;           // mode mémorisation: n-nass mkhbi 7ta t-click
  wordSpacing: number;      // em
  pagePad: number;          // px (hawamich)
  wakeLock: boolean;        // l-écran ma kay-tfach
  tapZones: boolean;        // click f l-7awachi kay-qleb la page
  flipSound: boolean;       // sawt dyal l-wr9a
  autoNight: boolean;       // thème "nuit" mn l-maghrib l l-fajr
  inlineTr: boolean;        // t-tarjama t7t kol aya
  marker: MarkerStyle;      // chkel dyal 3alamat l-aya
  frame: FrameStyle;        // chkel dyal l-cadre
  accent: AccentId;         // lon dyal l-cadre w l-3alamat ("auto" = dyal l-thème)
  ruler: boolean;           // mstra dyal l-9raya (kat-tbe3 souris / l-lamsa)
  depth: boolean;           // l-ktab b 3D (ghlaf + smaka dyal l-wra9)
  reveal: boolean;          // l-ayat kay-banou wa7da mora wa7da mli kat-t7ell la page
  flipSpeed: number;        // sor3a dyal t-teqlab (1 = 3adi)
  runHead: boolean;         // ster dyal l-fo9 (juz · sourate · page)
  inkGlow: boolean;         // l-7ber kay-dwi (thèmes ghamqin)
  digits: "arabic" | "latin"; // ar9am l-ayat

  // ===== NEW: Pagination (Thumn / Rub' / Hizb / Multi-Pages / Custom Ayahs) =====
  pageUnit: PageUnit;
  pagesPerView: number;     // 2..6 Madani pages when pageUnit === "multiPage"
  ayahsPerPage: number;     // 1..50 ayahs when pageUnit === "customAyahs"
  thumnMarkers: boolean;    // afficher les repères de Thumn (ثمن) dans le texte

  // ===== 7araka / Confort =====
  motion: MotionLevel;      // full / soft / off
  showHud: boolean;         // l-colonne dyal l-HUD (progress, wird, carte) 3la jenb
  grain: boolean;           // texture dyal l-wr9a (grain / zellige)
  ambience: boolean;        // dow l-lon dyal l-thème mor l-ktab (CSS tabt, 0 GPU)
  parallax: boolean;        // scroll & watermark parallax
  tilt3d: boolean;          // spring 3D micro-tilt following pointer
  bookmarkRibbon: boolean;  // ruban soyeux animé sur la page
  morphBar: boolean;        // barre d'atelier morphing au-dessus du mushaf
  warmFilter: number;       // 0 .. 0.45 filtre lumière chaude anti-lumière bleue
  ambientSound: AmbientSound; // off / rain / wind / sanctuary
  ambientVolume: number;    // 0.1 .. 1.0
  classicLook: boolean;     // mode classique simplifié en 1 clic

  // ===== UPGRADE 7: l-wr9a, l-7ber, l-3amoud =====
  paper: PaperStyle;        // texture dyal l-wr9a (theme = dyal t-thème)
  inkFx: InkFx;             // effet dyal l-7ber (flat / relief / mahfour / dhahab / dell)
  hlStyle: HlStyle;         // chkel dyal l-aya l-mkhtara / li kat-t9ra
  corner: CornerStyle;      // zwaya dyal l-wr9a
  measure: number;          // 3ard dyal l-3amoud dyal n-nass (0.6 .. 1)
  nightTheme: MushafTheme;  // thème li kay-t7at f l-lil (autoNight)
}

export type PaperStyle = "theme" | "plain" | "grain" | "linen" | "dots" | "khatam" | "marble" | "lines";
export const PAPER_STYLES: PaperStyle[] = ["theme", "plain", "grain", "linen", "dots", "khatam", "marble", "lines"];
export type InkFx = "flat" | "emboss" | "engrave" | "gold" | "shadow" | "glow";
export const INK_FX: InkFx[] = ["flat", "emboss", "engrave", "gold", "shadow", "glow"];
export type HlStyle = "glow" | "underline" | "marker" | "box";
export const HL_STYLES: HlStyle[] = ["glow", "underline", "marker", "box"];
export type CornerStyle = "round" | "soft" | "square";
export const CORNER_STYLES: CornerStyle[] = ["round", "soft", "square"];

export type MarkerStyle = "star" | "circle" | "flower" | "hex";
export const MARKER_STYLES: MarkerStyle[] = ["star", "circle", "flower", "hex"];
export type FrameStyle = "classic" | "royal" | "minimal";
export const FRAME_STYLES: FrameStyle[] = ["classic", "royal", "minimal"];
export type AccentId = "auto" | "gold" | "emerald" | "sapphire" | "ruby" | "silver";
export const ACCENTS: Record<Exclude<AccentId, "auto">, string> = {
  gold: "#d4af37", emerald: "#2fb886", sapphire: "#5b9bff", ruby: "#e0567a", silver: "#c9d3e0",
};

export type HideMode = "off" | "first" | "all";
export type HlColor = "gold" | "green" | "rose" | "blue";
export const HL_COLORS: HlColor[] = ["gold", "green", "rose", "blue"];

export type MushafFont = "uthmani" | "naskh" | "kufi";
export type PageFlip = "book" | "spring" | "silk" | "slide" | "cube" | "zoom" | "rise" | "fade" | "none";
export const PAGE_FLIPS: PageFlip[] = ["book", "spring", "silk", "slide", "cube", "zoom", "rise", "fade", "none"];
export const MUSHAF_FONTS: Record<MushafFont, string> = {
  uthmani: '"Amiri Quran", "Amiri", serif',
  naskh: '"Amiri", "Amiri Quran", serif',
  kufi: '"Noto Kufi Arabic", "Amiri", sans-serif',
};

export const DEFAULT_PREFS: ReaderPrefs = {
  theme: "emerald", tajweed: false, spread: true, fontSize: 2.1, lineHeight: 2.35, wordHover: true, markers: true,
  font: "uthmani", align: "justify", flip: "spring", ayahLines: false, spotlight: false, dimRead: false,
  ornaments: true, ayahNumbers: true, narrow: false, brightness: 1, autoSpeed: 28, hide: "off",
  wordSpacing: 0, pagePad: 0, wakeLock: false, tapZones: false, flipSound: false, autoNight: false, inlineTr: false,
  marker: "star", frame: "classic", accent: "auto", ruler: false, depth: true, reveal: true, flipSpeed: 1,
  runHead: true, inkGlow: false, digits: "arabic",
  pageUnit: "mushaf", pagesPerView: 2, ayahsPerPage: 10, thumnMarkers: true,
  motion: "full", showHud: true, grain: true, ambience: true, parallax: true, tilt3d: true, bookmarkRibbon: true, morphBar: true,
  warmFilter: 0, ambientSound: "off", ambientVolume: 0.45, classicLook: false,
  paper: "theme", inkFx: "flat", hlStyle: "glow", corner: "round", measure: 1, nightTheme: "night",
};

/** "Ambiances": réglages kamlin b click wa7ed */
export const READER_PRESETS: {
  id: "read" | "thumn" | "hifd" | "tajweed" | "study" | "night" | "cinema" | "sanctuary";
  patch: Partial<ReaderPrefs>;
}[] = [
  { id: "read", patch: { pageUnit: "mushaf", hide: "off", tajweed: false, ayahLines: false, inlineTr: false, spotlight: false, dimRead: false, narrow: false, fontSize: 2.1, lineHeight: 2.35, wordHover: true, classicLook: false } },
  { id: "thumn", patch: { pageUnit: "thumn", spread: false, hide: "off", thumnMarkers: true, markers: true, fontSize: 2.2, lineHeight: 2.45, flip: "spring", classicLook: false } },
  { id: "sanctuary", patch: { theme: "aurora", frame: "royal", accent: "auto", ambience: true, motion: "full", parallax: true, tilt3d: true, depth: true, flip: "silk", ornaments: true, reveal: true, inkGlow: true, bookmarkRibbon: true, classicLook: false } },
  { id: "hifd", patch: { pageUnit: "thumn", hide: "first", ayahLines: true, wordHover: false, tajweed: false, inlineTr: false, fontSize: 2.3, lineHeight: 2.6, spread: false, narrow: true } },
  { id: "tajweed", patch: { tajweed: true, wordHover: false, hide: "off", ayahLines: false, inlineTr: false, fontSize: 2.3, lineHeight: 2.6 } },
  { id: "study", patch: { pageUnit: "customAyahs", ayahsPerPage: 8, inlineTr: true, ayahLines: true, hide: "off", narrow: true, spread: false, wordHover: true, tajweed: false } },
  { id: "night", patch: { theme: "night", brightness: 0.8, warmFilter: 0.18, ornaments: false, depth: false, ambience: false, motion: "soft", flip: "fade", reveal: false } },
  { id: "cinema", patch: { theme: "kiswa", frame: "royal", accent: "auto", depth: true, spread: true, flip: "book", ambience: true, ornaments: true, reveal: true, hide: "off", brightness: 1, classicLook: false } },
];

export const useReaderPrefs = () => {
  const [stored, setStored] = useLocalState<Partial<ReaderPrefs>>("ltd.reader", DEFAULT_PREFS);
  const merged: ReaderPrefs = { ...DEFAULT_PREFS, ...stored };
  // Thème ma-b9ach (version 9dima) -> par défaut
  const prefs: ReaderPrefs = MUSHAF_THEMES.includes(merged.theme) ? merged : { ...merged, theme: DEFAULT_PREFS.theme };
  const update = (patch: Partial<ReaderPrefs>) => setStored((p) => ({ ...DEFAULT_PREFS, ...p, ...patch }));
  const reset = () => setStored(() => DEFAULT_PREFS);
  return [prefs, update, reset] as const;
};

/** Favoris: "surah:ayah" */
export const useFavorites = () => {
  const [list, setList] = useLocalState<string[]>("ltd.favorites", []);
  const has = (s: number, a: number) => list.includes(`${s}:${a}`);
  const toggle = (s: number, a: number) =>
    setList((l) => (l.includes(`${s}:${a}`) ? l.filter((x) => x !== `${s}:${a}`) : [`${s}:${a}`, ...l]));
  return { list, has, toggle };
};
/** Surlignage: "surah:ayah" -> lon */
export const useHighlights = () => {
  const [map, setMap] = useLocalState<Record<string, HlColor>>("ltd.highlights", {});
  const get = (s: number, a: number): HlColor | undefined => map[`${s}:${a}`];
  const set = (s: number, a: number, color: HlColor | null) =>
    setMap((m) => {
      const next = { ...m };
      if (color) next[`${s}:${a}`] = color; else delete next[`${s}:${a}`];
      return next;
    });
  return { map, get, set };
};
