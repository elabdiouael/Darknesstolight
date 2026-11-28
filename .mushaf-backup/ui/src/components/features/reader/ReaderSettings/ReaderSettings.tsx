"use client";

// Réglages dyal l-mushaf — v2 "atelier":
//  - 5 onglets (Thème · Texte · Page · Aides · Confort) f blasst liste twila
//  - "Ambiances": réglages kamlin b click wa7ed (Lecture, Hifd, Tajweed, Étude, Nuit, Majesté)
//  - 16 thème b aperçu sghir dyal la page, lon d'accent, chkel dyal l-cadre w 3alamat l-aya
//  - 7 animations dyal t-teqlab + sor3a, mstra dyal l-9raya, ktab 3D, dhour dyal l-ayat...
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  SlidersHorizontal, Check, RotateCcw, Palette, Type, BookOpen, Sparkles, Coffee, Brain, Moon, Crown, GraduationCap, Glasses, Rainbow,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import {
  ACCENTS, AccentId, FRAME_STYLES, HideMode, MARKER_STYLES, MUSHAF_THEMES, MushafFont, MushafTheme, PAGE_FLIPS, READER_PRESETS, ReaderPrefs, themeTone,
} from "@/lib/readerPrefs";
import { AyahMarker } from "../Ornaments/Ornaments";
import styles from "./ReaderSettings.module.css";

/** Aperçu dyal kol thème (wr9a / 7ber / cadre) */
const THEME_LOOK: Record<MushafTheme, { paper: string; ink: string; frame: string }> = {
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
};

/** Qawa3id t-tajweed (alquran.cloud) — l-alwan f globals.css (.tj-x) */
export const TAJWEED_RULES = ["h", "l", "s", "n", "p", "m", "o", "q", "a", "u", "i", "f", "c", "w", "g"] as const;

const FONTS: MushafFont[] = ["uthmani", "naskh"];
const HIDES: HideMode[] = ["off", "first", "all"];
const ALIGNS: ReaderPrefs["align"][] = ["justify", "center"];
const ACCENT_IDS: AccentId[] = ["auto", "gold", "emerald", "sapphire", "ruby", "silver"];
const PRESET_ICON = { read: BookOpen, hifd: Brain, tajweed: Rainbow, study: GraduationCap, night: Moon, cinema: Crown } as const;

type Tab = "theme" | "text" | "page" | "aids" | "comfort";
const TABS: { id: Tab; icon: React.ElementType; label: DictKey }[] = [
  { id: "theme", icon: Palette, label: "settings.theme" },
  { id: "text", icon: Type, label: "settings.section.text" },
  { id: "page", icon: BookOpen, label: "settings.section.page" },
  { id: "aids", icon: Glasses, label: "settings.section.aids" },
  { id: "comfort", icon: Coffee, label: "settings.section.comfort" },
];

type BoolKey = { [K in keyof ReaderPrefs]: ReaderPrefs[K] extends boolean ? K : never }[keyof ReaderPrefs];
type Toggle = { key: BoolKey; label: DictKey; hidden?: boolean };

export const ReaderSettings = ({ prefs, onChange, onReset, canSpread, rail }: {
  prefs: ReaderPrefs; onChange: (p: Partial<ReaderPrefs>) => void; onReset: () => void; canSpread: boolean;
  /** F l-rail dyal l-mushaf: l-bouton icone, w l-panel kay-t7ell 7da l-rail (classes mn l-parent) */
  rail?: { wrap: string; trigger: string; active: string; panel: string };
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("theme");
  // L-panel kay-b9a dakhel l-écran fin ma kan l-bouton (limn / lisr / mobile)
  const [shift, setShift] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const toggle = () => {
    if (!open && box.current) {
      const r = box.current.getBoundingClientRect();
      const w = Math.min(430, window.innerWidth - 24);
      const left = Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12));
      setShift(left - r.left);
    }
    setOpen((v) => !v);
  };

  // Click barra -> ysedd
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
        <button key={x.key} className={styles.toggle} onClick={() => onChange({ [x.key]: !prefs[x.key] } as Partial<ReaderPrefs>)} aria-pressed={prefs[x.key]}>
          <span>{t(x.label)}</span>
          <i className={prefs[x.key] ? styles.swOn : ""}><b /></i>
        </button>
      ))}
    </div>
  );
  /** Choix b chips (segment) */
  const chips = <T extends string>(label: DictKey, prefix: string, options: readonly T[], value: T, set: (v: T) => void) => (
    <div className={styles.choice}>
      <span>{t(label)}</span>
      <div className={styles.chips}>
        {options.map((o) => (
          <button key={o} className={value === o ? styles.chipOn : ""} onClick={() => set(o)} aria-pressed={value === o}>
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
        style={{ ["--p" as string]: `${((value - min) / (max - min)) * 100}%` }}
        onChange={(e) => set(Number(e.target.value))} />
    </label>
  );
  const themeCard = (id: MushafTheme) => {
    const look = THEME_LOOK[id], on = prefs.theme === id;
    return (
      <button key={id} className={`${styles.theme} ${on ? styles.themeOn : ""}`} onClick={() => onChange({ theme: id })} aria-pressed={on}
        style={{ background: look.paper, color: look.ink, borderColor: look.frame, ["--tf" as string]: look.frame }}>
        <span className="quran-text">بِسْمِ ٱللَّهِ</span>
        <b className={styles.tLines} aria-hidden><u /><u /><u /></b>
        <small>{t(`settings.theme.${id}` as DictKey)}</small>
        {on && <i style={{ background: look.frame }}><Check size={11} /></i>}
      </button>
    );
  };

  const body = {
    theme: (
      <>
        <span className={styles.label}>{t("settings.presets")}</span>
        <div className={styles.presets}>
          {READER_PRESETS.map((p) => {
            const Icon = PRESET_ICON[p.id];
            return (
              <button key={p.id} className={styles.preset} onClick={() => onChange(p.patch)}>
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
              <button key={a} className={prefs.accent === a ? styles.accOn : ""} onClick={() => onChange({ accent: a })} aria-pressed={prefs.accent === a}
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
              <button key={m} className={prefs.marker === m ? styles.mkOn : ""} onClick={() => onChange({ marker: m })} aria-pressed={prefs.marker === m}
                aria-label={t(`settings.marker.${m}` as DictKey)} title={t(`settings.marker.${m}` as DictKey)}>
                <AyahMarker n={7} shape={m} className={styles.mk} />
              </button>
            ))}
          </div>
        </div>
        {slider("settings.brightness", prefs.brightness, 0.45, 1, 0.05, `${Math.round(prefs.brightness * 100)}%`, (brightness) => onChange({ brightness }))}
        {toggles([{ key: "autoNight", label: "settings.autoNight" }])}
      </>
    ),
    text: (
      <>
        {chips("settings.font", "settings.font", FONTS, prefs.font, (font) => onChange({ font }))}
        {chips("settings.align", "settings.align", ALIGNS, prefs.align, (align) => onChange({ align }))}
        {slider("settings.size", prefs.fontSize, 1.4, 3.6, 0.1, `${Math.round(prefs.fontSize * 16)}px`, (fontSize) => onChange({ fontSize }))}
        {slider("settings.lineHeight", prefs.lineHeight, 1.8, 3.2, 0.05, prefs.lineHeight.toFixed(2), (lineHeight) => onChange({ lineHeight }))}
        {slider("settings.wordSpacing", prefs.wordSpacing, 0, 0.6, 0.05, `${prefs.wordSpacing.toFixed(2)} em`, (wordSpacing) => onChange({ wordSpacing }))}
        {toggles([
          { key: "ayahNumbers", label: "settings.ayahNumbers" },
          { key: "ayahLines", label: "settings.ayahLines" },
          { key: "inlineTr", label: "settings.inlineTr" },
          { key: "markers", label: "settings.markers" },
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
        {chips("settings.flip", "settings.flip", PAGE_FLIPS, prefs.flip, (flip) => onChange({ flip }))}
        {slider("settings.flipSpeed", prefs.flipSpeed, 0.5, 2, 0.1, `${prefs.flipSpeed.toFixed(1)}×`, (flipSpeed) => onChange({ flipSpeed }))}
        {slider("settings.pagePad", prefs.pagePad, 0, 80, 4, `${prefs.pagePad}px`, (pagePad) => onChange({ pagePad }))}
        {toggles([
          { key: "spread", label: "settings.spread", hidden: !canSpread },
          { key: "narrow", label: "settings.narrow" },
          { key: "depth", label: "settings.depth" },
          { key: "ornaments", label: "settings.ornaments" },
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
        {toggles([{ key: "wakeLock", label: "settings.wakeLock" }])}
        <p className={styles.keys}>{t("settings.shortcuts")}</p>
        <button className={`btn-ghost ${styles.reset}`} onClick={onReset}><RotateCcw size={14} /> {t("settings.reset")}</button>
      </>
    ),
  } satisfies Record<Tab, React.ReactNode>;

  return (
    <div className={rail ? rail.wrap : styles.wrap} ref={box}>
      {rail ? (
        <button className={`${rail.trigger} ${open ? rail.active : ""}`} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={t("settings.title")}>
          <SlidersHorizontal size={19} /><span>{t("settings.title")}</span>
        </button>
      ) : (
        <button className={`btn-ghost ${open ? styles.on : ""}`} onClick={toggle} aria-expanded={open}>
          <SlidersHorizontal size={16} /> <span className={styles.hideSm}>{t("settings.title")}</span>
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.div className={`${styles.panel} ${rail ? rail.panel : ""}`} role="dialog" aria-label={t("settings.title")} style={rail ? undefined : { left: shift, right: "auto" }}
            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
            <header className={styles.head}>
              <Sparkles size={15} />
              <strong>{t("settings.title")}</strong>
              <button className={styles.headReset} onClick={onReset} title={t("settings.reset")} aria-label={t("settings.reset")}><RotateCcw size={14} /></button>
            </header>
            <div className={styles.tabs} role="tablist">
              {TABS.map((tb) => (
                <button key={tb.id} role="tab" aria-selected={tab === tb.id} className={tab === tb.id ? styles.tabOn : ""} onClick={() => setTab(tb.id)}>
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
