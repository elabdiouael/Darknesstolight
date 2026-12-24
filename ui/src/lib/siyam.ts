// Siyam t-tatawwo3: t-tarikh l-hijri (Umm al-Qura + ta3dil dyal l-blad), l-9mer l-7a9i9i, w ayam li fihom fadl / li ma kay-t-samouch.
import type { L3 } from "./adhkar";

export interface Hijri { y: number; m: number; d: number }

let parts: Intl.DateTimeFormat | null | undefined;
/** `off`: -1 ila l-blad bdat ch-cher mn ba3d nhar (l-Maghrib bezzaf dyal l-merrat), +1 ila bdat 9bel. null = navigateur bla hijri */
export const hijriOf = (date: Date, off = 0): Hijri | null => {
  if (parts === undefined) {
    try { parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" }); } catch { parts = null; }
  }
  if (!parts) return null;
  const n: Record<string, number> = {};
  for (const p of parts.formatToParts(shift(date, off))) n[p.type] = parseInt(p.value, 10);
  return Number.isFinite(n.day) && Number.isFinite(n.month) ? { y: n.year, m: n.month, d: n.day } : null;
};
/** Nhar b l-ayam, dima f 12:00 (bach s-sa3a d s-sif ma t-ghelletch l-7sab) */
export const shift = (date: Date, n: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);

/** Fin wasel l-9mer (0 = m7a9, 0.5 = badr, 1 = m7a9) — dawra dyal 29.53 yum */
export const moonPhase = (date: Date) => {
  const p = ((date.getTime() / 86_400_000 + 2440587.5 - 2451550.1) / 29.530588853) % 1;
  return p < 0 ? p + 1 : p;
};
/** L-jiha l-m-dwiya dyal l-9mer (path SVG, r = nos l-9otr, l-west f 0 0) */
export const moonPath = (p: number, r: number) => {
  const rx = Math.abs(Math.cos(2 * Math.PI * p)) * r, wax = p < 0.5;
  const crescent = p < 0.25 || p > 0.75;
  return `M0 ${-r}A${r} ${r} 0 0 ${wax ? 1 : 0} 0 ${r}A${rx.toFixed(2)} ${r} 0 0 ${crescent === wax ? 0 : 1} 0 ${-r}Z`;
};

export interface Fast { id: string; ok: boolean; name: L3; when: L3; ar: string; virtue: { fr: string; en: string }; src: string; tip: L3 }

export const FASTS: Fast[] = [
  {
    id: "week", ok: true,
    name: { fr: "Le lundi et le jeudi", en: "Monday and Thursday", ar: "الاثنين والخميس" },
    when: { fr: "Chaque semaine.", en: "Every week.", ar: "كل أسبوع." },
    ar: "تُعْرَضُ الْأَعْمَالُ يَوْمَ الِاثْنَيْنِ وَالْخَمِيسِ، فَأُحِبُّ أَنْ يُعْرَضَ عَمَلِي وَأَنَا صَائِمٌ",
    virtue: { fr: "« Les œuvres sont présentées le lundi et le jeudi, et j'aime que les miennes le soient pendant que je jeûne. »", en: "“Deeds are presented on Monday and Thursday, and I like mine to be presented while I am fasting.”" },
    src: "tirmidhi 747, muslim 1162",
    tip: { fr: "Commencez par un seul des deux, en hiver : les journées sont courtes.", en: "Start with one of the two, in winter: the days are short.", ar: "ابدأ بواحد منهما في الشتاء، فنهاره قصير." },
  },
  {
    id: "white", ok: true,
    name: { fr: "Trois jours par mois", en: "Three days a month", ar: "ثلاثة أيام من كل شهر" },
    when: { fr: "Les 13, 14 et 15 du mois lunaire, ou trois autres jours.", en: "The 13th, 14th and 15th of the lunar month, or any three days.", ar: "الأيام البيض 13 و14 و15، أو أي ثلاثة أيام." },
    ar: "إِذَا صُمْتَ مِنَ الشَّهْرِ ثَلَاثَةَ أَيَّامٍ فَصُمْ ثَلَاثَ عَشْرَةَ وَأَرْبَعَ عَشْرَةَ وَخَمْسَ عَشْرَةَ",
    virtue: { fr: "« Si tu jeûnes trois jours du mois, jeûne le treizième, le quatorzième et le quinzième. »", en: "“If you fast three days of the month, fast the thirteenth, fourteenth and fifteenth.”" },
    src: "tirmidhi 761",
    tip: { fr: "Trois jours chaque mois valent un jeûne de toute la vie, car une bonne œuvre compte dix fois (Bukhari 1976). Malik n'aimait pas qu'on s'attache toujours aux mêmes dates, de peur qu'on les croie obligatoires.", en: "Three days each month equal fasting a lifetime, for a good deed counts tenfold (Bukhari 1976). Malik disliked always tying them to the same dates, in case people thought them obligatory.", ar: "صيام ثلاثة أيام من كل شهر كصيام الدهر، لأن الحسنة بعشر أمثالها (البخاري 1976). وكره مالك تحرّي أيام بعينها مخافة أن يُظن وجوبها." },
  },
  {
    id: "shawwal", ok: true,
    name: { fr: "Six jours de Shawwal", en: "Six days of Shawwal", ar: "ستة أيام من شوال" },
    when: { fr: "Après l'Aïd, à la suite ou séparés, avant la fin du mois.", en: "After Eid, in a row or spread out, before the month ends.", ar: "بعد العيد، متتابعة أو متفرقة، قبل انقضاء الشهر." },
    ar: "مَنْ صَامَ رَمَضَانَ ثُمَّ أَتْبَعَهُ سِتًّا مِنْ شَوَّالٍ كَانَ كَصِيَامِ الدَّهْرِ",
    virtue: { fr: "« Quiconque jeûne Ramadan puis le fait suivre de six jours de Shawwal, c'est comme s'il avait jeûné toute l'année. »", en: "“Whoever fasts Ramadan then follows it with six days of Shawwal, it is as if he fasted the whole year.”" },
    src: "muslim 1164",
    tip: { fr: "Des jours de Ramadan à rattraper ? Beaucoup de savants conseillent de commencer par eux. Malik n'aimait pas qu'on colle ces six jours à Ramadan, de peur qu'on les prenne pour sa suite.", en: "Days of Ramadan to make up? Many scholars advise starting with them. Malik disliked attaching these six days to Ramadan, in case people took them for part of it.", ar: "إن كان عليك قضاء من رمضان فكثير من العلماء ينصحون بالبدء به. وكره مالك وصلها برمضان مخافة أن يُلحق به ما ليس منه." },
  },
  {
    id: "arafah", ok: true,
    name: { fr: "Le jour de Arafah", en: "The day of Arafah", ar: "يوم عرفة" },
    when: { fr: "Le 9 Dhul-Hijja, pour ceux qui ne sont pas en pèlerinage.", en: "The 9th of Dhul-Hijja, for those not on pilgrimage.", ar: "التاسع من ذي الحجة لغير الحاج." },
    ar: "صِيَامُ يَوْمِ عَرَفَةَ أَحْتَسِبُ عَلَى اللَّهِ أَنْ يُكَفِّرَ السَّنَةَ الَّتِي قَبْلَهُ وَالسَّنَةَ الَّتِي بَعْدَهُ",
    virtue: { fr: "« Le jeûne du jour de Arafah : j'espère d'Allah qu'il efface l'année qui le précède et l'année qui le suit. »", en: "“Fasting the day of Arafah: I hope from Allah that it wipes away the year before it and the year after it.”" },
    src: "muslim 1162",
    tip: { fr: "Notez vos invocations la veille : c'est aussi le meilleur jour pour demander.", en: "Write your supplications the night before: it is also a day for asking.", ar: "اكتب أدعيتك ليلتها، فهو يوم دعاء أيضًا." },
  },
  {
    id: "ashura", ok: true,
    name: { fr: "Ashura et la veille", en: "Ashura and the day before", ar: "عاشوراء وتاسوعاء" },
    when: { fr: "Les 9 et 10 Muharram.", en: "The 9th and 10th of Muharram.", ar: "التاسع والعاشر من المحرم." },
    ar: "وَصِيَامُ يَوْمِ عَاشُورَاءَ أَحْتَسِبُ عَلَى اللَّهِ أَنْ يُكَفِّرَ السَّنَةَ الَّتِي قَبْلَهُ",
    virtue: { fr: "« Le jeûne du jour de Ashura : j'espère d'Allah qu'il efface l'année qui le précède. »", en: "“Fasting the day of Ashura: I hope from Allah that it wipes away the year before it.”" },
    src: "muslim 1162, muslim 1134",
    tip: { fr: "C'est le jour où Moussa et son peuple furent sauvés (Bukhari 2004). Racontez-le aux enfants à l'iftar.", en: "It is the day Musa and his people were saved (Bukhari 2004). Tell the children at iftar.", ar: "هو يوم نجّى الله فيه موسى وقومه (البخاري 2004)، فاحكه لأولادك عند الإفطار." },
  },
  {
    id: "ten", ok: true,
    name: { fr: "Le début de Dhul-Hijja", en: "The start of Dhul-Hijja", ar: "تسع ذي الحجة" },
    when: { fr: "Du 1er au 9. Le 10, c'est l'Aïd.", en: "From the 1st to the 9th. The 10th is Eid.", ar: "من الأول إلى التاسع، والعاشر يوم العيد." },
    ar: "مَا الْعَمَلُ فِي أَيَّامٍ أَفْضَلَ مِنْهَا فِي هَذِهِ",
    virtue: { fr: "« En aucun autre jour les œuvres ne valent mieux qu'en ceux-ci. » Le jeûne fait partie de ces œuvres.", en: "“No deeds in other days are better than in these.” Fasting is one of those deeds." },
    src: "bukhari 969",
    tip: { fr: "Si neuf jours sont trop, gardez au moins le neuvième.", en: "If nine days are too many, keep at least the ninth.", ar: "إن شقّت عليك التسعة فلا تترك التاسع." },
  },
  {
    id: "muharram", ok: true,
    name: { fr: "Le mois de Muharram", en: "The month of Muharram", ar: "شهر المحرم" },
    when: { fr: "Autant de jours que vous pouvez.", en: "As many days as you can.", ar: "ما تيسر من أيامه." },
    ar: "أَفْضَلُ الصِّيَامِ بَعْدَ رَمَضَانَ شَهْرُ اللَّهِ الْمُحَرَّمُ",
    virtue: { fr: "« Le meilleur jeûne après Ramadan est celui du mois d'Allah, Muharram. »", en: "“The best fast after Ramadan is in the month of Allah, Muharram.”" },
    src: "muslim 1163",
    tip: { fr: "Une façon calme d'ouvrir l'année hijri.", en: "A quiet way to open the hijri year.", ar: "افتتاح هادئ للسنة الهجرية." },
  },
  {
    id: "shaban", ok: true,
    name: { fr: "Le mois de Sha'ban", en: "The month of Sha'ban", ar: "شهر شعبان" },
    when: { fr: "Le mois qui précède Ramadan.", en: "The month before Ramadan.", ar: "الشهر الذي قبل رمضان." },
    ar: "وَمَا رَأَيْتُهُ أَكْثَرَ صِيَامًا مِنْهُ فِي شَعْبَانَ",
    virtue: { fr: "Aïcha : « Je ne l'ai vu jeûner dans aucun mois autant qu'en Sha'ban. »", en: "Aisha: “I never saw him fast more in any month than in Sha'ban.”" },
    src: "bukhari 1969, muslim 1156",
    tip: { fr: "Le corps s'habitue avant Ramadan, et le cœur aussi.", en: "The body gets ready before Ramadan, and so does the heart.", ar: "يتهيأ فيه البدن والقلب لرمضان." },
  },
  {
    id: "dawud", ok: true,
    name: { fr: "Un jour sur deux", en: "Every other day", ar: "صيام داود" },
    when: { fr: "Le jeûne de Dawud, pour qui en a la force.", en: "The fast of Dawud, for those who are able.", ar: "يوم صيام ويوم إفطار لمن أطاقه." },
    ar: "أَحَبُّ الصِّيَامِ إِلَى اللَّهِ صِيَامُ دَاوُدَ، وَكَانَ يَصُومُ يَوْمًا وَيُفْطِرُ يَوْمًا",
    virtue: { fr: "« Le jeûne le plus aimé d'Allah est celui de Dawud : il jeûnait un jour et mangeait un jour. »", en: "“The fast most beloved to Allah is that of Dawud: he fasted one day and ate the next.”" },
    src: "bukhari 1131, muslim 1159",
    tip: { fr: "Le Prophète ﷺ l'a donné comme maximum, pas comme point de départ.", en: "The Prophet ﷺ gave it as the upper limit, not as a starting point.", ar: "جعله النبي ﷺ غاية ما يُصام، لا نقطة البداية." },
  },
  {
    id: "eids", ok: false,
    name: { fr: "Les deux Aïd", en: "The two Eids", ar: "يوما العيدين" },
    when: { fr: "Le 1er Shawwal et le 10 Dhul-Hijja.", en: "The 1st of Shawwal and the 10th of Dhul-Hijja.", ar: "أول شوال والعاشر من ذي الحجة." },
    ar: "هَذَانِ يَوْمَانِ نَهَى رَسُولُ اللَّهِ ﷺ عَنْ صِيَامِهِمَا: يَوْمُ فِطْرِكُمْ مِنْ صِيَامِكُمْ، وَالْيَوْمُ الْآخَرُ تَأْكُلُونَ فِيهِ مِنْ نُسُكِكُمْ",
    virtue: { fr: "« Voici deux jours que le Messager d'Allah ﷺ a interdit de jeûner : le jour où vous rompez votre jeûne, et celui où vous mangez de vos sacrifices. »", en: "“These are two days the Messenger of Allah ﷺ forbade fasting: the day you end your fast, and the day you eat of your sacrifices.”" },
    src: "bukhari 1990, muslim 1137",
    tip: { fr: "Même un jour à rattraper se reporte.", en: "Even a make-up day must wait.", ar: "وحتى القضاء يُؤخَّر عنهما." },
  },
  {
    id: "tashriq", ok: false,
    name: { fr: "Les jours de Tashriq", en: "The days of Tashriq", ar: "أيام التشريق" },
    when: { fr: "Les 11, 12 et 13 Dhul-Hijja.", en: "The 11th, 12th and 13th of Dhul-Hijja.", ar: "11 و12 و13 من ذي الحجة." },
    ar: "أَيَّامُ التَّشْرِيقِ أَيَّامُ أَكْلٍ وَشُرْبٍ وَذِكْرٍ لِلَّهِ",
    virtue: { fr: "« Les jours de Tashriq sont des jours pour manger, boire et évoquer Allah. »", en: "“The days of Tashriq are days of eating, drinking and remembering Allah.”" },
    src: "muslim 1141",
    tip: { fr: "Ce mois-là, les jours blancs se décalent après le 13.", en: "That month, the white days move past the 13th.", ar: "ففي هذا الشهر تصوم الثلاثة بعد الثالث عشر." },
  },
  {
    id: "friday", ok: false,
    name: { fr: "Le vendredi tout seul", en: "Friday on its own", ar: "إفراد الجمعة" },
    when: { fr: "Ajoutez la veille ou le lendemain.", en: "Add the day before or the day after.", ar: "صم يومًا قبله أو يومًا بعده." },
    ar: "لَا يَصُومَنَّ أَحَدُكُمْ يَوْمَ الْجُمُعَةِ إِلَّا يَوْمًا قَبْلَهُ أَوْ بَعْدَهُ",
    virtue: { fr: "« Que nul d'entre vous ne jeûne le vendredi, sauf avec un jour avant ou un jour après. »", en: "“Let none of you fast on Friday unless he fasts a day before it or a day after it.”" },
    src: "bukhari 1985, muslim 1144",
    tip: { fr: "Jeudi et vendredi vont bien ensemble.", en: "Thursday and Friday go well together.", ar: "الخميس مع الجمعة اختيار حسن." },
  },
  {
    id: "doubt", ok: false,
    name: { fr: "La veille de Ramadan", en: "Just before Ramadan", ar: "قبيل رمضان" },
    when: { fr: "Un ou deux jours avant, sauf si c'est votre habitude.", en: "A day or two before, unless it is your habit.", ar: "بيوم أو يومين، إلا لمن وافق عادته." },
    ar: "لَا يَتَقَدَّمَنَّ أَحَدُكُمْ رَمَضَانَ بِصَوْمِ يَوْمٍ أَوْ يَوْمَيْنِ، إِلَّا أَنْ يَكُونَ رَجُلٌ كَانَ يَصُومُ صَوْمَهُ، فَلْيَصُمْ ذَلِكَ الْيَوْمَ",
    virtue: { fr: "« Que nul ne devance Ramadan en jeûnant un jour ou deux, sauf celui qui avait l'habitude de jeûner ce jour-là. »", en: "“Let none of you anticipate Ramadan by fasting a day or two, unless it is a fast he usually keeps.”" },
    src: "bukhari 1914, muslim 1082",
    tip: { fr: "Arrêtez-vous un peu avant, pour entrer dans Ramadan frais.", en: "Stop a little before, to enter Ramadan fresh.", ar: "توقف قبله قليلًا لتدخل رمضان نشيطًا." },
  },
];
export const fastById = (id: string) => FASTS.find((f) => f.id === id)!;

/** Chno kayn f had n-nhar: no = ma kay-t-samch, duty = Ramadan, why = l-asbab bach t-soum, care = tanbih khfif */
export interface DayInfo { h: Hijri; no?: string; duty?: boolean; why: string[]; care?: string }
export const dayInfo = (date: Date, off: number): DayInfo | null => {
  const h = hijriOf(date, off);
  if (!h) return null;
  if (h.m === 9) return { h, duty: true, why: [] };
  if ((h.m === 10 && h.d === 1) || (h.m === 12 && h.d === 10)) return { h, no: "eids", why: [] };
  if (h.m === 12 && h.d > 10 && h.d < 14) return { h, no: "tashriq", why: [] };
  const wd = date.getDay(), why: string[] = [];
  if (h.m === 12 && h.d === 9) why.push("arafah"); else if (h.m === 12 && h.d < 9) why.push("ten");
  if (h.m === 1 && (h.d === 9 || h.d === 10)) why.push("ashura");
  if (h.d >= 13 && h.d <= 15) why.push("white");
  if (wd === 1 || wd === 4) why.push("week");
  const care = h.m === 8 && h.d >= 29 && !why.includes("week") ? "doubt" : wd === 5 && !why.length ? "friday" : undefined;
  return { h, why, care };
};
