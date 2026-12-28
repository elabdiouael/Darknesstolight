// Kan-rsmou sef7a dyal l-mushaf f canvas (texture dyal l-mushaf 3D): l-itar, l-ayat dyal had s-sef7a (Uthmani, 604 sef7a),
// w l-aya li wsselti liha b l-lon. L-qiyas dyal l-khett kay-t7seb bach s-sef7a kamla t-dkhol: 7tta aya ma kat-t9tte3.
import { fetchChapter } from "@/services/quran/quranText";
import { PAGE_STARTS, TOTAL_PAGES } from "./mushafPages";
import { TOTAL_AYAHS, fromGlobalIndex, getSurah, juzOf, toArabicDigits } from "./quran";
import { openTanwin } from "./tanwin";

export interface PageMark { surah: number; ayah: number }
export const PAGE_W = 720, PAGE_H = 1022;
const FONT = (px: number) => `${px}px "Amiri Quran", "Amiri", serif`;

type Word = { text: string; on: boolean; w: number };
type Block = { kind: "head"; text: string } | { kind: "basmala"; text: string } | { kind: "text"; words: Word[] };
type Line = { words: Word[]; last: boolean } | { head: string } | { basmala: string };

/** Kelmat dyal aya: 3alama bo7dha (b7al ۛ wla ۩) kat-b9a m3a l-kelma li 9bel-ha, bach ma t-hbet-ch l s-ster li mora. L-7rof ma kat-t9as-ch. */
export const wordsOf = (text: string) => openTanwin(text).split(" ").reduce<string[]>((o, w) => { if (o.length && !/[\u0621-\u064A\u0671]/.test(w)) o[o.length - 1] += ` ${w}`; else o.push(w); return o; }, []);

/** L-ayat dyal sef7a, me9soumin b sourate */
const loadPage = async (page: number, mark: PageMark | null): Promise<Block[]> => {
  const from = PAGE_STARTS[page - 1], to = (PAGE_STARTS[page] ?? TOTAL_AYAHS + 1) - 1;
  const first = fromGlobalIndex(from).surah, last = fromGlobalIndex(to).surah;
  const opens = (g: number) => { const { surah, ayah } = fromGlobalIndex(g); return ayah === 1 && surah !== 1 && surah !== 9; };
  const [chapters, fatiha] = await Promise.all([
    Promise.all(Array.from({ length: last - first + 1 }, (_, i) => fetchChapter(first + i, "ar"))),
    Array.from({ length: to - from + 1 }, (_, i) => from + i).some(opens) ? fetchChapter(1, "ar") : null, // l-basmala = l-aya l-lewla d l-Fatiha
  ]);
  const out: Block[] = [];
  let words: Word[] | null = null;
  for (let g = from; g <= to; g++) {
    const { surah, ayah } = fromGlobalIndex(g);
    if (ayah === 1) {
      out.push({ kind: "head", text: `سُورَةُ ${getSurah(surah).ar}` });
      if (opens(g)) out.push({ kind: "basmala", text: openTanwin(fatiha!.verses[0].text) });
      words = null;
    }
    if (!words) { words = []; out.push({ kind: "text", words }); }
    const verse = chapters[surah - first].verses[ayah - 1];
    if (!verse) throw new Error("aya na9sa");
    const on = mark?.surah === surah && mark.ayah === ayah;
    for (const text of [...wordsOf(verse.text), `\u06DD${toArabicDigits(ayah)}`]) words.push({ text, on, w: 0 });
  }
  return out;
};

const wrap = (blocks: Block[], px: number, width: number): Line[] => {
  const lines: Line[] = [], k = px / 100, space = px * 0.2;
  for (const b of blocks) {
    if (b.kind === "head") { lines.push({ head: b.text }); continue; }
    if (b.kind === "basmala") { lines.push({ basmala: b.text }); continue; }
    let row: Word[] = [], x = 0;
    for (const w of b.words) {
      const ww = w.w * k;
      if (row.length && x + space + ww > width) { lines.push({ words: row, last: false }); row = []; x = 0; }
      x += (row.length ? space : 0) + ww;
      row.push(w);
    }
    if (row.length) lines.push({ words: row, last: true });
  }
  return lines;
};

const frame = (c: CanvasRenderingContext2D, right: boolean) => {
  c.fillStyle = "#f6ebcd"; c.fillRect(0, 0, PAGE_W, PAGE_H);
  // Dell dyal l-west: l-imin -> l-west f l-iser dyal s-sef7a, w l-3eks
  const g = c.createLinearGradient(right ? 0 : PAGE_W, 0, right ? PAGE_W * 0.3 : PAGE_W * 0.7, 0);
  g.addColorStop(0, "rgba(84, 55, 14, 0.5)"); g.addColorStop(0.35, "rgba(110, 76, 26, 0.16)"); g.addColorStop(1, "rgba(110, 76, 26, 0)");
  c.fillStyle = g; c.fillRect(0, 0, PAGE_W, PAGE_H);
  const box = (d: number, w: number, color: string) => { c.lineWidth = w; c.strokeStyle = color; c.strokeRect(d, d + 28, PAGE_W - 2 * d, PAGE_H - 2 * d - 56); };
  box(52, 13, "#0d5a3e"); box(52, 3, "#e3c06a"); box(64, 2.5, "#b8922f"); box(41, 2.5, "#b8922f");
  // Najmat f l-9nat
  for (const [x, y] of [[52, 80], [PAGE_W - 52, 80], [52, PAGE_H - 80], [PAGE_W - 52, PAGE_H - 80]]) {
    for (const [r, col] of [[21, "#b8922f"], [17, "#0d5a3e"], [8, "#e3c06a"]] as const) {
      c.fillStyle = col;
      for (const a of [0, Math.PI / 4]) { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44); c.restore(); }
    }
  }
};

/** Kay-rejje3 canvas m-rsoum (`k`: r-résolution, 1 = 720 x 1022). Bla réseau: l-itar w n-nmra bo7dhom (bla ktaba mkhellta). */
export const paintPage = async (page: number, mark: PageMark | null, k = 1): Promise<HTMLCanvasElement> => {
  const cv = document.createElement("canvas");
  cv.width = Math.round(PAGE_W * k); cv.height = Math.round(PAGE_H * k);
  const c = cv.getContext("2d")!, right = page % 2 === 1;
  c.scale(k, k);
  const [blocks] = await Promise.all([
    page >= 1 && page <= TOTAL_PAGES ? loadPage(page, mark).catch(() => null) : null,
    document.fonts.load(FONT(40), "بسم").catch(() => null),
  ]);
  frame(c, right);
  c.direction = "rtl"; c.textBaseline = "alphabetic"; c.fillStyle = "#5d471b";
  const { surah, ayah } = fromGlobalIndex(PAGE_STARTS[Math.min(TOTAL_PAGES, Math.max(1, page)) - 1]);
  c.font = `700 25px "Amiri", serif`;
  c.textAlign = "right"; c.fillText(`سورة ${getSurah(surah).ar}`, PAGE_W - 74, 47);
  c.textAlign = "left"; c.fillText(`الجزء ${toArabicDigits(juzOf(surah, ayah))}`, 74, 47);
  c.textAlign = "center"; c.fillText(toArabicDigits(page), PAGE_W / 2, PAGE_H - 24);
  if (!blocks) return cv;

  const L = 92, W = PAGE_W - 2 * L, TOP = 112, H = PAGE_H - 2 * TOP + 8;
  c.font = FONT(100);
  for (const b of blocks) if (b.kind === "text") for (const w of b.words) w.w = c.measureText(w.text).width;
  let px = 44, lines = wrap(blocks, px, W);
  while (px > 13 && lines.length * px * 1.86 > H) { px -= 0.5; lines = wrap(blocks, px, W); }
  const step = Math.min(px * 2.5, H / lines.length), y0 = TOP + (H - step * lines.length) / 2;
  lines.forEach((ln, i) => {
    const base = y0 + step * (i + 0.66), mid = y0 + step * (i + 0.5);
    if ("head" in ln) {
      const h = Math.min(step * 0.86, 58);
      c.fillStyle = "#0d5a3e"; c.fillRect(L - 14, mid - h / 2, W + 28, h);
      c.strokeStyle = "#e3c06a"; c.lineWidth = 2.5; c.strokeRect(L - 9, mid - h / 2 + 5, W + 18, h - 10);
      c.fillStyle = "#fff0c4"; c.textAlign = "center"; c.font = `700 ${h * 0.5}px "Amiri", serif`; c.fillText(ln.head, PAGE_W / 2, mid + h * 0.16);
      return;
    }
    c.font = FONT(px); c.fillStyle = "#241804";
    if ("basmala" in ln) { c.textAlign = "center"; c.fillText(ln.basmala, PAGE_W / 2, base); return; }
    const sum = ln.words.reduce((s, w) => s + (w.w * px) / 100, 0), n = ln.words.length - 1;
    // Ster l-lekher d l-faqra: bla temdid
    const gap = ln.last || !n ? px * 0.26 : (W - sum) / n;
    let x = L + W - (ln.last ? Math.max(0, (W - sum - gap * n) / 2) : 0);
    c.textAlign = "right";
    for (const [j, w] of ln.words.entries()) {
      const ww = (w.w * px) / 100;
      if (w.on) { c.fillStyle = "rgba(238, 186, 66, 0.5)"; c.fillRect(x - ww - (j < n ? gap : 0) - 1, mid - step * 0.43, ww + (j < n ? gap : 0) + 2, step * 0.86); }
      c.fillStyle = w.text.startsWith("\u06DD") ? "#8a5f12" : w.on ? "#0a3f2b" : "#241804";
      c.strokeStyle = c.fillStyle; c.lineWidth = px * 0.022; c.strokeText(w.text, x, base); c.fillText(w.text, x, base);
      x -= ww + gap;
    }
  });
  return cv;
};
