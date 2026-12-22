"use client";

// Options dyal t-tasbi7 (Sanctuaire + misbaha 2D) — kay-t-sejjlou f l-portable:
// vibration (9owwa), ichara f kol 33, lamsa f ay blassa, anti double-tap, 3add tanazouli, 7ajm l-3add, chrono,
// tasbi7 Fatima (33 · 33 · 34), guide dyal r-rythme, camera, 7araka, effets, mode Zen, ar9am, tarjama, l-dlam.
// (Bla sawt: t-tasbi7 sakit.)
import { useCallback } from "react";
import { useLocalState } from "./localStore";

export type VibLevel = "off" | "soft" | "strong";
export const VIB_LEVELS: VibLevel[] = ["off", "soft", "strong"];
/** 7ajm l-3add (multiplicateur) */
export const NUM_SIZES = [0.8, 1, 1.25] as const;
export type CamView = "front" | "tilt" | "top";
export const CAM_VIEWS: CamView[] = ["front", "tilt", "top"];
export type FocusMotion = "calm" | "normal" | "alive";
export const FOCUS_MOTIONS: FocusMotion[] = ["calm", "normal", "alive"];
/** Guide dyal r-rythme: 0 = bla, sinon tawaniya bin kol 7abba */
export const PACES = [0, 2, 1.2, 0.8] as const;

export interface FocusPrefs {
  haptic: boolean;
  /** 9owwa dyal l-vibration (ila haptic) */
  vib: "soft" | "strong";
  /** Ichara (vibration + dow) f kol 33 (ila l-objectif kbir: 99, 100, 1000, ∞) */
  mark33: boolean;
  /** Lamsa f ay blassa f l-écran (machi ghir l-misbaha) */
  tapAnywhere: boolean;
  /** Anti double-tap: kan-tjahlou lamsa jat 9bel 180 ms */
  guard: boolean;
  /** 3add tanazouli: ch7al ba9i l l-objectif */
  countdown: boolean;
  /** 7ajm l-3add */
  numSize: number;
  /** Chrono dyal l-jalsa + rythme (tasbi7a / d9i9a) */
  timer: boolean;
  /** Tarjama ta7t n-nass */
  showTr: boolean;
  /** Tasbi7 Fatima: 33 subhan -> 33 hamd -> 34 akbar (bo7dou) */
  chain: boolean;
  pace: number;
  view: CamView;
  motion: FocusMotion;
  particles: boolean;
  floor: boolean;
  /** Mode Zen: ghir l-misbaha w l-3add */
  zen: boolean;
  /** Tilifoun: l-panneau ta7tani mkmmech (ghir d-dikr) = misbaha kbar */
  mini: boolean;
  /** Ar9am 3arabiya (٠١٢٣) */
  arDigits: boolean;
  /** Dlam fo9 l-écran (0 .. 0.7) — l-lil / OLED */
  dim: number;
}

export const DEFAULT_FOCUS: FocusPrefs = {
  haptic: true, vib: "soft", mark33: true, tapAnywhere: false, guard: false, countdown: false, numSize: 1, timer: false, showTr: true,
  chain: false, pace: 0, view: "tilt", motion: "normal",
  particles: true, floor: true, zen: false, mini: false, arDigits: false, dim: 0,
};

/** Tasbi7 Fatima (radiya Allahu 3anha) */
export const FATIMA_SEQ = [
  { id: "subhan", target: 33 },
  { id: "hamd", target: 33 },
  { id: "takbir", target: 34 },
] as const;

/** Vibration 3la 7sab l-options: lamsa 3adiya / ichara 33 / dawra kamla */
export const vibrateFor = (p: FocusPrefs, kind: "tap" | "mark" | "round") => {
  if (!p.haptic) return;
  const strong = p.vib === "strong";
  const pat = kind === "round" ? (strong ? [60, 70, 60, 70, 110] : [30, 60, 40])
    : kind === "mark" ? (strong ? [45, 60, 45] : [18, 50, 18])
    : (strong ? 28 : 10);
  try { navigator.vibrate?.(pat); } catch { /* ma-kaynch */ }
};

/** Vib level (off / soft / strong) mn l-prefs */
export const vibLevel = (p: FocusPrefs): VibLevel => (p.haptic ? p.vib : "off");

export const useFocusPrefs = () => {
  const [raw, setRaw] = useLocalState<Partial<FocusPrefs>>("ltd.focus.prefs", DEFAULT_FOCUS);
  const prefs: FocusPrefs = { ...DEFAULT_FOCUS, ...(raw ?? {}) };
  const set = useCallback((patch: Partial<FocusPrefs>) => setRaw((p) => ({ ...DEFAULT_FOCUS, ...(p ?? {}), ...patch })), [setRaw]);
  return { prefs, set };
};
