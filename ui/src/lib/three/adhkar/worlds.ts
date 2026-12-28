// "3awalim": kol tasnif d l-adhkar 3ndo denya sghira (chourou9, lil, chta, medina...). Nefs l-fonction `world` kat-t-sta3mel jouj merrat:
//  - f l-7ebba d zjaj (strand.ts): denya kamla dakhel l-kora
//  - f la page d l-werd (khlwa.ts): nefs d-denya 3la 3erd l-écran
// Kol denya 3ndha bdaya (a) w nihaya (b): `k` (0 .. 1) = ch7al kemmelti mn l-werd. Ch-chems kat-tla3, l-3asifa kat-hda, ch-chta kat-w9ef...
import { ClampToEdgeWrapping, DataTexture, FloatType, NearestFilter, RGBAFormat } from "three";
import type { CategoryIcon } from "@/lib/adhkar";
import { clamp, mix } from "../kit";

type C3 = string;
/** ridge: 0 walou, 1 jbal, 2 kotban, 3 hdabi. ground: 0 ma, 1 rmel, 2 rbi3, 3 s7ab. orb: 0 chems, 1 9mar, 2 hilal. thing: 0 walou, 1 jam3, 2 l-qobba l-khedra, 3 dar w nkhel, 4 mushaf, 5 zitouna, 6 khiyam, 7 fnanes, 8 tri9 */
interface State { top: C3; mid: C3; hor: C3; glow: C3; ridge: C3; ground: C3; alt: number; stars?: number; clouds?: number; rain?: number; galaxy?: number; lit?: number }
export interface World { a: State; b: State; az?: number; size?: number; orb?: 0 | 1 | 2; ridges: 0 | 1 | 2 | 3; high?: number; floor: 0 | 1 | 2 | 3; thing?: number }

export const WORLDS: Record<CategoryIcon, World> = {
  sunrise: { a: { top: "#0b2a44", mid: "#4a5a6e", hor: "#d98a55", glow: "#ff9a4a", ridge: "#2c3a4a", ground: "#16384a", alt: -0.03, stars: 0.35, clouds: 0.45 }, b: { top: "#2d86a8", mid: "#8cc7c4", hor: "#ffe2a0", glow: "#ffd98a", ridge: "#5b8a86", ground: "#2f8a94", alt: 0.30, clouds: 0.5 }, size: 0.085, ridges: 1, high: 0.12, floor: 0 },
  sunset: { a: { top: "#2a3f6e", mid: "#a0566c", hor: "#ffb45c", glow: "#ff8a3c", ridge: "#7a3a3a", ground: "#c0703a", alt: 0.20, clouds: 0.5 }, b: { top: "#070b26", mid: "#2b1f52", hor: "#a04a5a", glow: "#e0584a", ridge: "#1c1433", ground: "#3a2140", alt: -0.05, stars: 1, clouds: 0.25 }, size: 0.10, az: 0.12, ridges: 2, high: 0.13, floor: 1 },
  prayer: { a: { top: "#04211f", mid: "#0c4a43", hor: "#4a9a82", glow: "#a8e0b0", ridge: "#062a24", ground: "#07332d", alt: 0.36, stars: 0.7, lit: 0.15 }, b: { top: "#063430", mid: "#15705c", hor: "#c8d89a", glow: "#fff0b0", ridge: "#0a3a30", ground: "#0b4a3f", alt: 0.44, stars: 0.6, lit: 1 }, size: 0.05, az: -0.42, orb: 2, ridges: 0, floor: 0, thing: 1 },
  moon: { a: { top: "#050b24", mid: "#10264e", hor: "#2c4a78", glow: "#9fc0ff", ridge: "#081430", ground: "#0a1c3c", alt: 0.10, stars: 0.8, clouds: 0.35 }, b: { top: "#02061a", mid: "#0a1c44", hor: "#284a86", glow: "#d6e6ff", ridge: "#060f28", ground: "#081a3a", alt: 0.42, stars: 1.2, clouds: 0.2 }, size: 0.12, orb: 1, ridges: 1, high: 0.09, floor: 0 },
  alarm: { a: { top: "#060d28", mid: "#1a2a4e", hor: "#7a4a4a", glow: "#ff8a5a", ridge: "#0a1028", ground: "#1a2438", alt: -0.12, stars: 1 }, b: { top: "#2a5a90", mid: "#e0a07a", hor: "#ffd08a", glow: "#ffc070", ridge: "#3a3a4e", ground: "#6a6a5a", alt: 0.10, stars: 0.1, clouds: 0.4 }, size: 0.08, az: 0.2, ridges: 1, high: 0.24, floor: 2 },
  repent: { a: { top: "#1c3038", mid: "#4a666c", hor: "#8aa6a0", glow: "#c0d8c8", ridge: "#24443e", ground: "#1c4a34", alt: 0.30, clouds: 1.1, rain: 1 }, b: { top: "#2a7a9a", mid: "#8ad0cc", hor: "#e8f4d0", glow: "#fff4c0", ridge: "#2e7a5c", ground: "#2f9a58", alt: 0.44, clouds: 0.45, rain: 0 }, size: 0.06, az: 0.3, ridges: 3, high: 0.16, floor: 2 },
  sparkle: { a: { top: "#03120f", mid: "#062e28", hor: "#0f5a48", glow: "#6fe0b0", ridge: "#031a16", ground: "#04211c", alt: 0.9, stars: 0.5, galaxy: 0.35 }, b: { top: "#020c10", mid: "#073a38", hor: "#1c8a68", glow: "#a0ffd0", ridge: "#031a16", ground: "#052a24", alt: 0.9, stars: 2.2, galaxy: 1.25 }, size: 0.0, ridges: 1, high: 0.08, floor: 0 },
  heart: { a: { top: "#2a2a5a", mid: "#8a4a6e", hor: "#f0a090", glow: "#ffb09a", ridge: "#3a2440", ground: "#5a3a50", alt: 0.02, stars: 0.4, clouds: 0.5, lit: 0.25 }, b: { top: "#4a6aa0", mid: "#f0a0a0", hor: "#ffe0b0", glow: "#ffe0a0", ridge: "#7a5060", ground: "#a07a70", alt: 0.22, clouds: 0.6, lit: 1 }, size: 0.08, az: 0.4, ridges: 0, floor: 1, thing: 2 },
  book: { a: { top: "#0a0f14", mid: "#1c2a20", hor: "#5a4a24", glow: "#e0b050", ridge: "#0c1410", ground: "#14201a", alt: 0.13, stars: 0.6, lit: 0.35 }, b: { top: "#0a1a18", mid: "#3a4a24", hor: "#e0b860", glow: "#ffe090", ridge: "#141c12", ground: "#2a3018", alt: 0.13, stars: 0.9, lit: 1.2 }, size: 0.0, ridges: 3, high: 0.09, floor: 2, thing: 4 },
  shield: { a: { top: "#0a141c", mid: "#22343e", hor: "#4a5a5e", glow: "#8aa0a0", ridge: "#0e1a20", ground: "#10242c", alt: 0.14, clouds: 1.3, rain: 0.8 }, b: { top: "#1c6a96", mid: "#8accd8", hor: "#fff0c0", glow: "#fff0b0", ridge: "#3a7a86", ground: "#1c7a8e", alt: 0.34, clouds: 0.35, rain: 0 }, size: 0.08, ridges: 1, high: 0.17, floor: 0 },
  home: { a: { top: "#0e1c3a", mid: "#3a3a5e", hor: "#d08a5a", glow: "#ffa060", ridge: "#1c1c30", ground: "#2a3a30", alt: 0.02, stars: 0.6, lit: 0.2 }, b: { top: "#0a1836", mid: "#2e3a60", hor: "#e8a868", glow: "#ffc080", ridge: "#181a2e", ground: "#24382c", alt: 0.0, stars: 1, lit: 1.2 }, size: 0.06, az: -0.45, ridges: 3, high: 0.09, floor: 2, thing: 3 },
  plane: { a: { top: "#0c2a5a", mid: "#4a7aa8", hor: "#e8b48a", glow: "#ffc08a", ridge: "#8a5a4a", ground: "#c08a5a", alt: 0.08, clouds: 0.3 }, b: { top: "#1a5a9a", mid: "#7ac0e0", hor: "#fff0c8", glow: "#fff0c0", ridge: "#b08060", ground: "#e0b078", alt: 0.36, clouds: 0.6 }, size: 0.08, ridges: 2, high: 0.14, floor: 1, thing: 8 },
  rain: { a: { top: "#18243a", mid: "#3e5068", hor: "#7a8a96", glow: "#a8b8c8", ridge: "#24343e", ground: "#24443a", alt: 0.24, clouds: 1.25, rain: 1.2 }, b: { top: "#2a6aa8", mid: "#8ac8e0", hor: "#fff4d0", glow: "#fff4c0", ridge: "#3a7a6a", ground: "#3a9a5a", alt: 0.4, clouds: 0.7, rain: 0.15 }, size: 0.07, az: -0.35, ridges: 3, high: 0.13, floor: 0 },
  crescent: { a: { top: "#0c0a2a", mid: "#2a2058", hor: "#7a4a7a", glow: "#e0c0ff", ridge: "#120e30", ground: "#1c1640", alt: 0.36, stars: 0.9, lit: 0.3 }, b: { top: "#08061e", mid: "#2a1c5a", hor: "#a8608a", glow: "#fff0d0", ridge: "#100c2a", ground: "#201848", alt: 0.42, stars: 1.3, lit: 1.3 }, size: 0.11, az: 0.08, orb: 2, ridges: 0, floor: 0, thing: 7 },
  pulse: { a: { top: "#1a4a5a", mid: "#5a9a8a", hor: "#d0d8a0", glow: "#fff0b0", ridge: "#2a5a48", ground: "#3a7a3e", alt: 0.16, clouds: 0.7 }, b: { top: "#2a8aa8", mid: "#a0e0cc", hor: "#fff4c8", glow: "#fff4c0", ridge: "#3a8a62", ground: "#56b04e", alt: 0.38, clouds: 0.4 }, size: 0.07, az: -0.4, ridges: 3, high: 0.13, floor: 2, thing: 5 },
  gift: { a: { top: "#1a1440", mid: "#5a2a5e", hor: "#e0785a", glow: "#ff9a6a", ridge: "#2a1838", ground: "#3a2444", alt: -0.02, stars: 0.6, lit: 0.6 }, b: { top: "#2a1a56", mid: "#a0406a", hor: "#ffb070", glow: "#ffd090", ridge: "#3a1c40", ground: "#5a3050", alt: 0.04, stars: 0.9, lit: 1.4 }, size: 0.07, az: 0.0, ridges: 2, high: 0.08, floor: 0, thing: 7 },
  gem: { a: { top: "#160c1c", mid: "#4a2430", hor: "#b0603a", glow: "#ffa060", ridge: "#200e1c", ground: "#2e1824", alt: 0.2, stars: 0.7, galaxy: 0.5 }, b: { top: "#1c1026", mid: "#8a3e34", hor: "#ffb860", glow: "#ffd890", ridge: "#2a1220", ground: "#4a2628", alt: 0.24, stars: 1.4, galaxy: 1 }, size: 0.15, orb: 1, ridges: 1, high: 0.2, floor: 0 },
  mountain: { a: { top: "#2a5a86", mid: "#a8b8b0", hor: "#f0d0a0", glow: "#ffe0a8", ridge: "#8a6a4e", ground: "#c0a070", alt: 0.12, clouds: 0.3, lit: 0.6 }, b: { top: "#2a7ab0", mid: "#a8d8e0", hor: "#fff4d8", glow: "#fff4c8", ridge: "#b0906a", ground: "#e8d0a0", alt: 0.46, clouds: 0.3, lit: 0.8 }, size: 0.08, az: -0.3, ridges: 1, high: 0.22, floor: 1, thing: 6 },
};

const rgb = (h: string) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.9) as [number, number, number];
const WIDE = 8;
/** Jadwal d l-3awalim l l-GPU: ster = denya */
export const newAtlas = (rows: number) => {
  const data = new Float32Array(WIDE * rows * 4), tex = new DataTexture(data, WIDE, rows, RGBAFormat, FloatType); tex.minFilter = tex.magFilter = NearestFilter; tex.wrapS = tex.wrapT = ClampToEdgeWrapping; tex.needsUpdate = true;
  return { tex, rows, /** ambiance: loun l-ofo9 w l-west d d-denya */
    set: (row: number, icon: CategoryIcon | World, k: number, seed = row) => {
      const w = typeof icon === "string" ? WORLDS[icon] ?? WORLDS.sparkle : icon, t = clamp(k), n = (f: "alt" | "stars" | "clouds" | "rain" | "galaxy" | "lit") => mix(w.a[f] ?? 0, w.b[f] ?? 0, t), c = (f: "top" | "mid" | "hor" | "glow" | "ridge" | "ground") => { const p = rgb(w.a[f]), q = rgb(w.b[f]); return [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)] as const; };
      data.set([...c("top"), n("stars"), ...c("mid"), n("clouds"), ...c("hor"), n("rain"), ...c("glow"), w.az ?? 0, n("alt"), w.size ?? 0, w.orb ?? 0, n("galaxy"), ...c("ridge"), w.ridges, ...c("ground"), w.floor, w.thing ?? 0, n("lit"), w.high ?? 0.1, (seed * 7.31) % 17], row * WIDE * 4); tex.needsUpdate = true;
      return { mid: c("mid"), hor: c("hor"), top: c("top"), glow: c("glow") };
    } };
};
export type Atlas = ReturnType<typeof newAtlas>;

/** world(row, rd, t, fine): rd = jiha (y l-fo9, -z l-9eddam). fine: di99a d n-njoum (1 l l-7ebba, kter mli d-denya 3la 3erd l-écran) */
export const WORLD_GLSL = /* glsl */ `
uniform highp sampler2D uWorlds;
struct Wd { vec3 top, mid, hor, glow, ridge, ground; float stars, clouds, rain, galaxy, az, alt, size, orb, ridges, floor_, thing, lit, high, seed; };
Wd wd(int r) { vec4 a = texelFetch(uWorlds, ivec2(0, r), 0), b = texelFetch(uWorlds, ivec2(1, r), 0), c = texelFetch(uWorlds, ivec2(2, r), 0), d = texelFetch(uWorlds, ivec2(3, r), 0), e = texelFetch(uWorlds, ivec2(4, r), 0), f = texelFetch(uWorlds, ivec2(5, r), 0), g = texelFetch(uWorlds, ivec2(6, r), 0), h = texelFetch(uWorlds, ivec2(7, r), 0);
  return Wd(a.rgb, b.rgb, c.rgb, d.rgb, f.rgb, g.rgb, a.w, b.w, c.w, e.w, d.w, e.x, e.y, e.z, f.w, g.w, h.x, h.y, h.z, h.w); }
float fbm3(vec2 p) { return vnoise(p) * 0.55 + vnoise(p * 2.13 + 7.1) * 0.28 + vnoise(p * 4.31 + 3.7) * 0.17; }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash21(vec2(i, 4.7)), hash21(vec2(i + 1.0, 4.7)), f); }
float seg(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
float box2(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float dome2(vec2 p, vec2 c, float r) { p -= c; float d = length(p * vec2(1.0, 0.86)) - r; d = min(d, max(abs(p.x) - r * 0.22 * smoothstep(r * 1.75, r * 0.9, p.y), abs(p.y - r * 1.2) - r * 0.5)); return max(d, -p.y); }
float palm(vec2 p, float s) { p /= s; p.x -= 0.10 * p.y * p.y; float d = seg(p, vec2(0.0), vec2(0.0, 1.0), 0.035); vec2 q = p - vec2(0.0, 1.0); float a = atan(q.y, q.x), r = length(q); float leaf = abs(fract(a * 1.432 + 0.15) - 0.5) * 0.7 * r + max(0.0, r * r * 0.35 - q.y * 0.35) * 0.35 - 0.05 * smoothstep(0.62, 0.1, r); return min(d, max(leaf, r - 0.55)) * s; }
/** khiyalat 3la l-ofo9. p: (zawya, 3louw) x 10. .x = masafa, .y = dow (chrajem...) */
vec2 thing(float id, vec2 p, float t) {
  float d = 9.0, l = 0.0;
  if (id < 0.5) return vec2(d, 0.0);
  if (id < 1.5) { d = box2(p, vec2(0.0, 0.35), vec2(1.15, 0.38)); d = min(d, dome2(p, vec2(0.0, 0.70), 0.56)); d = min(d, dome2(p, vec2(-0.86, 0.70), 0.24)); d = min(d, dome2(p, vec2(0.86, 0.70), 0.24)); d = min(d, box2(p, vec2(1.62, 1.05), vec2(0.17, 1.08))); d = min(d, box2(p, vec2(1.62, 2.28), vec2(0.11, 0.20))); d = min(d, dome2(p, vec2(1.62, 2.44), 0.12)); d = min(d, box2(p, vec2(1.62, 2.10), vec2(0.23, 0.05)));
    vec2 q = vec2(mod(p.x + 0.21, 0.42) - 0.21, p.y); if (abs(p.x) < 1.05) l = smoothstep(0.02, -0.02, max(length(vec2(q.x, max(q.y - 0.34, 0.0))) - 0.115, 0.06 - q.y)); l = max(l, smoothstep(0.02, -0.02, box2(p, vec2(1.62, 1.62), vec2(0.045, 0.13)))); return vec2(d, l); }
  if (id < 2.5) { d = box2(p, vec2(0.0, 0.30), vec2(2.1, 0.32)); d = min(d, box2(p, vec2(0.0, 0.78), vec2(0.62, 0.20))); d = min(d, dome2(p, vec2(0.0, 0.96), 0.60)); d = min(d, dome2(p, vec2(-1.05, 0.60), 0.26)); d = min(d, dome2(p, vec2(1.05, 0.60), 0.26)); for (int i = 0; i < 2; i++) { float x = i == 0 ? -1.75 : 1.62; d = min(d, box2(p, vec2(x, 1.15), vec2(0.13, 1.15))); d = min(d, box2(p, vec2(x, 1.75), vec2(0.20, 0.05))); d = min(d, box2(p, vec2(x, 2.40), vec2(0.085, 0.22))); d = min(d, dome2(p, vec2(x, 2.60), 0.10)); l = max(l, smoothstep(0.02, -0.02, box2(p, vec2(x, 2.02), vec2(0.04, 0.11)))); }
    vec2 q = vec2(mod(p.x + 0.17, 0.34) - 0.17, p.y); if (abs(p.x) < 1.95) l = max(l, smoothstep(0.02, -0.02, max(length(vec2(q.x, max(q.y - 0.28, 0.0))) - 0.085, 0.06 - q.y))); return vec2(d, l); }
  if (id < 3.5) { d = box2(p, vec2(0.0, 0.42), vec2(0.78, 0.44)); d = min(d, box2(p, vec2(0.42, 1.02), vec2(0.36, 0.22))); d = min(d, box2(p, vec2(0.0, 0.90), vec2(0.84, 0.05))); d = min(d, palm(p - vec2(-1.35, 0.0), 1.5)); d = min(d, palm((p - vec2(1.42, 0.0)) * vec2(-1.0, 1.0), 1.15)); l = smoothstep(0.02, -0.02, box2(p, vec2(-0.42, 0.48), vec2(0.11, 0.14))) + smoothstep(0.02, -0.02, box2(p, vec2(0.40, 0.48), vec2(0.11, 0.14))) + smoothstep(0.02, -0.02, box2(p, vec2(0.42, 1.04), vec2(0.08, 0.10))) + smoothstep(0.02, -0.02, max(length(vec2(p.x, max(p.y - 0.32, 0.0))) - 0.13, 0.0)); return vec2(d, min(l, 1.0)); }
  if (id < 4.5) { float base = min(min(box2(p, vec2(0.0, 0.16), vec2(1.30, 0.17)), box2(p, vec2(0.0, 0.46), vec2(0.95, 0.15))), box2(p, vec2(0.0, 0.82), vec2(0.62, 0.24))); vec2 q = (p - vec2(0.0, 1.08)) / 1.45; float s = abs(q.x); d = min(seg(q, vec2(-0.75, 0.0), vec2(0.55, 0.62), 0.06), seg(q, vec2(0.75, 0.0), vec2(-0.55, 0.62), 0.06)); float page = abs(q.y - (0.62 + 0.34 * s - 0.30 * s * s + 0.10 * smoothstep(0.18, 0.0, s) * -1.0)) - 0.055; page = max(page, s - 1.12); d = min(d * 1.45, base); page *= 1.45; return d < page ? vec2(d, 0.0) : vec2(page, 1.0); }
  if (id < 5.5) { d = seg(p, vec2(0.0), vec2(0.06, 0.62), 0.085); d = min(d, seg(p, vec2(0.04, 0.5), vec2(-0.32, 0.95), 0.05)); d = min(d, seg(p, vec2(0.05, 0.55), vec2(0.42, 0.98), 0.05)); vec2 q = p - vec2(0.03, 1.22); d = min(d, length(q * vec2(0.72, 1.0)) - 0.52 + 0.16 * (vnoise(p * 7.0) - 0.5) + 0.12 * (vnoise(p * 17.0) - 0.5)); return vec2(d, 0.0); }
  if (id < 6.5) { float c = floor(p.x / 0.55 + 0.5); vec2 q = vec2(p.x - c * 0.55, p.y); float h = 0.30 + 0.10 * hash21(vec2(c, 2.0)); d = max((abs(q.x) * h * 1.25 + q.y * 0.30 - h * 0.30) / 0.42, -q.y); d = max(d, abs(p.x) - 3.4); l = 0.35 * step(q.x, 0.0) + 0.5; return vec2(d, l); }
  if (id < 7.5) { for (int i = 0; i < 5; i++) { float x = (float(i) - 2.0) * 1.15, y = 4.0 - 0.55 * (1.0 - pow(abs(float(i) - 2.0) / 2.0, 2.0)) - 0.35 * mod(float(i), 2.0); vec2 q = p - vec2(x + 0.05 * sin(t * 0.8 + x * 3.0), y); float b = max(abs(q.x) - 0.17 + abs(q.y) * 0.22, abs(q.y) - 0.27); b = min(b, max(abs(q.x) - 0.12 + max(q.y - 0.27, 0.0) * 0.5, abs(q.y - 0.37) - 0.10)); d = min(d, min(b, seg(q, vec2(0.0, 0.4), vec2(0.0, 6.0), 0.010))); l = max(l, smoothstep(0.02, -0.03, max(abs(q.x) - 0.115 + abs(q.y) * 0.18, abs(q.y) - 0.20))); }
    d = min(d, box2(p, vec2(-2.3, 0.6), vec2(0.14, 1.0))); d = min(d, dome2(p, vec2(-2.3, 1.6), 0.13)); d = min(d, dome2(p, vec2(-1.2, 0.1), 0.42)); d = min(d, box2(p, vec2(0.0, 0.05), vec2(3.4, 0.14 + 0.10 * hash21(vec2(floor(p.x * 2.2), 9.0))))); return vec2(d, l); }
  return vec2(d, l);
}
vec3 orbDir(Wd w) { float c = cos(w.alt); return vec3(sin(w.az) * c, sin(w.alt), -cos(w.az) * c); }
vec3 heaven(Wd w, vec3 rd, float t, float fine) {
  float y = rd.y; vec3 c = mix(w.hor, w.mid, smoothstep(0.0, 0.26, y)); c = mix(c, w.top, smoothstep(0.14, 0.85, y)); vec3 o = orbDir(w); float d = max(dot(rd, o), 0.0);
  c += w.glow * (0.55 * pow(d, 7.0) + 0.55 * pow(d, 60.0)) * step(0.001, w.size);
  vec2 s = vec2(atan(rd.x, -rd.z), y) ; float up = smoothstep(0.02, 0.22, y);
  if (w.galaxy > 0.0) { float b = (y - 0.36 - s.x * 0.42); float m = exp(-b * b * 22.0) * (0.35 + 0.9 * fbm3(s * 5.0 + w.seed)); c += mix(w.glow, vec3(1.0, 0.9, 0.75), 0.35) * m * w.galaxy * 0.42 * up; }
  if (w.stars > 0.0) { for (int i = 0; i < 2; i++) { vec2 g = s * (i == 0 ? 13.0 : 27.0) * fine + w.seed, id = floor(g); float h = hash21(id + 11.0); vec2 q = fract(g) - 0.5 - (vec2(hash21(id + 3.1), hash21(id + 5.7)) - 0.5) * 0.7; float a = step(1.0 - 0.34 * w.stars, h); c += vec3(1.0, 0.94, 0.82) * a * smoothstep(0.13, 0.0, length(q)) * (0.55 + 0.45 * sin(t * (0.8 + h * 2.0) + h * 40.0)) * up * (i == 0 ? 1.1 : 0.6); } }
  if (w.size > 0.0) { float a = acos(clamp(dot(rd, o), -1.0, 1.0)), e = 0.006 + fwidth(a) * 0.7;
    if (w.orb < 0.5) c = mix(c, vec3(1.0, 0.93, 0.72) * 1.7, smoothstep(w.size + e, w.size - e, a));
    else { vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), -o)), u = cross(-o, rt); vec2 q = vec2(dot(rd, rt), dot(rd, u)) / w.size; float disc = smoothstep(1.0 + e / w.size, 1.0 - e / w.size, length(q)), mare = 0.84 + 0.22 * fbm3(q * 2.4 + 3.0); if (w.orb > 1.5) disc *= smoothstep(0.96 - e / w.size, 0.96 + e / w.size, length(q - vec2(-0.46, 0.20))); c = mix(c, vec3(1.0, 0.96, 0.84) * mare * 1.25, disc); } }
  if (w.clouds > 0.0 && y > 0.0) { vec2 p = rd.xz / (y + 0.16) * 1.15 + vec2(t * 0.012, w.seed); float f = fbm3(p * vec2(1.0, 1.7)), m = smoothstep(0.80 - 0.42 * w.clouds, 0.98 - 0.22 * w.clouds, f) * smoothstep(0.0, 0.12, y); float lit = fbm3(p * vec2(1.0, 1.7) + normalize(o.xz + 1e-3) * 0.10) ; vec3 k = mix(mix(w.mid, w.top, 0.3) * 0.75, mix(w.glow, vec3(1.0), 0.35) * 0.95, clamp(0.55 + (f - lit) * 4.0 + 0.6 * pow(d, 3.0), 0.0, 1.0)); c = mix(c, k, m * 0.85); }
  return c;
}
/** S-sma + l-jbal + l-khiyalat (kolchi li fo9 l-ofo9) */
vec3 above(Wd w, vec3 rd, float t, float fine) {
  vec3 c = heaven(w, rd, t, fine); float az = atan(rd.x, -rd.z), e = rd.y / max(length(rd.xz), 1e-3), aa = 0.003 + fwidth(e); vec3 o = orbDir(w);
  if (w.ridges > 0.5) for (int i = 0; i < 3; i++) { float f = float(i), x = az * (3.2 + f * 1.3) + f * 13.7 + w.seed, h;
    if (w.ridges < 1.5) h = w.high * (1.15 - 0.30 * f) * (0.35 + 0.75 * n1(x) + 0.28 * n1(x * 2.7) + 0.12 * n1(x * 6.1) + 0.05 * n1(x * 15.0)); else if (w.ridges < 2.5) { float s = x * 0.55; h = w.high * (0.95 - 0.24 * f) * (0.25 + 0.55 * (0.5 + 0.5 * sin(s * 2.0 + 1.4 * sin(s * 0.9 + f))) + 0.45 * n1(s * 1.1)); } else h = w.high * (1.1 - 0.28 * f) * (0.45 + 0.45 * sin(x * 0.8 + f) * 0.6 + 0.45 * n1(x * 0.8) + 0.05 * n1(x * 9.0));
    float m = smoothstep(h + aa, h - aa, e), side = 0.5 + 0.5 * sin(x * 2.0 + e * 14.0); vec3 k = mix(w.ridge, w.hor, 0.58 - 0.26 * f + 0.25 * smoothstep(h, 0.0, e) * (1.0 - f * 0.4)); k += w.glow * 0.18 * exp(-abs(e - h) * 60.0) * pow(max(dot(normalize(vec3(rd.x, 0.0, rd.z)), normalize(vec3(o.x, 0.0, o.z))), 0.0), 8.0); k *= 0.92 + 0.10 * side; c = mix(c, k, m); }
  if (w.thing > 0.5) { vec2 p = vec2(az, e) * 8.2; p.y += 0.02; vec2 q = thing(w.thing, p, t); float a = 0.02 + fwidth(p.x) * 0.9, m = smoothstep(a, -a, q.x); vec3 dark = w.ridge * 0.62 + w.hor * 0.05, warm = vec3(1.0, 0.70, 0.28) * w.lit * 1.55; vec3 k = dark;
    if (w.thing > 1.5 && w.thing < 2.5) { float dm = smoothstep(0.62, 0.55, length((p - vec2(0.0, 0.96)) * vec2(1.0, 0.86))) * step(0.96, p.y); k = mix(mix(w.ridge, vec3(0.75, 0.68, 0.56), 0.28), mix(vec3(0.02, 0.20, 0.10), vec3(0.06, 0.42, 0.20), smoothstep(-0.5, 0.5, p.x)), dm); }
    if (w.thing > 3.5 && w.thing < 4.5) k = mix(dark, vec3(1.0, 0.90, 0.62) * (0.35 + 0.75 * w.lit), q.y); else if (w.thing > 4.5 && w.thing < 5.5) k = mix(w.ridge * 0.6, mix(w.ground, w.glow, 0.25) * (0.45 + 0.6 * vnoise(p * 9.0)), smoothstep(0.6, 0.9, p.y)); else if (w.thing > 5.5 && w.thing < 6.5) k = vec3(0.95, 0.90, 0.78) * q.y * (0.6 + 0.4 * w.lit); else k = mix(k, warm, q.y);
    c = mix(c, k, m); if (w.thing > 3.5 && w.thing < 4.5) c += vec3(1.0, 0.80, 0.42) * w.lit * (0.42 * exp(-abs(p.x) * (2.2 - 1.1 * smoothstep(0.0, 5.0, p.y))) * smoothstep(1.9, 2.6, p.y) * smoothstep(9.0, 2.2, p.y) + 0.24 * exp(-dot(p - vec2(0.0, 2.1), p - vec2(0.0, 2.1)) * 0.35)); if (w.thing > 6.5 && w.thing < 7.5) for (int i = 0; i < 5; i++) { float x = (float(i) - 2.0) * 1.15, y = 4.0 - 0.55 * (1.0 - pow(abs(float(i) - 2.0) / 2.0, 2.0)) - 0.35 * mod(float(i), 2.0); vec2 z = p - vec2(x, y); c += vec3(1.0, 0.62, 0.24) * w.lit * 0.20 * exp(-dot(z, z) * 2.4); } }
  return c;
}
vec3 world(int row, vec3 rd, float t, float fine) {
  Wd w = wd(row); vec3 c, o = orbDir(w);
  if (rd.y > 0.0) c = above(w, rd, t, fine);
  else {
    float k = 0.22 / max(-rd.y, 1e-3); vec2 p = rd.xz * k; float far = smoothstep(1.0, 14.0, k), aa = fwidth(k) ;
    if (w.floor_ < 0.5) { float calm = 1.0 - 0.72 * smoothstep(0.7, 1.2, w.clouds); vec2 q = p * vec2(7.0, 15.0); float a1 = vnoise(q + vec2(t * 0.5, t * 0.35)) - 0.5, a2 = vnoise(q * 2.2 - vec2(t * 0.6, t * 0.2)) - 0.5; float b = (a1 + a2 * 0.55) * (0.045 + 0.13 * (1.0 - calm)) * (1.0 - far * 0.7); vec3 r = normalize(vec3(rd.x + b * 0.7, -rd.y + abs(b) * 0.55 + 0.004, rd.z)); vec3 m = above(w, r, t, fine); float fr = 0.40 + 0.60 * pow(1.0 - min(-rd.y * 1.6, 1.0), 2.5); c = mix(w.ground * 0.55, m, fr); vec3 oo = normalize(vec3(o.x, 0.0, o.z)); float path = exp(-pow((atan(rd.x, -rd.z) - w.az) * (5.0 - 2.5 * (1.0 - far)), 2.0)); c += w.glow * path * smoothstep(0.12, 0.42, a1 + a2 * 0.8 + 0.18) * (0.30 + 0.5 * far) * step(0.0005, w.size) * smoothstep(-0.10, 0.06, w.alt); }
    else if (w.floor_ < 1.5) { float d = vnoise(p * 1.5 + w.seed), r = 0.5 + 0.5 * sin((p.y * 9.0 + p.x * 3.0 + d * 9.0) * 2.4); vec3 s = mix(w.ground * 0.62, mix(w.ground, w.glow, 0.28) * 1.05, smoothstep(0.25, 0.8, d)); c = s * (0.90 + 0.14 * r * smoothstep(0.5, 0.05, aa)); c = mix(c, w.hor * 0.9, far * 0.65); if (w.thing > 7.5) { float x = p.x + 0.35 * sin(k * 0.55) * smoothstep(1.0, 5.0, k), wide = 0.16; c = mix(c, w.ridge * 0.55, smoothstep(wide + aa * 0.1 + 0.01, wide - 0.01, abs(x)) * 0.85); c = mix(c, vec3(1.0, 0.88, 0.62), smoothstep(0.014, 0.006, abs(x)) * step(0.5, fract(k * 1.6 - t * 0.35)) * 0.8 * (1.0 - far)); } }
    else if (w.floor_ < 2.5) { float g = fbm3(p * vec2(5.0, 9.0) + w.seed), g2 = vnoise(p * vec2(46.0, 30.0)); c = mix(w.ground * 0.42, w.ground * 1.05 + w.glow * 0.10, g) * (0.82 + 0.34 * g2 * smoothstep(0.35, 0.02, aa)); float fl = step(0.93, hash21(floor(p * 16.0))) * smoothstep(0.30, 0.10, length(fract(p * 16.0) - 0.5)) * smoothstep(0.10, 0.02, aa); c = mix(c, mix(vec3(1.0, 0.92, 0.72), w.glow, 0.4), fl * 0.8); c = mix(c, w.hor * 0.85, far * 0.6); }
    else c = mix(w.mid, vec3(1.0), 0.35 * fbm3(p * 2.0));
    c = mix(c, w.hor, smoothstep(6.0, 60.0, k) * 0.5);
  }
  if (w.rain > 0.0) { vec2 s = vec2(atan(rd.x, -rd.z) * 58.0, rd.y * 7.0 + t * 4.6); s.x += s.y * 0.5; float id = floor(s.x), h = hash21(vec2(id, 1.0)); float m = smoothstep(0.24, 0.0, abs(fract(s.x) - 0.5)) * step(0.35, h) * smoothstep(0.55, 1.0, fract(s.y * (0.5 + 0.4 * h) + h * 9.0)); c += mix(w.hor, vec3(1.0), 0.5) * m * w.rain * 0.22; }
  return c;
}`;
