"use client";

// "Dar n-nhar": qasr b 12 cherjem = 12 rak3a. Kol lamsa kat-7ell jouj chrajem (w d-dow kay-fid), w l-bab
// kay-t-7ell chwiya b chwiya 7ta l 12/12. S-salat li mazal ma wsel we9tha: ch-chrajem dyalha msedoudin.
// L-qasr 3D: lib/three/nawafil/dar.ts. S-svg w ch-chrajem CSS homa l-version bla 3D (nefs l-blassa b "u").
import React, { useRef, useState } from "react";
import { Stage3D } from "@/components/three/Stage3D/Stage3D";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { ARCH } from "@/lib/arches";
import { haptic } from "@/lib/motion/haptics";
import { BAY_NAMES } from "@/lib/nawafil";
import { RAWATIB, RawatibId } from "@/lib/nawafilStore";
import { moonPath } from "@/lib/siyam";
import styles from "./Dar.module.css";

const S = {
  rakat: { fr: "rak'at", en: "rak'at", ar: "ركعة" },
  left: { fr: "restent", en: "to go", ar: "بقيت" },
  full: { fr: "au complet", en: "complete", ar: "تمّت" },
  done: { fr: "priées", en: "prayed", ar: "صُلّيت" },
  todo: { fr: "à prier", en: "to pray", ar: "لم تُصلَّ" },
  opens: { fr: "à partir de {t}", en: "from {t}", ar: "ابتداءً من {t}" },
  door: { fr: "Il reste {n} rak'at pour ouvrir la porte.", en: "{n} rak'at left to open the door.", ar: "بقيت {n} ركعة لينفتح الباب." },
  doorFull: { fr: "Les douze rak'at sont là. Voir le jardin.", en: "All twelve rak'at are there. See the garden.", ar: "تمّت الركعات الاثنتا عشرة. شاهد الحديقة." },
};

/* ---- L-qasr (viewBox 360 x 500): brouj b chrarif mderrjin, w l-west ta7t menhom ---- */
const merlon = (x: number, y: number, k: number) =>
  [[0, 0], [0, -12], [4, -12], [4, -20], [8, -20], [8, -28], [14, -28], [14, -20], [18, -20], [18, -12], [22, -12], [22, 0]].map(([a, b]) => `${x + a * k} ${y + b * k}`).join("L");
const TOWER = `M3 500L10 78L${merlon(10, 78, 1)}L${merlon(54, 78, 1)}L${merlon(98, 78, 1)}L120 78L126 500Z`;
const BODY = `M112 500L112 124L${[118, 141, 164, 187, 210].map((x) => merlon(x + 4, 124, 0.68)).join("L")}L248 124L248 500Z`;
const STARS = [[22, 20, 1.2], [64, 34, 0.9], [96, 12, 1.4], [138, 30, 1], [131, 74, 0.8], [226, 22, 1.3], [238, 88, 0.9], [268, 38, 1], [300, 14, 1.3], [338, 34, 0.9], [152, 100, 0.8], [350, 66, 1.1], [6, 58, 0.9]];
/** T-tabiya: stour dyal l-beni w t-tqabi dyal l-khcheb */
const HOLES = [[24, 262], [104, 262], [136, 262], [224, 262], [256, 262], [336, 262], [20, 392], [108, 392], [252, 392], [340, 392]];

const loadDar = () => import("@/lib/three/nawafil/dar").then((m) => m.makeDar);

interface Props {
  has: (id: string) => boolean; onToggle: (id: RawatibId) => void; count: number; phase: number;
  /** we9t l-7ell (null = me7loula) */
  locked: (id: RawatibId) => string | null; now: RawatibId[]; onDoor: () => void;
}

export const Dar = ({ has, onToggle, count, phase, locked, now, onDoor }: Props) => {
  const { lang, dir } = useI18n();
  const door = useRef<HTMLButtonElement>(null);
  const [knocks, setKnocks] = useState(0);
  const left = 12 - count, full = left === 0;
  const state = RAWATIB.map((id) => (has(id) ? 1 : locked(id) ? 3 : now.includes(id) ? 2 : 0));
  // 3D kay-bghi t-tertib li kay-ban f l-3in: f l-3arbiya kol saff m9loub
  const bays = dir === "rtl" ? [2, 1, 0, 5, 4, 3].map((i) => state[i]) : state;
  const knock = () => {
    haptic(full ? "open" : "tick");
    if (full) { onDoor(); return; }
    setKnocks((n) => n + 1);
    const el = door.current;
    if (!el) return;
    el.removeAttribute("data-knock");
    void el.offsetWidth;
    el.setAttribute("data-knock", "");
  };
  return (
    <div className={styles.dar} data-card data-bare data-full={full || undefined} style={{ "--p": count / 12, "--arch": ARCH.horseshoe.clip } as React.CSSProperties} data-reveal-off>
      <Stage3D load={loadDar} memoKey="ltd.gov.dar" className={styles.scene} data={{ bays, count, phase, knock: knocks }}>
        <div className={styles.sky}><i /></div>
        <svg className={styles.art} viewBox="0 0 360 500">
          <defs>
            <pattern id="darBrick" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M11 1L21 11L11 21L1 11ZM11 7L15 11L11 15L7 11Z" fill="none" stroke="#3c2a10" strokeOpacity="0.5" strokeWidth="1.6" /></pattern>
          </defs>
          <g className={styles.stars}>{STARS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>
          <g transform="translate(180 58)" className={styles.moon}><circle r="25" /><path d={moonPath(phase, 25)} /></g>
          <path d={BODY} className={styles.body} />
          <path d={TOWER} className={styles.tower} />
          <path d={TOWER} className={styles.tower} transform="matrix(-1 0 0 1 360 0)" />
          <rect x="16" y="88" width="98" height="44" fill="url(#darBrick)" /><rect x="246" y="88" width="98" height="44" fill="url(#darBrick)" />
          <path d="M14 84H117M14 136H118M243 84H346M242 136H346M126 132H234" className={styles.line} />
          <path d="M8 264H122M126 264H234M238 264H352M6 394H124M126 394H234M236 394H354" className={styles.seam} />
          {HOLES.map(([x, y]) => <rect key={`${x}-${y}`} x={x - 2.5} y={y - 2.5} width="5" height="5" className={styles.hole} />)}
        </svg>
        <div className={styles.floor} />
      </Stage3D>

      <div className={styles.bays}>
        {RAWATIB.map((id, i) => {
          const on = has(id), at = on ? null : locked(id), name = pick(BAY_NAMES[id], lang);
          return (
            <button key={id} type="button" className={styles.bay} style={{ "--i": i } as React.CSSProperties} data-on={on || undefined} data-now={(!on && now.includes(id)) || undefined}
              disabled={!!at} aria-pressed={on} aria-label={`${name}, 2 ${pick(S.rakat, lang)}, ${at ? pick(S.opens, lang).replace("{t}", at) : pick(on ? S.done : S.todo, lang)}`}
              onClick={() => { haptic(on ? "tap" : count === 10 ? "win" : "open"); onToggle(id); }}>
              <span className={styles.pair}>{[0, 1].map((k) => <span key={k} className={styles.win} style={{ "--k": k } as React.CSSProperties}><i className={styles.glow} /><span className={styles.pane}><b /><b /></span></span>)}</span>
              <span className={styles.plaque}><strong>{name}</strong>{at && <small>{`\u2066${at}\u2069`}</small>}</span>
            </button>
          );
        })}
      </div>

      <p className={styles.num} data-side="s"><b key={count}>{count}</b><span>{pick(S.rakat, lang)}</span></p>
      <button ref={door} type="button" className={styles.door} onClick={knock} aria-label={full ? pick(S.doorFull, lang) : pick(S.door, lang).replace("{n}", String(left))}>
        <span className={styles.leafs}><i /><b /><b /></span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={ARCH.horseshoe.path} /></svg>
      </button>
      <p className={styles.num} data-side="e"><b key={left}>{full ? "✦" : left}</b><span>{pick(full ? S.full : S.left, lang)}</span></p>
    </div>
  );
};
