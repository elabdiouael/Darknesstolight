// Tri9 dyal l-9afila: khett kay-lwi bin l-m7ettat ([data-stop]), w fanous kay-mchi fih m3a s-scroll.
// L-blassa kat-t7seb b l-mou3adala dyal l-monhana (bla getPointAtLength, bla layout f s-scroll): ghir transform f rAF.
import { RefObject, useEffect } from "react";

type Pt = { x: number; y: number };
const NS = "http://www.w3.org/2000/svg";

/** t (0..1) mn nesba dyal y f monhana li tangentes dyalha wa9fin: y = 1.5t(1-t) + t^3 */
const solve = (f: number) => {
  let a = 0, b = 1;
  for (let i = 0; i < 12; i++) { const t = (a + b) / 2; if (1.5 * t * (1 - t) + t * t * t < f) a = t; else b = t; }
  return (a + b) / 2;
};

export const useRoute = (box: RefObject<HTMLElement | null>, svg: RefObject<SVGSVGElement | null>, lamp: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const el = box.current, art = svg.current, light = lamp.current;
    if (!el || !art || !light) return;
    const swing = light.firstElementChild as HTMLElement | null;
    let pts: Pt[] = [], segs: SVGPathElement[] = [], top = 0, raf = 0, last = window.scrollY, at = -1, calm = 0;

    const measure = () => {
      const r = el.getBoundingClientRect();
      top = r.top + window.scrollY;
      pts = [...el.querySelectorAll<HTMLElement>("[data-stop]")].map((s) => { const b = s.getBoundingClientRect(); return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 }; });
      art.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
      segs = pts.slice(1).map((p, i) => {
        const a = pts[i], m = (a.y + p.y) / 2, path = document.createElementNS(NS, "path");
        path.setAttribute("d", `M${a.x.toFixed(1)} ${a.y.toFixed(1)}C${a.x.toFixed(1)} ${m.toFixed(1)} ${p.x.toFixed(1)} ${m.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
        return path;
      });
      art.replaceChildren(...segs);
      at = -1;
    };
    const paint = () => {
      raf = 0;
      if (pts.length < 2) return;
      const sy = window.scrollY;
      const y = Math.min(pts[pts.length - 1].y, Math.max(pts[0].y, sy + window.innerHeight * 0.52 - top));
      let i = 0;
      while (i < pts.length - 2 && pts[i + 1].y < y) i++;
      const a = pts[i], b = pts[i + 1], t = solve((y - a.y) / Math.max(1, b.y - a.y));
      light.style.transform = `translate3d(${(a.x + (b.x - a.x) * t * t * (3 - 2 * t)).toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (i !== at) { segs.forEach((s, k) => s.toggleAttribute("data-walked", k < i)); at = i; }
      // L-fanous kay-tmayel m3a s-sor3a, w kay-rje3 bo7do
      if (swing) {
        swing.style.transform = `rotate(${Math.max(-26, Math.min(26, (last - sy) * 0.7)).toFixed(1)}deg)`;
        clearTimeout(calm);
        calm = window.setTimeout(() => { swing.style.transform = "rotate(0deg)"; }, 90);
      }
      last = sy;
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const redo = () => { measure(); ask(); };
    const ro = new ResizeObserver(redo);
    ro.observe(el);
    window.addEventListener("scroll", ask, { passive: true });
    return () => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(calm); window.removeEventListener("scroll", ask); art.replaceChildren(); };
  }, [box, svg, lamp]);
};
