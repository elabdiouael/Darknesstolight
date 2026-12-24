"use client";

// Accès rapide: 7it d zellij 7a9i9i (njoum + slib). Kol najma = bab dyal chi 9ism, b ma3loma 7ayya dyal l-yawm.
import React, { useRef } from "react";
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
import styles from "./ZelligeNav.module.css";

export const ZelligeNav = ({ day, data }: { day: DayTimes; data: HomeData }) => {
  const { t } = useI18n();
  const wall = useRef<HTMLDivElement>(null);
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
    <section>
      <h2 className={styles.title}>{t("home.nav.title")}</h2>
      <div className={styles.wall} ref={wall} data-seen={seen || undefined} data-reveal-off>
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
