// "Governor" dyal l-frames l kol canvas WebGL: fps dyal l-écran (60 / 90 / 120 Hz) + résolution adaptative f j-jouj jihat.
//  - Kay-t3ellem l-intervalle dyal l-écran mn rAF (l-7add t-ta7tani) w kay-rendri kol frame 7ta maxFps
//    (f 144 Hz+ frame mn jouj). 9bel: plafond tabt (1/75 s wla 1/90 s) = 45 fps f 90 Hz w 60 f 120 Hz.
//  - Kol nos tanya: ila bzaf dyal frames dyal l-page t-ta2khrou -> n9es r-résolution (pixels = l-ghla f tilifoun);
//    ila kolchi mzyan 3 t-tawani -> zid. Ila z-ziyada fchlat, kay-tsenna ktar 9bel ma y-3awd (backoff).
//  - 9bel ma n-n9so: wach l-écran nnit li tte9al? iPhone f "Mode économie d'énergie" (w Safari mli y-skhen) kay-dir rAF = 30 fps
//    wakha l-GPU mrta7. Kan-khelliw ~10 frames bla rasm: ila l-iqa3 b9a bti2 -> l-écran 30 Hz, machi 7na (0 tan9iss).
//  - Akhir 7al (a9all résolution w mazal t9il): frame mn jouj (`allowHalf`), mn ba3d `onSlow` (hbet l-niveau, w f l-akher "lean" = 30 fps: lib/perf.ts).

import { isLean } from "@/lib/perf";

const STEP = 0.125;

// Intervalle dyal l-écran (s) li t3allemnah mrra wa7da: kay-t-partaga bin ga3 les canvas (background, misbaha, orb)
// -> canvas jdid ma kay-3awdch y-probi (9bel: 12 frame ~0.2s bla rendu = l-background "kay-ghber w y-rje3").
let sharedVsync = 0;
/** Probe mn berra l-boucle dyal r-rendu: 12 rAF khawyin (bla rasm) -> l-intervalle dyal l-écran */
let probing = false;
const probeDisplay = () => {
  if (probing || sharedVsync) return;
  probing = true;
  const d: number[] = [];
  let last = 0;
  const f = (now: number) => {
    if (last) { const r = (now - last) / 1000; if (r > 0.004 && r < 0.05) d.push(r); }
    last = now;
    if (d.length < 12) { requestAnimationFrame(f); return; }
    d.sort((a, b) => a - b);
    sharedVsync = d[2]; // 9rib mn l-a9all, bla outliers
    probing = false;
  };
  requestAnimationFrame(f);
};

export interface FrameGovernorOptions {
  maxFps: number;
  dprMax: number;
  dprMin: number;
  setDpr: (dpr: number) => void;
  allowHalf?: boolean;
  /** 7ta b a9all résolution (w frame mn jouj) l-page ta7t t7t ~38 fps */
  onSlow?: () => void;
  /** Résolution d l-bdya (tilifoun: mtwassta -> kat-tla3 ila l-GPU 9ad, bla lag f l-bdya) */
  start?: number;
  /** localStorage: kay-fekker r-résolution li stabilizat f had l-jihaz -> l-merra j-jaya kay-bda mn tma */
  memoKey?: string;
}

const readMemo = (k?: string) => {
  if (!k) return null;
  try { const v = Number(localStorage.getItem(k)); return v > 0 ? v : null; } catch { return null; }
};
const writeMemo = (k: string | undefined, v: number) => {
  if (!k) return;
  try { localStorage.setItem(k, String(v)); } catch { /* ignore */ }
};

export const createFrameGovernor = ({ maxFps, dprMax, dprMin, setDpr, allowHalf = true, onSlow, start, memoKey }: FrameGovernorOptions) => {
  const clampDpr = (v: number) => Math.min(dprMax, Math.max(dprMin, v));
  const memo = readMemo(memoKey);
  let dpr = clampDpr(memo ?? start ?? dprMax);
  // L-valeur d l-bdya mat-tsawich dprMax: n-tbeqouha (l-canvas kay-t-crea b dprMax)
  if (dpr !== dprMax) queueMicrotask(() => setDpr(dpr));
  let saved = memo ?? 0;
  let stableT = 0;
  // Bdya: ~10 s fin r-résolution kat-tla3 dghya (ila kolchi mzyan) -> l-jihaz l-9wi kay-wsel l-a9sa bla ma y-tsenna
  // Intervalle dyal l-écran: mn l-probe (12 rAF khawyin, kay-douz t7t s-splash) — ila l-GPU t9il mn l-frame l-loula,
  // l-intervalles dyal l-boucle kay-wliw 2x w ma kan-3erfouch 90 / 120 Hz. Kay-hbet dghya, w ma kay-tla3 (écran wlla
  // ghadi b chwiya) ghir mli n-9esna kolchi (a9all résolution + frame mn jouj).
  probeDisplay();
  let vsync = sharedVsync || 1 / 60;
  let synced = !!sharedVsync;
  let last = 0;
  let acc = 0;
  let half = 0;
  let avg = 1 / 60;
  let warm = 0, winT = 0, winN = 0, late = 0, okT = 0, cool = 0, backoff = 4;

  let bootT = 0;
  // Chouf l-iqa3 dyal l-écran bla rasm: ch7al b9a mn frame, l-intervalles, w imta n-9edrou n-3awdou
  let bare = 0, bareLog: number[] = [], bareAgain = 0;
  const apply = (v: number) => { dpr = v; stableT = 0; setDpr(v); };

  /** Kol rAF: kay-rejje3 dt (s) ila khass had l-frame t-t-rendra, wla 0 */
  const tick = (now: number) => {
    const raw = (now - last) / 1000;
    last = now;
    if (raw <= 0) return 0;
    if (!synced && sharedVsync) { synced = true; vsync = Math.min(vsync, sharedVsync); }
    if (bare > 0) {
      if (raw < 0.25) bareLog.push(raw);
      if (--bare > 0) return 0;
      bareLog.sort((a, b) => a - b);
      const beat = bareLog[bareLog.length >> 1] ?? vsync;
      if (beat > vsync * 1.45) { vsync = sharedVsync = beat; half = 0; } // l-écran bti2: hada houwa l-iqa3 jdid
      winT = 0; winN = 0; late = 0; acc = 0;
      return 0;
    }
    bareAgain -= raw;
    // Ch7al mn vsync bin jouj rendus: 1 f 60 / 90 / 120 Hz (Max), 2 f 144 Hz+, 2-4 f Équilibré (30 fps)
    const base = Math.max(1, Math.ceil(1 / (vsync * (isLean() ? Math.min(30, maxFps) : maxFps)) - 0.15));
    // "Frame mn jouj" ghir f 60-120 Hz: f 144 Hz+ (wla 30 fps) deja kan-rendriw frame mn jouj
    const canHalf = allowHalf && base === 1;
    if (raw > 0.004 && raw < 0.05) {
      if (raw < vsync) vsync += (raw - vsync) * 0.25;
      else if (dpr <= dprMin + 1e-3 && (half || !canHalf)) vsync += (raw - vsync) * 0.01;
    }
    const div = base * (half + 1);
    acc += Math.min(raw, 0.05);
    let dt = 0;
    if (acc >= vsync * (div - 0.5)) { dt = acc; acc = 0; }

    if (raw > 0.25) return dt; // onglet / pause: machi mi9yas
    avg += (Math.min(raw, 0.1) - avg) * 0.08;
    if ((warm += raw) < 1) return dt; // démarrage (shaders, layout)
    winT += raw;
    winN++;
    cool -= raw;
    if (raw > vsync * 1.45) late++;
    if (winT < 0.5) return dt;
    const ratio = late / winN;
    bootT += winT;
    stableT += winT;
    winT = 0; winN = 0; late = 0;
    // R-résolution tabta 4 s -> n-sejjlouha (l-bdya j-jaya mn hna)
    if (stableT >= 4 && Math.abs(saved - dpr) > 1e-3) { saved = dpr; writeMemo(memoKey, dpr); }
    const boot = bootT < 10;
    if (ratio > 0.25 && bareAgain <= 0) { bare = 10; bareLog = []; bareAgain = 12; return dt; }
    if (ratio > 0.25) {
      okT = 0;
      cool = backoff;
      backoff = Math.min(60, backoff * 2);
      if (dpr > dprMin + 1e-3) apply(Math.max(dprMin, dpr - (ratio > 0.5 ? 2 : 1) * STEP));
      else if (canHalf && !half) half = 1;
      else if (avg > 1 / 38) onSlow?.();
    } else if (ratio < 0.05) {
      okT += 0.5;
      if (okT >= 20) backoff = 4;
      if (okT >= (boot ? 1 : 3) && cool <= 0 && (half || dpr < dprMax - 1e-3)) {
        if (half) half = 0;
        else apply(Math.min(dprMax, dpr + STEP));
        okT = 0;
        cool = boot ? 0.5 : 1;
      }
    } else okT = 0;
    return dt;
  };

  /** Mli l-boucle kat-bda / kat-rje3 (onglet, overlay...): bla dt kbir w bla mi9yas dyal l-démarrage */
  const reset = (now = performance.now()) => { last = now; acc = 0; bare = 0; warm = 0; winT = 0; winN = 0; late = 0; };

  return { tick, reset, get dpr() { return dpr; } };
};
