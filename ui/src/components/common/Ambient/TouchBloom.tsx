"use client";

// L-lamsa kat-wsel l l-7it 7tta mli kat-koun fo9 carte, lou7a wla 9et3a 3D: n-najma li t7t s-sba3 (nefs l-blassa f l-chebka d l-background,
// nefs l-lon) kat-dwi fo9 kolchi, w jarat-ha mn b3dha. Bla WebGL w bla rasm: 13 SVG wajdin, kat-t7errek ghir b transform / opacity (GPU).
// Bla lamsa: 0 khdma. pointer-events: none -> l-boutons, s-scroll w l-7wayej li kay-dourou b s-sba3 ma kay-7essou b walo.
import { useEffect, useRef } from "react";
import { isStill } from "@/lib/motionPref";
import { isLean } from "@/lib/perf";
import { type Rgb, dealHues, getNourMood, nourGridAt } from "@/lib/three/nourMood";
import styles from "./TouchBloom.module.css";

const POOL = 5, IDS = Array.from({ length: POOL }, (_, i) => i);
/** Najma (jouj mrebb3at) w salib: nefs l-3ibarat dyal nourLattice.ts (R = 0.3536 d l-khana) */
const R = 35.355, T = R * Math.SQRT2, IN = R * (Math.SQRT2 - 1);
const STAR = `M${Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, r = i % 2 ? Math.hypot(R, IN) : T; return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`; }).join("L")}Z`;
const c = 50 - R, CROSS = `M0 -50L${c} ${-R}L${c} ${-c}L${R} ${-c}L50 0L${R} ${c}L${c} ${c}L${c} ${R}L0 50L${-c} ${R}L${-c} ${c}L${-R} ${c}L-50 0L${-R} ${-c}L${-c} ${-c}L${-c} ${-R}Z`;
/** [d, x, y, tertib]: n-najma, 4 slaleb, 4 njoum, 4 njoum f l-9ornat */
export const CELLS: [string, number, number, number][] = [
  [STAR, 0, 0, 0],
  ...([[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] as const).map(([x, y]): [string, number, number, number] => [CROSS, x, y, 1]),
  ...([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([x, y]): [string, number, number, number] => [STAR, x, y, 2]),
  ...([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([x, y]): [string, number, number, number] => [STAR, x, y, 3]),
];

export const TouchBloom = () => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const pool = [...el.children] as HTMLElement[], deal = dealHues();
    let next = 0, lx = 0, ly = 0, at = -1e9, raf = 0, own: Rgb = deal();
    const bloom = (x: number, y: number, trail: boolean) => {
      const n = pool[next], g = nourGridAt(x, y), tile = g?.tile ?? (window.innerWidth < 700 ? 96 : 138);
      next = (next + 1) % POOL;
      const [r, v, b] = g?.hue ?? own;
      n.style.setProperty("--t", `${tile}px`);
      n.style.color = `rgb(${Math.round(r * 255)}, ${Math.round(v * 255)}, ${Math.round(b * 255)})`;
      const cx = g?.x ?? x, cy = g?.y ?? y;
      n.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      n.style.setProperty("--gx", `${(x - cx).toFixed(1)}px`); n.style.setProperty("--gy", `${(y - cy).toFixed(1)}px`); // d-dow nichan t7t s-sba3
      n.classList.remove(styles.on, styles.trail, styles.soft);
      void n.offsetWidth; // l-7araka mn l-lewwel
      n.classList.add(styles.on);
      if (trail) n.classList.add(styles.trail);
      if (getNourMood().still) n.classList.add(styles.soft); // page d l-9raya: khfifa
    };
    // rAF: l-background y-kheddem 9bel (lon jdid), w l-lamsa ma kat-tsenna walo
    const ask = (x: number, y: number, trail: boolean) => { lx = x; ly = y; at = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(() => bloom(x, y, trail)); };
    const onStart = (e: TouchEvent) => { const f = e.touches[0]; if (!f || e.touches.length > 1 || isStill()) return; own = deal(); ask(f.clientX, f.clientY, false); };
    const onMove = (e: TouchEvent) => { const f = e.touches[0]; if (!f || isStill() || isLean() || performance.now() - at < 120 || Math.hypot(f.clientX - lx, f.clientY - ly) < 88) return; ask(f.clientX, f.clientY, true); };
    const onDown = (e: PointerEvent) => { if (e.pointerType !== "mouse" || e.button || isStill()) return; own = deal(); ask(e.clientX, e.clientY, false); };
    const o = { passive: true, capture: true } as const;
    window.addEventListener("touchstart", onStart, o); window.addEventListener("touchmove", onMove, o); window.addEventListener("pointerdown", onDown, o);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("touchstart", onStart, true); window.removeEventListener("touchmove", onMove, true); window.removeEventListener("pointerdown", onDown, true); };
  }, []);
  return (
    <div ref={box} className={styles.root} aria-hidden>
      {IDS.map((i) => (
        <div key={i} className={styles.bloom}>
          <i className={styles.glow} />
          {CELLS.map(([d, x, y, k], j) => (
            <svg key={j} viewBox="-50 -50 100 100" style={{ "--x": x, "--y": y, "--k": k } as React.CSSProperties} data-k={k}><path d={d} /></svg>
          ))}
        </div>
      ))}
    </div>
  );
};
