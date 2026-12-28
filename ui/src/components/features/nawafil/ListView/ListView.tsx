"use client";

// Tab "Liste": 16 nafila f 3 drouba (kol nhar, 7sab l-mounasaba, f l-3am). Kol nafila = dar b ch-chrajem d rek3atha; lamsa -> kan-dekhlo liha (Dakhel).
import React, { useState } from "react";
import { SectionHead } from "@/components/features/home/SectionHead/SectionHead";
import { useI18n } from "@/i18n/I18nProvider";
import { pick } from "@/lib/adhkar";
import { haptic } from "@/lib/motion/haptics";
import { NAWAFIL, NafilaGroup } from "@/lib/nawafil";
import { Dakhel } from "../Derb/Dakhel";
import { Derb } from "../Derb/Derb";
import styles from "./ListView.module.css";

const LEAD = { fr: "Chaque maison est une prière. Ses fenêtres allumées sont ses rak'at, les autres celles que vous pouvez ajouter.", en: "Each house is a prayer. Its lit windows are its rak'at, the others are those you may add.", ar: "كل دار صلاة: نوافذها المضيئة ركعاتها، والباقي لمن أراد الزيادة." };
const GROUPS: { id: NafilaGroup; cols: number; t: { fr: string; en: string; ar: string }; sub: { fr: string; en: string; ar: string } }[] = [
  { id: "daily", cols: 4, t: { fr: "Chaque jour", en: "Every day", ar: "كل يوم" }, sub: { fr: "Celles qui accompagnent les cinq prières.", en: "Those that go with the five prayers.", ar: "ما يصاحب الصلوات الخمس." } },
  { id: "occasion", cols: 3, t: { fr: "Quand l'occasion vient", en: "When the occasion comes", ar: "عند المناسبة" }, sub: { fr: "Un vendredi, un choix, une faute, un départ, une éclipse, une sécheresse.", en: "A Friday, a choice, a sin, a journey, an eclipse, a drought.", ar: "جمعة، أو أمر تستخير فيه، أو ذنب، أو سفر، أو كسوف، أو جفاف." } },
  { id: "year", cols: 1, t: { fr: "Une fois dans l'année", en: "Once a year", ar: "في مواسم السنة" }, sub: { fr: "Les nuits de Ramadan et les deux Aïd.", en: "The nights of Ramadan and the two Eids.", ar: "ليالي رمضان والعيدان." } },
];

export const ListView = () => {
  const { lang } = useI18n(), [open, setOpen] = useState<string | null>(null);
  const enter = (id: string) => { haptic("open"); setOpen(id); };
  const street = (g: (typeof GROUPS)[number]) => (
    <section key={g.id}>
      <SectionHead title={pick(g.t, lang)} sub={pick(g.sub, lang)} />
      <Derb items={NAWAFIL.filter((n) => n.group === g.id)} onOpen={enter} cols={g.cols} />
    </section>
  );
  return (
    <div className={styles.list} data-flow>
      <p className={styles.lead}>{pick(LEAD, lang)}</p>
      {street(GROUPS[0])}
      <div className={styles.pair}>{street(GROUPS[1])}{street(GROUPS[2])}</div>
      <Dakhel id={open} onGo={setOpen} onClose={() => setOpen(null)} />
    </div>
  );
};
