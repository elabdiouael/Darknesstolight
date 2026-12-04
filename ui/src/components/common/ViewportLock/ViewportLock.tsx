"use client";

// App mobile: l-écran tabet b7al app native.
//  - iOS Safari kay-tjahel user-scalable=no (accessibilité) -> n-blokiw pinch-zoom b gesture* (Safari ghir).
//    Had les events ma kay-bloquiwch scroll (machi touchmove) -> 0 ta2thir 3la l-fps.
//  - Double-tap zoom: touch-action: manipulation (globals.css) + viewport meta (layout.tsx).
import { useEffect } from "react";

export const ViewportLock = () => {
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    const opts: AddEventListenerOptions = { passive: false };
    const events = ["gesturestart", "gesturechange", "gestureend"];
    events.forEach((n) => document.addEventListener(n, stop, opts));
    return () => events.forEach((n) => document.removeEventListener(n, stop));
  }, []);
  return null;
};
