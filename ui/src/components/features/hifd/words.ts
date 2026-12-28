import type { Lang } from "@/i18n/dictionaries";

const fr = {
  "face.0": "Leçon", "face.1": "Révision",
  hint: "Tournez la planche, elle a deux faces",
  range: "Ayahs {a} à {b}", one: "Ayah {a}",
  none: "Pas de nouvelle leçon", noneText: "Ajoutez une sourate et sa première leçon s'écrira ici.",
  left: "à revoir", leftOne: "à revoir", clear: "Tout est revu", clearText: "Rien à réviser pour aujourd'hui. Revenez demain, in shā' Allāh.",
  day: "{a} sur {b} aujourd'hui", seeAyat: "Voir les ayahs",
  wall: "Les 114 planches", wallText: "Une planche par sourate. Elle blanchit à mesure que vous l'apprenez : touchez-en une pour l'ouvrir ou l'ajouter.",
  tablet: "{name}, {p}%", bare: "{name}, pas encore commencée",
  failed: "Votre programme n'a pas pu se charger.",
};
const en: typeof fr = {
  "face.0": "Lesson", "face.1": "Review",
  hint: "Turn the board, it has two sides",
  range: "Ayahs {a} to {b}", one: "Ayah {a}",
  none: "No new lesson", noneText: "Add a surah and its first lesson will be written here.",
  left: "to review", leftOne: "to review", clear: "All reviewed", clearText: "Nothing to review today. Come back tomorrow, in shā' Allāh.",
  day: "{a} of {b} today", seeAyat: "See the ayahs",
  wall: "The 114 boards", wallText: "One board for each surah. It turns white as you learn it: touch one to open it or add it.",
  tablet: "{name}, {p}%", bare: "{name}, not started",
  failed: "Your programme could not be loaded.",
};
const ar: typeof fr = {
  "face.0": "الدرس", "face.1": "المراجعة",
  hint: "أدر اللوح، فله وجهان",
  range: "الآيات {a} إلى {b}", one: "الآية {a}",
  none: "لا درس جديد", noneText: "أضف سورة وسيُكتب درسها الأول هنا.",
  left: "للمراجعة", leftOne: "للمراجعة", clear: "تمّت المراجعة", clearText: "لا شيء للمراجعة اليوم. عد غدًا إن شاء الله.",
  day: "{a} من {b} اليوم", seeAyat: "عرض الآيات",
  wall: "الألواح المئة والأربعة عشر", wallText: "لوح لكل سورة، يبيضّ كلما حفظت منها. المس لوحًا لفتحه أو لإضافته.",
  tablet: "{name}، {p}%", bare: "{name}، لم تبدأ بعد",
  failed: "تعذّر تحميل برنامجك.",
};
export const HIFD_WORDS: Record<Lang, typeof fr> = { fr, en, ar };
