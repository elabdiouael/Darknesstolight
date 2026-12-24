"use client";

// "Nsekh": kay-goul "t-nsekh" ghir ila t-nsekh b s7 (l-presse-papiers y9der y-koun m-bloqué)
import { Copy } from "lucide-react";
import { useToast } from "@/components/common/Toast/Toast";
import { useI18n } from "@/i18n/I18nProvider";

export const CopyBtn = ({ text }: { text: string }) => {
  const { t } = useI18n();
  const toast = useToast();
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast(t("common.copied")); } catch { /* bloqué */ }
  };
  return <button type="button" onClick={copy} aria-label={t("common.copy")}><Copy size={18} /></button>;
};
