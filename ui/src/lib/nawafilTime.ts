"use client";

// "Daba chno y-t-sella?": n-nhar dyal n-nawafil kay-bda mn l-fajr l l-fajr. Kol 9et3a mn l-we9t b l-7okm dyalha
// (Muslim 831 / 832, Bukhari 586). Mn l-3icha l l-fajr mazal "nhar l-bare7": l-witr f 2 dyal s-sba7 kay-t-sejjel m3a nharo.
import { useDayTimes } from "@/components/features/home/useDayTimes";
import type { L3 } from "./adhkar";
import type { PlantId } from "./nawafil";
import { RawatibId, nafilaKey } from "./nawafilStore";
import { timesForDate } from "./prayerTimes";
import { toPrayerInput, useSalatSettings } from "./salatStore";

const MIN = 60_000;
/** yes = me7loul, best = a7san we9t, one = ghir 9bel l-fard, care = khilaf, no = ma t-sellich nafila */
export type Tone = "yes" | "best" | "one" | "care" | "no";
export interface Seg { id: string; from: number; to: number; tone: Tone; t: L3; body: L3 }

const TXT: Record<string, { tone: Tone; t: L3; body: L3 }> = {
  fajr: { tone: "one", t: { fr: "Les deux rak'at du Fajr", en: "The two rak'at of Fajr", ar: "ركعتا الفجر" }, body: { fr: "Avant la prière obligatoire. Une fois le Fajr prié, plus de nafila jusqu'au lever du soleil.", en: "Before the obligatory prayer. Once Fajr is prayed, no nafila until sunrise.", ar: "قبل الفريضة، ثم لا نافلة بعد الصبح حتى تطلع الشمس." } },
  rise: { tone: "no", t: { fr: "Attendez un peu", en: "Wait a little", ar: "انتظر قليلًا" }, body: { fr: "Le soleil se lève : on ne prie pas de nafila à ce moment-là.", en: "The sun is rising: no nafila is prayed at this moment.", ar: "الشمس تطلع الآن، وهو وقت نهي عن النافلة." } },
  duha: { tone: "yes", t: { fr: "C'est l'heure du Duha", en: "It is Duha time", ar: "وقت الضحى" }, body: { fr: "Deux, quatre, six ou huit rak'at, deux par deux.", en: "Two, four, six or eight rak'at, two by two.", ar: "ركعتان أو أربع أو ست أو ثمان، مثنى مثنى." } },
  noon: { tone: "care", t: { fr: "Le soleil est au plus haut", en: "The sun is at its highest", ar: "الشمس في كبد السماء" }, body: { fr: "La plupart des écoles attendent le Dhuhr ; l'école malikite permet la nafila.", en: "Most schools wait for Dhuhr; the Maliki school allows nafila.", ar: "ينتظر الجمهور زوال الشمس، والمالكية لا يكرهون النافلة هنا." } },
  dhuhr: { tone: "yes", t: { fr: "Autour du Dhuhr", en: "Around Dhuhr", ar: "رواتب الظهر" }, body: { fr: "Quatre rak'at avant la prière obligatoire, deux après.", en: "Four rak'at before the obligatory prayer, two after.", ar: "أربع قبل الفريضة وركعتان بعدها." } },
  asr: { tone: "one", t: { fr: "Avant le Asr seulement", en: "Only before Asr", ar: "قبل العصر فقط" }, body: { fr: "Deux ou quatre rak'at avant la prière obligatoire. Après elle, plus de nafila jusqu'au coucher du soleil.", en: "Two or four rak'at before the obligatory prayer. After it, no nafila until sunset.", ar: "ركعتان أو أربع قبل الفريضة، ثم لا نافلة بعدها حتى الغروب." } },
  maghrib: { tone: "yes", t: { fr: "Après le Maghrib", en: "After Maghrib", ar: "بعد المغرب" }, body: { fr: "Deux rak'at, de préférence à la maison.", en: "Two rak'at, preferably at home.", ar: "ركعتان، والأفضل أن تكونا في البيت." } },
  isha: { tone: "yes", t: { fr: "La nuit commence", en: "The night begins", ar: "بدأ الليل" }, body: { fr: "Deux rak'at après le Isha, puis autant que vous voulez, et le witr pour finir.", en: "Two rak'at after Isha, then as many as you like, and witr to finish.", ar: "ركعتان بعد العشاء، ثم ما شئت، واختم بالوتر." } },
  last: { tone: "best", t: { fr: "Le dernier tiers de la nuit", en: "The last third of the night", ar: "الثلث الأخير من الليل" }, body: { fr: "Le meilleur moment pour prier et demander. Gardez le witr pour la fin.", en: "The best time to pray and to ask. Keep witr for the end.", ar: "أفضل وقت للصلاة والدعاء، واجعل الوتر آخرها." } },
};

export const useNafilaDay = () => {
  const day = useDayTimes();
  const [settings] = useSalatSettings();
  const input = toPrayerInput(settings);
  const early = !!day.times.fajr && day.now < day.times.fajr.getTime();
  const date = new Date(day.now - (early ? 86_400_000 : 0));
  const times = early ? timesForDate(date, input) : day.times;
  const nextFajr = (early ? day.times : timesForDate(new Date(day.now + 86_400_000), input)).fajr?.getTime() ?? NaN;
  const at = (id: keyof typeof times) => times[id]?.getTime() ?? NaN;
  const maghrib = at("maghrib"), sunrise = at("sunrise"), dhuhr = at("dhuhr"), last = maghrib + ((nextFajr - maghrib) * 2) / 3;
  const cuts: [string, number][] = [["fajr", at("fajr")], ["rise", sunrise], ["duha", sunrise + 15 * MIN], ["noon", dhuhr - 10 * MIN], ["dhuhr", dhuhr], ["asr", at("asr")], ["maghrib", maghrib], ["isha", at("isha")], ["last", Math.max(last, at("isha"))]];
  const segs: Seg[] = cuts.every(([, v]) => Number.isFinite(v)) && Number.isFinite(nextFajr)
    ? cuts.map(([id, from], i) => ({ id, from, to: cuts[i + 1]?.[1] ?? nextFajr, ...TXT[id] })).filter((s) => s.to > s.from) : [];
  /** Mn imta kat-t-7ell kol nafila l-yawm (NaN = dima) */
  const openAt: Record<RawatibId | PlantId, number> = {
    fajr: at("fajr"), dhuhr1: dhuhr, dhuhr2: dhuhr, dhuhr3: dhuhr, maghrib, isha: at("isha"),
    duha: sunrise + 15 * MIN, asr: at("asr"), witr: at("isha"), qiyam: at("isha"), wudu: NaN, masjid: NaN, sadaqa: NaN, quran: NaN,
  };
  return { ...day, times, nextFajr, key: nafilaKey(day), segs, cur: segs.find((s) => day.now >= s.from && day.now < s.to) ?? null, openAt };
};
export type NafilaDay = ReturnType<typeof useNafilaDay>;
