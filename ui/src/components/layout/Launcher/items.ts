"use client";

// Ga3 l-blayess li kay-t7ellou mn l-Launcher (PC: palette, tilifoun: l-qobba). Liste wa7da l jouj.
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUp, BookOpen, BookOpenText, Brain, Clock, Compass, HandHeart, HeartHandshake, Home, Landmark, MoonStar, Orbit, Quote, ScrollText, Sparkle, User,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { ADHKAR, pick } from "@/lib/adhkar";
import type { SurahMeta } from "@/lib/quran";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import { haptic } from "@/lib/motion/haptics";
import { navFrom } from "@/lib/motion/nav";
import { CATEGORY_ICONS } from "@/components/features/adhkar/AdhkarNow/AdhkarNow";

export type Group = "pages" | "actions" | "adhkar" | "surahs";
export interface Item { id: string; group: Group; label: string; hint?: string; icon: React.ElementType; href?: string; run?: () => void; tone?: string; surah?: number }

/** Tartib dyal l-qobba: 12 chrjem, kol 30 daraja (sa3a) */
export const PAGES: { href: string; key: DictKey; short?: DictKey; icon: React.ElementType; tone: string; desc: DictKey }[] = [
  { href: "/home", key: "nav.home", icon: Home, tone: "#ecd08a", desc: "launch.d.home" },
  { href: "/quran", key: "nav.quran", icon: BookOpenText, tone: "#7fe0c4", desc: "launch.d.quran" },
  { href: "/khatma", key: "nav.khatmas", short: "nav.short.khatmas", icon: BookOpen, tone: "#6fc8ff", desc: "launch.d.khatma" },
  { href: "/hifd", key: "nav.hifd", icon: Brain, tone: "#5fd3a0", desc: "launch.d.hifd" },
  { href: "/salat", key: "nav.salat", icon: Clock, tone: "#7fb2ff", desc: "launch.d.salat" },
  { href: "/nawafil", key: "nav.nawafil", icon: MoonStar, tone: "#ffcf7a", desc: "launch.d.nawafil" },
  { href: "/adhkar", key: "nav.adhkar", icon: HandHeart, tone: "#c79bff", desc: "launch.d.adhkar" },
  { href: "/adhkar#misbaha", key: "launch.a.misbaha", icon: Orbit, tone: "#8fe0a8", desc: "launch.d.adhkar" },
  { href: "/dua", key: "nav.dua", icon: HeartHandshake, tone: "#ff9fb8", desc: "launch.d.dua" },
  { href: "/asma", key: "nav.asma", short: "launch.s.asma", icon: Sparkle, tone: "#ffe08a", desc: "launch.d.asma" },
  { href: "/qissas", key: "nav.qissas", short: "launch.s.qissas", icon: Landmark, tone: "#9fd0ff", desc: "launch.d.qissas" },
  { href: "/profile", key: "nav.profile", short: "launch.s.profile", icon: User, tone: "#ffc27a", desc: "launch.d.profile" },
];

const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
/** Bla tachkil w bla 7ourouf khassa: "Al-Kahf" = "alkahf" = "kahf", "سُورَة" = "سوره" */
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0670\u06d6-\u06ed]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/['’\- ]/g, "");

export const useItems = (onClose: () => void) => {
  const { t, lang } = useI18n();
  const router = useRouter();
  const items = useMemo<Item[]>(() => [
    ...PAGES.map((p) => ({ id: p.href, group: "pages" as const, label: t(p.key), hint: t(p.desc), icon: p.icon, href: p.href, tone: p.tone })),
    { id: "a-qibla", group: "actions", label: t("launch.a.qibla"), icon: Compass, href: "/salat#qibla" },
    { id: "a-hadith", group: "actions", label: t("launch.a.hadith"), icon: Quote, href: "/salat#hadith" },
    { id: "a-ayah", group: "actions", label: t("launch.a.ayah"), icon: ScrollText, href: "/khatma#ayah" },
    { id: "a-top", group: "actions", label: t("launch.a.top"), icon: ArrowUp, run: toTop },
    ...ADHKAR.map((c) => ({ id: `c-${c.id}`, group: "adhkar" as const, label: pick(c.title, lang), hint: c.title.ar, icon: CATEGORY_ICONS[c.icon] ?? HandHeart, href: `/adhkar/${c.id}`, tone: `hsl(${c.hue} 70% 70%)` })),
  ], [t, lang]);

  const go = (it: Pick<Item, "href" | "run" | "surah">, from?: Element | null) => {
    haptic("tap");
    onClose();
    if (it.surah) setQuranGoto(it.surah);
    if (it.run) window.setTimeout(it.run, 120);
    else if (it.href) { navFrom(it.href, from); router.push(it.href); }
  };
  return { items, go };
};

/** L-ba7t: les espaces, l-adhkar w 114 soura (lista dyal s-souwar kat-t-chargea ghir mli kay-bda l-ba7t) */
export const useSearch = (items: Item[], q: string) => {
  const { lang, t, surahName, surahMeaning } = useI18n();
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const s = plain(q.trim()), on = s.length > 0;
  useEffect(() => {
    if (!on || surahs.length) return;
    let alive = true;
    void import("@/lib/quran").then((m) => { if (alive) setSurahs(m.SURAHS); });
    return () => { alive = false; };
  }, [on, surahs.length]);
  return useMemo(() => {
    if (!s) return items;
    const hit = (...v: (string | undefined)[]) => v.some((x) => x && plain(x).includes(s));
    const found: Item[] = surahs.filter((x) => hit(x.ar, x.translit, x.fr, x.en) || String(x.id) === s).slice(0, 12)
      .map((x) => ({ id: `s-${x.id}`, group: "surahs", label: `${x.id}. ${surahName(x)}`, hint: lang === "ar" ? t("home.quick.verses", { n: x.verses }) : surahMeaning(x), icon: BookOpenText, href: quranHref(x.id), surah: x.id, tone: "#7fe0c4" }));
    // Nefs t-tartib li kay-t-rsem (pages, souwar, actions, adhkar): l-clavier f PC kay-tbe3 had l-index
    const kept = items.filter((i) => hit(i.label, i.hint));
    return [...kept.filter((i) => i.group === "pages"), ...found, ...kept.filter((i) => i.group !== "pages")];
  }, [items, surahs, s, lang, t, surahName, surahMeaning]);
};
