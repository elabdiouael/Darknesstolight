// "Kifach kan-tn99lou bin l-pages" — kan-3rfou l-jiha w l-blassa dyal l-lamsa, w l-CSS (app/motion.css)
// kay-khtar l-7araka 3la <html data-nav>:
//   next / prev : bin les espaces dyal dock -> l-page kat-zle9 f jihet l-icône
//   in          : dkhla l chi 7aja -> l-page jdida kat-kber mn l-blassa li lmesti
//   out         : rjou3 (bouton retour, geste) -> l-3aks
//   door        : bab dyal soura -> kan-douzou mn l-bab nnit
// L-7araka b nefsha: React <ViewTransition> (app/(app)/template.tsx) = tswira dyal l-page l-9dima + l-jdida 3la l-GPU.
const TABS = ["/home", "/quran", "/salat", "/adhkar"];
export type NavKind = "next" | "prev" | "in" | "out" | "door";

/** view-transition-class = Chrome 125+ / Safari 18.2+. Bla-ha: dkhla khfifa b CSS (pageInSoft) */
export const hasViewTransitions = () =>
  typeof document !== "undefined" && "startViewTransition" in document && !!CSS.supports?.("view-transition-class", "x");

const kindFor = (from: string, to: string): NavKind => {
  const a = TABS.indexOf(from), b = TABS.indexOf(to);
  if (a >= 0 && b >= 0) return b > a !== (document.documentElement.dir === "rtl") ? "next" : "prev";
  return from.startsWith(`${to}/`) || to === "/home" ? "out" : "in";
};

const mark = (kind: NavKind, x = window.innerWidth / 2, y = window.innerHeight / 2) => {
  const html = document.documentElement;
  html.dataset.nav = kind;
  // L-asl dyal l-7araka b coordonnées dyal l-page l-9dima (fiha scroll) w dyal l-jdida (kat-bda mn l-fo9)
  const page = document.querySelector("main > :not([hidden])")?.getBoundingClientRect();
  const left = page?.left ?? 0, top = page?.top ?? 0;
  html.style.setProperty("--nav-x", `${Math.round(x - left)}px`);
  html.style.setProperty("--nav-old-y", `${Math.round(y - top)}px`);
  html.style.setProperty("--nav-new-y", `${Math.round(y - (top + window.scrollY))}px`);
};

/** L router.push (Launcher, dock): nefs l-7araka b7al <a>, mn west l-3onsor li lmesti */
export const navFrom = (href: string, el?: Element | null) => {
  const r = el?.getBoundingClientRect();
  mark(kindFor(window.location.pathname, new URL(href, window.location.href).pathname), r && r.left + r.width / 2, r && r.top + r.height / 2);
};

export const startNavMotion = () => {
  const html = document.documentElement;
  if (hasViewTransitions()) html.dataset.vt = "";
  const onClick = (e: MouseEvent) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
    if (!a || a.target || a.origin !== window.location.origin || a.pathname === window.location.pathname) return;
    const door = a.hasAttribute("data-door");
    const r = a.getBoundingClientRect();
    mark(door ? "door" : kindFor(window.location.pathname, a.pathname), r.left + r.width / 2, r.top + r.height * (door ? 0.45 : 0.5));
  };
  const onPop = () => mark("out");
  document.addEventListener("click", onClick, true);
  window.addEventListener("popstate", onPop, true);
  return () => {
    document.removeEventListener("click", onClick, true);
    window.removeEventListener("popstate", onPop, true);
  };
};
