"use client";

// N-nihaya dyal l-bdya (Boot.tsx): l-app wajda -> l-chems kat-kber w kan-douzou mn wsetha l d-dow, w l-app kat-ban.
// Dima kat-sali: l-khtat, l-tsawer wla ay 7aja ma ja-ch = 7add tabet d l-we9t.
import { useEffect } from "react";
import { whyBorn } from "@/lib/lifeline";
import { isStill } from "@/lib/motionPref";
import { holdNour } from "@/lib/three/nourMood";

declare global { interface Window { __boot?: { t: number; end: () => void } } }

/** Mn awwel frame 7tta l-khrouj (ms): l-7araka kamla, wla version 9sira ila rje3na f nefs s-session */
const FULL = 3300, QUICK = 750, OUT = 1050;

// L-chems ghatya l-écran kaml: l-background 3D kay-tsenna (mn 9bel ay effect, bach 7tta wa7ed ma y-7seb l-app m-7loula)
let release: (() => void) | null = typeof window !== "undefined" && document.getElementById("boot") ? holdNour(true) : null;
let ended = false;

export const BootEnd = () => {
  useEffect(() => {
    const el = document.getElementById("boot");
    if (!el || ended) return;
    const quick = "quick" in el.dataset || isStill(), prev = document.body.style.overflow;
    // Awwel frame li ban b sa7 (CSS ja), machi mli l-HTML bda
    const paint = performance.getEntriesByType?.("paint").find((p) => p.name === "first-contentful-paint")?.startTime;
    const t0 = paint ? performance.timeOrigin + paint : window.__boot?.t ?? Date.now();
    window.__boot?.end(); whyBorn(); release ??= holdNour(true);
    delete el.dataset.slow;
    document.body.style.overflow = "hidden";
    let gone = 0;
    const open = () => {
      if (ended) return;
      ended = true;
      el.dataset.out = "";
      document.body.style.overflow = prev;
      release?.(); release = null; // l-background 7ay 9bel ma y-ban
      gone = window.setTimeout(() => { el.dataset.gone = ""; }, OUT);
    };
    // Bla tsennay 3la 7tta 7aja: l-tsawer li ma jaw-ch ma kay-7ebssou-na-ch
    const id = window.setTimeout(open, Math.max(180, (quick ? QUICK : FULL) - (Date.now() - t0)));
    return () => { clearTimeout(id); if (!ended) document.body.style.overflow = prev; else if (gone) { clearTimeout(gone); el.dataset.gone = ""; } };
  }, []);
  return null;
};
