"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/I18nProvider";
import { useMe } from "@/components/layout/AppShell/AppShell";
import { HifdSurah, Khatma, hifdService, khatmaService } from "@/services/api/khatmaService";
import { Khizana } from "../Khizana/Khizana";
import { CreateKhatmaModal, JoinKhatmaModal } from "../KhatmaModals/KhatmaModals";
import { CountUp } from "@/components/common/Motion/Motion";
import { AyahOfDay } from "../AyahOfDay/AyahOfDay";
import styles from "./KhatmaHome.module.css";

const NONE: Khatma[] = [];

export const KhatmaHome = () => {
  const { t } = useI18n();
  const { me } = useMe();
  const router = useRouter();
  const params = useSearchParams();
  const joinCode = params.get("join") ?? "";

  const [list, setList] = useState<Khatma[] | null>(null);
  const [hifd, setHifd] = useState<HifdSurah[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  // Lien d'invitation (?join=CODE) kay7el l-modal direct, 7ta y-sedo l-user
  const [joinDismissed, setJoinDismissed] = useState(false);
  const showJoin = joinOpen || (!!joinCode && !joinDismissed);

  // Réseau ta7: n-goulouha w n-3awdou, machi "bda awwel khatma"
  const [tries, setTries] = useState(0), [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    khatmaService.list().then((k) => { if (alive) { setList(k); setFailed(false); } }).catch(() => { if (alive) setFailed(true); });
    hifdService.summary().then((h) => { if (alive) setHifd(h); }).catch(() => undefined);
    return () => { alive = false; };
  }, [tries]);

  const active = useMemo(() => (list ?? []).filter((k) => !k.completed), [list]);
  const hifdCount = hifd.reduce((s, h) => s + h.count, 0);

  const stats = [
    { label: t("common.points"), value: me?.nourPoints ?? 0 },
    { label: t("common.streak"), value: me?.currentStreak ?? 0 },
    { label: t("home.stat.active"), value: active.length },
    { label: t("home.stat.hifd"), value: hifdCount },
  ];

  return (
    <div className={styles.page} data-flow>
      <Khizana list={list ?? NONE} ready={list !== null} failed={failed} onRetry={() => setTries((n) => n + 1)} onNew={() => setCreateOpen(true)} onJoin={() => setJoinOpen(true)} />
      <dl className={styles.stats}>
        {stats.map((s) => <div key={s.label}><dd><CountUp value={s.value} /></dd><dt>{s.label}</dt></div>)}
      </dl>

      <div id="ayah"><AyahOfDay /></div>

      <CreateKhatmaModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(k) => router.push(`/khatma/${k.id}`)}
      />
      <JoinKhatmaModal
        open={showJoin}
        initialCode={joinCode}
        onClose={() => { setJoinOpen(false); setJoinDismissed(true); if (joinCode) router.replace("/khatma"); }}
        onJoined={(k) => router.push(`/khatma/${k.id}`)}
      />
    </div>
  );
};