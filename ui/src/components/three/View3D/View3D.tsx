"use client";

// Chrjem dyal 9et3a 3D (lib/three/atelier.ts). `children` = l-version CSS: katban 9bel ma y-wjed l-3D, w dima f "Léger" / bla WebGL.
// L-3D kay-t-wejjed f l-we9t l-khawi mor d-dekhla, wa7da mor wa7da.
import React, { useEffect, useRef, useState } from "react";
import type { Handle, Make } from "@/lib/three/atelier";
import { useFx } from "@/lib/fxPrefs";
import { usePerf } from "@/lib/perf";
import styles from "./View3D.module.css";

/* Tertib d t-ta7dir: 9et3a b 9et3a, f l-we9t l-khawi (mor l-hero), machi f west s-scroll -> l-page ma kat-w9ef-ch.
   Li 9riba l l-écran kat-douz l-lewla. */
interface Job { near: boolean; run: () => Promise<unknown> }
const jobs: Job[] = [];
let busy = false, timer = 0, scrolled = -1e9, armed = false;
const idle = (f: () => void) => { if (window.requestIdleCallback) window.requestIdleCallback(f, { timeout: 600 }); else window.setTimeout(f, 60); };
const pump = (wait = 0) => { clearTimeout(timer); timer = window.setTimeout(next, wait); };
const next = () => {
  if (busy || !jobs.length) return;
  const k = Math.max(0, jobs.findIndex((j) => j.near)), rolling = performance.now() - scrolled < 160;
  if (rolling && !jobs[k].near) { pump(200); return; }
  const [job] = jobs.splice(k, 1); busy = true;
  idle(() => { void job.run().catch(() => undefined).finally(() => { busy = false; pump(60); }); });
};
const enqueue = (job: Job) => {
  if (!armed) { armed = true; window.addEventListener("scroll", () => { scrolled = performance.now(); }, { passive: true }); }
  jobs.push(job); if (!busy) pump(1600); // l-hero w l-khlfiya homa l-lewlin
  return () => { const i = jobs.indexOf(job); if (i >= 0) jobs.splice(i, 1); };
};

interface Props<D> { load: () => Promise<Make<D>>; data: D; className?: string; children?: React.ReactNode }

export const View3D = <D,>({ load, data, className = "", children }: Props<D>) => {
  const box = useRef<HTMLSpanElement>(null), handle = useRef<Handle<D> | null>(null), latest = useRef(data), loader = useRef(load);
  const { tier } = usePerf(), { bg } = useFx(), live = tier !== "low" && bg;
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!live || !el) return;
    let gone = false, canvas: HTMLCanvasElement | null = null;
    const job: Job = {
      near: false,
      run: async () => {
        const [{ hang }, make] = await Promise.all([import("@/lib/three/atelier"), loader.current()]);
        if (gone) return;
        canvas = document.createElement("canvas"); canvas.className = styles.canvas; canvas.setAttribute("aria-hidden", "true"); el.append(canvas);
        handle.current = hang(canvas, make, latest.current, tier === "medium", () => { if (!gone) setOn(true); });
        await handle.current?.warm;
      },
    };
    const drop = enqueue(job), io = new IntersectionObserver(([e]) => { job.near = e.isIntersecting; if (job.near && !busy) pump(); }, { rootMargin: "300px 0px" });
    io.observe(el);
    return () => { gone = true; drop(); io.disconnect(); handle.current?.dispose(); handle.current = null; canvas?.remove(); setOn(false); };
  }, [live, tier]);

  // Nefs l-9iyam (objet jdid f kol render) -> bla rsem zayed
  const same = JSON.stringify(data);
  useEffect(() => { latest.current = JSON.parse(same) as D; handle.current?.set(latest.current); }, [same]);

  return <span ref={box} className={`${styles.view} ${className}`} data-on={on || undefined}><span className={styles.flat} aria-hidden>{children}</span></span>;
};
