import type { NafilaDay } from "@/lib/nawafilTime";

/** Blasst ch-chems f s-sa3a `at`: angle 0 = d-dohr, -90/+90 = cherou9 / ghoroub, w mn b3d t7t l-ofo9. alt: 3louw (-1 .. 1) */
export const sunOf = (day: NafilaDay, at: number) => {
  const rise = day.times.sunrise?.getTime() ?? NaN, set = day.times.maghrib?.getTime() ?? NaN;
  if (!Number.isFinite(rise + set) || set <= rise) return { angle: 0.6, alt: 0.5 };
  const light = set - rise, dark = 86_400_000 - light, r = (v: number) => Math.round(v * 200) / 200;
  if (at >= rise && at <= set) { const f = (at - rise) / light; return { angle: r((f - 0.5) * Math.PI), alt: r(Math.sin(f * Math.PI)) }; }
  const f = at > set ? (at - set) / dark : (rise - at) / dark, side = at > set ? 1 : -1;
  return { angle: r(side * (Math.PI / 2 + f * Math.PI)), alt: r(-Math.sin(Math.min(1, f) * Math.PI)) };
};
