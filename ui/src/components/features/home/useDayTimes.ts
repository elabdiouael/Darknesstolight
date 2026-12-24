"use client";

// Aw9at n-nhar l l-home: s-salawat, s-salat l-jaya, w t-tarikh (miladi + hijri). Kay-t7seb mrra f 30 tanya.
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { PRAYERS, PrayerId, timesForDate } from "@/lib/prayerTimes";
import { toPrayerInput, useSalatSettings } from "@/lib/salatStore";
import { dayKey } from "@/lib/adhkarStore";

export const DAY = 86_400_000;

export const useDayTimes = () => {
  const { lang } = useI18n();
  const [settings] = useSalatSettings();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(id); }, []);

  const locale = lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR";
  const input = toPrayerInput(settings);
  const date = new Date(now);
  const times = timesForDate(date, input);
  const tomorrow = timesForDate(new Date(now + DAY), input);
  const fmt = (d: Date | number | null) => (d == null ? "—"
    : new Date(d).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: !settings.h24, timeZone: input.timeZone }));
  const next = [
    ...PRAYERS.map((id) => ({ id, at: times[id]?.getTime() ?? NaN })),
    { id: "fajr" as PrayerId, at: tomorrow.fajr?.getTime() ?? NaN },
  ].find((e) => e.at > now) ?? null;

  let hijri = "";
  try { hijri = new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, { day: "numeric", month: "long", year: "numeric" }).format(date); } catch { /* ma-kaynch */ }

  return {
    now, locale, times, next, fmt, hijri,
    today: dayKey(date),
    gregorian: date.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }),
  };
};
export type DayTimes = ReturnType<typeof useDayTimes>;
