// quran-json kay-sta3mel l-encodage dyal khatt moujamma3 l-malik Fahd: tanwin l-maftou7 = U+0657 / U+065E / U+0656.
// F Unicode (w f Amiri Quran) had r-romouz 3endhom ma3na akhor -> t-tanwin kayban ghalet ola mourabba3 khawi.
// Hna kan-7ewlohom l r-romouz s7a7 dyalhom (U+08F0 fat7atan, U+08F1 dammatan, U+08F2 kasratan). L-7orouf ma kat-t9as-ch.
export const openTanwin = (text: string) => text.replace(/\u0657/g, "\u08F0").replace(/\u065E/g, "\u08F1").replace(/\u0656/g, "\u08F2");
