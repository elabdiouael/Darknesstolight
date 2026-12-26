"use client";

// 5 biban l 5 souwar (Al-Mulk, Yasin, Al-Kahf, Al-Waqi'a, Ad-Duha). Kol bab b chkel, naqch w "3alam" dyalo mn l-ma3na dyal s-sourate.
// PC: hover / focus -> l-bab kay-t7ell. Tilifoun: s-sba3 fo9 l-bab -> kay-t7ell, w l-Mushaf kay-t7ell mn wrah.
// Kolchi b wa7ed l-variable CSS (--open: 0 m-sdoud, 1 m-7loul) -> transform / opacity ghir.
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenText } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { clamp01, scrub, smooth } from "@/lib/motion/scrub";
import { ARCH, ArchKind } from "@/lib/arches";
import { getSurah } from "@/lib/quran";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import styles from "./SurahDoors.module.css";

/** Ch7al kay-tsenna l-lamsa bach l-bab yban m-7loul 9bel ma n-dkhlou l l-Mushaf */
const OPENING = 620;

const tile = (box: string, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`)}")`;

const STARS = [[18, 34], [40, 88], [58, 22], [76, 66], [96, 14], [118, 52], [140, 26], [156, 84], [182, 44], [28, 130], [172, 126], [100, 96], [62, 118], [134, 112], [12, 82], [188, 92]];

type Door = { id: number; arch: ArchKind; look: string; tile: string; size: string; scene: React.ReactNode };
const DOORS: Door[] = [
  {
    // 67:3 "sab3a samawatin tiba9an" — sb3 smawat wa7da fo9 wa7da, w 67:5 l-masabih (n-njoum)
    id: 67, arch: "pointed", look: styles.mulk, size: "46px",
    tile: tile("-69 -69 138 138", '<path d="M0-69L20.2-48.8H48.8V-20.2L69 0 48.8 20.2V48.8H20.2L0 69-20.2 48.8H-48.8V20.2L-69 0-48.8-20.2V-48.8H-20.2Z" fill="#131f52" stroke="#aebdf2" stroke-width="4"/><path d="M0-32L9-23H23V-9L32 0 23 9V23H9L0 32-9 23H-23V9L-32 0-23-9V-23H-9Z" fill="#7c90dd"/>'),
    scene: (
      <>
        {[330, 285, 240, 198, 158, 120, 84].map((r, i) => <circle key={r} cx="100" cy="300" r={r} fill={`hsl(${232 - i * 4} ${62 - i * 2}% ${8 + i * 6}%)`} />)}
        <g className={styles.lit} fill="#e9efff">{STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1 : 1.9} />)}</g>
        <path className={styles.rise} d="M112 58a32 32 0 1 0 22 54 26 26 0 1 1-22-54z" fill="#f4f0dc" />
      </>
    ),
  },
  {
    // 36:33-34 l-ard l-mayta li 7yat: jnan dyal nkhel, w l-3youn
    id: 36, arch: "horseshoe", look: styles.yasin, size: "42px",
    tile: tile("0 0 48 48", '<path fill="#0b4a34" d="M0 0h48v48H0z"/><g fill="none" stroke="#8fd9b0" stroke-width="1.6"><circle cx="0" cy="0" r="24"/><circle cx="48" cy="0" r="24"/><circle cx="0" cy="48" r="24"/><circle cx="48" cy="48" r="24"/></g><circle cx="24" cy="24" r="3.4" fill="#e6cf86"/><circle cx="0" cy="24" r="1.8" fill="#e6cf86"/><circle cx="48" cy="24" r="1.8" fill="#e6cf86"/><circle cx="24" cy="0" r="1.8" fill="#e6cf86"/><circle cx="24" cy="48" r="1.8" fill="#e6cf86"/>'),
    scene: (
      <>
        <path fill="#063a35" d="M0 0h200v300H0z" />
        <circle className={styles.lit} cx="100" cy="112" r="96" fill="#2f9a74" opacity="0.5" />
        <circle className={styles.rise} cx="100" cy="112" r="34" fill="#f6eaa9" />
        <path fill="#0f6a4b" d="M0 188c40-22 74-20 100-6 30-16 68-14 100 8v110H0z" />
        <g fill="#04281f">
          <path d="M40 232c2-34 0-62-6-86l5-1c7 26 9 54 8 87zM36 146c-12-10-26-9-34 2 12-4 22-3 34-2zm0 0c-4-14-16-20-28-15 12 1 20 6 28 15zm0 0c4-14 14-21 27-17-12 2-19 7-27 17zm0 0c12-9 25-7 32 4-11-5-20-5-32-4zm0 0c-9 6-14 15-12 27 3-11 6-18 12-27zm0 0c8 6 13 14 12 26-4-11-7-18-12-26z" />
          <path d="M160 236c-3-30-1-58 5-80l5 1c-5 24-7 50-4 79zM166 156c-12-9-25-7-33 4 12-5 21-5 33-4zm0 0c-4-14-15-20-27-16 12 2 19 7 27 16zm0 0c4-14 16-20 28-15-12 1-20 6-28 15zm0 0c12-10 26-8 33 3-12-5-21-4-33-3zm0 0c-8 6-13 15-11 26 3-11 6-18 11-26zm0 0c9 6 13 15 12 26-4-10-7-17-12-26z" />
        </g>
        <path fill="#0a4c38" d="M0 226c50-12 84-8 100 2 20-12 64-12 100-2v74H0z" />
        <path className={styles.lit} fill="#bfeedd" d="M96 210c10 12-12 20-4 34s-22 26-30 56h84c-6-28-38-38-32-56s-10-22-18-34z" />
      </>
    ),
  },
  {
    // 18:17 ch-chems li kat-mil 3la l-kahf dyalhom: chou3a3 mayel dakhel mn l-fo9
    id: 18, arch: "cave", look: styles.kahf, size: "210px",
    tile: tile("0 0 210 210", '<path fill="#4a4640" d="M0 0h210v210H0z"/><path fill="#565149" d="M0 0l62 18 22 54-46 40L0 92zM120 0h90v46l-52 30-44-34zM88 116l58-22 64 34v82H132l-54-40z"/><path fill="#3d3933" d="M62 18l58-18-6 42 44 34-12 18-58 22-4-44zM0 126l38-14 40 58-14 40H0z"/><g fill="none" stroke="#2a2621" stroke-width="2.4"><path d="M0 92l38 20 40 58 54 40M38 112l46-40L62 18M84 72l4 44 58-22 64 34M146 94l12-18 52-30M114 42l44 34"/></g><g fill="none" stroke="#7d766a" stroke-width="1"><path d="M2 90l37 19 46-40M147 91l12-17 50-29M90 115l56-21"/></g>'),
    scene: (
      <>
        <path fill="#1a1510" d="M0 0h200v300H0z" />
        <path fill="#2b2119" d="M18 300L10 190l22-88 38-52 52-18 42 38 22 74 6 156z" />
        <path fill="#443220" d="M40 300l-4-104 24-74 38-36 36 20 26 62 6 132z" />
        <path fill="#6b4c28" d="M62 300l2-92 20-52 24-20 26 30 14 60 2 74z" />
        <path className={styles.shaft} fill="#ffe7ab" d="M168 0l32 0 0 40L118 300H22z" />
        <path className={styles.lit} fill="#ffdf96" d="M22 300c10-26 80-32 96 0z" />
        <path fill="#120e0a" d="M0 300v-58l20 10 16 22 24 12 6 14zM200 300v-70l-18 14-10 30-22 10-6 16zM0 0h56l-14 26-18 10-8 30L0 74zM200 0v58l-14-14-10-24-22-8-6-12z" />
      </>
    ),
  },
  {
    // 56:4-6 l-jbal li kat-tfettet, w s-sma li kat-t9esem b n-nour
    id: 56, arch: "lobed", look: styles.waqia, size: "38px 58px",
    tile: tile("0 0 38 58", '<path fill="#3c1547" d="M0 0h38v58H0z"/><path fill="#541f63" d="M19 5l14 24-14 24L5 29z"/><path fill="none" stroke="#d9a6e8" stroke-width="1.3" d="M19 0l19 29-19 29L0 29z"/><g fill="#eccf8c"><circle cx="19" cy="29" r="3.6"/><circle cx="0" cy="0" r="3"/><circle cx="38" cy="0" r="3"/><circle cx="0" cy="58" r="3"/><circle cx="38" cy="58" r="3"/></g>'),
    scene: (
      <>
        <path fill="#1c0a33" d="M0 0h200v300H0z" />
        <path fill="#46195c" d="M0 96c60 26 140 26 200 0v204H0z" />
        <path fill="#9a3a78" d="M0 158c60 22 140 22 200 0v142H0z" />
        <g className={styles.lit} fill="#ffe9ff">{STARS.slice(0, 9).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.1 : 1.8} />)}</g>
        <path className={styles.rift} fill="#ffe2b8" d="M92 0L80 44 97 80 78 122 95 158 82 194 97 238 101 270 104 236 96 194 110 158 94 122 116 80 101 44 118 0z" />
        <path fill="#2f0f3f" d="M0 216l34-46 20 24 26-52 30 58 22-30 26 40 18-20 24 34v76H0z" />
        <path fill="#17061f" d="M0 256l30-30 28 22 34-34 40 40 30-22 38 30v38H0z" />
      </>
    ),
  },
  {
    // 93:1 "wa d-duha": ch-chems kat-tla3 fo9 r-remla
    id: 93, arch: "ogee", look: styles.duha, size: "100% 100%",
    tile: "repeating-conic-gradient(from 0deg at 50% 60%, #d99a35 0 7.5deg, #c08023 7.5deg 15deg)",
    scene: (
      <>
        <path fill="#f3b04f" d="M0 0h200v300H0z" />
        <path fill="#f9cb74" d="M0 70c60-20 140-20 200 0v230H0z" />
        <path fill="#fde2a2" d="M0 134c60-16 140-16 200 0v166H0z" />
        <g className={styles.rise}>
          <g fill="#fff3cf" opacity="0.75">{Array.from({ length: 16 }, (_, i) => <path key={i} d="M97 112l3-96 3 96z" transform={`rotate(${i * 22.5} 100 120)`} />)}</g>
          <circle cx="100" cy="120" r="38" fill="#fffaf0" />
        </g>
        <path fill="#dd8b34" d="M0 196c46-24 86-10 116 8 28 14 56 6 84-8v104H0z" />
        <path fill="#b5651f" d="M0 236c30-4 60-22 96-12 40 12 62 24 104 4v72H0z" />
        <path fill="#8a4715" d="M0 268c56-20 108 12 200-14v46H0z" />
      </>
    ),
  },
];

/** L-bab dyal had l-we9t: Al-Kahf nhar j-jem3a (w liltha), Ad-Duha f s-sba7, Al-Waqi'a f l-3chiya, Al-Mulk 9bel n-n3as */
const doorOfNow = (d: Date) => {
  const h = d.getHours(), day = d.getDay();
  if ((day === 5 && h < 18) || (day === 4 && h >= 18)) return 18;
  return h >= 5 && h < 12 ? 93 : h >= 17 && h < 21 ? 56 : h >= 21 || h < 5 ? 67 : 36;
};

export const SurahDoors = ({ id, scrubs }: { id: string; scrubs: boolean }) => {
  const { t, lang, surahName, surahMeaning } = useI18n();
  const router = useRouter();
  const rail = useRef<HTMLDivElement>(null);
  const [now] = useState(() => doorOfNow(new Date()));
  const [mid, setMid] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const press = useRef({ id: 0, at: 0, timer: 0 });

  useEffect(() => {
    const el = rail.current, p = press.current;
    if (!el) return;
    // Tilifoun: s-saff kay-bda b l-bab dyal had l-we9t f l-west (scroll dyal s-saff ghir, l-page ma kat-t7errekch)
    const first = el.querySelector<HTMLElement>(`[data-door="${now}"]`);
    if (first && el.scrollWidth > el.clientWidth) {
      const a = first.getBoundingClientRect(), b = el.getBoundingClientRect();
      el.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2);
    }
    // L-bab li f l-west dyal s-saff: m-7loul chwiya (kay-3ayet lik). F coverflow (ta7t) l-7sab mn s-scroll: r-rotation kat-ghellet l-observer
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setMid(Number((e.target as HTMLElement).dataset.door)); },
      { root: el, rootMargin: "0px -49% 0px -49%" });
    if (!scrubs) el.querySelectorAll("[data-door]").forEach((d) => io.observe(d));
    // Mli kan-khrjou mn l'accueil (Activity kat-khbbi l-page): l-bab kay-t-ssedd bach nel9awh mseddoud mli n-rej3ou
    return () => { io.disconnect(); clearTimeout(p.timer); setOpen(null); };
  }, [now, scrubs]);

  // Tilifoun: l-biban 3la nos dayra (coverflow). Mli s-saff kay-dkhol l l-écran, kay-khorjou men mor l-bab li f l-west;
  // mn ba3d s-sba3 howa li kay-dewwerhom.
  useEffect(() => {
    const el = rail.current;
    if (!el || !scrubs) return;
    const doors = Array.from(el.querySelectorAll<HTMLElement>("[data-door]"));
    let xs: number[] = [], best = -1, w = 1, cw = 1, fan = 0, raf = 0;
    const measure = () => { cw = el.clientWidth; w = (doors[0]?.offsetWidth ?? 1) + 16; xs = doors.map((d) => d.offsetLeft + d.offsetWidth / 2); };
    const draw = () => {
      raf = 0;
      const mid = el.scrollLeft + cw / 2;
      const near = xs.reduce((b, x, i) => (Math.abs(x - mid) < Math.abs(xs[b] - mid) ? i : b), 0);
      if (near !== best) { best = near; setMid(Number(doors[near].dataset.door)); }
      doors.forEach((d, i) => {
        const k = (xs[i] - mid) / w, a = Math.max(-2, Math.min(2, k)), out = Math.abs(a);
        if (Math.abs(k) > 2.4) return;
        d.style.transform = `perspective(1100px) translate3d(${((-a * 0.16 - k * (1 - fan)) * w).toFixed(1)}px,${((1 - fan) * 130).toFixed(1)}px,${(-out * 130 - (1 - fan) * 160).toFixed(0)}px) rotateY(${(a * -34 * fan).toFixed(2)}deg)`;
        d.style.zIndex = String(10 - Math.round(out * 3));
        d.style.opacity = (1 - 0.32 * Math.min(1, out)).toFixed(3);
      });
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const ro = new ResizeObserver(() => { measure(); ask(); });
    ro.observe(el);
    el.addEventListener("scroll", ask, { passive: true });
    const off = scrub(el, ({ y, vh }) => { const f = smooth(clamp01((vh + y) / vh), 0.1, 0.62); if (f !== fan) { fan = f; draw(); } });
    return () => {
      off(); ro.disconnect(); el.removeEventListener("scroll", ask); cancelAnimationFrame(raf);
      doors.forEach((d) => { d.style.transform = d.style.zIndex = d.style.opacity = ""; });
    };
  }, [scrubs]);

  const down = (e: React.PointerEvent, door: number) => {
    if (e.pointerType === "mouse") return;
    if (open !== door) press.current.at = e.timeStamp;
    setOpen(door);
  };
  const go = (e: React.MouseEvent, door: number) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    setQuranGoto(door);
    // Souris / clavier: l-bab deja m-7loul (hover / focus). Lamsa: ntsennaw l-bab y-t7ell.
    const wait = open === door ? OPENING - (e.timeStamp - press.current.at) : 0;
    if (wait <= 0) return;
    e.preventDefault();
    clearTimeout(press.current.timer);
    press.current.timer = window.setTimeout(() => router.push(quranHref(door)), wait);
  };

  return (
    <section id={id} className={styles.wrap}>
      <h2 className={styles.title}>{t("home.quick.title")}</h2>
      <p className={styles.sub}>{t("home.quick.sub")}</p>
      <div className={styles.rail} ref={rail} data-reveal-off data-scrubs={scrubs || undefined}>
        {DOORS.map((d) => {
          const s = getSurah(d.id), arch = ARCH[d.arch];
          const art = <span className={styles.art} style={{ backgroundImage: d.tile, backgroundSize: d.size }}><b className="quran-text">{s.ar}</b></span>;
          return (
            <Link key={d.id} href={quranHref(d.id)} onPointerDown={(e) => down(e, d.id)} onClick={(e) => go(e, d.id)}
              className={`${styles.door} ${d.look}`} data-door={d.id} data-now={now === d.id || undefined} data-mid={mid === d.id || undefined} data-open={open === d.id || undefined}
              aria-label={`${surahName(s)}, ${t(`home.quick.when.${d.id}` as DictKey)}`}>
              <span className={styles.wall} aria-hidden>
                <span className={styles.well}>
                  <span className={styles.scene} style={{ clipPath: arch.clip }}>
                    <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax slice">{d.scene}</svg>
                    <span className={styles.inside}>
                      {lang !== "ar" && <em>{surahMeaning(s)}</em>}
                      <small>{t("home.quick.verses", { n: s.verses })}</small>
                      <span className={styles.read}><BookOpenText size={16} /> {t("home.quick.read")}</span>
                    </span>
                  </span>
                  <span className={styles.leaves} style={d.arch === "cave" ? { clipPath: arch.clip } : undefined}>
                    <span className={`${styles.leaf} ${styles.leafL}`} style={{ clipPath: d.arch === "cave" ? undefined : arch.left }}>{art}<i /></span>
                    <span className={`${styles.leaf} ${styles.leafR}`} style={{ clipPath: d.arch === "cave" ? undefined : arch.right }}>{art}<i /></span>
                  </span>
                  <svg className={styles.frame} viewBox="0 0 100 100" preserveAspectRatio="none"><path d={arch.path} /></svg>
                </span>
              </span>
              <span className={styles.spill} aria-hidden />
              <span className={styles.plate} data-bare>
                <strong>{surahName(s)}</strong>
                <span>{t(`home.quick.when.${d.id}` as DictKey)}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
