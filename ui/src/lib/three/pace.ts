// "Iqa3": pixels w frames d kol canvas WebGL d l-app. L-9a3ida (28 Dec, 2 Jan): s-sora DIMA b r-résolution dyal l-écran, w kol frame li kay-3ti l-écran.
//  - Pixels: `fullDpr` merra wa7da, mn awwel frame. F l-7araka w f s-scroll nefs-ha: 3emmer s-sor3a ma kat-n9es pixel.
//  - Frames: 60 / 90 / 120, li 3end l-écran. Ila l-GPU ma l7e9ch, L-7ARAKA hiya li kat-tkhfef: frame mn jouj, mn tlata...
//    L-background houwa l-lewwel li kay-3ti (rank 0), mn b3d les cartes (1), w l-9et3a d l-page hiya l-lekhra (2).
//  - L-7okm b l-we9t li kat-akhod tsswira b sa7 f l-GPU (fence), w b l-frames li tle3o m3ettlin. Machi b "tilifoun wla PC".
//  - Kol tenqissa kan-t2ekkdo wach 3awnat: ila la, l-mouchkil f l-page machi f l-3D, w kan-rje3o kima konna.
//  - iPhone f "Mode économie d'énergie": iOS kay-chedd l-navigateur f 30 fps. Kan-3erfouh (`low`), ma kan-n9so walo, w l-menu kay-gouleha.
// Denya (Salat, Nawafil) 3endha l-boucle dyalha (denya/mount.ts, nefs l-9a3ida) w kat-goul hna ghir ch7al resmat w ch7al khdat (`note`).
import { thrift } from "@/lib/lifeline";
import { isSaver, reportSlowFrames } from "@/lib/perf";

/** R-résolution dyal l-écran, f 7doud `budget` pixels (mémoire: 3d-budget.md). `over`: écran 1x -> kan-rsmo ktar mn l-écran (7wafi mqadyin) */
export const fullDpr = (w: number, h: number, budget: number, over = 0) => {
  const native = window.devicePixelRatio || 1;
  return Math.max(Math.min(1, native), Math.min(Math.max(native, over), 3.5, Math.sqrt((budget * thrift()) / Math.max(1, w * h))));
};

/** 0 = background, 1 = cartes, 2 = l-9et3a d l-page */
export type Rank = 0 | 1 | 2;
interface Scene { name: string; rank: Rank; most: number; div: number; skip: number; dpr: number; cost: number; log: number[]; n: number; drew: number; slots: number; fps: number; at: number }

const scenes = new Set<Scene>();
/** `press`: 0 = kolchi b kol frame. > 0 = l-GPU ma l7e9ch, n-9esmo l-we9t b `plan` */
const C = { now: 0, vsync: 1 / 60, known: false, press: 0, wait: 6, calm: 0, cool: 0, was: null as null | { lost: number; press: number }, t: 0, n: 0, lost: 0, fast: 0, bare: 0, bareAgain: 0, page: 60, stuck: 0, late: 0, beat: 0, next: 1, slow: 0 };
const bareLog: number[] = [];

// L-iqa3 dyal l-écran: 12 rAF khawyin 9bel ay rasm (t7t l-loader)
let probing = false;
const probe = () => {
  if (probing || C.known) return; probing = true; const d: number[] = []; let last = 0;
  const f = (now: number) => { if (last) { const r = (now - last) / 1000; if (r > 0.004 && r < 0.05) d.push(r); } last = now; if (d.length < 12) { requestAnimationFrame(f); return; } d.sort((a, b) => a - b); C.vsync = Math.min(d[2], 1 / 29); C.known = true; probing = false; };
  requestAnimationFrame(f);
};

const MEMO = "ltd.pace";
type Memo = { press: number; ms: Record<string, number> };
let memo: Memo | null = null;
const recall = (): Memo => { if (memo) return memo; try { const m = JSON.parse(localStorage.getItem(MEMO) ?? "null") as Memo | null; memo = m && m.ms ? m : { press: 0, ms: {} }; } catch { memo = { press: 0, ms: {} }; } C.press = memo.press > 0 ? Math.min(memo.press, 4) : 0; return memo; };
const keep = () => { const m = recall(); m.press = +C.press.toFixed(2); scenes.forEach((s) => { if (s.cost) m.ms[s.name] = +s.cost.toFixed(1); }); try { localStorage.setItem(MEMO, JSON.stringify(m)); } catch { /* bla stockage */ } };

/** Ch7al mn frame bin jouj rsoum l kol wa7ed: l-9et3a d l-page kat-khtar l-lewla, l-background kay-akhod li b9a */
const plan = (press: number) => {
  const on = [...scenes].filter((s) => s.drew || s.at > C.now - 700).sort((a, b) => b.rank - a.rank || b.cost - a.cost), out = new Map<Scene, number>();
  if (press <= 0) { on.forEach((s) => out.set(s, 1)); return out; }
  let room = (C.vsync * 850) / press;
  on.forEach((s, i) => { const c = s.cost || 3, later = on.slice(i + 1).reduce((a, x) => a + (x.cost || 3) / x.most, 0), free = room - later, d = free > 0 ? Math.min(s.most, Math.max(1, Math.ceil(c / free - 0.02))) : s.most; out.set(s, d); room -= c / d; });
  return out;
};
const share = (press: number) => { C.press = press; plan(press).forEach((d, s) => { s.div = d; }); };
/** Ch7al mn l-we9t d l-frame khda l-GPU (1 = kolchi). T7t 0.6: l-lag mn l-page (dekhla, réseau, React), machi mn l-3D */
const load = () => { let sum = 0; scenes.forEach((s) => { if (s.drew) sum += s.cost ? s.cost / s.div : 99; }); return sum / (C.vsync * 1000); };
const worst = () => { let top = true; scenes.forEach((s) => { if (s.drew && s.div < s.most) top = false; }); return top; };

/** Kol nos tanya: wach l-frames kay-ji-w f we9t-hom? */
const judge = () => {
  const T = C.t, lost = C.lost / T; C.page += (C.n / T - C.page) * 0.4;
  scenes.forEach((s) => { if (s.slots) { if (s.drew) s.fps = s.fps ? s.fps + (s.drew / T - s.fps) * 0.4 : s.drew / T; if (s.drew) s.at = C.now; } });
  const on = [...scenes].some((s) => s.drew);
  if (C.was) { // l-khotwa li derna: 3awnat?
    const w = C.was; C.was = null;
    if (lost > w.lost * 0.8 && lost > 0.1) { C.next = Math.min(20, C.press * 1.3); share(w.press); C.stuck++; C.cool = Math.min(60, 8 * C.stuck); keep(); }
    else { C.stuck = 0; C.next = 1; keep(); }
  } else if (on && (lost > 0.12 || (lost > 0.04 && load() > 0.95))) {
    C.calm = 0; C.late++;
    if (load() < 0.6 && C.late < 6) { /* dekhla d page: kat-douz bo7edha. 3 twani mtab3in = chi 7aja khra, n-jerrbo */ }
    else if (lost > 0.3 && C.bareAgain <= 0) { C.bare = 9; bareLog.length = 0; C.bareAgain = 15; }
    else if (C.cool <= 0) {
      let p = Math.max(1, C.press, C.next); const same = () => { let eq = true; plan(p).forEach((d, s) => { if (d !== s.div) eq = false; }); return eq; };
      while (same() && p < 40) p *= 1.25;
      if (!same()) { C.was = { lost, press: C.press }; share(p); C.wait = Math.min(90, C.wait * 2); }
      else if (worst()) reportSlowFrames();
    }
  } else if (C.press > 0 && lost < 0.04) { // rta7: n-jerrbo n-zido
    C.calm += T;
    if (C.calm > C.wait) { C.calm = 0; const p = C.press / 1.5; share(p < 1 ? 0 : p); C.wait = Math.max(6, C.wait / 1.6); keep(); }
  } else if (lost >= 0.04) C.calm = 0;
  if (lost <= 0.12) C.late = 0;
  scenes.forEach((s) => { s.drew = s.slots = 0; });
  C.t = C.n = C.lost = 0;
};

/** Merra f kol frame d l-écran, ch7al ma kano d les canvas */
const beat = (now: number) => {
  if (now === C.now) return; const raw = (now - C.now) / 1000; C.now = now; C.beat++;
  if (raw <= 0 || raw > 0.3) { C.t = C.n = C.lost = 0; C.was = null; scenes.forEach((s) => { s.drew = s.slots = 0; }); return; } // onglet / pause: machi mi9yas
  C.cool -= raw; C.bareAgain -= raw;
  // L-écran wella sra3 (120 Hz, wla sala l-mode économie)
  if (raw > 0.004 && raw < C.vsync * 0.8) { if (++C.fast > 5) { C.vsync += (raw - C.vsync) * 0.5; C.fast = 3; } } else if (raw < C.vsync * 1.2) C.fast = 0;
  if (C.bare > 0) { // bla rasm: ila b9a bti2, hada l-écran nnit
    bareLog.push(raw);
    if (--C.bare === 0) { bareLog.shift(); bareLog.sort((a, b) => a - b); const m = bareLog[bareLog.length >> 1]; if (m > C.vsync * 1.45) { C.vsync = Math.min(m, 1 / 29); share(0); } C.t = C.n = C.lost = 0; }
    return;
  }
  C.slow = C.vsync > 0.029 ? C.slow + raw : 0;
  C.t += raw; C.n++; if (raw > C.vsync * 1.45) C.lost += raw - C.vsync;
  if (C.t >= 0.5) judge();
};

export interface Pace {
  /** F kol rAF: dt (s) ila had l-frame dyalna, wla 0 */
  tick: (now: number) => number;
  /** R-rasm nnit. Mrra mn ch7al kan-7esbo ch7al khda f l-GPU */
  draw: (f: () => void) => void;
  /** L-boucle bdat wla rej3at */
  reset: () => void;
  /** Kol frame dyal l-écran. La: f s-scroll s-sora n-na9iya kat-b9a wa9fa, w l-7araka kat-kemmel mor-h */
  readonly able: boolean;
  /** 9et3a b l-boucle dyalha: resmat daba, w ch7al khdat (ms, 0 = ma 3refna-ch) */
  note: (ms: number) => void;
  /** Kan-t2ekkdo mn l-iqa3 d l-écran: 7tta 7ed ma y-rsem had l-frame */
  readonly hush: boolean;
  /** R-résolution li 3la l-canvas (ghir bach l-menu y-goulha) */
  size: (dpr: number) => void;
  end: () => void;
}

/** Ch7al khda kol wa7ed f l-GPU: fence mor kol rasma. L-GPU kay-khdem b t-tertib -> l-we9t dyal had l-9et3a = mn fin salat li 9bel-ha */
const fences: { g: WebGL2RenderingContext; sync: WebGLSync; t0: number; s: Scene }[] = [];
let doneAt = 0, polling = false;
const poll = () => {
  const now = performance.now();
  while (fences.length) {
    const q = fences[0], lost = q.g.isContextLost(), ok = !lost && q.g.getSyncParameter(q.sync, q.g.SYNC_STATUS) === q.g.SIGNALED;
    if (!ok && !lost && now - q.t0 < 400) break;
    fences.shift(); if (lost) continue; q.g.deleteSync(q.sync);
    if (ok && !document.hidden) { const l = q.s.log; l.push(now - Math.max(q.t0, doneAt)); if (l.length > 5) l.shift(); q.s.cost = [...l].sort((a, b) => a - b)[l.length >> 1]; }
    doneAt = now;
  }
  polling = fences.length > 0; if (polling) setTimeout(poll, 1);
};
const gauge = (s: Scene, g: WebGL2RenderingContext, f: () => void) => {
  const t0 = performance.now(); f(); const sync = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!sync) return; g.flush();
  fences.push({ g, sync, t0, s }); if (!polling) { polling = true; setTimeout(poll, 1); }
};

export const createPace = (o: { name: string; rank: Rank; gl: WebGLRenderingContext | WebGL2RenderingContext | null }): Pace => {
  probe(); const gl = o.gl && "fenceSync" in o.gl ? o.gl : null;
  const s: Scene = { name: o.name, rank: o.rank, most: o.rank === 0 ? 6 : o.rank === 1 ? 4 : 3, div: 1, skip: 0, dpr: 1, cost: recall().ms[o.name] ?? 0, log: [], n: 0, drew: 0, slots: 0, fps: 0, at: -1e9 };
  let last = 0, acc = 0;
  return {
    tick: (now) => {
      if (!scenes.has(s)) { scenes.add(s); if (C.press > 0) share(C.press); }
      beat(now); const raw = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; if (raw <= 0) return 0; acc += raw; s.slots++;
      if (C.bare > 0) return 0;
      const div = Math.max(s.div, isSaver() ? Math.round(1 / (30 * C.vsync)) : 1);
      if (++s.skip < div) return 0; s.skip = 0; const dt = Math.min(0.12, acc); acc = 0; return dt;
    },
    draw: (f) => { s.drew++; if (gl && fences.length < 6 && (s.n < 8 || C.beat % 15 === 0) && !fences.some((q) => q.s === s)) gauge(s, gl, f); else f(); s.n++; },
    reset: () => { last = 0; acc = 0; s.skip = s.div; },
    get able() { return s.div === 1; },
    note: (ms) => { s.drew++; if (ms > 0) s.cost = ms; },
    get hush() { return C.bare > 0; },
    size: (dpr) => { s.dpr = dpr; },
    end: () => { scenes.delete(s); },
  };
};

/** L-7a9i9a l l-menu (Quality.tsx): l-écran, l-page, w kol canvas 3D */
export interface PaceReport { hz: number; /** iOS chadd l-navigateur f 30 */ low: boolean; page: number; /** l-GPU ma l7e9ch */ eased: boolean; native: number; scenes: { name: string; fps: number; ms: number; dpr: number }[] }
export const paceReport = (): PaceReport => ({
  hz: Math.round(1 / C.vsync), low: C.slow > 3, page: Math.round(C.page), eased: C.press > 0, native: window.devicePixelRatio || 1,
  scenes: [...scenes].filter((s) => s.at > C.now - 60000).sort((a, b) => b.rank - a.rank).map((s) => ({ name: s.name, fps: Math.round(s.fps), ms: +s.cost.toFixed(1), dpr: +s.dpr.toFixed(2) })),
});
