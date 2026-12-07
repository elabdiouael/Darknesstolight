// iOS / Safari: framer-motion kay-dir opacity / transform / clip-path b WAAPI (Core Animation).
// F l-akhir dyal kol animation, WebKit kay-rsem frame wa7d b l-valeur l-asliya 9bel ma y-tbedel l-style
// -> l-splash kayrje3 yban, s-sheet kayrje3, l-contenu kaykhwa ~16ms ("kolchi kaymchi w yerje3").
// 3la WebKit n-khelliw framer-motion y-animi b JS (style kol frame): nafs l-mouvement, bla flash.
import { acceleratedValues } from "framer-motion";

if (typeof window !== "undefined") {
  const ua = navigator.userAgent;
  const ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = /AppleWebKit/.test(ua) && /Safari/.test(ua) && !/(Chrome|Chromium|Edg|OPR|Android|Firefox)/.test(ua);
  if (ios || safari) acceleratedValues.clear();
}
