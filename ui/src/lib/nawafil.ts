// N-nawafil: chno kayn, imta, kifach, w l-fadl dyal kol wa7da (b l-masdar).
// Ar9am l-a7adith = tarqim dyal sunnah.com. Li fih khilaf bin l-madahib, mktoub f n-nass.
import type { L3 } from "./adhkar";

/* ---------------- Masadir: "muslim 728, tirmidhi 415" -> "Muslim 728, Tirmidhi 415" / "مسلم 728، الترمذي 415" ---------------- */
const BOOKS: Record<string, [string, string]> = {
  bukhari: ["Bukhari", "البخاري"], muslim: ["Muslim", "مسلم"], abudawud: ["Abu Dawud", "أبو داود"], tirmidhi: ["Tirmidhi", "الترمذي"],
  nasai: ["an-Nasa'i", "النسائي"], ibnmajah: ["Ibn Majah", "ابن ماجه"], muwatta: ["Muwatta Malik", "موطأ مالك"], quran: ["Coran", "القرآن"], khalil: ["Mukhtasar Khalil", "مختصر خليل"],
};
export const srcOf = (codes: string, lang: string) => codes.split(", ").map((c) => {
  const [book, ...rest] = c.split(" ");
  const name = BOOKS[book]?.[lang === "ar" ? 1 : 0] ?? book;
  return [book === "quran" && lang === "en" ? "Quran" : name, ...rest].join(" ");
}).join(lang === "ar" ? "، " : ", ");

/* ---------------- L-jarda: nawafil li ma dakhlinch f 12 rak3a. Kol we7da b n-nebta dyalha (w l-masdar dyal t-tachbih ila kan) ---------------- */
export type PlantId = "duha" | "asr" | "witr" | "qiyam" | "wudu" | "masjid" | "sadaqa" | "quran";
export const PLANTS: { id: PlantId; name: L3; line: L3; src?: string }[] = [
  { id: "duha", name: { fr: "Duha", en: "Duha", ar: "الضحى" }, line: { fr: "Un tournesol : le Duha se prie quand le soleil a monté.", en: "A sunflower: Duha is prayed once the sun has risen high.", ar: "عباد الشمس: تُصلّى الضحى إذا ارتفعت الشمس." } },
  { id: "asr", name: { fr: "Avant le Asr", en: "Before Asr", ar: "قبل العصر" }, line: { fr: "Un olivier, « un arbre béni ».", en: "An olive tree, “a blessed tree”.", ar: "زيتونة: ﴿شَجَرَةٍ مُّبَارَكَةٍ زَيْتُونَةٍ﴾." }, src: "quran 24:35" },
  { id: "witr", name: { fr: "Chaf' et witr", en: "Shaf' and witr", ar: "الشفع والوتر" }, line: { fr: "Un cyprès, un seul tronc droit : « Allah est Unique et Il aime l'impair ».", en: "A cypress, one straight trunk: “Allah is One and He loves what is odd”.", ar: "سروة بجذع واحد مستقيم: «إن الله وتر يحب الوتر»." }, src: "muslim 2677" },
  { id: "qiyam", name: { fr: "Prière de nuit", en: "Night prayer", ar: "قيام الليل" }, line: { fr: "Un galant de nuit : ses fleurs ne s'ouvrent que la nuit.", en: "Night jasmine: its flowers only open at night.", ar: "مسك الليل: أزهاره لا تتفتح إلا ليلًا." } },
  { id: "wudu", name: { fr: "Après le wudu", en: "After wudu", ar: "بعد الوضوء" }, line: { fr: "Un nénuphar, pour l'eau des ablutions qui emporte les fautes.", en: "A water lily, for the water of ablution that carries sins away.", ar: "نيلوفر: ماء الوضوء تخرج معه الخطايا." }, src: "muslim 245" },
  { id: "masjid", name: { fr: "À la mosquée", en: "At the mosque", ar: "تحية المسجد" }, line: { fr: "Un palmier : « ses feuilles ne tombent pas, il ressemble au musulman ».", en: "A palm: “its leaves do not fall, and it is like the Muslim”.", ar: "نخلة: «شجرة لا يسقط ورقها، وإنها مثل المسلم»." }, src: "bukhari 61" },
  { id: "sadaqa", name: { fr: "Une aumône", en: "A charity", ar: "صدقة" }, line: { fr: "Sept épis : ce qu'on dépense est « comme un grain qui fait pousser sept épis ».", en: "Seven ears: what is spent is “like a grain that grows seven ears”.", ar: "سبع سنابل: ﴿كَمَثَلِ حَبَّةٍ أَنبَتَتْ سَبْعَ سَنَابِلَ﴾." }, src: "quran 2:261" },
  { id: "quran", name: { fr: "Du Coran", en: "Some Quran", ar: "وِرد القرآن" }, line: { fr: "Un cédrat : celui qui lit le Coran lui ressemble, « son goût est bon et son parfum est bon ».", en: "A citron: one who reads the Quran is like it, “its taste is good and its scent is good”.", ar: "أترجّة: قارئ القرآن مثلها، «طعمها طيب وريحها طيب»." }, src: "bukhari 5020" },
];

/** Smiyat dyal l-6 "blouk" dyal d-dar (kol wa7ed = 2 rak3at) */
export const BAY_NAMES: Record<string, L3> = {
  fajr: { fr: "Avant le Fajr", en: "Before Fajr", ar: "قبل الفجر" },
  dhuhr1: { fr: "Avant le Dhuhr", en: "Before Dhuhr", ar: "قبل الظهر" },
  dhuhr2: { fr: "Avant le Dhuhr", en: "Before Dhuhr", ar: "قبل الظهر" },
  dhuhr3: { fr: "Après le Dhuhr", en: "After Dhuhr", ar: "بعد الظهر" },
  maghrib: { fr: "Après le Maghrib", en: "After Maghrib", ar: "بعد المغرب" },
  isha: { fr: "Après le Isha", en: "After Isha", ar: "بعد العشاء" },
};

/* ---------------- L-fihris ---------------- */
export type NafilaGroup = "daily" | "occasion" | "year";
export interface Nafila {
  id: string; group: NafilaGroup; name: L3; rakat: L3; when: L3; how: L3;
  /** L-fadl: nass b l-3arbiya + l-ma3na */
  ar: string; virtue: { fr: string; en: string }; src: string; tip: L3;
}

export const NAWAFIL: Nafila[] = [
  {
    id: "rawatib", group: "daily",
    name: { fr: "Les douze rak'at du jour", en: "The twelve daily rak'at", ar: "السنن الرواتب" },
    rakat: { fr: "12 rak'at", en: "12 rak'at", ar: "12 ركعة" },
    when: { fr: "Deux avant le Fajr, quatre avant le Dhuhr et deux après, deux après le Maghrib, deux après le Isha.", en: "Two before Fajr, four before Dhuhr and two after, two after Maghrib, two after Isha.", ar: "ركعتان قبل الفجر، وأربع قبل الظهر واثنتان بعدها، وركعتان بعد المغرب، وركعتان بعد العشاء." },
    how: { fr: "Deux par deux, avec un salam après chaque paire. L'école malikite recommande ces prières sans imposer de nombre fixe.", en: "Two by two, with a salam after each pair. The Maliki school recommends these prayers without fixing a number.", ar: "مثنى مثنى، بتسليمة بعد كل ركعتين. والمالكية يندبون هذه النوافل بلا عدد محدود." },
    ar: "مَنْ صَلَّى اثْنَتَيْ عَشْرَةَ رَكْعَةً فِي يَوْمٍ وَلَيْلَةٍ بُنِيَ لَهُ بِهِنَّ بَيْتٌ فِي الْجَنَّةِ",
    virtue: { fr: "« Quiconque prie douze rak'at en un jour et une nuit, une maison lui est bâtie grâce à elles au Paradis. »", en: "“Whoever prays twelve rak'at in a day and night, a house is built for him in Paradise because of them.”" },
    src: "muslim 728, tirmidhi 415",
    tip: { fr: "Commencez par une seule paire et gardez-la un mois. Ajoutez la suivante quand la première ne vous coûte plus.", en: "Start with a single pair and keep it for a month. Add the next once the first no longer costs you effort.", ar: "ابدأ بركعتين فقط وداوم عليهما شهرًا، ثم زد عليهما حين تصيران عادة." },
  },
  {
    id: "fajr", group: "daily",
    name: { fr: "La sunna du Fajr", en: "The sunna of Fajr", ar: "رغيبة الفجر" },
    rakat: { fr: "2 rak'at", en: "2 rak'at", ar: "ركعتان" },
    when: { fr: "Entre l'adhan du Fajr et la prière obligatoire.", en: "Between the adhan of Fajr and the obligatory prayer.", ar: "بين أذان الفجر وصلاة الصبح." },
    how: { fr: "Courtes : Al-Kafirun puis Al-Ikhlas après la Fatiha (Muslim 726). Les malikites se contentent souvent de la Fatiha.", en: "Short: al-Kafirun then al-Ikhlas after the Fatiha (Muslim 726). Malikis often recite the Fatiha alone.", ar: "خفيفتان: الكافرون ثم الإخلاص بعد الفاتحة (مسلم 726)، والمشهور عند المالكية الاقتصار على الفاتحة." },
    ar: "رَكْعَتَا الْفَجْرِ خَيْرٌ مِنَ الدُّنْيَا وَمَا فِيهَا",
    virtue: { fr: "« Les deux rak'at du Fajr valent mieux que ce bas monde et tout ce qu'il contient. »", en: "“The two rak'at of Fajr are better than this world and all it contains.”" },
    src: "muslim 725",
    tip: { fr: "C'est la nafila que le Prophète ﷺ gardait le plus fidèlement (Muslim 724). S'il faut n'en choisir qu'une, c'est celle-ci.", en: "It is the nafila the Prophet ﷺ kept most faithfully (Muslim 724). If you choose only one, choose this.", ar: "لم يكن النبي ﷺ على شيء من النوافل أشد تعاهدًا منه على ركعتي الفجر (مسلم 724)، فإن اخترت واحدة فاخترها." },
  },
  {
    id: "asr", group: "daily",
    name: { fr: "Quatre avant le Asr", en: "Four before Asr", ar: "أربع قبل العصر" },
    rakat: { fr: "2 ou 4 rak'at", en: "2 or 4 rak'at", ar: "ركعتان أو أربع" },
    when: { fr: "Après l'adhan du Asr, avant la prière obligatoire. Rien après elle jusqu'au Maghrib.", en: "After the adhan of Asr, before the obligatory prayer. Nothing after it until Maghrib.", ar: "بعد أذان العصر وقبل الفريضة، ولا نافلة بعدها حتى المغرب." },
    how: { fr: "Deux par deux.", en: "Two by two.", ar: "مثنى مثنى." },
    ar: "رَحِمَ اللَّهُ امْرَأً صَلَّى قَبْلَ الْعَصْرِ أَرْبَعًا",
    virtue: { fr: "« Qu'Allah fasse miséricorde à celui qui prie quatre rak'at avant le Asr. »", en: "“May Allah have mercy on one who prays four rak'at before Asr.”" },
    src: "tirmidhi 430, abudawud 1271",
    tip: { fr: "Venez au Asr dix minutes plus tôt : ces rak'at coupent la journée et préparent le cœur.", en: "Come to Asr ten minutes early: these rak'at pause the day and settle the heart.", ar: "تقدّم على العصر بعشر دقائق، فهذه الركعات تقطع شغل النهار وتهيئ القلب." },
  },
  {
    id: "duha", group: "daily",
    name: { fr: "La prière du Duha", en: "The Duha prayer", ar: "صلاة الضحى" },
    rakat: { fr: "2 à 8 rak'at", en: "2 to 8 rak'at", ar: "من ركعتين إلى ثمان" },
    when: { fr: "D'un quart d'heure après le lever du soleil jusqu'à peu avant le Dhuhr. Le meilleur moment : quand il commence à faire chaud (Muslim 748).", en: "From a quarter of an hour after sunrise until shortly before Dhuhr. The best time is when the heat begins (Muslim 748).", ar: "من بعد شروق الشمس بربع ساعة إلى قبيل الظهر، وأفضلها حين ترمض الفصال (مسلم 748)." },
    how: { fr: "Deux par deux. Le Prophète ﷺ en pria huit le jour de la conquête de La Mecque (Bukhari 1176).", en: "Two by two. The Prophet ﷺ prayed eight on the day Makkah was opened (Bukhari 1176).", ar: "مثنى مثنى، وصلاها النبي ﷺ ثماني ركعات يوم فتح مكة (البخاري 1176)." },
    ar: "يُصْبِحُ عَلَى كُلِّ سُلَامَى مِنْ أَحَدِكُمْ صَدَقَةٌ… وَيُجْزِئُ مِنْ ذَلِكَ رَكْعَتَانِ يَرْكَعُهُمَا مِنَ الضُّحَى",
    virtue: { fr: "« Chaque matin, une aumône est due pour chaque articulation de l'un de vous… et deux rak'at du Duha en tiennent lieu. »", en: "“Each morning a charity is due for every joint of each of you… and two rak'at of Duha suffice for that.”" },
    src: "muslim 720",
    tip: { fr: "La pause du matin suffit : quatre minutes entre deux cours ou deux réunions.", en: "Your morning break is enough: four minutes between two classes or meetings.", ar: "تكفيك استراحة الصباح: أربع دقائق بين درسين أو اجتماعين." },
  },
  {
    id: "witr", group: "daily",
    name: { fr: "Le chaf' et le witr", en: "Shaf' and witr", ar: "الشفع والوتر" },
    rakat: { fr: "2 + 1 rak'at", en: "2 + 1 rak'at", ar: "ركعتان ثم ركعة" },
    when: { fr: "Après le Isha et jusqu'au Fajr. Au début de la nuit si vous craignez de ne pas vous réveiller, à la fin sinon (Muslim 755).", en: "After Isha and until Fajr. Early in the night if you fear not waking, at its end otherwise (Muslim 755).", ar: "بعد العشاء إلى الفجر: أول الليل لمن خاف ألا يقوم، وآخره لمن طمع أن يقوم (مسلم 755)." },
    how: { fr: "Al-A'la, puis Al-Kafirun, puis Al-Ikhlas dans la rak'a seule (Abu Dawud 1423). Les malikites y ajoutent Al-Falaq et An-Nas.", en: "Al-A'la, then al-Kafirun, then al-Ikhlas in the single rak'a (Abu Dawud 1423). Malikis add al-Falaq and an-Nas.", ar: "الأعلى ثم الكافرون، ثم الإخلاص في ركعة الوتر (أبو داود 1423)، ويزيد المالكية المعوذتين." },
    ar: "إِنَّ اللَّهَ وِتْرٌ يُحِبُّ الْوِتْرَ",
    virtue: { fr: "« Allah est Unique et Il aime l'impair. »", en: "“Allah is One and He loves what is odd.”" },
    src: "bukhari 6410, muslim 2677",
    tip: { fr: "Faites-en votre dernière prière de la nuit (Bukhari 998). Un witr avant de dormir vaut mieux qu'un réveil manqué.", en: "Make it your last prayer of the night (Bukhari 998). A witr before sleeping is better than a missed alarm.", ar: "اجعله آخر صلاتك بالليل (البخاري 998)، ووترٌ قبل النوم خير من منبّه لم توقظك." },
  },
  {
    id: "qiyam", group: "daily",
    name: { fr: "La prière de nuit", en: "The night prayer", ar: "قيام الليل" },
    rakat: { fr: "2 rak'at ou plus", en: "2 rak'at or more", ar: "ركعتان فأكثر" },
    when: { fr: "Entre le Isha et le Fajr ; le dernier tiers est le meilleur (Bukhari 1145).", en: "Between Isha and Fajr; the last third is best (Bukhari 1145).", ar: "بين العشاء والفجر، والثلث الأخير أفضل (البخاري 1145)." },
    how: { fr: "Ouvrez par deux rak'at légères (Muslim 768), continuez deux par deux, terminez par le witr (Bukhari 990).", en: "Open with two light rak'at (Muslim 768), go on two by two, close with witr (Bukhari 990).", ar: "افتتح بركعتين خفيفتين (مسلم 768)، ثم مثنى مثنى، واختم بالوتر (البخاري 990)." },
    ar: "أَفْضَلُ الصَّلَاةِ بَعْدَ الْفَرِيضَةِ صَلَاةُ اللَّيْلِ",
    virtue: { fr: "« La meilleure prière après la prière obligatoire est celle de la nuit. »", en: "“The best prayer after the obligatory one is the prayer of the night.”" },
    src: "muslim 1163",
    tip: { fr: "Vous l'avez manquée ? Rattrapez-la entre le Fajr et le Dhuhr : elle vous est comptée comme si vous l'aviez lue la nuit (Muslim 747).", en: "Missed it? Make it up between Fajr and Dhuhr: it is written for you as if read at night (Muslim 747).", ar: "إن فاتك فاقضه بين الفجر والظهر، يُكتب لك كأنما قرأته من الليل (مسلم 747)." },
  },
  {
    id: "wudu", group: "daily",
    name: { fr: "Deux rak'at après le wudu", en: "Two rak'at after wudu", ar: "سنة الوضوء" },
    rakat: { fr: "2 rak'at", en: "2 rak'at", ar: "ركعتان" },
    when: { fr: "Juste après les ablutions, de jour comme de nuit.", en: "Right after ablution, by day or by night.", ar: "عقب الوضوء، ليلًا أو نهارًا." },
    how: { fr: "Sans laisser son esprit partir ailleurs : c'est la condition donnée dans le hadith de Uthman (Bukhari 159).", en: "Without letting the mind drift: that is the condition in Uthman's hadith (Bukhari 159).", ar: "لا تحدّث فيهما نفسك، كما في حديث عثمان (البخاري 159)." },
    ar: "مَا مِنْ مُسْلِمٍ يَتَوَضَّأُ فَيُحْسِنُ وُضُوءَهُ، ثُمَّ يَقُومُ فَيُصَلِّي رَكْعَتَيْنِ، مُقْبِلٌ عَلَيْهِمَا بِقَلْبِهِ وَوَجْهِهِ، إِلَّا وَجَبَتْ لَهُ الْجَنَّةُ",
    virtue: { fr: "« Aucun musulman ne fait bien ses ablutions puis prie deux rak'at, le cœur et le visage tournés vers elles, sans que le Paradis lui soit assuré. »", en: "“No Muslim performs wudu well then prays two rak'at with heart and face intent on them, except that Paradise is assured for him.”" },
    src: "muslim 234",
    tip: { fr: "C'était l'habitude de Bilal, de jour comme de nuit (Bukhari 1149).", en: "This was Bilal's habit, by day and by night (Bukhari 1149).", ar: "كانت هذه عادة بلال رضي الله عنه في ليل أو نهار (البخاري 1149)." },
  },
  {
    id: "masjid", group: "daily",
    name: { fr: "Saluer la mosquée", en: "Greeting the mosque", ar: "تحية المسجد" },
    rakat: { fr: "2 rak'at", en: "2 rak'at", ar: "ركعتان" },
    when: { fr: "En entrant, avant de s'asseoir.", en: "On entering, before sitting down.", ar: "عند الدخول قبل الجلوس." },
    how: { fr: "Une autre prière faite en entrant (sunna ou obligatoire) en tient lieu.", en: "Any other prayer made on entering (sunna or obligatory) takes its place.", ar: "وتُجزئ عنها أي صلاة تصليها عند الدخول، سنة كانت أو فرضًا." },
    ar: "إِذَا دَخَلَ أَحَدُكُمُ الْمَسْجِدَ فَلْيَرْكَعْ رَكْعَتَيْنِ قَبْلَ أَنْ يَجْلِسَ",
    virtue: { fr: "« Quand l'un de vous entre dans la mosquée, qu'il prie deux rak'at avant de s'asseoir. »", en: "“When one of you enters the mosque, let him pray two rak'at before sitting.”" },
    src: "bukhari 444, muslim 714",
    tip: { fr: "Entrez du pied droit avec l'invocation « Ô Allah, ouvre-moi les portes de Ta miséricorde » (Muslim 713).", en: "Enter with the right foot and the dua “O Allah, open for me the doors of Your mercy” (Muslim 713).", ar: "ادخل باليمنى وقل: «اللهم افتح لي أبواب رحمتك» (مسلم 713)." },
  },
  {
    id: "jumua", group: "occasion",
    name: { fr: "Après le Jumu'a", en: "After Jumu'a", ar: "بعد صلاة الجمعة" },
    rakat: { fr: "4 rak'at, ou 2 chez soi", en: "4 rak'at, or 2 at home", ar: "أربع، أو ركعتان في البيت" },
    when: { fr: "Le vendredi, après la prière.", en: "On Friday, after the prayer.", ar: "يوم الجمعة بعد الصلاة." },
    how: { fr: "Quatre selon la parole du Prophète ﷺ, deux chez lui selon sa pratique (Bukhari 937).", en: "Four according to his word ﷺ, two at home according to his practice (Bukhari 937).", ar: "أربع لقوله ﷺ، وركعتان في بيته لفعله (البخاري 937)." },
    ar: "إِذَا صَلَّى أَحَدُكُمُ الْجُمُعَةَ فَلْيُصَلِّ بَعْدَهَا أَرْبَعًا",
    virtue: { fr: "« Quand l'un de vous a prié le Jumu'a, qu'il prie quatre rak'at après. »", en: "“When one of you has prayed Jumu'a, let him pray four after it.”" },
    src: "muslim 881",
    tip: { fr: "Levez-vous, changez de place ou parlez avant de les faire, pour bien les séparer de l'obligatoire (Muslim 883).", en: "Move or speak before praying them, to keep them apart from the obligatory prayer (Muslim 883).", ar: "افصل بينها وبين الفريضة بكلام أو انتقال (مسلم 883)." },
  },
  {
    id: "istikhara", group: "occasion",
    name: { fr: "L'istikhara", en: "Istikhara", ar: "صلاة الاستخارة" },
    rakat: { fr: "2 rak'at", en: "2 rak'at", ar: "ركعتان" },
    when: { fr: "Avant une décision, à un moment où la prière est permise.", en: "Before a decision, at a time when prayer is allowed.", ar: "قبل الإقدام على أمر، في غير أوقات النهي." },
    how: { fr: "Deux rak'at non obligatoires, puis l'invocation de l'istikhara en nommant l'affaire.", en: "Two non-obligatory rak'at, then the istikhara dua, naming the matter.", ar: "ركعتان من غير الفريضة، ثم دعاء الاستخارة مع تسمية الحاجة." },
    ar: "إِذَا هَمَّ أَحَدُكُمْ بِالْأَمْرِ فَلْيَرْكَعْ رَكْعَتَيْنِ مِنْ غَيْرِ الْفَرِيضَةِ",
    virtue: { fr: "« Quand l'un de vous envisage une chose, qu'il prie deux rak'at en dehors de l'obligatoire… »", en: "“When one of you intends a matter, let him pray two rak'at other than the obligatory…”" },
    src: "bukhari 1166, bukhari 6382",
    tip: { fr: "Aucun rêve n'est à attendre. Priez, demandez conseil, puis avancez : ce qui se facilite est votre réponse.", en: "No dream is required. Pray, ask advice, then go ahead: what becomes easy is your answer.", ar: "لا يُشترط أن ترى رؤيا. صلِّ واستشر ثم امضِ، فما تيسّر فهو الخيرة." },
  },
  {
    id: "tawba", group: "occasion",
    name: { fr: "La prière du repentir", en: "The prayer of repentance", ar: "صلاة التوبة" },
    rakat: { fr: "2 rak'at", en: "2 rak'at", ar: "ركعتان" },
    when: { fr: "Dès qu'on regrette une faute.", en: "As soon as one regrets a sin.", ar: "متى ندمت على ذنب." },
    how: { fr: "Un wudu soigné, deux rak'at, puis demander pardon à Allah.", en: "A careful wudu, two rak'at, then ask Allah's forgiveness.", ar: "تُحسن الوضوء، وتصلي ركعتين، ثم تستغفر الله." },
    ar: "مَا مِنْ رَجُلٍ يُذْنِبُ ذَنْبًا، ثُمَّ يَقُومُ فَيَتَطَهَّرُ، ثُمَّ يُصَلِّي، ثُمَّ يَسْتَغْفِرُ اللَّهَ، إِلَّا غَفَرَ اللَّهُ لَهُ",
    virtue: { fr: "« Nul ne commet un péché, puis se purifie, prie et demande pardon à Allah, sans qu'Allah lui pardonne. »", en: "“No one commits a sin, then purifies himself, prays and asks Allah's forgiveness, except that Allah forgives him.”" },
    src: "tirmidhi 406, abudawud 1521",
    tip: { fr: "N'attendez pas d'être « prêt » : le repentir commence par le regret et par la décision d'arrêter.", en: "Do not wait to feel ready: repentance begins with regret and the decision to stop.", ar: "لا تنتظر أن تكون مستعدًا، فالتوبة تبدأ بالندم والعزم على الترك." },
  },
  {
    id: "safar", group: "occasion",
    name: { fr: "Au retour de voyage", en: "Returning from travel", ar: "القدوم من السفر" },
    rakat: { fr: "2 rak'at", en: "2 rak'at", ar: "ركعتان" },
    when: { fr: "En arrivant, à la mosquée avant de rentrer chez soi.", en: "On arrival, at the mosque before going home.", ar: "عند الوصول، في المسجد قبل دخول البيت." },
    how: { fr: "Deux rak'at ordinaires.", en: "Two ordinary rak'at.", ar: "ركعتان عاديتان." },
    ar: "كَانَ إِذَا قَدِمَ مِنْ سَفَرٍ ضُحًى دَخَلَ الْمَسْجِدَ فَصَلَّى رَكْعَتَيْنِ قَبْلَ أَنْ يَجْلِسَ",
    virtue: { fr: "Quand il revenait d'un voyage dans la matinée, il entrait à la mosquée et priait deux rak'at avant de s'asseoir.", en: "When he returned from a journey in the forenoon, he entered the mosque and prayed two rak'at before sitting." },
    src: "bukhari 3088, muslim 716",
    tip: { fr: "Une sunna oubliée, facile à faire revivre.", en: "A forgotten sunna that is easy to revive.", ar: "سنة مهجورة يسهل إحياؤها." },
  },
  {
    id: "kusuf", group: "occasion",
    name: { fr: "Les éclipses", en: "Eclipses", ar: "صلاة الكسوف" },
    rakat: { fr: "2 rak'at longues", en: "2 long rak'at", ar: "ركعتان طويلتان" },
    when: { fr: "Du début de l'éclipse jusqu'à sa fin.", en: "From the start of the eclipse until it clears.", ar: "من ابتداء الكسوف إلى انجلائه." },
    how: { fr: "Dans chaque rak'a : deux récitations et deux inclinaisons (Bukhari 1044).", en: "In each rak'a: two recitations and two bowings (Bukhari 1044).", ar: "في كل ركعة قراءتان وركوعان (البخاري 1044)." },
    ar: "إِنَّ الشَّمْسَ وَالْقَمَرَ آيَتَانِ مِنْ آيَاتِ اللَّهِ، لَا يَنْخَسِفَانِ لِمَوْتِ أَحَدٍ وَلَا لِحَيَاتِهِ",
    virtue: { fr: "« Le soleil et la lune sont deux signes d'Allah : ils ne s'éclipsent ni pour la mort ni pour la vie de personne. »", en: "“The sun and the moon are two signs of Allah; they are not eclipsed for anyone's death or life.”" },
    src: "bukhari 1044, muslim 901",
    tip: { fr: "Accompagnez-la d'invocations et d'une aumône, comme le demande le même hadith.", en: "Join to it supplication and charity, as the same hadith asks.", ar: "اقرنها بالدعاء والصدقة كما في الحديث نفسه." },
  },
  {
    id: "istisqa", group: "occasion",
    name: { fr: "La prière pour la pluie", en: "The prayer for rain", ar: "صلاة الاستسقاء" },
    rakat: { fr: "2 rak'at", en: "2 rak'at", ar: "ركعتان" },
    when: { fr: "En temps de sécheresse, à l'appel des imams.", en: "In drought, when the imams call for it.", ar: "عند الجدب، حين يُنادى لها." },
    how: { fr: "En groupe, récitation à voix haute, avec beaucoup d'invocations et de demandes de pardon.", en: "In congregation, recited aloud, with much supplication and seeking of forgiveness.", ar: "جماعةً، جهرًا بالقراءة، مع الإكثار من الدعاء والاستغفار." },
    ar: "خَرَجَ النَّبِيُّ ﷺ يَسْتَسْقِي، فَتَوَجَّهَ إِلَى الْقِبْلَةِ يَدْعُو، وَحَوَّلَ رِدَاءَهُ، ثُمَّ صَلَّى رَكْعَتَيْنِ جَهَرَ فِيهِمَا بِالْقِرَاءَةِ",
    virtue: { fr: "Le Prophète ﷺ sortit demander la pluie : il fit face à la qibla en invoquant, retourna son manteau, puis pria deux rak'at à voix haute.", en: "The Prophet ﷺ went out to ask for rain: he faced the qibla in supplication, turned his cloak, then prayed two rak'at aloud." },
    src: "bukhari 1024, muslim 894",
    tip: { fr: "Venez humble et demandez pardon : « Implorez le pardon de votre Seigneur… Il vous enverra du ciel des pluies abondantes » (Coran 71:10-11).", en: "Come humbly and seek forgiveness: “Ask your Lord's forgiveness… He will send you abundant rain” (Quran 71:10-11).", ar: "احضر متواضعًا مستغفرًا: ﴿اسْتَغْفِرُوا رَبَّكُمْ… يُرْسِلِ السَّمَاءَ عَلَيْكُم مِّدْرَارًا﴾ (نوح 10-11)." },
  },
  {
    id: "tarawih", group: "year",
    name: { fr: "Les tarawih", en: "Tarawih", ar: "صلاة التراويح" },
    rakat: { fr: "Deux par deux, sans nombre fixe", en: "Two by two, no fixed number", ar: "مثنى مثنى، بلا عدد محدود" },
    when: { fr: "Les nuits de Ramadan, après le Isha.", en: "On the nights of Ramadan, after Isha.", ar: "ليالي رمضان بعد العشاء." },
    how: { fr: "En groupe à la mosquée ou chez soi. Rester jusqu'au départ de l'imam compte comme une nuit entière de prière (Tirmidhi 806).", en: "In congregation or at home. Staying until the imam leaves counts as a whole night of prayer (Tirmidhi 806).", ar: "جماعةً أو في البيت، ومن قام مع الإمام حتى ينصرف كُتب له قيام ليلة (الترمذي 806)." },
    ar: "مَنْ قَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ",
    virtue: { fr: "« Quiconque prie les nuits de Ramadan avec foi et espoir de récompense, ses péchés passés lui sont pardonnés. »", en: "“Whoever prays the nights of Ramadan with faith and hope of reward, his past sins are forgiven.”" },
    src: "bukhari 37, muslim 759",
    tip: { fr: "Choisissez un rythme que vous tiendrez les trente nuits, surtout les dix dernières.", en: "Choose a pace you can hold for all thirty nights, above all the last ten.", ar: "اختر قدرًا تطيقه الثلاثين ليلة، ولا سيما العشر الأواخر." },
  },
  {
    id: "eid", group: "year",
    name: { fr: "Les deux Aïd", en: "The two Eids", ar: "صلاة العيدين" },
    rakat: { fr: "2 rak'at", en: "2 rak'at", ar: "ركعتان" },
    when: { fr: "Le matin de l'Aïd, le soleil un peu levé.", en: "On Eid morning, once the sun has risen a little.", ar: "صباح العيد بعد ارتفاع الشمس." },
    how: { fr: "Des takbirs supplémentaires au début de chaque rak'a, puis le sermon après la prière.", en: "Extra takbirs open each rak'a, and the sermon comes after the prayer.", ar: "بتكبيرات زائدة في أول كل ركعة، والخطبة بعد الصلاة." },
    ar: "كَانَ يَخْرُجُ يَوْمَ الْفِطْرِ وَالْأَضْحَى إِلَى الْمُصَلَّى، فَأَوَّلُ شَيْءٍ يَبْدَأُ بِهِ الصَّلَاةُ",
    virtue: { fr: "Le jour du Fitr et de l'Adha, il sortait vers le lieu de prière, et la première chose qu'il faisait était la prière.", en: "On the days of Fitr and Adha he went out to the prayer ground, and the first thing he began with was the prayer." },
    src: "bukhari 956, muslim 889",
    tip: { fr: "Allez-y par un chemin, revenez par un autre (Bukhari 986).", en: "Go by one road and come back by another (Bukhari 986).", ar: "اذهب من طريق وارجع من آخر (البخاري 986)." },
  },
];
