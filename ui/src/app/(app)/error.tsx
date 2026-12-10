"use client";

// Ila t-krasha chi page (exception f l-client), kanbiyno had l-ecran f blasst "This page couldn't load"
import React, { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="glass-panel nour-border" role="alert"
      style={{ maxWidth: 560, margin: "12vh auto 0", padding: "36px 26px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <span className="quran-text" style={{ fontSize: "1.9rem", color: "var(--gold-300)" }}>إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا</span>
      <h1 style={{ fontSize: "1.5rem", color: "var(--ivory)" }}>{t("error.title")}</h1>
      <p style={{ color: "var(--text-muted)", lineHeight: 1.7 }}>{t("error.text")}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 6 }}>
        <button className="btn-gold" onClick={() => reset()}><RotateCcw size={17} /> {t("error.retry")}</button>
        <Link href="/home" className="btn-ghost"><Home size={16} /> {t("nav.home")}</Link>
      </div>
    </div>
  );
}
