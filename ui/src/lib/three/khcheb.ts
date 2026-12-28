// L-khcheb, l-jeld, n-n7as: textures m-rssouma f canvas (bla 7tta telechargement) li kay-khdem biha l-khizana (khatma) w l-lou7 (7ifd).
import { CanvasTexture, NoColorSpace, RGFormat, RedFormat, RepeatWrapping, SRGBColorSpace, Shape, Texture } from "three";
import { mix } from "./kit";

export type C2D = CanvasRenderingContext2D;
export const sheet = (w: number, h: number, draw: (c: C2D) => void, o: { srgb?: boolean; aniso?: number; repeat?: [number, number]; /** 7ber / dhab: lon wa7ed (1 octet f blasst 4) */ mask?: boolean; /** Jouj alwan (R, G) */ duo?: boolean } = {}) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new CanvasTexture(cv); if (o.srgb !== false) t.colorSpace = SRGBColorSpace; t.anisotropy = o.aniso ?? 4;
  if (o.mask) { t.format = RedFormat; t.colorSpace = NoColorSpace; }
  if (o.duo) { t.format = RGFormat; t.colorSpace = NoColorSpace; }
  t.onUpdate = () => { cv.width = cv.height = 0; t.onUpdate = null; }; // rah f l-GPU: n-7erro l-canvas. Ila l-contexte t-khser (iOS), Table3D kay-3awed y-bni kolchi
  if (o.repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
};
/** Random tabet: nefs l-khcheb f kol merra */
export const dice = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export const star8 = (c: C2D, x: number, y: number, r: number, k = 0.765, turn = 0) => {
  c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2 + turn, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath();
};

/** 3er9 d l-khcheb (l-3erz), 3la t-toul dyal x wla y */
export const grain = (c: C2D, w: number, h: number, o: { base: string; dark: string; light: string; tall?: boolean; seed?: number; knots?: number }) => {
  const r = dice(o.seed ?? 7); c.save(); c.fillStyle = o.base; c.fillRect(0, 0, w, h); if (o.tall) { c.translate(w, 0); c.rotate(Math.PI / 2); [w, h] = [h, w]; }
  const knots = Array.from({ length: o.knots ?? 2 }, () => [r() * w, r() * h, h * (0.05 + r() * 0.07)]);
  for (let y = 0; y < h; y += 1.2 + r() * 3.4) {
    c.strokeStyle = r() > 0.36 ? o.dark : o.light; c.globalAlpha = 0.05 + r() * 0.2; c.lineWidth = 0.6 + r() * 2; c.beginPath(); const p = r() * 9, a = 2 + r() * 5;
    for (let x = 0; x <= w; x += w / 28) { let yy = y + Math.sin(x / (w * 0.21) + p) * a + Math.sin(x / (w * 0.07) + p * 3) * a * 0.25; for (const [kx, ky, kr] of knots) { const dx = (x - kx) / (kr * 3.2), dy = yy - ky; yy += Math.sign(dy || 1) * kr * Math.exp(-dx * dx) * Math.exp(-Math.abs(dy) / (kr * 2.4)); } c.lineTo(x, yy); } c.stroke();
  }
  for (const [x, y, k] of knots) { const g = c.createRadialGradient(x, y, 1, x, y, k); g.addColorStop(0, o.dark); g.addColorStop(1, "transparent"); c.globalAlpha = 0.75; c.fillStyle = g; c.beginPath(); c.ellipse(x, y, k * 1.25, k * 0.62, 0, 0, 7); c.fill(); }
  c.restore(); c.globalAlpha = 1;
};
export const CEDAR = { base: "#5a2d12", dark: "#1f0b03", light: "#9c5f2e" };

/** Khtout d l-girih (njoum b 8 + slib): `cell` px l kol najma. Kol kheTT = [x0, y0, x1, y1] */
export const girih = (w: number, h: number, cell: number) => {
  const out: number[][] = [], R = cell * 0.5, a = R * (Math.SQRT2 - 1);
  for (let y = 0; y <= Math.ceil(h / cell); y++) for (let x = 0; x <= Math.ceil(w / cell); x++) {
    const cx = x * cell, cy = y * cell; // khatem: jouj mrebb3at, w kheTTo kaykemmel l l-jar
    for (let i = 0; i < 8; i++) { const t0 = (i * Math.PI) / 4, rr = R * 0.56, ri = rr * 0.765; for (const t of [t0 - Math.PI / 8, t0 + Math.PI / 8]) out.push([cx + Math.cos(t0) * rr, cy + Math.sin(t0) * rr, cx + Math.cos(t) * ri, cy + Math.sin(t) * ri]); }
    for (const [sx, sy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const p = R * 0.56; out.push([cx + sx * p, cy + sy * p, cx + sx * R, cy + sy * R]); }
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = R * 0.56 * Math.SQRT1_2; out.push([cx + sx * p, cy + sy * p, cx + sx * R * 0.72, cy + sy * R * 0.72], [cx + sx * R * 0.72, cy + sy * R * 0.72, cx + sx * R, cy + sy * a], [cx + sx * R * 0.72, cy + sy * R * 0.72, cx + sx * a, cy + sy * R]); }
  }
  return out;
};
const strokes = (c: C2D, lines: number[][], lw: number, color: string, dx = 0, dy = 0) => { c.strokeStyle = color; c.lineWidth = lw; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); for (const [a, b, d, e] of lines) { c.moveTo(a + dx, b + dy); c.lineTo(d + dx, e + dy); } c.stroke(); };
/** Khcheb me7four: jouj textures (lon + 3ouloww) b nefs l-girih */
export const carved = (w: number, h: number, cell: number, o: { gold?: boolean; aniso?: number; frame?: number } = {}): { map: Texture; bump: Texture } => {
  const lines = girih(w, h, cell), lw = cell * 0.085, f = o.frame ?? 0, within = (c: C2D, d: () => void) => { c.save(); c.beginPath(); c.rect(f, f, w - 2 * f, h - 2 * f); c.clip(); d(); c.restore(); };
  const map = sheet(w, h, (c) => {
    grain(c, w, h, { ...CEDAR, tall: true, seed: 11, knots: 0 });
    within(c, () => { c.fillStyle = "rgba(16, 5, 1, 0.62)"; c.fillRect(0, 0, w, h); strokes(c, lines, lw * 1.9, "rgba(10, 3, 0, 0.55)", lw * 0.3, lw * 0.5); strokes(c, lines, lw * 1.25, "#6e3b18"); strokes(c, lines, lw * 0.8, o.gold ? "#d9a84a" : "#955a2a"); strokes(c, lines, lw * 0.24, o.gold ? "#fff0b8" : "#d39a5c", -lw * 0.2, -lw * 0.24); });
    if (f) { c.lineWidth = f * 0.16; c.strokeStyle = "rgba(14, 5, 1, 0.8)"; c.strokeRect(f, f, w - 2 * f, h - 2 * f); c.strokeStyle = "#c98d4f"; c.lineWidth = f * 0.07; c.strokeRect(f * 0.86, f * 0.86, w - 1.72 * f, h - 1.72 * f); }
  }, { aniso: o.aniso });
  const bump = sheet(w >> 1, h >> 1, (c) => { c.scale(0.5, 0.5); c.fillStyle = "#c8c8c8"; c.fillRect(0, 0, w, h); within(c, () => { c.fillStyle = "#303030"; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const q = i / 5, v = Math.round(mix(60, 235, q)); strokes(c, lines, lw * mix(1.7, 0.5, q), `rgb(${v},${v},${v})`); } }); }, { srgb: false, aniso: o.aniso });
  return { map, bump };
};

/** 9aws m-fsses (kol 9aws fihe `n` 7ajibat): khett b l-we7dat dyal l-3alam, mn l-imin l l-iser fo9 y0 */
export const foils = (s: Shape, x0: number, x1: number, y0: number, rise: number, n: number) => {
  const pts: [number, number][] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; pts.push([(x0 + x1) / 2 + (Math.cos(a) * (x1 - x0)) / 2, y0 + Math.sin(a) * rise]); }
  for (let i = 1; i <= n; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], mx = (ax + bx) / 2, my = (ay + by) / 2, nx = by - ay, ny = -(bx - ax), q = 0.42; s.quadraticCurveTo(mx + nx * q, my + ny * q, bx, by); }
};
