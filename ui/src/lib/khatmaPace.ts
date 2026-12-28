// Blassat l-khatma: joz2, ch7al t9ra mnno, sef7a, wird d n-nhar w imta t-sali. Nefs l-7sab f la page Khatma w f l-mushaf.
import type { Khatma } from "@/services/api/khatmaService";
import { TOTAL_PAGES, pageOf } from "./mushafPages";
import { TOTAL_AYAHS, fromGlobalIndex, globalIndex, juzOf, juzStart, khatmaProgress } from "./quran";

/** Bdya d l-joz2 (index 1..6236); 31 = mor akhir aya */
const startOf = (n: number) => { if (n > 30) return TOTAL_AYAHS + 1; const s = juzStart(n); return globalIndex(s.surah, s.ayah); };
export const juzSpan = (n: number) => { const from = startOf(n), to = startOf(n + 1) - 1, a = fromGlobalIndex(from), b = fromGlobalIndex(to); return { from: a, to: b, pages: [pageOf(a.surah, a.ayah), pageOf(b.surah, b.ayah)] as const }; };
export const wirdPages = (days: number) => Math.max(1, Math.ceil(TOTAL_PAGES / Math.max(1, days)));

export const khatmaPlace = (k: Khatma | undefined) => {
  if (!k) return { juz: 0, fill: 0, pct: 0, page: 1, wird: 0, end: null as string | null, done: false };
  const at = globalIndex(k.currentSurah, k.currentAyah), pct = khatmaProgress(k.currentSurah, k.currentAyah, k.completed), juz = pct ? juzOf(k.currentSurah, k.currentAyah) : 1, a = startOf(juz), page = pageOf(k.currentSurah, k.currentAyah), wird = wirdPages(k.targetDays);
  const end = k.completed ? null : new Date(Date.now() + Math.ceil((TOTAL_PAGES - page + 1) / wird) * 86_400_000).toISOString();
  return { juz, fill: pct ? (at - a + 1) / (startOf(juz + 1) - a) : 0, pct, page, wird, end, done: k.completed };
};
