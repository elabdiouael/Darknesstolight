"use client";

// Options dyal l-mode focus (Sanctuaire) — kay-t-sejjlou f l-portable:
// sawt, vibration, tasbi7 Fatima (33 · 33 · 34), guide dyal r-rythme, camera, 7araka, effets, mode Zen, ar9am, l-dlam.
import { useCallback } from "react";
import { useLocalState } from "./localStore";

export type BeadSound = "bead" | "wood" | "crystal" | "bell" | "drop" | "off";
export const BEAD_SOUNDS: BeadSound[] = ["bead", "wood", "crystal", "bell", "drop", "off"];
export type CamView = "front" | "tilt" | "top";
export const CAM_VIEWS: CamView[] = ["front", "tilt", "top"];
export type FocusMotion = "calm" | "normal" | "alive";
export const FOCUS_MOTIONS: FocusMotion[] = ["calm", "normal", "alive"];
/** Guide dyal r-rythme: 0 = bla, sinon tawaniya bin kol 7abba */
export const PACES = [0, 2, 1.2, 0.8] as const;

export interface FocusPrefs {
  sound: BeadSound;
  haptic: boolean;
  /** Tasbi7 Fatima: 33 subhan -> 33 hamd -> 34 akbar (bo7dou) */
  chain: boolean;
  pace: number;
  view: CamView;
  motion: FocusMotion;
  particles: boolean;
  floor: boolean;
  /** Mode Zen: ghir l-misbaha w l-3add */
  zen: boolean;
  /** Ar9am 3arabiya (٠١٢٣) */
  arDigits: boolean;
  /** Dlam fo9 l-écran (0 .. 0.7) — l-lil / OLED */
  dim: number;
}

export const DEFAULT_FOCUS: FocusPrefs = {
  sound: "bead", haptic: true, chain: false, pace: 0, view: "tilt", motion: "normal",
  particles: true, floor: true, zen: false, arDigits: false, dim: 0,
};

/** Tasbi7 Fatima (radiya Allahu 3anha) */
export const FATIMA_SEQ = [
  { id: "subhan", target: 33 },
  { id: "hamd", target: 33 },
  { id: "takbir", target: 34 },
] as const;

export const useFocusPrefs = () => {
  const [raw, setRaw] = useLocalState<Partial<FocusPrefs>>("ltd.focus.prefs", DEFAULT_FOCUS);
  const prefs: FocusPrefs = { ...DEFAULT_FOCUS, ...(raw ?? {}) };
  const set = useCallback((patch: Partial<FocusPrefs>) => setRaw((p) => ({ ...DEFAULT_FOCUS, ...(p ?? {}), ...patch })), [setRaw]);
  return { prefs, set };
};
