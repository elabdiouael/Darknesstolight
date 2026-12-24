"use client";

// "L-imam" dyal s-sebha: l-7ebba l-kbira li kat-bda biha — l-wird dyal had s-sa3a (matin / soir / nuit)
import React, { ViewTransition } from "react";
import Link from "next/link";
import {
  AlarmClock, ArrowRight, BookOpen, CloudRain, Droplets, Gem, Gift, HandHeart, Heart, HeartPulse, House, Moon, MoonStar, Mountain, Plane,
  ShieldCheck, Sparkles, Sunrise, Sunset,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { CategoryIcon, getCategory, pick, suggestedCategory } from "@/lib/adhkar";
import { useAdhkarProgress } from "@/lib/adhkarStore";
import styles from "./AdhkarNow.module.css";

export const CATEGORY_ICONS: Record<CategoryIcon, React.ElementType> = {
  sunrise: Sunrise, sunset: Sunset, prayer: HandHeart, moon: Moon, alarm: AlarmClock, repent: Droplets,
  sparkle: Sparkles, heart: Heart, book: BookOpen, shield: ShieldCheck, home: House,
  plane: Plane, rain: CloudRain, crescent: MoonStar, pulse: HeartPulse, gift: Gift, gem: Gem, mountain: Mountain,
};

export const AdhkarNow = () => {
  const { t, lang } = useI18n();
  const progress = useAdhkarProgress();
  // L-wa9t kayt7seb merra wa7da (lazy) — machi f kol render
  const [catId] = React.useState(() => suggestedCategory());
  const cat = getCategory(catId)!;
  const p = progress.catProgress(cat);
  const Icon = CATEGORY_ICONS[cat.icon];
  const left = p.total - p.done;

  return (
    <Link href={`/adhkar/${cat.id}`} className={styles.now} style={{ ["--h" as string]: cat.hue, ["--pct" as string]: p.pct / 100 }}>
      <span className={styles.beadBox}>
        <svg className={styles.ring} viewBox="0 0 200 200" aria-hidden>
          {Array.from({ length: 33 }, (_, i) => {
            const a = (i / 33) * Math.PI * 2 - Math.PI / 2;
            return <circle key={i} cx={(100 + 93 * Math.cos(a)).toFixed(2)} cy={(100 + 93 * Math.sin(a)).toFixed(2)} r="4.6" data-on={i < Math.round((p.pct / 100) * 33) || undefined} style={{ ["--i" as string]: i }} />;
          })}
        </svg>
        <ViewTransition name={`bead-${cat.id}`} share="morph" default="none">
          <span className={styles.bead}><Icon size={46} strokeWidth={1.5} /></span>
        </ViewTransition>
      </span>
      <span className={styles.txt}>
        <span className={styles.when}>{t("adhkar.now")}</span>
        <strong>{pick(cat.title, lang)}</strong>
        {lang !== "ar" && <span className={`quran-text ${styles.ar}`}>{cat.title.ar}</span>}
        <span className={styles.go}>
          {p.pct >= 100 ? t("adhkar.done") : p.done ? t("adhkar.continue") : t("adhkar.start")}
          <small>{p.pct >= 100 ? `${p.items}/${cat.items.length}` : t("adhkar.remaining", { n: left })}</small>
          <ArrowRight size={18} />
        </span>
      </span>
    </Link>
  );
};
