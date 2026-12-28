"use client";

// Mou7 (wla khrouj mn) khatma. Kan-tsennaw "ah" d l-user, b smiyt l-khatma w chno ghadi y-mchi. L-7a9 kay-t9elleb f s-serveur: ghir mol l-khatma li kay-mse7ha l kolchi, l-membre kay-khrej ghir howa.
import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "@/components/common/Modal/Modal";
import { useToast } from "@/components/common/Toast/Toast";
import { useI18n } from "@/i18n/I18nProvider";
import { Khatma, khatmaService } from "@/services/api/khatmaService";
import { khatmaPlace } from "@/lib/khatmaPace";
import { getSurah } from "@/lib/quran";
import { haptic } from "@/lib/motion/haptics";
import { useWords } from "@/lib/words";
import { QOUBBA_WORDS } from "./words";
import styles from "./Qoubba.module.css";

interface Props { khatma: Khatma | null; onClose: () => void; /** Jdid mn s-serveur (y9der chi 7ed dkhel l l-khatma men 9bila) */ onFresh: (k: Khatma) => void; onRemoved: (k: Khatma) => void }

export const RemoveKhatma = ({ khatma, onClose, onFresh, onRemoved }: Props) => {
  const w = useWords(QOUBBA_WORDS), [last, setLast] = useState<Khatma | null>(khatma), [busy, setBusy] = useState(false);
  if (khatma && khatma !== last) setLast(khatma); // l-ktaba tb9a mli l-modal kay-tsedd
  const k = khatma ?? last, kind = !k ? "solo" : !k.owner ? "member" : k.members.length > 1 ? "shared" : "solo", close = () => { if (!busy) onClose(); };
  return (
    <Modal open={!!khatma} onClose={close} title={k ? w(`ask.${kind}`, { title: k.title }) : ""} width={500}>
      {k && <Body key={k.id} k={k} kind={kind} busy={busy} setBusy={setBusy} onClose={close} onFresh={onFresh} onRemoved={onRemoved} />}
    </Modal>
  );
};

const Body = ({ k, kind, busy, setBusy, onClose, onFresh, onRemoved }: { k: Khatma; kind: "solo" | "shared" | "member"; busy: boolean; setBusy: (b: boolean) => void; onClose: () => void; onFresh: (k: Khatma) => void; onRemoved: (k: Khatma) => void }) => {
  const { t, surahName, lang } = useI18n(), w = useWords(QOUBBA_WORDS), toast = useToast(), [failed, setFailed] = useState(false), [checked, setChecked] = useState(false);
  // 9bel ma n-goulo chkoun ghadi y-khser l-khatma, n-choufo l-membres d daba
  useEffect(() => { let alive = true; khatmaService.get(k.id).then((n) => { if (alive) onFresh(n); }).catch(() => undefined).finally(() => { if (alive) setChecked(true); }); return () => { alive = false; }; }, [k.id, onFresh]);
  const at = khatmaPlace(k), list = new Intl.ListFormat(lang, { type: "conjunction" }), names = list.format(k.members.filter((m) => !m.owner).map((m) => m.username));
  const run = async () => {
    setBusy(true); setFailed(false);
    try { await khatmaService.remove(k.id); haptic("tap"); toast(w(kind === "member" ? "ok.left" : "ok.deleted", { title: k.title })); onRemoved(k); }
    catch (e) {
      if ((e as { response?: { status?: number } }).response?.status === 404) onRemoved(k); // déjà mam7iya mn jihaz akhor
      else setFailed(true);
    } finally { setBusy(false); }
  };
  return (
    <div className={styles.ask}>
      <p>{w(`why.${kind}`, { pct: Math.floor(at.pct), place: `${surahName(getSurah(k.currentSurah))}, ${t("common.ayah")} ${k.currentAyah}`, names, owner: k.members.find((m) => m.owner)?.username ?? "" })}</p>
      {failed && <p role="alert" className={styles.failed}>{w("failed")}</p>}
      <div className={styles.askRow}>
        <button type="button" className="btn-ghost" onClick={onClose} disabled={busy} autoFocus>{w("keep")}</button>
        <button type="button" className={styles.danger} onClick={run} disabled={busy || !checked}>{(busy || !checked) && <Loader2 size={17} className={styles.spin} />}{w(`do.${kind}`)}</button>
      </div>
    </div>
  );
};
