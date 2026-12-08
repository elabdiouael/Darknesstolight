// Asma2 Allah l-7osna: 99 smiya (riwayat at-Tirmidhi), kol wa7da b ma3naha (fr / en / ar),
// l-aya li jat fiha (wla jadr dyalha) w dhikr. Nass l-ayat kay-tjbed mn lib/ayatText.ts (mwelled mn mushaf).
import { L3 } from "./adhkar";

export interface AsmaName {
  n: number;
  ar: string;          // b t-tashkil
  tr: string;          // translittération
  m: L3;               // ma3na (ar = char7 9sir)
  ref: [number, number] | null; // [sura, aya] — null = mn s-sunna
  k?: string;          // kelma li kat-tverifa f l-aya (generator)
  dhikr: string;
}

const N = (n: number, ar: string, tr: string, fr: string, en: string, arM: string, ref: [number, number] | null, k: string | undefined, dhikr: string): AsmaName =>
  ({ n, ar, tr, m: { fr, en, ar: arM }, ref, k, dhikr });

export const ALLAH = {
  ar: "ٱللَّه", tr: "Allah",
  m: {
    fr: "Le Nom propre de Dieu, qui réunit tous les attributs de perfection.",
    en: "The proper Name of God, gathering every attribute of perfection.",
    ar: "الاسم الجامع لصفات الكمال كلها، المعبود بحق.",
  } as L3,
  ref: [20, 14] as [number, number],
};

export const ASMA: AsmaName[] = [
  N(1, "الرَّحْمَٰنُ", "Ar-Raḥmân", "Le Tout Miséricordieux", "The Most Compassionate", "ذو الرحمة الواسعة التي وسعت كل شيء", [55, 1], "الرحمن", "يَا رَحْمَٰنُ"),
  N(2, "الرَّحِيمُ", "Ar-Raḥîm", "Le Très Miséricordieux", "The Most Merciful", "الرحيم بعباده المؤمنين رحمة خاصة", [1, 3], "الرحيم", "يَا رَحِيمُ"),
  N(3, "الْمَلِكُ", "Al-Malik", "Le Roi, le Souverain", "The King, the Sovereign", "المالك لكل شيء، المتصرف فيه بلا منازع", [59, 23], "الملك", "يَا مَلِكُ"),
  N(4, "الْقُدُّوسُ", "Al-Quddûs", "Le Saint, le Pur", "The Most Holy", "المنزّه عن كل نقص وعيب", [59, 23], "القدوس", "يَا قُدُّوسُ"),
  N(5, "السَّلَامُ", "As-Salâm", "La Paix, Source de paix", "The Source of Peace", "السالم من كل آفة، ومصدر السلام لعباده", [59, 23], "السلم", "يَا سَلَامُ"),
  N(6, "الْمُؤْمِنُ", "Al-Mu'min", "Celui qui accorde la sécurité", "The Granter of Security", "المصدّق لرسله، والمؤمّن عباده من الخوف", [59, 23], "المؤمن", "يَا مُؤْمِنُ"),
  N(7, "الْمُهَيْمِنُ", "Al-Muhaymin", "Le Préservateur, le Témoin vigilant", "The Guardian Over All", "الرقيب الحافظ لكل شيء، القائم على خلقه", [59, 23], "المهيمن", "يَا مُهَيْمِنُ"),
  N(8, "الْعَزِيزُ", "Al-'Azîz", "Le Tout-Puissant, l'Invincible", "The Almighty", "الغالب الذي لا يُغلب، المنيع الذي لا يُرام", [59, 23], "العزيز", "يَا عَزِيزُ"),
  N(9, "الْجَبَّارُ", "Al-Jabbâr", "Le Contraignant, Celui qui répare", "The Compeller, the Restorer", "الذي يجبر الكسير ويقهر الجبابرة", [59, 23], "الجبار", "يَا جَبَّارُ"),
  N(10, "الْمُتَكَبِّرُ", "Al-Mutakabbir", "Le Suprême dans Sa grandeur", "The Supreme in Greatness", "المتعالي عن صفات الخلق، صاحب الكبرياء", [59, 23], "المتكبر", "يَا مُتَكَبِّرُ"),
  N(11, "الْخَالِقُ", "Al-Khâliq", "Le Créateur", "The Creator", "الذي أوجد الأشياء من العدم بتقدير", [59, 24], "الخلق", "يَا خَالِقُ"),
  N(12, "الْبَارِئُ", "Al-Bâri'", "Celui qui donne l'existence", "The Originator", "الذي برأ الخلق وميّز بعضه عن بعض", [59, 24], "البارئ", "يَا بَارِئُ"),
  N(13, "الْمُصَوِّرُ", "Al-Muṣawwir", "Celui qui donne forme", "The Fashioner", "الذي صوّر كل مخلوق على صورته الخاصة", [59, 24], "المصور", "يَا مُصَوِّرُ"),
  N(14, "الْغَفَّارُ", "Al-Ghaffâr", "Celui qui pardonne sans cesse", "The Ever-Forgiving", "الذي يغفر الذنوب مرة بعد مرة ويسترها", [38, 66], "الغفر", "يَا غَفَّارُ"),
  N(15, "الْقَهَّارُ", "Al-Qahhâr", "Le Dominateur suprême", "The Subduer", "الذي قهر كل شيء وخضع له كل شيء", [13, 16], "القهر", "يَا قَهَّارُ"),
  N(16, "الْوَهَّابُ", "Al-Wahhâb", "Le Donateur généreux", "The Bestower", "كثير العطايا بلا عوض ولا سؤال", [38, 9], "الوهاب", "يَا وَهَّابُ"),
  N(17, "الرَّزَّاقُ", "Ar-Razzâq", "Le Pourvoyeur", "The Provider", "الذي يرزق كل الخلائق ويتكفل بأقواتهم", [51, 58], "الرزاق", "يَا رَزَّاقُ"),
  N(18, "الْفَتَّاحُ", "Al-Fattâḥ", "Celui qui ouvre, le Juge", "The Opener, the Judge", "الذي يفتح أبواب الرحمة والرزق، ويحكم بين عباده بالحق", [34, 26], "الفتاح", "يَا فَتَّاحُ"),
  N(19, "الْعَلِيمُ", "Al-'Alîm", "L'Omniscient", "The All-Knowing", "الذي أحاط علمه بكل شيء ظاهرًا وباطنًا", [2, 32], "العليم", "يَا عَلِيمُ"),
  N(20, "الْقَابِضُ", "Al-Qâbiḍ", "Celui qui retient", "The Withholder", "الذي يقبض الأرزاق والأرواح بحكمته", [2, 245], "يقبض", "يَا قَابِضُ يَا بَاسِطُ"),
  N(21, "الْبَاسِطُ", "Al-Bâsiṭ", "Celui qui étend Ses dons", "The Expander", "الذي يبسط الرزق لمن يشاء ويوسّع", [2, 245], "يبصط", "يَا بَاسِطُ"),
  N(22, "الْخَافِضُ", "Al-Khâfiḍ", "Celui qui abaisse", "The Abaser", "الذي يخفض المتكبرين والظالمين", [56, 3], "خافضه", "يَا خَافِضُ يَا رَافِعُ"),
  N(23, "الرَّافِعُ", "Ar-Râfi'", "Celui qui élève", "The Exalter", "الذي يرفع أولياءه بالطاعة والعلم", [3, 55], "رافعك", "يَا رَافِعُ"),
  N(24, "الْمُعِزُّ", "Al-Mu'izz", "Celui qui donne la puissance", "The Giver of Honour", "الذي يهب العزة لمن يشاء", [3, 26], "وتعز", "يَا مُعِزُّ"),
  N(25, "الْمُذِلُّ", "Al-Mudhill", "Celui qui humilie", "The Humiliator", "الذي يذل من يشاء بعدله", [3, 26], "وتذل", "يَا مُعِزُّ يَا مُذِلُّ"),
  N(26, "السَّمِيعُ", "As-Samî'", "Celui qui entend tout", "The All-Hearing", "الذي يسمع كل صوت، سرًّا وجهرًا", [17, 1], "السميع", "يَا سَمِيعُ"),
  N(27, "الْبَصِيرُ", "Al-Baṣîr", "Celui qui voit tout", "The All-Seeing", "الذي يرى كل شيء، دقيقه وجليله", [17, 1], "البصير", "يَا بَصِيرُ"),
  N(28, "الْحَكَمُ", "Al-Ḥakam", "Le Juge", "The Judge", "الحاكم بين عباده بالعدل، لا معقّب لحكمه", [6, 114], "حكما", "يَا حَكَمُ"),
  N(29, "الْعَدْلُ", "Al-'Adl", "Le Juste", "The Utterly Just", "الذي لا يظلم مثقال ذرة", [6, 115], "وعدلا", "يَا عَدْلُ"),
  N(30, "اللَّطِيفُ", "Al-Laṭîf", "Le Subtil, le Bienveillant", "The Subtle, the Gentle", "العالم بدقائق الأمور، الرفيق بعباده", [6, 103], "اللطيف", "يَا لَطِيفُ"),
  N(31, "الْخَبِيرُ", "Al-Khabîr", "Le Parfaitement Informé", "The All-Aware", "العالم ببواطن الأشياء وخفاياها", [6, 103], "الخبير", "يَا خَبِيرُ"),
  N(32, "الْحَلِيمُ", "Al-Ḥalîm", "Le Longanime", "The Forbearing", "الذي لا يعاجل بالعقوبة مع القدرة", [2, 235], "حليم", "يَا حَلِيمُ"),
  N(33, "الْعَظِيمُ", "Al-'Aẓîm", "L'Immense, le Magnifique", "The Magnificent", "العظيم في ذاته وصفاته وأفعاله", [2, 255], "العظيم", "يَا عَظِيمُ"),
  N(34, "الْغَفُورُ", "Al-Ghafûr", "Le Pardonneur", "The All-Forgiving", "الذي يغفر الذنوب العظيمة مهما كثرت", [39, 53], "الغفور", "يَا غَفُورُ"),
  N(35, "الشَّكُورُ", "Ash-Shakûr", "Le Reconnaissant", "The Most Appreciative", "الذي يثيب على القليل من العمل الكثير", [35, 30], "شكور", "يَا شَكُورُ"),
  N(36, "الْعَلِيُّ", "Al-'Aliyy", "Le Très-Haut", "The Most High", "العالي فوق خلقه، علوّ الذات والقدر والقهر", [2, 255], "العلي", "يَا عَلِيُّ"),
  N(37, "الْكَبِيرُ", "Al-Kabîr", "Le Grand", "The Most Great", "الكبير الذي كل شيء دونه", [13, 9], "الكبير", "يَا كَبِيرُ"),
  N(38, "الْحَفِيظُ", "Al-Ḥafîẓ", "Le Gardien", "The Preserver", "الحافظ لخلقه ولأعمالهم، لا يضيع عنده شيء", [11, 57], "حفيظ", "يَا حَفِيظُ"),
  N(39, "الْمُقِيتُ", "Al-Muqît", "Celui qui nourrit et veille", "The Sustainer", "الذي يوصل الأقوات إلى خلقه، المقتدر عليهم", [4, 85], "مقيتا", "يَا مُقِيتُ"),
  N(40, "الْحَسِيبُ", "Al-Ḥasîb", "Celui qui suffit et qui compte", "The Reckoner", "الكافي لعباده، المحاسب لهم على أعمالهم", [4, 6], "حسيبا", "يَا حَسِيبُ"),
  N(41, "الْجَلِيلُ", "Al-Jalîl", "Le Majestueux", "The Majestic", "صاحب الجلال والعظمة", [55, 27], "الجلل", "يَا جَلِيلُ"),
  N(42, "الْكَرِيمُ", "Al-Karîm", "Le Généreux", "The Most Generous", "كثير الخير، يعطي بلا حساب ويعفو عن الزلل", [27, 40], "كريم", "يَا كَرِيمُ"),
  N(43, "الرَّقِيبُ", "Ar-Raqîb", "Le Vigilant", "The Watchful", "المطّلع على كل شيء، لا يغيب عنه شيء", [4, 1], "رقيبا", "يَا رَقِيبُ"),
  N(44, "الْمُجِيبُ", "Al-Mujîb", "Celui qui exauce", "The Responsive", "الذي يجيب دعاء من دعاه", [11, 61], "مجيب", "يَا مُجِيبُ"),
  N(45, "الْوَاسِعُ", "Al-Wâsi'", "L'Immense, le Large", "The All-Encompassing", "الواسع في علمه ورحمته وعطائه", [2, 268], "وسع", "يَا وَاسِعُ"),
  N(46, "الْحَكِيمُ", "Al-Ḥakîm", "Le Sage", "The All-Wise", "الذي يضع الأشياء في مواضعها بحكمة", [6, 18], "الحكيم", "يَا حَكِيمُ"),
  N(47, "الْوَدُودُ", "Al-Wadûd", "Le Très-Aimant", "The Most Loving", "الذي يحب عباده الصالحين ويحبونه", [85, 14], "الودود", "يَا وَدُودُ"),
  N(48, "الْمَجِيدُ", "Al-Majîd", "Le Glorieux", "The Most Glorious", "الواسع الكرم، العظيم الشرف", [11, 73], "مجيد", "يَا مَجِيدُ"),
  N(49, "الْبَاعِثُ", "Al-Bâ'ith", "Celui qui ressuscite", "The Resurrector", "الذي يبعث الخلق بعد الموت", [22, 7], "يبعث", "يَا بَاعِثُ"),
  N(50, "الشَّهِيدُ", "Ash-Shahîd", "Le Témoin", "The Witness", "الحاضر الذي لا يغيب عنه شيء", [4, 79], "شهيدا", "يَا شَهِيدُ"),
  N(51, "الْحَقُّ", "Al-Ḥaqq", "La Vérité", "The Truth", "الثابت الذي لا شك فيه، وكل ما سواه زائل", [22, 6], "الحق", "يَا حَقُّ"),
  N(52, "الْوَكِيلُ", "Al-Wakîl", "Le Garant", "The Trustee", "الكافي من توكّل عليه، القائم بأمور عباده", [3, 173], "الوكيل", "يَا وَكِيلُ"),
  N(53, "الْقَوِيُّ", "Al-Qawiyy", "Le Fort", "The Most Strong", "صاحب القوة التامة الذي لا يعجزه شيء", [22, 40], "لقوي", "يَا قَوِيُّ"),
  N(54, "الْمَتِينُ", "Al-Matîn", "L'Inébranlable", "The Firm", "الشديد القوة الذي لا تنقطع قوته", [51, 58], "المتين", "يَا مَتِينُ"),
  N(55, "الْوَلِيُّ", "Al-Waliyy", "Le Protecteur, l'Allié", "The Protecting Friend", "الناصر لأوليائه، المتولّي أمورهم", [42, 28], "الولي", "يَا وَلِيُّ"),
  N(56, "الْحَمِيدُ", "Al-Ḥamîd", "Le Digne de louange", "The Praiseworthy", "المحمود في ذاته وصفاته وأفعاله", [42, 28], "الحميد", "يَا حَمِيدُ"),
  N(57, "الْمُحْصِي", "Al-Muḥṣî", "Celui qui dénombre tout", "The Accounter", "الذي أحصى كل شيء عددًا", [72, 28], "واحصى", "يَا مُحْصِي"),
  N(58, "الْمُبْدِئُ", "Al-Mubdi'", "Celui qui commence la création", "The Originator", "الذي بدأ الخلق أول مرة", [85, 13], "يبدئ", "يَا مُبْدِئُ"),
  N(59, "الْمُعِيدُ", "Al-Mu'îd", "Celui qui la recommence", "The Restorer", "الذي يعيد الخلق بعد فنائه", [85, 13], "يعيد", "يَا مُعِيدُ"),
  N(60, "الْمُحْيِي", "Al-Muḥyî", "Celui qui donne la vie", "The Giver of Life", "الذي يحيي الموتى ويحيي الأرض بعد موتها", [30, 50], "لمحي", "يَا مُحْيِي"),
  N(61, "الْمُمِيتُ", "Al-Mumît", "Celui qui donne la mort", "The Bringer of Death", "الذي كتب الموت على كل حي", [57, 2], "ويميت", "يَا مُحْيِي يَا مُمِيتُ"),
  N(62, "الْحَيُّ", "Al-Ḥayy", "Le Vivant", "The Ever-Living", "الحي حياة كاملة لا يعتريها موت ولا نوم", [2, 255], "الحي", "يَا حَيُّ"),
  N(63, "الْقَيُّومُ", "Al-Qayyûm", "L'Immuable, Subsistant par Lui-même", "The Self-Subsisting", "القائم بنفسه، المقيم لغيره", [2, 255], "القيوم", "يَا قَيُّومُ"),
  N(64, "الْوَاجِدُ", "Al-Wâjid", "Celui qui ne manque de rien", "The Finder, the Self-Sufficient", "الغني الذي لا يفتقر إلى شيء ولا يعوزه شيء", null, undefined, "يَا وَاجِدُ"),
  N(65, "الْمَاجِدُ", "Al-Mâjid", "Le Noble, l'Illustre", "The Noble", "الكامل في الشرف والسؤدد", [85, 15], "المجيد", "يَا مَاجِدُ"),
  N(66, "الْوَاحِدُ", "Al-Wâḥid", "L'Unique", "The One", "المنفرد بالألوهية والربوبية والكمال", [13, 16], "الوحد", "يَا وَاحِدُ"),
  N(67, "الْأَحَدُ", "Al-Aḥad", "L'Un, l'Indivisible", "The Unique", "الأحد الذي لا شريك له ولا نظير", [112, 1], "احد", "يَا أَحَدُ"),
  N(68, "الصَّمَدُ", "Aṣ-Ṣamad", "L'Absolu, Celui qu'on implore", "The Eternal Refuge", "السيد الذي تصمد إليه الخلائق في حوائجها", [112, 2], "الصمد", "يَا صَمَدُ"),
  N(69, "الْقَادِرُ", "Al-Qâdir", "Le Capable", "The All-Capable", "القادر على كل شيء لا يعجزه شيء", [6, 65], "القدر", "يَا قَادِرُ"),
  N(70, "الْمُقْتَدِرُ", "Al-Muqtadir", "Le Tout-Puissant", "The All-Powerful", "التام القدرة الذي لا يمتنع عليه شيء", [54, 55], "مقتدر", "يَا مُقْتَدِرُ"),
  N(71, "الْمُقَدِّمُ", "Al-Muqaddim", "Celui qui fait avancer", "The Expediter", "الذي يقدّم من يشاء بحكمته", [50, 28], "قدمت", "يَا مُقَدِّمُ يَا مُؤَخِّرُ"),
  N(72, "الْمُؤَخِّرُ", "Al-Mu'akhkhir", "Celui qui fait reculer", "The Delayer", "الذي يؤخّر ما يشاء لحكمة", [11, 104], "نؤخره", "يَا مُؤَخِّرُ"),
  N(73, "الْأَوَّلُ", "Al-Awwal", "Le Premier", "The First", "الذي ليس قبله شيء", [57, 3], "الاول", "يَا أَوَّلُ"),
  N(74, "الْآخِرُ", "Al-Âkhir", "Le Dernier", "The Last", "الذي ليس بعده شيء", [57, 3], "والاخر", "يَا آخِرُ"),
  N(75, "الظَّاهِرُ", "Aẓ-Ẓâhir", "L'Apparent", "The Manifest", "الذي ليس فوقه شيء، الظاهر بآياته", [57, 3], "والظهر", "يَا ظَاهِرُ"),
  N(76, "الْبَاطِنُ", "Al-Bâṭin", "Le Caché", "The Hidden", "الذي ليس دونه شيء، العالم بالخفايا", [57, 3], "والبطن", "يَا بَاطِنُ"),
  N(77, "الْوَالِي", "Al-Wâlî", "Le Maître qui gouverne", "The Governor", "المالك للأشياء المتولّي تدبيرها", [13, 11], "وال", "يَا وَالِي"),
  N(78, "الْمُتَعَالِي", "Al-Muta'âlî", "Le Très-Élevé", "The Most Exalted", "المتعالي عن كل نقص وعن شبه المخلوقين", [13, 9], "المتعال", "يَا مُتَعَالِي"),
  N(79, "الْبَرُّ", "Al-Barr", "Le Bienfaisant", "The Source of Goodness", "كثير البرّ والإحسان، اللطيف بعباده", [52, 28], "البر", "يَا بَرُّ"),
  N(80, "التَّوَّابُ", "At-Tawwâb", "Celui qui accueille le repentir", "The Accepter of Repentance", "الذي يوفّق للتوبة ويقبلها مرة بعد مرة", [2, 37], "التواب", "يَا تَوَّابُ"),
  N(81, "الْمُنْتَقِمُ", "Al-Muntaqim", "Celui qui punit les criminels", "The Avenger", "الذي ينتقم من المجرمين بعد الإمهال", [32, 22], "منتقمون", "يَا عَفُوُّ يَا مُنْتَقِمُ"),
  N(82, "الْعَفُوُّ", "Al-'Afuww", "L'Indulgent, Celui qui efface", "The Pardoner", "الذي يمحو السيئات ويتجاوز عنها", [4, 43], "عفوا", "يَا عَفُوُّ"),
  N(83, "الرَّءُوفُ", "Ar-Ra'ûf", "Le Très Doux", "The Most Kind", "شديد الرحمة، رأفته أرقّ الرحمة", [2, 143], "لرءوف", "يَا رَءُوفُ"),
  N(84, "مَالِكُ الْمُلْكِ", "Mâlik al-Mulk", "Le Maître de la Royauté", "Owner of All Sovereignty", "الذي يملك الملك كله، يؤتيه من يشاء", [3, 26], "ملك الملك", "يَا مَالِكَ الْمُلْكِ"),
  N(85, "ذُو الْجَلَالِ وَالْإِكْرَامِ", "Dhul-Jalâli wal-Ikrâm", "Le Détenteur de la Majesté et de la Générosité", "Lord of Majesty and Generosity", "المستحق أن يُجَلّ ويُكرَم، صاحب العظمة والإحسان", [55, 78], "والاكرام", "يَا ذَا الْجَلَالِ وَالْإِكْرَامِ"),
  N(86, "الْمُقْسِطُ", "Al-Muqsiṭ", "L'Équitable", "The Equitable", "العادل في حكمه، ينصف المظلوم من الظالم", [3, 18], "بالقسط", "يَا مُقْسِطُ"),
  N(87, "الْجَامِعُ", "Al-Jâmi'", "Celui qui rassemble", "The Gatherer", "الذي يجمع الخلائق ليوم لا ريب فيه", [3, 9], "جامع", "يَا جَامِعُ"),
  N(88, "الْغَنِيُّ", "Al-Ghaniyy", "Le Riche, l'Autosuffisant", "The Self-Sufficient", "الذي لا يحتاج إلى أحد وكل أحد محتاج إليه", [35, 15], "الغني", "يَا غَنِيُّ"),
  N(89, "الْمُغْنِي", "Al-Mughnî", "Celui qui enrichit", "The Enricher", "الذي يغني من يشاء من عباده من فضله", [9, 28], "يغنيكم", "يَا مُغْنِي"),
  N(90, "الْمَانِعُ", "Al-Mâni'", "Celui qui protège et retient", "The Preventer", "الذي يمنع ما يشاء بحكمته ويحمي أولياءه", null, undefined, "يَا مُعْطِي يَا مَانِعُ"),
  N(91, "الضَّارُّ", "Aḍ-Ḍârr", "Celui qui peut nuire", "The Distresser", "الذي يقدّر الضرّ بحكمته، ولا يكون شيء إلا بإذنه", [48, 11], "ضرا", "يَا ضَارُّ يَا نَافِعُ"),
  N(92, "النَّافِعُ", "An-Nâfi'", "Celui qui accorde le bien", "The Benefactor", "الذي يوصل النفع إلى من يشاء", [48, 11], "نفعا", "يَا نَافِعُ"),
  N(93, "النُّورُ", "An-Nûr", "La Lumière", "The Light", "نور السماوات والأرض، الهادي بنوره", [24, 35], "نور", "يَا نُورُ"),
  N(94, "الْهَادِي", "Al-Hâdî", "Le Guide", "The Guide", "الذي يهدي القلوب إلى الحق", [25, 31], "هاديا", "يَا هَادِي"),
  N(95, "الْبَدِيعُ", "Al-Badî'", "Le Créateur sans modèle", "The Incomparable Originator", "الذي أبدع الخلق على غير مثال سابق", [2, 117], "بديع", "يَا بَدِيعُ"),
  N(96, "الْبَاقِي", "Al-Bâqî", "L'Éternel", "The Everlasting", "الدائم الذي لا يفنى", [55, 27], "ويبقى", "يَا بَاقِي"),
  N(97, "الْوَارِثُ", "Al-Wârith", "L'Héritier", "The Inheritor", "الباقي بعد فناء الخلق، إليه يرجع كل شيء", [15, 23], "الورثون", "يَا وَارِثُ"),
  N(98, "الرَّشِيدُ", "Ar-Rashîd", "Le Guide vers la droiture", "The Guide to the Right Path", "الذي يرشد الخلق ويدبّر أمورهم بحكمة", null, undefined, "يَا رَشِيدُ"),
  N(99, "الصَّبُورُ", "Aṣ-Ṣabûr", "Le Patient", "The Most Patient", "الذي لا يعجّل بالعقوبة على العصاة", null, undefined, "يَا صَبُورُ"),
];

/** Smiya dyal n-nhar (kat-tbeddel kol nhar) */
export const nameOfDay = (d = new Date()) => ASMA[Math.floor(d.getTime() / 86_400_000 - d.getTimezoneOffset() / 1440) % 99];

/** Arabic bla tashkil (ba7t) */
export const stripTashkil = (x: string) => x.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[\u0671\u0623\u0625\u0622]/g, "\u0627");
