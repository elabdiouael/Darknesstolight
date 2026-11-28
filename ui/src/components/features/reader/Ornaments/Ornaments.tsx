// Zakharif dyal l-mushaf (SVG): zwaya dyal l-cadre, cartouche dyal s-sourate, 3alamat l-aya, médaillon morphing, ruban marque-page
import React, { useId } from "react";
import { motion } from "framer-motion";
import { toArabicDigits } from "@/lib/quran";

/** Zawiya mzakhrafa (kat-dar f 4 zwaya b rotation) */
export const CornerOrnament = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 120 120" aria-hidden>
    <g fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M6 114V30Q6 6 30 6h84" strokeWidth="2.2" />
      <path d="M16 114V40Q16 16 40 16h74" strokeWidth="1" opacity=".55" />
      <path d="M30 30c18 0 28 10 28 28M30 30c0 18 10 28 28 28" strokeWidth="1.3" opacity=".8" />
      <circle cx="30" cy="30" r="7" strokeWidth="1.4" />
      <path d="M30 18l3.2 8.8L42 30l-8.8 3.2L30 42l-3.2-8.8L18 30l8.8-3.2z" fill="currentColor" stroke="none" opacity=".9" />
      <path d="M60 6c0 10 8 16 16 16M6 60c10 0 16 8 16 16" strokeWidth="1" opacity=".6" />
      <circle cx="76" cy="22" r="2" fill="currentColor" stroke="none" />
      <circle cx="22" cy="76" r="2" fill="currentColor" stroke="none" />
    </g>
  </svg>
);

/** Cartouche dyal smiyt s-sourate (b7al l-mushaf l-madani) */
export const SurahBanner = ({ name, left, right }: { name: string; left: string; right: string }) => {
  const id = useId().replace(/:/g, "");
  return (
    <div className="surah-banner" style={{ position: "relative" }}>
      <svg viewBox="0 0 640 110" preserveAspectRatio="none" aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" x2="1">
            <stop offset="0" stopColor="var(--frame)" stopOpacity=".15" />
            <stop offset=".5" stopColor="var(--frame)" stopOpacity=".36" />
            <stop offset="1" stopColor="var(--frame)" stopOpacity=".15" />
          </linearGradient>
          <pattern id={`p${id}`} width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M11 1l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="var(--frame)" opacity=".18" />
          </pattern>
        </defs>
        <path d="M60 8h520q22 0 34 22l18 25-18 25q-12 22-34 22H60q-22 0-34-22L8 55l18-25Q38 8 60 8z" fill={`url(#g${id})`} stroke="var(--frame)" strokeWidth="2" />
        <path d="M70 18h500q16 0 25 16l12 21-12 21q-9 16-25 16H70q-16 0-25-16L33 55l12-21q9-16 25-16z" fill={`url(#p${id})`} stroke="var(--frame)" strokeOpacity=".55" strokeWidth="1" />
        <circle cx="8" cy="55" r="5" fill="var(--frame)" />
        <circle cx="632" cy="55" r="5" fill="var(--frame)" />
      </svg>
      <span className="surah-banner-side" style={{ insetInlineStart: "9%" }}>{left}</span>
      <span className="quran-text surah-banner-name">{name}</span>
      <span className="surah-banner-side" style={{ insetInlineEnd: "9%" }}>{right}</span>
    </div>
  );
};

/** 3alamat nihayat l-aya (4 chkal: najma mtamna, dayra, warda, sodasi) + ra9m b l-3arbiya */
export type MarkerShape = "star" | "circle" | "flower" | "hex";
export const AyahMarker = ({ n, className, children, shape = "star", latin = false }: { n: number; className?: string; children?: React.ReactNode; shape?: MarkerShape; latin?: boolean }) => (
  <span className={className}>
    <svg viewBox="0 0 40 40" aria-hidden>
      {shape === "star" && (
        <>
          <path d="M20 1.5l5.4 5.6 7.7-.2-.2 7.7L38.5 20l-5.6 5.4.2 7.7-7.7-.2L20 38.5l-5.4-5.6-7.7.2.2-7.7L1.5 20l5.6-5.4-.2-7.7 7.7.2z"
            fill="var(--marker-fill)" stroke="var(--frame)" strokeWidth="1.4" />
          <circle cx="20" cy="20" r="11.5" fill="none" stroke="var(--frame)" strokeWidth="1" opacity=".7" />
        </>
      )}
      {shape === "circle" && (
        <>
          <circle cx="20" cy="20" r="17.5" fill="var(--marker-fill)" stroke="var(--frame)" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="13" fill="none" stroke="var(--frame)" strokeWidth="0.9" strokeDasharray="1.6 2.4" opacity=".8" />
        </>
      )}
      {shape === "flower" && (
        <>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <ellipse key={a} cx="20" cy="7.6" rx="4.9" ry="6.6" transform={`rotate(${a} 20 20)`} fill="var(--marker-fill)" stroke="var(--frame)" strokeWidth="1.1" />
          ))}
          <circle cx="20" cy="20" r="10.6" fill="var(--paper-1, #0a1f1a)" stroke="var(--frame)" strokeWidth="1" />
        </>
      )}
      {shape === "hex" && (
        <>
          <path d="M20 2l15.6 9v18L20 38 4.4 29V11z" fill="var(--marker-fill)" stroke="var(--frame)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M20 7.4l10.9 6.3v12.6L20 32.6 9.1 26.3V13.7z" fill="none" stroke="var(--frame)" strokeWidth="0.8" opacity=".65" />
        </>
      )}
    </svg>
    <b>{latin ? n : toArabicDigits(n)}</b>
    {children}
  </span>
);

/** Médaillon géométrique sacré en filigrane (shape-shifting / morphing subtil pour le parallax) */
/**
 * Medallion "Shape-Shifting": jouj dyal l-ashkal (najma 16 / najma mdawra) kay-tbeddlou b opacity,
 * w l-kol kaydour b transform — kolchi CSS (compositor), bla JS f kol frame w bla repaint dyal l-page.
 * (l-CSS f globals.css: .morph-medal)
 */
export const MorphMedallion = ({ className }: { className?: string }) => (
  // Kol chkel f <svg> bo7do: l-animation kat-koun 3la boîte HTML -> compositor (machi 3la path dakhel SVG)
  <span className={`morph-medal ${className ?? ""}`} aria-hidden>
    <svg className="morph-medal-a" viewBox="0 0 240 240">
      <path fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.55"
        d="M120 12 L152 44 L196 44 L196 88 L228 120 L196 152 L196 196 L152 196 L120 228 L88 196 L44 196 L44 152 L12 120 L44 88 L44 44 L88 44 Z" />
    </svg>
    <svg className="morph-medal-b" viewBox="0 0 240 240">
      <path fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.55"
        d="M120 22 L146 54 L188 52 L186 94 L218 120 L186 146 L188 188 L146 186 L120 218 L94 186 L52 188 L54 146 L22 120 L54 94 L52 52 L94 54 Z" />
    </svg>
    <svg className="morph-medal-ring" viewBox="0 0 240 240">
      <circle fill="none" stroke="currentColor" strokeWidth="0.8" cx="120" cy="120" r="74" strokeDasharray="4 6" opacity="0.45" />
      <circle fill="none" stroke="currentColor" strokeWidth="0.8" cx="120" cy="120" r="46" opacity="0.35" />
    </svg>
  </span>
);

/** Ruban marque-page en soie animé par physique spring */
export const SilkBookmarkRibbon = ({
  active,
  title,
  onClick,
  className,
}: {
  active: boolean;
  title: string;
  onClick: () => void;
  className?: string;
}) => (
  <motion.button
    type="button"
    className={className}
    onClick={onClick}
    title={title}
    aria-label={title}
    initial={{ y: -24, opacity: 0 }}
    animate={{ y: 0, opacity: 1, scaleY: active ? 1.12 : 1 }}
    whileHover={{ y: 5, scaleY: 1.16 }}
    whileTap={{ y: 11, scaleY: 0.96 }}
    transition={{ type: "spring", stiffness: 360, damping: 18 }}
    style={{ transformOrigin: "50% 0%" }}
  >
    <svg viewBox="0 0 36 84" aria-hidden>
      <defs>
        <linearGradient id="silkRibGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={active ? "#fff4d6" : "var(--frame)"} stopOpacity={active ? "0.95" : "0.78"} />
          <stop offset="50%" stopColor={active ? "#d4af37" : "var(--frame)"} stopOpacity={active ? "0.95" : "0.6"} />
          <stop offset="100%" stopColor={active ? "#8f6916" : "var(--paper-2)"} stopOpacity="0.92" />
        </linearGradient>
      </defs>
      <path d="M4 0 H32 V76 L18 63 L4 76 Z" fill="url(#silkRibGrad)" stroke="rgba(255,244,214,0.55)" strokeWidth="1" />
      <path d="M18 14 L21 20 L27 23 L21 26 L18 32 L15 26 L9 23 L15 20 Z" fill="#fff4d6" opacity={active ? "0.95" : "0.55"} />
    </svg>
  </motion.button>
);
