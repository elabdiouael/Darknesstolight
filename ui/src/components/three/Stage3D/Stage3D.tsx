"use client";

// Chrjem dyal l-9et3a 3D l-kbira d l-page (lib/three/stage.ts). `children` = l-version CSS: katban 9bel ma y-wjed l-3D, w dima ila l-user
// khtar "Léger" b yeddo, tfa "Fond vivant", wla ma kaynch WebGL. Niveau "auto" 3emmro ma kay-tfi l-3D: kay-khfef ghir r-résolution.
import React, { useEffect, useRef, useState } from "react";
import type { Make } from "@/lib/three/atelier";
import type { StageHandle, StageMake } from "@/lib/three/stage";
import { useFx } from "@/lib/fxPrefs";
import { usePerf } from "@/lib/perf";
import styles from "./Stage3D.module.css";

interface Props<D> { load: () => Promise<StageMake<D> | Make<D>>; data: D; memoKey: string; className?: string; /** 7adat mn l-9et3a (stage.ts: emit, "tap:...") */ onEvent?: (name: string, value: number) => void; children?: React.ReactNode }

export const Stage3D = <D,>({ load, data, memoKey, className = "", onEvent, children }: Props<D>) => {
  const box = useRef<HTMLDivElement>(null), handle = useRef<StageHandle<D> | null>(null), latest = useRef(data), loader = useRef(load), event = useRef(onEvent);
  const { tier, mode } = usePerf(), { bg } = useFx(), live = mode !== "low" && bg, lite = tier !== "high";
  const [on, setOn] = useState(false);

  useEffect(() => { event.current = onEvent; });
  useEffect(() => {
    const el = box.current;
    if (!live || !el) return;
    let gone = false, drop = () => {};
    // L-9et3a li b3ida f l-page ma kat-t-charja 7ta l-user y-9reb liha
    const near = new Promise<void>((go) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting || gone) { io.disconnect(); go(); } }, { rootMargin: "900px 0px" }); io.observe(el); drop = () => io.disconnect(); });
    void near.then(() => (gone ? Promise.reject(new Error("gone")) : Promise.all([import("@/lib/three/stage"), loader.current()]))).then(([{ mountStage }, make]) => {
      if (gone) return;
      handle.current = mountStage(el, make, latest.current, { lite, memoKey, onReady: () => { if (!gone) setOn(true); }, onEvent: (n, v) => { if (!gone) event.current?.(n, v); } });
    }).catch(() => undefined); // réseau: l-version CSS kat-b9a
    return () => { gone = true; drop(); handle.current?.dispose(); handle.current = null; setOn(false); };
  }, [live, lite, memoKey]);

  const same = JSON.stringify(data);
  useEffect(() => { latest.current = JSON.parse(same) as D; handle.current?.set(latest.current); }, [same]);

  return <div className={`${styles.stage} ${className}`} data-on={on || undefined}><div className={styles.flat} aria-hidden>{children}</div><div ref={box} className={styles.box} /></div>;
};
