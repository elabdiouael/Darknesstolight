"use client";

// Data dyal l-yawm l l-home: khatma, wird, hifd, adhkar, niveau. L-aw9at (salat) f useDayTimes.
import { useEffect, useState } from "react";
import { useMe } from "@/components/layout/AppShell/AppShell";
import { levelOf } from "@/components/features/profile/ProfileDashboard/ProfileDashboard";
import { HifdSurah, Khatma, hifdService, khatmaService } from "@/services/api/khatmaService";
import { useAdhkarProgress } from "@/lib/adhkarStore";
import { TOTAL_PAGES } from "@/lib/mushafPages";
import { khatmaProgress } from "@/lib/quran";
import { useReadingLog } from "@/lib/readingLog";
import { useSalatLog } from "@/lib/salatStore";
import { FARD } from "@/lib/prayerTimes";

export const useHomeData = (today: string) => {
  const { me } = useMe();
  const { log } = useReadingLog();
  const salat = useSalatLog();
  const adhkar = useAdhkarProgress();
  const [list, setList] = useState<Khatma[]>([]);
  const [hifd, setHifd] = useState<HifdSurah[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([khatmaService.list(), hifdService.summary()])
      .then(([k, h]) => { if (alive) { setList(k); setHifd(h); } })
      .catch(() => { /* bla data: l-cartes kay-bano b l-7ala l-khawya */ })
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);

  const active = list.filter((k) => !k.completed);
  const khatma = active[0] as Khatma | undefined;
  return {
    ready,
    khatma,
    khatmaHref: khatma ? `/khatma/${khatma.id}` : "/khatma",
    khatmaCount: active.length,
    progress: khatma ? khatmaProgress(khatma.currentSurah, khatma.currentAyah) : 0,
    wirdGoal: khatma ? Math.max(1, Math.ceil(TOTAL_PAGES / Math.max(1, khatma.targetDays))) : 0,
    wirdDone: log[today]?.pages ?? 0,
    prayed: new Set(FARD.filter((p) => salat.has(today, p))),
    hifd,
    due: hifd.reduce((s, h) => s + h.due, 0),
    memorized: hifd.reduce((s, h) => s + h.count, 0),
    dhikr: adhkar.todayTotal,
    catProgress: adhkar.catProgress,
    level: levelOf(me?.nourPoints ?? 0),
    points: me?.nourPoints ?? 0,
    streak: me?.currentStreak ?? 0,
  };
};
export type HomeData = ReturnType<typeof useHomeData>;
