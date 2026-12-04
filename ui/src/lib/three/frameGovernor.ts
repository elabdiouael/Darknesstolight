// "Governor" dyal l-frames l kol canvas WebGL: fps dyal l-écran (60 / 90 / 120 Hz) + résolution adaptative f j-jouj jihat.
//  - Kay-t3ellem l-intervalle dyal l-écran mn rAF (l-7add t-ta7tani) w kay-rendri kol frame 7ta maxFps
//    (f 144 Hz+ frame mn jouj). 9bel: plafond tabt (1/75 s wla 1/90 s) = 45 fps f 90 Hz w 60 f 120 Hz.
//  - Kol nos tanya: ila bzaf dyal frames dyal l-page t-ta2khrou -> n9es r-résolution (pixels = l-ghla f tilifoun);
//    ila kolchi mzyan 3 t-tawani -> zid. Ila z-ziyada fchlat, kay-tsenna ktar 9bel ma y-3awd (backoff).
//  - Akhir 7al (a9all résolution w mazal t9il): frame mn jouj (`allowHalf`), mn ba3d `onSlow` (ex: hbet l-niveau).

const STEP = 0.125;

export interface FrameGovernorOptions {
  maxFps: number;
  dprMax: number;
  dprMin: number;
  setDpr: (dpr: number) => void;
  allowHalf?: boolean;
  /** 7ta b a9all résolution (w frame mn jouj) l-page ta7t t7t ~38 fps */
  onSlow?: () => void;
}

export const createFrameGovernor = ({ maxFps, dprMax, dprMin, setDpr, allowHalf = true, onSlow }: FrameGovernorOptions) => {
  let dpr = dprMax;
  // Intervalle dyal l-écran: kay-t3ellem mn ~12 frames bla rendu f l-bdya (ila l-GPU t9il mn l-frame l-loula, l-intervalles
  // kay-wliw 2x w ma kan-3erfouch 90 / 120 Hz). Kay-hbet dghya, w ma kay-tla3 (écran wlla ghadi b chwiya) ghir mli
  // n-9esna kolchi (a9all résolution + frame mn jouj) -> ma kan-tkhaybouch "l-écran 45 Hz" mli l-GPU howa li t9il.
  let vsync = 1 / 60;
  let probe = 12;
  let last = 0;
  let acc = 0;
  let half = 0;
  let avg = 1 / 60;
  let warm = 0, winT = 0, winN = 0, late = 0, okT = 0, cool = 0, backoff = 4;

  const apply = (v: number) => { dpr = v; setDpr(v); };

  /** Kol rAF: kay-rejje3 dt (s) ila khass had l-frame t-t-rendra, wla 0 */
  const tick = (now: number) => {
    const raw = (now - last) / 1000;
    last = now;
    if (raw <= 0) return 0;
    // Ch7al mn vsync bin jouj rendus: 1 f 60 / 90 / 120 Hz (Max), 2 f 144 Hz+, 2-4 f Équilibré (30 fps)
    const base = Math.max(1, Math.ceil(1 / (vsync * maxFps) - 0.15));
    // "Frame mn jouj" ghir f 60-120 Hz: f 144 Hz+ (wla 30 fps) deja kan-rendriw frame mn jouj
    const canHalf = allowHalf && base === 1;
    if (raw > 0.004 && raw < 0.05) {
      if (raw < vsync) vsync += (raw - vsync) * 0.25;
      else if (dpr <= dprMin + 1e-3 && (half || !canHalf)) vsync += (raw - vsync) * 0.01;
    }
    if (probe > 0) { probe--; return 0; }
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
    winT = 0; winN = 0; late = 0;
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
      if (okT >= 3 && cool <= 0 && (half || dpr < dprMax - 1e-3)) {
        if (half) half = 0;
        else apply(Math.min(dprMax, dpr + STEP));
        okT = 0;
        cool = 1;
      }
    } else okT = 0;
    return dt;
  };

  /** Mli l-boucle kat-bda / kat-rje3 (onglet, overlay...): bla dt kbir w bla mi9yas dyal l-démarrage */
  const reset = (now = performance.now()) => { last = now; acc = 0; warm = 0; winT = 0; winN = 0; late = 0; };

  return { tick, reset, get dpr() { return dpr; } };
};
