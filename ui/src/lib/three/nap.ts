// Mémoire d l-canvas WebGL f tilifoun (bla three.js: l-background kay-sta3mel-ha 7ta howa).
/** Tilifoun b 2.5 pixel l kol px wla ktar (iPhone 3x): l-7wafi rta9 bla MSAA. MSAA 4x = 44 octets l kol pixel f blasst 12: 130 Mo l écran wa7ed,
    w iOS kay-sedd l-page mli l-mémoire kat-3mer (/mnt/project-files/3d-budget.md). R-résolution ma kat-tbeddel-ch. */
export const dense = () => window.matchMedia("(pointer: coarse)").matches && (window.devicePixelRatio || 1) >= 2.5;

/** Sat7 d canvas (drawing buffer) dyal 7aja mkhebbiya: mor `after` ms kay-t-rejje3 l-mémoire (`off`), w kay-rje3 m-rsoum 9bel ma tban (`on`).
    L-onglet f l-khelfiya (l-user mcha l chi app khra): nefs l-7aja, iOS kay-9tel l-lewwel li chadd bezzaf d l-mémoire. */
export const nap = (off: () => void, on: () => void, after = 700) => {
  let id = 0, slept = false, want = true;
  const stop = () => { clearTimeout(id); id = 0; };
  const look = () => {
    stop();
    if (want && !document.hidden) { if (slept) { slept = false; on(); } }
    else if (!slept) id = window.setTimeout(() => { id = 0; slept = true; off(); }, document.hidden ? 1200 : after);
  };
  const set = (v: boolean) => { if (v !== want) { want = v; look(); } };
  document.addEventListener("visibilitychange", look);
  return { slept: () => slept, show: () => set(true), hide: () => set(false), end: () => { stop(); document.removeEventListener("visibilitychange", look); } };
};
