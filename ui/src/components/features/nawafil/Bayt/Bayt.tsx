"use client";

// "L-bayt": n-nhar kamel f chacha we7da. Dar 3D (lib/three/nawafil/bayt.ts) b l-6 rawatib KAMLIN f l-wajiha (cherjem = rak3a), w t7tha 6 boutons
// f nefs l-blayes (3 x 2): li ta7t s-sba3 houwa li kay-t-7ell f d-dar. Lamsa fo9 d-dar wla fo9 l-bouton: nefs l-7aja.
import React, { useState } from "react";
import { Stage3D } from "@/components/three/Stage3D/Stage3D";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { BAY_NAMES, PLANTS, PlantId, srcOf } from "@/lib/nawafil";
import { RAWATIB, RawatibId } from "@/lib/nawafilStore";
import { PLANT_ORDER } from "@/lib/three/nawafil/faces";
import { Plant } from "./plants";
import styles from "./Bayt.module.css";

const S = {
  title: { fr: "Nawafil", en: "Nawafil", ar: "النوافل" },
  bays: { fr: "Les douze rak'at", en: "The twelve rak'at", ar: "الرواتب" },
  garden: { fr: "Le reste de la journée", en: "The rest of the day", ar: "بقية نوافل اليوم" },
  gardenSub: { fr: "Huit autres façons de se rapprocher d'Allah.", en: "Eight other ways to draw near to Allah.", ar: "ثمانية أبواب أخرى للتقرب إلى الله." },
  rakat: { fr: "rak'at", en: "rak'at", ar: "ركعة" },
  left: { fr: "restent", en: "to go", ar: "بقيت" },
  full: { fr: "au complet", en: "complete", ar: "تمّت" },
  done: { fr: "fait", en: "done", ar: "تمّ" },
  todo: { fr: "pas encore", en: "not yet", ar: "لم يتم بعد" },
  opens: { fr: "à partir de {t}", en: "from {t}", ar: "ابتداءً من {t}" },
  door: { fr: "Il reste {n} rak'at pour ouvrir la porte.", en: "{n} rak'at left to open the door.", ar: "بقيت {n} ركعة لينفتح الباب." },
  doorFull: { fr: "Les douze rak'at sont là : la maison est ouverte.", en: "All twelve rak'at are there: the house is open.", ar: "تمّت الركعات الاثنتا عشرة وانفتحت الدار." },
  hint: { fr: "Touchez une fenêtre ou une plante une fois la prière faite.", en: "Tap a window or a plant once it is done.", ar: "المس نافذة أو نبتة إذا أدّيتها." },
};
const loadBayt = () => import("@/lib/three/nawafil/bayt").then((m) => m.makeBayt);
const byId = Object.fromEntries(PLANTS.map((p) => [p.id, p]));
/** 0..5 = sala, 10..17 = nebta (nefs l-ar9am f bayt.ts) */
const aimOf = (id: string) => { const k = RAWATIB.findIndex((r) => r === id); return k >= 0 ? k : 10 + PLANT_ORDER.findIndex((r) => r === id); };
/** Jouj chrajem sghar (= jouj rak3at) */
const WIN = "M1 26V11C-1 7 2 1 8 1C14 1 17 7 15 11V26Z";
type Say = { kind: "plant"; id: PlantId } | { kind: "locked"; id: string; at: string } | { kind: "door" } | null;

interface Props {
  day: string; has: (id: string) => boolean; onToggle: (id: string) => void; count: number; phase: number; sun: { angle: number; alt: number };
  /** we9t l-7ell (null = me7loula) */ locked: (id: RawatibId | PlantId) => string | null; now: { bays: RawatibId[]; plants: PlantId[] }; children: React.ReactNode;
}

export const Bayt = ({ day, has, onToggle, count, phase, sun, locked, now, children }: Props) => {
  const { lang, dir } = useI18n(), left = 12 - count, full = !left;
  const [turn, setTurn] = useState({ aim: -1, go: 0, zoom: false }), [knock, setKnock] = useState(0), [talk, setTalk] = useState<{ day: string; n: number; say: Say }>({ day, n: 0, say: null });
  const say = talk.day === day ? talk.say : null, tell = (s: Say) => setTalk((t) => ({ day, n: t.n + 1, say: s })), name = (id: string) => pick(byId[id]?.name ?? BAY_NAMES[id], lang);
  const state = (id: RawatibId | PlantId, soon: readonly string[]) => (has(id) ? 1 : locked(id) ? 3 : soon.includes(id) ? 2 : 0);
  const look = (aim: number, zoom: boolean) => setTurn((t) => ({ aim, go: t.go + 1, zoom }));
  const press = (id: RawatibId | PlantId) => {
    const on = has(id), at = on ? null : locked(id), plant = id in byId;
    look(aimOf(id), !on && !at && !plant);
    if (at) { haptic("tick"); tell({ kind: "locked", id, at }); return; }
    haptic(on ? "tap" : plant || count === 10 ? "win" : "open"); tell(plant ? { kind: "plant", id: id as PlantId } : null); onToggle(id);
  };
  const event = (n: string, v: number) => {
    if (n === "tap:bay") press(RAWATIB[v]);
    else if (n === "tap:plant") press(PLANT_ORDER[v]);
    else if (n === "tap:door") { haptic(full ? "open" : "tick"); setKnock((k) => k + 1); look(20, false); tell({ kind: "door" }); }
  };
  const label = (id: string, at: string | null, on: boolean, extra = "") => `${name(id)}, ${extra}${at ? pick(S.opens, lang).replace("{t}", at) : pick(on ? S.done : S.todo, lang)}`, time = (at: string) => <small>{`\u2066${at}\u2069`}</small>;
  const plant = say?.kind === "plant" ? byId[say.id] : null;
  return (
    <section className={styles.world} data-full={full || undefined}>
      <div className={styles.top}><h1>{pick(S.title, lang)}</h1>{children}</div>
      <div className={styles.stage} data-card data-bare data-no-wind data-reveal-off>
        <Stage3D load={loadBayt} memoKey="ltd.gov.bayt" className={styles.view} onEvent={event}
          data={{ bays: RAWATIB.map((id) => state(id, now.bays)), plants: PLANT_ORDER.map((id) => state(id, now.plants)), count, ...turn, ...sun, phase, knock, dir }}>
          <Flat bays={(dir === "rtl" ? [2, 1, 0, 5, 4, 3] : [0, 1, 2, 3, 4, 5]).map((i) => has(RAWATIB[i]))} />
        </Stage3D>
        <p className={styles.num} data-side="s"><b key={count}>{count}</b><span>{pick(S.rakat, lang)}</span></p>
        <p className={styles.num} data-side="e"><b key={left}>{full ? "✦" : left}</b><span>{pick(full ? S.full : S.left, lang)}</span></p>
      </div>

      <div className={styles.rail} data-rail="bays" role="group" aria-labelledby="bayt-bays">
        <h2 id="bayt-bays">{pick(S.bays, lang)}</h2>
        <div className={styles.keys}>
          {RAWATIB.map((id) => {
            const on = has(id), at = on ? null : locked(id);
            return (
              <button key={id} type="button" className={styles.bay} data-on={on || undefined} data-now={(!on && now.bays.includes(id)) || undefined} disabled={!!at} aria-pressed={on} aria-label={label(id, at, on, `2 ${pick(S.rakat, lang)}, `)} onClick={() => press(id)}>
                <svg viewBox="0 0 38 28" aria-hidden><path d={WIN} transform="translate(1 1)" /><path d={WIN} transform="translate(21 1)" /></svg>
                <span><strong>{name(id)}</strong>{at && time(at)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p className={styles.line} aria-live="polite" key={talk.n}>
        {plant ? <>{pick(plant.line, lang)}{plant.src && <cite>{srcOf(plant.src, lang)}</cite>}</>
          : say?.kind === "locked" ? `${name(say.id)} : ${pick(S.opens, lang).replace("{t}", `\u2066${say.at}\u2069`)}`
            : say?.kind === "door" ? pick(full ? S.doorFull : S.door, lang).replace("{n}", String(left)) : pick(S.hint, lang)}
      </p>
      <div className={styles.rail} data-rail="plants" role="group" aria-labelledby="bayt-plants">
        <h2 id="bayt-plants">{pick(S.garden, lang)}</h2><p>{pick(S.gardenSub, lang)}</p>
        <div className={styles.keys}>
          {PLANT_ORDER.map((id) => {
            const on = has(id), at = on ? null : locked(id);
            return (
              <button key={id} type="button" className={styles.pot} data-on={on || undefined} data-now={(!on && now.plants.includes(id)) || undefined} disabled={!!at} aria-pressed={on} aria-label={label(id, at, on)} onClick={() => press(id)}>
                <span className={styles.herb}>
                  <svg className={styles.sprout} viewBox="0 0 88 112" aria-hidden>{id === "wudu" ? <path d="M44 98C39 93 39 87 44 81C49 87 49 93 44 98Z" fill="#e58aac" /> : <path d="M44 110V92M44 97C36 97 32 92 31 86C39 86 43 90 44 97ZM44 97C52 97 56 92 57 86C49 86 45 90 44 97Z" fill="#6fc07a" stroke="#6fc07a" strokeWidth="1.6" strokeLinejoin="round" />}</svg>
                  <svg className={styles.plant} viewBox="0 0 88 112" aria-hidden><Plant id={id} /></svg>
                </span>
                <strong>{name(id)}</strong>{at && time(at)}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/** Bla 3D: nefs d-dar mn l-9eddam (SVG), 3 x 2 */
const Flat = ({ bays }: { bays: boolean[] }) => (
  <svg className={styles.flat} viewBox="0 0 400 420">
    <path d="M200 8L205 22L219 27L205 32L200 46L195 32L181 27L195 22Z" fill="#f2ce78" />
    <path d="M152 120C124 82 176 62 200 34C224 62 276 82 248 120Z" fill="#12593f" stroke="#c9a353" strokeWidth="3" /><path d="M200 34V120M180 120C170 88 186 62 200 34C214 62 230 88 220 120" fill="none" stroke="#c9a353" strokeWidth="2" />
    <path d="M112 122H288V276H112Z" fill="#e6d8b0" /><path d="M112 122H288V132H112ZM112 198H288V206H112Z" fill="#1f7d5a" /><path d="M84 304L112 274H288L316 304Z" fill="#12593f" /><path d="M100 304H300V368H100Z" fill="#d8c79c" />
    {bays.map((on, i) => <g key={i} transform={`translate(${120 + (i % 3) * 58} ${142 + Math.floor(i / 3) * 74})`}><path d={WIN} transform="scale(1.2 1.75)" fill={on ? "#ffd36f" : "#0b3f2d"} /><path d={WIN} transform="translate(24 0) scale(1.2 1.75)" fill={on ? "#ffd36f" : "#0b3f2d"} /></g>)}
    <path d="M180 368V330C176 308 224 308 220 330V368Z" fill="#0b3f2d" /><path d="M20 376L72 360H328L380 376L328 406H72Z" fill="#0b3f2d" stroke="#c9a353" strokeWidth="3" />
  </svg>
);
