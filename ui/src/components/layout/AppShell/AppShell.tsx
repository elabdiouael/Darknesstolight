"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { BookOpen, BookOpenText, Brain, User, Sparkles, Flame, HandHeart, Clock, HeartHandshake, Home, Command, ArrowUp, Sparkle, Landmark } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { getToken } from "@/services/api/axiosConfig";
import { Me, userService } from "@/services/api/khatmaService";
import { NourMood } from "@/components/three/NourMood";
import { useHydrated } from "@/lib/useHydrated";
import { PageLoader } from "@/components/common/NourLoader/NourLoader";
import { RevealEngine, startReveal } from "@/lib/revealEngine";
import { NextPrayerChip } from "./NextPrayerChip";
import { Launcher } from "../Launcher/Launcher";
import styles from "./AppShell.module.css";

// Cache global bach les données dyal l-user ma y-t-3awdouch y-t-chargaw f kol changement d page
let meCache: Me | null = null;

interface MeCtx {
  me: Me | null;
  refreshMe: () => Promise<void>;
}

const MeContext = createContext<MeCtx>({ me: null, refreshMe: async () => {} });
export const useMe = () => useContext(MeContext);

/** Mood dyal l-background 3la 7sab l-page (l-AppShell wa7ed f layout -> ma b9atch kol page t-3tih props)
 *  still = background 3D wa9ef (0 GPU) l l-pages d l-9raya · star = najma kbira (home / khatma 3endhom 3D dyalhom) */
const moodFor = (p: string) => {
  if (p === "/quran" || p.startsWith("/khatma/")) return { calm: true, star: true, still: true };
  if (p === "/home" || p === "/khatma") return { calm: false, star: false, still: false };
  if (p === "/salat" || p === "/profile" || p === "/dua" || p === "/asma" || p === "/qissas" || p.startsWith("/adhkar/")) return { calm: true, star: true, still: false };
  return { calm: false, star: true, still: false };
};

/** Khett dyal l-progress dyal scroll: CSS scroll-timeline (compositor) ila kan, sinon framer (spring) */
const SDA = typeof CSS !== "undefined" && !!CSS.supports?.("animation-timeline: scroll()");
const ScrollProgressJs = () => {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.4 });
  return <motion.span className={styles.barProgress} style={{ scaleX: progress }} aria-hidden />;
};
const ScrollProgress = () => (SDA ? <span className={`${styles.barProgress} ${styles.barProgressCss}`} aria-hidden /> : <ScrollProgressJs />);

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const { calm, star, still } = moodFor(pathname);

  const [me, setMeState] = useState<Me | null>(meCache);
  const setMe = useCallback((m: Me) => {
    meCache = m;
    setMeState(m);
  }, []);

  const hydrated = useHydrated();
  const ready = hydrated && !!getToken();

  // Gestion dyal scroll: kat-red l-navbar compact + kat-3emmer l-progress bar l-ta7taniya
  const { scrollY } = useScroll();
  const [compact, setCompact] = useState(false);
  // Bouton "haut de page" kay-ban ghir mli kan-hbtou bezzaf
  const [far, setFar] = useState(false);
  // Nour Reveal: l-fade-in dyal ga3 l-pages (wa7ed, kay-b9a 7ay m3a navigation)
  const mainRef = useRef<HTMLElement>(null);
  const reveal = useRef<RevealEngine | null>(null);
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    try { reveal.current = startReveal(el); } catch { /* ila ma khdemch: kolchi kayban 3adi */ }
    return () => { reveal.current?.stop(); reveal.current = null; };
  }, []);
  useEffect(() => { reveal.current?.nav(); }, [pathname]);

  // setState ghir mli l-9ima kat-tbeddel (9bel: kol frame dyal scroll -> render dyal l-AppShell kamel)
  const flags = useRef({ compact: false, far: false });
  useMotionValueEvent(scrollY, "change", (y) => {
    const cur = flags.current, c = cur.compact ? y > 16 : y > 40, f = y > 1400; // hysteresis: bla clignotement 7da l-3tba
    if (c !== cur.compact) { cur.compact = c; setCompact(c); }
    if (f !== cur.far) { cur.far = f; setFar(f); }
  });
  // Launcher: Ctrl / ⌘ + K (PC) w l-bouton d-dawra f d-dock (tilifoun)
  const [launch, setLaunch] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setLaunch((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const tap = () => { try { navigator.vibrate?.(8); } catch { /* ignore */ } };

  // État dyal l-lien li fo9o souris (bach n-affichiw l-hover mejnoun + l-label)
  const [hovered, setHovered] = useState<string | null>(null);

  // Référence l-navbar bach n-7esbou l-blassa dyal souris (Spotlight Islamique)
  const barRef = useRef<HTMLDivElement>(null);
  const onBarMove = (e: React.PointerEvent) => {
    const el = barRef.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const refreshMe = useCallback(
    () =>
      userService
        .me()
        .then(setMe)
        .catch(() => {
          /* 401 gérée par l'intercepteur Axios */
        }),
    [setMe],
  );

  useEffect(() => {
    if (!getToken()) {
      meCache = null;
      router.replace("/auth");
      return;
    }
    let alive = true;
    userService
      .me()
      .then((m) => {
        if (alive) setMe(m);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [router, setMe]);

  // Value stable: bla had useMemo, kol scroll (compact / far) kan y-3awd y-rendri ga3 li kay-sta3mlou useMe() (l-mushaf kaml)
  const meValue = useMemo(() => ({ me, refreshMe }), [me, refreshMe]);

  const links = [
    { href: "/home", label: t("nav.home"), icon: Home },
    { href: "/quran", label: t("nav.quran"), icon: BookOpenText },
    { href: "/khatma", label: t("nav.khatmas"), icon: BookOpen },
    { href: "/hifd", label: t("nav.hifd"), icon: Brain },
    { href: "/salat", label: t("nav.salat"), icon: Clock },
    { href: "/adhkar", label: t("nav.adhkar"), icon: HandHeart },
    { href: "/dua", label: t("nav.dua"), icon: HeartHandshake },
    { href: "/asma", label: t("nav.asma"), icon: Sparkle },
    { href: "/qissas", label: t("nav.qissas"), icon: Landmark },
    { href: "/profile", label: t("nav.profile"), icon: User },
  ];

  const isActive = (href: string) => pathname.startsWith(href);
  // /quran = l-mushaf: 3ndo rail dyalo l-te7t f tilifoun (b7al /khatma/[id]) -> bla dock
  const showDock = links.some((l) => l.href === pathname) && pathname !== "/quran";
  // Dock dyal tilifoun: 4 espaces + l-bouton d-dawra (Launcher) f l-west. Khatmas / Hifd / Dou'a / Profil f l-Launcher.
  const DOCK = ["/home", "/quran", "/salat", "/adhkar"];
  const dockLinks = links.filter((l) => DOCK.includes(l.href));
  const current = links.find((l) => isActive(l.href));
  const orbPage = current && !DOCK.includes(current.href) ? current : null;

  return (
    <MeContext.Provider value={meValue}>
      <NourMood calm={calm} star={star} still={still} />
      {hydrated && (
        <header
          className={`${styles.header} ${compact ? styles.compact : ""} ${showDock ? styles.hasDock : ""}`}
          data-shell-header
        >
          <div ref={barRef} className={`glass-panel ${styles.bar}`} onPointerMove={onBarMove}>
            {/* Bordure animée + Halo + Motif Géométrique Islamique (Spotlight) */}
            <span className={styles.barBorder} aria-hidden>
              <i />
            </span>
            <span className={styles.barGlow} aria-hidden />
            <span className={styles.barPattern} aria-hidden />
            <span className={styles.barSpot} aria-hidden />
            <ScrollProgress />

            {/* Brand / Logo Rub el Hizb 3D */}
            <Link href="/home" className={styles.brand}>
              <span className={styles.logo} aria-hidden>
                <span className={styles.logoHalo} />
                <span className={styles.logoRing} />
                <svg viewBox="0 0 40 40" width="36" height="36" className={styles.logoSvg}>
                  <defs>
                    <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#fff4d6" />
                      <stop offset="0.45" stopColor="#d4af37" />
                      <stop offset="1" stopColor="#6fc8ff" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M20 2l5 8.5 9.5-2.5-2.5 9.5L40 20l-8 2.5 2.5 9.5-9.5-2.5L20 38l-5-8.5-9.5 2.5 2.5-9.5L0 20l8-2.5L5.5 8 15 10.5z"
                    fill="none"
                    stroke="url(#lg)"
                    strokeWidth="1.6"
                  />
                  <circle cx="20" cy="20" r="5.5" fill="url(#lg)" />
                </svg>
              </span>
              <span className={styles.brandText}>
                <strong dir="ltr">From Darknesses to Light</strong>
                <em className="quran-text">مِنَ ٱلظُّلُمَٰتِ إِلَى ٱلنُّورِ</em>
              </span>
            </Link>

            {/* Tilifoun: smiyt l-page l-7aliya f blasst l-menu */}
            {/* Bla exit "wait": l-3onwan l-jdid kayban dghya (9bel: 0.25s khawi + 0.25s dkhla f kol navigation) */}
            {current && (
              <motion.span key={current.href} className={styles.pageTitle}
                initial={{ opacity: 0.35, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
                <current.icon size={15} /> {current.label}
              </motion.span>
            )}
            {/* Navigation Centrale avec Hover Magnétique & Expansion Dynamique */}
            <nav className={styles.nav} onPointerLeave={() => setHovered(null)}>
              {links.map((l) => {
                const active = isActive(l.href);
                const isHovered = hovered === l.href;
                const showLabel = active || isHovered;
                const Icon = l.icon;

                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`${styles.link} ${active ? styles.active : ""} ${isHovered ? styles.isHovered : ""}`}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setHovered(l.href);
                    }}
                    title={l.label}
                    aria-current={active ? "page" : undefined}
                  >
                    {/* Capsule Hover (Kat-tbe3 souris b spring) */}
                    {isHovered && !active && (
                      <motion.span
                        layoutId="navHover"
                        className={styles.hoverPill}
                        transition={{ type: "spring", stiffness: 440, damping: 32 }}
                      >
                        <span className={styles.hoverStar} />
                      </motion.span>
                    )}

                    {/* Capsule Active (Mihrab Glow) */}
                    {active && (
                      <motion.span
                        layoutId="navPill"
                        className={styles.pill}
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      >
                        <span className={styles.pillCrown} />
                      </motion.span>
                    )}

                    {/* Icône avec Halo Islamique rotatif au hover */}
                    <span className={styles.iconWrap}>
                      <Icon size={17} className={styles.navIcon} />
                      <svg className={styles.iconMandala} viewBox="0 0 24 24" aria-hidden>
                        <rect x="4" y="4" width="16" height="16" rx="2" />
                        <rect x="4" y="4" width="16" height="16" rx="2" transform="rotate(45 12 12)" />
                      </svg>
                    </span>

                    {/* Label animé: kay-ban dima f Active, w kay-t-7el b animation f Hover */}
                    <AnimatePresence initial={false}>
                      {showLabel && (
                        <motion.span
                          className={styles.linkLabel}
                          initial={{ width: 0, opacity: 0, marginLeft: 0 }}
                          animate={{ width: "auto", opacity: 1, marginLeft: 7 }}
                          exit={{ width: 0, opacity: 0, marginLeft: 0 }}
                          transition={{ type: "spring", stiffness: 450, damping: 32 }}
                        >
                          {l.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Link>
                );
              })}
            </nav>

            {/* Zone Droite: Prière + Stats (Nour/Streak) + Langue + Logout */}
            <div className={styles.right}>
              <NextPrayerChip />
              {/* Pill dyal l-user: avatar + nour + silsila -> kay-7ell l-Launcher (langue, perf, déconnexion...) */}
              <button className={styles.mePill} onClick={() => setLaunch(true)} aria-label={t("launch.title")} title={`${t("launch.title")} · Ctrl K`}>
                <span className={styles.meStats}>
                  {me && <span className={styles.statNour}><Sparkles size={13} /> {me.nourPoints.toLocaleString("fr-FR")}</span>}
                  {me && <span className={styles.statStreak}><Flame size={13} /> {me.currentStreak}</span>}
                  <kbd className={styles.meKbd} dir="ltr"><Command size={11} />K</kbd>
                </span>
                <span className={styles.meAvatar}>
                  <span className={styles.meRing} aria-hidden />
                  {me ? me.username.slice(0, 1).toUpperCase() : <Command size={15} />}
                </span>
              </button>
            </div>
          </div>
        </header>
      )}

      <main ref={mainRef} className={`${styles.main} ${showDock ? styles.withDock : ""}`} data-enter={still ? undefined : ""}>
        {ready ? children : <PageLoader />}
      </main>

      {/* Dock Mobile (Floating Mihrab) */}
      {hydrated && showDock && (
        <nav className={styles.dock} aria-label="navigation">
          {dockLinks.map((l, i) => {
            const active = isActive(l.href);
            const Icon = l.icon;
            return (
              <React.Fragment key={l.href}>
              {i === 2 && (
                <button className={`${styles.orb} ${orbPage ? styles.orbOn : ""}`} onClick={() => { tap(); setLaunch(true); }} aria-label={t("launch.open")} aria-expanded={launch}>
                  <span className={styles.orbRing} aria-hidden />
                  <span className={styles.orbStar} aria-hidden>
                    <svg viewBox="0 0 40 40">
                      <path d="M20 2l5 8.5 9.5-2.5-2.5 9.5L40 20l-8 2.5 2.5 9.5-9.5-2.5L20 38l-5-8.5-9.5 2.5 2.5-9.5L0 20l8-2.5L5.5 8 15 10.5z" />
                    </svg>
                  </span>
                  <span className={styles.orbIcon}>{orbPage ? <orbPage.icon size={20} /> : <Sparkles size={20} />}</span>
                </button>
              )}
              <Link href={l.href} onClick={tap} className={`${styles.dockLink} ${active ? styles.dockOn : ""}`}>
                {active && (
                  <motion.span
                    layoutId="dockPill"
                    className={styles.dockPill}
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                  />
                )}
                <motion.span
                  className={styles.dockIcon}
                  animate={{ y: active ? -3 : 0, scale: active ? 1.15 : 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 22 }}
                >
                  <Icon size={20} />
                </motion.span>
                <span className={styles.dockLabel}>{l.href === "/khatma" ? t("nav.short.khatmas") : l.label}</span>
              </Link>
              </React.Fragment>
            );
          })}
        </nav>
      )}
      {hydrated && (
        <AnimatePresence>
          {far && (
            <motion.button className={`${styles.toTop} ${showDock ? styles.toTopDock : ""}`} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label={t("nav.top")} title={t("nav.top")}
              initial={{ opacity: 0, scale: 0.6, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6, y: 20 }}>
              <ArrowUp size={18} />
            </motion.button>
          )}
        </AnimatePresence>
      )}
      {hydrated && <Launcher open={launch} onClose={() => setLaunch(false)} me={me} />}
    </MeContext.Provider>
  );
};