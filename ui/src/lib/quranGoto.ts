// "Fte7 l-Mushaf f had s-sourate": l-lien (/quran?s=67&a=1) kaykhdem f chargement direct,
// walakin f navigation client l-URL kat-tbeddel mn ba3d l-render l-awwel -> n-dwwzo l-blassa 7ta f sessionStorage.
export const GOTO_KEY = "ltd.quran.goto";

export const quranHref = (surah: number, ayah = 1) => `/quran?s=${surah}&a=${ayah}`;

export const setQuranGoto = (surah: number, ayah = 1) => {
  try { sessionStorage.setItem(GOTO_KEY, JSON.stringify({ surah, ayah })); } catch { /* private mode */ }
};
