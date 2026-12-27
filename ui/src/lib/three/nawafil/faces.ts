// L-bayt b 8 wjouh = nhar kamel: kol wjeh fih (ila kayna) sala mn r-rawatib = jouj chrajem, w nebta 9eddamo. Bla three.js: React kay-sta3melha 7ta hiya.
import type { PlantId } from "@/lib/nawafil";
import type { RawatibId } from "@/lib/nawafilStore";

export const FACES: readonly { bay: RawatibId | null; plant: PlantId }[] = [
  { bay: null, plant: "wudu" }, { bay: "fajr", plant: "duha" }, { bay: "dhuhr1", plant: "asr" }, { bay: "dhuhr2", plant: "masjid" },
  { bay: "dhuhr3", plant: "sadaqa" }, { bay: "maghrib", plant: "quran" }, { bay: "isha", plant: "witr" }, { bay: null, plant: "qiyam" },
];
/** Nefs t-tertib d l-geometrie (plants.ts) */
export const PLANT_ORDER = ["duha", "asr", "witr", "qiyam", "wudu", "masjid", "sadaqa", "quran"] as const satisfies readonly PlantId[];
