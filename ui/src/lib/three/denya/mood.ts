// "L-jaww": l-alwan d d-denya kamla 7sab 3louw ch-chems (lil, fjer, chourou9, nhar, 3asr, moghrib). HDR lineaire: l-film (post.ts) howa li kay-dir t-ton.
// Kolchi kay-t-dwa mn hna: sma, jbal, l-ma, d-dar, l-ghers -> nefs d-dow f ga3 l-blayes.
import { Vector3 } from "three";
import { mix } from "../kit";

export type RGB = readonly [number, number, number];
export interface Mood { /** sma: l-fo9, l-west, l-ofo9 */ zen: RGB; mid: RGB; hor: RGB; /** hala dayra b ch-chems / l-9mar */ glow: RGB; /** dow nichan, dow d s-sma, merjou3 mn l-ard */ key: RGB; amb: RGB; flo: RGB; /** 0 nhar, 1 lil */ night: number; /** ch-chrajem w l-fnanes */ lamp: number }
const NIGHT: Mood = { zen: [0.0020, 0.0080, 0.0190], mid: [0.0050, 0.0250, 0.0400], hor: [0.018, 0.085, 0.090], glow: [0.16, 0.27, 0.28], key: [0.42, 0.62, 0.72], amb: [0.075, 0.140, 0.165], flo: [0.030, 0.058, 0.056], night: 1, lamp: 1 };
const BLUE: Mood = { zen: [0.012, 0.050, 0.120], mid: [0.105, 0.150, 0.230], hor: [1.05, 0.42, 0.24], glow: [1.60, 0.62, 0.28], key: [0.95, 0.66, 0.62], amb: [0.200, 0.250, 0.320], flo: [0.110, 0.090, 0.080], night: 0.55, lamp: 0.95 };
const GOLD: Mood = { zen: [0.018, 0.130, 0.215], mid: [0.150, 0.300, 0.310], hor: [1.70, 0.86, 0.34], glow: [3.0, 1.45, 0.50], key: [3.70, 2.15, 1.05], amb: [0.300, 0.400, 0.420], flo: [0.320, 0.215, 0.115], night: 0.04, lamp: 0.55 };
const DAY: Mood = { zen: [0.016, 0.150, 0.290], mid: [0.070, 0.390, 0.550], hor: [0.58, 0.92, 0.92], glow: [1.4, 1.25, 0.90], key: [3.55, 3.05, 2.30], amb: [0.420, 0.600, 0.640], flo: [0.340, 0.330, 0.235], night: 0, lamp: 0.14 };
const KEYS = ["zen", "mid", "hor", "glow", "key", "amb", "flo"] as const;
export const blendMood = (a: Mood, b: Mood, t: number): Mood => { const o = { night: mix(a.night, b.night, t), lamp: mix(a.lamp, b.lamp, t) } as unknown as Record<string, unknown>; KEYS.forEach((k) => { o[k] = [0, 1, 2].map((i) => mix(a[k][i], b[k][i], t)); }); return o as unknown as Mood; };
const st = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** alt: 3louw ch-chems (-1 .. 1, 0 = l-ofo9) */
export const moodAt = (alt: number): Mood => (alt < -0.08 ? blendMood(NIGHT, BLUE, st(-0.32, -0.08, alt)) : alt < 0.10 ? blendMood(BLUE, GOLD, st(-0.08, 0.10, alt)) : blendMood(GOLD, DAY, st(0.14, 0.50, alt)));

/** Mnin jay d-dow (3la l-7ajar) w fin bayna ch-chems / l-9mar f s-sma. angle: 0 = d-dohr, - = s-sba7 (l-iser), + = l-3chiya (l-imin). face: l-jiha li kat-chouf liha l-camera.
 *  Kay-rejje3 { moon: 0 chems / 1 9mar, disc: ch7al bayen (kay-t-khba mli kay-t-beddlou, t7t j-jbal) } */
export const lightsAt = (key: Vector3, orb: Vector3, angle: number, alt: number, face = 0, orbFace = face) => {
  const day = st(-0.10, 0.06, alt), a = Math.max(-1.35, Math.min(1.35, angle * 0.9)), Y = new Vector3(0, 1, 0), sun = st(-0.24, -0.17, alt);
  // Nhar: mn l-jenb w l-9eddam bach l-wajiha tban; lil: l-9mar mn l-iser
  key.set(Math.sin(a) * 1.05 - (Math.abs(a) < 0.35 ? 0.30 * (1 - Math.abs(a) / 0.35) : 0), 0.42 + 0.62 * Math.max(0, alt), 0.78).normalize(); key.lerp(new Vector3(-0.62, 0.66, 0.66).normalize(), 1 - day).normalize().applyAxisAngle(Y, face);
  if (sun > 0.5) { const side = Math.max(-0.60, Math.min(0.60, angle * 0.52)), up = 0.045 + (alt > 0 ? 0.34 : 1.1) * alt; orb.set(Math.sin(side), Math.tan(up), -Math.cos(side)).normalize(); } else orb.set(0.085, 0.215, -0.98).normalize();
  orb.applyAxisAngle(Y, orbFace); return { moon: sun > 0.5 ? 0 : 1, disc: Math.abs(sun * 2 - 1) };
};
