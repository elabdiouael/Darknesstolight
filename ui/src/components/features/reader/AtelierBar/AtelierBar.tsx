"use client";

// Barre d'atelier "Shape-Shifting / Morphing" au-dessus du Mushaf:
//  - Contrôle immédiat de la division par page (Page Madani · Thumn ⅛ · Rub' ¼ · ½ Hizb · Hizb · Multi-Pages · Ayahs perso · Sourate)
//  - Contrôle rapide dyal tajweed, l-7araka (full / soft / off), son d'ambiance, l-qadd dyal l-khatt w mode Classique
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown, Clock, Layers, Minus, Plus, Rainbow, Volume2, VolumeX, Wind, CloudRain, BookOpen,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { MOTION_LEVELS, MUSHAF_THEMES, ReaderPrefs } from "@/lib/readerPrefs";
import { THEME_LOOK } from "../ReaderSettings/ReaderSettings";
import { PAGE_UNITS } from "@/lib/mushafUnits";
import { AMBIENT_SOUNDS, AmbientSound } from "@/lib/ambientAudio";
import styles from "./AtelierBar.module.css";
import { sd } from "@/lib/reveal";

const AYAH_QUICK = [5, 10, 15, 20, 30];
const MULTIPAGE_QUICK = [2, 3, 4, 5, 6];

const SOUND_ICON: Record<AmbientSound, React.ElementType> = {
  off: VolumeX,
  rain: CloudRain,
  wind: Wind,
  sanctuary: Volume2,
};

export interface AtelierBarProps {
  prefs: ReaderPrefs;
  onChange: (patch: Partial<ReaderPrefs>) => void;
  /** Human-readable active unit headline (e.g. "Hizb 1 · Thumn 2/8" or "Page 42") */
  unitHeadline: string;
  /** Secondary detail (e.g. "Pages 42–43 · Juz 3") */
  unitSub: string;
  /** Estimated reading time in minutes */
  estMinutes: number;
}

export const AtelierBar = ({ prefs, onChange, unitHeadline, unitSub, estMinutes }: AtelierBarProps) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  const quickToggleThumn = () => {
    onChange({ pageUnit: prefs.pageUnit === "thumn" ? "mushaf" : "thumn" });
  };

  return (
    <motion.div
      layout
      className={styles.shell}
      transition={{ type: "spring", stiffness: 360, damping: 32 }}
    >
      <div className={styles.topRow}>
        <button type="button" className={styles.summary} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <motion.span
            className={styles.badgeIcon}
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 24 }}
          >
            <Layers size={16} />
          </motion.span>
          <span className={styles.sumText}>
            <strong>{unitHeadline}</strong>
            <small>
              <span>{unitSub}</span>
              <span>·</span>
              <Clock size={11} />
              <span>{t("atelier.estMin", { n: estMinutes })}</span>
            </small>
          </span>
        </button>

        <div className={styles.quickRow}>
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            className={`${styles.quickPill} ${prefs.pageUnit === "thumn" ? styles.quickPillOn : ""}`}
            onClick={quickToggleThumn}
            title={t("unit.thumn.desc")}
          >
            <BookOpen size={13} />
            <span>{t("unit.thumn")}</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            className={`${styles.quickPill} ${styles.quickHideSm} ${prefs.tajweed ? styles.quickPillOn : ""}`}
            onClick={() => onChange({ tajweed: !prefs.tajweed })}
            aria-pressed={prefs.tajweed}
            title={t("settings.tajweed")}
          >
            <Rainbow size={13} />
            <span>{t("settings.tajweed")}</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            className={`${styles.expandBtn} ${open ? styles.expandOpen : ""}`}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            <span>{t("atelier.division")}</span>
            <ChevronDown size={14} />
          </motion.button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="atelier-body"
            className={styles.body}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* 0. Thème: ikhtiyar sri3 (kolchi f saff wa7ed, scroll ofo9i) */}
            <div className={styles.section}>
              <div className={styles.secHead}>
                <span>{t("settings.theme")}</span>
                <span>{t(`settings.theme.${prefs.theme}` as DictKey)}</span>
              </div>
              <div className={styles.themeStrip} role="radiogroup" aria-label={t("settings.theme")}>
                {MUSHAF_THEMES.map((id) => {
                  const look = THEME_LOOK[id];
                  const name = t(`settings.theme.${id}` as DictKey);
                  return (
                    <button key={id} type="button" role="radio" aria-checked={prefs.theme === id} title={name} aria-label={name}
                      className={`${styles.themeChip} ${prefs.theme === id ? styles.themeOn : ""}`}
                      style={{ background: look.paper, color: look.ink, borderColor: look.frame }}
                      onClick={() => onChange({ theme: id })}>
                      <b className="quran-text" aria-hidden>ب</b>
                      <i style={{ background: look.frame }} aria-hidden />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1. Page Unit / Division Grid */}
            <div className={styles.section}>
              <div className={styles.secHead}>
                <span>{t("atelier.pageContent")}</span>
                <span>{t(`unit.${prefs.pageUnit}` as DictKey)}</span>
              </div>
              <div className={styles.unitGrid}>
                {PAGE_UNITS.map((u, idx) => {
                  const active = prefs.pageUnit === u;
                  return (
                    <motion.button
                      key={u}
                      type="button"
                      className={`${styles.unitCard} ${active ? styles.unitOn : ""}`}
                      onClick={() => onChange({ pageUnit: u })}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: sd(idx * 0.025), type: "spring", stiffness: 420, damping: 30 }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      {active && (
                        <motion.span
                          layoutId="atelierUnitPill"
                          className={styles.unitPillBg}
                          transition={{ type: "spring", stiffness: 440, damping: 32 }}
                        />
                      )}
                      <strong>{t(`unit.${u}` as DictKey)}</strong>
                      <small>{t(`unit.${u}.desc` as DictKey)}</small>
                    </motion.button>
                  );
                })}
              </div>

              {/* Sub-controls when Multi-Pages or Custom Ayahs is selected */}
              <AnimatePresence mode="wait">
                {prefs.pageUnit === "multiPage" && (
                  <motion.div
                    key="sub-multi"
                    className={styles.customBox}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <div className={styles.presetsMini}>
                      {MULTIPAGE_QUICK.map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={prefs.pagesPerView === n ? styles.miniOn : ""}
                          onClick={() => onChange({ pagesPerView: n })}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    <div className={styles.rangeWrap}>
                      <input
                        type="range"
                        min={2}
                        max={6}
                        step={1}
                        value={prefs.pagesPerView}
                        style={{ ["--p" as string]: `${((prefs.pagesPerView - 2) / 4) * 100}%` }}
                        onChange={(e) => onChange({ pagesPerView: Number(e.target.value) })}
                        aria-label={t("unit.multiPage")}
                      />
                      <span className={styles.rangeVal}>{t("atelier.pagesCount", { n: prefs.pagesPerView })}</span>
                    </div>
                  </motion.div>
                )}

                {prefs.pageUnit === "customAyahs" && (
                  <motion.div
                    key="sub-ayahs"
                    className={styles.customBox}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <div className={styles.presetsMini}>
                      {AYAH_QUICK.map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={prefs.ayahsPerPage === n ? styles.miniOn : ""}
                          onClick={() => onChange({ ayahsPerPage: n })}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    <div className={styles.rangeWrap}>
                      <input
                        type="range"
                        min={1}
                        max={50}
                        step={1}
                        value={prefs.ayahsPerPage}
                        style={{ ["--p" as string]: `${((prefs.ayahsPerPage - 1) / 49) * 100}%` }}
                        onChange={(e) => onChange({ ayahsPerPage: Number(e.target.value) })}
                        aria-label={t("unit.customAyahs")}
                      />
                      <span className={styles.rangeVal}>{t("atelier.ayahsCount", { n: prefs.ayahsPerPage })}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 2. 7araka + Son + Qadd dyal l-khatt + Classique */}
            <div className={styles.controlsGrid}>
              <div className={styles.segGroup} role="group" aria-label={t("settings.motion")}>
                {MOTION_LEVELS.map((m) => {
                  const on = prefs.motion === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      className={on ? styles.segActive : ""}
                      onClick={() => onChange({ motion: m })}
                      aria-pressed={on}
                    >
                      {on && <motion.span layoutId="atelierMotion" className={styles.segBg} transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                      <span>{t(`settings.motion.${m}` as DictKey)}</span>
                    </button>
                  );
                })}
              </div>

              <div className={styles.segGroup} role="group" aria-label={t("settings.ambientSound")}>
                {AMBIENT_SOUNDS.map((s) => {
                  const Icon = SOUND_ICON[s];
                  const on = prefs.ambientSound === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      className={on ? styles.segActive : ""}
                      onClick={() => onChange({ ambientSound: s })}
                      title={t(`settings.sound.${s}` as DictKey)}
                    >
                      {on && <motion.span layoutId="atelierSound" className={styles.segBg} transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                      <Icon size={13} />
                      <span>{t(`settings.sound.${s}` as DictKey)}</span>
                    </button>
                  );
                })}
              </div>

              <div className={styles.fontBtns}>
                <button
                  type="button"
                  onClick={() => onChange({ fontSize: Math.max(1.4, +(prefs.fontSize - 0.15).toFixed(2)) })}
                  aria-label="A-"
                  title="A-"
                >
                  <Minus size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ fontSize: Math.min(3.6, +(prefs.fontSize + 0.15).toFixed(2)) })}
                  aria-label="A+"
                  title="A+"
                >
                  <Plus size={13} />
                </button>
                <button
                  type="button"
                  className={`${styles.quickPill} ${prefs.classicLook ? styles.quickPillOn : ""}`}
                  style={{ width: "auto", paddingInline: 10 }}
                  onClick={() => onChange({ classicLook: !prefs.classicLook })}
                  title={t("settings.classicLook")}
                >
                  {t("settings.classicLook")}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
