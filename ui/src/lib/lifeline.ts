"use client";

// 3lach t-3awdat l-page t-charjat? Safari f iPhone kay-sedd l-page bla ma y-goul walo mli l-mémoire kat-3mer, w kay-7ell-ha mn jdid:
// ma kayn 7tta error. Hna kan-khelliw "nebd" sghir f sessionStorage: ila w9ef bla `pagehide` 9eddam l-user = l-page t-9etlat.
//  - "killed": t-9etlat 9eddam l-user -> l-mechahid 3D kay-rej3o b pixels 9ell (thrift), bach ma t-3awd-ch
//  - "away"  : t-9etlat w hiya f l-khelfiya (l-user kan f app khra): 3adi f iOS
//  - "new"   : version jdida d l-app nezlat (Next kay-3awd y-charji l-page f awwel navigation)
//  - "reload" / "open": l-user nnit
// Kolchi kay-b9a f l-jihaz (bla réseau). L-lista kat-ban f Qualité mli kat-brek 3la l-FPS.
export type Why = "open" | "reload" | "new" | "away" | "killed";
export interface Birth { at: number; why: Why; path: string }
interface Life { at: number; path: string; build: string; bye: boolean; away: boolean; kills: number }

const KEY = "ltd.life", LOG = "ltd.life.log", BEAT = 4000;
const BUILD = process.env.NEXT_PUBLIC_BUILD ?? "dev";

let why: Why = "open", kills = 0, born = false, bye = false;

const read = (): Life | null => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Life | null; } catch { return null; } };
const write = () => {
  try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), path: location.pathname, build: BUILD, bye, away: document.hidden, kills } satisfies Life)); } catch { /* bla stockage */ }
};

const birth = () => {
  if (born || typeof window === "undefined") return;
  born = true;
  const was = read();
  if (was) {
    kills = was.kills || 0;
    why = !was.bye && was.away ? "away" : !was.bye && Date.now() - was.at < BEAT * 4 ? "killed" : was.build !== BUILD ? "new" : "reload";
    if (why === "killed") kills = Math.min(2, kills + 1);
  }
  try {
    const log = JSON.parse(localStorage.getItem(LOG) ?? "[]") as Birth[];
    localStorage.setItem(LOG, JSON.stringify([{ at: Date.now(), why, path: was?.path ?? location.pathname }, ...log].slice(0, 8)));
  } catch { /* bla stockage */ }
  write();
  window.setInterval(() => { if (!document.hidden) write(); }, BEAT);
  document.addEventListener("visibilitychange", write);
  window.addEventListener("pagehide", () => { bye = true; write(); });
  window.addEventListener("pageshow", () => { bye = false; write(); });
};

/** Kifach bdat had l-page */
export const whyBorn = (): Why => { birth(); return why; };
/** 1 = r-résolution l-kamla; 9ell mli Safari 9tel l-page b sbab l-mémoire f had s-session */
export const thrift = () => { birth(); return kills > 1 ? 0.35 : kills ? 0.6 : 1; };
export const births = (): Birth[] => { try { return JSON.parse(localStorage.getItem(LOG) ?? "[]") as Birth[]; } catch { return []; } };
