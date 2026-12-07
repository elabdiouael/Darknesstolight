"use client";

// Statistiques dyal t-tasbi7 (misbaha): kol 7abba kat-tsejjel b n-nhar w b t-tasbi7a (localStorage).
// Kay-t-jme3ou 3la l-yawm / s-simana / ch-chhar / l-3am / kolchi — l-misbaha w l-profil kay9raw mn hna.
import { useCallback, useMemo } from "react";
import { useLocalState } from "./localStore";
import { dayKey } from "./adhkarStore";

/** { "2026-12-07": { subhan: 99, hamd: 33 } } */
export type TasbihLog = Record<string, Record<string, number>>;
export type TasbihPeriod = "day" | "week" | "month" | "year" | "all";
export const TASBIH_PERIODS: TasbihPeriod[] = ["day", "week", "month", "year", "all"];

const KEY = "ltd.tasbih.log";
const EMPTY: TasbihLog = {};

export const useTasbihLog = () => {
  const [log, setLog] = useLocalState<TasbihLog>(KEY, EMPTY);
  /** +n l t-tasbi7a (nhar l-yawm) */
  const add = useCallback((phrase: string, n = 1) => {
    const d = dayKey();
    setLog((l) => {
      const day = l?.[d] ?? {};
      return { ...(l ?? {}), [d]: { ...day, [phrase]: (day[phrase] ?? 0) + n } };
    });
  }, [setLog]);
  return { log, add };
};

const at = (k: string) => new Date(`${k}T12:00:00`);
/** Bdya dyal l-période (simana kat-bda l-ithnin) */
const startOf = (p: TasbihPeriod, ref: Date): Date | null => {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 12);
  if (p === "day") return d;
  if (p === "week") { d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
  if (p === "month") return new Date(ref.getFullYear(), ref.getMonth(), 1, 12);
  if (p === "year") return new Date(ref.getFullYear(), 0, 1, 12);
  return null;
};
/** L-période li 9bel (bach n-9arnou) */
const prevRange = (p: TasbihPeriod, ref: Date): [Date, Date] | null => {
  const s = startOf(p, ref);
  if (!s) return null;
  const e = new Date(s); e.setDate(e.getDate() - 1);
  const ps = startOf(p, e)!;
  return [ps, e];
};

const sumRange = (log: TasbihLog, from: Date | null, to: Date) => {
  const by: Record<string, number> = {};
  let total = 0;
  const f = from ? dayKey(from) : "";
  const t = dayKey(to);
  for (const k in log) {
    if (k < f || k > t) continue;
    for (const ph in log[k]) { const n = log[k][ph] || 0; by[ph] = (by[ph] ?? 0) + n; total += n; }
  }
  return { total, by };
};

export interface TasbihBar { key: string; label: string; value: number; current: boolean }

/** Total + 7sab kol tasbi7a + l-graph dyal l-période */
export const summarize = (log: TasbihLog, p: TasbihPeriod, lang: string, ref = new Date()) => {
  const loc = lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR";
  const { total, by } = sumRange(log, startOf(p, ref), ref);
  const pr = prevRange(p, ref);
  const prev = pr ? sumRange(log, pr[0], pr[1]).total : null;
  const dayVal = (d: Date) => { const e = log[dayKey(d)]; return e ? Object.values(e).reduce((s, v) => s + (v || 0), 0) : 0; };

  let bars: TasbihBar[] = [];
  const today = dayKey(ref);
  if (p === "day" || p === "week") {
    // 7 ayam: l-yawm (7 l-akhrin) · s-simana (l-ithnin -> l-a7ad)
    const s = p === "day" ? (() => { const d = new Date(ref); d.setDate(d.getDate() - 6); return d; })() : startOf("week", ref)!;
    bars = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i, 12);
      return { key: dayKey(d), label: d.toLocaleDateString(loc, { weekday: "narrow" }), value: dayVal(d), current: dayKey(d) === today };
    });
  } else if (p === "month") {
    const n = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    bars = Array.from({ length: n }, (_, i) => {
      const d = new Date(ref.getFullYear(), ref.getMonth(), i + 1, 12);
      return { key: dayKey(d), label: String(i + 1), value: dayVal(d), current: dayKey(d) === today };
    });
  } else if (p === "year") {
    const months = Array(12).fill(0) as number[];
    const y = String(ref.getFullYear());
    for (const k in log) if (k.startsWith(y)) months[+k.slice(5, 7) - 1] += Object.values(log[k]).reduce((s, v) => s + (v || 0), 0);
    bars = months.map((v, i) => ({ key: `${y}-${i}`, label: new Date(ref.getFullYear(), i, 1).toLocaleDateString(loc, { month: "narrow" }), value: v, current: i === ref.getMonth() }));
  } else {
    const years: Record<string, number> = {};
    for (const k in log) years[k.slice(0, 4)] = (years[k.slice(0, 4)] ?? 0) + Object.values(log[k]).reduce((s, v) => s + (v || 0), 0);
    const ys = Object.keys(years).sort();
    if (!ys.includes(String(ref.getFullYear()))) ys.push(String(ref.getFullYear()));
    bars = ys.slice(-6).map((y) => ({ key: y, label: y, value: years[y] ?? 0, current: y === String(ref.getFullYear()) }));
  }

  /** Ayam fihom tasbi7 f l-période */
  const activeDays = Object.keys(log).filter((k) => {
    const s = startOf(p, ref);
    return (!s || k >= dayKey(s)) && k <= today && Object.values(log[k]).some((v) => v > 0);
  }).length;

  return { total, by, prev, bars, activeDays };
};

/** Hook: summary memoized */
export const useTasbihSummary = (p: TasbihPeriod, lang: string) => {
  const { log } = useTasbihLog();
  const today = dayKey();
  return useMemo(() => summarize(log, p, lang, at(today)), [log, p, lang, today]);
};
