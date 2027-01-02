"use client";

// Qibla: boussole d n7as 3D (lib/three/salat/boussole.ts). F t-tilifoun kat-tbe3 l-capteur (b l-idn dyal l-user).
import React, { useEffect, useState } from "react";
import { Compass } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { View3D } from "@/components/three/View3D/View3D";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { distanceToKaaba, qiblaBearing } from "@/lib/prayerTimes";
import { haptic } from "@/lib/motion/haptics";
import styles from "./Qibla.module.css";

type CompassEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };
const loadBoussole = async () => { const [m, { cooked }] = await Promise.all([import("@/lib/three/salat/boussole"), import("@/lib/three/denya/mjessem")]); return m.makeBoussole(await cooked("/salat/boussole")); };

export const Qibla = ({ lat, lng }: { lat: number; lng: number }) => {
  const { t, lang } = useI18n();
  const cardinals = lang === "ar" ? ["ش", "ق", "ج", "غ"] : lang === "en" ? ["N", "E", "S", "W"] : ["N", "E", "S", "O"];
  const touch = useMediaQuery("(pointer: coarse)");
  const bearing = qiblaBearing(lat, lng);
  const km = Math.round(distanceToKaaba(lat, lng));
  const [on, setOn] = useState(false);
  const [denied, setDenied] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);

  const enable = async () => {
    try {
      const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
      if (!DOE) throw new Error("no sensor");
      if (typeof DOE.requestPermission === "function" && (await DOE.requestPermission()) !== "granted") throw new Error("denied");
      setDenied(false);
      setOn(true);
    } catch { setDenied(true); }
  };

  useEffect(() => {
    if (!on) return;
    let got = false, last = NaN;
    const onMove = (ev: Event) => {
      const e = ev as CompassEvent;
      const h = typeof e.webkitCompassHeading === "number" ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
      if (h == null) return;
      got = true;
      // Nos daraja: l-capteur kay-sift 60 merra f t-tanya, w l-ressort d l-3D houwa li kay-tre7
      const v = Math.round(h * 2) / 2; if (v !== last) { last = v; setHeading(v); }
    };
    window.addEventListener("deviceorientationabsolute", onMove);
    window.addEventListener("deviceorientation", onMove);
    // Ila ma ja 7ta chi 9ira2a: l-jihaz ma fihch boussole
    const timer = setTimeout(() => { if (!got) { setDenied(true); setOn(false); } }, 3000);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("deviceorientationabsolute", onMove);
      window.removeEventListener("deviceorientation", onMove);
    };
  }, [on]);

  const live = heading != null;
  const diff = live ? Math.abs(((bearing - heading + 540) % 360) - 180) : 180;
  const aligned = live && diff < 4;
  useEffect(() => { if (aligned) haptic("win"); }, [aligned]);

  return (
    <section id="qibla" className={styles.qibla} data-aligned={aligned || undefined} data-card>
      <h2>{t("salat.qibla")}</h2>
      <small>{t("salat.qibla.distance", { km: km.toLocaleString() })}</small>
      <div className={styles.dial} role="img" aria-label={t("salat.qibla.bearing", { deg: Math.round(bearing) })}>
        {live && <span className={styles.mark} aria-hidden />}
        <View3D load={loadBoussole} className={styles.view} data={{ bearing, heading, letters: cardinals, aligned }}>
          <svg viewBox="0 0 200 200" className={styles.face} style={{ transform: `rotate(${live ? -heading : 0}deg)` }}>
            <circle cx="100" cy="100" r="92" className={styles.ring} />
            {Array.from({ length: 24 }, (_, i) => <line key={i} x1="100" y1="13" x2="100" y2={i % 6 === 0 ? 26 : 19} transform={`rotate(${i * 15} 100 100)`} />)}
            {cardinals.map((c, i) => <text key={c} x="100" y="44" transform={`rotate(${i * 90} 100 100)`}>{c}</text>)}
            <g transform={`rotate(${bearing} 100 100)`}><path d="M100 48 L107 100 L93 100 Z" className={styles.hand} /><rect x="92" y="2" width="16" height="16" rx="1.5" className={styles.kaaba} /></g>
          </svg>
        </View3D>
      </div>
      <strong>{aligned ? t("salat.qibla.aligned") : t("salat.qibla.bearing", { deg: Math.round(bearing) })}</strong>
      <p>{denied ? t("salat.qibla.denied") : live ? t("salat.qibla.live") : t("salat.qibla.static")}</p>
      {touch && !live && <button className="btn-gold" onClick={enable}><Compass size={16} /> {t("salat.qibla.enable")}</button>}
    </section>
  );
};
