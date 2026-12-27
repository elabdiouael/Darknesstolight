// Blasst 3onsor DOM dakhel l-7awya dyalo (px, bla transforms): l-9eta3 3D kay-t-7ettou nichan t7t les boutons, 7ta f west dkhla dyal l-page.
export interface Spot { x: number; y: number; w: number; h: number }
const from = (el: HTMLElement, root: HTMLElement) => { let x = 0, y = 0, e: HTMLElement | null = el; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; } return [x, y] as const; };
/** Kol `[query]` f `host`, nisbatan l l-canvas dyal had l-9et3a. [] ila mazal ma wajed walou */
export const spotsIn = (host: HTMLElement, query: string): (Spot & { el: HTMLElement })[] => {
  const cv = host.querySelector("canvas")?.parentElement; if (!cv) return [];
  const [ox, oy] = from(cv, host); return Array.from(host.querySelectorAll<HTMLElement>(query)).map((el) => { const [x, y] = from(el, host); return { el, x: x - ox, y: y - oy, w: el.offsetWidth, h: el.offsetHeight }; });
};
