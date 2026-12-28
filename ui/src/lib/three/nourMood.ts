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
