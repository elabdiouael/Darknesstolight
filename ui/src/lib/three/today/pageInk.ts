// Sef7a d l-mushaf f canvas: n-nass l-7a9i9i dyal la page (nefs l-ayat dyal PAGE_STARTS), machi khtout m-zewwra.
// L-7rof homa homa (quran-json + openTanwin); l-navigateur kay-chekkel kol kelma b "Amiri Quran", w 7na ghir n-welfo s-stoura.
import { PAGE_STARTS, TOTAL_PAGES } from "@/lib/mushafPages";
import { fromGlobalIndex, getSurah, juzOf, toArabicDigits } from "@/lib/quran";
import { openTanwin } from "@/lib/tanwin";
import { fetchChapter } from "@/services/quran/quranText";

export interface Aya { g: number; surah: number; ayah: number; text: string }
export interface PageText { page: number; ayat: Aya[]; basmala: string }

export const pageText = async (page: number): Promise<PageText> => {
  const from = PAGE_STARTS[page - 1], to = (PAGE_STARTS[page] ?? 6237) - 1, refs = Array.from({ length: to - from + 1 }, (_, i) => ({ g: from + i, ...fromGlobalIndex(from + i) }));
  const opens = refs.some((r) => r.ayah === 1 && r.surah !== 1 && r.surah !== 9);
  const need = [...new Set([...refs.map((r) => r.surah), ...(opens ? [1] : [])])], chapters = new Map(await Promise.all(need.map(async (s) => [s, await fetchChapter(s, "ar")] as const)));
  const ayat = refs.map((r) => ({ ...r, text: openTanwin(chapters.get(r.surah)!.verses[r.ayah - 1].text) }));
  return { page, ayat, basmala: opens ? chapters.get(1)!.verses[0].text : "" };
};

const INK = "#0d3b2a", GOLD = "#a87f2d", SOFT = "#cfb271";
const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 + Math.PI / 8, k = i % 2 ? r : r * 0.765; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  c.closePath();
};

interface Word { text: string; w: number; g: number; mark?: number }
type Row = { kind: "text"; words: Word[]; last: boolean } | { kind: "head"; surah: number } | { kind: "basmala" };

/** Kaghet, itar d dhab, w n-nass. `mark` = l-aya li wsselti liha (index global) -> chrit d dow t7t-ha. `text` null: sef7a khawya. */
export const inkPage = (c: CanvasRenderingContext2D, W: number, H: number, page: number, text: PageText | null, family: string, mark: number) => {
  const u = W / 100, right = page % 2 === 1; // l-page l-fardiya f l-imin
  const bg = c.createLinearGradient(0, 0, W, 0); bg.addColorStop(0, "#f3e8cb"); bg.addColorStop(0.5, "#fbf4e2"); bg.addColorStop(1, "#f3e8cb");
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.05; c.fillStyle = "#7a5a1e"; // 7boub dyal l-kaghet
  for (let i = 0; i < 240; i++) c.fillRect((Math.sin(i * 91.7) * 0.5 + 0.5) * W, (Math.sin(i * 47.3 + 1.3) * 0.5 + 0.5) * H, u * (0.4 + (i % 5) * 0.5), u * 0.18);
  c.globalAlpha = 1;

  // Itar: chrit khder b njoum d dhab bin jouj khtout
  const x0 = right ? 7 * u : 6 * u, x1 = W - (right ? 6 * u : 7 * u), y0 = 11 * u, y1 = H - 11 * u, band = 4.4 * u;
  c.fillStyle = "#0f4a35"; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = "#e2c37c";
  const dots = (ax: number, ay: number, bx: number, by: number) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / (4.1 * u))); for (let i = 0; i <= n; i++) { star(c, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, i % 2 ? 0.6 * u : 1.35 * u); c.fill(); } };
  const h = band / 2; dots(x0 + h, y0 + h, x1 - h, y0 + h); dots(x0 + h, y1 - h, x1 - h, y1 - h); dots(x0 + h, y0 + h, x0 + h, y1 - h); dots(x1 - h, y0 + h, x1 - h, y1 - h);
  c.fillStyle = "#fcf6e6"; c.fillRect(x0 + band, y0 + band, x1 - x0 - 2 * band, y1 - y0 - 2 * band);
  c.strokeStyle = GOLD; c.lineWidth = 0.5 * u; c.strokeRect(x0, y0, x1 - x0, y1 - y0); c.strokeRect(x0 + band, y0 + band, x1 - x0 - 2 * band, y1 - y0 - 2 * band);
  c.lineWidth = 0.22 * u; c.strokeRect(x0 - 1.2 * u, y0 - 1.2 * u, x1 - x0 + 2.4 * u, y1 - y0 + 2.4 * u);

  c.direction = "rtl"; c.textBaseline = "alphabetic"; c.fillStyle = INK; c.textAlign = "center";
  c.font = `${3.6 * u}px ${family}`; c.fillText(toArabicDigits(page), W / 2, H - 4.4 * u);
  if (!text) return;
  const first = text.ayat[0];
  c.fillStyle = GOLD; c.textAlign = "right"; c.fillText(`سورة ${getSurah(first.surah).ar}`, x1, 7.6 * u);
  c.textAlign = "left"; c.fillText(`الجزء ${toArabicDigits(juzOf(first.surah, first.ayah))}`, x0, 7.6 * u);

  // N9esmou l kelmat (3alama bo7dha b7al ۛ kat-b9a m3a l-kelma li 9bel-ha), w n-l9aw akber khett li kay-dkhol
  const L = x0 + band + 3 * u, R = x1 - band - 3 * u, T = y0 + band + 2 * u, B = y1 - band - 2 * u, width = R - L;
  const parts = text.ayat.map((a) => a.text.split(" ").reduce<string[]>((o, w) => { if (o.length && !/[\u0621-\u064A\u0671]/.test(w)) o[o.length - 1] += ` ${w}`; else o.push(w); return o; }, []));
  // L-3ard kay-tbe3 l-9ias d l-khett: 9iyas wa7ed (100px) w darb, machi measureText f kol mou7awala
  c.font = `100px ${family}`; const wide = new Map<string, number>(); parts.forEach((p) => p.forEach((t) => { if (!wide.has(t)) wide.set(t, c.measureText(t).width / 100); }));
  const flow = (fs: number): Row[] => {
    const rows: Row[] = [], gap = fs * 0.2; let line: Word[] = [], at = 0;
    const push = (last: boolean) => { if (line.length) rows.push({ kind: "text", words: line, last }); line = []; at = 0; };
    text.ayat.forEach((a, k) => {
      if (a.ayah === 1) { push(true); rows.push({ kind: "head", surah: a.surah }); if (a.surah !== 1 && a.surah !== 9) rows.push({ kind: "basmala" }); }
      const list: Word[] = parts[k].map((t) => ({ text: t, w: wide.get(t)! * fs, g: a.g }));
      list.push({ text: "", w: fs * 1.12, g: a.g, mark: a.ayah });
      list.forEach((w) => { if (at + w.w > width && !(w.mark && at + w.w < width + gap)) push(false); line.push(w); at += w.w + gap; });
    });
    push(true);
    return rows;
  };
  const LEAD = 1.86, cost = (r: Row) => (r.kind === "head" ? 1.28 : 1);
  let lo = 2.4 * u, hi = 7.2 * u;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (flow(m).reduce((s, r) => s + cost(r), 0) * m * LEAD <= B - T) lo = m; else hi = m; }
  const fs = lo, rows = flow(fs), units = rows.reduce((s, r) => s + cost(r), 0), lead = Math.min((B - T) / units, fs * 2.25);
  let y = T + Math.max(0, (B - T - lead * units) / 2);
  for (const r of rows) {
    const rh = lead * cost(r), base = y + rh * 0.5 + fs * 0.26;
    if (r.kind === "head") {
      const g = c.createLinearGradient(0, y, 0, y + rh); g.addColorStop(0, "#14634a"); g.addColorStop(1, "#0b3f2d");
      c.fillStyle = g; c.fillRect(L, y + rh * 0.08, width, rh * 0.84); c.strokeStyle = GOLD; c.lineWidth = 0.4 * u; c.strokeRect(L, y + rh * 0.08, width, rh * 0.84);
      c.lineWidth = 0.2 * u; c.strokeRect(L + u, y + rh * 0.08 + u, width - 2 * u, rh * 0.84 - 2 * u);
      c.fillStyle = "#e2c37c"; star(c, L + 5 * u, y + rh / 2, 2 * u); c.fill(); star(c, R - 5 * u, y + rh / 2, 2 * u); c.fill();
      c.textAlign = "center"; c.fillStyle = "#f8ecc9"; c.font = `${fs}px ${family}`; c.fillText(`سورة ${getSurah(r.surah).ar}`, W / 2, base);
    } else if (r.kind === "basmala") { c.textAlign = "center"; c.fillStyle = INK; c.font = `${fs}px ${family}`; c.fillText(text.basmala, W / 2, base); }
    else {
      const sum = r.words.reduce((s, w) => s + w.w, 0), n = r.words.length, tight = fs * 0.2, room = n > 1 ? (width - sum) / (n - 1) : 0, gap = r.last || room > fs * 1.6 ? tight : room;
      const all = sum + gap * (n - 1); let x = r.last ? R - (width - all) / 2 : R;
      // Chrit d dow t7t l-aya li wsselti liha
      let a = -1, b = -1, cur = x;
      r.words.forEach((w) => { if (w.g === mark) { if (a < 0) a = cur; b = cur - w.w; } cur -= w.w + gap; });
      if (a >= 0) { const hl = c.createLinearGradient(0, y, 0, y + rh); hl.addColorStop(0.08, "rgba(236, 190, 92, 0)"); hl.addColorStop(0.3, "rgba(236, 190, 92, 0.62)"); hl.addColorStop(0.72, "rgba(236, 190, 92, 0.62)"); hl.addColorStop(0.96, "rgba(236, 190, 92, 0)"); c.fillStyle = hl; c.fillRect(b - tight, y, a - b + 2 * tight, rh); }
      c.textAlign = "right"; c.font = `${fs}px ${family}`;
      for (const w of r.words) {
        if (w.mark) {
          const cx = x - w.w / 2, cy = y + rh * 0.5, rr = fs * 0.5;
          c.fillStyle = w.g === mark ? "#0f4a35" : "#fbf1d6"; c.strokeStyle = GOLD; c.lineWidth = 0.32 * u; star(c, cx, cy, rr); c.fill(); c.stroke();
          c.save(); c.textAlign = "center"; c.fillStyle = w.g === mark ? "#f8ecc9" : "#7a5a1e"; c.font = `${fs * (w.mark > 99 ? 0.4 : 0.48)}px ${family}`; c.fillText(toArabicDigits(w.mark), cx, cy + fs * 0.13); c.restore();
        } else { c.fillStyle = INK; c.fillText(w.text, x, base); }
        x -= w.w + gap;
      }
    }
    y += rh;
  }
  c.strokeStyle = SOFT;
};
/** Nefs jouj sfe7at m-9ablin: l-fardiya f l-imin */
export const spreadOf = (page: number) => { const right = page % 2 ? page : page - 1; return { right: Math.max(1, right), left: Math.min(TOTAL_PAGES, right + 1) }; };
