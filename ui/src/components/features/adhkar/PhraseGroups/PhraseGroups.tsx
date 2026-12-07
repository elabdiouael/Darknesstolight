"use client";

// Filtre dyal t-tasbi7at b l-majmou3a (tasbih · hamd · tahlil · istighfar · salawat · du'a)
import React, { useEffect, useRef } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { DictKey } from "@/i18n/dictionaries";
import { MISBAHA_PHRASES, PHRASE_GROUPS, PhraseGroup } from "@/lib/adhkar";
import styles from "./PhraseGroups.module.css";

export type PhraseFilter = PhraseGroup | "all";
const ALL: PhraseFilter[] = ["all", ...PHRASE_GROUPS];

export const phrasesOf = (g: PhraseFilter) => (g === "all" ? MISBAHA_PHRASES : MISBAHA_PHRASES.filter((p) => p.g === g));

export const PhraseGroups = ({ value, onPick, compact = false }: { value: PhraseFilter; onPick: (g: PhraseFilter) => void; compact?: boolean }) => {
  const { t } = useI18n();
  return (
    <div className={`${styles.groups} ${compact ? styles.compact : ""}`} role="tablist" aria-label={t("misbaha.groups")}>
      {ALL.map((g) => (
        <button key={g} type="button" role="tab" aria-selected={value === g} className={value === g ? styles.on : ""} onClick={() => onPick(g)}>
          {t(`misbaha.group.${g}` as DictKey)}
          <em>{phrasesOf(g).length}</em>
        </button>
      ))}
    </div>
  );
};

/** Kay-jib l-7abba (chip) l-m-khtara l l-west dyal s-saff (bla ma y-scrolli l-page) */
export const useCenterActive = (dep: unknown) => {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (!box || !el) return;
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    const dx = r.left + r.width / 2 - (b.left + b.width / 2);
    if (Math.abs(dx) > 4) box.scrollBy({ left: dx, behavior: first.current ? "auto" : "smooth" });
    first.current = false;
  }, [dep]);
  return ref;
};
