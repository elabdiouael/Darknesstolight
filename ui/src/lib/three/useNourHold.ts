"use client";

// Overlay plein écran b scrim m-blurri (modal, launcher, célébration, adhan): f tilifoun l-background 3D kay-wqef
// mli l-scrim kaml (mor l-fade-in). T7t blur + scrim ghamq ma kay-banch l-far9, walakin l-GPU ma b9ach
// y-3awd y-rsem l-3D w y-3awd y-7seb l-blur dyal l-écran kaml f kol frame. Kay-rje3 dghya mli l-overlay kay-tsedd.
import { useEffect } from "react";
import { holdNour } from "./nourMood";

export const useNourHold = (active: boolean, delayMs = 400) => {
  useEffect(() => {
    if (!active || !window.matchMedia("(pointer: coarse)").matches) return;
    let release: (() => void) | undefined;
    const id = window.setTimeout(() => { release = holdNour(); }, delayMs);
    return () => { clearTimeout(id); release?.(); };
  }, [active, delayMs]);
};
