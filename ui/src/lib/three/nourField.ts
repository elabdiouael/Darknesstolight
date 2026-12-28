// L-fizya dyal "Jidar n-Nour" (CPU, bla WebGL): chno kay-w9e3 l l-7it mli l-yed kat-douz 3lih.
//  1. Toub  : grille sghira dyal ressorts (membrane). Kat-t-jebbed m3a l-7araka, kat-t-mewwej b l-click, kat-rje3 b chwiya.
//  2. 7rara : fin dazet l-yed kay-b9a d-dow ~1 s ("atar"), b l-lon li kanet fih l-yed (kol cellule kat-fekker f lonha).
//  3. Trous : kol najma / salib 3endha 7alt-ha (ch7al m-7loula, ch7al dayra), b ressort. Texture torique 32x32 (l-id modulo 32).
// ~1000 cellule + ~100 moubba3 f kol frame = 0.1 ms. Mli kolchi hani, l-grille kat-n3es (0 7sab, 0 upload).

export const TILES = 32;
const CELL = 34;              // px CSS dyal cellule
const TAU8 = Math.PI / 4;     // najma dyal 8: 45° = nefs ch-chkel

export interface Hand { x: number; y: number; z: number; r: number; vx: number; vy: number; /** lon d-dow (0..1) */ c: readonly [number, number, number] }
export interface FieldInput {
  hands: Hand[];                                            // l-yed
  offX: number; offY: number; tile: number;                 // l-chebbak
  ring: { x: number; y: number; r: number; w: number };     // mouja dyal d-dow
  t: number; dawn: number; lift: number; calm: number;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const hash = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

export const createNourField = (alive: boolean, reduced: boolean) => {
  let W = 1, H = 1, gw = 2, gh = 2, n = 4;
  let ux = new Float32Array(4), uy = ux, vx = ux, vy = ux, heat = ux, red = ux, green = ux, blue = ux;
  let cloth = new Uint8Array(16), tint = new Uint8Array(16);
  let asleep = false, dir = 0;
  const live = { x: 0, y: 0, w: 0, h: 0 };

  const N2 = TILES * TILES;
  const tiles = new Uint8Array(N2 * 4);
  const keyI = new Int32Array(N2).fill(1 << 30), keyJ = new Int32Array(N2);
  const th = new Float32Array(N2), tv = new Float32Array(N2), os = new Float32Array(N2), osv = new Float32Array(N2), oc = new Float32Array(N2), ocv = new Float32Array(N2);

  const resize = (w: number, h: number) => {
    if (w === W && h === H) return false;
    W = w; H = h;
    gw = clamp(Math.round(w / CELL), 6, 72); gh = clamp(Math.round(h / CELL), 6, 56); n = gw * gh;
    ux = new Float32Array(n); uy = new Float32Array(n); vx = new Float32Array(n); vy = new Float32Array(n); heat = new Float32Array(n);
    red = new Float32Array(n); green = new Float32Array(n); blue = new Float32Array(n);
    cloth = new Uint8Array(n * 4); tint = new Uint8Array(n * 4);
    asleep = false;
    return true;
  };

  /** Cellules li f da2ira r 7da (x, y) — f(index, dx, dy, masafa²) */
  const around = (x: number, y: number, r: number, f: (k: number, dx: number, dy: number, d2: number) => void) => {
    const cw = W / gw, ch = H / gh, gx = (x + W / 2) / cw - 0.5, gy = (y + H / 2) / ch - 0.5;
    const i0 = Math.max(0, Math.ceil(gx - r / cw)), i1 = Math.min(gw - 1, Math.floor(gx + r / cw));
    const j0 = Math.max(0, Math.ceil(gy - r / ch)), j1 = Math.min(gh - 1, Math.floor(gy + r / ch));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i - gx) * cw, dy = (j - gy) * ch, d2 = dx * dx + dy * dy;
      if (d2 < r * r) f(j * gw + i, dx, dy, d2);
    }
  };

  /** Click / lamsa: d-darba kat-dfe3 t-toub l berra, w l-mouja kat-mchi bo7dha */
  const strike = (x: number, y: number, power: number) => {
    if (reduced) return;
    asleep = false;
    const r0 = 95;
    around(x, y, r0 * 2.4, (k, dx, dy, d2) => {
      const d = Math.sqrt(d2) + 1, a = (power * 1500 * (d / r0) * Math.exp(-d2 / (r0 * r0))) / d;
      vx[k] += dx * a; vy[k] += dy * a;
    });
  };

  const fabric = (dt: number, hands: Hand[]) => {
    let on = false;
    for (const h of hands) if (h.z > 0.02) on = true;
    if (!on && asleep) { live.w = live.h = 0; return false; }

    const steps = Math.min(5, Math.max(1, Math.ceil(dt * 90))), s = Math.min(dt, 0.055) / steps;
    const C = 420, K = 96, D = Math.exp(-7.4 * s); // l-mouja kat-mout 9rib mn l-yed: l-ba9i d l-7it ma kay-t7errek-ch
    let peak = 0;
    if (!reduced) for (let q = 0; q < steps; q++) {
      for (const h of hands) {
        if (h.z <= 0.02) continue;
        const R = h.r * 0.95, sp = Math.hypot(h.vx, h.vy), lim = sp > 1700 ? 1700 / sp : 1;
        const px = h.vx * lim * 2.6 * h.z * s, py = h.vy * lim * 2.6 * h.z * s, lens = 36 * K * h.z * s;
        around(h.x, h.y, R * 1.5, (k, dx, dy, d2) => {
          const e = Math.exp(-d2 / (R * R * 0.32)), l = (lens * e * 2.2) / R;
          vx[k] += px * e + dx * l; vy[k] += py * e + dy * l;
        });
      }
      for (let j = 0, k = 0; j < gh; j++) {
        const up = j < gh - 1 ? gw : 0, dn = j > 0 ? -gw : 0;
        for (let i = 0; i < gw; i++, k++) {
          const l = i > 0 ? -1 : 0, r = i < gw - 1 ? 1 : 0, x = ux[k], y = uy[k];
          vx[k] = (vx[k] + (C * (ux[k + l] + ux[k + r] + ux[k + up] + ux[k + dn] - 4 * x) - K * x) * s) * D;
          vy[k] = (vy[k] + (C * (uy[k + l] + uy[k + r] + uy[k + up] + uy[k + dn] - 4 * y) - K * y) * s) * D;
        }
      }
      for (let k = 0; k < n; k++) { ux[k] = clamp(ux[k] + vx[k] * s, -62, 62); uy[k] = clamp(uy[k] + vy[k] * s, -62, 62); }
    }

    // 7rara: kat-tla3 dghya, kat-ghber b chwiya
    const fall = Math.exp(-dt * (alive ? 1.25 : 1)), rise = 1 - Math.exp(-dt * 11);
    for (let k = 0; k < n; k++) heat[k] *= fall;
    for (const h of hands) {
      if (h.z <= 0.02) continue;
      const q = 1 / (h.r * h.r * 0.42);
      around(h.x, h.y, h.r * 1.5, (k, _x, _y, d2) => { 
        const v = h.z * Math.exp(-d2 * q), up = v > heat[k] ? (v - heat[k]) * (reduced ? 1 : rise) : 0;
        heat[k] += up;
        const m = Math.min(1, Math.max(up / (heat[k] + 1e-4), v * rise * 0.5)); // cellule barda: l-lon jdid nichan; skhouna: kay-t-khellet
        red[k] += (h.c[0] - red[k]) * m; green[k] += (h.c[1] - green[k]) * m; blue[k] += (h.c[2] - blue[k]) * m;
      });
    }

    let bi0 = gw, bi1 = -1, bj0 = gh, bj1 = -1;
    for (let k = 0, o = 0; k < n; k++, o += 4) {
      // Racine f 8 bits: khotwa dyal 0.01 px 9rib mn 0 (r-rjou3 l l-blasa na3em), 0.6 px mli l-7araka kbira
      const x = ux[k], y = uy[k], v = heat[k];
      cloth[o] = 128.5 + 127 * Math.sign(x) * Math.sqrt(Math.abs(x) / 64);
      cloth[o + 1] = 128.5 + 127 * Math.sign(y) * Math.sqrt(Math.abs(y) / 64);
      const b = Math.min(255, (v / 1.3) * 255);
      cloth[o + 2] = b; tint[o] = red[k] * b; tint[o + 1] = green[k] * b; tint[o + 2] = blue[k] * b;
      const a = Math.abs(x) + Math.abs(y) + (Math.abs(vx[k]) + Math.abs(vy[k])) * 0.05 + v * 8;
      if (a > peak) peak = a;
      if (a > 0.85) {
        const i = k % gw, j = (k / gw) | 0;
        if (i < bi0) bi0 = i; if (i > bi1) bi1 = i; if (j < bj0) bj0 = j; if (j > bj1) bj1 = j;
      }
    }
    // L-manti9a l-7ayya (px CSS, asl f l-9ent t-ta7tani l-iser): fin khass r-rasm f kol frame
    const cw = W / gw, ch = H / gh;
    if (bi1 < 0) live.w = live.h = 0;
    else { live.x = bi0 * cw; live.y = bj0 * ch; live.w = (bi1 - bi0 + 1) * cw; live.h = (bj1 - bj0 + 1) * ch; }
    asleep = !on && peak < 0.06;
    return true;
  };

  const lattice = (dt: number, { hands, offX, offY, tile, ring, t, dawn, lift, calm }: FieldInput) => {
    let sp = 0, sx = 0;
    for (const h of hands) { const v = Math.hypot(h.vx, h.vy) * Math.min(1, h.z); if (v > sp) { sp = v; sx = h.vx + h.vy * 0.6; } }
    dir += (clamp(sx / 160, -1, 1) - dir) * (1 - Math.exp(-5 * dt));
    const go = Math.min(1, sp / 260), drive = dir * (0.9 + Math.min(2.6, sp / 420));
    const cw = W / gw, ch = H / gh, d = Math.min(dt, 0.05);
    const i0 = Math.floor((-W / 2 - offX) / tile) - 1, i1 = Math.min(i0 + TILES - 1, Math.ceil((W / 2 - offX) / tile) + 1);
    const j0 = Math.floor((-H / 2 - offY) / tile) - 1, j1 = Math.min(j0 + TILES - 1, Math.ceil((H / 2 - offY) / tile) + 1);
    const breath = 0.24 - 0.12 * calm, rx = 1 / (tile * 1.1);

    let warm = 0; // 7rara f akhir no9ta: ghir l-yed kat-dewwer n-njoum (machi s-scroll)
    const want = (x: number, y: number, rnd: number, breathe: number) => {
      const gi = clamp(Math.floor((x + W / 2) / cw), 0, gw - 1), gj = clamp(Math.floor((y + H / 2) / ch), 0, gh - 1);
      warm = heat[gj * gw + gi] * 1.15;
      let o = warm + breathe * breath + lift;
      if (ring.w > 0.001) { const q = (Math.hypot(x - ring.x, y - ring.y) - ring.r) * rx; o += ring.w * 0.9 * Math.exp(-q * q); }
      const s = clamp((0.35 - y / H) / 0.85, 0, 1);
      o += dawn * 0.4 * s * s * (3 - 2 * s);
      return clamp(o * (0.7 + 0.6 * rnd), 0, 1);
    };

    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = (j & (TILES - 1)) * TILES + (i & (TILES - 1)), o = k * 4, x = i * tile + offX, y = j * tile + offY;
      const rnd = hash(i & 127, j & 127);
      const wv = Math.sin(i * 1.7 + t * 0.37 + 1.9 * Math.sin(j * 2.1 + t * 0.29)), br = clamp((wv - 0.45) / 0.5, 0, 1);
      const a = want(x, y, rnd, br), hot = warm, b = want(x + tile / 2, y + tile / 2, 1 - rnd, br);
      if (keyI[k] !== i || keyJ[k] !== j || reduced) { keyI[k] = i; keyJ[k] = j; th[k] = tv[k] = osv[k] = ocv[k] = 0; os[k] = a; oc[k] = b; }
      else {
        const st = 62 + 40 * rnd;
        osv[k] += ((a - os[k]) * st - osv[k] * 11.5) * d; os[k] += osv[k] * d;
        ocv[k] += ((b - oc[k]) * st - ocv[k] * 11.5) * d; oc[k] += ocv[k] * d;
        const hk = Math.min(1, hot * 1.3) * go;
        tv[k] += (hk * (drive - tv[k]) * 9 - (1 - 0.85 * hk) * (30 * Math.sin(8 * th[k]) / 8 + 6.4 * tv[k])) * d;
        th[k] += tv[k] * d; th[k] -= Math.floor(th[k] / TAU8) * TAU8;
      }
      tiles[o] = Math.round((th[k] / TAU8) * 256) & 255;
      tiles[o + 1] = clamp(os[k], 0, 1) * 255;
      tiles[o + 2] = clamp(oc[k], 0, 1) * 255;
      tiles[o + 3] = (alive ? 0.65 * rnd + 0.35 * br : br) * 255;
    }
  };

  return {
    resize, strike, tiles, live,
    get cloth() { return cloth; }, /** Lon x 7rara */ get tint() { return tint; }, get gw() { return gw; }, get gh() { return gh; }, get asleep() { return asleep; },
    /** Kay-rejje3 true ila l-grille t-beddlat (khass upload) */
    step: (dt: number, input: FieldInput) => { const moved = fabric(dt, input.hands); lattice(dt, input); return moved; },
  };
};
