"use client";

// Loader khfif "Nour": najma 3D kat-dour + 3 nouqat f l-madar + text (optionnel)
// size: "sm" (f l-panels) / "md"
import React, { useEffect, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import styles from "./NourLoader.module.css";

export const NourLoader = ({ size = "md", label, className }: { size?: "sm" | "md"; label?: string; className?: string }) => (
  <span className={`${styles.wrap} ${styles[size]} ${className ?? ""}`} role="status" aria-live="polite">
    <span className={styles.scene} aria-hidden>
      <span className={styles.orbit}><i /><i /><i /></span>
      <svg viewBox="0 0 40 40" className={styles.star}>
        <defs>
          <linearGradient id="nl-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff4d6" /><stop offset="0.55" stopColor="#d4af37" /><stop offset="1" stopColor="#8a6a1c" />
          </linearGradient>
        </defs>
        <rect x="9" y="9" width="22" height="22" rx="1.5" fill="none" stroke="url(#nl-g)" strokeWidth="2" />
        <rect x="9" y="9" width="22" height="22" rx="1.5" fill="none" stroke="url(#nl-g)" strokeWidth="2" transform="rotate(45 20 20)" />
        <circle cx="20" cy="20" r="4" fill="url(#nl-g)" />
      </svg>
    </span>
    {label && <span className={styles.label}>{label}<b>.</b><b>.</b><b>.</b></span>}
  </span>
);

/** Loader dyal page kamla: galb d "Shamsa" (Boot.tsx) kay-dour f dow dyalo. 3emmro ma kay-b9a wa9ef: mor 10 s kay-3ti l-bouton "3awd". */
export const PageLoader = ({ label }: { label?: string }) => {
  const { t } = useI18n(), [late, setLate] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setLate(true), 10_000); return () => clearTimeout(id); }, []);
  return (
    <div className={styles.pageWrap} role="status" aria-live="polite">
      <span className={styles.shamsa} aria-hidden><i />
        {/* eslint-disable-next-line @next/next/no-img-element -- nefs t-tsswira d l-bdya, deja f l-cache */}
        <img src="/boot/heart.webp" alt="" width={424} height={424} /></span>
      {label && !late && <span className={styles.pageLabel}>{label}</span>}
      {late && <><p className={styles.pageLabel}>{t("load.slow")}</p><button type="button" className="btn-gold" onClick={() => window.location.reload()}>{t("load.again")}</button></>}
    </div>
  );
};
