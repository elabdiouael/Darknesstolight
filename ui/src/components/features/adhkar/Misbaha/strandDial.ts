// T-tasbi7 2D (canvas): nefs l-khit w nefs l-7abbat dyal 3D (atlas m-tboukh f bake.ts), b drawImage bark.
// L-boucle kat-dour GHIR mli chi 7aja kat-t7errek (~0.5 s mor kol lamsa) -> 0 khdma mli l-page wa9fa.
import { ANGLES, bakeBeads, type Atlas, type BeadAtlas } from "@/components/three/FocusSanctuary3D/bake";
import { BEADS, SEP_SLOTS, SLOTS, beadGlow, createFlow, createStrand, slotOfBead, type StrandPoint, type StrandPose } from "@/lib/misbaha/strand";
import { SURFACE_SIZE, paintSurface, type SurfaceId } from "@/lib/misbaha/surfaces";
import type { BeadKind, TasbihThemeDef } from "@/lib/misbahaStyle";

const TAU = Math.PI * 2;
/** Nos l-3erd dyal l-canvas b l-we7da dyal l-khit (ring = 3) */
const HALF = 4.05;
/** Nos l-3erd, nos l-3elw, centre (chahid + chorraba kay-khassehom blassa l-ta7t) */
const POSE_BOX: Record<StrandPose, [number, number, number]> = { laid: [3.16, 2.94, 0.5], ring: [3, 3, 0.5], lotus: [2.94, 2.94, 0.5], hang: [2.56, 2.62, 1] };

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
  const g = top.getContext("2d")!, strand = createStrand(), flow = createFlow(count0);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dark = blob("0,0,0"), p: StrandPoint = { x: 0, y: 0, z: 0, tx: 1, ty: 0 };
  let st = first, glow = blob(rgbOf(st.theme.accent).join(",")), skin: BeadAtlas | null = null, size = 0, dpr = 1, k = 1, seen = false, raf = 0, last = 0, bakeT = 0;
  let dirA = 0, dirV = 0, dirT = 0, swing = 0, swingV = 0, fresh = true, flash = 0, flashAt = 0;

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
    const c = size * dpr / 2, P = strand.pitch * k, hang = st.pose === "hang", X = (x: number) => c + x * k, Y = (y: number) => c - y * k;
    g.clearRect(0, 0, top.width, top.height);
    strand.lift(flow);
    // Dell
    const sx = (hang ? 0.4 : 0.2) * P, sy = (hang ? 0.6 : 0.28) * P, sw = P * 1.62;
    const deep = st.surface === "space" ? 0 : hang ? 0.4 : 0.62;
    for (let s = 0; s < SLOTS; s++) {
      strand.at(strand.along(s, flow.p[s]), p);
      // L-7abba li tel3at: dellha kay-b3ed, kay-kber w kay-chfaf
      const up = Math.min(1, p.z / (0.42 * strand.pitch)), w = sw * (1 + up * 0.22), off = 1 + up * 1.7;
      g.globalAlpha = deep * (1 - up * 0.3); g.drawImage(dark, X(p.x) + sx * off - w / 2, Y(p.y) + sy * off - w / 2, w, w);
    }
    g.globalAlpha = 1;
    // Khit
    g.beginPath();
    for (let i = 0; i <= 120; i++) { strand.at((i / 120) * strand.length, p); g.lineTo(X(p.x), Y(p.y)); }
    g.lineJoin = "round"; g.strokeStyle = shade(st.color, -0.55); g.lineWidth = P * 0.15; g.stroke(); g.strokeStyle = shade(st.color, 0.3); g.lineWidth = P * 0.05; g.stroke();
    // Chahid + chorraba
    strand.at(0, p);
    const ix = p.x, iy = p.y, a0 = Math.atan2(p.ty, p.tx) - Math.PI / 2;
    dirT = hang ? Math.atan2(Math.sin(a0) * 0.55 - 1, Math.cos(a0) * 0.55) : a0 - 0.88;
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
    // Dow ta7t l-7abba d daba (kay-tbe3ha) + dayl dyal nour mor l-7abba li kat-zle9
    g.globalCompositeOperation = "lighter";
    const shine = (s: number, w: number, al: number) => { strand.at(s, p); g.globalAlpha = Math.min(1, al); g.drawImage(glow, X(p.x) - w / 2, Y(p.y) - w / 2, w, w); };
    for (let j = 0; j < BEADS; j++) {
      const s = slotOfBead(j), v = flow.p[s];
      if (flow.turning) break;
      const now = beadGlow(flow, s)[0];
      if (now > 0.02) shine(strand.along(s, v), P * 3.6, 0.42 * now);
      if (v > 0.02 && v < 0.98) for (let i = 1; i <= 5; i++) { const b = v - i * 0.085; if (b > 0) shine(strand.along(s, b), P * (1.9 - i * 0.2), 0.42 * Math.sin(Math.PI * v) * (1 - i / 6)); }
    }
    if (flash > 0.02) { // wsoul: 7al9a sghira kat-t7ell
      strand.at(strand.along(flashAt, 1), p);
      g.globalAlpha = flash * 0.5; g.strokeStyle = st.theme.accent; g.lineWidth = P * 0.1 * flash; g.beginPath(); g.arc(X(p.x), Y(p.y), P * (0.62 + (1 - flash) * 0.95), 0, TAU); g.stroke();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const put = (slot: number, sep: boolean) => {
      strand.at(strand.along(slot, flow.p[slot]), p);
      const x = X(p.x), y = Y(p.y) - p.z * k * 0.3, ang = Math.atan2(p.ty, p.tx) - Math.PI / 2, sc = 1 + p.z * 0.55;
      if (sep) { if (skin) sprite(skin.sep, x, y, ang, sc); else plain(x, y, "#d9a93e", P * 0.48); return; }
      // L-lon kay-dkhol b chwiya m3a tri9 (mazal -> daba -> dazt)
      const [now, done] = beadGlow(flow, slot);
      if (!skin) { plain(x, y, now + done > 0.5 ? "#e0b04a" : st.color, P * 0.48 * sc); return; }
      if (now + done < 0.98) sprite(skin.bead, x, y, ang, sc);
      if (done > 0.02) { g.globalAlpha = now + done < 0.98 ? done : 1; sprite(skin.done, x, y, ang, sc); }
      if (now > 0.02) { g.globalAlpha = now; sprite(skin.now, x, y, ang, sc); }
      g.globalAlpha = 1;
    };
    for (const s of SEP_SLOTS) put(s, true);
    // L-7abbat li tel3in fo9 l-khrin: kay-t-rsmou l-lekher
    for (let q = 0; q < 2; q++) for (let j = 0; j < BEADS; j++) { const s = slotOfBead(j), v = flow.p[s]; if ((v > 0.01 && v < 0.99) === (q === 1)) put(s, false); }
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    const hit = flow.step(dt);
    flash *= Math.exp(-6.5 * dt);
    if (hit) { // L-lamsa: mouja sghira bark (chahid ma kay-t7errekch)
      flash = 1; flashAt = hit;
      const s = strand.along(hit, 1); strand.at(s, p);
      strand.kick(s, -p.tx * 0.5 + p.ty * 0.45, -p.ty * 0.5 - p.tx * 0.45, 0.25, 1.8);
    }
    const a = strand.step(dt), hang = st.pose === "hang";
    let e = (dirT - dirA) % TAU; if (e < -Math.PI) e += TAU; if (e > Math.PI) e -= TAU;
    const n = Math.ceil(dt / 0.016), h = dt / n;
    for (let i = 0; i < n; i++) {
      const acc = (hang ? 60 : 130) * e - (hang ? 7 : 15) * dirV;
      dirV += acc * h; dirA += dirV * h; e -= dirV * h; swingV += (-46 * swing - 5.5 * swingV - acc * 0.16) * h; swing = Math.max(-1.1, Math.min(1.1, swing + swingV * h));
    }
    draw();
    if (seen && (a || !flow.resting || flash > 0.02 || Math.abs(dirV) + Math.abs(swingV) + Math.abs(e) + Math.abs(swing) > 0.02)) raf = requestAnimationFrame(frame); else last = 0;
  };
  /** Kay-fay9 l-boucle; ila reduced-motion: kolchi nichan l l-blassa dyalo */
  const wake = () => {
    if (!size || !seen) return;
    if (still) { if (flow.held) flow.step(0.1); else flow.jump(); flash = 0; fresh = true; draw(); return; }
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
  const place = () => { const [hx, hy, cy] = POSE_BOX[st.pose]; strand.setPose(st.pose, hx, hy, cy); fresh = true; };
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
    setCount(count: number, forward: boolean) { flow.set(count, forward); wake(); },
    setStyle(s: DialStyle) {
      const o = st; st = s;
      if (o.theme.id !== s.theme.id) glow = blob(rgbOf(s.theme.accent).join(","));
      if (o.pose !== s.pose) place();
      if (seen && (o.surface !== s.surface || o.theme.id !== s.theme.id)) paintGround();
      if (o.kind !== s.kind || o.color !== s.color) bake(o.kind !== s.kind ? 0 : 110);
      wake();
    },
    pull(v: number) { flow.pull(v); wake(); },
    release() { flow.release(); wake(); },
    commit() { flow.commit(); wake(); },
    strum(x: number, y: number, dx: number, dy: number) {
      const [lx, ly] = local(x, y), [s, d] = strand.nearest(lx, ly);
      if (d < 0.8 && !still) { strand.kick(s, Math.max(-14, Math.min(14, dx)) * 0.16, Math.max(-14, Math.min(14, -dy)) * 0.16, 0.2, 2.4); wake(); }
    },
    destroy() { cancelAnimationFrame(raf); window.clearTimeout(bakeT); ro.disconnect(); io.disconnect(); seen = false; },
  };
};
export type StrandDial = ReturnType<typeof createStrandDial>;
