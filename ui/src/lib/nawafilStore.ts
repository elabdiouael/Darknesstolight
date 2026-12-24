"use client";

// Suivi dyal n-nawafil (localStorage): f kol nhar, chno dert. Kol "fanous" = jouj rak3at wla 3ibada wa7da.
// S-siyam bo7do (ltd.siyam.log), w n-natija dyal t-tests (ltd.nawafil.quiz).
import { useLocalState } from "./localStore";
import { dayKey } from "./adhkarStore";

/** 12 rak3a dyal r-rawatib = 6 b jouj (Muslim 728, t-tafsil: at-Tirmidhi 415) */
export const RAWATIB = ["fajr", "dhuhr1", "dhuhr2", "dhuhr3", "maghrib", "isha"] as const;
export type RawatibId = (typeof RAWATIB)[number];

export type NawafilLog = Record<string, string[]>;
const EMPTY: NawafilLog = {};

export const addDays = (key: string, n: number) => {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
};

/** N-nhar dyal n-nawafil kay-bda f l-fajr: 9bel l-fajr mazal nhar l-bare7 */
export const nafilaKey = (d: { now: number; today: string; times: { fajr?: Date | null } }) => (d.times.fajr && d.now < d.times.fajr.getTime() ? addDays(d.today, -1) : d.today);

export const rakatOf = (list: string[] | undefined) => RAWATIB.filter((r) => list?.includes(r)).length * 2;

export const useNawafilLog = () => {
  const [log, setLog] = useLocalState<NawafilLog>("ltd.nawafil.log", EMPTY);
  const has = (day: string, id: string) => !!log[day]?.includes(id);
  const toggle = (day: string, id: string) => setLog((l) => {
    const cur = l[day] ?? [];
    return { ...l, [day]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
  });
  return { log, has, toggle, rakat: (day: string) => rakatOf(log[day]) };
};

export const useSiyamLog = () => {
  const [days, setDays] = useLocalState<Record<string, 1>>("ltd.siyam.log", {});
  const toggle = (day: string) => setDays((d) => {
    const next = { ...d };
    if (next[day]) delete next[day]; else next[day] = 1;
    return next;
  });
  return { days, has: (day: string) => !!days[day], toggle };
};

export interface QuizStats { best: Record<string, number>; miss: string[]; rounds: number; right: number; asked: number }
const NO_QUIZ: QuizStats = { best: {}, miss: [], rounds: 0, right: 0, asked: 0 };
export const useQuizStats = () => useLocalState<QuizStats>("ltd.nawafil.quiz", NO_QUIZ);
