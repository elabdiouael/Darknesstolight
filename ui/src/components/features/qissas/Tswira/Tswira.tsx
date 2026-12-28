// Tswira d l-maquette d kol qissa (public/qissas/maquettes.webp: 5 x 5, m-rsoma mn lib/three/qissas/maquettes.ts, b tartib d PROPHETS)
import React from "react";
import styles from "./Tswira.module.css";

export const Tswira = ({ i, className = "" }: { i: number; className?: string }) => <span className={`${styles.tswira} ${className}`} style={{ "--x": `${(i % 5) * 25}%`, "--y": `${Math.floor(i / 5) * 25}%` } as React.CSSProperties} aria-hidden />;
