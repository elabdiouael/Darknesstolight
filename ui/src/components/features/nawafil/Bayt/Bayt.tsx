"use client";

// "L-bayt": l-3alam sghir d n-nhar. Dar 3D fo9 jazira (lib/three/nawafil/bayt.ts) li kat-dour b s-sba3: 6 wjouh = 6 rawatib (cherjem = rak3a), w 8 nabtat dayrin biha.
// Lamsa fo9 l-maquette wla fo9 l-bouton: nefs l-7aja. Les boutons homa HTML 3adi (clavier, lecteur d'écran, bla 3D). S-sa3a d l-7zam (NowRibbon) hiya d-dow.
import React, { useState } from "react";
import { Stage3D } from "@/components/three/Stage3D/Stage3D";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { BAY_NAMES, PLANTS, PlantId, srcOf } from "@/lib/nawafil";
import { RAWATIB, RawatibId } from "@/lib/nawafilStore";
import { FACES, PLANT_ORDER } from "@/lib/three/nawafil/faces";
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
  doorName: { fr: "La porte", en: "The door", ar: "الباب" },
  hint: { fr: "Tournez la maison du doigt. Touchez une fenêtre ou une plante une fois la prière faite.", en: "Turn the house with your finger. Tap a window or a plant once it is done.", ar: "أدِر الدار بإصبعك، والمس نافذة أو نبتة إذا أدّيتها." },
};
const loadBayt = () => import("@/lib/three/nawafil/bayt").then((m) => m.makeBayt);
const byId = Object.fromEntries(PLANTS.map((p) => [p.id, p]));
const faceOf = (id: string) => FACES.findIndex((f) => f.bay === id || f.plant === id);
/** Jouj chrajem sghar (= jouj rak3at) */
const WIN = "M1 26V11C-1 7 2 1 8 1C14 1 17 7 15 11V26Z";
type Say = { kind: "plant"; id: PlantId } | { kind: "locked"; id: string; at: string } | { kind: "door" } | null;

interface Props {
  day: string; has: (id: string) => boolean; onToggle: (id: string) => void; count: number; phase: number; sun: { angle: number; alt: number };
  /** we9t l-7ell (null = me7loula) */ locked: (id: RawatibId | PlantId) => string | null; now: { bays: RawatibId[]; plants: PlantId[] }; children: React.ReactNode;
}

export const Bayt = ({ day, has, onToggle, count, phase, sun, locked, now, children }: Props) => {
  const { lang } = useI18n(), left = 12 - count, full = !left;
  const first = Math.max(1, faceOf(now.bays.find((id) => !has(id)) ?? now.plants.find((id) => !has(id)) ?? RAWATIB.find((id) => !has(id)) ?? "fajr"));
  const [turn, setTurn] = useState({ face: first, go: 0, zoom: false }), [front, setFront] = useState(first), [knock, setKnock] = useState(0), [talk, setTalk] = useState<{ day: string; n: number; say: Say }>({ day, n: 0, say: null });
  const say = talk.day === day ? talk.say : null, tell = (s: Say) => setTalk((t) => ({ day, n: t.n + 1, say: s })), name = (id: string) => pick(byId[id]?.name ?? BAY_NAMES[id], lang);
  const state = (id: RawatibId | PlantId, soon: readonly string[]) => (has(id) ? 1 : locked(id) ? 3 : soon.includes(id) ? 2 : 0);
  const look = (face: number, zoom: boolean) => setTurn((t) => ({ face, go: t.go + 1, zoom }));
  const press = (id: RawatibId | PlantId) => {
    const on = has(id), at = on ? null : locked(id), plant = id in byId;
    look(faceOf(id), !on && !at && !plant);
    if (at) { haptic("tick"); tell({ kind: "locked", id, at }); return; }
    haptic(on ? "tap" : plant || count === 10 ? "win" : "open"); tell(plant ? { kind: "plant", id: id as PlantId } : null); onToggle(id);
  };
  const event = (n: string, v: number) => {
    if (n === "face") setFront(v);
    else if (n === "tap:bay") press(RAWATIB[v]);
    else if (n === "tap:plant") press(PLANT_ORDER[v]);
    else if (n === "tap:door") { haptic(full ? "open" : "tick"); setKnock((k) => k + 1); look(0, false); tell({ kind: "door" }); }
  };
  const label = (id: string, at: string | null, on: boolean, extra = "") => `${name(id)}, ${extra}${at ? pick(S.opens, lang).replace("{t}", at) : pick(on ? S.done : S.todo, lang)}`, time = (at: string) => <small>{`\u2066${at}\u2069`}</small>;
  const plant = say?.kind === "plant" ? byId[say.id] : null, f = FACES[front];
  return (
    <section className={styles.world} data-full={full || undefined}>
      <h1 className={styles.word}>{pick(S.title, lang)}</h1>
      <div className={styles.day}>{children}</div>
      <div className={styles.stage} data-card data-bare data-no-wind data-reveal-off>
        <Stage3D load={loadBayt} memoKey="ltd.gov.bayt" className={styles.view} onEvent={event}
          data={{ bays: RAWATIB.map((id) => state(id, now.bays)), plants: PLANT_ORDER.map((id) => state(id, now.plants)), count, ...turn, ...sun, phase, knock }}>
          <Flat bays={RAWATIB.map((id) => has(id))} />
        </Stage3D>
        <p className={styles.num} data-side="s"><b key={count}>{count}</b><span>{pick(S.rakat, lang)}</span></p>
        <p className={styles.face} aria-hidden key={front}><b>{f.bay ? name(f.bay) : front ? name(f.plant) : pick(S.doorName, lang)}</b>{front !== 7 && <span>{name(f.plant)}</span>}</p>
        <p className={styles.num} data-side="e"><b key={left}>{full ? "✦" : left}</b><span>{pick(full ? S.full : S.left, lang)}</span></p>
      </div>

      <div className={styles.rail} data-rail="bays" role="group" aria-labelledby="bayt-bays">
        <h2 id="bayt-bays">{pick(S.bays, lang)}</h2>
        <div className={styles.keys}>
          {RAWATIB.map((id) => {
            const on = has(id), at = on ? null : locked(id);
            return (
              <button key={id} type="button" className={styles.bay} data-on={on || undefined} data-now={(!on && now.bays.includes(id)) || undefined} data-front={f.bay === id || undefined} disabled={!!at} aria-pressed={on} aria-label={label(id, at, on, `2 ${pick(S.rakat, lang)}, `)} onClick={() => press(id)}>
                <svg viewBox="0 0 38 28" aria-hidden><path d={WIN} transform="translate(1 1)" /><path d={WIN} transform="translate(21 1)" /></svg>
                <strong>{name(id)}</strong>{at ? time(at) : <small>2 {pick(S.rakat, lang)}</small>}
              </button>
            );
          })}
        </div>
      </div>
      <div className={styles.rail} data-rail="plants" role="group" aria-labelledby="bayt-plants">
        <h2 id="bayt-plants">{pick(S.garden, lang)}</h2><p>{pick(S.gardenSub, lang)}</p>
        <div className={styles.keys}>
          {PLANT_ORDER.map((id) => {
            const on = has(id), at = on ? null : locked(id);
            return (
              <button key={id} type="button" className={styles.pot} data-on={on || undefined} data-now={(!on && now.plants.includes(id)) || undefined} data-front={f.plant === id || undefined} disabled={!!at} aria-pressed={on} aria-label={label(id, at, on)} onClick={() => press(id)}>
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
      <p className={styles.line} aria-live="polite" key={talk.n}>
        {plant ? <>{pick(plant.line, lang)}{plant.src && <cite>{srcOf(plant.src, lang)}</cite>}</>
          : say?.kind === "locked" ? `${name(say.id)} : ${pick(S.opens, lang).replace("{t}", `\u2066${say.at}\u2069`)}`
            : say?.kind === "door" ? pick(full ? S.doorFull : S.door, lang).replace("{n}", String(left)) : pick(S.hint, lang)}
      </p>
    </section>
  );
};

/** Bla 3D: nefs d-dar mn l-9eddam (SVG) */
const Flat = ({ bays }: { bays: boolean[] }) => (
  <svg className={styles.flat} viewBox="0 0 400 420">
    <path d="M200 20L206 36L222 42L206 48L200 64L194 48L178 42L194 36Z" fill="#f2ce78" />
    <path d="M140 176C108 128 168 104 200 62C232 104 292 128 260 176Z" fill="#12593f" stroke="#c9a353" strokeWidth="3" /><path d="M200 62V176M176 176C164 134 182 104 200 62C218 104 236 134 224 176" fill="none" stroke="#c9a353" strokeWidth="2" />
    <path d="M116 176H284V268H116Z" fill="#e6d8b0" /><path d="M116 176H284V190H116Z" fill="#1f7d5a" /><path d="M84 292L116 262H284L316 292Z" fill="#12593f" /><path d="M100 292H300V360H100Z" fill="#d8c79c" />
    {bays.map((on, i) => <g key={i} transform={`translate(${122 + i * 27} 206)`}><path d={WIN} transform="scale(0.72 1.5)" fill={on ? "#ffd36f" : "#0b3f2d"} /><path d={WIN} transform="translate(13 0) scale(0.72 1.5)" fill={on ? "#ffd36f" : "#0b3f2d"} /></g>)}
    <path d="M178 360V318C174 296 226 296 222 318V360Z" fill="#0b3f2d" /><path d="M20 366L72 352H328L380 366L328 396H72Z" fill="#0b3f2d" stroke="#c9a353" strokeWidth="3" /><path d="M96 398H304L200 418Z" fill="#a07f3e" />
  </svg>
);
