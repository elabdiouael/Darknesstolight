"use client";
// Ktaba khassa b page we7da (kol page fiha ficher dyalha, bla ma y-tkebber dictionaries.ts): { fr, en, ar } -> w("smiya", { n })
import { useCallback } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { Lang } from "@/i18n/dictionaries";
import { frSpaces } from "@/lib/typo";

export const useWords = <K extends string>(all: Record<Lang, Record<K, string>>) => {
  const { lang } = useI18n();
  return useCallback((key: K, vars?: Record<string, string | number>) => {
    let s = all[lang][key]; if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return lang === "fr" ? frSpaces(s) : s;
  }, [all, lang]);
};
