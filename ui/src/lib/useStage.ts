"use client";
// Chno n-9edro n-diro f had l-jihaz f l'home (`scrubs`: l-7araka mrbouta b s-scroll, f tilifoun w PC):
//   "walk"  : tilifoun -> l-page kat-t-mcha b s-scroll (l-bab -> l-mushaf 3D)
//   "plain" : PC, wla l-7araka d l-cartes m-tfiya -> l-mushaf 3D f blasstou
//   "flat"  : niveau khfif / prefers-reduced-motion / bla WebGL -> mushaf CSS
import { useSyncExternalStore } from "react";
import { useFx } from "./fxPrefs";
import { usePerf } from "./perf";

const media = (q: string) => ({
  sub: (l: () => void) => { const m = window.matchMedia(q); m.addEventListener("change", l); return () => m.removeEventListener("change", l); },
  get: () => window.matchMedia(q).matches,
});
const PHONE = media("(max-width: 860px)"), REDUCED = media("(prefers-reduced-motion: reduce)");
const no = () => false;
// T-toul kafi l "walk" (bab + mushaf + boutons f écran wa7ed)? Kay-t-7seb ghir mli l-3ard kay-tbeddel: f iOS l-bar dyal Safari
// kat-beddel innerHeight f west s-scroll, w l-page ma khass-hach t-tbeddel ta7t s-sba3.
let tall = { w: 0, ok: false };
const isTall = () => { if (tall.w !== window.innerWidth) tall = { w: window.innerWidth, ok: window.innerHeight >= 590 }; return tall.ok; };
const onSize = (l: () => void) => { window.addEventListener("resize", l); return () => window.removeEventListener("resize", l); };
let gl: boolean | null = null;
const hasGl = () => { if (gl === null) { try { const c = document.createElement("canvas").getContext("webgl2"); gl = !!c; c?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { gl = false; } } return gl; };
const never = () => () => {};

export type StageMode = "walk" | "plain" | "flat";
export const useStage = (): { mode: StageMode; phone: boolean; scrubs: boolean } => {
  const phone = useSyncExternalStore(PHONE.sub, PHONE.get, no), reduced = useSyncExternalStore(REDUCED.sub, REDUCED.get, no);
  const fits = useSyncExternalStore(onSize, isTall, no);
  const webgl = useSyncExternalStore(never, hasGl, () => true), { tier } = usePerf(), { motion, bg } = useFx();
  const still = reduced || tier === "low" || !bg; // "fond animé" m-tfi = bla 3D f la page kamla
  return { phone, scrubs: motion && !still, mode: still || !webgl ? "flat" : phone && motion && fits ? "walk" : "plain" };
};
