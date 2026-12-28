// Ghlaf d khatma b CSS: l-list t7t l-vitrina, w l-badil d l-3D. D-dhab dayer 9ed ma t9ra.
import React from "react";
import { Plus } from "lucide-react";
import type { Khatma } from "@/services/api/khatmaService";
import { getTemplate } from "@/lib/templates";
import { khatmaPlace } from "@/lib/khatmaPace";
import styles from "./Qoubba.module.css";

export const Ktab = ({ khatma, big }: { khatma?: Khatma; big?: boolean }) => {
  const tpl = getTemplate(khatma?.template), p = khatma ? khatmaPlace(khatma).pct : 0;
  return (
    <i className={styles.ktab} data-big={big || undefined} data-new={!khatma || undefined} aria-hidden style={khatma && { ["--a" as string]: tpl.from, ["--b" as string]: tpl.to, ["--c" as string]: tpl.accent }}>
      <em style={{ height: `${p}%` }} />{khatma ? <b>{tpl.glyph}</b> : <Plus size={big ? 44 : 20} />}
    </i>
  );
};
