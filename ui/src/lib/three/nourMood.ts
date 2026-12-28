// "Mood" dyal l-background 3D. L-background kay-b9a 7ay bin les pages (mount wa7ed f Providers),
// w kol page kat-goul lih ghir chno bghat: calm (lecture) / still (wqef ga3: 0 GPU).
export interface NourMoodState { calm: boolean; still?: boolean }

let mood: NourMoodState = { calm: false, still: false };
const subs = new Set<() => void>();

export const getNourMood = () => mood;
export const setNourMood = (m: NourMoodState) => {
  const changed = !!m.still !== !!mood.still;
  mood = m;
  // Ghir "still" kay-7taj y-réveilli l-boucle (calm kay-t9ra f kol frame)
  if (changed) subs.forEach((f) => f());
};
/** L-background kay-tsenna tbeddil dyal "still" (wla "hold") bach y-wqef / y-3awd l-boucle */
export const onNourStill = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

// "Hold": chi overlay opaque (splash, mode focus 3D...) ghatti l-background kaml -> l-boucle WebGL kat-wqef
// (f tilifoun: jouj canvas 3D f nefs l-wa9t = l-fps kay-ti7 l n-ness). Compteur: kol hold 3endo release dyalo.
let holds = 0, covers = 0;
export const isNourHeld = () => holds > 0;
/** L-background ma kay-ban ga3 (page d l-9raya, mode focus): l-canvas dyalo kay-9der y-rejje3 l-mémoire */
export const isNourCovered = () => covers > 0 || !!mood.still;
/** `cover`: l-overlay ghatti l-écran kaml b sa7 (bla chfafiya) */
export const holdNour = (cover = false) => {
  holds++; if (cover) covers++;
  if (holds === 1 || cover) subs.forEach((f) => f());
  let done = false;
  return () => {
    if (done) return;
    done = true;
    holds--; if (cover) covers--;
    if (holds === 0 || cover) subs.forEach((f) => f());
  };
};

// "Warp": daf3a dyal sor3a f l-background mli kat-tbeddel l-page (template.tsx kay-3iyet liha)
let warp = 0;
export const triggerWarp = (power = 1) => { warp = Math.max(warp, power); };
/** L-background kay-khod l-daf3a merra we7da */
export const consumeWarp = () => { const w = warp; warp = 0; return w; };

// Tsswira dyal l-background li mrsoum daba (l-canvas nnit): l-lou7at li bghaw y-werriwh kay-nsekhouh, bla WebGL jdid
let wall: HTMLCanvasElement | null = null;
export const setNourWall = (c: HTMLCanvasElement | null) => { wall = c; };
/** Kay-nsekh west l-background f `to` (pixel b pixel). `false`: ma kayn walo (page d l-9raya, "Léger") */
export const copyNourWall = (to: HTMLCanvasElement): boolean => {
  const k = wall ? wall.width / Math.max(1, wall.clientWidth) : 0, w = Math.round(to.clientWidth * k), h = Math.round(to.clientHeight * k);
  if (!wall || wall.width < 2 || !w || !h) return false;
  to.width = w; to.height = h;
  to.getContext("2d")?.drawImage(wall, Math.max(0, (wall.width - w) / 2), Math.max(0, wall.height * 0.3 - h / 2), w, h, 0, 0, w, h);
  return true;
};

/** Alwan l-lamsa: khfaf, w kolhom kay-jiw m3a l-khder w d-dhab. S-sma jouj merrat -> kat-ban ktar. */
export type Rgb = readonly [number, number, number];
const HUES: Rgb[] = [
  [0.34, 0.72, 1.0], /* sma */ [0.24, 0.84, 0.92], /* fayrouz */ [0.66, 0.55, 1.0], /* lilas */ [1.0, 0.50, 0.62], /* werdi */
  [0.50, 0.80, 1.0], /* telj */ [1.0, 0.62, 0.34], /* mechmach */ [1.0, 0.80, 0.38], /* 3assal */
];
/** Kan-khelltou l-werqa w kan-jebdo wa7da wa7da: 3achwa2i, walakin 3emmer nefs l-lon jouj merrat mtab3in */
export const dealHues = () => {
  let bag: Rgb[] = [], last: Rgb | null = null;
  return (): Rgb => {
    if (!bag.length) { bag = [...HUES]; for (let i = bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[bag.length - 1] === last) bag.reverse(); }
    return (last = bag.pop()!);
  };
};

/** Chebka d l-7it: west n-najma li 9riba l (x, y) f l-écran (px), kobr l-khana, w lon akher lamsa. `null`: l-7it ma kay-ban-ch */
export interface NourGrid { tile: number; x: number; y: number; hue: Rgb }
let grid: ((x: number, y: number) => NourGrid | null) | null = null;
export const setNourGrid = (f: typeof grid) => { grid = f; };
export const nourGridAt = (x: number, y: number) => grid?.(x, y) ?? null;
