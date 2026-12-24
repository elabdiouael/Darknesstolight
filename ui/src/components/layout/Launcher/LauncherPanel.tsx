"use client";

// Tilifoun: "L-Qobba" — kat-hezz rassek w kat-chouf qobba mghribiya mn l-ta7t:
//   l-fo9     : l-qualité (fwanis)
//   l-west    : 12 chrjem dayrin b l-qobba = 12 espace. D-dow kay-dkhol mn ch-chrjem li khtariti w kay-ktb f l-west
//               chno fih. Lamsa = dkhol. Zelle9 sba3k dayer b l-qobba w telle9 = dkhol f fin wsselti (l-west = la).
//   l-9ornat  : 4 mqarnasat = actions sra3
//   l-ta7t    : sebha dyal catégories d l-adhkar, l-lougha w déconnexion.
// L-ba7t: espaces, adhkar w 114 soura. L-jbid l-te7t kay-sedd.
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { ArrowUp, Compass, Flame, LogOut, Quote, ScrollText, Search, Sparkles, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { logout } from "@/services/api/axiosConfig";
import { LangSwitcher } from "@/components/common/LangSwitcher/LangSwitcher";
import { Quality } from "@/components/common/Quality/Quality";
import { useAdhkarProgress } from "@/lib/adhkarStore";
import { haptic } from "@/lib/motion/haptics";
import { useNawafilLog } from "@/lib/nawafilStore";
import { FARD, timesForDate } from "@/lib/prayerTimes";
import { toPrayerInput, useSalatSettings } from "@/lib/salatStore";
import { useNourHold } from "@/lib/three/useNourHold";
import { Group, Item, PAGES, useItems, useSearch } from "./items";
import type { LauncherProps } from "./Launcher";
import styles from "./LauncherPanel.module.css";

const N = PAGES.length, STEP = 360 / N;
const rad = (deg: number) => (deg * Math.PI) / 180;
const SPOTS = PAGES.map((_, i) => ({ x: Math.sin(rad(i * STEP)), y: -Math.cos(rad(i * STEP)) }));
const pt = (deg: number, r: number) => `${(r * Math.sin(rad(deg))).toFixed(2)} ${(-r * Math.cos(rad(deg))).toFixed(2)}`;
/** Najma d 12: 3 mrebb3at mdewwrin, r-rous dyalhom = l-blassa dyal ch-chrajem */
const SQUARES = [0, 30, 60].map((o) => `M${[0, 90, 180, 270].map((a) => pt(o + a, 100)).join("L")}Z`).join("");
/** Warda d 12 wr9a f l-west dyal l-qobba */
const ROSE = `M${Array.from({ length: 24 }, (_, i) => pt(i * 15, i % 2 ? 53 : 66)).join("L")}Z`;

const CORNERS: { at: string; label: DictKey; icon: React.ElementType; id: string }[] = [
  { at: "ts", id: "a-qibla", label: "launch.c.qibla", icon: Compass }, { at: "te", id: "a-hadith", label: "launch.c.hadith", icon: Quote },
  { at: "bs", id: "a-ayah", label: "launch.c.ayah", icon: ScrollText }, { at: "be", id: "a-top", label: "launch.c.top", icon: ArrowUp },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** S-ster li ta7t s-smiya f west l-qobba: ma3loma 7ayya ila kant, sinon wasf 9sir */
const useInfo = () => {
  const { t } = useI18n();
  const [settings] = useSalatSettings();
  const adhkar = useAdhkarProgress();
  const nawafil = useNawafilLog();
  const [now] = useState(() => Date.now());
  return (href: string, desc: DictKey) => {
    if (href === "/salat") {
      const input = toPrayerInput(settings), day = timesForDate(new Date(now), input), after = timesForDate(new Date(now + 86_400_000), input);
      const next = [...FARD.map((p) => ({ p, at: day[p]?.getTime() ?? NaN })), { p: "fajr" as const, at: after.fajr?.getTime() ?? NaN }].find((e) => e.at > now);
      const min = next ? Math.max(0, Math.round((next.at - now) / 60_000)) : 0;
      return next ? `${t(`salat.p.${next.p}` as DictKey)} \u2066−${pad(Math.floor(min / 60))}:${pad(min % 60)}\u2069` : t(desc);
    }
    if (href.startsWith("/adhkar") && adhkar.todayTotal) return t("home.nav.dhikr", { n: adhkar.todayTotal });
    if (href === "/nawafil") { const n = nawafil.rakat(adhkar.today); if (n) return `${n} / 12`; }
    return t(desc);
  };
};

const Dome = ({ go }: { go: ReturnType<typeof useItems>["go"] }) => {
  const { t } = useI18n();
  const path = usePathname();
  const here = Math.max(0, PAGES.findIndex((p) => path === p.href || path.startsWith(`${p.href}/`)));
  const info = useInfo();
  const box = useRef<HTMLDivElement>(null);
  const [{ at, turn }, setBeam] = useState({ at: here, turn: here * STEP });
  const g = useRef({ id: -1, x: 0, y: 0, on: false, at: here, eat: 0 });

  /** L-jiha l-9sira dima: mn 11 l 0 = khetwa wa7da, machi dawra kamla */
  const aim = (i: number) => {
    if (i === g.current.at) return;
    g.current.at = i;
    haptic("tick");
    setBeam((b) => ({ at: i, turn: b.turn + ((((i * STEP - b.turn) % 360) + 540) % 360) - 180 }));
  };
  const down = (e: React.PointerEvent, i: number) => {
    if (e.pointerType === "mouse") return;
    g.current = { ...g.current, id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
    aim(i);
    try { box.current?.setPointerCapture(e.pointerId); } catch { /* l-lamsa salat */ }
  };
  const move = (e: React.PointerEvent) => {
    const s = g.current, r = box.current?.getBoundingClientRect();
    if (e.pointerId !== s.id || !r) return;
    if (!s.on && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 14) return;
    if (!s.on) { s.on = true; box.current?.setAttribute("data-slide", ""); }
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const cancel = Math.hypot(dx, dy) < 58;
    box.current?.toggleAttribute("data-cancel", cancel);
    if (!cancel) aim(Math.round((((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360) / STEP) % N);
  };
  const up = (e: React.PointerEvent) => {
    const s = g.current, el = box.current;
    if (e.pointerId !== s.id) return;
    s.id = -1;
    const cancel = el?.hasAttribute("data-cancel");
    el?.removeAttribute("data-slide"); el?.removeAttribute("data-cancel");
    s.eat = e.timeStamp;       // capture: l-click ma kay-wselch l l-bouton -> hna fin kan-dkhlou
    if (cancel || e.type === "pointercancel") return;
    go(PAGES[s.at], el?.querySelector(`[data-i="${s.at}"]`));
  };
  const cur = PAGES[at];

  return (
    <div ref={box} className={styles.dome} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {CORNERS.map((c) => (
        <button key={c.id} type="button" className={styles.corner} data-at={c.at}
          onClick={(e) => go(c.id === "a-top" ? { run: () => window.scrollTo({ top: 0, behavior: "smooth" }) } : { href: c.id === "a-qibla" ? "/salat#qibla" : c.id === "a-hadith" ? "/salat#hadith" : "/khatma#ayah" }, e.currentTarget)}>
          <c.icon size={20} aria-hidden /><span>{t(c.label)}</span>
        </button>
      ))}
      <svg className={styles.lines} viewBox="-100 -100 200 200" aria-hidden>
        <circle r="100" pathLength={1} /><circle r="70.700" pathLength={1} /><path d={SQUARES} pathLength={1} />
      </svg>
      <svg className={styles.rose} viewBox="-100 -100 200 200" style={{ transform: `rotate(${turn / 2}deg)` }} aria-hidden><path d={ROSE} /></svg>
      <span className={styles.beam} style={{ transform: `rotate(${turn}deg)` }} aria-hidden />

      <button type="button" className={styles.eye} onClick={(e) => go(cur, e.currentTarget)}>
        <span key={at} className={styles.eyeIn}>
          <cur.icon size={24} aria-hidden />
          <strong>{t(cur.short ?? cur.key)}</strong>
          <small>{info(cur.href, cur.desc)}</small>
        </span>
      </button>

      {PAGES.map((p, i) => (
        <button key={p.href} type="button" data-i={i} className={styles.spot} data-on={at === i || undefined} aria-current={i === here ? "page" : undefined}
          style={{ "--x": SPOTS[i].x.toFixed(4), "--y": SPOTS[i].y.toFixed(4), "--i": i } as React.CSSProperties}
          onPointerDown={(e) => down(e, i)} onFocus={() => aim(i)}
          onClick={(e) => { if (g.current.eat && e.timeStamp - g.current.eat < 500) return; go(p, e.currentTarget); }}>
          <span className={styles.tile} data-glaze={i % 3}><i /><p.icon size={20} aria-hidden /></span>
          <span className={styles.name}>{t(p.short ?? p.key)}</span>
        </button>
      ))}
    </div>
  );
};

const GROUPS: { id: Group; label: DictKey }[] = [
  { id: "pages", label: "launch.pages" }, { id: "surahs", label: "launch.surahs" }, { id: "actions", label: "launch.actions" }, { id: "adhkar", label: "launch.adhkar" },
];

const Results = ({ list, go }: { list: Item[]; go: ReturnType<typeof useItems>["go"] }) => {
  const { t } = useI18n();
  if (!list.length) return <p className={styles.empty}>{t("launch.empty")}</p>;
  return GROUPS.map((g) => {
    const rows = list.filter((i) => i.group === g.id);
    return rows.length > 0 && (
      <section key={g.id} className={styles.group}>
        <h3>{t(g.label)}</h3>
        {rows.map((it) => (
          <button key={it.id} type="button" className={styles.row} style={{ "--tone": it.tone } as React.CSSProperties} onClick={(e) => go(it, e.currentTarget)}>
            <it.icon size={19} aria-hidden /><strong>{it.label}</strong>{it.hint && it.hint !== it.label && <small>{it.hint}</small>}
          </button>
        ))}
      </section>
    );
  });
};

const Inside = ({ onClose, me, grab }: Omit<LauncherProps, "open"> & { grab: (e: React.PointerEvent) => void }) => {
  const { t, lang } = useI18n();
  const { items, go } = useItems(onClose);
  const [q, setQ] = useState("");
  const [find, setFind] = useState(false);
  const list = useSearch(items, q);
  const input = useRef<HTMLInputElement>(null);
  const beads = items.filter((i) => i.group === "adhkar");
  const run = me?.currentStreak ?? 0;
  const days = lang === "ar" && run > 2 && run < 11 ? `${run} أيام` : t("launch.days", { n: run });

  return (
    <>
      <div className={styles.grab} onPointerDown={grab} aria-hidden />
      <header className={styles.head} data-find={find || undefined}>
        <div className={styles.me} onPointerDown={grab} inert={find}>
          <span className={styles.avatar}>{(me?.username ?? "?").slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{me?.username ?? "\u00a0"}</strong>
            {me && <p><span><Sparkles size={13} aria-hidden /> {me.nourPoints.toLocaleString("fr-FR")} {t("launch.nour")}</span><span><Flame size={13} aria-hidden /> {days}</span></p>}
          </div>
        </div>
        <label className={styles.find}>
          <Search size={18} aria-hidden />
          <input ref={input} type="search" enterKeyHint="go" value={q} tabIndex={find ? 0 : -1} placeholder={t("launch.search")} aria-label={t("launch.search")}
            onChange={(e) => setQ(e.target.value)} onFocus={() => setFind(true)} onKeyDown={(e) => { if (e.key === "Enter" && q && list[0]) go(list[0]); }} />
        </label>
        <button type="button" className={styles.round} aria-label={find ? t("common.cancel") : t("common.close")}
          onClick={() => { if (find) { setFind(false); setQ(""); input.current?.blur(); } else onClose(); }}><X size={19} /></button>
      </header>

      {find && q ? <div className={styles.body}><Results list={list} go={go} /></div> : (
        <div className={styles.body}>
          <Quality live className={styles.quality} />
          <Dome go={go} />
          <section className={styles.beads}>
            <h3>{t("launch.adhkar")}</h3>
            <div className={styles.string}>
              {beads.map((it) => (
                <button key={it.id} type="button" className={styles.bead} style={{ "--tone": it.tone } as React.CSSProperties} onClick={(e) => go(it, e.currentTarget)}>
                  <i aria-hidden><it.icon size={19} /></i><span>{it.label}</span>
                </button>
              ))}
            </div>
          </section>
          <footer className={styles.foot}>
            <LangSwitcher />
            <button type="button" className={styles.logout} onClick={logout}><LogOut size={16} aria-hidden /> {t("nav.logout")}</button>
          </footer>
        </div>
      )}
    </>
  );
};

export const LauncherPanel = ({ open, onClose, me }: LauncherProps) => {
  const { t } = useI18n();
  const drag = useDragControls();
  useNourHold(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); onClose(); } };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="scrim" className={styles.scrim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} />
          <motion.div key="panel" className={styles.panel} role="dialog" aria-modal="true" aria-label={t("launch.title")} tabIndex={-1}
            ref={(el: HTMLDivElement | null) => { if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true }); }}
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 32, mass: 0.9 }}
            drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.85 }}
            onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 650) onClose(); }}>
            <Inside onClose={onClose} me={me} grab={(e) => drag.start(e)} />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
