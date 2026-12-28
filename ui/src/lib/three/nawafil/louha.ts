// "L-lou7at": li mektoub 3la d-dar nefs-ha. T7t kol jouj chrajem lou7a d n7as fiha 3adad d r-rak3at w smiya d s-sala; 9eddam kol nebta lou7a sghira
// b smiyat-ha; w 3la ch-chrajem li mazal ma wsel we9t-hom, s-sa3a. Kolchi f tsswira wa7da (canvas -> texture) = 1 draw call.
import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three";
import { fontsReady } from "../kit";

export interface Words { bays: string[]; plants: string[]; /** we9t l-7ell (khawi = me7loula) */ times: string[] }
const TW = 1024, TH = 560;
type Tile = readonly [x: number, y: number, w: number, h: number];
/** 0 fajr, 1 9bel dhuhr (3rida), 2 b3d dhuhr, 3 maghrib, 4 isha */
const BOARD: readonly Tile[] = [[0, 140, 320, 132], [328, 140, 688, 132], [0, 0, 320, 132], [328, 0, 320, 132], [656, 0, 320, 132]];
const TAG: readonly Tile[] = Array.from({ length: 8 }, (_, i) => [(i % 4) * 256, 280 + (i > 3 ? 108 : 0), 248, 100] as const);
const HOUR: readonly Tile[] = Array.from({ length: 6 }, (_, i) => [i * 170, 496, 162, 60] as const);
const LATIN = '"Manrope", "Noto Kufi Arabic", sans-serif', NUM = '"Aref Ruqaa", "Amiri", serif';

const cartouche = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w, y, r, Math.PI, Math.PI / 2, true); c.lineTo(x + w, y + h - r); c.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true); c.lineTo(x + r, y + h); c.arc(x, y + h, r, 0, -Math.PI / 2, true); c.lineTo(x, y + r); c.arc(x, y, r, Math.PI / 2, 0, true); c.closePath(); };
/** 7ala: 0 mazal, 1 t-sella, 2 daba, 3 mazal ma wsel. half: nos l-lou7a (l-4 d dhuhr = jouj merrat 2) */
const plate = (c: CanvasRenderingContext2D, [x, y, w, h]: Tile, on: boolean[], state: number, ink: (dark: boolean) => void) => {
  const full = on.every(Boolean), gold = (a: number, b: number) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#fff3cb"); g.addColorStop(0.5, "#f1cb74"); g.addColorStop(1, "#c99439"); c.fillStyle = g; c.fillRect(a, y, b, h); };
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, state === 3 ? "#0a3727" : "#0f553d"); g.addColorStop(1, state === 3 ? "#04211a" : "#063022"); c.fillStyle = g; c.fillRect(x, y, w, h);
  on.forEach((v, i) => { if (v) gold(x + (w / on.length) * i, w / on.length); });
  c.strokeStyle = state === 2 ? "#ffe7a6" : "#d9ac55"; c.lineWidth = h * 0.10; c.strokeRect(x, y, w, h);
  c.strokeStyle = full ? "#8a5d14" : state === 2 ? "#ffe7a6" : "#c79a47"; c.lineWidth = state === 2 && !full ? 4.5 : 2.2; cartouche(c, x + h * 0.095, y + h * 0.095, w - h * 0.19, h * 0.81, h * 0.13); c.stroke();
  ink(full); c.restore();
};
/** Jouj stoura: "Après le / Maghrib" */
const lines = (s: string) => { const k = s.lastIndexOf(" "); return k > 0 ? [s.slice(0, k), s.slice(k + 1)] : [s]; };
const fit = (c: CanvasRenderingContext2D, t: string, size: number, wide: number, weight = 700, font = LATIN) => { let s = size; do { c.font = `${weight} ${s}px ${font}`; s -= 2; } while (s > 16 && c.measureText(t).width > wide); return s + 2; };

/** k: di99a d l-ktaba (2 = 2048 px, 4K) */
export const makeLouha = (k = 1) => {
  const cv = document.createElement("canvas"); const c = cv.getContext("2d")!, tex = new CanvasTexture(cv); /** L-canvas kay-t-khwa mli t-tsswira t-wsel l l-GPU (sinon: la mémoire jouj merrat) */ const open = () => { cv.width = TW * k; cv.height = TH * k; c.scale(k, k); }; tex.onUpdate = () => { cv.width = cv.height = 1; }; tex.minFilter = LinearMipmapLinearFilter; tex.magFilter = LinearFilter; tex.anisotropy = 16;
  let mark = "", gone = false, last: Parameters<typeof draw> | null = null;
  const draw = (w: Words, bays: number[], plants: number[], rtl: boolean) => {
    const id = JSON.stringify([w, bays, plants, rtl]); last = [w, bays, plants, rtl]; if (id === mark) return; mark = id; open(); c.textBaseline = "alphabetic"; const col = (dark: boolean, s: number) => (dark ? "#2b1c02" : s === 3 ? "#b9c9b4" : "#fff4d2");
    ([[0], [1, 2], [3], [4], [5]] as const).forEach((ids, k) => {
      const t = BOARD[k], [x, y, W, H] = t, on = ids.map((i) => bays[i] === 1), order = rtl ? [...on].reverse() : on, s = ids.some((i) => bays[i] === 2) ? 2 : bays[ids[0]];
      plate(c, t, order, s, (dark) => {
        const n = String(ids.length * 2), half = on.some(Boolean) && !dark, numX = rtl ? x + W - 62 : x + 62; c.textAlign = "center"; c.direction = "ltr"; c.font = `700 112px ${NUM}`; c.fillStyle = dark || (half && order[rtl ? 1 : 0]) ? "#6d4506" : s === 3 ? "#c4a868" : "#ffd987"; c.fillText(n, numX, y + 100);
        c.direction = rtl ? "rtl" : "ltr"; const a = x + (rtl ? 24 : 104), b = x + W - (rtl ? 104 : 24), mid = (a + b) / 2, wide = b - a;
        if (k === 1) { const size = fit(c, w.bays[1], 64, wide, 800), cut = x + W / 2; c.save(); const paint = (l: number, r: number, d: boolean) => { c.save(); c.beginPath(); c.rect(l, y, r - l, H); c.clip(); c.fillStyle = col(d, s); c.fillText(w.bays[1], mid, y + H / 2 + size * 0.35); c.restore(); }; paint(x, cut, order[0]); paint(cut, x + W, order[1]); c.restore(); return; }
        const [p, q] = lines(w.bays[ids[0]]); c.fillStyle = col(dark, s); if (!q) { const z = fit(c, p, 56, wide, 800); c.fillText(p, mid, y + H / 2 + z * 0.35); return; } fit(c, p, 40, wide); c.fillText(p, mid, y + 56); fit(c, q, 52, wide, 800); c.fillText(q, mid, y + 106);
      });
    });
    TAG.forEach((t, i) => { const [x, y, W, H] = t, s = plants[i], [p, q] = lines(w.plants[i]); plate(c, t, [s === 1], s, (dark) => { c.textAlign = "center"; c.direction = rtl ? "rtl" : "ltr"; c.fillStyle = col(dark, s); const m = x + W / 2; if (!q) { const z = fit(c, p, 48, W - 40, 800); c.fillText(p, m, y + H / 2 + z * 0.35); return; } fit(c, p, 35, W - 40); c.fillText(p, m, y + 45); fit(c, q, 38, W - 40, 800); c.fillText(q, m, y + 82); }); });
    HOUR.forEach((t, i) => { if (!w.times[i]) return; const [x, y, W, H] = t; plate(c, t, [false], 0, () => { c.textAlign = "center"; c.direction = "ltr"; c.fillStyle = "#ffe2a0"; fit(c, w.times[i], 44, W - 22, 800); c.fillText(w.times[i], x + W / 2, y + H / 2 + 15); }); });
    tex.needsUpdate = true;
  };
  void fontsReady([[`700 40px "Manrope"`, "Avant le Fajr"], [`800 40px "Manrope"`, "Fajr"], [`700 40px "Noto Kufi Arabic"`, "قبل الفجر"], [`700 90px "Aref Ruqaa"`, "24"]]).then(() => { if (gone || !last) return; mark = ""; draw(...last); });
  // ---- Geometrie: kol lou7a = sendou9 r9i9
  const geo = new BufferGeometry(), MAX = 19, P = new Float32Array(MAX * 60), N = new Float32Array(MAX * 60), T = new Float32Array(MAX * 40), ix: number[] = []; for (let i = 0; i < MAX * 5; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  geo.setAttribute("position", new BufferAttribute(P, 3)); geo.setAttribute("normal", new BufferAttribute(N, 3)); geo.setAttribute("uv", new BufferAttribute(T, 2)); geo.setIndex(ix);
  /** [Tile, x, y, z, 3erd, 3om9] - l-3louw mn nisbat t-tsswira */
  const place = (list: readonly (readonly [Tile, number, number, number, number, number])[]) => {
    P.fill(0); let k = 0; const quad = (v: number[][], n: number[], uv: number[][]) => { v.forEach((q, j) => { P.set(q, (k + j) * 3); N.set(n, (k + j) * 3); T.set(uv[j], (k + j) * 2); }); k += 4; };
    list.forEach(([t, x, y, z, w, d]) => { const h = (w * t[3]) / t[2], a = x - w / 2, b = x + w / 2, e = y - h / 2, f = y + h / 2, z0 = z - d, U = (u: number, v: number) => [(t[0] + t[2] * u) / TW, 1 - (t[1] + t[3] * (1 - v)) / TH], g = U(0.004, 0.5), G = [g, g, g, g]; quad([[a, e, z], [b, e, z], [b, f, z], [a, f, z]], [0, 0, 1], [U(0, 0), U(1, 0), U(1, 1), U(0, 1)]); quad([[a, f, z], [b, f, z], [b, f, z0], [a, f, z0]], [0, 1, 0], G); quad([[b, e, z0], [a, e, z0], [a, e, z], [b, e, z]].reverse(), [0, -1, 0], G); quad([[a, e, z0], [a, e, z], [a, f, z], [a, f, z0]], [-1, 0, 0], G); quad([[b, e, z], [b, e, z0], [b, f, z0], [b, f, z]], [1, 0, 0], G); });
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.uv.needsUpdate = true;
  };
  return { tex, geo, draw, place, /** L-context t-rejje3: n-3awdou n-ktbou */ again: () => { if (last) { mark = ""; draw(...last); } }, dispose: () => { gone = true; tex.dispose(); geo.dispose(); } };
};
export { BOARD, HOUR, TAG };
/** L-ktaba khass-ha t-t-9ra dima: d-dow kay-beddel ghir chwiya, 7ta f l-lil */
export const LOUHA_F = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform sampler2D uText; uniform float uNight, uTime;
void main() {
  vec3 c = texture2D(uText, vUv, -0.5).rgb, N = normalize(vN), V = normalize(cameraPosition - vP), L = daylight(N, shaded(vP, N), 1.0); float k = mix(0.70 + 0.42 * clamp(L.g, 0.0, 1.0), 0.94, uNight * 0.8);
  float g = smoothstep(0.05, 0.0, abs(fract((vP.x * 0.6 + vP.y * 0.35) - uTime * 0.11) - 0.5) - 0.02); c = c * k + c * c * vec3(1.0, 0.85, 0.5) * g * 0.35 + uSunCol * pow(max(dot(N, normalize(uSun + V)), 0.0), 60.0) * 0.12; gl_FragColor = vec4(c, 1.0);
}`;
