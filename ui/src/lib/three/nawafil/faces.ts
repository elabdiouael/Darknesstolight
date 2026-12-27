// Kifach l-bayt m-9assem (bla three.js: React kay-sta3melha 7ta hiya).
// L-wajiha = 3 wjouh x 2 tab9at = 6 rawatib, KAMLIN bayniin mn l-9eddam, b nefs t-tertib d les boutons (3 x 2): l-fo9 fajr, dhuhr, dhuhr; l-ta7t dhuhr, maghrib, isha.
import type { PlantId } from "@/lib/nawafil";

/** Nefs t-tertib d l-geometrie (plants.ts) */
export const PLANT_ORDER = ["duha", "asr", "witr", "qiyam", "wudu", "masjid", "sadaqa", "quran"] as const satisfies readonly PlantId[];
/** Zawiya (daraja, 0 = 9eddam l-bab) dyal kol nebta: kamlin 9eddam d-dar wla f jnabha, 7ta we7da mora-ha */
export const PLANT_AT: Record<PlantId, number> = { wudu: 0, qiyam: -36, duha: -58, witr: -80, sadaqa: -102, asr: 36, quran: 58, masjid: 80 };
