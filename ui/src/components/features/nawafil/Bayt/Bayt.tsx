"use client";

// "L-bayt": n-nhar kamel f ESPACE WA7ED. Dar 3D (lib/three/nawafil/bayt.ts): ch-chrajem li kay-t-7ellou homa n-nawafil, w 3adad d rak3at w smiya d kol sala
// mktoubin 3la d-dar nefs-ha; 9eddam-ha 8 nabtat 7a9i9iyin b smiyat-hom. Walou l-ta7t, walou f j-jenb: kat-lmess d-dar.
// L-boutons HTML (`dom`) = nefs d-dar bla 3D: kay-banou ila ma kaynch WebGL, w dima mewjoudin l l-clavier w l les lecteurs d'écran.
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
  rakat: { fr: "rak'at", en: "rak'at", ar: "ركعة" },
  left: { fr: "restent", en: "to go", ar: "بقيت" },
  full: { fr: "au complet", en: "complete", ar: "تمّت" },
  done: { fr: "fait", en: "done", ar: "تمّ" },
  todo: { fr: "pas encore", en: "not yet", ar: "لم يتم بعد" },
  opens: { fr: "à partir de {t}", en: "from {t}", ar: "ابتداءً من {t}" },
  door: { fr: "Il reste {n} rak'at pour ouvrir la porte.", en: "{n} rak'at left to open the door.", ar: "بقيت {n} ركعة لينفتح الباب." },
  doorFull: { fr: "Les douze rak'at sont là : la maison est ouverte.", en: "All twelve rak'at are there: the house is open.", ar: "تمّت الركعات الاثنتا عشرة وانفتحت الدار." },
  hint: { fr: "Touchez les fenêtres ou une plante une fois la prière faite.", en: "Tap the windows or a plant once it is done.", ar: "المس النوافذ أو نبتة إذا أدّيتها." },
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
  const words = { bays: RAWATIB.map(name), plants: PLANT_ORDER.map(name), times: RAWATIB.map((id) => (has(id) ? "" : locked(id) ?? "")) };
  return (
    <section className={styles.world} data-full={full || undefined}>
      <div className={styles.top}><h1>{pick(S.title, lang)}</h1>{children}</div>
      <div className={styles.stage} data-card data-bare data-no-wind data-reveal-off>
        <Stage3D load={loadBayt} memoKey="ltd.gov.bayt" className={styles.view} onEvent={event}
          data={{ bays: RAWATIB.map((id) => state(id, now.bays)), plants: PLANT_ORDER.map((id) => state(id, now.plants)), count, words, ...turn, ...sun, phase, knock, dir }} />
        <p className={styles.num} data-side="s"><b key={count}>{count}</b><span>{pick(S.rakat, lang)}</span></p>
        <p className={styles.num} data-side="e"><b key={left}>{full ? "✦" : left}</b><span>{pick(full ? S.full : S.left, lang)}</span></p>
        <div className={styles.dom}>
          <div className={styles.facade} role="group" aria-label={pick(S.bays, lang)}>
            {RAWATIB.map((id) => {
              const on = has(id), at = on ? null : locked(id);
              return (
                <button key={id} type="button" className={styles.bay} data-on={on || undefined} data-now={(!on && now.bays.includes(id)) || undefined} disabled={!!at} aria-pressed={on} aria-label={label(id, at, on, `2 ${pick(S.rakat, lang)}, `)} onClick={() => press(id)}>
                  <svg viewBox="0 0 38 28" aria-hidden><path d={WIN} transform="translate(1 1)" /><path d={WIN} transform="translate(21 1)" /></svg>
                  <span><b>2</b><strong>{name(id)}</strong></span>{at && time(at)}
                </button>
              );
            })}
          </div>
          <div className={styles.jnan} role="group" aria-label={pick(S.garden, lang)}>
            {PLANT_ORDER.map((id) => {
              const on = has(id), at = on ? null : locked(id);
              return (
                <button key={id} type="button" className={styles.pot} data-on={on || undefined} data-now={(!on && now.plants.includes(id)) || undefined} disabled={!!at} aria-pressed={on} aria-label={label(id, at, on)} onClick={() => press(id)}>
                  <svg viewBox="0 0 88 112" aria-hidden><Plant id={id} /></svg><strong>{name(id)}</strong>
                </button>
              );
            })}
          </div>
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
