"use client";

// Tab "Liste": 16 nafila f 3 khzanat (kol nhar, 7sab l-mounasaba, f l-3am).
import React, { useMemo } from "react";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { NAWAFIL, NafilaGroup } from "@/lib/nawafil";
import { trOf } from "@/lib/typo";
import { DrawerItem, Drawers } from "../Drawers/Drawers";
import styles from "./ListView.module.css";

const S = {
  when: { fr: "Quand", en: "When", ar: "متى" },
  how: { fr: "Comment", en: "How", ar: "كيف" },
  tip: { fr: "Conseil", en: "Advice", ar: "نصيحة" },
  dua: { fr: "Lire l'invocation", en: "Read the supplication", ar: "اقرأ الدعاء" },
};
const GROUPS: { id: NafilaGroup; t: { fr: string; en: string; ar: string }; sub: { fr: string; en: string; ar: string } }[] = [
  { id: "daily", t: { fr: "Chaque jour", en: "Every day", ar: "كل يوم" }, sub: { fr: "Celles qui accompagnent les cinq prières.", en: "Those that go with the five prayers.", ar: "ما يصاحب الصلوات الخمس." } },
  { id: "occasion", t: { fr: "Quand l'occasion vient", en: "When the occasion comes", ar: "عند المناسبة" }, sub: { fr: "Un vendredi, un choix, une faute, un départ, une éclipse, une sécheresse.", en: "A Friday, a choice, a sin, a journey, an eclipse, a drought.", ar: "جمعة، أو أمر تستخير فيه، أو ذنب، أو سفر، أو كسوف، أو جفاف." } },
  { id: "year", t: { fr: "Une fois dans l'année", en: "Once a year", ar: "في مواسم السنة" }, sub: { fr: "Les nuits de Ramadan et les deux Aïd.", en: "The nights of Ramadan and the two Eids.", ar: "ليالي رمضان والعيدان." } },
];

export const ListView = () => {
  const { lang } = useI18n();
  const sets = useMemo(() => GROUPS.map((g) => ({
    ...g,
    items: NAWAFIL.filter((n) => n.group === g.id).map((n): DrawerItem => ({
      id: n.id, name: pick(n.name, lang), side: pick(n.rakat, lang), ar: n.ar, src: n.src, virtue: lang === "ar" ? undefined : trOf(n.virtue, lang),
      rows: [{ label: pick(S.when, lang), text: pick(n.when, lang) }, { label: pick(S.how, lang), text: pick(n.how, lang) }],
      tip: pick(n.tip, lang), tipLabel: pick(S.tip, lang),
      link: n.id === "istikhara" ? { label: pick(S.dua, lang), run: () => { window.location.hash = "goul/istikhara"; } } : undefined,
    })),
  })), [lang]);
  return (
    <div className={styles.list} data-flow>
      {sets.map((g, i) => (
        <section key={g.id}>
          <SectionHead title={pick(g.t, lang)} sub={pick(g.sub, lang)} />
          <Drawers items={g.items} tone={i} />
        </section>
      ))}
    </div>
  );
};
