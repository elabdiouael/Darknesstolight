// L-3anasir li kay-dkhlou (framer: initial -> animate / whileInView).
// F tilifoun (lamsa): bla "cascade" (delay 7sab l-index) w l-dkhla kat-bda 9bel ma l-3onsor y-wsel l l-écran
// -> ma kayb9ach "kolchi kayban wa7ed mor wa7ed b lag" mli kat-scrolli wla kat-dkhol l chi page.
// N.B.: ghir l-wa9t (transition / viewport) li kay-tbeddel, machi l-style l-awwal -> nefs l-HTML f SSR w hydration.
const coarse = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;

/** Delay dyal stagger: f tilifoun 0 (kolchi f de9a wa7da) */
export const sd = (d: number) => (coarse ? 0 : d);

/** Viewport dyal whileInView: PC kima kan, tilifoun = 9bel b ~1.5 écran (l-animation kat-sali 9bel ma tchoufha) */
export const VP = coarse ? { once: true, margin: "0px 0px 140% 0px" } : { once: true };
export const vp = (margin: string) => (coarse ? VP : { once: true, margin });
