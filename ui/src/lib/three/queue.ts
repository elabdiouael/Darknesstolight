"use client";
// Tertib d t-ta7dir dyal l-9eta3 3D (cartes, mushaf): 9et3a b 9et3a, f l-we9t l-khawi (mor l-hero), machi f west s-scroll -> l-page ma kat-w9ef-ch.
// Li 9riba l l-écran kat-douz l-lewla.
export interface Job { near: boolean; run: () => Promise<unknown> }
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
export const enqueue = (job: Job) => {
  if (!armed) { armed = true; window.addEventListener("scroll", () => { scrolled = performance.now(); }, { passive: true }); }
  jobs.push(job); if (!busy) pump(1600); // l-hero w l-khlfiya homa l-lewlin
  return () => { const i = jobs.indexOf(job); if (i >= 0) jobs.splice(i, 1); };
};
/** Chi job wella 9rib l l-écran */
export const hurry = () => { if (!busy) pump(); };
