"use client";

// Chrjem dyal 7aja 3D li kat-dour b l-yed (lib/three/tawla.ts). `children` = l-version CSS: katban 9bel ma y-wjed l-3D, w dima bla WebGL wla f "Léger".
import React, { useEffect, useRef, useState } from "react";
import type { TableHandle, TableMake } from "@/lib/three/tawla";
import { useFx } from "@/lib/fxPrefs";
import { usePerf } from "@/lib/perf";
import styles from "./Table3D.module.css";

interface Props<D> { load: () => Promise<TableMake<D>>; data: D; memoKey: string; className?: string; onEvent?: (name: string, value: number) => void; children?: React.ReactNode }

export const Table3D = <D,>({ load, data, memoKey, className = "", onEvent, children }: Props<D>) => {
  const box = useRef<HTMLDivElement>(null), handle = useRef<TableHandle<D> | null>(null), latest = useRef(data), loader = useRef(load), event = useRef(onEvent);
  const { tier, mode } = usePerf(), { bg } = useFx(), live = mode !== "low" && bg, lite = useRef(tier !== "high"), [on, setOn] = useState(false), [born, setBorn] = useState(0);
  useEffect(() => { event.current = onEvent; });
  useEffect(() => { if (!handle.current) lite.current = tier !== "high"; }, [tier]);
  useEffect(() => {
    const el = box.current; if (!live || !el) return;
    let gone = false, drop = () => {};
    const near = new Promise<void>((go) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); go(); } }, { rootMargin: "450px 0px" }); io.observe(el); drop = () => io.disconnect(); });
    void near.then(() => Promise.all([import("@/lib/three/tawla"), loader.current()])).then(([{ mountTable }, make]) => {
      if (!gone) handle.current = mountTable(el, make, latest.current, { lite: lite.current, memoKey, onReady: () => { if (!gone) setOn(true); }, onReborn: () => { if (!gone) setBorn((n) => n + 1); }, onEvent: (n, v) => { if (!gone) event.current?.(n, v); } });
    }).catch(() => undefined); // réseau: l-version CSS kat-b9a
    return () => { gone = true; drop(); handle.current?.dispose(); handle.current = null; setOn(false); };
  }, [live, memoKey, born]);
  const same = JSON.stringify(data);
  useEffect(() => { latest.current = JSON.parse(same) as D; handle.current?.set(latest.current); }, [same]);
  return <div className={`${styles.table} ${className}`} data-on={on || undefined}><div className={styles.flat} aria-hidden>{children}</div><div ref={box} className={styles.box} aria-hidden /></div>;
};
