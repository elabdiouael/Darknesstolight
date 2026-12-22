// Moteur dyal t-tasbi7 l-7a9i9i (partagé bin 3D "Khalwa" w 2D): khit m-sdoud + 33 7abba + 2 fwasel + chahid.
//  - CHAHID TABET f blasto (s = 0). L-7abbat m-lass9in, w kayn FRAGH wa7ed f l-khit: kol tasbi7a, GHIR l-7abba li f
//    l-bab kat-zle9 b chwiya mn blasstha l l-blassa l-khra (createFlow), w l-fragh kay-dour m3a t-tasbi7.
//  - L-khit 3endo inertie: mouja kat-mchi fih mli kat-lemso (équation d'onde amortie, ~72 no9ta = walou f l-CPU).
//  - Pur (bla Three, bla DOM): x l-limen, y l-fo9, z l jihat l-3in.

export const BEADS = 33;
/** Chahid (0) + 33 7abba + 2 fwasel (12 w 24) */
export const SLOTS = 36;
export const SEP_SLOTS = [12, 24];
/** L-fragh (b 7abbat) */
const GAP = 3.4;
const M = 72;

/** 7abba j (0..32) -> slot */
export const slotOfBead = (j: number) => 1 + j + (j >= 11 ? 1 : 0) + (j >= 22 ? 1 : 0);
/** Akhir slot li daz mli l-3add = count (0 = 7ta wa7ed) */
export const slotOfCount = (count: number) => (count <= 0 ? 0 : slotOfBead((count - 1) % BEADS));

export type StrandPose = "laid" | "hang" | "ring" | "lotus";
export const POSES: StrandPose[] = ["laid", "hang", "ring", "lotus"];

const TAU = Math.PI * 2;
/** Chkel dyal kol waḍ3iya: t = 0 l-ta7t f l-west, kay-mchi l-limen -> fo9 -> l-iser */
const shape = (pose: StrandPose, t: number, hx: number, hy: number): [number, number] => {
  const a = t - Math.PI / 2;
  if (pose === "hang") {
    // Dem3a: madya fo9 (mn l-mesmar) w mdawra l-ta7t
    const w = Math.pow(Math.abs(Math.cos(t / 2)), 0.72);
    return [hx * 1.16 * Math.sin(t) * w, -hy * Math.cos(t)];
  }
  if (pose === "lotus") { const r = 1 + 0.065 * Math.cos(8 * t); return [hx * r * Math.cos(a), hy * r * Math.sin(a)]; }
  if (pose === "ring") return [hx * Math.cos(a), hy * Math.sin(a)];
  // M7touta: bayda 7orra, machi mqadda (b7al li 7ettitiha b yeddik)
  return [
    hx * (Math.cos(a) + 0.03 * Math.sin(2 * a + 0.6) + 0.022 * Math.cos(3 * a)),
    hy * (Math.sin(a) + 0.026 * Math.cos(2 * a) - 0.02 * Math.sin(3 * a + 0.8)),
  ];
};

export interface StrandPoint { x: number; y: number; z: number; tx: number; ty: number }

export const createStrand = () => {
  const rx = new Float32Array(M), ry = new Float32Array(M), soft = new Float32Array(M);
  const ox = new Float32Array(M), oy = new Float32Array(M), oz = new Float32Array(M);
  const vx = new Float32Array(M), vy = new Float32Array(M), vz = new Float32Array(M);
  let L = 1, pitch = 1, pose: StrandPose = "ring", energy = 0;
  // L-7abba li kat-zle9 kat-hezz l-khit m3aha (7edba sghira): blassa + 3elw
  const BM = 6, bs = new Float32Array(BM), bh = new Float32Array(BM);
  let bn = 0;

  /** cy = centre dyal l-khit (l-fo9 chwiya: l-blassa dyal ch-chorraba) */
  const setPose = (p: StrandPose, hx: number, hy: number, cy = 0) => {
    pose = p;
    const N = 720, px = new Float32Array(N + 1), py = new Float32Array(N + 1), acc = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      [px[i], py[i]] = shape(p, (i / N) * TAU, hx, hy);
      py[i] += cy;
      if (i) acc[i] = acc[i - 1] + Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
    }
    L = acc[N];
    pitch = L / (SLOTS + GAP);
    for (let k = 0, i = 0; k < M; k++) {
      const s = (k / M) * L;
      while (i < N - 1 && acc[i + 1] < s) i++;
      const f = (s - acc[i]) / Math.max(1e-6, acc[i + 1] - acc[i]);
      rx[k] = px[i] + (px[i + 1] - px[i]) * f;
      ry[k] = py[i] + (py[i + 1] - py[i]) * f;
      // M3ell9a: fo9 chadd f l-mesmar, l-ta7t merkhi. M7touta: chahid t9il (kay-b9a f blasto)
      const d0 = Math.min(k, M - k);
      soft[k] = p === "hang" ? Math.max(0.02, Math.min(1, (hy + cy - ry[k]) / (2 * hy))) : 1 - 0.85 * Math.exp(-(d0 * d0) / 8);
    }
  };

  /** Slot -> masafa 3la l-khit. done: 0 = mazal (mor l-fragh) .. 1 = dazt (9bel l-fragh) */
  const along = (slot: number, done: number) => (slot <= 0 ? 0 : slot + GAP * (1 - done)) * pitch;

  const out: StrandPoint = { x: 0, y: 0, z: 0, tx: 1, ty: 0 };
  /** Blassa + jiha f s (Catmull-Rom) */
  const at = (s: number, o: StrandPoint = out) => {
    let u = ((s / L) % 1) * M;
    if (u < 0) u += M;
    const i1 = Math.floor(u) % M, f = u - Math.floor(u);
    const i0 = (i1 + M - 1) % M, i2 = (i1 + 1) % M, i3 = (i1 + 2) % M;
    const f2 = f * f, f3 = f2 * f;
    const a = -0.5 * f3 + f2 - 0.5 * f, b = 1.5 * f3 - 2.5 * f2 + 1, c = -1.5 * f3 + 2 * f2 + 0.5 * f, d = 0.5 * f3 - 0.5 * f2;
    const da = -1.5 * f2 + 2 * f - 0.5, db = 4.5 * f2 - 5 * f, dc = -4.5 * f2 + 4 * f + 0.5, dd = 1.5 * f2 - f;
    const x0 = rx[i0] + ox[i0], x1 = rx[i1] + ox[i1], x2 = rx[i2] + ox[i2], x3 = rx[i3] + ox[i3];
    const y0 = ry[i0] + oy[i0], y1 = ry[i1] + oy[i1], y2 = ry[i2] + oy[i2], y3 = ry[i3] + oy[i3];
    o.x = a * x0 + b * x1 + c * x2 + d * x3;
    o.y = a * y0 + b * y1 + c * y2 + d * y3;
    o.z = oz[i1] + (oz[i2] - oz[i1]) * f;
    for (let b = 0; b < bn; b++) {
      let q = Math.abs((((s - bs[b]) % L) + L) % L); q = Math.min(q, L - q) / pitch;
      if (q < 3.2) o.z += bh[b] * pitch * Math.exp(-(q * q) / 1.5);
    }
    const tx = da * x0 + db * x1 + dc * x2 + dd * x3, ty = da * y0 + db * y1 + dc * y2 + dd * y3;
    const n = Math.hypot(tx, ty) || 1;
    o.tx = tx / n; o.ty = ty / n;
    return o;
  };

  /** 7edbat dyal had l-frame (mn flow) */
  const lift = (flow: Flow) => {
    bn = 0;
    for (let k = SLOTS - 1; k > 0 && bn < BM; k--) {
      const v = flow.p[k];
      if (v > 0.01 && v < 0.99 && !flow.turning) { bs[bn] = along(k, v); bh[bn++] = (SEP_SLOTS.includes(k) ? 0.2 : 0.42) * Math.sin(Math.PI * v); }
    }
  };

  /** Daf3a f no9ta (s) — l-mouja kat-mchi f l-khit */
  const kick = (s: number, fx: number, fy: number, fz: number, width = 3) => {
    const c = (((s / L) % 1) + 1) % 1 * M;
    for (let k = 0; k < M; k++) {
      let d = Math.abs(k - c); d = Math.min(d, M - d);
      const w = Math.exp(-(d * d) / (2 * width * width)) * soft[k];
      if (w < 0.01) continue;
      vx[k] += fx * w; vy[k] += fy * w; vz[k] += fz * w;
    }
    energy = 1;
  };
  /** A9reb no9ta f l-khit l (x, y) -> [s, masafa] */
  const nearest = (x: number, y: number): [number, number] => {
    let best = 0, bd = Infinity;
    for (let k = 0; k < M; k++) { const d = Math.hypot(rx[k] + ox[k] - x, ry[k] + oy[k] - y); if (d < bd) { bd = d; best = k; } }
    return [(best / M) * L, bd];
  };

  const sub = (dt: number) => {
    const hang = pose === "hang";
    const T = 620, K = hang ? 26 : 95, C = hang ? 2.6 : 9;
    let e = 0;
    for (let k = 0; k < M; k++) {
      const a = (k + M - 1) % M, b = (k + 1) % M, kk = K / (hang ? 0.25 + soft[k] : soft[k]);
      vx[k] += (T * (ox[a] + ox[b] - 2 * ox[k]) - kk * ox[k] - C * vx[k]) * dt;
      vy[k] += (T * (oy[a] + oy[b] - 2 * oy[k]) - kk * oy[k] - C * vy[k]) * dt;
      vz[k] += (T * (oz[a] + oz[b] - 2 * oz[k]) - K * oz[k] - C * 1.4 * vz[k]) * dt;
    }
    for (let k = 0; k < M; k++) {
      ox[k] += vx[k] * dt; oy[k] += vy[k] * dt; oz[k] += vz[k] * dt;
      if (oz[k] < 0) { oz[k] = 0; if (vz[k] < 0) vz[k] *= -0.25; } // l-ard
      e = Math.max(e, Math.abs(vx[k]) + Math.abs(vy[k]) + Math.abs(vz[k]), 8 * (Math.abs(ox[k]) + Math.abs(oy[k])));
    }
    energy = e;
  };
  /** Kat-rejje3 true ila l-khit mazal kay-t7errek */
  const step = (dt: number) => {
    if (energy < 0.004) return false;
    const n = Math.max(1, Math.min(6, Math.ceil(dt / 0.0125)));
    for (let i = 0; i < n; i++) sub(dt / n);
    return true;
  };

  return { setPose, along, at, lift, kick, nearest, step, get length() { return L; }, get pitch() { return pitch; }, get pose() { return pose; } };
};
export type Strand = ReturnType<typeof createStrand>;

/** Slot dyal l-7abba li jaya mor `slot` (l-fasel kay-douz m3aha); 0 = dawra kamla */
const nextSlot = (slot: number) => (slot >= SLOTS - 1 ? 0 : SEP_SLOTS.includes(slot + 1) ? slot + 2 : slot + 1);
/** Sor3a dyal t-tzli9 (~0.45 s l 7abba) */
const W = 11;

/** 7arakat l-7abbat: kol 7abba 3endha t9eddom dyalha (0 = mazal, 1 = dazt).
 *  - Tasbi7a: 7abba we7da kat-mchi b lin (ressort critique: bda rtab, wsoul rtab, bla ma t-n9ez). Tasbi7 sri3 = bezzaf d l-7abbat
 *    f nefs l-wa9t, kol we7da mor khetha (bla ma chi 7araka t-t9ta3).
 *  - Dawra kamlat: l-7abba l-lakhra katwsel, mn ba3d ga3 l-7abbat kay-rej3ou b mouja we7da w kat-bda dawra jdida. */
export const createFlow = (count: number) => {
  const p = new Float32Array(SLOTS), goal = new Float32Array(SLOTS), vel = new Float32Array(SLOTS), wait = new Float32Array(SLOTS);
  let cur = slotOfCount(count), then = 0, turn: 0 | 1 | 2 = 0, hold = 0, rest = true, held = false, drag = 0, early = false, last = cur;
  for (let k = 0; k < SLOTS; k++) p[k] = goal[k] = k <= cur ? 1 : 0;

  const aim = (slot: number, gapIn: number, gapOut: number) => {
    let i = 0;
    for (let k = 1; k < SLOTS; k++) if (k <= slot && goal[k] < 1) { goal[k] = 1; wait[k] = gapIn * i++; }
    i = 0;
    for (let k = SLOTS - 1; k > slot; k--) if (goal[k] > 0) { goal[k] = 0; wait[k] = gapOut * i++; }
    rest = false;
  };

  return {
    /** T9eddom dyal kol slot (0..1) */
    p,
    /** L-3add tbeddel. forward = tasbi7a, sinon reset / tbeddil dyal l-3add */
    set(next: number, forward: boolean) {
      const slot = slotOfCount(next);
      if (early) { early = false; if (slot === cur) return; }
      if (forward && turn) { then = slot; return; }
      if (forward && slot <= cur) {
        // Dawra kamlat: l-7abba l-lakhra, mn ba3d l-moujat r-rjou3
        const n = nextSlot(cur);
        if (n) aim(n, 0, 0);
        last = n || cur; turn = 1; then = cur = slot; hold = 0.16; rest = false;
        return;
      }
      turn = 0; cur = slot;
      aim(slot, forward ? 0 : 0.012, 0.007);
    },
    /** Jer b l-asbe3: 0..1 mn l-7abba l-jaya */
    pull(v: number) { drag = v; held = true; rest = false; },
    release() { held = false; rest = false; },
    /** L-jer kemmel 7abba (+1 m9boula): kat-kemmel tri9ha bla ma t-tsenna React */
    commit() {
      held = false;
      const n = turn ? 0 : nextSlot(cur);
      if (n) { aim(n, 0, 0); cur = n; early = true; }
    },
    /** -> slot li yallah wsel (0 = walou) */
    step(dt: number): number {
      if (rest) return 0;
      let landed = 0, busy = false;
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n, pullK = held && !turn ? nextSlot(cur) : 0;
      for (let i = 0; i < n; i++) {
        busy = false;
        for (let k = 1; k < SLOTS; k++) {
          if (pullK && k > cur && k <= pullK) { const o = p[k]; p[k] += (drag - o) * (1 - Math.exp(-26 * h)); vel[k] = (p[k] - o) / h; busy = true; continue; }
          const g = goal[k];
          if (p[k] === g && vel[k] === 0) continue;
          busy = true;
          if (wait[k] > 0) { wait[k] -= h; continue; }
          // Nichan chwiya mor l-blassa: l-7abba kat-lmes b rtouba (machi dayl li ma kay-salich)
          const w = turn === 2 ? 17 : W, over = g > 0 ? 1.05 : -0.05;
          vel[k] += (w * w * (over - p[k]) - 2 * w * vel[k]) * h;
          p[k] += vel[k] * h;
          if (g > 0 ? p[k] >= 1 : p[k] <= 0) { p[k] = g; vel[k] = 0; wait[k] = 0; if (g > 0) landed = k; }
          // 7ta 7abba ma kat-douz fo9 khetha
          if (k > 1 && p[k] > p[k - 1]) { p[k] = p[k - 1]; if (vel[k] > vel[k - 1]) vel[k] = vel[k - 1]; }
        }
        if (turn && !busy) {
          if (turn === 1) { hold -= h; if (hold <= 0 || then) { turn = 2; aim(0, 0, 0.0045); } }
          else { turn = 0; aim(then, 0.07, 0); cur = then; }
          busy = true;
        }
      }
      if (!busy && !held) rest = true;
      return landed;
    },
    /** Kolchi nichan l blasto (reduced motion) */
    jump() {
      if (held) return;
      if (turn) { turn = 0; cur = then; aim(cur, 0, 0); }
      p.set(goal); vel.fill(0); wait.fill(0); rest = true;
    },
    /** Slot dyal l-7abba d daba */
    get now() { return turn ? last : cur; },
    get next() { return nextSlot(cur); },
    get turning() { return turn === 2; },
    get resting() { return rest; },
    get held() { return held; },
  };
};
export type Flow = ReturnType<typeof createFlow>;
/** L-lon dyal l-7abba mn t-t9eddom: ch7al "daba" (dowaya) w ch7al "dazt" */
export const beadGlow = (flow: Flow, slot: number): [now: number, done: number] => {
  const n = nextSlot(slot), a = flow.p[slot], b = n && !flow.turning ? flow.p[n] : 0;
  return [a * (1 - b), a * b];
};
