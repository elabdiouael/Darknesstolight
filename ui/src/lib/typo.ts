/** Français: « » : ; ! ? dima m-lesse9in m3a l-kelma dyalhom (bla-ha l-3alama kat-nzel bo7dha f bdayt ster jdid) */
export const frSpaces = (s: string) => s.replace(/« /g, "«\u00a0").replace(/ (?=[»;:!?])/g, "\u00a0");
/** Tarjama { fr, en }: l-3arbiya 3endha l-matn dyalha */
export const trOf = (o: { fr: string; en: string }, lang: string) => (lang === "en" ? o.en : frSpaces(o.fr));
