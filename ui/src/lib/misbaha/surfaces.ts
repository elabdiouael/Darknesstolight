// L-blassa fin m7tout t-tasbi7: sejjada / rkham / khchab / rmel / fada2 — m-rsouma b Canvas 2D (bla images),
// m-lowna 3la 7sab l-ambiance. Nefs r-rsem l 3D (texture) w l 2D (background).
import type { TasbihThemeDef } from "@/lib/misbahaStyle";

export type SurfaceId = "sajjada" | "marble" | "wood" | "sand" | "space";
export const SURFACES: SurfaceId[] = ["sajjada", "marble", "wood", "sand", "space"];

type RGB = [number, number, number];
const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
/** Random tabt (nefs r-rsem kol merra) */
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

const star8 = (g: CanvasRenderingContext2D, x: number, y: number, r: number, k = 0.7654) => {
  g.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * k : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath();
};
/** 9aws dyal l-mi7rab (madi) */
const mihrab = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  const sp = h * 0.24;
  g.beginPath();
  g.moveTo(x, y + h); g.lineTo(x, y + sp);
  g.bezierCurveTo(x, y + sp * 0.42, x + w * 0.3, y + sp * 0.34, x + w / 2, y);
  g.bezierCurveTo(x + w * 0.7, y + sp * 0.34, x + w, y + sp * 0.42, x + w, y + sp);
  g.lineTo(x + w, y + h); g.closePath();
};
/** Khyout / 7boub: noise khfif fo9 kolchi */
const grain = (g: CanvasRenderingContext2D, w: number, h: number, amt: number, thread: boolean) => {
  const n = 128, c = document.createElement("canvas"); c.width = c.height = n;
  const q = c.getContext("2d")!, im = q.createImageData(n, n), r = rng(91);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = (i / n) | 0, t = thread ? ((x + (y & 1 ? 1 : 0)) % 3 === 0 ? -0.55 : 0.15) + (y % 2 ? -0.2 : 0.1) : 0;
    const v = 128 + (r() - 0.5) * 150 + t * 90;
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255 * amt;
  }
  q.putImageData(im, 0, 0);
  g.save(); g.globalCompositeOperation = "overlay"; g.fillStyle = g.createPattern(c, "repeat")!; g.fillRect(0, 0, w, h); g.restore();
};

/** Zerbiya: 7achiya b njoum, mi7rab, w wrid — l-qalb dyalha khawi (tma kay-kon t-tasbi7) */
const sajjada = (g: CanvasRenderingContext2D, w: number, h: number, th: TasbihThemeDef) => {
  const ac = hex(th.accent), bg = hex(th.bg[0]);
  const field = mix(mix(bg, ac, 0.17), [18, 10, 8], 0.12), deep = mix(field, [0, 0, 0], 0.45), gold: RGB = [204, 164, 84], ivory: RGB = [226, 208, 170];
  const band = mix(mix(bg, ac, 0.3), [96, 20, 24], th.id === "nour" || th.id === "rawda" || th.id === "zumurrud" ? 0.12 : 0.04);
  g.fillStyle = css(deep); g.fillRect(0, 0, w, h);
  const u = w / 100;
  // 7wachi
  g.fillStyle = css(band); g.fillRect(3 * u, 3 * u, w - 6 * u, h - 6 * u);
  g.strokeStyle = css(gold, 0.75); g.lineWidth = 0.55 * u;
  for (const m of [3, 4.4, 13, 14.2]) g.strokeRect(m * u, m * u, w - 2 * m * u, h - 2 * m * u);
  const step = 8.6 * u, inner = 8.7 * u;
  const motif = (x: number, y: number, i: number) => {
    star8(g, x, y, 3 * u); g.fillStyle = css(i % 2 ? gold : ivory, 0.62); g.fill();
    star8(g, x, y, 1.9 * u); g.fillStyle = css(deep, 0.95); g.fill();
    g.beginPath(); g.arc(x, y, 0.75 * u, 0, 7); g.fillStyle = css(i % 2 ? ivory : gold, 0.85); g.fill();
  };
  const nx = Math.round((w - 2 * inner) / step), ny = Math.round((h - 2 * inner) / step);
  for (let i = 0; i <= nx; i++) { const x = inner + ((w - 2 * inner) * i) / nx; motif(x, inner, i); motif(x, h - inner, i); }
  for (let i = 1; i < ny; i++) { const y = inner + ((h - 2 * inner) * i) / ny; motif(inner, y, i); motif(w - inner, y, i); }
  // Qalb + mi7rab
  const x0 = 15 * u, y0 = 15 * u, iw = w - 30 * u, ih = h - 30 * u;
  g.fillStyle = css(deep); g.fillRect(x0, y0, iw, ih);
  g.save(); g.beginPath(); g.rect(x0, y0, iw, ih); g.clip();
  // Zakhrafa f l-qnat (fo9 l-9aws)
  g.strokeStyle = css(gold, 0.26); g.lineWidth = 0.32 * u;
  for (let y = y0; y < y0 + ih * 0.3; y += 6.4 * u) for (let x = x0; x <= x0 + iw + 1; x += 6.4 * u) { star8(g, x, y, 3.2 * u); g.stroke(); }
  mihrab(g, x0 + 2.4 * u, y0 + 4 * u, iw - 4.8 * u, ih); g.fillStyle = css(field); g.fill();
  g.strokeStyle = css(gold, 0.85); g.lineWidth = 0.7 * u; g.stroke();
  mihrab(g, x0 + 4 * u, y0 + 6.6 * u, iw - 8 * u, ih); g.strokeStyle = css(ivory, 0.3); g.lineWidth = 0.3 * u; g.stroke();
  // Medaillon khfif f l-west
  const cx = w / 2, cy = h / 2;
  for (const [r, a] of [[25, 0.12], [22.6, 0.08], [15, 0.09]] as const) { star8(g, cx, cy, r * u); g.strokeStyle = css(gold, a + 0.06); g.lineWidth = 0.4 * u; g.stroke(); }
  g.restore();
  grain(g, w, h, 0.34, true);
};

const marble = (g: CanvasRenderingContext2D, w: number, h: number, th: TasbihThemeDef) => {
  const ac = hex(th.accent), bg = hex(th.bg[0]), r = rng(37);
  const base = mix(mix(bg, ac, 0.07), [14, 16, 20], 0.35);
  g.fillStyle = css(base); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    const x = r() * w, y = r() * h, R = (0.1 + r() * 0.26) * w, q = g.createRadialGradient(x, y, 0, x, y, R), c = r() > 0.5 ? mix(base, ac, 0.2) : mix(base, [0, 0, 0], 0.6);
    q.addColorStop(0, css(c, 0.3)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(0, 0, w, h);
  }
  // 3ro9: b l-wan dheb / byed, kay-t-fer3ou
  const vein = (x: number, y: number, a: number, lw: number, n: number, c: RGB, o: number) => {
    for (let i = 0; i < n; i++) {
      const nx = x + Math.cos(a) * w * 0.022, ny = y + Math.sin(a) * w * 0.022;
      g.strokeStyle = css(c, o * (0.55 + r() * 0.45)); g.lineWidth = lw * (0.6 + r() * 0.8);
      g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      x = nx; y = ny; a += (r() - 0.5) * 0.7; lw *= 0.985;
      if (lw > 0.7 && r() < 0.045) vein(x, y, a + (r() - 0.5) * 1.8, lw * 0.5, (n - i) * 0.6 | 0, c, o * 0.7);
    }
  };
  g.lineCap = "round";
  for (let i = 0; i < 7; i++) vein(r() * w, r() * h * 0.3, 0.6 + r() * 0.9, w * 0.0026, 70, mix([214, 176, 98], ac, 0.18), 0.38);
  for (let i = 0; i < 10; i++) vein(r() * w, r() * h, r() * 6, w * 0.0016, 46, [226, 230, 238], 0.2);
  grain(g, w, h, 0.05, false);
};

const wood = (g: CanvasRenderingContext2D, w: number, h: number, th: TasbihThemeDef) => {
  const r = rng(53), ac = hex(th.accent), n = 5, pw = w / n;
  for (let k = 0; k < n; k++) {
    const base = mix(mix([58, 33, 18], [36, 20, 12], r()), ac, 0.05);
    g.save(); g.beginPath(); g.rect(k * pw, 0, pw, h); g.clip();
    g.fillStyle = css(base); g.fillRect(k * pw, 0, pw, h);
    const cx = (k + 0.2 + r() * 0.6) * pw, f = 1.5 + r() * 2, ph = r() * 7;
    for (let i = -46; i < 46; i++) {
      g.strokeStyle = css(r() > 0.6 ? [128, 80, 42] : [14, 7, 4], 0.1 + r() * 0.22); g.lineWidth = w * (0.0008 + r() * 0.0024);
      g.beginPath();
      for (let y = 0; y <= h; y += h / 40) { const q = y / h, b = Math.sin(q * f + ph) * 0.12 + Math.sin(q * f * 2.7 + ph * 2) * 0.03; g.lineTo(cx + (i / 46) * pw * (0.9 + b * Math.sign(i) * 3) + b * pw, y); }
      g.stroke();
    }
    g.restore();
    g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(k * pw - w * 0.0014, 0, w * 0.0028, h);
    g.fillStyle = "rgba(255,210,150,0.07)"; g.fillRect(k * pw + w * 0.0014, 0, w * 0.002, h);
  }
  grain(g, w, h, 0.12, false);
};

/** Rmel m-mchet: dwayer 7awl t-tasbi7 (jardin zen, b l-lil) */
const sand = (g: CanvasRenderingContext2D, w: number, h: number, th: TasbihThemeDef) => {
  const ac = hex(th.accent), base = mix(mix([112, 84, 56], hex(th.bg[0]), 0.42), ac, 0.06);
  const im = g.createImageData(w, h), r = rng(17), cx = w / 2, cy = h / 2, sc = w / 26;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x - cx) / sc, dy = (y - cy) / sc, d = Math.hypot(dx, dy * 0.97);
    const warp = Math.sin(dx * 0.5 + 1) * 0.12 + Math.sin(dy * 0.6) * 0.1;
    // Khtout: ma3nda slope -> d-dow mn l-fo9 l-iser
    const s = Math.cos((d + warp) * 7.4) * ((-dx * 0.7 + dy * -0.7) / (d + 0.6)) * (d < 1.6 ? d / 1.6 : 1);
    const v = 1 + s * 0.42 + (r() - 0.5) * 0.3, i = (y * w + x) * 4;
    im.data[i] = base[0] * v; im.data[i + 1] = base[1] * v; im.data[i + 2] = base[2] * v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
};

/** [3erd, toul] f l-monde 3D · px dyal texture · "rug" = 7wachi 7a9i9iyin (bla fade) */
export const SURFACE_SIZE: Record<Exclude<SurfaceId, "space">, { world: [number, number]; px: [number, number]; rug?: boolean }> = {
  sajjada: { world: [10.4, 15.6], px: [1024, 1536], rug: true },
  marble: { world: [30, 30], px: [1024, 1024] },
  wood: { world: [30, 30], px: [1024, 1024] },
  sand: { world: [26, 26], px: [1024, 1024] },
};

export const paintSurface = (id: Exclude<SurfaceId, "space">, th: TasbihThemeDef, scale = 1): HTMLCanvasElement => {
  const [pw, ph] = SURFACE_SIZE[id].px, c = document.createElement("canvas");
  c.width = Math.round(pw * scale); c.height = Math.round(ph * scale);
  const g = c.getContext("2d")!;
  ({ sajjada, marble, wood, sand })[id](g, c.width, c.height, th);
  return c;
};
