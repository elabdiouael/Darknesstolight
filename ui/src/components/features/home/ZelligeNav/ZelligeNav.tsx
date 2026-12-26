"use client";

// Accès rapide: 7it d zellij 7a9i9i (njoum + slib). Kol najma = bab dyal chi 9ism, b ma3loma 7ayya dyal l-yawm.
import React from "react";
import Link from "next/link";
import { BookOpen, BookOpenText, Brain, CircleDotDashed, Clock, Compass, HandHeart, HeartHandshake, Landmark, MoonStar, Sparkle, User } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { nameOfDay } from "@/lib/asma";
import { DUAS } from "@/lib/duas";
import { nafilaKey, useNawafilLog } from "@/lib/nawafilStore";
import { qiblaBearing } from "@/lib/prayerTimes";
import { PROPHETS } from "@/lib/qissas";
import { toPrayerInput, useSalatSettings } from "@/lib/salatStore";
import { DayTimes } from "../useDayTimes";
import { HomeData } from "../useHomeData";
import { useSeen } from "../useSeen";
import { smooth, useScrub } from "@/lib/motion/scrub";
import styles from "./ZelligeNav.module.css";

/** Mnin kat-ji kol zellija (x, y, dowra): tabta, machi random -> nefs l-7araka f kol merra */
const FROM = [[-150, 120, -200], [10, 200, 140], [160, 110, 220], [-190, 90, 160], [-20, 230, -180], [180, 140, -140], [-140, 170, 210], [30, 190, -230], [170, 100, 170], [-170, 130, -150], [0, 240, 200], [150, 160, -210]];

export const ZelligeNav = ({ day, data, scrubs }: { day: DayTimes; data: HomeData; scrubs: boolean }) => {
  const { t } = useI18n();
  // Tilifoun: l-7it kay-t-bna b s-scroll, zellija b zellija
  const wall = useScrub<HTMLDivElement>(scrubs, ({ y, vh }, el) => {
    const cells = el.children as HTMLCollectionOf<HTMLElement>, side = cells[0]?.offsetHeight ?? 1;
    for (let i = 0; i < cells.length; i++) {
      const row = Math.floor(i / 3), q = smooth((vh + y - row * side) / vh, 0.01 + (i % 3) * 0.03, 0.24 + (i % 3) * 0.03), r = 1 - q, [x, dy, a] = FROM[i];
      const n = cells[i];
      n.style.transform = r ? `translate3d(${(x * r).toFixed(1)}px,${(dy * r).toFixed(1)}px,0) rotate(${(a * r).toFixed(1)}deg) scale(${(1 + r * 0.5).toFixed(3)})` : "";
      n.style.opacity = r ? Math.min(1, q * 2.2).toFixed(3) : "";
    }
  });
  const seen = useSeen(wall, 0.2);
  const [settings] = useSalatSettings();
  const place = toPrayerInput(settings);
  const { next } = day;
  const { rakat } = useNawafilLog();

  const stars: { href: string; icon: React.ElementType; title: string; stat: string; glaze: "blue" | "green" | "ochre" }[] = [
    { href: "/quran", icon: BookOpenText, title: t("nav.quran"), stat: t("home.nav.surahs", { n: 114 }), glaze: "green" },
    { href: "/khatma", icon: BookOpen, title: t("nav.short.khatmas"), stat: data.khatma ? `${Math.floor(data.progress)} %` : t("home.stat.none"), glaze: "ochre" },
    { href: "/hifd", icon: Brain, title: t("nav.hifd"), stat: t("home.nav.due", { n: data.due }), glaze: "blue" },
    { href: "/salat", icon: Clock, title: t("nav.salat"), stat: next ? `${t(`salat.p.${next.id}` as DictKey)} ${day.fmt(next.at)}` : "—", glaze: "green" },
    { href: "/nawafil", icon: MoonStar, title: t("nav.nawafil"), stat: t("home.nav.rakat", { n: rakat(nafilaKey(day)) }), glaze: "ochre" },
    { href: "/adhkar", icon: HandHeart, title: t("nav.adhkar"), stat: t("home.nav.dhikr", { n: data.dhikr }), glaze: "blue" },
    { href: "/dua", icon: HeartHandshake, title: t("nav.dua"), stat: t("home.nav.duas", { n: DUAS.length }), glaze: "blue" },
    { href: "/asma", icon: Sparkle, title: t("nav.asma"), stat: nameOfDay(new Date(day.now)).ar, glaze: "green" },
    { href: "/qissas", icon: Landmark, title: t("nav.qissas"), stat: t("home.nav.stories", { n: PROPHETS.length }), glaze: "ochre" },
    { href: "/adhkar#misbaha", icon: CircleDotDashed, title: t("adhkar.misbaha"), stat: t("home.nav.count"), glaze: "blue" },
    { href: "/salat#qibla", icon: Compass, title: t("salat.qibla"), stat: `${Math.round(qiblaBearing(place.lat, place.lng))}°`, glaze: "green" },
    { href: "/profile", icon: User, title: t("nav.profile"), stat: t("home.level", { n: data.level.level }), glaze: "ochre" },
  ];

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>{t("home.nav.title")}</h2>
      <div className={styles.wall} ref={wall} data-seen={seen || scrubs || undefined} data-reveal-off>
        {stars.map((x, i) => (
          <Link key={x.href} href={x.href} className={styles.cell} data-glaze={x.glaze} style={{ "--i": i } as React.CSSProperties}>
            <span className={styles.star} aria-hidden><i /></span>
            <span className={styles.txt}>
              <x.icon size={24} aria-hidden />
              <strong>{x.title}</strong>
              <small>{x.stat}</small>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};
