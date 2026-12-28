"use client";

// "3alam 3D" wa7ed l l-page kamla. Provider kay-7mel l-canvas (lib/three/denya/mount.ts); <Window> = chrjem kay-ban mno; kol composant kay-3ti l-juz2 dyalo mn l-ma3loumat b `publish`,
// w kay-sma3 l-lamsat b `useEar`. Bla WebGL (wla "Léger" / "Fond vivant" mtfi): `on` = false, l-HTML d kol composant kay-ban. createWorld3D = nefs l-3edda l kol page: Denya.tsx (Nawafil), Dounya.tsx (Salat).
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { DenyaHandle, Inset, WindowName, World3D } from "@/lib/three/denya/mount";
import { useFx } from "@/lib/fxPrefs";
import { usePerf } from "@/lib/perf";
import styles from "./Denya.module.css";

export type Ear = (name: string, value: number) => void;
type Win = { el: HTMLElement; clip: HTMLElement; inset: () => Inset; off?: () => void };
interface Ctx<D> { on: boolean; publish: (part: Partial<D>) => void; attach: (name: WindowName, w: Win) => () => void; ears: React.RefObject<Set<Ear>>; measure: () => void }

/** load: l-3alam (kay-t-charja bo7do m3a mount.ts); key: fin kan-7fdo sor3a d l-jihaz */
export const createWorld3D = <D extends object>(empty: D, load: () => Promise<World3D<D>>, key: string) => {
  const Ctx_ = createContext<Ctx<D>>({ on: false, publish: () => {}, attach: () => () => {}, ears: { current: new Set() }, measure: () => {} });
  const useWorld = () => useContext(Ctx_);
  const useEar = (f: Ear) => { const { ears } = useWorld(), last = useRef(f); useEffect(() => { last.current = f; }); useEffect(() => { const set = ears.current, g: Ear = (n, v) => last.current(n, v); set.add(g); return () => { set.delete(g); }; }, [ears]); };
  const Provider = ({ children }: { children: React.ReactNode }) => {
    const { tier, mode } = usePerf(), { bg } = useFx(), able = mode !== "low" && bg, big = useRef(tier === "high");
    const data = useRef<D>(empty), said = useRef(""), handle = useRef<DenyaHandle<D> | null>(null), wins = useRef(new Map<WindowName, Win>()), ears = useRef(new Set<Ear>()), [on, setOn] = useState(false);
    const publish = useCallback((part: Partial<D>) => { const next = { ...data.current, ...part }, id = JSON.stringify(next); if (id === said.current) return; said.current = id; data.current = JSON.parse(id) as D; handle.current?.set(data.current); }, []);
    const attach = useCallback((name: WindowName, w: Win) => { wins.current.set(name, w); w.off = handle.current?.attach(name, w.el, w.clip, w.inset); return () => { w.off?.(); if (wins.current.get(name) === w) wins.current.delete(name); }; }, []);
    const measure = useCallback(() => handle.current?.measure(), []);
    useEffect(() => { if (!handle.current) big.current = tier === "high"; }, [tier]);
    useEffect(() => {
      if (!able) return; let gone = false; const all = wins.current;
      void Promise.all([import("@/lib/three/denya/mount"), load()]).then(([{ mountDenya }, world]) => {
        if (gone) return; const h = mountDenya({ world, data: data.current, big: big.current, memoKey: key, onReady: () => { if (!gone) setOn(true); }, onEvent: (n, v) => { if (!gone) ears.current.forEach((f) => f(n, v)); } });
        if (!h) return; handle.current = h; all.forEach((w, name) => { w.off = h.attach(name, w.el, w.clip, w.inset); });
      }).catch(() => undefined); // réseau: l-version HTML kat-b9a
      return () => { gone = true; all.forEach((w) => { w.off?.(); w.off = undefined; }); handle.current?.dispose(); handle.current = null; setOn(false); };
    }, [able]);
    const value = useMemo(() => ({ on, publish, attach, ears, measure }), [on, publish, attach, measure]);
    return <Ctx_.Provider value={value}>{children}</Ctx_.Provider>;
  };
  /** clip: l-3onsor li kay-9te3 ch-chrjem (kobr li kay-ban). inset: px li mghettiyin b l-ktaba */
  const Window = ({ name, clip, inset, className = "" }: { name: WindowName; clip?: React.RefObject<HTMLElement | null>; inset: () => Inset; className?: string }) => {
    const { attach, on } = useWorld(), box = useRef<HTMLDivElement>(null), last = useRef(inset);
    useLayoutEffect(() => { last.current = inset; });
    useEffect(() => { const el = box.current; return el ? attach(name, { el, clip: clip?.current ?? el, inset: () => last.current() }) : undefined; }, [attach, name, clip]);
    return <div ref={box} className={`${styles.window} ${className}`} data-on={on || undefined} data-card data-bare data-no-wind data-reveal-off aria-hidden />;
  };
  return { Provider, Window, useWorld, useEar };
};
