"use client";
// L-7araka dyal l-app: khddama f GA3 l-ajhiza, bla ma l-user y-cha3el walo.
//   "calm"  : l-jihaz fih "Réduire les animations" (iPhone: Réglages > Accessibilité > Mouvement). Kolchi kay-b9a 7ay (3D, cartes, dkhlat),
//             ghir l-7arakat l-kbar li kay-dowkho (zoom d l-bab, dawra 360, l-page kamla kat-zle9) kay-welliw khfaf.
//   "still" : l-user bgha page wa9fa: "Réduire les animations" f l-jihaz W "Cartes animées" m-tfiya f l-app -> <html data-still>.
//   (Bla 3D kamla: Qualité > Léger.)
// 9bel: "Réduire les animations" kant kat-tfi kolchi -> iPhone bla 7tta animation.
import { useSyncExternalStore } from "react";
import { getFx, onFx } from "./fxPrefs";

const QUERY = "(prefers-reduced-motion: reduce)";
export const isCalm = () => typeof window !== "undefined" && window.matchMedia(QUERY).matches;
export const isStill = () => isCalm() && !getFx().motion;

const subscribe = (l: () => void) => {
  const m = window.matchMedia(QUERY), off = onFx(l);
  m.addEventListener("change", l);
  return () => { off(); m.removeEventListener("change", l); };
};
const no = () => false;
export const useStill = () => useSyncExternalStore(subscribe, isStill, no);
