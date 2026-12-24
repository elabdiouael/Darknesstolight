"use client";

// Réglages sghar li fo9 l-niveau dyal l-qualité (kol wa7ed bo7do): l-7it l-7ay, l-7araka dyal scroll,
// l-mil dyal t-tilifoun w l-haz (vibration). localStorage + store sghir bach l-moteurs (bla React) y-9raw nichan.
import { useSyncExternalStore } from "react";

export interface FxPrefs { bg: boolean; motion: boolean; tilt: boolean; haptic: boolean }
const DEFAULT: FxPrefs = { bg: true, motion: true, tilt: false, haptic: true };
const KEY = "ltd.fx";

const listeners = new Set<() => void>();
let cache: FxPrefs | null = null;

export const getFx = (): FxPrefs => {
  if (cache) return cache;
  let stored: Partial<FxPrefs> = {};
  try { stored = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<FxPrefs>; } catch { /* storage bloqué */ }
  cache = { ...DEFAULT, ...stored };
  return cache;
};

export const setFx = (p: Partial<FxPrefs>) => {
  cache = { ...getFx(), ...p };
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
};

export const onFx = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useFx = () => useSyncExternalStore(onFx, getFx, () => DEFAULT);
