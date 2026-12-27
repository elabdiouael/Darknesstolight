// Kifach l-bayt m-9assem (bla three.js: React kay-sta3melha 7ta hiya).
// L-wajiha: 3 3wamed x 2 tab9at = 6 rawatib (kol wa7da jouj chrajem = 2 rak3at), w smiyat-hom mektouba 3la d-dar nefs-ha.
//  L-fo9: fajr (2) + 9bel dhuhr (4 = jouj khanat, lou7a wa7da). T7t: b3d dhuhr, maghrib, isha.
import type { PlantId } from "@/lib/nawafil";

/** 4 9rab l d-dar (l-3alyin), mn b3d 4 l-9eddam (l-9sar) */
export const PLANT_ORDER = ["masjid", "duha", "asr", "witr", "qiyam", "wudu", "sadaqa", "quran"] as const satisfies readonly PlantId[];
