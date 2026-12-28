// "L-aw9at" mktoubin 3la s-som3a nefs-ha: kol tab9a 3endha lou7a d n7as fiha smiyt s-sala w we9tha. T-sellat = lou7a d dhab. Tsswira we7da, draw call wa7ed (shader: LOUHA_F).
import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three";
import { fontsReady } from "../kit";
import { BY, TX, tierY } from "./mdina";

export interface Aw9at { names: string[]; times: string[] }
const TW = 640, TH = 520, ROW = 104, H = 100, LATIN = '"Manrope", "Noto Kufi Arabic", sans-serif';
/** 3erd d l-lou7a f l-monde */
export const BOARD_W = 1.72, BOARD_H = (BOARD_W * H) / TW, BOARD_Z = TX + 0.082;

export const makeAw9at = (k = 2) => {
  const cv = document.createElement("canvas"); const c = cv.getContext("2d")!, tex = new CanvasTexture(cv); /** L-canvas kay-t-khwa mli t-tsswira t-wsel l l-GPU (sinon: la mémoire jouj merrat) */ const open = () => { cv.width = TW * k; cv.height = TH * k; c.scale(k, k); }; tex.onUpdate = () => { cv.width = cv.height = 1; }; tex.minFilter = LinearMipmapLinearFilter; tex.magFilter = LinearFilter; tex.anisotropy = 16; let mark = "", gone = false, last: [Aw9at, number[], boolean] | null = null;
  const shape = (x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w, y, r, Math.PI, Math.PI / 2, true); c.lineTo(x + w, y + h - r); c.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true); c.lineTo(x + r, y + h); c.arc(x, y + h, r, 0, -Math.PI / 2, true); c.lineTo(x, y + r); c.arc(x, y, r, Math.PI / 2, 0, true); c.closePath(); };
  const fit = (t: string, size: number, wide: number, weight: number) => { let s = size; do { c.font = `${weight} ${s}px ${LATIN}`; s -= 2; } while (s > 18 && c.measureText(t).width > wide); return s + 2; };
  /** 7ala: 0 fat we9tha, 1 t-sellat, 2 we9tha daba, 3 mazal */
  const draw = (w: Aw9at, state: number[], rtl: boolean) => {
    const id = JSON.stringify([w, state, rtl]); last = [w, state, rtl]; if (id === mark) return; mark = id; open(); c.textBaseline = "alphabetic";
    for (let i = 0; i < 5; i++) {
      const y = i * ROW, s = state[i], done = s === 1, now = s === 2, g = c.createLinearGradient(0, y, 0, y + H); (done ? ["#fff3cb", "#f1cb74", "#c99439"] : now ? ["#17694c", "#0d5039", "#073a29"] : ["#0d4b36", "#083625", "#04231a"]).forEach((q, j) => g.addColorStop(j / 2, q)); c.fillStyle = g; c.fillRect(0, y, TW, H);
      c.strokeStyle = now ? "#ffe7a6" : "#d9ac55"; c.lineWidth = 9; c.strokeRect(0, y, TW, H); c.strokeStyle = done ? "#8a5d14" : now ? "#ffe7a6" : "#b98d40"; c.lineWidth = now ? 4 : 2.2; shape(10, y + 10, TW - 20, H - 20, 14); c.stroke();
      const ink = done ? "#2b1c02" : s === 3 ? "#e3dcbd" : "#fff6da", hour = done ? "#4a2f05" : now ? "#ffe2a0" : "#f0c873", base = y + H / 2, a = 34, b = TW - 34; c.direction = rtl ? "rtl" : "ltr"; c.textAlign = rtl ? "right" : "left"; c.fillStyle = ink; const z = fit(w.names[i] ?? "", 60, 320, 800); c.fillText(w.names[i] ?? "", rtl ? b : a, base + z * 0.35);
      c.direction = "ltr"; c.textAlign = rtl ? "left" : "right"; c.fillStyle = hour; const q = fit(w.times[i] ?? "", 60, 240, 800); c.fillText(w.times[i] ?? "", rtl ? a : b, base + q * 0.35);
    }
    tex.needsUpdate = true;
  };
  void fontsReady([[`800 40px "Manrope"`, "Fajr 06:42"], [`800 40px "Noto Kufi Arabic"`, "الفجر"]]).then(() => { if (gone || !last) return; mark = ""; draw(...last); });
  // ---- Kol lou7a = sendou9 r9i9
  const P: number[] = [], N: number[] = [], T: number[] = [], ix: number[] = [], quad = (v: number[][], n: number[], uv: number[][]) => { const o = P.length / 3; v.forEach((q, j) => { P.push(...q); N.push(...n); T.push(...uv[j]); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let i = 0; i < 5; i++) { const y = tierY(i) + BY, a = -BOARD_W / 2, b = -a, e = y - BOARD_H / 2, f = y + BOARD_H / 2, z = BOARD_Z, z0 = z - 0.030, U = (u: number, v: number) => [u, 1 - (i * ROW + H * (1 - v)) / TH], g = U(0.004, 0.5), G = [g, g, g, g]; quad([[a, e, z], [b, e, z], [b, f, z], [a, f, z]], [0, 0, 1], [U(0, 0), U(1, 0), U(1, 1), U(0, 1)]); quad([[a, f, z], [b, f, z], [b, f, z0], [a, f, z0]], [0, 1, 0], G); quad([[a, e, z], [a, e, z0], [b, e, z0], [b, e, z]], [0, -1, 0], G); quad([[a, e, z0], [a, e, z], [a, f, z], [a, f, z0]], [-1, 0, 0], G); quad([[b, e, z], [b, e, z0], [b, f, z0], [b, f, z]], [1, 0, 0], G); }
  const geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); geo.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3)); geo.setAttribute("uv", new BufferAttribute(new Float32Array(T), 2)); geo.setIndex(ix);
  return { tex, geo, draw, /** L-context t-rejje3: n-3awdou n-ktbou */ again: () => { if (last) { mark = ""; draw(...last); } }, dispose: () => { gone = true; tex.dispose(); geo.dispose(); } };
};
