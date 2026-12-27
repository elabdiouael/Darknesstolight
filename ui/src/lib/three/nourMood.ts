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
let holds = 0;
export const isNourHeld = () => holds > 0;
export const holdNour = () => {
  holds++;
  if (holds === 1) subs.forEach((f) => f());
  let done = false;
  return () => {
    if (done) return;
    done = true;
    holds--;
    if (holds === 0) subs.forEach((f) => f());
  };
};

// "Warp": daf3a dyal sor3a f l-background mli kat-tbeddel l-page (template.tsx kay-3iyet liha)
let warp = 0;
export const triggerWarp = (power = 1) => { warp = Math.max(warp, power); };
// "Strike": mouja d d-dow mn no9ta f l-écran (px), mn chi 3onsor d l-page (najma d GoldThread)
let hit: { x: number; y: number } | null = null;
export const strikeNour = (x: number, y: number) => { hit = { x, y }; };
export const consumeStrike = () => { const h = hit; hit = null; return h; };
/** L-background kay-khod l-daf3a merra we7da */
export const consumeWarp = () => { const w = warp; warp = 0; return w; };
