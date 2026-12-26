// "Rri7" (tilifoun): les cartes li kaynin f l-écran kay-t7essou b s-scroll:
//   - kay-milou m3a s-sor3a, wa7da mor wa7da (li 7da s-sba3 hiya l-lowla), w kay-rej3ou b spring
//   - li kat-dkhol ta7t l-header kat-t-tewa l-lour b7al wer9a, w li kat-hbet mor d-dock kat-t-tewa 7ta hiya
//   - les carrousels (.fx-rail): coverflow (Safari dyal iOS ma 3endouch view-timeline li t9der t3ewwel 3lih)
// Kifach khfif: boucle wa7da, ghir f we9t s-scroll; blassat m-9riyin merra (offsetTop), w ghir `transform` kay-t-kteb.
import { isCalm } from "@/lib/motionPref";

type Leaf = { el: HTMLElement; top: number; h: number; side: number; p: number; v: number; w: number; on: boolean };
export type Wind = { add: (el: HTMLElement) => void; remove: (root: Element) => void; rail: (el: HTMLElement) => void; stop: () => void };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Blassa f l-page, bla ma y-t7esbou les transforms */
const pageTop = (el: HTMLElement) => { let y = 0; for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop; return y; };

export const startWind = (): Wind => {
  const leaves = new Map<Element, Leaf>(), live = new Set<Leaf>(), rails = new Map<HTMLElement, () => void>();
  const soft = isCalm() ? 0.35 : 1; // "Réduire les animations": nefs r-rri7, khfif
  let vh = window.innerHeight, head = 0, foot = 0, y = window.scrollY, vel = 0, raf = 0, last = 0, finger = vh * 0.6, count = 0, stale = true;

  const frameOf = () => {
    vh = window.innerHeight;
    head = document.querySelector("[data-shell-header]")?.getBoundingClientRect().bottom ?? 0;
    const dock = document.querySelector<HTMLElement>("[data-shell-dock]");
    foot = dock ? Math.max(0, vh - dock.getBoundingClientRect().top) : 0;
  };
  const measure = (l: Leaf) => { l.top = pageTop(l.el); l.h = l.el.offsetHeight; };

  const write = (l: Leaf, fold: number) => {
    const f = fold * l.w * soft, p = l.p * l.w * soft;
    if (!f && !p) {
      if (l.on) { l.el.style.transform = ""; l.on = false; }
      return;
    }
    const half = (Math.sign(f) * l.h) / 2;
    l.on = true;
    l.el.style.transform = `perspective(900px) translate3d(0,${(half + p * 18).toFixed(1)}px,0) rotateX(${(f * 58 + p * 10).toFixed(2)}deg) translate3d(0,${(-half).toFixed(1)}px,0) rotate(${(p * l.side * 1.5).toFixed(2)}deg) scale(${(1 - Math.abs(p) * 0.035 - Math.abs(f) * 0.06).toFixed(3)})`;
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000) || 1 / 60, ny = window.scrollY;
    last = now;
    vel += ((ny - y) / (dt * 1000) - vel) * (1 - Math.exp(-dt * 16));
    y = ny;
    if (stale) { stale = false; frameOf(); live.forEach(measure); }
    const goal = clamp(vel * 0.38, -1, 1);
    let busy = Math.abs(vel) > 0.01;
    for (const l of live) {
      // Kat-t7ett daba (landing) wla t7t s-sba3: l-blassa dyalha machi dyalna
      if (l.el.dataset.rv || l.el.dataset.touch) { l.w = 0; l.p = 0; l.v = 0; busy = true; continue; }
      l.w = Math.min(1, l.w + dt * 3);
      if (l.w < 1) busy = true;
      const from = l.top - y, to = from + l.h;
      const k = 55 + 165 * (1 - Math.min(1, Math.abs((from + to) / 2 - finger) / vh));
      l.v += ((goal - l.p) * k - l.v * 0.8 * Math.sqrt(k)) * dt;
      l.p += l.v * dt;
      if (Math.abs(l.p) + Math.abs(l.v) * 0.08 > 0.004) busy = true; else { l.p = 0; l.v = 0; }
      const over = head - from, under = to - (vh - foot);
      write(l, l.h > vh * 0.52 ? 0 : over > 0 ? Math.min(1, over / l.h) : under > 0 ? -Math.min(1, under / l.h) : 0);
    }
    raf = busy && live.size ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf && live.size) { stale = true; last = performance.now(); y = window.scrollY; raf = requestAnimationFrame(tick); } };

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const l = leaves.get(e.target);
      if (!l) continue;
      if (e.isIntersecting) { live.add(l); stale = true; l.el.style.willChange = "transform"; wake(); }
      else { live.delete(l); l.p = 0; l.v = 0; l.on = false; l.el.style.transform = ""; l.el.style.willChange = ""; }
    }
  }, { rootMargin: "12% 0px" });

  const onDown = (e: PointerEvent) => { finger = e.clientY; };
  const onResize = () => { stale = true; wake(); };
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", onResize);
  document.addEventListener("pointerdown", onDown, { passive: true });

  const add = (el: HTMLElement) => {
    if (leaves.has(el)) return;
    // Transition 3la transform: kol ktiba kat-3awd t-bda transition -> had l-3onsor kay-b9a hani
    const cs = getComputedStyle(el), i = cs.transitionProperty.split(", ").findIndex((p) => p === "transform" || p === "all");
    if (i >= 0 && parseFloat(cs.transitionDuration.split(", ")[i] ?? cs.transitionDuration) > 0) return;
    leaves.set(el, { el, top: 0, h: 0, side: count++ % 2 ? 1 : -1, p: 0, v: 0, w: 0, on: false });
    io.observe(el);
  };
  const forget = (l: Leaf) => { io.unobserve(l.el); live.delete(l); leaves.delete(l.el); };

  const rail = (box: HTMLElement) => {
    if (rails.has(box) || getComputedStyle(box).overflowX === "visible") return;
    let id = 0;
    const pose = () => {
      id = 0;
      const w = box.clientWidth, own = box.offsetParent === (box.firstElementChild as HTMLElement | null)?.offsetParent ? box.offsetLeft : 0;
      const kids = Array.from(box.children) as HTMLElement[];
      const at = kids.map((k) => clamp((k.offsetLeft - own - box.scrollLeft + k.offsetWidth / 2 - w / 2) / w, -1, 1));
      kids.forEach((k, i) => {
        const d = Math.abs(at[i]) < 0.02 ? 0 : at[i];
        k.style.transform = d ? `perspective(900px) translate3d(${(d * -26).toFixed(1)}px,0,0) rotateY(${(d * -46).toFixed(1)}deg) scale(${(1 - Math.abs(d) * 0.15).toFixed(3)})` : "";
      });
    };
    const on = () => { if (!id) id = requestAnimationFrame(pose); };
    box.addEventListener("scroll", on, { passive: true });
    rails.set(box, () => { cancelAnimationFrame(id); box.removeEventListener("scroll", on); for (const k of Array.from(box.children) as HTMLElement[]) k.style.transform = ""; });
    on();
  };

  return {
    add, rail,
    remove: (root) => {
      leaves.forEach((l) => { if (root.contains(l.el)) forget(l); });
      rails.forEach((off, box) => { if (root.contains(box)) { off(); rails.delete(box); } });
    },
    stop: () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onDown);
      leaves.forEach((l) => { l.el.style.transform = ""; l.el.style.willChange = ""; });
      rails.forEach((off) => off());
      leaves.clear(); live.clear(); rails.clear();
    },
  };
};
