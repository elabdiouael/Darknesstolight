"use client";
// "Passage": 7araka li kat-bda b AWEL scroll w kat-kemmel bo7dha 7tta l l-akhir (b l-we9t, machi b blasst s-scroll).
// L-page ma kat-t7errekch f had l-we9t -> 3emmer l-mechhed ma kay-b9a wa9ef f west. Joj blayss d r-ra7a: l-bdya (0) w n-nihaya (1).
//   - scroll l l-ta7t f l-bdya      -> kat-mchi 7tta 1, mn ba3d s-scroll 3adi
//   - scroll l l-fo9 f n-nihaya     -> kat-rje3 7tta 0
//   - scroll khor f west l-7araka   -> kat-zreb; scroll m3akes -> kat-rje3. L-user 3emmro ma kay-t7bess.
//   - lien / clavier End / scrollbar -> kan-khelliw l-page t-mchi, w l-mechhed kay-sali bo7do mli kay-khrej mn l-écran
export interface Passage { play: (dir: 1 | -1) => void; dispose: () => void }
interface Opts {
  /** Mouddat l-7araka (s) */ time: number;
  /** 0 -> 1: l-blassa f z-zman. `dir` 0 = r-ra7a */ paint: (t: number, dir: -1 | 0 | 1) => void;
  /** Kan-tsennaw f had n-no9ta 7tta y-koun kolchi wajed (max `max` s) */ gate?: { at: number; max: number; open: () => boolean };
  onScroll?: (y: number) => void;
}

const TOP = 3, SCROLL_KEYS = new Set(["ArrowDown", "PageDown", " ", "ArrowUp", "PageUp", "Home", "End"]);
/** Sheet / Launcher / splash m-7loul: kay-7ebssou l-page b had l-style */
const covered = () => document.body.style.overflow === "hidden";
const typing = (n: EventTarget | null) => n instanceof HTMLElement && !!n.closest("input, textarea, select, [contenteditable='true']");

export const passage = (el: HTMLElement, { time, paint, gate, onScroll }: Opts): Passage => {
  const root = document.documentElement, born = performance.now();
  let settling = true; // 7tta awel lamsa: s-scroll dyal n-navigateur (retour), machi dyal l-user
  let t = window.scrollY > el.offsetHeight * 0.5 ? 1 : 0, dir: -1 | 0 | 1 = 0, raf = 0, last = 0, began = 0, rate = 1, eager = false, waited = 0;
  let held = false, armed = false, restAt = -1e9, dragAt = -1e9, wheelAt = -1e9, scrollAt = -1e9, byHand = false, back = 0;

  /* ---- L-page wa9fa ---- */
  const hold = () => {
    // Scroll natif bda 9bel mna (t-tilifoun mechghoul, dock...): n-7ebssoh. Scrollbar 3adiya: bla overflow, bach l-3ard ma y-tbeddel.
    if (!held && window.innerWidth === root.clientWidth) { held = true; root.style.overflow = "hidden"; }
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const free = () => { if (held) { held = false; root.style.overflow = ""; } };

  /* ---- L-7araka ---- */
  const rest = (to: 0 | 1) => { cancelAnimationFrame(raf); raf = 0; t = to; dir = 0; restAt = performance.now(); paint(t, 0); free(); };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000); last = now;
    if (now - began > time * 1000 + 6000) return rest(dir > 0 ? 1 : 0); // tilifoun m-wqef bezzaf: l-page ma t-b9ach m-7bousa
    rate += ((eager ? 2.2 : 1) - rate) * Math.min(1, dt * 7);
    const from = t; t += (dir * dt * rate * (dir < 0 ? 2 : 1)) / time;
    if (gate && dir > 0 && from <= gate.at && t > gate.at && waited < gate.max && !gate.open()) { waited += dt; t = gate.at; }
    if (dir > 0 ? t >= 1 : t <= 0) return rest(dir > 0 ? 1 : 0);
    paint(t, dir);
  };
  const play = (d: 1 | -1) => {
    settling = false;
    if (dir === d || (!dir && t === (d > 0 ? 1 : 0))) return;
    if (!dir) { rate = 1; last = performance.now(); raf = requestAnimationFrame(tick); }
    dir = d; eager = false; waited = 0; began = performance.now();
  };
  /** Had l-jiha dyalna (l-page ma t-t7errekch)? */
  const ours = (d: number) => dir !== 0 || (window.scrollY <= TOP && t === (d > 0 ? 0 : 1));
  /** Lamsa / roue jdida: tbda, tzreb, wla (m3akes) trje3 */
  const push = (d: 1 | -1) => { if (dir === d) eager = true; else play(d); };

  /* ---- Sba3: awel 7araka hiya li kat-7keem (mn ba3d, l-navigateur kay-bda s-scroll dyalo) ---- */
  let x0 = 0, y0 = 0, far = 0, mine: boolean | null = null;
  const onStart = (e: TouchEvent) => { settling = false; const p = e.touches[0]; x0 = p.clientX; y0 = far = p.clientY; mine = null; };
  const onMove = (e: TouchEvent) => {
    dragAt = performance.now();
    if (e.touches.length > 1 || covered() || mine === false) return;
    const p = e.touches[0], dy = y0 - p.clientY, dx = x0 - p.clientX;
    if (mine === null) {
      if (!dx && !dy) return;
      const d = dy > 0 ? 1 : -1;
      mine = Math.abs(dy) >= Math.abs(dx) && ours(d); // l-jnab = wra9 l-mushaf
      if (!mine) return;
      // F west l-7araka: ghir jerra m3akssa twila hiya li kat-rej3ha
      if (!dir || dir === d) push(d);
    }
    if (e.cancelable) e.preventDefault();
    if (dir > 0) { far = Math.min(far, p.clientY); if (p.clientY - far > 44) { far = p.clientY; play(-1); } }
    else if (dir < 0) { far = Math.max(far, p.clientY); if (far - p.clientY > 44) { far = p.clientY; play(1); } }
  };

  /* ---- Souris / trackpad / clavier ---- */
  const onWheel = (e: WheelEvent) => {
    const now = performance.now(), fresh = now - wheelAt > 180; dragAt = wheelAt = now; settling = false;
    if (e.ctrlKey || covered() || Math.abs(e.deltaY) < Math.abs(e.deltaX) || !e.deltaY) return;
    const d = e.deltaY > 0 ? 1 : -1;
    // L-ba9i dyal l-inertie (trackpad) mor n-nihaya: l-page ma t-zle9ch bo7dha
    if (!ours(d)) { if (!fresh && now - restAt < 500 && e.cancelable) e.preventDefault(); return; }
    if (e.cancelable) e.preventDefault();
    if (fresh) back = 0;
    if (dir && dir !== d) { back += Math.abs(e.deltaY); if (back > 90) { back = 0; play(d); } } // l-inertie d trackpad ma kat-3kesch l-7araka
    else if (!dir || fresh) push(d);
  };
  const onKey = (e: KeyboardEvent) => {
    settling = false;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !SCROLL_KEYS.has(e.key) || covered() || typing(e.target)) return;
    if (e.key === " " && e.target instanceof HTMLElement && e.target.closest("button, a, [role='button']")) return;
    const d = e.key === "ArrowUp" || e.key === "PageUp" || e.key === "Home" || (e.key === " " && e.shiftKey) ? -1 : 1;
    if (!ours(d) || (e.key === "End" && !dir)) return;
    e.preventDefault(); if (!e.repeat || dir !== d) push(d);
  };

  // Listeners "actifs" (li y-9edro y-7ebssou s-scroll) ghir mli l-page f l-fo9: l-ba9i d l-page kay-scrolli bla ma y-tsenna JS
  const arm = (on: boolean) => {
    if (on === armed) return;
    armed = on;
    const f = on ? "addEventListener" : "removeEventListener", active = { passive: false } as AddEventListenerOptions;
    window[f]("touchmove", onMove as EventListener, active); window[f]("wheel", onWheel as EventListener, active);
  };
  // Jerra li bdat west l-page ma kat-tle9 walo mli kat-wsel l l-fo9: khassha lamsa jdida
  const track = () => { settling = false; if (!armed) { dragAt = performance.now(); mine = false; } };
  const scrolled = () => {
    const now = performance.now(), y = window.scrollY;
    if (now - scrollAt > 200) byHand = now - dragAt < 250;
    scrollAt = now;
    if (dir) { if (y > 0) hold(); return; }
    // Retour mn page okhra: l-navigateur kay-rje3 s-scroll l blassto mor ma n-tla3o -> nichan l l-7ala s-s7i7a, bla 7araka
    if (settling && !byHand && now - born < 2500) { const to = y > el.offsetHeight * 0.5 ? 1 : 0; if (t !== to) rest(to); arm(y <= TOP); onScroll?.(y); return; }
    if (!t && y > TOP) {
      if (byHand && y < 140) { play(1); hold(); return; }
      if (y > el.offsetHeight * 0.9) rest(1); // lien, retour f l-historique...
    }
    // "Retour en haut", logo, bar d l-iPhone: l-fo9 = l-bab. B s-sba3: kan-w9fo f l-mushaf.
    else if (t && y <= 1 && !byHand) play(-1);
    arm(y <= TOP);
    onScroll?.(y);
  };

  window.addEventListener("touchstart", onStart, { passive: true });
  window.addEventListener("touchmove", track, { passive: true });
  window.addEventListener("wheel", track, { passive: true });
  window.addEventListener("scroll", scrolled, { passive: true });
  window.addEventListener("keydown", onKey);
  arm(window.scrollY <= TOP); paint(t, 0); onScroll?.(window.scrollY);

  return {
    play: (d) => { if (window.scrollY > TOP) hold(); play(d); if (!dir) free(); },
    dispose: () => {
      cancelAnimationFrame(raf); free(); arm(false);
      window.removeEventListener("touchstart", onStart); window.removeEventListener("touchmove", track); window.removeEventListener("wheel", track);
      window.removeEventListener("scroll", scrolled); window.removeEventListener("keydown", onKey);
    },
  };
};

/** Tari9 f z-zman: [w9t, 9ima, sor3a][] -> 9ima (cubic Hermite, bla 9efzat) */
export const along = (keys: [number, number, number][]) => (s: number) => {
  let i = 0;
  while (i < keys.length - 2 && s > keys[i + 1][0]) i++;
  const [a, p, u] = keys[i], [b, q, v] = keys[i + 1], d = b - a, x = Math.min(1, Math.max(0, (s - a) / d)), y = x * x, z = y * x;
  return p * (2 * z - 3 * y + 1) + q * (3 * y - 2 * z) + (u * (z - 2 * y + x) + v * (z - y)) * d;
};
