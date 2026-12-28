import type { Lang } from "@/i18n/dictionaries";

const fr = {
  hint: "Tournez la bibliothèque, touchez un volume",
  explore: "Parcourir les juz",
  title: "Les 30 juz", count: "juz lus sur 30",
  juz: "Juz {n}",
  from: "De {a} à {b}",
  pages: "Pages {a} à {b}",
  read: "Lire ce juz",
  prev: "Juz précédent", next: "Juz suivant", close: "Revenir à ma khatma",
  "state.read": "Lu", "state.now": "Vous y êtes : {p}%", "state.wait": "Pas encore lu",
  wird: "{n} pages par jour", end: "Fin prévue le {d}",
  page: "Page {n} sur 604",
  done: "Khatma terminée",
};
const en: typeof fr = {
  hint: "Turn the bookcase, touch a volume",
  explore: "Browse the juz",
  title: "The 30 juz", count: "of 30 juz read",
  juz: "Juz {n}",
  from: "From {a} to {b}",
  pages: "Pages {a} to {b}",
  read: "Read this juz",
  prev: "Previous juz", next: "Next juz", close: "Back to my khatma",
  "state.read": "Read", "state.now": "You are here: {p}%", "state.wait": "Not read yet",
  wird: "{n} pages a day", end: "Expected to finish on {d}",
  page: "Page {n} of 604",
  done: "Khatma completed",
};
const ar: typeof fr = {
  hint: "أدر الخزانة والمس جزءًا",
  explore: "تصفّح الأجزاء الثلاثين",
  title: "الأجزاء الثلاثون", count: "من 30 جزءًا مقروءة",
  juz: "الجزء {n}",
  from: "من {a} إلى {b}",
  pages: "الصفحات {a} إلى {b}",
  read: "اقرأ هذا الجزء",
  prev: "الجزء السابق", next: "الجزء التالي", close: "العودة إلى ختمتي",
  "state.read": "مقروء", "state.now": "أنت هنا: {p}%", "state.wait": "لم يُقرأ بعد",
  wird: "{n} صفحة في اليوم", end: "الختم المتوقع يوم {d}",
  page: "الصفحة {n} من 604",
  done: "ختمة مكتملة",
};
export const KHIZANA_WORDS: Record<Lang, typeof fr> = { fr, en, ar };
