"use client";

// Zid sourate l-programme dyal l-7ifd, wla beddel l-ayat (mn .. l) dyal sourate kayna
import React, { useState } from "react";
import { Check, Loader2, Minus, Plus } from "lucide-react";
import { Modal } from "@/components/common/Modal/Modal";
import { Select } from "@/components/common/Select/Select";
import { useToast } from "@/components/common/Toast/Toast";
import { useI18n } from "@/i18n/I18nProvider";
import { SURAHS, getSurah } from "@/lib/quran";
import { HifdSurah, hifdService } from "@/services/api/khatmaService";
import styles from "./HifdSurahForm.module.css";

export type SurahFormTarget = { kind: "add"; surah?: number } | { kind: "edit"; item: HifdSurah };

interface Props { target: SurahFormTarget | null; existing: HifdSurah[]; onClose: () => void; onSaved: () => void }

export const HifdSurahForm = ({ target, existing, onClose, onSaved }: Props) => {
  const { t } = useI18n();
  const title = target?.kind === "edit" ? t("hifd.edit.title") : t("hifd.add.title");
  return (
    <Modal open={!!target} onClose={onClose} title={title} width={520}>
      {target && <Form key={target.kind === "edit" ? `e${target.item.surah}` : `a${target.surah ?? 0}`} target={target} existing={existing} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
};

const Stepper = ({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) => {
  const set = (v: number) => onChange(Math.max(min, Math.min(max, Number.isFinite(v) ? Math.trunc(v) : min)));
  return (
    <label className={styles.step}>
      <span>{label}</span>
      <div className={styles.stepCtl}>
        <button type="button" className="icon-btn" onClick={() => set(value - 1)} disabled={value <= min} aria-label="-1"><Minus size={15} /></button>
        <input type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} />
        <button type="button" className="icon-btn" onClick={() => set(value + 1)} disabled={value >= max} aria-label="+1"><Plus size={15} /></button>
      </div>
    </label>
  );
};

const Form = ({ target, existing, onClose, onSaved }: { target: SurahFormTarget } & Omit<Props, "target">) => {
  const { t, surahName } = useI18n();
  const toast = useToast();
  const editing = target.kind === "edit" ? target.item : null;
  const [surah, setSurah] = useState<number>(editing?.surah ?? (target.kind === "add" ? target.surah : undefined) ?? 67);
  const s = getSurah(surah);
  const prev = existing.find((x) => x.surah === surah) ?? null;
  const [from, setFrom] = useState(editing?.fromAyah ?? 1);
  const [to, setTo] = useState(editing?.toAyah ?? s.verses);
  const [busy, setBusy] = useState(false);

  const pickSurah = (v: string) => {
    const id = Number(v);
    const was = existing.find((x) => x.surah === id);
    setSurah(id);
    setFrom(was?.fromAyah ?? 1);
    setTo(was?.toAyah ?? getSurah(id).verses);
  };
  const lo = Math.min(from, to), hi = Math.max(from, to);
  const shrinks = !!prev && (lo > prev.fromAyah || hi < prev.toAyah);

  const save = async () => {
    setBusy(true);
    try {
      await hifdService.setRange(surah, lo, hi);
      toast(editing || prev ? t("hifd.updated") : t("hifd.added"));
      onSaved();
      onClose();
    } catch {
      toast(t("common.error"), "error");
    } finally {
      setBusy(false);
    }
  };

  const presets = [
    { label: t("hifd.form.whole"), f: 1, l: s.verses },
    ...[5, 10, 20].filter((n) => n < s.verses).map((n) => ({ label: t("hifd.form.first", { n }), f: 1, l: n })),
  ];

  return (
    <div className={styles.form}>
      {!editing && (
        <label className={styles.field}>
          <span>{t("hifd.form.surah")}</span>
          <Select value={String(surah)} onChange={pickSurah} searchable ariaLabel={t("hifd.form.surah")}
            options={SURAHS.map((x) => ({ value: String(x.id), label: `${x.id}. ${surahName(x)}`, hint: x.ar, tag: existing.some((e) => e.surah === x.id) ? "✓" : undefined }))} />
        </label>
      )}

      <div className={styles.hero}>
        <span className={`quran-text ${styles.ar}`}>{s.ar}</span>
        <div>
          <strong>{surahName(s)}</strong>
          <small>{t("home.quick.verses", { n: s.verses })}</small>
        </div>
      </div>

      <div className={styles.presets}>
        {presets.map((p) => (
          <button key={p.label} type="button" className={`${styles.chip} ${lo === p.f && hi === p.l ? styles.chipOn : ""}`} onClick={() => { setFrom(p.f); setTo(p.l); }}>
            {p.label}
          </button>
        ))}
      </div>

      <div className={styles.steps}>
        <Stepper label={t("hifd.form.from")} value={from} min={1} max={s.verses} onChange={setFrom} />
        <Stepper label={t("hifd.form.to")} value={to} min={1} max={s.verses} onChange={setTo} />
      </div>

      {/* Chri7a dyal l-ayat li ghadi ykounou f l-programme */}
      <div className={styles.bar} aria-hidden>
        <i style={{ insetInlineStart: `${((lo - 1) / s.verses) * 100}%`, width: `${((hi - lo + 1) / s.verses) * 100}%` }} />
      </div>
      <p className={styles.count}>{t("hifd.form.count", { n: hi - lo + 1 })}</p>
      {!editing && prev && <p className={styles.note}>{t("hifd.form.exists")}</p>}
      {shrinks && <p className={`${styles.note} ${styles.warn}`}>{t("hifd.form.shrink")}</p>}

      <button className="btn-gold" onClick={save} disabled={busy} style={{ width: "100%" }}>
        {busy ? <Loader2 size={18} className="spin-anim" /> : <Check size={18} />} {t("hifd.form.save")}
      </button>
    </div>
  );
};
