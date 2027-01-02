"use client";

// Niveau dyal l-performance: l-app kat-khfef bo7dha f l-jihaz d-d3if.
//   high   : kolchi (3D kaml b fps dyal l-écran 7ta 120, blur)
//   medium : 3D mkhfef (résolution 1x, 9ell mn particules, 30 fps) — téléphones w PC motawassit
//   low    : bla WebGL (background CSS), bla blur, bla animations dayma — GHIR ila khtarha l-user (Réglages > Léger)
// "auto" kay-khtar high wla medium: 3D w l-animations kaynin f ga3 l-ajhiza. Ila l-jihaz d3if wla l-fps ta7 f l-wa9i3:
// "lean" = nefs l-page b 30 fps, r-résolution a9all, w les cartes kay-t-rsmo ghir mli kay-t7errkou.
import { useSyncExternalStore } from "react";

export type PerfTier = "high" | "medium" | "low";
export type PerfMode = "auto" | PerfTier;
export const PERF_MODES: PerfMode[] = ["auto", "high", "medium", "low"];

const MODE_KEY = "ltd.perf";
const DROP_KEY = "ltd.perf.drop"; // sessionStorage: ch7al mn daraja hbetna f had s-session (high -> medium -> medium + lean)
const listeners = new Set<() => void>();
interface Perf { mode: PerfMode; tier: PerfTier; lean: boolean }
let cache: Perf | null = null;

/** 0 = high, 1 = medium, 2 = medium + lean */
const detect = (): number => {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 8; // Safari w Firefox ma kay-goulouha-ch
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (cores <= 2 || mem <= 2 || nav.connection?.saveData) return 2;
  if (cores <= 4 || mem <= 4 || coarse) return 1;
  return 0;
};

const read = (): Perf => {
  if (cache) return cache;
  let mode: PerfMode = "auto";
  let drop = 0;
  try {
    const m = localStorage.getItem(MODE_KEY) as PerfMode | null;
    if (m && PERF_MODES.includes(m)) mode = m;
    drop = Number(sessionStorage.getItem(DROP_KEY) ?? 0) || 0;
  } catch { /* storage bloqué */ }
  const step = mode === "auto" ? detect() + drop : 0;
  cache = { mode, tier: mode !== "auto" ? mode : step ? "medium" : "high", lean: step > 1 };
  return cache;
};

const emit = () => { cache = null; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export const getPerfTier = (): PerfTier => read().tier;
export const isLean = () => read().lean;
/** L-user khtar "Équilibré" b yeddo: 30 fps, nefs r-résolution */
export const isSaver = () => read().mode === "medium";
export const setPerfMode = (mode: PerfMode) => {
  try { localStorage.setItem(MODE_KEY, mode); sessionStorage.removeItem(DROP_KEY); } catch { /* ignore */ }
  emit();
};

/** L-fps ta7 f l-wa9i3: f mode auto kan-hebtou b daraja. Kay-rejje3 true ila tbeddel chi 7aja. */
export const reportSlowFrames = (): boolean => {
  const { mode, lean } = read();
  if (mode !== "auto" || lean) return false;
  try { sessionStorage.setItem(DROP_KEY, String((Number(sessionStorage.getItem(DROP_KEY) ?? 0) || 0) + 1)); } catch { /* ignore */ }
  emit();
  return true;
};

const SERVER = { mode: "auto" as PerfMode, tier: "high" as PerfTier, lean: false };
/** { mode, tier } — f serveur / hydration: "high" (mn ba3d kay-tse77e7) */
export const usePerf = () => useSyncExternalStore(subscribe, read, () => SERVER);
