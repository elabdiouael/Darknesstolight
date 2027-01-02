// "L-3adasa": b ch7al mn pixel kan-resmou (nefs l-7sab l ga3 l-3awalim: Nawafil, Salat). 7araka = daraja mn LADDER; wa9fa (`rest`) = DIMA l-kamla d l-écran.
import type { PerspectiveCamera, Scene } from "three";
import { clamp, mix } from "../kit";
import type { Film } from "./film";

/** Chrjem (f l-page) li kat-t-rsem fih d-denya. inset: px li mghettiyin b l-ktaba (l-maquette kat-t-7ett f l-ba9i) */
export interface View { w: number; h: number; top: number; bottom: number; left: number; right: number; scroll: number; /** px mn t7t li l-page mghettyahom */ low: number }
/** x, y: fin bdat l-lamsa (-1 .. 1) */
export interface Hand { dx: number; pull: number; down: boolean; lookX: number; lookY: number; x: number; y: number }
/** [niveau d l-film, di99a (2 = kol pixel d l-écran, 1 = 2x), te9l]. Di99a ma kat-t9as-ch: jihaz t9il kay-rsem frame mn jouj (mount.ts). 1: nefs l-pixels, n3ikas w 7afat d d-dell khfaf (ma kay-banou-ch f l-7araka). 2: bla n9ch
 *  d9i9 w nos l-chjer. 3, 4: akhir 7al, ghir jihaz li 7ta b hadchi ma kay-wsel-ch l 20 fps */
export const LADDER: readonly (readonly [number, number, number])[] = [[3, 2, 1], [2, 2, 0.86], [2, 2, 0.72], [2, 1, 0.72], [1, 0.6, 0.66]];

/** 3alam li mount.ts 9ader y-we9fo f chrjem: denya.ts (Nawafil), salat/dounya.ts (Salat) */
export interface Stage<D> {
  scene: Scene; cam: PerspectiveCamera; build: (d: D, rest: () => Promise<void>) => Promise<void>; later: (rest: () => Promise<void>, gone: () => boolean) => Promise<void>; set: (d: D) => void; go: (where: string, cut: boolean) => void;
  size: (x: View, usual: number, most: number, native: number) => boolean; look: (x: View) => void; rest: (on: boolean) => boolean; mega: (n: number) => number; doze: () => void; quality: (n: number) => boolean; ripple: (t: number) => boolean; again: () => void;
  pick: (x: number, y: number, touch: boolean) => [string, number] | null; frame: (dt: number, t: number, hand: Hand) => boolean; draw: (o: { fade: number; top: number }) => void; dispose: () => void;
}
export const makeLens = (film: Film) => {
  let view: View = { w: 1, h: 1, top: 0, bottom: 0, left: 0, right: 0, scroll: 0, low: 0 }, base = 1, full = 1, cap = 1, still = false, step = 0, drawn = "";
  const resOf = (n: number) => { const k = LADDER[n][1]; return k >= 1 ? mix(base, full, k - 1) : base * k; }, res = () => (still ? full : resOf(step));
  /** Rejje3 true ila l-canvas t-beddel (= khawi, khass y-t-rsem daba) */
  const apply = () => { const lv = still ? Math.max(2, LADDER[step][0]) : LADDER[step][0], id = `${lv} ${view.w} ${view.h} ${res()} ${cap}`; if (id === drawn) return false; drawn = id; film.setLevel(lv); film.size(view.w, view.h, res(), cap); return true; };
  return {
    get view() { return view; }, get step() { return step; }, /** uEco: ch7al mn tfassel kan-khelliw f l-7araka (glsl.ts) */ get eco() { return still || !step ? 0 : step > 1 ? 1 : 0.3; }, res, look: (x: View) => { view = x; },
    /** usual / most: di99a l-3adiya w l-kamla; native: pixels d l-écran */
    size: (x: View, usual: number, most: number, native: number) => { view = x; base = usual; full = most; cap = native; return apply(); },
    rest: (on: boolean) => { still = on; return apply(); }, doze: () => { drawn = ""; film.doze(); }, quality: (n: number) => { step = clamp(Math.round(n), 0, LADDER.length - 1); return apply(); },
    /** Megapixels d daraja n (-1: l-kamla), b te9lhom */
    mega: (n: number) => { const k = n < 0 ? full : resOf(n); return (view.w * view.h * k * k * (n < 0 ? 1 : LADDER[n][2])) / 1e6; },
  };
};
