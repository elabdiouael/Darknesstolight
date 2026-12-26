"use client";

// R-riad: 8 nabtat f 4 ahwad, sa9yat l-ma w l-khessa f l-west. Kol 3ibada = nebta: lamsa -> kat-nbet w kat-newwer.
// L-jnan 3D (lib/three/nawafil/riad.ts) kay-9ra blasst kol [data-plot]; les boutons w les noms homa HTML 3adi. SVG = l-version bla 3D.
import React, { useState } from "react";
import { View3D } from "@/components/three/View3D/View3D";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { PLANTS, PlantId, srcOf } from "@/lib/nawafil";
import { Plant } from "./plants";
import styles from "./Riad.module.css";

const S = {
  hint: { fr: "Touchez une pousse quand c'est fait : elle fleurit.", en: "Tap a seedling once it is done: it blooms.", ar: "المس الشتلة إذا أدّيتها فتزهر." },
  opens: { fr: "à partir de {t}", en: "from {t}", ar: "ابتداءً من {t}" },
  done: { fr: "fait", en: "done", ar: "تمّ" },
  todo: { fr: "pas encore", en: "not yet", ar: "لم يتم بعد" },
};
/** Nefs t-tertib f lib/three/nawafil/riad.ts (PLANT_ORDER): 4 l-fo9, 4 l-te7t */
const ORDER: PlantId[] = ["duha", "asr", "witr", "qiyam", "wudu", "masjid", "sadaqa", "quran"];
const loadRiad = () => import("@/lib/three/nawafil/riad").then((m) => m.makeRiad);
const byId = Object.fromEntries(PLANTS.map((p) => [p.id, p]));

interface Props { /** n-nhar li kan-choufo */ day: string; has: (id: string) => boolean; onToggle: (id: PlantId) => void; locked: (id: PlantId) => string | null; now: PlantId[] }

export const Riad = ({ day, has, onToggle, locked, now }: Props) => {
  const { lang, dir } = useI18n();
  const [touched, setTouched] = useState<{ id: PlantId; n: number; day: string } | null>(null);
  const last = touched?.day === day ? touched : null, info = last ? byId[last.id] : null;
  const count = PLANTS.filter((p) => has(p.id)).length;
  return (
    <div className={styles.riad}>
      <div className={styles.garden} data-card data-bare>
        <View3D load={loadRiad} className={styles.view} data={{ plots: ORDER.map((id) => (has(id) ? 1 : locked(id) ? 3 : now.includes(id) ? 2 : 0)), dir }}>
          <span className={styles.lawn}><i /><i /><i /><i /><b data-way="x" /><b data-way="y" /></span>
        </View3D>
        <div className={styles.beds}>
          {ORDER.map((id) => {
            const on = has(id), at = on ? null : locked(id), name = pick(byId[id].name, lang);
            return (
              <button key={id} type="button" className={styles.plot} data-on={on || undefined} data-id={id} data-now={(!on && now.includes(id)) || undefined} disabled={!!at} aria-pressed={on}
                aria-label={`${name}, ${at ? pick(S.opens, lang).replace("{t}", at) : pick(on ? S.done : S.todo, lang)}`}
                onClick={() => { haptic(on ? "tap" : "win"); setTouched((l) => ({ id, day, n: (l?.n ?? 0) + 1 })); onToggle(id); }}>
                <span className={styles.stage} data-plot>
                  <svg className={styles.sprout} viewBox="0 0 88 112" aria-hidden>
                    {id !== "wudu" && <path d="M44 106V95M44 97C36 97 32 92 31 86C39 86 43 90 44 97ZM44 97C52 97 56 92 57 86C49 86 45 90 44 97Z" fill="#6fc07a" stroke="#6fc07a" strokeWidth="1.6" strokeLinejoin="round" />}
                    {id === "wudu" && <path d="M44 84C39 79 39 73 44 67C49 73 49 79 44 84Z" fill="#e58aac" />}
                  </svg>
                  <svg className={styles.plant} viewBox="0 0 88 112" aria-hidden><Plant id={id} /></svg>
                  {/* Ta7t n-nebta: trab, wla l-7awd dyal n-nilufar */}
                  <svg className={styles.soil} viewBox="0 0 88 112" aria-hidden>
                    {id === "wudu"
                      ? <><path d="M8 88H80L73 110H15Z" fill="#c9b48a" /><path d="M8 88H80L78.500 93H9.500Z" fill="#a58d62" /><ellipse cx="44" cy="88" rx="36" ry="5" fill="#3aa0b4" opacity="0.55" /></>
                      : <path d="M22 110C26 102 36 100 44 100C52 100 62 102 66 110Z" fill="#5a3820" />}
                  </svg>
                </span>
                <span className={styles.name}><strong>{name}</strong>{at && <small>{`\u2066${at}\u2069`}</small>}</span>
              </button>
            );
          })}
          <span className={styles.count} aria-hidden><b key={count}>{count}</b></span>
        </div>
      </div>
      <p className={styles.line} aria-live="polite" key={info ? last!.id : "hint"}>
        {info ? <>{pick(info.line, lang)}{info.src && <cite>{srcOf(info.src, lang)}</cite>}</> : pick(S.hint, lang)}
      </p>
    </div>
  );
};
