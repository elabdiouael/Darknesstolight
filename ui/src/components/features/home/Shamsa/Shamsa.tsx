"use client";

// Accès rapide = "chamsa" (l-khatem l-mchemmes li kay-fte7 l-makhtoutat d l-mushaf). 12 wer9a = 12 bab dyal l-app.
//  - Tilifoun: chamsa kamla (dayra), kol wer9a 7ed s-sba3.
//  - PC: nos chamsa kat-tle3 mn l-ofo9 b jouj toubaq: 5 l-mouhimmin l-dakhel, 7 l-barra (3rida b7al l-écran).
// Nefs l-liens l-jouj: l-CSS kay-khtar l-handasa (--a / --b), bla JS w bla HTML m-3awed.
// Kol wer9a = <a> f blasstha b clip-path (l-lamsa kat-7ess b chkel l-wer9a nichan), l-ktaba dima wa9fa.
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, BookOpenText, Brain, CircleDotDashed, Clock, Compass, HandHeart, HeartHandshake, Landmark, MoonStar, Sparkle, User } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { nameOfDay } from "@/lib/asma";
import { DUAS } from "@/lib/duas";
import { clamp01, scrub } from "@/lib/motion/scrub";
import { nafilaKey, useNawafilLog } from "@/lib/nawafilStore";
import { qiblaBearing } from "@/lib/prayerTimes";
import { PROPHETS } from "@/lib/qissas";
import { toPrayerInput, useSalatSettings } from "@/lib/salatStore";
import { useRug } from "@/lib/useRug";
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
/** Wer9a: mn r0 l r1, b l-3ard dyal `step` daraja, w ras m-dbbeb (ogee) */
const petal = (r0: number, r1: number, step: number, gap: number): Pt[] => {
  const w = (r: number) => r * Math.tan(((step / 2) * Math.PI) / 180) - gap, neck = r1 - (r1 - r0) * 0.4;
  const c: Pt[] = [[w(neck), -neck], [w(neck) + 1.2, -(neck + (r1 - neck) * 0.44)], [w(neck) * 0.34, -(neck + (r1 - neck) * 0.54)], [0, -r1]];
  const curve = Array.from({ length: 12 }, (_, i): Pt => {
    const t = (i + 1) / 12, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [c.reduce((s, p, j) => s + p[0] * k[j], 0), c.reduce((s, p, j) => s + p[1] * k[j], 0)];
  });
  const half: Pt[] = [[w(r0), -r0], [w(neck), -neck], ...curve];
  return [...half, ...half.slice(0, -1).reverse().map(([x, y]): Pt => [-x, y])];
};
/** Kat-7ett l-wer9a f zawya, f morebba3 (box) w l-west dyalo */
const place = (pts: Pt[], deg: number, mid: number, [cx, cy]: Pt, [bw, bh]: Pt) => {
  const at = (p: Pt): Pt => { const [x, y] = spin(p, deg); return [x - 50 + cx, y - 50 + cy]; };
  const all = pts.map(at), [tx, ty] = at([0, -mid]), [ox, oy] = spin([0, -1], deg);
  return {
    deg, cx: f((tx / bw) * 100), cy: f((ty / bh) * 100), ox: f(((ox - 50) / bw) * 100), oy: f(((oy - 50) / bh) * 100),
    clip: `polygon(${all.map(([x, y]) => `${f((x / bw) * 100)}% ${f((y / bh) * 100)}%`).join(",")})`,
    d: `M${all.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`,
  };
};
const FULL = Array.from({ length: N }, (_, i) => place(petal(18.2, 48.2, STEP, 0.42), i * STEP, 33.9, [50, 50], [100, 100]));
/** PC: 200 x 106, l-west (100, 102). 0-4 = l-dakhel, 5-11 = l-barra */
const HALF_BOX: Pt = [200, 106];
const HALF = [
  ...Array.from({ length: 5 }, (_, i) => place(petal(25.5, 60, 36, 0.55), -72 + i * 36, 43.5, [100, 102], HALF_BOX)),
  ...Array.from({ length: 7 }, (_, i) => place(petal(60.5, 98, 180 / 7, 0.55), -90 + (180 / 7) * (i + 0.5), 77.5, [100, 102], HALF_BOX)),
];
/** Bin kol jouj wra9: khett rqi9 b 7ebba f r-ras (b7al chou3a3 ch-chamsa l-7a9i9iya) */
const RAYS = Array.from({ length: N }, (_, i) => {
  const deg = (i + 0.5) * STEP;
  return { a: spin([0, -42], deg), b: spin([0, -47.4], deg), c: spin([0, -48.6], deg) };
});

/** Tilifoun: mnin kat-ji kol wer9a (x, y b % d ch-chamsa, dowra). Tabta, machi random -> nefs l-7araka f kol merra */
const FROM = [[-46, 34, -200], [6, 58, 140], [48, 30, 220], [-54, 26, 160], [-8, 64, -180], [52, 40, -140], [-40, 48, 210], [10, 54, -230], [48, 30, 170], [-48, 38, -150], [2, 66, 200], [42, 46, -210]];

export const Shamsa = ({ day, data, scrubs }: { day: DayTimes; data: HomeData; scrubs: boolean }) => {
  const { t, dir } = useI18n();
  const wheel = useRef<HTMLDivElement>(null);
  const seen = useSeen(wheel, 0.2);
  // Ch-chamsa kat-t-bna wer9a b wer9a m3a s-scroll (`data-in`): l-CSS bo7do kay-7errek, hna ghir chkoun dkhel
  useEffect(() => {
    const el = wheel.current;
    if (!el || !scrubs) return;
    let n = 0;
    const petals = el.querySelectorAll("nav > a");
    const off = scrub(el, ({ y, h, vh }) => { const k = Math.round(clamp01((vh * 0.9 + y) / Math.min(h, vh) / 0.62) * N); while (n < k) petals[n++].setAttribute("data-in", ""); });
    return () => { off(); petals.forEach((p) => p.removeAttribute("data-in")); };
  }, [scrubs]);
  const [on, setOn] = useState<number | null>(null);
  const [settings] = useSalatSettings();
  const place = toPrayerInput(settings);
  const { next } = day;
  const { rakat } = useNawafilLog();
  useRug(wheel);

  const items: { href: string; icon: React.ElementType; title: string; stat: string; ar?: boolean }[] = [
    { href: "/khatma", icon: BookOpen, title: t("nav.short.khatmas"), stat: data.khatma ? `${Math.floor(data.progress)} %` : t("home.stat.none") },
    { href: "/quran", icon: BookOpenText, title: t("nav.quran"), stat: t("home.nav.surahs", { n: 114 }) },
    { href: "/salat", icon: Clock, title: t("nav.salat"), stat: next ? `${t(`salat.p.${next.id}` as DictKey)} ${day.fmt(next.at)}` : "—" },
    { href: "/adhkar", icon: HandHeart, title: t("nav.adhkar"), stat: t("home.nav.dhikr", { n: data.dhikr }) },
    { href: "/hifd", icon: Brain, title: t("nav.hifd"), stat: t("home.nav.due", { n: data.due }) },
    { href: "/salat#qibla", icon: Compass, title: t("salat.qibla"), stat: `${Math.round(qiblaBearing(place.lat, place.lng))}°` },
    { href: "/nawafil", icon: MoonStar, title: t("nav.nawafil"), stat: t("home.nav.rakat", { n: rakat(nafilaKey(day)) }) },
    { href: "/adhkar#misbaha", icon: CircleDotDashed, title: t("adhkar.misbaha"), stat: t("home.nav.count") },
    { href: "/dua", icon: HeartHandshake, title: t("nav.dua"), stat: t("home.nav.duas", { n: DUAS.length }) },
    { href: "/asma", icon: Sparkle, title: t("nav.asma"), stat: nameOfDay(new Date(day.now)).ar, ar: true },
    { href: "/qissas", icon: Landmark, title: t("nav.qissas"), stat: t("home.nav.stories", { n: PROPHETS.length }) },
    { href: "/profile", icon: User, title: t("nav.profile"), stat: t("home.level", { n: data.level.level }) },
  ];
  const active = on === null ? null : items[on];

  return (
      <div className={styles.wheel} ref={wheel} data-seen={seen || undefined} data-build={scrubs || undefined} data-reveal-off>
        <svg className={styles.back} viewBox="0 0 100 100" aria-hidden>
          {RAYS.map(({ a, b, c }, i) => <g key={i}><path d={`M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`} /><circle cx={f(c[0])} cy={f(c[1])} r="0.62" /></g>)}
        </svg>
        <nav aria-label={t("home.nav.title")}>
          {items.map((x, i) => {
            // RTL: t-tartib kay-dour 3aks l-3a9areb (PC: l-mraya f kol tab9a)
            const rtl = dir === "rtl", p = FULL[rtl ? (N - i) % N : i], h = HALF[!rtl ? i : i < 5 ? 4 - i : 16 - i];
            return (
              <Link key={x.href} href={x.href} className={styles.petal} data-tone={i % 2 ? "b" : "a"} data-ring={i < 5 ? "in" : "out"}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }} onPointerLeave={() => setOn(null)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}
                style={{ "--i": i, "--clip-a": p.clip, "--clip-b": h.clip, "--ox-a": `${p.ox}%`, "--oy-a": `${p.oy}%`, "--cx-a": `${p.cx}%`, "--cy-a": `${p.cy}%`, "--ox-b": `${h.ox}%`, "--oy-b": `${h.oy}%`, "--cx-b": `${h.cx}%`, "--cy-b": `${h.cy}%`, "--from": `${-96 - h.deg}deg`, "--fx": `${FROM[i][0]}%`, "--fy": `${FROM[i][1]}%`, "--fr": `${FROM[i][2]}deg` } as React.CSSProperties}>
                <svg className={styles.full} viewBox="0 0 100 100" aria-hidden><path d={p.d} /><path d={p.d} /><path d={p.d} /></svg>
                <svg className={styles.half} viewBox="0 0 200 106" aria-hidden><path d={h.d} /><path d={h.d} /><path d={h.d} /></svg>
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
        <span className={styles.horizon} aria-hidden />
      </div>
  );
};
