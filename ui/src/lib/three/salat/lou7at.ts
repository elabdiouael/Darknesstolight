// "L-lou7at d t-triya": kol 9endil 3endo lou7a d dheb ta7to, fiha smiyt s-sala w we9tha (jouj stora, kbar bach y-t-9raw f tilifoun). Tsswira we7da l l-5.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three";
import { fontsReady } from "../kit";

export interface Aw9at { names: string[]; times: string[] }
const TW = 480, H = 170, ROW = 174, TH = ROW * 5, LATIN = '"Manrope", "Noto Kufi Arabic", sans-serif';
/** uv d l-lou7a i: [y, 3louw] mn l-fo9 */
export const rowOf = (i: number): [number, number] => [1 - (i * ROW + H) / TH, H / TH];

export const makeLou7at = (k: number) => {
  const cv = document.createElement("canvas"), c = cv.getContext("2d")!, tex = new CanvasTexture(cv); tex.onUpdate = () => { cv.width = cv.height = 1; }; /* mli t-tsswira t-wsel l l-GPU, l-canvas kay-t-khwa */ tex.minFilter = LinearMipmapLinearFilter; tex.magFilter = LinearFilter; tex.anisotropy = 8; let mark = "", gone = false, last: [Aw9at, number[], boolean] | null = null;
  const fit = (t: string, size: number, wide: number) => { let s = size; do { c.font = `800 ${s}px ${LATIN}`; s -= 2; } while (s > 20 && c.measureText(t).width > wide); return s + 2; };
  /** 7ala: 0 fat we9tha, 1 t-sellat, 2 we9tha daba, 3 mazal */
  const draw = (w: Aw9at, state: number[], rtl: boolean) => {
    const id = JSON.stringify([w, state, rtl]); last = [w, state, rtl]; if (id === mark) return; mark = id; cv.width = TW * k; cv.height = TH * k; c.scale(k, k); c.textBaseline = "alphabetic"; c.textAlign = "center";
    for (let i = 0; i < 5; i++) {
      const y = i * ROW, s = state[i], done = s === 1, now = s === 2, g = c.createLinearGradient(0, y, 0, y + H); (done ? ["#fff1c4", "#f0c86c", "#c8933a"] : now ? ["#1b7a58", "#0f5b41", "#083d2b"] : ["#0e4a36", "#083525", "#042219"]).forEach((q, j) => g.addColorStop(j / 2, q)); c.fillStyle = g; c.fillRect(0, y, TW, ROW);
      // Khett r9i9 b 9want m-9e33rin
      const a = 9, b = TW - 9, e = y + 9, f = y + H - 9, r = 18; c.beginPath(); c.moveTo(a + r, e); c.lineTo(b - r, e); c.arc(b, e, r, Math.PI, Math.PI / 2, true); c.lineTo(b, f - r); c.arc(b, f, r, -Math.PI / 2, Math.PI, true); c.lineTo(a + r, f); c.arc(a, f, r, 0, -Math.PI / 2, true); c.lineTo(a, e + r); c.arc(a, e, r, Math.PI / 2, 0, true); c.closePath(); c.strokeStyle = done ? "#8a5d14" : now ? "#ffe7a6" : "#b98d40"; c.lineWidth = now ? 5 : 2.4; c.stroke();
      c.direction = rtl ? "rtl" : "ltr"; c.fillStyle = done ? "#2b1c02" : s === 0 ? "#dcd6bb" : "#fff8e2"; fit(w.names[i] ?? "", 72, TW - 60); c.fillText(w.names[i] ?? "", TW / 2, y + (rtl ? 70 : 76));
      c.direction = "ltr"; c.fillStyle = done ? "#4a2f05" : now ? "#ffe2a0" : "#f0c873"; fit(w.times[i] ?? "", 66, TW - 70); c.fillText(w.times[i] ?? "", TW / 2, y + (rtl ? 150 : 145));
    }
    tex.needsUpdate = true;
  };
  void fontsReady([[`800 40px "Manrope"`, "Fajr 06:42"], [`800 40px "Noto Kufi Arabic"`, "الفجر"]]).then(() => { if (gone || !last) return; mark = ""; draw(...last); });
  return { tex, draw, again: () => { if (last) { mark = ""; draw(...last); } }, dispose: () => { gone = true; tex.dispose(); } };
};
