"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, KeyRound } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useMe } from "@/components/layout/AppShell/AppShell";
import { HifdSurah, Khatma, hifdService, khatmaService } from "@/services/api/khatmaService";
import { KhatmaCard } from "../KhatmaCard/KhatmaCard";
import { Rabaa } from "../Rabaa/Rabaa";
import { CreateKhatmaModal, JoinKhatmaModal } from "../KhatmaModals/KhatmaModals";
import { CountUp } from "@/components/common/Motion/Motion";
import { AyahOfDay } from "../AyahOfDay/AyahOfDay";
import styles from "./KhatmaHome.module.css";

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

  useEffect(() => {
    let alive = true;
    Promise.all([khatmaService.list(), hifdService.summary()])
      .then(([k, h]) => { if (alive) { setList(k); setHifd(h); } })
      .catch(() => { if (alive) setList([]); });
    return () => { alive = false; };
  }, []);

  const active = useMemo(() => (list ?? []).filter((k) => !k.completed), [list]);
  const latest = active[0];
  // Rab3a: l-khatma li katsta3mel daba (awla li tsalat ila kolchi tsala)
  const featured = latest ?? list?.[0];
  const hifdCount = hifd.reduce((s, h) => s + h.count, 0);

  const stats = [
    { label: t("common.points"), value: me?.nourPoints ?? 0 },
    { label: t("common.streak"), value: me?.currentStreak ?? 0 },
    { label: t("home.stat.active"), value: active.length },
    { label: t("home.stat.hifd"), value: hifdCount },
  ];

  return (
    <div className={styles.page} data-flow>
      {/* ===== L-3onwan, l-ar9am, w "rab3a": 30 joz2 3la reff ===== */}
      <section className={styles.head}>
        <div>
          <h1 className={styles.title}>{t("home.title")}</h1>
          <p className={styles.sub}>{t("home.subtitle")}</p>
        </div>
        <div className={styles.ctas}>
          <button className="btn-gold" onClick={() => setCreateOpen(true)}><Plus size={18} /> {t("home.new")}</button>
          <button className="btn-ghost" onClick={() => setJoinOpen(true)}><KeyRound size={17} /> {t("home.join")}</button>
        </div>
      </section>
      <Rabaa key={featured?.id ?? 0} khatma={featured} />
      <dl className={styles.stats}>
        {stats.map((s) => <div key={s.label}><dd><CountUp value={s.value} /></dd><dt>{s.label}</dt></div>)}
      </dl>

      {list === null ? (
        <div className={`fx-rail ${styles.grid}`}>
          {[0, 1, 2].map((i) => <div key={i} className={styles.skeleton} />)}
        </div>
      ) : list.length === 0 ? (
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className={`glass-panel ${styles.empty}`}>
          <motion.span className={`quran-text ${styles.emptyAr}`} animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 4, repeat: Infinity }}>
            ٱقْرَأْ بِٱسْمِ رَبِّكَ
          </motion.span>
          <h2>{t("home.empty.title")}</h2>
          <p>{t("home.empty.text")}</p>
          <button className="btn-gold" onClick={() => setCreateOpen(true)}><Plus size={18} /> {t("home.new")}</button>
        </motion.div>
      ) : (
        <div className={`fx-rail ${styles.grid}`}>
          {list.map((k) => <KhatmaCard key={k.id} khatma={k} />)}
        </div>
      )}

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