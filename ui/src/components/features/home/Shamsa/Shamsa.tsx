"use client";

// Accès rapide = "chamsa": l-khatem l-mchemmes li kay-fte7 l-makhtoutat d l-mushaf. 12 wer9a = 12 bab dyal l-app,
// w l-west kay-goul fin l-curseur (wla s-salat l-jaya mli ma kayn 7ta wer9a me7loula).
// Kol wer9a = <a> f blasstha b clip-path (l-lamsa kat-7ess b chkel l-wer9a nichan), l-ktaba dima wa9fa.
import React, { useRef, useState } from "react";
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
import { SectionHead } from "../SectionHead/SectionHead";
import { DayTimes } from "../useDayTimes";
import { HomeData } from "../useHomeData";
import { useSeen } from "../useSeen";
import styles from "./Shamsa.module.css";

/* ---- Handasa (viewBox 0..100, l-west 50 50) ---- */
type Pt = [number, number];
const N = 12, STEP = 360 / N;
const spin = ([x, y]: Pt, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  return [50 + x * Math.cos(a) - y * Math.sin(a), 50 + x * Math.sin(a) + y * Math.cos(a)];
};
const f = (n: number) => +n.toFixed(2);
/** Nos wer9a: mn l-9a3ida (7da l-west) l r-ras — ka-twse3 m3a z-zawya, w kat-sali b ras m-dbbeb (ogee) */
const HALF: Pt[] = (() => {
  const w = (r: number) => r * Math.tan((STEP / 2) * (Math.PI / 180)) - 0.42;
  const side: Pt[] = [[w(18.2), -18.2], [w(36), -36]];
  const c: Pt[] = [[w(36), -36], [w(36) + 0.9, -41.4], [3.1, -42.6], [0, -48.2]];
  const curve = Array.from({ length: 12 }, (_, i): Pt => {
    const t = (i + 1) / 12, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [c.reduce((s, p, j) => s + p[0] * k[j], 0), c.reduce((s, p, j) => s + p[1] * k[j], 0)];
  });
  return [...side, ...curve];
})();
const PETAL: Pt[] = [...HALF, ...HALF.slice(0, -1).reverse().map(([x, y]): Pt => [-x, y])];
const PETALS = Array.from({ length: N }, (_, i) => {
  const deg = i * STEP, pts = PETAL.map((p) => spin(p, deg));
  const [cx, cy] = spin([0, -33.9], deg), [ox, oy] = spin([0, -1], deg);
  return {
    deg, cx: f(cx), cy: f(cy), ox: f(ox - 50), oy: f(oy - 50),
    clip: `polygon(${pts.map(([x, y]) => `${f(x)}% ${f(y)}%`).join(",")})`,
    d: `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`,
  };
});
/** Bin kol jouj wra9: khett rqi9 b 7ebba f r-ras (b7al chou3a3 ch-chamsa l-7a9i9iya) */
const RAYS = Array.from({ length: N }, (_, i) => {
  const deg = (i + 0.5) * STEP;
  return { a: spin([0, -42], deg), b: spin([0, -47.4], deg), c: spin([0, -48.6], deg) };
});

export const Shamsa = ({ day, data }: { day: DayTimes; data: HomeData }) => {
  const { t, dir } = useI18n();
  const wheel = useRef<HTMLDivElement>(null);
  const seen = useSeen(wheel, 0.2);
  const [on, setOn] = useState<number | null>(null);
  const [settings] = useSalatSettings();
  const place = toPrayerInput(settings);
  const { next } = day;
  const { rakat } = useNawafilLog();

  const items: { href: string; icon: React.ElementType; title: string; stat: string; ar?: boolean }[] = [
    { href: "/quran", icon: BookOpenText, title: t("nav.quran"), stat: t("home.nav.surahs", { n: 114 }) },
    { href: "/khatma", icon: BookOpen, title: t("nav.short.khatmas"), stat: data.khatma ? `${Math.floor(data.progress)} %` : t("home.stat.none") },
    { href: "/hifd", icon: Brain, title: t("nav.hifd"), stat: t("home.nav.due", { n: data.due }) },
    { href: "/salat", icon: Clock, title: t("nav.salat"), stat: next ? `${t(`salat.p.${next.id}` as DictKey)} ${day.fmt(next.at)}` : "—" },
    { href: "/salat#qibla", icon: Compass, title: t("salat.qibla"), stat: `${Math.round(qiblaBearing(place.lat, place.lng))}°` },
    { href: "/nawafil", icon: MoonStar, title: t("nav.nawafil"), stat: t("home.nav.rakat", { n: rakat(nafilaKey(day)) }) },
    { href: "/adhkar", icon: HandHeart, title: t("nav.adhkar"), stat: t("home.nav.dhikr", { n: data.dhikr }) },
    { href: "/adhkar#misbaha", icon: CircleDotDashed, title: t("adhkar.misbaha"), stat: t("home.nav.count") },
    { href: "/dua", icon: HeartHandshake, title: t("nav.dua"), stat: t("home.nav.duas", { n: DUAS.length }) },
    { href: "/asma", icon: Sparkle, title: t("nav.asma"), stat: nameOfDay(new Date(day.now)).ar, ar: true },
    { href: "/qissas", icon: Landmark, title: t("nav.qissas"), stat: t("home.nav.stories", { n: PROPHETS.length }) },
    { href: "/profile", icon: User, title: t("nav.profile"), stat: t("home.level", { n: data.level.level }) },
  ];
  const active = on === null ? null : items[on];

  return (
    <section>
      <SectionHead title={t("home.nav.title")} />
      <div className={styles.wheel} ref={wheel} data-seen={seen || undefined} data-reveal-off>
        <svg className={styles.back} viewBox="0 0 100 100" aria-hidden>
          {RAYS.map(({ a, b, c }, i) => <g key={i}><path d={`M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`} /><circle cx={f(c[0])} cy={f(c[1])} r="0.62" /></g>)}
        </svg>
        <nav aria-label={t("home.nav.title")}>
          {items.map((x, i) => {
            // RTL: t-tartib kay-dour 3aks l-3a9areb
            const p = PETALS[dir === "rtl" ? (N - i) % N : i];
            return (
              <Link key={x.href} href={x.href} className={styles.petal} data-tone={i % 2 ? "b" : "a"}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }} onPointerLeave={() => setOn(null)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}
                style={{ clipPath: p.clip, "--i": i, "--ox": `${p.ox}%`, "--oy": `${p.oy}%`, "--cx": `${p.cx}%`, "--cy": `${p.cy}%` } as React.CSSProperties}>
                <svg viewBox="0 0 100 100" aria-hidden><path d={p.d} /><path d={p.d} /><path d={p.d} /></svg>
                <span className={styles.txt}>
                  <x.icon aria-hidden />
                  <strong>{x.title}</strong>
                  <small className={x.ar ? "quran-text" : undefined}>{x.stat}</small>
                </span>
              </Link>
            );
          })}
        </nav>
        <div className={styles.core} aria-hidden>
          <span key={on ?? "now"} className={styles.coreTxt}>
            {!active && <small>{t("salat.next")}</small>}
            <strong>{active ? active.title : next ? t(`salat.p.${next.id}` as DictKey) : t("nav.salat")}</strong>
            <span className={active?.ar ? "quran-text" : undefined}>{active ? active.stat : next ? day.fmt(next.at) : ""}</span>
          </span>
        </div>
      </div>
    </section>
  );
};
