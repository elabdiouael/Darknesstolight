"use client";
// Canvas dyal l-mushaf 3D: three.js kay-t-telecharja ghir hna, l-boucle kat-wqef mli l-mushaf ma kaybanch,
// w s-sba3 (wla s-souris) kay-9leb l-wra9. L-canvas kay-t-crea f l-effect: m3a Activity / StrictMode kol merra context jdid.
import React, { useEffect, useImperativeHandle, useRef } from "react";
import { paintPage } from "@/lib/mushafPaint";
import { type Job, enqueue, hurry } from "@/lib/three/queue";
import { TOTAL_PAGES } from "@/lib/mushafPages";
import type { MushafScene } from "@/lib/three/mushaf3d";
import styles from "./KhatmaStage.module.css";

export interface MushafHandle { open: (v: number) => void; /** false: l-mushaf mor chi 7aja okhra -> 0 GPU */ show: (v: boolean) => void; flip: (dir: 1 | -1) => void }
interface Props {
  ref: React.Ref<MushafHandle>;
  page: number; read: number; surah: number; ayah: number; marked: boolean;
  from: string; to: string; accent: string; high: boolean;
  onReady: () => void; onFail: () => void; onTap: () => void;
}

export const Mushaf3D = ({ ref, page, read, surah, ayah, marked, from, to, accent, high, onReady, onFail, onTap }: Props) => {
  const box = useRef<HTMLDivElement>(null), scene = useRef<MushafScene | null>(null), goal = useRef(0), shown = useRef(true), seen = useRef(false);
  const sync = () => scene.current?.run(seen.current && shown.current);
  const cb = useRef({ onReady, onFail, onTap });
  useEffect(() => { cb.current = { onReady, onFail, onTap }; });
  useImperativeHandle(ref, () => ({
    open: (v) => { goal.current = v; scene.current?.open(v); },
    show: (v) => { if (shown.current !== v) { shown.current = v; sync(); } },
    flip: (d) => scene.current?.flip(d),
  }), []);

  useEffect(() => {
    const host = box.current!;
    let gone = false, canvas: HTMLCanvasElement | null = null;
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; sync(); }, { rootMargin: "8% 0px" });
    const ro = new ResizeObserver(() => scene.current?.resize(host.clientWidth, host.clientHeight));
    const boot = async () => {
      try {
        const [{ createMushafScene }] = await Promise.all([import("@/lib/three/mushaf3d"), document.fonts.load('700 40px "Amiri"', "القرآن").catch(() => null)]);
        if (gone) return;
        canvas = document.createElement("canvas");
        host.append(canvas);
        const mark = marked ? { surah, ayah } : null;
        const s = createMushafScene(canvas, { colors: { from, to, accent }, read, page, lastPage: TOTAL_PAGES, high, paint: (p) => paintPage(p, mark), onPage: () => {} });
        scene.current = s;
        s.open(goal.current);
        s.resize(host.clientWidth, host.clientHeight);
        await s.warm();
        if (gone) return;
        sync();
        cb.current.onReady();
      } catch { canvas?.remove(); if (!gone) cb.current.onFail(); }
    };
    io.observe(host); ro.observe(host);
    // Nefs t-tertib d l-cartes: 9et3a we7da f kol merra. Tilifoun: "9rib" = l-user bda s-scroll (l-mushaf mor l-bab)
    const job: Job = { near: false, run: boot }, drop = enqueue(job), rush = () => { job.near = true; hurry(); };
    window.addEventListener("scroll", rush, { once: true, passive: true });
    return () => { gone = true; drop(); window.removeEventListener("scroll", rush); io.disconnect(); ro.disconnect(); scene.current?.dispose(); scene.current = null; canvas?.remove(); };
  }, [page, read, surah, ayah, marked, from, to, accent, high]);

  // S-sba3: l-imin / l-iser = 9leb l-wer9a (scroll d l-page b l-fo9 / l-ta7t kay-b9a khddam: touch-action pan-y)
  const drag = useRef({ id: -1, x: 0, y: 0, lx: 0, lt: 0, v: 0, on: false });
  const w = () => box.current?.clientWidth || 1;
  const down = (e: React.PointerEvent) => { if (e.button) return; drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, lt: e.timeStamp, v: 0, on: false }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current, r = box.current!.getBoundingClientRect();
    if (e.pointerType === "mouse") scene.current?.tilt(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * -2);
    if (d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.on = true; box.current!.setPointerCapture(e.pointerId);
    }
    const dt = Math.max(1, e.timeStamp - d.lt);
    d.v += ((e.clientX - d.lx) / dt * (1000 / w()) - d.v) * 0.5; d.lx = e.clientX; d.lt = e.timeStamp;
    scene.current?.drag(dx / w());
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d.id !== e.pointerId) return;
    d.id = -1;
    if (d.on) scene.current?.release(e.type === "pointercancel" ? 0 : d.v);
    else if (e.type === "pointerup" && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9) cb.current.onTap();
  };
  return (
    <div ref={box} className={styles.canvas} aria-hidden onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") scene.current?.tilt(0, 0); }} />
  );
};
