// 9was dyal l-abwab (home): kol chkel = n9at mn l-ta7t l-iser, l-ras, l l-ta7t l-imin — f mourabba3 0..1 (y l-ta7t).
// Mn nefs n-n9at kaykherjo: clip-path (polygon b %, responsive), khett l-itar (SVG path) w l-blassa 3la l-9ews (salawat).
export type Pt = readonly [number, number];
export type ArchKind = "gate" | "pointed" | "horseshoe" | "lobed" | "ogee" | "cave";

const line = (a: Pt, b: Pt, n = 1): Pt[] => Array.from({ length: n }, (_, i) => {
  const t = (i + 1) / n;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as const;
});
const cubic = (a: Pt, b: Pt, c: Pt, d: Pt, n = 14): Pt[] => Array.from({ length: n }, (_, i) => {
  const t = (i + 1) / n, u = 1 - t;
  const f = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
  return [f(0), f(1)] as const;
});
/** Nos l-iser (l-ras f x = 0.5) -> l-9ews kaml */
const mirror = (half: Pt[]): Pt[] => [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [1 - x, y] as const)];
/** Dayra f mourabba3 machi m-t9add: ry = rx · l-3ard / t-toul */
const RATIO = 0.68;

const horseshoe = (): Pt[] => {
  const from = (38 * Math.PI) / 180, n = 26, ry = 0.5 * RATIO;
  const arc = Array.from({ length: n + 1 }, (_, i) => {
    const a = from - (i / n) * (from + Math.PI / 2);
    return [0.5 - 0.5 * Math.cos(a), ry + ry * Math.sin(a)] as const;
  });
  return mirror([[arc[0][0], 1], ...arc]);
};
const lobed = (): Pt[] => {
  const n = 63, cy = 0.5 * RATIO;
  const arc = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * (Math.PI / 2), r = 0.43 + 0.07 * Math.abs(Math.sin(7 * a));
    return [0.5 - r * Math.cos(a), cy - r * RATIO * Math.sin(a)] as const;
  });
  return mirror([[arc[0][0], 1], ...arc]);
};

const ARCHES: Record<ArchKind, Pt[]> = {
  gate: mirror([[0, 1], ...line([0, 1], [0, 0.5], 6), ...cubic([0, 0.5], [0, 0.2], [0.24, 0.07], [0.5, 0], 22)]),
  pointed: mirror([[0, 1], [0, 0.44], ...cubic([0, 0.44], [0, 0.2], [0.26, 0.12], [0.5, 0])]),
  horseshoe: horseshoe(),
  lobed: lobed(),
  ogee: mirror([[0, 1], [0, 0.46], ...cubic([0, 0.46], [0, 0.24], [0.2, 0.19], [0.34, 0.15]), ...cubic([0.34, 0.15], [0.44, 0.12], [0.485, 0.07], [0.5, 0], 9)]),
  cave: [
    [0.05, 1], [0.01, 0.9], [0.04, 0.79], [0, 0.67], [0.05, 0.55], [0.04, 0.44], [0.12, 0.33], [0.15, 0.22], [0.26, 0.16], [0.33, 0.07], [0.45, 0.05],
    [0.5, 0.02], [0.62, 0], [0.71, 0.08], [0.83, 0.13], [0.87, 0.25], [0.96, 0.36], [0.95, 0.5], [1, 0.62], [0.97, 0.74], [0.99, 0.87], [0.94, 1],
  ],
};

const pct = (v: number) => `${+(v * 100).toFixed(2)}%`;
const polygon = (pts: readonly Pt[]) => `polygon(${pts.map(([x, y]) => `${pct(x)} ${pct(y)}`).join(",")})`;

const toPath = (pts: readonly Pt[]) => `M${pts.map(([x, y]) => `${+(x * 100).toFixed(2)} ${+(y * 100).toFixed(2)}`).join("L")}`;

const build = (kind: ArchKind) => {
  const pts = ARCHES[kind];
  const mid = pts.findIndex(([x]) => x >= 0.5);
  const top: Pt = [0.5, pts[mid][1]];
  return {
    /** N9at 0..1 (y l-ta7t): l-geometrie 3D (lib/three/hero.ts) */
    pts,
    clip: polygon(pts),
    // Dfa tayn: kol wa7da f mourabba3 dyalha (nos l-3ard)
    left: polygon([...pts.slice(0, mid), top, [0.5, 1] as const].map(([x, y]) => [x * 2, y] as const)),
    right: polygon([top, ...pts.slice(mid + 1), [0.5, 1] as const].map(([x, y]) => [x * 2 - 1, y] as const)),
    /** viewBox 0 0 100 100, preserveAspectRatio="none", vector-effect: non-scaling-stroke */
    path: toPath(pts),
  };
};
export const ARCH = Object.fromEntries((Object.keys(ARCHES) as ArchKind[]).map((k) => [k, build(k)])) as Record<ArchKind, ReturnType<typeof build>>;

/** Blassa f nesba t (0..1) mn toul l-9ews; `ratio` = 3ard / toul dyal l-bab l-7a9i9i */
export const alongArch = (kind: ArchKind, t: number, ratio: number): Pt => cut(kind, t, ratio).at;
/** Khett mn l-bdya 7ta l nesba t (nefs l-viewBox dyal `path`) */
export const archUntil = (kind: ArchKind, t: number, ratio: number) => { const { i, at } = cut(kind, t, ratio); return toPath([...ARCHES[kind].slice(0, i + 1), at]); };
const cut = (kind: ArchKind, t: number, ratio: number): { i: number; at: Pt } => {
  const pts = ARCHES[kind];
  const seg = pts.slice(1).map((p, i) => Math.hypot((p[0] - pts[i][0]) * ratio, p[1] - pts[i][1]));
  let left = Math.min(1, Math.max(0, t)) * seg.reduce((s, d) => s + d, 0);
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i]) {
      const k = seg[i] ? left / seg[i] : 0, a = pts[i], b = pts[i + 1];
      return { i, at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] };
    }
    left -= seg[i];
  }
  return { i: seg.length, at: pts[pts.length - 1] };
};
