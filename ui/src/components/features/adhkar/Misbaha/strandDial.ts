// T-tasbi7 2D (canvas): nefs l-khit w nefs l-7abbat dyal 3D (atlas m-tboukh f bake.ts), b drawImage bark.
// L-boucle kat-dour GHIR mli chi 7aja kat-t7errek (~0.5 s mor kol lamsa) -> 0 khdma mli l-page wa9fa.
import { ANGLES, bakeBeads, type Atlas, type BeadAtlas } from "@/components/three/FocusSanctuary3D/bake";
import { BEADS, SEP_SLOTS, SLOTS, createPhase, createStrand, slotOfBead, type StrandPoint, type StrandPose } from "@/lib/misbaha/strand";
import { SURFACE_SIZE, paintSurface, type SurfaceId } from "@/lib/misbaha/surfaces";
import type { BeadKind, TasbihThemeDef } from "@/lib/misbahaStyle";

const TAU = Math.PI * 2;
/** Nos l-3erd dyal l-canvas b l-we7da dyal l-khit (ring = 3) */
const HALF = 4.15;

const blob = (rgb: string) => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, `rgba(${rgb},1)`); q.addColorStop(0.42, `rgba(${rgb},0.7)`); q.addColorStop(0.75, `rgba(${rgb},0.16)`); q.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return c;
};
const rgbOf = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const shade = (hex: string, k: number) => { const c = rgbOf(hex).map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))); return `rgb(${c.join(",")})`; };

export interface DialStyle { kind: BeadKind; color: string; theme: TasbihThemeDef; pose: StrandPose; surface: SurfaceId }

export const createStrandDial = (ground: HTMLCanvasElement, top: HTMLCanvasElement, first: DialStyle, count0: number) => {
  const g = top.getContext("2d")!, strand = createStrand(), phase = createPhase(count0);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dark = blob("0,0,0"), p: StrandPoint = { x: 0, y: 0, z: 0, tx: 1, ty: 0 };
  let st = first, glow = blob(rgbOf(st.theme.accent).join(",")), skin: BeadAtlas | null = null, lit = 0, size = 0, dpr = 1, k = 1, seen = false, raf = 0, last = 0, bakeT = 0;
  let dirA = 0, dirV = 0, dirT = 0, swing = 0, swingV = 0, fresh = true;

  const sprite = (a: Atlas, x: number, y: number, ang: number, s = 1) => {
    // Zawya l-9riba f l-atlas + l-ba9i b rotate (<= 5.6 daraja)
    const t = ((ang / TAU) * ANGLES + ANGLES * 8), i = Math.round(t), d = ((t - i) / ANGLES) * TAU, f = i % ANGLES, w = a.span * strand.pitch * k * s;
    g.save(); g.translate(x, y); g.rotate(-d);
    g.drawImage(a.canvas, (f % 8) * a.cell, ((f / 8) | 0) * a.cell, a.cell, a.cell, -w / 2, -w / 2, w, w);
    g.restore();
  };
  const plain = (x: number, y: number, color: string, r: number) => {
    const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    q.addColorStop(0, shade(color, 0.6)); q.addColorStop(0.5, color); q.addColorStop(1, shade(color, -0.6));
    g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  };

  const draw = () => {
    const c = size * dpr / 2, P = strand.pitch * k, hang = st.pose === "hang", vis = phase.vis, X = (x: number) => c + x * k, Y = (y: number) => c - y * k;
    g.clearRect(0, 0, top.width, top.height);
    // Dell
    const sx = (hang ? 0.4 : 0.2) * P, sy = (hang ? 0.6 : 0.28) * P, sw = P * 1.62;
    g.globalAlpha = st.surface === "space" ? 0 : hang ? 0.4 : 0.62;
    for (let s = 0; s < SLOTS; s++) { strand.at(strand.along(s, vis), p); g.drawImage(dark, X(p.x) + sx - sw / 2, Y(p.y) + sy - sw / 2, sw, sw); }
    g.globalAlpha = 1;
    // Khit
    g.beginPath();
    for (let i = 0; i <= 120; i++) { strand.at((i / 120) * strand.length, p); g.lineTo(X(p.x), Y(p.y)); }
    g.lineJoin = "round"; g.strokeStyle = shade(st.color, -0.55); g.lineWidth = P * 0.15; g.stroke(); g.strokeStyle = shade(st.color, 0.3); g.lineWidth = P * 0.05; g.stroke();
    // Chahid + chorraba
    strand.at(strand.along(0, vis), p);
    const ix = p.x, iy = p.y, a0 = Math.atan2(p.ty, p.tx) - Math.PI / 2;
    dirT = hang ? Math.atan2(Math.sin(a0) * 0.55 - 1, Math.cos(a0) * 0.55) : a0 - 0.7;
    if (fresh) { dirA = dirT; fresh = false; }
    const u = strand.pitch, l = 2.66 * u, ca = Math.cos(dirA), sa = Math.sin(dirA), bx = ix + ca * l, by = iy + sa * l;
    let hb = (-Math.PI / 2 - dirA) % TAU; if (hb < -Math.PI) hb += TAU; if (hb > Math.PI) hb -= TAU;
    const bend = (hang ? hb * 0.9 : -1.05) + swing, T = 2.5 * u;
    const strandLine = (off: number, len: number, extra: number) => {
      const e = bend + extra, a1 = dirA + e * 0.45, a2 = dirA + e, w1 = off * 0.27 * u, w2 = off * 0.36 * u;
      const mx = bx + Math.cos(a1) * len * 0.5 - Math.sin(a1) * w1, my = by + Math.sin(a1) * len * 0.5 + Math.cos(a1) * w1;
      const ex = bx + Math.cos(a1) * len * 0.5 + Math.cos(a2) * len * 0.5 - Math.sin(a2) * w2, ey = by + Math.sin(a1) * len * 0.5 + Math.sin(a2) * len * 0.5 + Math.cos(a2) * w2;
      const sx0 = bx - sa * off * 0.12 * u, sy0 = by + ca * off * 0.12 * u;
      g.moveTo(X(sx0), Y(sy0)); g.quadraticCurveTo(X(mx * 1.06 - ex * 0.03 - sx0 * 0.03), Y(my * 1.06 - ey * 0.03 - sy0 * 0.03), X(ex), Y(ey));
    };
    g.lineCap = "round";
    if (st.surface !== "space") {
      g.save(); g.translate(sx * 0.9, sy * 0.9); g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = P * 0.5; g.beginPath(); strandLine(0, T, 0); g.stroke();
      g.lineWidth = P * 0.55; g.beginPath(); g.moveTo(X(ix), Y(iy)); g.lineTo(X(bx), Y(by)); g.stroke(); g.restore();
    }
    const N = 30, tones = [shade(st.color, -0.55), shade(st.color, -0.2), shade(st.color, 0.22)];
    for (let q = 0; q < 3; q++) {
      g.beginPath(); g.strokeStyle = tones[q]; g.lineWidth = P * (q === 0 ? 0.09 : 0.055);
      for (let i = q; i < N; i += 3) { const o = ((i * 0.618) % 1) * 2 - 1; strandLine(o, T * (0.93 + ((i * 37) % 11) / 90), (((i * 0.37) % 1) - 0.5) * 0.12); }
      g.stroke();
    }
    if (skin) sprite(skin.imam, X(ix), Y(iy), dirA); else plain(X(ix), Y(iy), "#d9a93e", P * 0.45);
    // Dow ta7t l-7abba d daba
    if (lit > 0) { strand.at(strand.along(slotOfBead(lit - 1), vis), p); const w = P * 3.8; g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.4; g.drawImage(glow, X(p.x) - w / 2, Y(p.y) - w / 2, w, w); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
    const put = (slot: number, a: Atlas | undefined, color: string) => {
      strand.at(strand.along(slot, vis), p);
      if (a) sprite(a, X(p.x), Y(p.y), Math.atan2(p.ty, p.tx) - Math.PI / 2, 1 + p.z * 0.25); else plain(X(p.x), Y(p.y), color, P * 0.48);
    };
    for (const s of SEP_SLOTS) put(s, skin?.sep, "#d9a93e");
    for (let j = 0; j < BEADS; j++) put(slotOfBead(j), j === lit - 1 ? skin?.now : j < lit ? skin?.done : skin?.bead, j < lit ? "#e0b04a" : st.color);
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    const hit = phase.step(dt);
    if (hit) {
      const s = strand.along(phase.phase % SLOTS, phase.phase); strand.at(s, p);
      strand.kick(s, (-p.tx * 1.5 + p.ty * 1.1) * hit, (-p.ty * 1.5 - p.tx * 1.1) * hit, 0.8 * hit, 2);
    }
    const a = strand.step(dt), hang = st.pose === "hang";
    let e = (dirT - dirA) % TAU; if (e < -Math.PI) e += TAU; if (e > Math.PI) e -= TAU;
    const n = Math.ceil(dt / 0.016), h = dt / n;
    for (let i = 0; i < n; i++) {
      const acc = (hang ? 60 : 130) * e - (hang ? 7 : 15) * dirV;
      dirV += acc * h; dirA += dirV * h; e -= dirV * h; swingV += (-46 * swing - 5.5 * swingV - acc * 0.16) * h; swing = Math.max(-1.1, Math.min(1.1, swing + swingV * h));
    }
    draw();
    if (seen && (a || !phase.resting || Math.abs(dirV) + Math.abs(swingV) + Math.abs(e) + Math.abs(swing) > 0.02)) raf = requestAnimationFrame(frame); else last = 0;
  };
  /** Kay-fay9 l-boucle; ila reduced-motion: kolchi nichan l l-blassa dyalo */
  const wake = () => {
    if (!size || !seen) return;
    if (still) { if (!phase.held) for (let i = 0; i < 6; i++) phase.step(0.4); fresh = true; draw(); return; }
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const bake = (wait: number) => {
    window.clearTimeout(bakeT);
    bakeT = window.setTimeout(() => {
      if (!seen || !size) return;
      skin = bakeBeads(st.kind, st.color, Math.ceil((strand.pitch * k) / 6) * 6) ?? skin;
      wake();
    }, wait);
  };
  const paintGround = () => {
    if (!size) return;
    const px = Math.round(size * dpr); ground.width = ground.height = px;
    const q = ground.getContext("2d")!;
    if (st.surface === "space") return;
    const def = SURFACE_SIZE[st.surface], src = paintSurface(st.surface, st.theme, st.surface === "sand" ? 0.75 : 1);
    // L-kadr: l-west dyal l-blassa (zerbiya: 3erdha kaml)
    const w = def.rug ? src.width : Math.round((src.width / def.world[0]) * 13);
    q.drawImage(src, (src.width - w) / 2, (src.height - w) / 2, w, w, 0, 0, px, px);
    const v = q.createRadialGradient(px * 0.45, px * 0.42, px * 0.1, px / 2, px / 2, px * 0.74);
    v.addColorStop(0, "rgba(255,226,170,0.12)"); v.addColorStop(0.55, "rgba(0,0,0,0.14)"); v.addColorStop(1, "rgba(0,0,0,0.72)");
    q.fillStyle = v; q.fillRect(0, 0, px, px);
  };
  const place = () => { strand.setPose(st.pose, st.pose === "hang" ? 2.5 : st.pose === "laid" ? 2.95 : 2.9, st.pose === "hang" ? 3.05 : st.pose === "laid" ? 2.82 : 2.9); fresh = true; };
  place();

  const ro = new ResizeObserver(() => {
    const s = top.clientWidth; if (!s || s === size) return;
    size = s; dpr = Math.min(2.5, Math.max(1, window.devicePixelRatio || 1)); k = (s * dpr) / 2 / HALF;
    top.width = top.height = Math.round(s * dpr);
    if (seen) { paintGround(); fresh = true; wake(); bake(60); }
  });
  ro.observe(top);
  let painted = false;
  const io = new IntersectionObserver(([en]) => {
    seen = en.isIntersecting;
    if (!seen) return;
    if (!painted && size) { painted = true; paintGround(); bake(60); }
    wake();
  }, { rootMargin: "300px" });
  io.observe(top);

  /** Pixel dakhel l-canvas -> we7dat dyal l-khit */
  const local = (x: number, y: number): [number, number] => { const r = top.getBoundingClientRect(); return [((x - r.left) / r.width * 2 - 1) * HALF, (1 - (y - r.top) / r.height * 2) * HALF]; };
  return {
    setCount(count: number, forward: boolean) { phase.set(count, forward); lit = count <= 0 ? 0 : ((count - 1) % BEADS) + 1; wake(); },
    setStyle(s: DialStyle) {
      const o = st; st = s;
      if (o.theme.id !== s.theme.id) glow = blob(rgbOf(s.theme.accent).join(","));
      if (o.pose !== s.pose) place();
      if (seen && (o.surface !== s.surface || o.theme.id !== s.theme.id)) paintGround();
      if (o.kind !== s.kind || o.color !== s.color) bake(o.kind !== s.kind ? 0 : 110);
      wake();
    },
    pull(v: number) { phase.pull(v); wake(); },
    release() { phase.release(); wake(); },
    strum(x: number, y: number, dx: number, dy: number) {
      const [lx, ly] = local(x, y), [s, d] = strand.nearest(lx, ly);
      if (d < 0.8 && !still) { strand.kick(s, Math.max(-14, Math.min(14, dx)) * 0.16, Math.max(-14, Math.min(14, -dy)) * 0.16, 0.2, 2.4); wake(); }
    },
    destroy() { cancelAnimationFrame(raf); window.clearTimeout(bakeT); ro.disconnect(); io.disconnect(); seen = false; },
  };
};
export type StrandDial = ReturnType<typeof createStrandDial>;
