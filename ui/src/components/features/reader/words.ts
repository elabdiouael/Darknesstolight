import type { Lang } from "@/i18n/dictionaries";

const fr = {
  index: "Index", open: "Ouvrir l'index", find: "Sourate, ou numéro de page",
  "tab.surahs": "Sourates", "tab.juz": "Juz et hizb", "tab.ayat": "Dans la sourate", "tab.fav": "Favoris", "tab.marks": "Surlignées",
  toPage: "Ouvrir la page {n}", page: "Page {n}", pages: "Pages {a} à {b}", juz: "Juz {n}", hizb: "Hizb {n}", thumn: "Thumn {n}",
  juzHead: "Les 30 juz", hizbHead: "Les 60 hizb", thumnHead: "Les 8 thumn du hizb {n}",
  riffle: "Glissez sur les pages pour feuilleter le Mushaf", translate: "Traduction", layout: "Mise en page",
  minutes: "{n} min", close: "Fermer", left: "{n} pages restantes",
};
const en: typeof fr = {
  index: "Index", open: "Open the index", find: "Surah, or page number",
  "tab.surahs": "Surahs", "tab.juz": "Juz and hizb", "tab.ayat": "In this surah", "tab.fav": "Favourites", "tab.marks": "Highlighted",
  toPage: "Open page {n}", page: "Page {n}", pages: "Pages {a} to {b}", juz: "Juz {n}", hizb: "Hizb {n}", thumn: "Thumn {n}",
  juzHead: "The 30 juz", hizbHead: "The 60 hizb", thumnHead: "The 8 thumn of hizb {n}",
  riffle: "Slide along the pages to leaf through the Mushaf", translate: "Translation", layout: "Page layout",
  minutes: "{n} min", close: "Close", left: "{n} pages left",
};
const ar: typeof fr = {
  index: "الفهرس", open: "افتح الفهرس", find: "سورة أو رقم صفحة",
  "tab.surahs": "السور", "tab.juz": "الأجزاء والأحزاب", "tab.ayat": "في هذه السورة", "tab.fav": "المفضلة", "tab.marks": "المظللة",
  toPage: "افتح الصفحة {n}", page: "الصفحة {n}", pages: "الصفحات {a} إلى {b}", juz: "الجزء {n}", hizb: "الحزب {n}", thumn: "الثمن {n}",
  juzHead: "الأجزاء الثلاثون", hizbHead: "الأحزاب الستون", thumnHead: "أثمان الحزب {n}",
  riffle: "مرّر إصبعك على الأوراق لتتصفّح المصحف", translate: "الترجمة", layout: "تنسيق الصفحة",
  minutes: "{n} د", close: "إغلاق", left: "بقيت {n} صفحة",
};
export const READER_WORDS: Record<Lang, typeof fr> = { fr, en, ar };
