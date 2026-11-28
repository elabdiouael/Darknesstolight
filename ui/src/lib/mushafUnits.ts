// Moteur de pagination dyal l-Mushaf:
//  - "mushaf": 604 pages Madani (classique)
//  - "thumn": 480 Thumns (ثمن الحزب — 1/8 Hizb, 8 f kol Hizb)
//  - "rub": 240 Rub' (ربع الحزب — 1/4 Hizb)
//  - "nisf": 120 Nisf Hizb (نصف الحزب — 1/2 Hizb)
//  - "hizb": 60 Hizb (حزب كامل)
//  - "multiPage": 2..6 pages Madani f wejha wa7da
//  - "customAyahs": 3adad mkhtar dyal l-ayat f kol seff7a (1..50)
//  - "surah": s-sourate kamla f seff7a wa7da
import { fromGlobalIndex, getSurah, globalIndex, TOTAL_AYAHS } from "./quran";
import { PAGE_STARTS, pageOf, pagesOfSurah, TOTAL_PAGES } from "./mushafPages";
import { HIZB_QUARTERS } from "./quranMeta";

export type PageUnit =
  | "mushaf"
  | "thumn"
  | "rub"
  | "nisf"
  | "hizb"
  | "multiPage"
  | "customAyahs"
  | "surah";

export const PAGE_UNITS: PageUnit[] = [
  "mushaf",
  "thumn",
  "rub",
  "nisf",
  "hizb",
  "multiPage",
  "customAyahs",
  "surah",
];

export const TOTAL_HIZBS = 60;
export const TOTAL_RUBS = 240;
export const TOTAL_THUMNS = 480;

export interface SliceSegment {
  surah: number;
  from: number;
  to: number;
}

export interface MushafSlice {
  key: string;
  unit: PageUnit;
  /** 1-based number of the unit (e.g. Madani page 1..604, Thumn 1..480, Rub 1..240, Hizb 1..60, or local chunk) */
  unitNumber: number;
  totalUnits: number;
  /** First & last Madani page spanned by this slice */
  pageFrom: number;
  pageTo: number;
  /** Global ayah bounds [1..6236] */
  globalFrom: number;
  globalTo: number;
  /** Ordered surah segments contained in this slice */
  segments: SliceSegment[];
  /** Hizb/Thumn/Quarter info (always populated from first ayah) */
  hizb: number;
  thumnInHizb: number; // 1..8
  quarterInHizb: number; // 1..4
}

export interface MushafView {
  leaves: MushafSlice[];
  prevTarget: { surah: number; ayah: number } | null;
  nextTarget: { surah: number; ayah: number } | null;
  /** Dots for the pager strip (surah pages, 8 thumns of current hizb, 4 rubs of hizb, or chunks) */
  dots: {
    total: number;
    activeIndices: number[];
    labels: string[];
    targets: { surah: number; ayah: number }[];
  } | null;
  /** Estimated reading time in minutes (at gentle tartil pace) */
  estMinutes: number;
}

/** Continuous Madani page coordinate for global ayah g (accounts for ayah printed length) */
const continuousPageOf = (g: number): number => {
  let lo = 0;
  let hi = PAGE_STARTS.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (PAGE_STARTS[mid] <= g) lo = mid;
    else hi = mid - 1;
  }
  const start = PAGE_STARTS[lo];
  const next = PAGE_STARTS[lo + 1] ?? TOTAL_AYAHS + 1;
  const span = Math.max(1, next - start);
  return lo + (g - start) / span;
};

/** 480 exact/volume-balanced Thumn global start indices (every even index = exact Tanzil HIZB_QUARTERS boundary) */
export const THUMN_STARTS: readonly number[] = (() => {
  const out: number[] = [];
  for (let q = 0; q < HIZB_QUARTERS.length; q++) {
    const qStart = HIZB_QUARTERS[q];
    const qEnd = (HIZB_QUARTERS[q + 1] ?? TOTAL_AYAHS + 1) - 1;
    out.push(qStart);
    // Midpoint in continuous Madani page space so long verses (e.g. 2:282) stay balanced
    const p0 = continuousPageOf(qStart);
    const p1 = continuousPageOf(qEnd);
    const pMid = (p0 + p1) / 2;
    let bestG = Math.floor((qStart + qEnd) / 2) + 1;
    let bestDist = Infinity;
    for (let g = qStart + 1; g <= qEnd; g++) {
      const dist = Math.abs(continuousPageOf(g) - pMid);
      if (dist < bestDist) {
        bestDist = dist;
        bestG = g;
      }
    }
    const clamped = Math.min(qEnd, Math.max(qStart + 1, bestG));
    out.push(clamped);
  }
  return out;
})();

const THUMN_START_MAP = new Map<number, number>(THUMN_STARTS.map((g, i) => [g, i]));

export interface ThumnInfo {
  /** 1..480 */
  thumn: number;
  /** 1..60 */
  hizb: number;
  /** 1..8 */
  thumnInHizb: number;
  /** 1..4 */
  quarterInHizb: number;
  isQuarter: boolean;
}

const findRangeIdx = (starts: readonly number[], g: number): number => {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= g) lo = mid;
    else hi = mid - 1;
  }
  return lo;
};

export const thumnOfGlobal = (g: number): ThumnInfo => {
  const idx = findRangeIdx(THUMN_STARTS, g);
  return {
    thumn: idx + 1,
    hizb: Math.floor(idx / 8) + 1,
    thumnInHizb: (idx % 8) + 1,
    quarterInHizb: Math.floor((idx % 8) / 2) + 1,
    isQuarter: idx % 2 === 0,
  };
};

export const thumnOf = (surah: number, ayah: number): ThumnInfo =>
  thumnOfGlobal(globalIndex(surah, ayah));

export const thumnStartAt = (surah: number, ayah: number): ThumnInfo | null => {
  const idx = THUMN_START_MAP.get(globalIndex(surah, ayah));
  if (idx === undefined) return null;
  return {
    thumn: idx + 1,
    hizb: Math.floor(idx / 8) + 1,
    thumnInHizb: (idx % 8) + 1,
    quarterInHizb: Math.floor((idx % 8) / 2) + 1,
    isQuarter: idx % 2 === 0,
  };
};

/** Start (surah, ayah) for 1-based Thumn (1..480) */
export const thumnStart = (thumn1: number) =>
  fromGlobalIndex(THUMN_STARTS[Math.min(Math.max(thumn1, 1), TOTAL_THUMNS) - 1]);

/** Start (surah, ayah) for 1-based Hizb (1..60) */
export const hizbStart = (hizb1: number) => {
  const h = Math.min(Math.max(hizb1, 1), TOTAL_HIZBS);
  return fromGlobalIndex(HIZB_QUARTERS[(h - 1) * 4]);
};

/** Start (surah, ayah) for 1-based Hizb + 1-based Thumn in Hizb (1..8) */
export const hizbThumnStart = (hizb1: number, thumnInHizb1: number) => {
  const h = Math.min(Math.max(hizb1, 1), TOTAL_HIZBS);
  const t = Math.min(Math.max(thumnInHizb1, 1), 8);
  return thumnStart((h - 1) * 8 + t);
};

/** Split a global ayah span [gFrom..gTo] into ordered Surah segments */
export const segmentsFromGlobalRange = (gFrom: number, gTo: number): SliceSegment[] => {
  const lo = Math.max(1, Math.min(TOTAL_AYAHS, gFrom));
  const hi = Math.max(lo, Math.min(TOTAL_AYAHS, gTo));
  const out: SliceSegment[] = [];
  let cur = lo;
  while (cur <= hi) {
    const pos = fromGlobalIndex(cur);
    const meta = getSurah(pos.surah);
    const remainingInSurah = meta.verses - pos.ayah + 1;
    const take = Math.min(remainingInSurah, hi - cur + 1);
    out.push({ surah: pos.surah, from: pos.ayah, to: pos.ayah + take - 1 });
    cur += take;
  }
  return out;
};

const makeGlobalSlice = (
  unit: PageUnit,
  idx: number,
  totalUnits: number,
  gFrom: number,
  gTo: number
): MushafSlice => {
  const startPos = fromGlobalIndex(gFrom);
  const endPos = fromGlobalIndex(gTo);
  const ti = thumnOfGlobal(gFrom);
  return {
    key: `${unit}-${idx + 1}`,
    unit,
    unitNumber: idx + 1,
    totalUnits,
    pageFrom: pageOf(startPos.surah, startPos.ayah),
    pageTo: pageOf(endPos.surah, endPos.ayah),
    globalFrom: gFrom,
    globalTo: gTo,
    segments: segmentsFromGlobalRange(gFrom, gTo),
    hizb: ti.hizb,
    thumnInHizb: ti.thumnInHizb,
    quarterInHizb: ti.quarterInHizb,
  };
};

/** Estimate gentle tartil reading time (minutes) based on printed Madani page span */
const estimateMinutes = (leaves: MushafSlice[]): number => {
  if (!leaves.length) return 1;
  const g0 = leaves[0].globalFrom;
  const g1 = leaves[leaves.length - 1].globalTo;
  const pagesSpan = Math.max(0.2, continuousPageOf(g1) - continuousPageOf(g0) + 0.15);
  return Math.max(1, Math.round(pagesSpan * 2.1));
};

export interface ResolveOpts {
  pagesPerView: number;
  ayahsPerPage: number;
  spread: boolean;
}

/**
 * Resolves the exact visible leaf(ves), prev/next navigation targets, and dot indicators
 * for ANY PageUnit starting from anchor (surah, ayah).
 */
export const resolveMushafView = (
  unit: PageUnit,
  surah: number,
  ayah: number,
  opts: ResolveOpts
): MushafView => {
  const sMeta = getSurah(surah);
  const safeAyah = Math.min(Math.max(1, ayah), sMeta.verses);
  const g = globalIndex(surah, safeAyah);

  // 1) Classic Madani 604 pages (per-surah, identical to original MushafReader behavior)
  if (unit === "mushaf") {
    const pages = pagesOfSurah(surah);
    let idx = pages.findIndex((p) => safeAyah >= p.from && safeAyah <= p.to);
    if (idx < 0) idx = 0;

    let shownIdx: number[];
    if (opts.spread) {
      const pNo = pages[idx].page;
      const odd = pNo % 2 === 1 ? pNo : pNo - 1;
      shownIdx = [odd, odd + 1]
        .map((n) => pages.findIndex((x) => x.page === n))
        .filter((i) => i >= 0);
      if (!shownIdx.length) shownIdx = [idx];
    } else {
      shownIdx = [idx];
    }

    const leaves: MushafSlice[] = shownIdx.map((i) => {
      const p = pages[i];
      const gFrom = globalIndex(surah, p.from);
      const gTo = globalIndex(surah, p.to);
      const ti = thumnOfGlobal(gFrom);
      return {
        key: `mushaf-${surah}-${p.page}`,
        unit: "mushaf",
        unitNumber: p.page,
        totalUnits: TOTAL_PAGES,
        pageFrom: p.page,
        pageTo: p.page,
        globalFrom: gFrom,
        globalTo: gTo,
        segments: [{ surah, from: p.from, to: p.to }],
        hizb: ti.hizb,
        thumnInHizb: ti.thumnInHizb,
        quarterInHizb: ti.quarterInHizb,
      };
    });

    const minI = Math.min(...shownIdx);
    const maxI = Math.max(...shownIdx);
    const prevTarget =
      minI > 0
        ? { surah, ayah: pages[minI - 1].from }
        : surah > 1
        ? { surah: surah - 1, ayah: pagesOfSurah(surah - 1).at(-1)!.from }
        : null;
    const nextTarget =
      maxI < pages.length - 1
        ? { surah, ayah: pages[maxI + 1].from }
        : surah < 114
        ? { surah: surah + 1, ayah: 1 }
        : null;

    const dots =
      pages.length > 1 && pages.length <= 60
        ? {
            total: pages.length,
            activeIndices: shownIdx,
            labels: pages.map((p) => String(p.page)),
            targets: pages.map((p) => ({ surah, ayah: p.from })),
          }
        : null;

    return { leaves, prevTarget, nextTarget, dots, estMinutes: estimateMinutes(leaves) };
  }

  // 2) Thumn (1/8 Hizb — 480 units across Quran)
  if (unit === "thumn") {
    const idx = findRangeIdx(THUMN_STARTS, g);
    let shownIdx: number[];
    if (opts.spread) {
      const pairStart = idx % 2 === 0 ? idx : idx - 1;
      shownIdx = [pairStart, pairStart + 1].filter((i) => i >= 0 && i < TOTAL_THUMNS);
    } else {
      shownIdx = [idx];
    }

    const leaves = shownIdx.map((i) => {
      const gFrom = THUMN_STARTS[i];
      const gTo = (THUMN_STARTS[i + 1] ?? TOTAL_AYAHS + 1) - 1;
      return makeGlobalSlice("thumn", i, TOTAL_THUMNS, gFrom, gTo);
    });

    const minI = Math.min(...shownIdx);
    const maxI = Math.max(...shownIdx);
    const prevTarget = minI > 0 ? fromGlobalIndex(THUMN_STARTS[minI - 1]) : null;
    const nextTarget = maxI < TOTAL_THUMNS - 1 ? fromGlobalIndex(THUMN_STARTS[maxI + 1]) : null;

    // Show the 8 Thumns of the current Hizb as interactive dots!
    const hizbIdx = Math.floor(shownIdx[0] / 8); // 0..59
    const base = hizbIdx * 8;
    const dots = {
      total: 8,
      activeIndices: shownIdx.filter((i) => Math.floor(i / 8) === hizbIdx).map((i) => i - base),
      labels: Array.from({ length: 8 }, (_, k) => `${k + 1}/8`),
      targets: Array.from({ length: 8 }, (_, k) => fromGlobalIndex(THUMN_STARTS[base + k])),
    };

    return { leaves, prevTarget, nextTarget, dots, estMinutes: estimateMinutes(leaves) };
  }

  // 3) Rub' (1/4 Hizb — 240 units)
  if (unit === "rub") {
    const idx = findRangeIdx(HIZB_QUARTERS, g);
    const gFrom = HIZB_QUARTERS[idx];
    const gTo = (HIZB_QUARTERS[idx + 1] ?? TOTAL_AYAHS + 1) - 1;
    const leaf = makeGlobalSlice("rub", idx, TOTAL_RUBS, gFrom, gTo);
    const prevTarget = idx > 0 ? fromGlobalIndex(HIZB_QUARTERS[idx - 1]) : null;
    const nextTarget = idx < TOTAL_RUBS - 1 ? fromGlobalIndex(HIZB_QUARTERS[idx + 1]) : null;
    const hizbIdx = Math.floor(idx / 4);
    const base = hizbIdx * 4;
    const dots = {
      total: 4,
      activeIndices: [idx - base],
      labels: ["¼", "½", "¾", "4/4"],
      targets: Array.from({ length: 4 }, (_, k) => fromGlobalIndex(HIZB_QUARTERS[base + k])),
    };
    return { leaves: [leaf], prevTarget, nextTarget, dots, estMinutes: estimateMinutes([leaf]) };
  }

  // 4) Nisf Hizb (1/2 Hizb — 120 units)
  if (unit === "nisf") {
    const qIdx = findRangeIdx(HIZB_QUARTERS, g);
    const idx = Math.floor(qIdx / 2); // 0..119
    const gFrom = HIZB_QUARTERS[idx * 2];
    const gTo = (HIZB_QUARTERS[(idx + 1) * 2] ?? TOTAL_AYAHS + 1) - 1;
    const leaf = makeGlobalSlice("nisf", idx, 120, gFrom, gTo);
    const prevTarget = idx > 0 ? fromGlobalIndex(HIZB_QUARTERS[(idx - 1) * 2]) : null;
    const nextTarget = idx < 119 ? fromGlobalIndex(HIZB_QUARTERS[(idx + 1) * 2]) : null;
    const hizbIdx = Math.floor(idx / 2);
    const base = hizbIdx * 2;
    const dots = {
      total: 2,
      activeIndices: [idx - base],
      labels: ["½ (1)", "½ (2)"],
      targets: [
        fromGlobalIndex(HIZB_QUARTERS[base * 2]),
        fromGlobalIndex(HIZB_QUARTERS[(base + 1) * 2]),
      ],
    };
    return { leaves: [leaf], prevTarget, nextTarget, dots, estMinutes: estimateMinutes([leaf]) };
  }

  // 5) Full Hizb (60 units)
  if (unit === "hizb") {
    const qIdx = findRangeIdx(HIZB_QUARTERS, g);
    const idx = Math.floor(qIdx / 4); // 0..59
    const gFrom = HIZB_QUARTERS[idx * 4];
    const gTo = (HIZB_QUARTERS[(idx + 1) * 4] ?? TOTAL_AYAHS + 1) - 1;
    const leaf = makeGlobalSlice("hizb", idx, TOTAL_HIZBS, gFrom, gTo);
    const prevTarget = idx > 0 ? fromGlobalIndex(HIZB_QUARTERS[(idx - 1) * 4]) : null;
    const nextTarget = idx < TOTAL_HIZBS - 1 ? fromGlobalIndex(HIZB_QUARTERS[(idx + 1) * 4]) : null;
    // Show the 2 Hizbs of the current Juz
    const juzIdx = Math.floor(idx / 2);
    const base = juzIdx * 2;
    const dots = {
      total: 2,
      activeIndices: [idx - base],
      labels: [String(base + 1), String(base + 2)],
      targets: [
        fromGlobalIndex(HIZB_QUARTERS[base * 4]),
        fromGlobalIndex(HIZB_QUARTERS[(base + 1) * 4]),
      ],
    };
    return { leaves: [leaf], prevTarget, nextTarget, dots, estMinutes: estimateMinutes([leaf]) };
  }

  // 6) Multi-Page Madani (N Madani pages grouped on 1 sheet — e.g. 2, 3, 4, 5, 6 pages!)
  if (unit === "multiPage") {
    const n = Math.max(1, Math.min(6, Math.round(opts.pagesPerView)));
    const pIdx = findRangeIdx(PAGE_STARTS, g); // 0..603
    const groupIdx = Math.floor(pIdx / n);
    const totalGroups = Math.ceil(TOTAL_PAGES / n);
    const startPageIdx = groupIdx * n;
    const endPageIdx = Math.min(TOTAL_PAGES - 1, startPageIdx + n - 1);
    const gFrom = PAGE_STARTS[startPageIdx];
    const gTo = (PAGE_STARTS[endPageIdx + 1] ?? TOTAL_AYAHS + 1) - 1;
    const leaf = makeGlobalSlice("multiPage", groupIdx, totalGroups, gFrom, gTo);
    const prevTarget = startPageIdx > 0 ? fromGlobalIndex(PAGE_STARTS[Math.max(0, startPageIdx - n)]) : null;
    const nextTarget = endPageIdx < TOTAL_PAGES - 1 ? fromGlobalIndex(PAGE_STARTS[endPageIdx + 1]) : null;
    return { leaves: [leaf], prevTarget, nextTarget, dots: null, estMinutes: estimateMinutes([leaf]) };
  }

  // 7) Custom Ayahs per page (within current surah, 1..50 ayahs per leaf)
  if (unit === "customAyahs") {
    const per = Math.max(1, Math.min(50, Math.round(opts.ayahsPerPage)));
    const totalChunks = Math.ceil(sMeta.verses / per);
    const chunkIdx = Math.min(totalChunks - 1, Math.floor((safeAyah - 1) / per));

    let shownIdx: number[];
    if (opts.spread && totalChunks > 1) {
      const pairStart = chunkIdx % 2 === 0 ? chunkIdx : chunkIdx - 1;
      shownIdx = [pairStart, pairStart + 1].filter((i) => i >= 0 && i < totalChunks);
    } else {
      shownIdx = [chunkIdx];
    }

    const leaves: MushafSlice[] = shownIdx.map((i) => {
      const from = i * per + 1;
      const to = Math.min(sMeta.verses, from + per - 1);
      const gFrom = globalIndex(surah, from);
      const gTo = globalIndex(surah, to);
      const ti = thumnOfGlobal(gFrom);
      return {
        key: `custom-${surah}-${per}-${i + 1}`,
        unit: "customAyahs",
        unitNumber: i + 1,
        totalUnits: totalChunks,
        pageFrom: pageOf(surah, from),
        pageTo: pageOf(surah, to),
        globalFrom: gFrom,
        globalTo: gTo,
        segments: [{ surah, from, to }],
        hizb: ti.hizb,
        thumnInHizb: ti.thumnInHizb,
        quarterInHizb: ti.quarterInHizb,
      };
    });

    const minI = Math.min(...shownIdx);
    const maxI = Math.max(...shownIdx);
    const prevTarget =
      minI > 0
        ? { surah, ayah: (minI - 1) * per + 1 }
        : surah > 1
        ? {
            surah: surah - 1,
            ayah: Math.max(1, Math.floor((getSurah(surah - 1).verses - 1) / per) * per + 1),
          }
        : null;
    const nextTarget =
      maxI < totalChunks - 1
        ? { surah, ayah: (maxI + 1) * per + 1 }
        : surah < 114
        ? { surah: surah + 1, ayah: 1 }
        : null;

    const dots =
      totalChunks > 1 && totalChunks <= 48
        ? {
            total: totalChunks,
            activeIndices: shownIdx,
            labels: Array.from({ length: totalChunks }, (_, i) => String(i + 1)),
            targets: Array.from({ length: totalChunks }, (_, i) => ({ surah, ayah: i * per + 1 })),
          }
        : null;

    return { leaves, prevTarget, nextTarget, dots, estMinutes: estimateMinutes(leaves) };
  }

  // 8) Full Surah on one page
  const gFrom = globalIndex(surah, 1);
  const gTo = globalIndex(surah, sMeta.verses);
  const ti = thumnOfGlobal(gFrom);
  const leaf: MushafSlice = {
    key: `surah-${surah}`,
    unit: "surah",
    unitNumber: surah,
    totalUnits: 114,
    pageFrom: pageOf(surah, 1),
    pageTo: pageOf(surah, sMeta.verses),
    globalFrom: gFrom,
    globalTo: gTo,
    segments: [{ surah, from: 1, to: sMeta.verses }],
    hizb: ti.hizb,
    thumnInHizb: ti.thumnInHizb,
    quarterInHizb: ti.quarterInHizb,
  };
  return {
    leaves: [leaf],
    prevTarget: surah > 1 ? { surah: surah - 1, ayah: 1 } : null,
    nextTarget: surah < 114 ? { surah: surah + 1, ayah: 1 } : null,
    dots: null,
    estMinutes: estimateMinutes([leaf]),
  };
};
