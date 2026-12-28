// "Governor" dyal l-frames l kol canvas WebGL: fps dyal l-écran (60 / 90 / 120 Hz) + résolution adaptative f j-jouj jihat.
//  - Kay-t3ellem l-intervalle dyal l-écran mn rAF (l-7add t-ta7tani) w kay-rendri kol frame 7ta maxFps
//    (f 144 Hz+ frame mn jouj). 9bel: plafond tabt (1/75 s wla 1/90 s) = 45 fps f 90 Hz w 60 f 120 Hz.
//  - Kol nos tanya: ila bzaf dyal frames dyal l-page t-ta2khrou -> n9es r-résolution (pixels = l-ghla f tilifoun);
//    ila kolchi mzyan 3 t-tawani -> zid. Ila z-ziyada fchlat, kay-tsenna ktar 9bel ma y-3awd (backoff).
//  - 9bel ma n-n9so: wach l-écran nnit li tte9al? iPhone f "Mode économie d'énergie" (w Safari mli y-skhen) kay-dir rAF = 30 fps
//    wakha l-GPU mrta7. Kan-khelliw ~10 frames bla rasm: ila l-iqa3 b9a bti2 -> l-écran 30 Hz, machi 7na (0 tan9iss).
//  - Jouj résolutions: "f l-7araka" (m-7kouma b l-fps) w "hani" (`rest`): mli l-mechhed ma kay-t7errekch, l-canvas kay-tle3 l r-résolution
//    l-kamla dyal l-écran w ma kat-hbet-ch. Jihaz d3if: kay-rsem 9ell (30 -> 12 fps, mn ba3d tswira wa7da), machi mghebbech; mli
//    y-t7errek kay-rje3 khfif nichan.
//  - Akhir 7al (a9all résolution w mazal t9il): frame mn jouj (`allowHalf`), mn ba3d `onSlow` (hbet l-niveau, w f l-akher "lean" = 30 fps: lib/perf.ts).

import { thrift } from "@/lib/lifeline";
import { isLean } from "@/lib/perf";

/** L-khotwa: sghira t7t 1.25 (w l "quality" 0..1 dyal denya), kbira l-fo9 bach l-jihaz d-d3if y-rta7 dghya */
const stepOf = (v: number) => (v > 2.01 ? 0.5 : v > 1.26 ? 0.25 : 0.125);
const REST = 1 / 30, SLOWEST = 1 / 12, FROZEN = 1e6;

/** R-résolution l-kamla dyal l-écran (7ta 3x) f 7doud `budget` pixels (mémoire). `over`: écran 1x -> kan-rsmo ktar mn l-écran (7wafi mqadyin). */
export const fullDpr = (w: number, h: number, budget: number, over = 0) => {
  const native = window.devicePixelRatio || 1;
  return Math.max(Math.min(1, native), Math.min(Math.max(native, over), 3, Math.sqrt((budget * thrift()) / Math.max(1, w * h))));
};

// Chi mechhed l9a l-GPU t9il -> l-mechahid li mazal jayin kay-bdaw khfaf (w kay-tel3ou ila 9dro), bla ma y-3awdou nefs t-ta9la
let weak = false;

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
  /** A9all résolution mli l-mechhed hani (kat-tla3 mn hna 7ta l dprMax, 3emmerha ma kat-hbet) */
  sharpFrom?: number;
  /** localStorage: kay-fekker r-résolution li stabilizat f had l-jihaz -> l-merra j-jaya kay-bda mn tma */
  memoKey?: string;
}

// ":4k" = l-7doud jdad (l-9yas l-9dim kan m-7boush t7t 2x)
interface Memo { quick: number; fine: number; pause: number }
const readMemo = (k?: string): Memo | null => {
  if (!k) return null;
  try { const [quick, fine, pause] = (localStorage.getItem(`${k}:4k`) ?? "").split(";").map(Number); return quick > 0 ? { quick, fine: fine > 0 ? fine : 9, pause: pause > 0 ? pause : REST } : null; } catch { return null; }
};
const writeMemo = (k: string | undefined, m: Memo) => {
  if (!k) return;
  try { localStorage.setItem(`${k}:4k`, [m.quick, m.fine, m.pause].map((v) => +v.toFixed(3)).join(";")); } catch { /* ignore */ }
};

export const createFrameGovernor = ({ maxFps, dprMax, dprMin, setDpr, allowHalf = true, onSlow, start, memoKey, sharpFrom = 2 }: FrameGovernorOptions) => {
  const clampDpr = (v: number) => Math.min(dprMax, Math.max(dprMin, v));
  const memo = readMemo(memoKey);
  if (weak && dprMax > 1.01) start = Math.min(start ?? dprMax, 1);
  let dpr = clampDpr(memo?.quick ?? start ?? dprMax);
  /** Li 3la l-canvas daba (dpr f l-7araka, `fine` mli hani) */
  let shown = dpr;
  // L-valeur d l-bdya mat-tsawich dprMax: n-tbeqouha (l-canvas kay-t-crea b dprMax)
  if (dpr !== dprMax) queueMicrotask(() => setDpr(dpr));
  let saved = memo?.quick ?? 0;
  // Hani: résolution kamla + l-iqa3 li kay-t7emmel l-GPU
  let calm = false, calmAt = 0, fine = clampDpr(Math.max(memo?.fine ?? 0, sharpFrom, (start ?? dprMax) * 1.34)), tries = 0, bad = 0, pause = Math.min(SLOWEST, Math.max(REST, memo?.pause ?? REST)), sharp = false, restT = 0, restLost = 0, restOk = 0, restCool = 8, mute = false, peak = 0, long = 0;
  const remember = () => { saved = dpr; writeMemo(memoKey, { quick: dpr, fine, pause: Math.min(pause, SLOWEST) }); };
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

  let bootT = 0, ceiling = 9;
  // Chouf l-iqa3 dyal l-écran bla rasm: ch7al b9a mn frame, l-intervalles, w imta n-9edrou n-3awdou
  let bare = 0, bareLog: number[] = [], bareAgain = 0;
  const show = (v: number) => { if (Math.abs(v - shown) > 1e-3) { shown = v; setDpr(v); } };
  const apply = (v: number) => { dpr = v; stableT = 0; show(v); };

  /** L-mechhed hani: r-résolution l-kamla, w MA KAT-HBET-CH 9eddam l-user (sora na9iya li kat-t-ghebbech bo7dha = bug).
      Jihaz t9il: n-n9so ghir l-iqa3 (30 -> 12 fps), w ila mazal l-page kat-t3ettel: tswira wa7da na9iya 7ta l l-7araka j-jaya. */
  const resting = (raw: number) => {
    if (mute) { restT = -0.35; restLost = peak = 0; return; } // scroll: l-page hiya li t9ila, machi 7na
    if (!sharp) { sharp = true; restT = -0.2; restLost = restOk = peak = 0; if (tries > 2) pause = FROZEN; else if (pause === FROZEN) pause = SLOWEST; show(fine); return; }
    restT += raw; peak = Math.max(peak, raw);
    if (restT <= 0) { if (raw < 0.12) peak = 0; return; } // realloc + shaders: machi mi9yas
    restLost += Math.max(0, raw - vsync * 1.3);
    const lost = restLost / restT, stuck = peak > 0.08;
    if (restT < 0.7 && !stuck) return;
    const cost = peak; restOk = lost < 0.06 ? restOk + restT : 0; restT = -0.1; restLost = peak = 0;
    if (pause === FROZEN) return;
    if (stuck || lost > 0.12) {
      weak ||= stuck; bad = stuck ? bad + 1 : bad;
      // Frame wa7da t9ila = sodfa (chi 7aja okhra f l-page); jouj = l-GPU
      if (pause >= SLOWEST - 1e-4 && (!stuck || bad > 1)) { pause = FROZEN; tries++; }
      else pause = Math.min(SLOWEST, pause * (stuck ? 3 : 1.5));
      if (stuck) dpr = Math.max(dprMin, Math.min(dpr, fine * Math.max(0.3, Math.sqrt(0.02 / cost)))); // l-7araka j-jaya kat-bda khfifa
      restCool = Math.min(120, restCool * 2); cool = Math.max(cool, 3); remember();
    } else if (restOk > (fine < dprMax - 1e-3 ? 0.6 : restCool)) {
      restOk = bad = 0;
      if (pause > REST + 1e-4) pause = Math.max(REST, pause / 1.5);
      else if (fine < dprMax - 1e-3) { fine = Math.min(dprMax, fine + stepOf(fine + 0.02)); show(fine); }
      // Résolution kamla b 30 fps w 0 ta2khir -> l-7araka t9der tele3 7ta hiya
      else if (dpr < fine - 1e-3 && cool <= 0) dpr = Math.min(fine, dpr + stepOf(dpr + 0.02));
      else return;
      remember();
    }
  };

  /** Kol rAF: kay-rejje3 dt (s) ila khass had l-frame t-t-rendra, wla 0 */
  const core = (now: number) => {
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

    // Frame wa7da twila = onglet / pause: machi mi9yas. Joj mtabe3in = l-jihaz t9il bezzaf.
    long = raw > 0.25 ? long + 1 : 0;
    if (long === 1 || raw > 3) return dt;
    if (calm && now - calmAt > 280) { resting(raw); return dt; }
    avg += (Math.min(raw, 0.1) - avg) * 0.08;
    if ((warm += raw) < 1) return dt; // démarrage (shaders, layout)
    winT += raw;
    winN++;
    cool -= raw;
    if (raw > vsync * 1.45) late++;
    if (winT < 0.5) return dt;
    const ratio = late / winN, beat = winT / winN;
    bootT += winT;
    stableT += winT;
    winT = 0; winN = 0; late = 0;
    // R-résolution tabta 4 s -> n-sejjlouha (l-bdya j-jaya mn hna)
    if (stableT >= 4 && Math.abs(saved - dpr) > 1e-3) remember();
    const boot = bootT < 10;
    if (ratio > 0.25 && bareAgain <= 0) { bare = 10; bareLog = []; bareAgain = 12; return dt; }
    if (ratio > 0.25) {
      okT = 0;
      cool = backoff;
      backoff = Math.min(60, backoff * 2);
      // T9il bezzaf: n-n9zou nichan l r-résolution l-monasiba (l-ghla = pixels = dpr²), machi khotwa khotwa
      if (dprMax > 1.01 && dpr <= Math.max(1, dprMin) + 1e-3) weak = true;
      const jump = dprMax > 1.01 && ratio > 0.5 ? dpr * Math.max(0.55, Math.sqrt((vsync * 1.25) / beat)) : 9;
      if (dpr > dprMin + 1e-3) apply(Math.max(dprMin, Math.min(jump, dpr - (ratio > 0.5 ? 2 : 1) * stepOf(dpr))));
      else if (canHalf && !half) half = 1;
      else if (avg > 1 / 38) onSlow?.();
    } else if (ratio < 0.05) {
      okT += 0.5;
      if (okT >= 20) backoff = 4;
      if (okT >= (boot ? 1 : 3) && cool <= 0 && (half || dpr < Math.min(dprMax, ceiling) - 1e-3)) {
        if (half) half = 0;
        else apply(Math.min(dprMax, ceiling, dpr + stepOf(dpr + 0.02)));
        okT = 0;
        cool = boot ? 0.5 : 1;
      }
    } else okT = 0;
    return dt;
  };

  /** R-résolution tbeddlat = canvas khawi -> had l-frame khass y-t-rsem (dt machi 0) */
  const tick = (now: number) => {
    const was = shown, dt = core(now);
    if (dt || was === shown) return dt;
    const d = Math.max(acc, 0.001); acc = 0; return d;
  };

  /** Kol frame: wach l-mechhed hani (bla lams, bla 7araka)? `quiet`: l-page kat-scrolli -> n-khelliw kolchi kima houwa, bla 9yas */
  const rest = (on: boolean, now = performance.now(), quiet = false) => {
    mute = quiet;
    if (on === calm) return;
    calm = on; calmAt = now;
    if (!on && sharp) { sharp = false; winT = 0; winN = 0; late = 0; okT = 0; show(dpr); }
  };

  /** Mli l-boucle kat-bda / kat-rje3 (onglet, overlay...): bla dt kbir w bla mi9yas dyal l-démarrage */
  const reset = (now = performance.now()) => {
    if (weak && !memo && !bootT && dprMax > 1.01 && dpr > 1) { dpr = Math.max(dprMin, 1); show(dpr); } last = now; acc = 0; bare = 0; warm = 0; winT = 0; winN = 0; late = 0; long = 0; restT = -0.35; restLost = peak = 0; };

  return { tick, reset, rest, /** L-7araka daba ghir f terf d l-écran: ma kat-goul walo 3la l-écran kaml -> ma n-tel3ou-ch fo9 `v` */ limit: (v: number) => { ceiling = v; }, /** Li 3la l-canvas daba */ get dpr() { return shown; }, /** Ch7al bin jouj rsoum mli hani (s) */ get pause() { return pause; }, /** R-résolution d l-7araka, w dyal r-ra7a */ get quick() { return dpr; }, get fine() { return fine; }, /** L-GPU y-9der y-3awed y-rsem l-mechhed b r-résolution d l-écran f kol frame. La: f s-scroll kan-khelliw s-sora n-na9iya kima hiya
      (0 rasm) w l-7araka kat-kemmel mor s-scroll -> r-résolution ma kat-hbet-ch 9eddam l-user. */ get able() { return dpr >= Math.min(window.devicePixelRatio || 1, dprMax) - 0.02; } };
};
