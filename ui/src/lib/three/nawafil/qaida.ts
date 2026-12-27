// Li mechtarek bin l-9eta3 l-7orra d Nawafil (l-bayt, j-jbel): 9a3ida b najma, "9etra" d l-mou9arnas li mdelliya t7tha, w l-9ola d tmenya
import { Mason, MAT } from "../mason";

export const SIDE = Math.PI / 4, T8 = Math.tan(Math.PI / 8);
/** 8 wjouh: kol merra f l-axe dyal l-wjeh (z = l-barra) */
export const each = (m: Mason, f: (k: number) => void, half = false) => { for (let k = 0; k < 8; k++) m.in(0, 0, 0, (k + (half ? 0.5 : 0)) * SIDE, () => f(k)); };
/** 7zam m-tmmen: mn (apothème a0, y0) l (a1, y1) */
export const band = (m: Mason, a0: number, y0: number, a1: number, y1: number) => each(m, () => m.quad([-T8 * a0, y0, a0], [T8 * a0, y0, a0], [T8 * a1, y1, a1], [-T8 * a1, y1, a1]));
export const lid = (m: Mason, a: number, y: number) => each(m, () => m.tri([0, y, 0], [-T8 * a, y, a], [T8 * a, y, a], [[0, 0], [-T8 * a, a], [T8 * a, a]]));
const { zellige, brass, sebka, plaster, glow } = MAT;
/** 9etra d l-mou9arnas t7t l-jazira: derjat m-9loubin, kora d n7as, w 9endil. r = rayon l-fo9ani, y = fin kat-bda, lit = nemrat d-dow */
export const drop = (m: Mason, r: number, y: number, deep: number, lit: number) => {
  const N = 5, at = (i: number) => r * Math.pow(1 - i / N, 1.15) + 0.05, dy = deep / N;
  for (let i = 0; i < N; i++) {
    const a = at(i), b = at(i + 1), y0 = y - i * dy, y1 = y0 - dy * 0.62, y2 = y0 - dy;
    m.use(sebka, 7 + i * 1.5, i % 2); band(m, a, y1, a, y0); m.use(plaster, 0.75); band(m, b, y2, a, y1); m.use(brass); band(m, a + 0.012, y1 - 0.012, a + 0.012, y1 + 0.012);
    m.use(zellige, 9); band(m, a + 0.004, y0 - 0.035, a + 0.004, y0);
  }
  m.in(0, y - deep - 0.30, 0, 0, () => { m.use(brass).lathe([[0.012, 0.30], [0.012, 0.20], [0.05, 0.18], [0.06, 0.14], [0.012, 0.12]], 10); m.use(glow, lit).lathe([[0.0, -0.06], [0.055, 0.0], [0.075, 0.06], [0.03, 0.12]], 8); m.use(brass).lathe([[0.0, -0.10], [0.02, -0.07], [0.0, -0.05]], 6); });
};
/** Kewkeb d n7as (3D 7a9i9i: 4 m3iniyat m-t9at3in) */
export const kewkebGeometry = () => { const m = new Mason(); m.use(0); for (let i = 0; i < 4; i++) { m.down(0, 0, 0, 0, 1, 0, (i * Math.PI) / 4); const L = i % 2 ? 0.115 : 0.185; m.lathe([[0.001, -L], [0.034, 0], [0.001, L]], 4); m.up(); } m.down(0, 0, 0, 0, 1, Math.PI / 2); m.lathe([[0.001, -0.10], [0.036, 0], [0.001, 0.10]], 4); m.up(); return m.build(); };
export const STAR_F = "varying vec3 vP, vN; uniform float uE; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; vec3 c = env(reflect(-V, N), 1.0) * BRASS * 1.3 + vec3(1.0, 0.72, 0.30) * (0.35 + 1.4 * uE) * (0.5 + 0.5 * dot(N, V)); gl_FragColor = vec4(ton(c), 1.0); }";
