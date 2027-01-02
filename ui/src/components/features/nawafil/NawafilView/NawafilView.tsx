"use client";

// /nawafil: suivi, fihris, siyam, chno n-goul, tests. L-hero = 3alam 3D wa7ed (Denya): kol tab = blassa f nefs l-bouhayra, l-camera kat-tir liha.
// 5 tou7af 3D f r-reff = 5 biban; kol tab kay-t-charja bo7do (l-contenu t9il: 7ta kay-t-tleb).
import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { BookMarked, House, MessageCircleHeart, MoonStar, Sparkles } from "lucide-react";
import { DenyaProvider, useDenya } from "@/components/three/Denya/Denya";
import { View3D } from "@/components/three/View3D/View3D";
import theme from "@/components/common/Theme/theme.module.css";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { srcOf } from "@/lib/nawafil";
import { useNafilaDay } from "@/lib/nawafilTime";
import { useRugIn } from "@/lib/useRugIn";
import { Hero } from "../Hero/Hero";
import { SuiviHero, SuiviView, useSuivi } from "../SuiviView/SuiviView";
import styles from "./NawafilView.module.css";

const Wait = () => <div className={styles.wait} aria-hidden />;
const load = {
  liste: () => import("../ListView/ListView").then((m) => m.ListView),
  siyam: () => import("../SiyamView/SiyamView").then((m) => m.SiyamView),
  goul: () => import("../SayView/SayView").then((m) => m.SayView),
  tests: () => import("../TestView/TestView").then((m) => m.TestView),
};
const ListView = dynamic(load.liste, { loading: Wait });
const SiyamView = dynamic(load.siyam, { loading: Wait });
const SayView = dynamic(load.goul, { loading: Wait });
const TestView = dynamic(load.tests, { loading: Wait });

const S = {
  hadith: { fr: "« Mon serviteur ne cesse de se rapprocher de Moi par les œuvres surérogatoires jusqu'à ce que Je l'aime. »", en: "“My servant keeps drawing near to Me with voluntary deeds until I love him.”", ar: "" },
  tabs: { fr: "Parties de la page", en: "Parts of the page", ar: "أقسام الصفحة" },
};
const HADITH = "وَمَا يَزَالُ عَبْدِي يَتَقَرَّبُ إِلَيَّ بِالنَّوَافِلِ حَتَّى أُحِبَّهُ";
const TABS = [
  { id: "suivi", icon: House, t: { fr: "Suivi", en: "Tracker", ar: "المتابعة" } },
  { id: "liste", icon: BookMarked, t: { fr: "Liste", en: "List", ar: "الدليل" } },
  { id: "siyam", icon: MoonStar, t: { fr: "Jeûne", en: "Fasting", ar: "الصيام" } },
  { id: "goul", icon: MessageCircleHeart, t: { fr: "Que dire", en: "To say", ar: "ماذا أقول" } },
  { id: "tests", icon: Sparkles, t: { fr: "Tests", en: "Tests", ar: "اختبر نفسك" } },
] as const;
type Tab = (typeof TABS)[number]["id"];
const loadRff = async () => { const [m, { cooked }] = await Promise.all([import("@/lib/three/nawafil/rff"), import("@/lib/three/denya/mjessem")]); return m.makeRff(await cooked("/nawafil/tohaf")); };

/** L-panneau li kharej: la focus la lamsa fih ma7ed-ou kay-zle9 */
const Leaf = ({ children }: { children: React.ReactNode }) => <div inert={!useIsPresent()}>{children}</div>;

export const NawafilView = () => <DenyaProvider><Page /></DenyaProvider>;

const Page = () => {
  const { lang, dir } = useI18n(), { publish } = useDenya();
  const day = useNafilaDay(), suivi = useSuivi(day);
  const [[tab, way], setTab] = useState<[Tab, number]>(["suivi", 0]);
  const bar = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null);
  useRugIn(page, "[data-flow] > *, [data-reveal-off]:not([data-card]), [data-over]");

  const show = useCallback((id: Tab, jump: boolean) => {
    setTab(([old]) => [id, Math.sign(TABS.findIndex((t) => t.id === id) - TABS.findIndex((t) => t.id === old))]);
    // Ila l-bar lasqa l-fo9: l-contenu jdid kay-bda mn rasso, machi mn l-west
    if (jump && body.current && bar.current) {
      const y = body.current.getBoundingClientRect().top - bar.current.offsetHeight - (parseFloat(getComputedStyle(bar.current).top) || 0) - 18;
      if (y < 0) window.scrollBy({ top: y, behavior: "instant" });
    }
  }, []);

  // /nawafil#siyam, /nawafil#goul/istikhara (mn l-launcher, mn l-home, mn dakhel l-page): kay-t-9ra f kol rja3 l l-page
  useEffect(() => {
    const read = () => { const id = window.location.hash.slice(1).split("/")[0]; if (TABS.some((t) => t.id === id)) show(id as Tab, true); };
    read();
    window.addEventListener("hashchange", read);
    // Tabs khrin: kay-t-charjaw mli t-telifoun kay-kon fadi (lamsa -> bla tsenni)
    const idle = window.setTimeout(() => Object.values(load).forEach((f) => void f()), 2600);
    return () => { window.removeEventListener("hashchange", read); clearTimeout(idle); };
  }, [show]);

  const choose = (id: Tab) => {
    haptic("tap");
    show(id, false); window.scrollTo({ top: 0, behavior: "instant" }); // l-camera kat-tir: khass l-hero y-ban
    window.history.replaceState(null, "", id === "suivi" ? window.location.pathname : `#${id}`);
  };
  const keys = (e: React.KeyboardEvent) => {
    const last = TABS.length - 1, at = TABS.findIndex((t) => t.id === tab), fwd = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const n = e.key === "Home" ? 0 : e.key === "End" ? last : e.key === fwd ? (at === last ? 0 : at + 1) : /^Arrow(Left|Right)$/.test(e.key) ? (at || TABS.length) - 1 : -1;
    if (n < 0) return;
    e.preventDefault();
    choose(TABS[n].id);
    bar.current?.querySelectorAll<HTMLElement>("[role=tab]")[n]?.focus();
  };
  const here = TABS.find((t) => t.id === tab)!, title = pick(here.t, lang), slide = way * (dir === "rtl" ? -1 : 1);
  useEffect(() => { publish({ place: tab === "suivi" ? "dar" : tab, title: tab === "suivi" ? "" : title }); }, [publish, tab, title]);
  return (
    <div ref={page} className={`${theme.theme} ${styles.page}`}>
      <div ref={bar} className={styles.tabs} role="tablist" aria-label={pick(S.tabs, lang)} onKeyDown={keys} data-reveal-off data-card data-bare data-no-wind>
        <View3D load={loadRff} className={styles.shelf} data={{ sel: TABS.findIndex((t) => t.id === tab), dir }} />
        {TABS.map(({ id, icon: Icon, t }) => (
          <button key={id} type="button" role="tab" id={`naf-${id}`} aria-selected={tab === id} aria-controls="naf-body" tabIndex={tab === id ? 0 : -1} onClick={() => choose(id)}>
            {tab === id && <motion.i layoutId="naf-door" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className={styles.thing} data-tohfa><Icon size={24} strokeWidth={1.7} /></span><span>{pick(t, lang)}</span>
          </button>
        ))}
      </div>

      <Hero home={tab === "suivi"} title={title} icon={here.icon}><SuiviHero day={day} s={suivi} /></Hero>

      <div ref={body} id="naf-body" role="tabpanel" aria-labelledby={`naf-${tab}`} className={styles.body}>
        <AnimatePresence mode="popLayout" initial={false} custom={slide}>
          <motion.div key={tab} className={styles.pane} custom={slide}
            variants={{ in: (s: number) => ({ x: `${s * 46}%`, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (s: number) => ({ x: `${s * -30}%`, opacity: 0 }) }}
            initial="in" animate="on" exit="out" transition={{ type: "spring", stiffness: 300, damping: 34, mass: 0.8 }}>
            <Leaf>{tab === "suivi" ? <SuiviView day={day} s={suivi} /> : tab === "liste" ? <ListView /> : tab === "siyam" ? <SiyamView day={day} /> : tab === "goul" ? <SayView /> : <TestView />}</Leaf>
          </motion.div>
        </AnimatePresence>
      </div>
      <blockquote className={styles.motto}>
        <p className="quran-text" lang="ar" dir="rtl">{HADITH}</p>
        {lang !== "ar" && <p>{pick(S.hadith, lang)}</p>}
        <cite>{srcOf("bukhari 6502", lang)}</cite>
      </blockquote>
    </div>
  );
};
