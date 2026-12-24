"use client";

// 7it dyal zellige: kol smiya njma b 8 dyal l-9rouna. 99 = 9 x 11 (PC) w 3 x 33 (tele), dakchi 3lach l-7it kay-t9fel mgad.
// Smiya m7fouda = njma dhabiya. Zelle9 sba3k (wla l-curseur): n-njoum kay-tfet7ou w ch-chrit l-fo9ani kay-goul lik l-ma3na.
import React, { useCallback, useMemo, useRef, useState } from "react";
import { useNear } from "@/lib/motion/near";
import { ASMA, AsmaName } from "@/lib/asma";
import styles from "./ZelligeWall.module.css";

interface Props {
  names: AsmaName[]; learned: Set<number>; fresh: number | null; onOpen: (n: number) => void;
  meaning: (a: AsmaName) => string; num: (n: number) => string; hint: string; latin: boolean;
}

export const ZelligeWall = ({ names, learned, fresh, onOpen, meaning, num, hint, latin }: Props) => {
  const wall = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState<number | null>(null);
  const onBest = useCallback((el: HTMLElement | null) => setPeek(el ? Number(el.dataset.n) : null), []);
  useNear(wall, "[data-n]", 120, onBest);
  const p = peek != null ? ASMA[peek - 1] : null;

  // M-memoizi: ch-chrit kay-tbeddel bla ma y-t3awdou 99 njma
  const tiles = useMemo(() => names.map((a) => (
    <button key={a.n} type="button" data-n={a.n} data-on={learned.has(a.n) || undefined} data-fresh={fresh === a.n || undefined} data-long={a.ar.length > 14 || undefined}
      className={styles.tile} onClick={() => onOpen(a.n)} aria-label={`${num(a.n)}. ${a.tr}, ${meaning(a)}`}>
      <span className={styles.star} aria-hidden />
      <strong className="quran-text">{a.ar}</strong>
      {latin && <small>{a.tr}</small>}
    </button>
  )), [names, learned, fresh, onOpen, meaning, num, latin]);

  return (
    <div className={styles.frame}>
      <p className={styles.peek} data-on={p ? true : undefined} aria-hidden>
        {p ? <><b>{latin ? p.tr : p.ar}</b> <span>{meaning(p)}</span></> : <span>{hint}</span>}
      </p>
      <div className={styles.wall} ref={wall}>{tiles}</div>
    </div>
  );
};
