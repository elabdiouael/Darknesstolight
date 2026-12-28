"use client";

// "D-denya" (lib/three/denya): 3alam 3D wa7ed l la page kamla. DenyaProvider kay-7mel l-canvas; <DenyaWindow> = chrjem kay-ban mno; kol composant kay-3ti l-juz2 dyalo
// mn l-ma3loumat b `publish`, w kay-sma3 l-lamsat b `useDenyaEvent`. Bla WebGL (wla "Léger" / "Fond vivant" mtfi): `on` = false, l-HTML d kol composant kay-ban.
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { DenyaData } from "@/lib/three/denya/denya";
import type { DenyaHandle, Inset, WindowName } from "@/lib/three/denya/mount";
import { useFx } from "@/lib/fxPrefs";
import { usePerf } from "@/lib/perf";
import styles from "./Denya.module.css";

type Ear = (name: string, value: number) => void;
type Win = { el: HTMLElement; clip: HTMLElement; inset: () => Inset; off?: () => void };
interface Ctx { on: boolean; publish: (part: Partial<DenyaData>) => void; attach: (name: WindowName, w: Win) => () => void; ears: React.RefObject<Set<Ear>>; measure: () => void }
const EMPTY: DenyaData = { place: "dar", dar: { bays: [0, 0, 0, 0, 0, 0], plants: [0, 0, 0, 0, 0, 0, 0, 0], count: 0, words: { bays: ["", "", "", "", "", ""], plants: ["", "", "", "", "", "", "", ""], times: ["", "", "", "", "", ""] }, knock: 0, rtl: false }, jbel: { win: [], extra: [], sel: 29, rtl: false }, aim: -1, go: 0, zoom: false, angle: 0.6, alt: 0.4, phase: 0.3, title: "" };
const DenyaCtx = createContext<Ctx>({ on: false, publish: () => {}, attach: () => () => {}, ears: { current: new Set() }, measure: () => {} });
export const useDenya = () => useContext(DenyaCtx);
export const useDenyaEvent = (f: Ear) => { const { ears } = useDenya(), last = useRef(f); useEffect(() => { last.current = f; }); useEffect(() => { const set = ears.current, g: Ear = (n, v) => last.current(n, v); set.add(g); return () => { set.delete(g); }; }, [ears]); };

export const DenyaProvider = ({ children }: { children: React.ReactNode }) => {
  const { tier, mode } = usePerf(), { bg } = useFx(), able = mode !== "low" && bg, big = useRef(tier === "high");
  const data = useRef<DenyaData>(EMPTY), said = useRef(""), handle = useRef<DenyaHandle | null>(null), wins = useRef(new Map<WindowName, Win>()), ears = useRef(new Set<Ear>()), [on, setOn] = useState(false);
  const publish = useCallback((part: Partial<DenyaData>) => { const next = { ...data.current, ...part }, id = JSON.stringify(next); if (id === said.current) return; said.current = id; data.current = JSON.parse(id) as DenyaData; handle.current?.set(data.current); }, []);
  const attach = useCallback((name: WindowName, w: Win) => { wins.current.set(name, w); w.off = handle.current?.attach(name, w.el, w.clip, w.inset); return () => { w.off?.(); if (wins.current.get(name) === w) wins.current.delete(name); }; }, []);
  const measure = useCallback(() => handle.current?.measure(), []);
  useEffect(() => { if (!handle.current) big.current = tier === "high"; }, [tier]);
  useEffect(() => {
    if (!able) return; let gone = false; const all = wins.current;
    void import("@/lib/three/denya/mount").then(({ mountDenya }) => {
      if (gone) return; const h = mountDenya({ data: data.current, big: big.current, memoKey: "ltd.gov.denya4k", onReady: () => { if (!gone) setOn(true); }, onEvent: (n, v) => { if (!gone) ears.current.forEach((f) => f(n, v)); } });
      if (!h) return; handle.current = h; all.forEach((w, name) => { w.off = h.attach(name, w.el, w.clip, w.inset); });
    }).catch(() => undefined); // réseau: l-version HTML kat-b9a
    return () => { gone = true; all.forEach((w) => { w.off?.(); w.off = undefined; }); handle.current?.dispose(); handle.current = null; setOn(false); };
  }, [able]);
  const value = useMemo(() => ({ on, publish, attach, ears, measure }), [on, publish, attach, measure]);
  return <DenyaCtx.Provider value={value}>{children}</DenyaCtx.Provider>;
};

/** clip: l-3onsor li kay-9te3 ch-chrjem (kobr li kay-ban). inset: px li mghettiyin b l-ktaba */
export const DenyaWindow = ({ name, clip, inset, className = "" }: { name: WindowName; clip?: React.RefObject<HTMLElement | null>; inset: () => Inset; className?: string }) => {
  const { attach, on } = useDenya(), box = useRef<HTMLDivElement>(null), last = useRef(inset);
  useLayoutEffect(() => { last.current = inset; });
  useEffect(() => { const el = box.current; return el ? attach(name, { el, clip: clip?.current ?? el, inset: () => last.current() }) : undefined; }, [attach, name, clip]);
  return <div ref={box} className={`${styles.window} ${className}`} data-on={on || undefined} data-card data-bare data-no-wind data-reveal-off aria-hidden />;
};
