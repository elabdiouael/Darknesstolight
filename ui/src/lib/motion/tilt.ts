// Mil dyal t-tilifoun -> d-dow kay-tbe3 yeddik (l-background + l-7wayej li m3ell9in).
// Android: bla idn. iOS: khass idn, w kay-t-tleb ghir mor lamsa (l-bouton f l-qualité, wla awwel lamsa ila kan deja m-khtar).
import { getFx, onFx, setFx } from "@/lib/fxPrefs";

type DOE = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };
const api = () => (typeof window === "undefined" ? undefined : (window.DeviceOrientationEvent as DOE | undefined));
export const canTilt = () => !!api() && window.matchMedia("(pointer: coarse)").matches;

/** -1 .. 1 (0 = kifma hazzo l-user f l-3ada: l-west kay-t-3awd y-t7seb b chwiya) */
export const tilt = { x: 0, y: 0, on: false };
let bx = 0, by = 0, primed = false;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const onMove = (e: DeviceOrientationEvent) => {
  if (e.gamma == null || e.beta == null) return;
  if (!primed) { primed = true; bx = e.gamma; by = e.beta; }
  bx += (e.gamma - bx) * 0.004;
  by += (e.beta - by) * 0.004;
  tilt.x = clamp((e.gamma - bx) / 22);
  tilt.y = clamp((e.beta - by) / 22);
};
const start = () => {
  if (tilt.on) return;
  tilt.on = true; primed = false;
  window.addEventListener("deviceorientation", onMove);
};
const stop = () => {
  if (!tilt.on) return;
  tilt.on = false; tilt.x = 0; tilt.y = 0;
  window.removeEventListener("deviceorientation", onMove);
};

/** Khass t-t3iyet mn lamsa (iOS). Kay-rejje3 wach khdam. */
export const enableTilt = async () => {
  try {
    const d = api();
    if (!d) return false;
    if (typeof d.requestPermission === "function" && (await d.requestPermission()) !== "granted") return false;
    start();
    return true;
  } catch { return false; }
};

/** Merra wa7da (PerfRoot): kay-tbe3 r-réglage w kay-rje3 y-khdem f l-ouvertures j-jayin */
export const syncTilt = () => {
  const apply = () => {
    if (!getFx().tilt) { stop(); return; }
    if (tilt.on || !canTilt()) return;
    if (typeof api()?.requestPermission !== "function") { start(); return; }
    // iOS: l-idn kay-t-tleb ghir dakhel lamsa. Ila l-user refed -> ma n-3awdouch n-sewlouh.
    const ask = () => { void enableTilt().then((ok) => { if (!ok) setFx({ tilt: false }); }); };
    window.addEventListener("click", ask, { once: true });
  };
  apply();
  const off = onFx(apply);
  return () => { off(); stop(); };
};
