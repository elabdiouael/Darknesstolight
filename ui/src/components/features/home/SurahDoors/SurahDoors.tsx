"use client";

// Riwaq dyal 5 biban sghar (Al-Mulk, Yasin, Al-Kahf, Al-Waqi'a, Ad-Duha). Nefs l-khchba l-khedra w d-dhab,
// walakin KOL BAB KAY-T7ELL B TARI9TO, mn aya dyal s-soura nit:
//   67:3  "sab3a samawatin tiba9an"      -> sb3 9was wa7da f wa7da, kat-t7ell sma mor sma 7ta l l-9mar
//   36    l-bab dyal jnan (36:34)         -> jouj deffat 3la l-mefsla
//   18    l-kahf                          -> s-skhra kat-tdegdeg l l-jenb, w ch-chems kat-dkhol mayla (18:17)
//   56:3  "khafidatun rafi3a"            -> deffa kat-hbet w deffa kat-tla3
//   93:1  "wa d-duha"                    -> chou3a3 mat-wi b7al mrew7a, kat-t-fre9 w ch-chems kat-tla3
// PC: hover / focus. Tilifoun: s-sba3 fo9 l-bab -> kay-t7ell, w l-Mushaf kay-t7ell mn wrah.
// Kolchi b wa7ed l-variable CSS (--open: 0 m-sdoud, 1 m-7loul) -> transform / opacity ghir.
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenText } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { DictKey } from "@/i18n/dictionaries";
import { ARCH, ArchKind } from "@/lib/arches";
import { clamp01, scrub, smooth } from "@/lib/motion/scrub";
import { getSurah } from "@/lib/quran";
import { quranHref, setQuranGoto } from "@/lib/quranGoto";
import { useRug } from "@/lib/useRug";
import { SectionHead } from "../SectionHead/SectionHead";
import styles from "./SurahDoors.module.css";

/** Ch7al kay-tsenna l-lamsa bach l-bab yban m-7loul 9bel ma n-dkhlou l l-Mushaf */
const OPENING = 760;

const tile = (box: string, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`)}")`;
const vars = (o: Record<string, string | number>) => o as React.CSSProperties;

const STARS = [[18, 34], [40, 88], [58, 22], [76, 66], [96, 14], [118, 52], [140, 26], [156, 84], [182, 44], [28, 130], [172, 126], [100, 96], [62, 118], [134, 112], [12, 82], [188, 92]];

/* ---------- 67: sb3 smawat ---------- */
/** Nefs l-9ews m-sgher 3la l-9a3ida dyalo (viewBox 0..100) */
const shrink = (path: string, k: number) => `${path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${+(50 + (x - 50) * k).toFixed(2)} ${+(100 + (y - 100) * k).toFixed(2)}`)}Z`;
const HEAVENS = Array.from({ length: 7 }, (_, i) => {
  const out = 1 - i * 0.128, inn = i < 6 ? 1 - (i + 1) * 0.128 : 0;
  return { d: shrink(ARCH.pointed.path, out) + (inn ? shrink(ARCH.pointed.path, inn) : ""), k: inn ? 1.08 / inn - 1 : 3.4 };
});
const Heavens = () => (
  <svg className={styles.heavens} viewBox="0 0 100 100" preserveAspectRatio="none">
    {HEAVENS.map((h, i) => <path key={i} d={h.d} fillRule="evenodd" fill={`hsl(${156 - i} ${58 - i * 2}% ${9 + i * 4.2}%)`} data-last={i === 6 || undefined} style={vars({ "--k": h.k.toFixed(3), "--n": i })} />)}
  </svg>
);

/* ---------- 36 / 56: jouj deffat ---------- */
const Leaves = ({ art, size, kind }: { art: string; size: string; kind: "hinge" | "scale" }) => {
  const skin = { backgroundImage: art, backgroundSize: size };
  const arch = kind === "hinge" ? ARCH.horseshoe : undefined;
  return (
    <span className={styles.leaves} data-kind={kind}>
      <span className={styles.leafL} style={{ clipPath: arch?.left }}><i style={skin} /></span>
      <span className={styles.leafR} style={{ clipPath: arch?.right }}><i style={skin} /></span>
    </span>
  );
};

/* ---------- 18: s-skhra ---------- */
const Rock = () => (
  <span className={styles.rock}>
    <svg viewBox="0 0 200 200">
      <path fill="#0d4431" d="M100 3l44 10 34 32 19 47-9 50-33 38-49 17-52-9-35-35-16-48 12-51 37-39z" />
      <path fill="#14634a" d="M100 3l44 10 34 32-46 19-50-8-46 19L51 27z" />
      <path fill="#0a3324" d="M197 92l-9 50-33 38-49 17 22-52 26-40z" />
      <path fill="#1a7a5a" opacity="0.55" d="M51 27l49-24 26 6-44 47-46 19z" />
      {/* 3ro9 d d-dhab f r-rkham l-khder */}
      <path fill="none" stroke="#d9b562" strokeWidth="2.2" strokeLinejoin="round" d="M20 66l34 16 28-26 50 8 22 41 34 37M54 82l12 46-28 40M66 128l62 17-22 52M128 145l26-40M132 64l46-19" />
      <path fill="none" stroke="#f1dca2" strokeWidth="0.8" d="M82 56l-10 34 24 22M154 105l-34 4" />
    </svg>
  </span>
);

/* ---------- 93: mrew7a d chou3a3 ---------- */
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const a = -90 + i * 15, b = a + 15, side = i < 6 ? -1 : 1;
  const p = (deg: number) => { const r = (deg * Math.PI) / 180; return `${(100 + Math.sin(r) * 420).toFixed(1)} ${(300 - Math.cos(r) * 420).toFixed(1)}`; };
  return { d: `M100 300L${p(a)}L${p(b)}Z`, to: side * 104 - (a + b) / 2 };
});
const Fan = () => (
  <svg className={styles.fan} viewBox="0 0 200 300" preserveAspectRatio="xMidYMax slice">
    {RAYS.map((r, i) => <path key={i} d={r.d} fill={i % 2 ? "#0c4632" : "#156a4c"} style={vars({ "--to": `${r.to}deg`, "--n": i < 6 ? i : 11 - i })} />)}
  </svg>
);

type Door = { id: number; arch: ArchKind; look: string; way: React.ReactNode; scene: React.ReactNode };
const DOORS: Door[] = [
  {
    id: 67, arch: "pointed", look: styles.mulk, way: <Heavens />,
    scene: (
      <>
        <path fill="#04190f" d="M0 0h200v300H0z" />
        {[330, 270, 212, 158, 108].map((r, i) => <circle key={r} cx="100" cy="330" r={r} fill={`hsl(156 52% ${8 + i * 4}%)`} />)}
        <g className={styles.lit} fill="#f8ecc9">{STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.8} />)}</g>
        <path className={styles.rise} d="M112 62a40 40 0 1 0 28 68 33 33 0 1 1-28-68z" fill="#f3dda3" />
      </>
    ),
  },
  {
    id: 36, arch: "horseshoe", look: styles.yasin,
    way: <Leaves kind="hinge" size="26px" art={tile("0 0 48 48", '<path fill="#0b4030" d="M0 0h48v48H0z"/><g fill="none" stroke="#c9a353" stroke-width="2"><circle cx="0" cy="0" r="24"/><circle cx="48" cy="0" r="24"/><circle cx="0" cy="48" r="24"/><circle cx="48" cy="48" r="24"/></g><circle cx="24" cy="24" r="4" fill="#e3c27a"/>')} />,
    scene: (
      <>
        <path fill="#0c4634" d="M0 0h200v300H0z" />
        <circle className={styles.lit} cx="100" cy="112" r="96" fill="#3f9a72" opacity="0.55" />
        <circle className={styles.rise} cx="100" cy="112" r="36" fill="#f6e4a8" />
        <path fill="#17694b" d="M0 188c40-22 74-20 100-6 30-16 68-14 100 8v110H0z" />
        <g fill="#04241a">
          <path d="M40 232c2-34 0-62-6-86l5-1c7 26 9 54 8 87zM36 146c-12-10-26-9-34 2 12-4 22-3 34-2zm0 0c-4-14-16-20-28-15 12 1 20 6 28 15zm0 0c4-14 14-21 27-17-12 2-19 7-27 17zm0 0c12-9 25-7 32 4-11-5-20-5-32-4zm0 0c-9 6-14 15-12 27 3-11 6-18 12-27zm0 0c8 6 13 14 12 26-4-11-7-18-12-26z" />
          <path d="M160 236c-3-30-1-58 5-80l5 1c-5 24-7 50-4 79zM166 156c-12-9-25-7-33 4 12-5 21-5 33-4zm0 0c-4-14-15-20-27-16 12 2 19 7 27 16zm0 0c4-14 16-20 28-15-12 1-20 6-28 15zm0 0c12-10 26-8 33 3-12-5-21-4-33-3zm0 0c-8 6-13 15-11 26 3-11 6-18 11-26zm0 0c9 6 13 15 12 26-4-10-7-17-12-26z" />
        </g>
        <path fill="#0b4632" d="M0 226c50-12 84-8 100 2 20-12 64-12 100-2v74H0z" />
        <path className={styles.lit} fill="#f3e3b0" d="M96 210c10 12-12 20-4 34s-22 26-30 56h84c-6-28-38-38-32-56s-10-22-18-34z" />
      </>
    ),
  },
  {
    id: 18, arch: "cave", look: styles.kahf, way: <Rock />,
    scene: (
      <>
        <path fill="#04160e" d="M0 0h200v300H0z" />
        <path fill="#08281b" d="M18 300L10 190l22-88 38-52 52-18 42 38 22 74 6 156z" />
        <path fill="#0e3d2b" d="M40 300l-4-104 24-74 38-36 36 20 26 62 6 132z" />
        <path fill="#1b5a42" d="M62 300l2-92 20-52 24-20 26 30 14 60 2 74z" />
        <path className={styles.shaft} fill="#f6e2a4" d="M168 0l32 0 0 40L118 300H22z" />
        <path className={styles.lit} fill="#f6e2a4" d="M22 300c10-26 80-32 96 0z" />
        <path fill="#031009" d="M0 300v-58l20 10 16 22 24 12 6 14zM200 300v-70l-18 14-10 30-22 10-6 16zM0 0h56l-14 26-18 10-8 30L0 74zM200 0v58l-14-14-10-24-22-8-6-12z" />
      </>
    ),
  },
  {
    id: 56, arch: "lobed", look: styles.waqia,
    way: <Leaves kind="scale" size="22px 34px" art={tile("0 0 38 58", '<path fill="#093527" d="M0 0h38v58H0z"/><path fill="#125a42" d="M19 5l14 24-14 24L5 29z"/><path fill="none" stroke="#c9a353" stroke-width="1.6" d="M19 0l19 29-19 29L0 29z"/><g fill="#e3c27a"><circle cx="19" cy="29" r="4"/><circle cx="0" cy="0" r="3"/><circle cx="38" cy="0" r="3"/><circle cx="0" cy="58" r="3"/><circle cx="38" cy="58" r="3"/></g>')} />,
    scene: (
      <>
        <path fill="#04190f" d="M0 0h200v300H0z" />
        <path fill="#0a3b2a" d="M0 96c60 26 140 26 200 0v204H0z" />
        <path fill="#1b6b4e" d="M0 158c60 22 140 22 200 0v142H0z" />
        <g className={styles.lit} fill="#f8ecc9">{STARS.slice(0, 9).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 2.6} />)}</g>
        <path className={styles.rift} fill="#f6e2a4" d="M92 0L80 44 97 80 78 122 95 158 82 194 97 238 101 270 104 236 96 194 110 158 94 122 116 80 101 44 118 0z" />
        <path fill="#0a3324" d="M0 216l34-46 20 24 26-52 30 58 22-30 26 40 18-20 24 34v76H0z" />
        <path fill="#04190f" d="M0 256l30-30 28 22 34-34 40 40 30-22 38 30v38H0z" />
      </>
    ),
  },
  {
    id: 93, arch: "ogee", look: styles.duha, way: <Fan />,
    scene: (
      <>
        <path fill="#d8b562" d="M0 0h200v300H0z" />
        <path fill="#e8cb80" d="M0 70c60-20 140-20 200 0v230H0z" />
        <path fill="#f5e3ae" d="M0 134c60-16 140-16 200 0v166H0z" />
        <g className={styles.rise}>
          <g fill="#fbf1d2" opacity="0.8">{Array.from({ length: 16 }, (_, i) => <path key={i} d="M97 112l3-96 3 96z" transform={`rotate(${i * 22.5} 100 120)`} />)}</g>
          <circle cx="100" cy="120" r="40" fill="#fffaf0" />
        </g>
        <path fill="#3f9068" d="M0 196c46-24 86-10 116 8 28 14 56 6 84-8v104H0z" />
        <path fill="#176a4c" d="M0 236c30-4 60-22 96-12 40 12 62 24 104 4v72H0z" />
        <path fill="#0a3b2a" d="M0 268c56-20 108 12 200-14v46H0z" />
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
  const [now] = useState(() => doorOfNow(new Date()));
  /** L-bab li kan-hdrou 3lih f l-lou7a: li fo9o l-curseur, sinon dyal had l-we9t */
  const [on, setOn] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const press = useRef({ at: 0, timer: 0 }), riwaq = useRef<HTMLDivElement>(null), rail = useRef<HTMLDivElement>(null);
  useRug(riwaq);

  // Mli kan-khrjou mn l'accueil (Activity kat-khbbi l-page): l-bab kay-t-ssedd bach nel9awh mseddoud mli n-rej3ou
  useEffect(() => {
    const p = press.current;
    return () => { clearTimeout(p.timer); setOpen(null); setOn(null); };
  }, []);

  // L-biban 3la nos dayra: mli r-riwaq kay-dkhol l l-écran kay-khorjou men mor l-bab d l-west w kay-dourou 7ewlou.
  // F l-lekher kay-b9aw 3la 9ews khfif (l-jnab m-dewwrin l l-west); l-5 dima banin.
  useEffect(() => {
    const el = rail.current;
    if (!el || !scrubs) return;
    const doors = Array.from(el.querySelectorAll<HTMLElement>("[data-door]"));
    let fan = -1;
    const off = scrub(el, ({ y, vh, vw }) => {
      const f = smooth(clamp01((vh + y) / vh), 0.02, 0.44);
      if (f === fan) return;
      fan = f;
      const c = doors[2].offsetLeft + doors[2].offsetWidth / 2, turn = vw <= 640 ? 11 : 13;
      doors.forEach((d, i) => {
        const k = i - 2, out = Math.abs(k), r = 1 - f, x = (c - d.offsetLeft - d.offsetWidth / 2) * r;
        d.style.transform = `perspective(1000px) translate3d(${x.toFixed(1)}px,${(r * (70 + out * 26)).toFixed(1)}px,${(-out * 24 * f - r * (120 + out * 90)).toFixed(0)}px) rotateY(${(-k * turn * f + k * 62 * f * r * 4).toFixed(2)}deg)`;
        d.style.zIndex = String(5 - out);
        d.style.opacity = (0.35 + 0.65 * smooth(f, 0.1, 0.55 + out * 0.15)).toFixed(3);
      });
    });
    return () => { off(); doors.forEach((d) => { d.style.transform = d.style.zIndex = d.style.opacity = ""; }); };
  }, [scrubs]);

  const down = (e: React.PointerEvent, door: number) => {
    if (e.pointerType === "mouse") return;
    if (open !== door) press.current.at = e.timeStamp;
    setOpen(door);
    setOn(door);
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

  const shown = getSurah(on ?? now);
  return (
    <section id={id}>
      <SectionHead title={t("home.quick.title")} sub={t("home.quick.sub")} />
      <div ref={riwaq} className={styles.riwaq}>
        <div ref={rail} className={styles.rail} data-reveal-off>
          {DOORS.map((d) => {
            const s = getSurah(d.id), arch = ARCH[d.arch];
            return (
              <Link key={d.id} href={quranHref(d.id)} onPointerDown={(e) => down(e, d.id)} onClick={(e) => go(e, d.id)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(d.id); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setOn(null); }}
                onFocus={() => setOn(d.id)} onBlur={() => setOn(null)}
                className={`${styles.door} ${d.look}`} data-door={d.id} data-now={now === d.id || undefined} data-open={open === d.id || undefined}
                aria-label={`${surahName(s)}, ${t(`home.quick.when.${d.id}` as DictKey)}`}>
                <span className={styles.wall} aria-hidden>
                  <span className={styles.well}>
                    <span className={styles.scene} style={{ clipPath: arch.clip }}>
                      <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax slice">{d.scene}</svg>
                      {d.id !== 36 && d.way}
                    </span>
                    {d.id === 36 && d.way}
                    <b className={`quran-text ${styles.sig}`}>{s.ar}</b>
                    <svg className={styles.frame} viewBox="0 0 100 100" preserveAspectRatio="none"><path d={arch.path} /></svg>
                  </span>
                </span>
                <span className={styles.spill} aria-hidden />
                <strong className={styles.plate} data-bare>{surahName(s)}</strong>
              </Link>
            );
          })}
        </div>

        {/* L-lou7a: chno hiya had s-soura, w imta kat-t9ra */}
        <div className={styles.info} key={shown.id}>
          <span className={`quran-text ${styles.infoAr}`} lang="ar">{shown.ar}</span>
          <span className={styles.infoTxt}>
            {lang !== "ar" && <strong>{surahName(shown)}</strong>}
            {lang !== "ar" && <em>{surahMeaning(shown)}</em>}
            <span>{t(`home.quick.when.${shown.id}` as DictKey)}</span>
            <small>{t("home.quick.verses", { n: shown.verses })}</small>
          </span>
          <Link href={quranHref(shown.id)} onClick={() => setQuranGoto(shown.id)} className="btn-ghost"><BookOpenText size={17} aria-hidden /> {t("home.quick.read")}</Link>
        </div>
      </div>
    </section>
  );
};
