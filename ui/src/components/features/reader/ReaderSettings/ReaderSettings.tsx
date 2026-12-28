"use client";

// Réglages dyal l-mushaf — v3 "Sanctuaire Atelier":
//  - 5 onglets (Thème · Texte · Page & Division · Aides · Ambiance 3D)
//  - Contrôle complet de la division par page: Page Madani · Thumn (⅛) · Rub' (¼) · ½ Hizb · Hizb · Multi-Pages (2-6) · Ayahs perso (1-50) · Sourate
//  - 7araka (full / soft / off), Parallax, Tilt 3D, halo dyal t-thème (CSS), grain, HUD, Filtre chaud, Son, Ruban, Classique
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  SlidersHorizontal, Check, RotateCcw, Palette, Type, BookOpen, Sparkles, Brain, Moon, Crown, GraduationCap, Glasses, Rainbow, Waves, Layers, Eye, Shuffle,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import {
  ACCENTS, AccentId, CORNER_STYLES, FRAME_STYLES, HL_STYLES, HideMode, INK_FX, LIVE_THEMES, MARKER_STYLES, MOTION_LEVELS, MUSHAF_FONTS, MUSHAF_THEMES, MushafFont, MushafTheme,
  PAGE_FLIPS, PAPER_STYLES, READER_PRESETS, ReaderPrefs, themeTone,
} from "@/lib/readerPrefs";
import { PAGE_UNITS } from "@/lib/mushafUnits";
import { AMBIENT_SOUNDS } from "@/lib/ambientAudio";
import { AyahMarker } from "../Ornaments/Ornaments";
import styles from "./ReaderSettings.module.css";

/** Aperçu dyal kol thème (wr9a / 7ber / cadre) */
export const THEME_LOOK: Record<MushafTheme, { paper: string; ink: string; frame: string }> = {
  riyah: { paper: "radial-gradient(70% 60% at 30% 10%,rgba(127,224,208,.28),transparent 70%),repeating-linear-gradient(62deg,rgba(127,224,208,.2) 0 1px,transparent 1px 13px),repeating-linear-gradient(-34deg,rgba(240,207,134,.2) 0 1px,transparent 1px 13px),linear-gradient(160deg,#0b3440,#02090e)", ink: "#f2fbf8", frame: "#7fe0d0" },
  emerald: { paper: "linear-gradient(160deg,#0c3a29,#04110b)", ink: "#f5eedb", frame: "#d4af37" },
  lapis: { paper: "linear-gradient(160deg,#0f2655,#050d24)", ink: "#eef1fb", frame: "#d9b45a" },
  kiswa: { paper: "linear-gradient(160deg,#141412,#000)", ink: "#f4ead0", frame: "#e0b84a" },
  night: { paper: "linear-gradient(160deg,#0d0d10,#000)", ink: "#e9e3d2", frame: "#8f7d4b" },
  firuz: { paper: "linear-gradient(160deg,#0b3a40,#031518)", ink: "#eafcf8", frame: "#3fd0bd" },
  amethyst: { paper: "linear-gradient(160deg,#2a1646,#0b0516)", ink: "#f3ecff", frame: "#b99cf0" },
  ottoman: { paper: "linear-gradient(160deg,#4a0f1c,#16040a)", ink: "#fbeee0", frame: "#e3b65a" },
  aurora: { paper: "radial-gradient(80% 60% at 20% 0%,rgba(143,245,208,.35),transparent 70%),radial-gradient(70% 60% at 90% 10%,rgba(160,120,255,.35),transparent 70%),linear-gradient(160deg,#071a2e,#020812)", ink: "#eaf6ff", frame: "#5fd8ff" },
  madina: { paper: "linear-gradient(160deg,#fefaee,#f1e5c6)", ink: "#1a1408", frame: "#1f7a55" },
  parchment: { paper: "linear-gradient(160deg,#fbf3df,#ead9b2)", ink: "#23180a", frame: "#a8801f" },
  sepia: { paper: "linear-gradient(160deg,#efe1c4,#d9c29a)", ink: "#3a2814", frame: "#8a6424" },
  andalus: { paper: "linear-gradient(160deg,#fbf4e7,#ecdcc0)", ink: "#2a1c10", frame: "#1c6f6a" },
  rose: { paper: "linear-gradient(160deg,#fdf2ef,#efdad4)", ink: "#2e1a1c", frame: "#b07a5a" },
  sahara: { paper: "linear-gradient(160deg,#f6e7cc,#e4c998)", ink: "#2b1a0c", frame: "#b5562b" },
  pearl: { paper: "linear-gradient(160deg,#ffffff,#eef1f6)", ink: "#10141c", frame: "#6f8fbf" },
  eink: { paper: "linear-gradient(160deg,#fafaf7,#f1f0ea)", ink: "#000", frame: "#222" },
  majorelle: { paper: "linear-gradient(160deg,#12297d,#050d33)", ink: "#f2f5ff", frame: "#f2c230" },
  zaytoun: { paper: "linear-gradient(160deg,#2b3315,#0c1005)", ink: "#f4f0dc", frame: "#bdb45a" },
  qamar: { paper: "radial-gradient(70% 50% at 80% 0%,rgba(220,230,255,.3),transparent 70%),linear-gradient(160deg,#1b2331,#070a10)", ink: "#eef3fb", frame: "#b9c6dc" },
  nuhas: { paper: "linear-gradient(160deg,#3b1f12,#120804)", ink: "#fbe9dc", frame: "#d98a52" },
  oled: { paper: "#000", ink: "#ece6d4", frame: "#6b5824" },
  chefchaouen: { paper: "linear-gradient(160deg,#f0f6ff,#d3e3fa)", ink: "#0e1f3d", frame: "#3a6fd8" },
  fajr: { paper: "radial-gradient(80% 50% at 50% 0%,rgba(255,196,170,.7),transparent 70%),linear-gradient(160deg,#fff3ee,#f1dbe7)", ink: "#2a1730", frame: "#c0708a" },
  naana: { paper: "linear-gradient(160deg,#f0faf4,#d5eee0)", ink: "#0f2a1d", frame: "#2f9a6c" },
};

/** Qawa3id t-tajweed (alquran.cloud) — l-alwan f globals.css (.tj-x) */
export const TAJWEED_RULES = ["h", "l", "s", "n", "p", "m", "o", "q", "a", "u", "i", "f", "c", "w", "g"] as const;

const FONTS: MushafFont[] = ["uthmani", "naskh", "kufi"];
const HIDES: HideMode[] = ["off", "first", "all"];
const ALIGNS: ReaderPrefs["align"][] = ["justify", "center"];
const ACCENT_IDS: AccentId[] = ["auto", "gold", "emerald", "sapphire", "ruby", "silver"];
const PRESET_ICON = {
  read: BookOpen,
  thumn: Layers,
  sanctuary: Waves,
  hifd: Brain,
  tajweed: Rainbow,
  study: GraduationCap,
  night: Moon,
  cinema: Crown,
} as const;

type Tab = "theme" | "text" | "page" | "aids" | "comfort";
const TABS: { id: Tab; icon: React.ElementType; label: DictKey }[] = [
  { id: "theme", icon: Palette, label: "settings.theme" },
  { id: "text", icon: Type, label: "settings.section.text" },
  { id: "page", icon: BookOpen, label: "settings.section.page" },
  { id: "aids", icon: Glasses, label: "settings.section.aids" },
  { id: "comfort", icon: Waves, label: "settings.section.fx" },
];

/** Aperçu live: mini-page b t-thème, l-khatt, l-7ber, l-wr9a, l-3alama w chkel l-aya l-mkhtara.
 *  Kat-tbeddel f l-7in (w f PC b survol dyal chi thème, 9bel ma t-khtaro). */
const ThemePreview = ({ prefs, theme, hovering }: { prefs: ReaderPrefs; theme: MushafTheme; hovering: boolean }) => {
  const look = THEME_LOOK[theme];
  const frame = prefs.accent !== "auto" ? ACCENTS[prefs.accent] : look.frame;
  const ink = prefs.inkFx === "gold" ? (themeTone(theme) === "light" ? `color-mix(in srgb, ${frame} 70%, #000)` : frame) : look.ink;
  return (
    <div className={styles.pv} data-tone={themeTone(theme)} data-paper={prefs.grain === false ? "plain" : prefs.paper} data-ink={prefs.inkFx === "flat" && prefs.inkGlow ? "glow" : prefs.inkFx}
      data-hl={prefs.hlStyle} data-frame={prefs.frame} data-corner={prefs.corner} data-hover={hovering || undefined}
      style={{
        background: look.paper, color: ink, opacity: prefs.brightness,
        ["--ink" as string]: look.ink, ["--frame" as string]: frame, ["--marker-fill" as string]: `color-mix(in srgb, ${frame} 16%, transparent)`,
        ["--paper-1" as string]: themeTone(theme) === "light" ? "#fff8ea" : "#0a1712", ["--font-quran" as string]: MUSHAF_FONTS[prefs.font],
      }} aria-hidden>
      {LIVE_THEMES.includes(theme) && <span className={styles.pvWind} data-still={prefs.motion === "off" || undefined}><i /></span>}
      <span className={styles.pvTex} />
      {prefs.ornaments && prefs.frame !== "minimal" && <span className={styles.pvFrame} />}
      <span className={styles.pvBanner}>سُورَةُ النُّورِ</span>
      <p className={`quran-text ${styles.pvText}`} style={{ textAlign: prefs.align, wordSpacing: prefs.wordSpacing ? `${prefs.wordSpacing}em` : undefined }}>
        ٱللَّهُ نُورُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ ۚ <mark className={styles.pvHl}>مَثَلُ نُورِهِۦ</mark>
        {prefs.ayahNumbers && <AyahMarker n={35} shape={prefs.marker} className={styles.pvMk} latin={prefs.digits === "latin"} />}
      </p>
      {prefs.warmFilter > 0 && <span className={styles.pvWarm} style={{ opacity: prefs.warmFilter }} />}
    </div>
  );
};

type BoolKey = { [K in keyof ReaderPrefs]: ReaderPrefs[K] extends boolean ? K : never }[keyof ReaderPrefs];
type Toggle = { key: BoolKey; label: DictKey; hidden?: boolean };

export const ReaderSettings = ({ prefs, onChange, onReset, canSpread, rail }: {
  prefs: ReaderPrefs; onChange: (p: Partial<ReaderPrefs>) => void; onReset: () => void; canSpread: boolean;
  /** F l-rail dyal l-mushaf: l-bouton icone, w l-panel kay-t7ell 7da l-rail (classes mn l-parent) */
  rail?: { wrap: string; trigger: string; active: string; panel: string };
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("page");
  const [shift, setShift] = useState(0);
  /** Thème li t7t souris (PC): kay-ban f l-aperçu bla ma y-t-khtar */
  const [hoverTheme, setHoverTheme] = useState<MushafTheme | null>(null);
  /** "Chouf" (kat-dghet w kat-chedd): l-panneau kay-wli chffaf bach tchouf l-mushaf l-7a9i9i mor menno */
  const [peek, setPeek] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // L-panneau t-sed: "Chouf" w l-aperçu d t-theme kay-rj3o l l-bdya
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) { setWasOpen(open); if (!open) { setPeek(false); setHoverTheme(null); } }
  const toggle = () => {
    if (!open && box.current) {
      const r = box.current.getBoundingClientRect();
      const w = Math.min(440, window.innerWidth - 24);
      const left = Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12));
      setShift(left - r.left);
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!peek) return;
    const off = () => setPeek(false);
    window.addEventListener("pointerup", off);
    window.addEventListener("pointercancel", off);
    window.addEventListener("blur", off);
    return () => { window.removeEventListener("pointerup", off); window.removeEventListener("pointercancel", off); window.removeEventListener("blur", off); };
  }, [peek]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); window.removeEventListener("keydown", onKey); };
  }, [open]);

  const toggles = (list: Toggle[]) => (
    <div className={styles.toggles}>
      {list.filter((x) => !x.hidden).map((x) => (
        <button key={x.key} type="button" className={styles.toggle} onClick={() => onChange({ [x.key]: !prefs[x.key] } as Partial<ReaderPrefs>)} aria-pressed={prefs[x.key]}>
          <span>{t(x.label)}</span>
          <i className={prefs[x.key] ? styles.swOn : ""}><b /></i>
        </button>
      ))}
    </div>
  );

  const chips = <T extends string>(label: DictKey, prefix: string, options: readonly T[], value: T, set: (v: T) => void) => (
    <div className={styles.choice}>
      <span>{t(label)}</span>
      <div className={styles.chips}>
        {options.map((o) => (
          <button key={o} type="button" className={value === o ? styles.chipOn : ""} onClick={() => set(o)} aria-pressed={value === o}>
            {t(`${prefix}.${o}` as DictKey)}
          </button>
        ))}
      </div>
    </div>
  );

  const slider = (label: DictKey, value: number, min: number, max: number, step: number, show: string, set: (v: number) => void) => (
    <label className={styles.slider}>
      <span>{t(label)} <b>{show}</b></span>
      <input type="range" min={min} max={max} step={step} value={value}
        style={{ ["--p" as string]: `${((value - min) / Math.max(0.0001, max - min)) * 100}%` }}
        onChange={(e) => set(Number(e.target.value))} />
    </label>
  );

  const themeCard = (id: MushafTheme) => {
    const look = THEME_LOOK[id], on = prefs.theme === id;
    return (
      <button key={id} type="button" className={`${styles.theme} ${on ? styles.themeOn : ""}`} onClick={() => { setHoverTheme(null); onChange({ theme: id }); }} aria-pressed={on}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHoverTheme(id); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setHoverTheme(null); }}
        onFocus={() => setHoverTheme(id)} onBlur={() => setHoverTheme(null)}
        style={{ background: look.paper, color: look.ink, borderColor: look.frame, ["--tf" as string]: look.frame }}>
        <span className="quran-text">بِسْمِ ٱللَّهِ</span>
        <b className={styles.tLines} aria-hidden><u /><u /><u /></b>
        <small>{t(`settings.theme.${id}` as DictKey)}</small>
        {LIVE_THEMES.includes(id) && <em className={styles.live3d} dir="ltr">3D</em>}
        {on && <i style={{ background: look.frame }}><Check size={11} /></i>}
      </button>
    );
  };

  const shuffleTheme = () => {
    const pool = MUSHAF_THEMES.filter((x) => x !== prefs.theme);
    onChange({ theme: pool[Math.floor(Math.random() * pool.length)] });
  };
  const shown = hoverTheme ?? prefs.theme;

  const body = {
    theme: (
      <>
        <div className={styles.pvWrap}>
          <ThemePreview prefs={prefs} theme={shown} hovering={!!hoverTheme && hoverTheme !== prefs.theme} />
          <div className={styles.pvMeta}>
            <span>
              <strong>{t(`settings.theme.${shown}` as DictKey)}</strong>
              <small>{hoverTheme && hoverTheme !== prefs.theme ? t("settings.preview.hover") : t("settings.preview.live")}</small>
            </span>
            <button type="button" className={styles.pvBtn} onClick={shuffleTheme} title={t("settings.shuffle")} aria-label={t("settings.shuffle")}><Shuffle size={15} /></button>
            <button type="button" className={`${styles.pvBtn} ${styles.peekBtn}`} title={t("settings.peek")} aria-label={t("settings.peek")} aria-pressed={peek}
              onPointerDown={(e) => { e.preventDefault(); setPeek(true); }} onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); setPeek(true); } }} onKeyUp={() => setPeek(false)}>
              <Eye size={15} /><span>{t("settings.peekShort")}</span>
            </button>
          </div>
        </div>
        <span className={styles.label}>{t("settings.presets")}</span>
        <div className={styles.presets}>
          {READER_PRESETS.map((p) => {
            const Icon = PRESET_ICON[p.id];
            return (
              <button key={p.id} type="button" className={styles.preset} onClick={() => onChange(p.patch)}>
                <Icon size={17} /><span>{t(`preset.${p.id}` as DictKey)}</span>
              </button>
            );
          })}
        </div>
        <span className={styles.label}>{t("settings.themes.dark")}</span>
        <div className={styles.themes}>{MUSHAF_THEMES.filter((id) => themeTone(id) === "dark").map(themeCard)}</div>
        <span className={styles.label}>{t("settings.themes.light")}</span>
        <div className={styles.themes}>{MUSHAF_THEMES.filter((id) => themeTone(id) === "light").map(themeCard)}</div>
        <div className={styles.choice}>
          <span>{t("settings.accent")}</span>
          <div className={styles.accents}>
            {ACCENT_IDS.map((a) => (
              <button key={a} type="button" className={prefs.accent === a ? styles.accOn : ""} onClick={() => onChange({ accent: a })} aria-pressed={prefs.accent === a}
                aria-label={a === "auto" ? t("settings.accent.auto") : a} title={a === "auto" ? t("settings.accent.auto") : a}
                style={{ ["--c" as string]: a === "auto" ? "conic-gradient(#d4af37,#2fb886,#5b9bff,#e0567a,#d4af37)" : ACCENTS[a] }} />
            ))}
          </div>
        </div>
        {chips("settings.frame", "settings.frame", FRAME_STYLES, prefs.frame, (frame) => onChange({ frame, ornaments: true }))}
        <div className={styles.choice}>
          <span>{t("settings.marker")}</span>
          <div className={styles.markers}>
            {MARKER_STYLES.map((m) => (
              <button key={m} type="button" className={prefs.marker === m ? styles.mkOn : ""} onClick={() => onChange({ marker: m })} aria-pressed={prefs.marker === m}
                aria-label={t(`settings.marker.${m}` as DictKey)} title={t(`settings.marker.${m}` as DictKey)}>
                <AyahMarker n={7} shape={m} className={styles.mk} />
              </button>
            ))}
          </div>
        </div>
        <span className={styles.label}>{t("settings.section.paperInk")}</span>
        <div className={styles.choice}>
          <span>{t("settings.paper")}</span>
          <div className={styles.papers}>
            {PAPER_STYLES.map((pp) => (
              <button key={pp} type="button" className={`${styles.paperSw} ${prefs.paper === pp ? styles.paperOn : ""}`} data-paper={pp} data-tone={themeTone(prefs.theme)}
                onClick={() => onChange({ paper: pp, ...(prefs.grain === false && pp !== "plain" ? { grain: true } : null) })} aria-pressed={prefs.paper === pp}
                style={{ background: THEME_LOOK[prefs.theme].paper, ["--ink" as string]: THEME_LOOK[prefs.theme].ink, ["--frame" as string]: THEME_LOOK[prefs.theme].frame }}>
                <i />
                <small>{t(`settings.paper.${pp}` as DictKey)}</small>
              </button>
            ))}
          </div>
        </div>
        {chips("settings.inkFx", "settings.inkFx", INK_FX, prefs.inkFx, (inkFx) => onChange({ inkFx }))}
        {chips("settings.hlStyle", "settings.hlStyle", HL_STYLES, prefs.hlStyle, (hlStyle) => onChange({ hlStyle }))}
        {chips("settings.corner", "settings.corner", CORNER_STYLES, prefs.corner, (corner) => onChange({ corner }))}
        <span className={styles.label}>{t("settings.section.light")}</span>
        {slider("settings.brightness", prefs.brightness, 0.45, 1, 0.05, `${Math.round(prefs.brightness * 100)}%`, (brightness) => onChange({ brightness }))}
        {slider("settings.warmFilter", prefs.warmFilter, 0, 0.45, 0.05, `${Math.round((prefs.warmFilter / 0.45) * 100)}%`, (warmFilter) => onChange({ warmFilter }))}
        {toggles([{ key: "autoNight", label: "settings.autoNight" }])}
        {prefs.autoNight && (
          <div className={styles.choice}>
            <span>{t("settings.nightTheme")}</span>
            <div className={styles.nightRow}>
              {MUSHAF_THEMES.filter((id) => themeTone(id) === "dark").map((id) => (
                <button key={id} type="button" className={prefs.nightTheme === id ? styles.nightOn : ""} onClick={() => onChange({ nightTheme: id })} aria-pressed={prefs.nightTheme === id}
                  title={t(`settings.theme.${id}` as DictKey)} aria-label={t(`settings.theme.${id}` as DictKey)}
                  style={{ background: THEME_LOOK[id].paper, borderColor: THEME_LOOK[id].frame }} />
              ))}
            </div>
          </div>
        )}
      </>
    ),
    text: (
      <>
        {chips("settings.font", "settings.font", FONTS, prefs.font, (font) => onChange({ font }))}
        {chips("settings.align", "settings.align", ALIGNS, prefs.align, (align) => onChange({ align }))}
        {slider("settings.size", prefs.fontSize, 1.4, 3.6, 0.1, `${Math.round(prefs.fontSize * 16)}px`, (fontSize) => onChange({ fontSize }))}
        {slider("settings.lineHeight", prefs.lineHeight, 1.8, 3.2, 0.05, prefs.lineHeight.toFixed(2), (lineHeight) => onChange({ lineHeight }))}
        {slider("settings.wordSpacing", prefs.wordSpacing, 0, 0.6, 0.05, `${prefs.wordSpacing.toFixed(2)} em`, (wordSpacing) => onChange({ wordSpacing }))}
        {slider("settings.measure", prefs.measure, 0.6, 1, 0.05, `${Math.round(prefs.measure * 100)}%`, (measure) => onChange({ measure }))}
        {toggles([
          { key: "ayahNumbers", label: "settings.ayahNumbers" },
          { key: "ayahLines", label: "settings.ayahLines" },
          { key: "inlineTr", label: "settings.inlineTr" },
          { key: "markers", label: "settings.markers" },
          { key: "thumnMarkers", label: "settings.thumnMarkers" },
          { key: "runHead", label: "settings.runHead" },
          { key: "inkGlow", label: "settings.inkGlow" },
        ])}
        {chips("settings.digits", "settings.digits", ["arabic", "latin"] as const, prefs.digits, (digits) => onChange({ digits }))}
        <p className={`quran-text ${styles.sample}`} style={{ fontSize: `${prefs.fontSize * 0.62}rem`, lineHeight: prefs.lineHeight, wordSpacing: prefs.wordSpacing ? `${prefs.wordSpacing}em` : undefined }}>
          ٱللَّهُ نُورُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ
        </p>
      </>
    ),
    page: (
      <>
        <span className={styles.label}>{t("atelier.pageContent")}</span>
        <div className={styles.unitGrid}>
          {PAGE_UNITS.map((u) => {
            const active = prefs.pageUnit === u;
            return (
              <button
                key={u}
                type="button"
                className={`${styles.unitBtn} ${active ? styles.unitBtnOn : ""}`}
                onClick={() => onChange({ pageUnit: u })}
                aria-pressed={active}
              >
                <strong>{t(`unit.${u}` as DictKey)}</strong>
                <small>{t(`unit.${u}.desc` as DictKey)}</small>
              </button>
            );
          })}
        </div>
        {prefs.pageUnit === "multiPage" &&
          slider("settings.pagesPerView", prefs.pagesPerView, 2, 6, 1, t("atelier.pagesCount", { n: prefs.pagesPerView }), (pagesPerView) => onChange({ pagesPerView }))}
        {prefs.pageUnit === "customAyahs" &&
          slider("settings.ayahsPerPage", prefs.ayahsPerPage, 1, 50, 1, t("atelier.ayahsCount", { n: prefs.ayahsPerPage }), (ayahsPerPage) => onChange({ ayahsPerPage }))}

        <span className={styles.label}>{t("settings.section.page")}</span>
        {chips("settings.flip", "settings.flip", PAGE_FLIPS, prefs.flip, (flip) => onChange({ flip }))}
        {slider("settings.flipSpeed", prefs.flipSpeed, 0.5, 2, 0.1, `${prefs.flipSpeed.toFixed(1)}×`, (flipSpeed) => onChange({ flipSpeed }))}
        {slider("settings.pagePad", prefs.pagePad, 0, 80, 4, `${prefs.pagePad}px`, (pagePad) => onChange({ pagePad }))}
        {toggles([
          { key: "spread", label: "settings.spread", hidden: !canSpread },
          { key: "narrow", label: "settings.narrow" },
          { key: "depth", label: "settings.depth" },
          { key: "ornaments", label: "settings.ornaments" },
          { key: "bookmarkRibbon", label: "settings.bookmarkRibbon" },
          { key: "reveal", label: "settings.reveal" },
          { key: "flipSound", label: "settings.flipSound" },
          { key: "tapZones", label: "settings.tapZones" },
        ])}
      </>
    ),
    aids: (
      <>
        {chips("settings.hide", "settings.hide", HIDES, prefs.hide, (hide) => onChange({ hide }))}
        {toggles([
          { key: "tajweed", label: "settings.tajweed" },
          { key: "wordHover", label: "settings.wordHover" },
          { key: "ruler", label: "settings.ruler" },
          { key: "spotlight", label: "settings.spotlight" },
          { key: "dimRead", label: "settings.dimRead" },
        ])}
        <AnimatePresence>
          {prefs.tajweed && (
            <motion.div className={styles.legend} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              {TAJWEED_RULES.map((r) => (
                <span key={r}><i className={`tj-dot tj-${r}`} /> {t(`tajweed.${r}` as DictKey)}</span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        {slider("settings.autoSpeed", prefs.autoSpeed, 8, 90, 2, `${prefs.autoSpeed}`, (autoSpeed) => onChange({ autoSpeed }))}
      </>
    ),
    comfort: (
      <>
        <span className={styles.label}>{t("settings.section.motion")}</span>
        {chips("settings.motion", "settings.motion", MOTION_LEVELS, prefs.motion, (motion) => onChange({ motion }))}

        {toggles([
          { key: "parallax", label: "settings.parallax", hidden: prefs.motion === "off" },
          { key: "tilt3d", label: "settings.tilt3d", hidden: prefs.motion !== "full" },
          { key: "ambience", label: "settings.ambience" },
          { key: "grain", label: "settings.grain" },
          { key: "showHud", label: "settings.showHud" },
          { key: "morphBar", label: "settings.morphBar" },
          { key: "wakeLock", label: "settings.wakeLock" },
          { key: "classicLook", label: "settings.classicLook" },
        ])}
        <span className={styles.label}>{t("settings.ambientSound")}</span>
        {chips("settings.ambientSound", "settings.sound", AMBIENT_SOUNDS, prefs.ambientSound, (ambientSound) => onChange({ ambientSound }))}
        {prefs.ambientSound !== "off" &&
          slider("settings.ambientVolume", prefs.ambientVolume, 0.1, 1, 0.05, `${Math.round(prefs.ambientVolume * 100)}%`, (ambientVolume) => onChange({ ambientVolume }))}

        <p className={styles.keys}>{t("settings.shortcuts")}</p>
        <button type="button" className={`btn-ghost ${styles.reset}`} onClick={onReset}><RotateCcw size={14} /> {t("settings.reset")}</button>
      </>
    ),
  } satisfies Record<Tab, React.ReactNode>;

  return (
    <div className={rail ? rail.wrap : styles.wrap} ref={box}>
      {rail ? (
        <button type="button" className={`${rail.trigger} ${open ? rail.active : ""}`} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={t("settings.title")}>
          <SlidersHorizontal size={19} /><span>{t("settings.title")}</span>
        </button>
      ) : (
        <button type="button" className={`btn-ghost ${open ? styles.on : ""}`} onClick={toggle} aria-expanded={open}>
          <SlidersHorizontal size={16} /> <span className={styles.hideSm}>{t("settings.title")}</span>
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.div className={`${styles.panel} ${rail ? rail.panel : ""}`} role="dialog" aria-label={t("settings.title")} style={rail ? undefined : { left: shift, right: "auto" }}
            data-peek={peek || undefined}
            initial={{ opacity: 0, scale: 0.94, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 4 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}>
            <header className={styles.head}>
              <Sparkles size={15} />
              <strong>{t("settings.title")}</strong>
              <button type="button" className={styles.headReset} onClick={onReset} title={t("settings.reset")} aria-label={t("settings.reset")}><RotateCcw size={14} /></button>
            </header>
            <div className={styles.tabs} role="tablist">
              {TABS.map((tb) => (
                <button key={tb.id} type="button" role="tab" aria-selected={tab === tb.id} className={tab === tb.id ? styles.tabOn : ""} onClick={() => setTab(tb.id)}>
                  {tab === tb.id && <motion.span layoutId="rsTab" className={styles.tabPill} transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <tb.icon size={16} />
                  <small>{t(tb.label)}</small>
                </button>
              ))}
            </div>
            <div className={styles.body}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={tab} className={styles.pane} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.2 }}>
                  {body[tab]}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
