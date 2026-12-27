"use client";

// "Khayt d dhab": s-scroll kay-khiyyet l-page. Jouj khyout (sfifa d l-qeftan) kay-kherjo mn najma fo9 kol 3onwan, kay-rasmo
// 9ews 3la l-9ism, kay-hebto m3a jnabo, w kay-tla9aw f n-najma li mouraha: t-tchi3el, khtout l-3onwan kay-kherjo, w mouja d d-dow kat-douz f z-zellige.
//  - L-khayt m-rsoum merra wa7da (SVG tabet). "L-khiyyata" = jouj transforms m3aksin (chrjem kay-hbet, l-khayt kay-b9a f blassto) -> 0 rsim f kol frame.
//  - Mor l-cartes (z-index -1): l-khayt kay-dkhol ta7thom w kay-kherj mn l-jiha lakhra.
//  - Page wa9fa / niveau khfif: l-khayt kaml, bla 7araka.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isCalm } from "@/lib/motionPref";
import { clamp01, smooth } from "@/lib/motion/scrub";
import { strikeNour } from "@/lib/three/nourMood";
import styles from "./GoldThread.module.css";

type Pt = [number, number]; // [b3id mn l-west, y]
interface Band { y: number; h: number; d: string }
interface Sewn { w: number; h: number; left: number; bands: Band[]; sides: string; knots: number[]; line: Pt[] }

/** Ness d l-khayt (l-imin), l-qte3 dyal kol 9ism: [kherja mn n-najma x2, l-jenb (mestaqim), rjou3 l n-najma x2]. Dima habet (y kay-tla3 ghir) -> x wa7da l kol y */
const sew = (a: number, b: number, W: number, k: number): Pt[][] => {
  const y = (v: number) => (v < 0 ? b : a) + v * k;
  return [
    [[0, a], [2, y(8)], [W * 0.08, y(13)], [W * 0.2, y(14)]],
    [[W * 0.2, y(14)], [W * 0.62, y(16)], [W, y(18)], [W, y(72)]],
    [[W, y(72)], [W, y(72)], [W, y(-72)], [W, y(-72)]],
    [[W, y(-72)], [W, y(-18)], [W * 0.62, y(-16)], [W * 0.2, y(-14)]],
    [[W * 0.2, y(-14)], [W * 0.08, y(-13)], [2, y(-8)], [0, b]],
  ];
};
const bez = (p: Pt[], t: number, i: 0 | 1) => { const u = 1 - t; return u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]; };
const n = (v: number) => v.toFixed(1);
/** 3erd l-jenb (px): l-khayt f l-west dyalo */
const EDGE = 16;

const measure = (page: HTMLElement): Sewn | null => {
  const top = (el: HTMLElement) => { let y = 0; for (let e: HTMLElement | null = el; e && e !== page; e = e.offsetParent as HTMLElement | null) y += e.offsetTop; return y; };
  const heads = [...page.querySelectorAll<HTMLElement>("[data-gate]")];
  if (!heads.length) return null;
  const last = heads[heads.length - 1].parentElement!, half = (parseFloat(getComputedStyle(page).rowGap) || 58) / 2, k = Math.min(1.7, half / 29);
  const pad = Math.max(0, (document.documentElement.clientWidth - page.offsetWidth) / 2);
  const mx = Math.round(page.offsetWidth / 2 + Math.min(20, pad / 2)) + EDGE / 2, W = mx - EDGE / 2;
  const knots = [...heads.map((h) => top(h) - half), top(last) + last.offsetHeight + half].map(Math.round);
  const cuts = knots.slice(1).map((b, i) => sew(knots[i], b, W, k));
  const path = (list: Pt[][]) => [1, -1].map((s) => `M${n(mx + s * list[0][0][0])} ${n(list[0][0][1])}` + list.map((c) => `C${c.slice(1).map(([x, y]) => `${n(mx + s * x)} ${n(y)}`).join(" ")}`).join("")).join("");
  const reach = Math.ceil(72 * k);
  // Kol najma: chrit sghir (l-9ews li ja w li ghadi). L-jnab: jouj chrayet r9a9 -> l-GPU ma kay-khdem ghir fin kayn l-khayt
  const bands = knots.map((y, i) => ({ y: y - reach, h: reach * 2, d: path([...(i ? cuts[i - 1].slice(3) : []), ...(i < cuts.length ? cuts[i].slice(0, 2) : [])]) }));
  const sides = cuts.map((c) => `M${EDGE / 2} ${n(c[2][0][1])}V${n(c[2][3][1])}`).join("");
  const line: Pt[] = [];
  cuts.forEach((cs) => cs.forEach((c, i) => { const N = i === 2 ? 1 : 18; for (let j = line.length ? 1 : 0; j <= N; j++) line.push([bez(c, j / N, 0), bez(c, j / N, 1)]); }));
  return { w: mx * 2, h: knots[knots.length - 1] + 4, left: Math.round(page.offsetWidth / 2 - mx), bands, sides, knots, line };
};

const Cord = ({ d }: { d: string }) => <><path className={styles.cord} d={d} /><path className={styles.stitch} d={d} /><path className={styles.beads} d={d} /></>;

/** Khatim (najma d 8 d r-rous) */
const STAR = "M20 1l5.6 13.4L39 20l-13.4 5.6L20 39l-5.6-13.4L1 20l13.4-5.6zM6.6 6.6L20 12l13.4-5.4L28 20l5.4 13.4L20 28 6.6 33.4 12 20z";

export const GoldThread = ({ live }: { live: boolean }) => {
  const root = useRef<HTMLDivElement>(null), pane = useRef<HTMLDivElement>(null), ink = useRef<HTMLDivElement>(null);
  const lights = useRef<(HTMLElement | null)[]>([]), stars = useRef<(HTMLElement | null)[]>([]);
  const [geo, setGeo] = useState<Sewn | null>(null);

  // L-9yas: ghir mli toul / 3erd l-page kay-tbeddel
  useLayoutEffect(() => {
    const page = root.current?.parentElement;
    if (!page) return;
    let key = "";
    const ro = new ResizeObserver(() => { const g = measure(page), k = g ? g.w + g.knots.join() : ""; if (k !== key) { key = k; setGeo(g); } });
    ro.observe(page);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const page = root.current?.parentElement, clip = pane.current, thread = ink.current;
    if (!live || !geo || !page || !clip || !thread) return;
    const { h, knots, line } = geo, first = knots[0], end = knots[knots.length - 1], mid = page.offsetWidth / 2, calm = isCalm();
    const heads = [...page.querySelectorAll<HTMLElement>("[data-gate]")];
    const doc = document.documentElement, y0 = page.getBoundingClientRect().top + window.scrollY, vh = window.innerHeight, max = Math.max(1, doc.scrollHeight - vh);
    const lit = knots.map(() => false);
    let raf = 0, then = 0, cur = -1, at = 1, px = 0, py = 0, speed = 0, fresh = true;

    const draw = (now: number) => {
      raf = 0;
      const dt = then ? Math.min(0.05, (now - then) / 1000) : 0.016, sy = window.scrollY;
      then = now;
      // D-dow kay-b9a f t-tolt l-ta7tani d l-écran; f nihayt l-page kay-hbet 7ta l l-akher najma
      const goal = Math.min(end, Math.max(first - 40, sy - y0 + vh * (0.7 + 0.32 * smooth(sy, max - vh * 0.7, max))));
      if (cur < 0) cur = goal;
      cur += (goal - cur) * (1 - Math.exp(-dt * 9));
      if (Math.abs(goal - cur) < 0.4) cur = goal;
      const y = Math.max(first, cur);

      while (at < line.length - 1 && line[at][1] < y) at++;
      while (at > 1 && line[at - 1][1] > y) at--;
      const [xa, ya] = line[at - 1], [xb, yb] = line[at], x = xa + (xb - xa) * clamp01((y - ya) / Math.max(0.01, yb - ya));
      clip.style.transform = `translate3d(0,${n(y - h)}px,0)`;
      thread.style.transform = `translate3d(0,${n(h - y)}px,0)`;

      // Jouj dwaw f ras l-khyout: ch7al ma sra3, ch7al ma twal d-dil
      const dx = x - px, dy = y - py;
      speed += ((fresh ? 0 : Math.min(1, Math.hypot(dx, dy) / dt / 1500)) - speed) * 0.35;
      const turn = Math.atan2(yb - ya, xb - xa) * (180 / Math.PI) + (dy < 0 ? 180 : 0), on = cur > first && y < end ? 1 : 0;
      lights.current.forEach((el, i) => {
        if (!el) return;
        const side = i ? -1 : 1;
        el.style.transform = `translate3d(${n(mid + side * x)}px,${n(y)}px,0) rotate(${n(side > 0 ? turn : 180 - turn)}deg)`;
        el.style.opacity = String(on);
        if (!calm) (el.firstElementChild as HTMLElement).style.transform = `scaleX(${(0.12 + speed * 0.88).toFixed(3)})`;
      });
      px = x; py = y;

      knots.forEach((k, i) => {
        const now = cur >= k - 1;
        if (now === lit[i]) return;
        lit[i] = now;
        stars.current[i]?.toggleAttribute("data-lit", now);
        heads[i]?.toggleAttribute("data-lit", now);
        const seen = k + y0 - sy;
        if (now && !fresh && !calm && seen > 0 && seen < vh) strikeNour(doc.clientWidth / 2, seen);
      });
      fresh = false;
      if (cur !== goal || speed > 0.01) raf = requestAnimationFrame(draw); else then = 0;
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
    heads.forEach((e) => { e.dataset.gate = "sew"; });
    window.addEventListener("scroll", ask, { passive: true });
    ask();
    return () => {
      window.removeEventListener("scroll", ask); cancelAnimationFrame(raf);
      heads.forEach((e) => { e.dataset.gate = ""; e.removeAttribute("data-lit"); });
      clip.style.transform = thread.style.transform = "";
    };
  }, [live, geo]);

  return (
    <div ref={root} className={styles.root} data-live={live || undefined} aria-hidden>
      {geo && (
        <>
          <div ref={pane} className={styles.pane} style={{ left: geo.left, width: geo.w, height: geo.h }}>
            <div ref={ink} className={styles.ink}>
              {[0, geo.w - EDGE].map((x) => <svg key={x} style={{ left: x }} width={EDGE} height={geo.h}><Cord d={geo.sides} /></svg>)}
              {geo.bands.map((b) => <svg key={b.y} style={{ top: b.y }} width={geo.w} height={b.h} viewBox={`0 ${b.y} ${geo.w} ${b.h}`}><Cord d={b.d} /></svg>)}
            </div>
          </div>
          {live && [0, 1].map((i) => <span key={i} ref={(el) => { lights.current[i] = el; }} className={styles.light}><i /><b /></span>)}
          {geo.knots.map((y, i) => (
            <span key={i} ref={(el) => { stars.current[i] = el; }} className={styles.knot} style={{ top: y }} data-lit={live ? undefined : ""}>
              <svg viewBox="0 0 40 40"><path d={STAR} /><circle cx="20" cy="20" r="3.4" /></svg>
            </span>
          ))}
        </>
      )}
    </div>
  );
};
