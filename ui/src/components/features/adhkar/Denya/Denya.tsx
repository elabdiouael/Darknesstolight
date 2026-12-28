// Tswira sghira mdewra dyal d-denya d kol tasnif (public/adhkar/3awalim.webp: 6 x 3, m-rsoma mn lib/three/adhkar/worlds.ts)
import React from "react";
import type { CategoryIcon } from "@/lib/adhkar";
import styles from "./Denya.module.css";

const ORDER: CategoryIcon[] = ["sunrise", "sunset", "prayer", "moon", "alarm", "repent", "sparkle", "heart", "book", "shield", "home", "plane", "rain", "crescent", "pulse", "gift", "gem", "mountain"];

/** pct: 0 .. 100 (9ews d dhab dayr bih) */
export const Denya = ({ icon, pct, className = "", flat = false }: { icon: CategoryIcon; pct?: number; className?: string; /** bla zjaj: tswira 3ryana */ flat?: boolean }) => {
  const i = Math.max(0, ORDER.indexOf(icon));
  return <span className={`${styles.denya} ${flat ? styles.flat : ""} ${className}`} data-ring={pct != null || undefined} data-done={(pct ?? 0) >= 100 || undefined} style={{ "--x": `${(i % 6) * 20}%`, "--y": `${Math.floor(i / 6) * 50}%`, "--pct": `${pct ?? 0}%` } as React.CSSProperties} aria-hidden><i /></span>;
};
