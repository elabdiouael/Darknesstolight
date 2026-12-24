"use client";

// true mli s-splash (li ghatti l-écran kaml) kay-sali -> l-7araka dyal d-dkhoul ma kat-dou3ch wra s-splash.
import { useEffect, useState } from "react";
import { isNourHeld, onNourStill } from "./three/nourMood";

export const useUncovered = (delay = 260) => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let id = 0;
    const check = () => { if (!isNourHeld()) { clearTimeout(id); id = window.setTimeout(() => setOn(true), delay); } };
    check();
    const off = onNourStill(check);
    return () => { off(); clearTimeout(id); };
  }, [delay]);
  return on;
};
