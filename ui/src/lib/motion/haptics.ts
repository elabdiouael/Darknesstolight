import { getFx } from "@/lib/fxPrefs";

// L-lamsa kat-t7ess: dribat sghar (Android; iOS ma kay-3tich l-web had l-7e99 -> ma kay-tra walou)
const PATTERNS = {
  /** Dwezti 3la chi 7aja (dock, molette) */ tick: 6,
  /** Wrekti */ tap: 10,
  /** Bab / wr9a t-7ellat */ open: [12, 40, 18],
  /** Kemmelti chi 7aja */ win: [16, 50, 16, 50, 34],
} as const;

export const haptic = (kind: keyof typeof PATTERNS) => {
  if (!getFx().haptic) return;
  try { navigator.vibrate?.(PATTERNS[kind] as number | number[]); } catch { /* ma-kaynch */ }
};
