// Qissas l-anbiya2: 25 nabi li dkerhom l-Qur2an, b tartib ta9ribi f z-zman.
// Kol nabi: l-qissa mkhtasra (fr / en / ar), l-ayat (nass mn lib/ayatText.ts) w l-3ibar.
import { L3 } from "./adhkar";

export interface Era { id: string; t: L3; hue: number }
export const ERAS: Era[] = [
  { id: "dawn", hue: 42, t: { fr: "L'aube de l'humanité", en: "The dawn of mankind", ar: "فجر البشرية" } },
  { id: "arabia", hue: 22, t: { fr: "Les peuples anciens d'Arabie", en: "The ancient peoples of Arabia", ar: "الأمم البائدة في جزيرة العرب" } },
  { id: "ibrahim", hue: 150, t: { fr: "La famille d'Ibrâhîm", en: "The family of Ibrahim", ar: "آل إبراهيم" } },
  { id: "trials", hue: 190, t: { fr: "Épreuves et patience", en: "Trials and patience", ar: "الابتلاء والصبر" } },
  { id: "musa", hue: 210, t: { fr: "Moïse et les enfants d'Israël", en: "Moses and the Children of Israel", ar: "موسى وبنو إسرائيل" } },
  { id: "kings", hue: 265, t: { fr: "Rois et prophètes", en: "Kings and prophets", ar: "الملوك الأنبياء" } },
  { id: "isa", hue: 320, t: { fr: "L'annonce du Messie", en: "The coming of the Messiah", ar: "بشارة المسيح" } },
  { id: "seal", hue: 48, t: { fr: "Le Sceau des prophètes", en: "The Seal of the Prophets", ar: "خاتم النبيين" } },
];

export interface AyaRef { ref: [number, number]; k: string }
export interface Prophet {
  id: string; era: string; ar: string; fr: string; en: string;
  title: L3; people: L3; surah?: number; ulul?: true;
  story: L3; lessons: L3[]; ayat: AyaRef[];
}

const A = (s: number, a: number, k: string): AyaRef => ({ ref: [s, a], k });

export const PROPHETS: Prophet[] = [
  {
    id: "adam", era: "dawn", ar: "آدَم", fr: "Âdam", en: "Adam",
    title: { fr: "Le père de l'humanité", en: "Father of mankind", ar: "أبو البشر" },
    people: { fr: "Sa descendance", en: "His descendants", ar: "ذريته" },
    story: {
      fr: "Allah créa Âdam de terre, lui insuffla de Son esprit et lui enseigna les noms de toutes choses. Les anges se prosternèrent devant lui, sauf Iblîs, rongé d'orgueil. Trompé par Satan, Âdam mangea de l'arbre interdit avec son épouse, puis se repentit sincèrement : Allah accepta son repentir et l'établit sur terre comme lieutenant.",
      en: "Allah created Adam from clay, breathed into him of His spirit and taught him the names of all things. The angels prostrated to him, except Iblis, consumed by pride. Deceived by Satan, Adam and his wife ate from the forbidden tree, then repented sincerely: Allah accepted his repentance and made him a successor on earth.",
      ar: "خلق الله آدم من طين ونفخ فيه من روحه وعلّمه الأسماء كلها، وأمر الملائكة بالسجود له فسجدوا إلا إبليس أبى واستكبر. وسوس الشيطان لآدم وزوجه فأكلا من الشجرة، ثم تابا إلى الله فتاب عليهما، وجعله خليفة في الأرض.",
    },
    lessons: [
      { fr: "L'orgueil fut le premier péché : l'humilité ouvre les portes.", en: "Pride was the first sin: humility opens the doors.", ar: "الكبر أول معصية، والتواضع مفتاح الخير." },
      { fr: "Toute faute peut être effacée par un repentir sincère.", en: "Every mistake can be erased by sincere repentance.", ar: "كل ذنب تمحوه التوبة الصادقة." },
      { fr: "Le savoir est ce qui distingue l'homme.", en: "Knowledge is what honours mankind.", ar: "العلم هو ما فُضّل به الإنسان." },
    ],
    ayat: [A(2, 31, "ادم"), A(2, 37, "كلمت"), A(7, 23, "ظلمنا")],
  },
  {
    id: "idris", era: "dawn", ar: "إِدْرِيس", fr: "Idrîs", en: "Idris",
    title: { fr: "Le véridique élevé en rang", en: "The truthful one, raised high", ar: "الصدّيق المرفوع مكانًا عليًّا" },
    people: { fr: "Les descendants d'Âdam", en: "The descendants of Adam", ar: "بنو آدم" },
    story: {
      fr: "Idrîs est cité par le Coran parmi les véridiques et les patients. Allah dit l'avoir élevé à un rang sublime. La tradition le présente comme un homme de science, de constance et d'adoration, venu tôt dans l'histoire humaine.",
      en: "Idris is mentioned in the Quran among the truthful and the patient. Allah says He raised him to a lofty station. Tradition presents him as a man of knowledge, steadfastness and worship, early in human history.",
      ar: "ذكره القرآن في الصدّيقين والصابرين، وأخبر أن الله رفعه مكانًا عليًّا. وكان من أوائل الأنبياء بعد آدم، عُرف بالعلم والعبادة والثبات.",
    },
    lessons: [
      { fr: "La sincérité élève plus que la renommée.", en: "Sincerity raises higher than fame.", ar: "الصدق يرفع صاحبه أكثر من الشهرة." },
      { fr: "La patience est la marque des élus.", en: "Patience is the mark of the chosen.", ar: "الصبر سمة الصفوة." },
      { fr: "Quelques mots du Coran suffisent à honorer une vie.", en: "A few words of the Quran can honour a whole life.", ar: "كلمات قليلة في القرآن تكفي شرفًا لحياة كاملة." },
    ],
    ayat: [A(19, 56, "ادريس"), A(19, 57, "عليا"), A(21, 85, "الصبرين")],
  },
  {
    id: "nuh", era: "dawn", ar: "نُوح", fr: "Nûḥ", en: "Nuh", surah: 71, ulul: true,
    title: { fr: "Le premier messager, le patient", en: "The first messenger, the patient one", ar: "أول الرسل إلى أهل الأرض" },
    people: { fr: "Son peuple idolâtre", en: "His idolatrous people", ar: "قومه عبدة الأوثان" },
    story: {
      fr: "Nûḥ appela son peuple à l'unicité d'Allah pendant neuf cent cinquante ans, de jour comme de nuit, en public et en secret. Seuls quelques-uns crurent. Sur ordre d'Allah, il construisit l'Arche sous les moqueries ; puis vint le Déluge, et seuls furent sauvés ceux qui y montèrent — son propre fils refusa et se noya.",
      en: "Nuh called his people to the oneness of Allah for nine hundred and fifty years, by day and by night, openly and in secret. Only a few believed. By Allah's command he built the Ark amid mockery; then came the Flood, and only those aboard were saved — his own son refused and drowned.",
      ar: "دعا نوح قومه إلى التوحيد ألف سنة إلا خمسين عامًا، ليلًا ونهارًا، سرًّا وجهارًا، فما آمن معه إلا قليل. أمره الله بصنع الفلك وقومه يسخرون منه، ثم جاء الطوفان فنجّى الله من ركب معه، وأبى ابنه فكان من المغرقين.",
    },
    lessons: [
      { fr: "La persévérance dans le bien ne se mesure pas aux résultats.", en: "Perseverance in good is not measured by results.", ar: "الثبات على الدعوة لا يُقاس بالنتائج." },
      { fr: "Le lien de la foi dépasse celui du sang.", en: "The bond of faith goes beyond blood.", ar: "رابطة الإيمان أقوى من رابطة النسب." },
      { fr: "Le salut vient de l'obéissance, pas du nombre.", en: "Salvation comes from obedience, not numbers.", ar: "النجاة بالطاعة لا بالكثرة." },
    ],
    ayat: [A(71, 1, "نوحا"), A(29, 14, "خمسين"), A(11, 42, "ابنه")],
  },
  {
    id: "hud", era: "arabia", ar: "هُود", fr: "Hûd", en: "Hud", surah: 11,
    title: { fr: "Le frère de 'Âd", en: "The brother of 'Ad", ar: "أخو عاد" },
    people: { fr: "'Âd, au pays des Aḥqâf", en: "'Ad, in the land of al-Ahqaf", ar: "قوم عاد بالأحقاف" },
    story: {
      fr: "Le peuple de 'Âd était puissant, bâtisseur de hautes constructions, et se croyait invincible. Hûd les exhorta à adorer Allah seul et à se repentir. Ils le traitèrent de fou ; alors un vent glacial et violent souffla sur eux sept nuits et huit jours, ne laissant que des ruines. Hûd et les croyants furent sauvés.",
      en: "The people of 'Ad were mighty builders of lofty towers who thought themselves invincible. Hud urged them to worship Allah alone and repent. They called him a madman; so a furious, icy wind raged over them for seven nights and eight days, leaving only ruins. Hud and the believers were saved.",
      ar: "كانت عاد أمة قوية تبني بكل ريع آية وتقول: من أشد منا قوة؟ دعاهم هود إلى عبادة الله والاستغفار فكذّبوه، فأرسل الله عليهم ريحًا صرصرًا عاتية سبع ليال وثمانية أيام، ونجّى هودًا والذين آمنوا معه.",
    },
    lessons: [
      { fr: "La force sans foi mène à la ruine.", en: "Strength without faith leads to ruin.", ar: "القوة بلا إيمان طريق الهلاك." },
      { fr: "L'istighfâr attire la pluie et la force.", en: "Seeking forgiveness brings rain and strength.", ar: "الاستغفار سبب للمطر والقوة." },
      { fr: "Le vrai courage : se fier à Allah seul face à tous.", en: "True courage: relying on Allah alone against all.", ar: "الشجاعة الحقة: التوكل على الله وحده." },
    ],
    ayat: [A(11, 50, "هودا"), A(11, 52, "استغفروا"), A(46, 21, "بالاحقاف")],
  },
  {
    id: "salih", era: "arabia", ar: "صَالِح", fr: "Ṣâliḥ", en: "Salih",
    title: { fr: "Le prophète de la chamelle", en: "The prophet of the she-camel", ar: "صاحب الناقة" },
    people: { fr: "Thamûd, taillant les montagnes", en: "Thamud, who carved the mountains", ar: "ثمود الذين جابوا الصخر بالواد" },
    story: {
      fr: "Thamûd taillaient leurs demeures dans la roche. Ils demandèrent un miracle à Ṣâliḥ : Allah fit sortir une chamelle du rocher, en leur ordonnant de ne pas lui nuire et de partager l'eau avec elle. Les plus arrogants la tuèrent ; trois jours plus tard, le Cri les saisit dans leurs maisons.",
      en: "Thamud carved their homes out of the rock. They asked Salih for a miracle: Allah brought forth a she-camel, commanding them not to harm her and to share the water with her. The most arrogant among them hamstrung her; three days later, the Blast seized them in their homes.",
      ar: "كانت ثمود تنحت من الجبال بيوتًا، فطلبوا من صالح آية، فأخرج الله لهم الناقة وأمرهم ألّا يمسّوها بسوء وأن يقتسموا معها الماء. فعقرها أشقاهم، فأخذتهم الصيحة بعد ثلاثة أيام.",
    },
    lessons: [
      { fr: "Demander un signe engage à y répondre.", en: "Asking for a sign obliges one to honour it.", ar: "من طلب الآية لزمه الوفاء بها." },
      { fr: "Le silence face au mal rend complice.", en: "Silence before evil makes one complicit.", ar: "السكوت عن المنكر مشاركة فيه." },
      { fr: "Les bienfaits d'Allah sont aussi des épreuves.", en: "Allah's gifts are also tests.", ar: "نعم الله ابتلاء أيضًا." },
    ],
    ayat: [A(11, 61, "صلحا"), A(91, 13, "نقه"), A(91, 14, "فعقروها")],
  },
  {
    id: "ibrahim", era: "ibrahim", ar: "إِبْرَاهِيم", fr: "Ibrâhîm", en: "Ibrahim", surah: 14, ulul: true,
    title: { fr: "L'ami intime d'Allah", en: "The intimate friend of Allah", ar: "خليل الرحمن" },
    people: { fr: "Babylone, puis la Palestine et La Mecque", en: "Babylon, then Palestine and Makkah", ar: "قومه في العراق ثم الشام ومكة" },
    story: {
      fr: "Jeune, Ibrâhîm chercha son Seigneur à travers les astres, puis brisa les idoles de son peuple. Jeté au feu, il fut sauvé : « Ô feu, sois fraîcheur et paix ! ». Il laissa Hâjar et Ismâ'îl dans la vallée de La Mecque, accepta de sacrifier son fils par obéissance, puis bâtit la Ka'ba avec lui.",
      en: "As a youth, Ibrahim sought his Lord through the stars, then broke his people's idols. Thrown into the fire, he was saved: “O fire, be coolness and peace!”. He left Hajar and Isma'il in the valley of Makkah, was ready to sacrifice his son out of obedience, then built the Ka'ba with him.",
      ar: "تأمّل إبراهيم في الكواكب ليدلّ قومه على ربهم، ثم كسر أصنامهم فألقوه في النار فقال الله: يا نار كوني بردًا وسلامًا. ترك هاجر وإسماعيل بوادٍ غير ذي زرع، وهمّ بذبح ابنه طاعةً لربه، ثم رفع معه قواعد البيت.",
    },
    lessons: [
      { fr: "La raison bien guidée mène à l'unicité.", en: "Reason rightly guided leads to Oneness.", ar: "العقل السليم يقود إلى التوحيد." },
      { fr: "Qui abandonne une chose pour Allah, Allah la lui remplace.", en: "Whoever gives up something for Allah, Allah replaces it.", ar: "من ترك شيئًا لله عوّضه الله خيرًا منه." },
      { fr: "La soumission totale est le cœur de l'islam.", en: "Total surrender is the heart of Islam.", ar: "التسليم الكامل جوهر الإسلام." },
    ],
    ayat: [A(21, 69, "بردا"), A(4, 125, "خليلا"), A(2, 127, "القواعد"), A(37, 102, "المنام")],
  },
  {
    id: "lut", era: "ibrahim", ar: "لُوط", fr: "Lûṭ", en: "Lut",
    title: { fr: "Le neveu d'Ibrâhîm", en: "The nephew of Ibrahim", ar: "ابن أخي إبراهيم" },
    people: { fr: "Sodome", en: "Sodom", ar: "قوم لوط (سدوم)" },
    story: {
      fr: "Lûṭ crut en Ibrâhîm et émigra avec lui, puis fut envoyé à un peuple qui commettait une turpitude inédite et coupait la route. Il les avertit sans relâche, mais ils voulurent le chasser. Des anges vinrent à lui sous forme humaine ; il quitta la ville de nuit avec sa famille — sauf sa femme — et la cité fut renversée.",
      en: "Lut believed in Ibrahim and emigrated with him, then was sent to a people committing an unprecedented indecency and robbing travellers. He warned them tirelessly, but they sought to expel him. Angels came to him in human form; he left the town by night with his family — except his wife — and the city was overturned.",
      ar: "آمن لوط بإبراهيم وهاجر معه، ثم أُرسل إلى قوم يأتون الفاحشة ويقطعون السبيل. نصحهم فأرادوا إخراجه، فجاءته الملائكة في صورة بشر، فأسرى بأهله ليلًا إلا امرأته، وجعل الله عاليها سافلها.",
    },
    lessons: [
      { fr: "Rester droit même seul au milieu de tous.", en: "Stay upright even alone among everyone.", ar: "الثبات على الحق ولو كنت وحيدًا." },
      { fr: "La proximité d'un prophète ne sauve pas sans foi.", en: "Closeness to a prophet saves no one without faith.", ar: "القرابة لا تنفع بلا إيمان." },
      { fr: "Le mal normalisé appelle le châtiment.", en: "Normalised evil invites punishment.", ar: "المجاهرة بالمعصية تستجلب العقوبة." },
    ],
    ayat: [A(7, 80, "لوطا"), A(11, 81, "لوط"), A(26, 169, "نجني")],
  },
  {
    id: "ismail", era: "ibrahim", ar: "إِسْمَاعِيل", fr: "Ismâ'îl", en: "Isma'il",
    title: { fr: "Le fidèle à sa promesse", en: "True to his promise", ar: "صادق الوعد" },
    people: { fr: "Les tribus de La Mecque", en: "The tribes of Makkah", ar: "جرهم وأهل مكة" },
    story: {
      fr: "Nourrisson laissé avec sa mère Hâjar dans la vallée aride de La Mecque, il vit jaillir pour eux la source de Zamzam. Adolescent, quand son père lui annonça le rêve du sacrifice, il répondit : « Fais ce qui t'est ordonné ». Allah le racheta d'un sacrifice immense, et il bâtit la Ka'ba avec son père.",
      en: "A baby left with his mother Hajar in the barren valley of Makkah, he saw the spring of Zamzam gush forth for them. As a youth, when his father told him of the dream of sacrifice, he answered: “Do as you are commanded”. Allah ransomed him with a great sacrifice, and he built the Ka'ba with his father.",
      ar: "تُرك رضيعًا مع أمه هاجر بوادي مكة فنبع لهما زمزم. ولما بلغ معه السعي وأخبره أبوه برؤيا الذبح قال: يا أبت افعل ما تؤمر. ففداه الله بذبح عظيم، ورفع مع أبيه القواعد من البيت.",
    },
    lessons: [
      { fr: "La confiance d'une mère peut faire jaillir une source.", en: "A mother's trust can make a spring gush forth.", ar: "يقين الأم يفجّر الماء في الصحراء." },
      { fr: "L'obéissance des enfants pieux est une bénédiction.", en: "Righteous children's obedience is a blessing.", ar: "برّ الأبناء نعمة عظيمة." },
      { fr: "Tenir sa parole est une qualité prophétique.", en: "Keeping one's word is a prophetic trait.", ar: "الوفاء بالوعد من صفات الأنبياء." },
    ],
    ayat: [A(19, 54, "صادق"), A(37, 107, "بذبح"), A(14, 37, "زرع")],
  },
  {
    id: "ishaq", era: "ibrahim", ar: "إِسْحَاق", fr: "Isḥâq", en: "Ishaq",
    title: { fr: "L'enfant de la bonne nouvelle", en: "The child of glad tidings", ar: "غلام البشارة" },
    people: { fr: "Le pays de Canaan", en: "The land of Canaan", ar: "أرض كنعان" },
    story: {
      fr: "Des anges annoncèrent à Ibrâhîm et à Sâra, déjà âgés, la naissance d'Isḥâq, puis de Ya'qûb après lui. Sâra s'étonna en riant, mais rien n'est impossible à Allah. Isḥâq devint prophète, et de sa descendance naquirent de nombreux prophètes.",
      en: "Angels gave Ibrahim and Sarah, already old, the glad tidings of Ishaq, and after him Ya'qub. Sarah laughed in wonder, but nothing is impossible for Allah. Ishaq became a prophet, and many prophets came from his line.",
      ar: "بشّرت الملائكة إبراهيم وسارة على كبرهما بإسحاق ومن وراء إسحاق يعقوب، فعجبت سارة وضحكت، ولا يعجز الله شيء. فكان نبيًّا من الصالحين، وجعل الله في ذريته النبوة.",
    },
    lessons: [
      { fr: "Il n'est jamais trop tard pour la grâce d'Allah.", en: "It is never too late for Allah's grace.", ar: "لا يأس مع فضل الله مهما تأخر." },
      { fr: "L'hospitalité d'Ibrâhîm précéda la bonne nouvelle.", en: "Ibrahim's hospitality came before the glad tidings.", ar: "إكرام الضيف باب للبشارات." },
      { fr: "La bénédiction se transmet par la piété.", en: "Blessing is passed on through piety.", ar: "البركة تنتقل بالتقوى." },
    ],
    ayat: [A(37, 112, "الصلحين"), A(11, 71, "فضحكت"), A(11, 72, "عجوز")],
  },
  {
    id: "yaqub", era: "ibrahim", ar: "يَعْقُوب", fr: "Ya'qûb", en: "Ya'qub",
    title: { fr: "Isrâ'îl, le père patient", en: "Isra'il, the patient father", ar: "إسرائيل، صاحب الصبر الجميل" },
    people: { fr: "Sa famille, les douze tribus", en: "His family, the twelve tribes", ar: "أبناؤه الأسباط" },
    story: {
      fr: "Ya'qûb, fils d'Isḥâq, eut douze fils, dont Yûsuf qu'il aimait tendrement. Quand ses frères le firent disparaître, Ya'qûb pleura jusqu'à en perdre la vue, sans jamais désespérer : « Une belle patience ! ». Des années plus tard, la chemise de Yûsuf lui rendit la vue et la famille fut réunie en Égypte.",
      en: "Ya'qub, son of Ishaq, had twelve sons, among them Yusuf whom he loved dearly. When his brothers made Yusuf disappear, Ya'qub wept until he lost his sight, yet never despaired: “Beautiful patience!”. Years later Yusuf's shirt restored his sight and the family was reunited in Egypt.",
      ar: "رُزق يعقوب اثني عشر ابنًا منهم يوسف، فلما كاد له إخوته حزن حتى ابيضّت عيناه من الحزن، ولم ييأس وقال: فصبر جميل. ثم ردّ الله عليه بصره بقميص يوسف واجتمع الشمل بمصر.",
    },
    lessons: [
      { fr: "La belle patience : sans plainte aux créatures.", en: "Beautiful patience: no complaint to creatures.", ar: "الصبر الجميل: لا شكوى فيه إلا إلى الله." },
      { fr: "Ne jamais désespérer de la miséricorde d'Allah.", en: "Never despair of Allah's mercy.", ar: "لا تيأسوا من روح الله." },
      { fr: "Il recommanda l'islam à ses fils jusqu'à sa mort.", en: "He urged Islam upon his sons until his death.", ar: "وصّى بنيه بالإسلام حتى الموت." },
    ],
    ayat: [A(12, 84, "الحزن"), A(12, 86, "حزني"), A(2, 133, "يعقوب")],
  },
  {
    id: "yusuf", era: "ibrahim", ar: "يُوسُف", fr: "Yûsuf", en: "Yusuf", surah: 12,
    title: { fr: "Le véridique, le plus beau récit", en: "The truthful, the most beautiful story", ar: "الصدّيق، صاحب أحسن القصص" },
    people: { fr: "L'Égypte", en: "Egypt", ar: "أهل مصر" },
    story: {
      fr: "Jalousé par ses frères, Yûsuf fut jeté dans un puits, vendu comme esclave en Égypte, tenté par la femme du ministre et emprisonné injustement. Interprète des rêves, il devint gardien des trésors du pays. Quand ses frères vinrent mendier du blé, il leur pardonna : « Pas de reproche contre vous aujourd'hui ».",
      en: "Envied by his brothers, Yusuf was thrown into a well, sold as a slave in Egypt, tempted by the minister's wife and unjustly imprisoned. An interpreter of dreams, he became keeper of the land's storehouses. When his brothers came begging for grain, he forgave them: “No blame upon you today”.",
      ar: "حسده إخوته فألقوه في الجبّ، ثم بيع في مصر، وراودته امرأة العزيز فاستعصم، وسُجن ظلمًا. ثم أوّل رؤيا الملك فصار على خزائن الأرض، ولما جاءه إخوته قال: لا تثريب عليكم اليوم.",
    },
    lessons: [
      { fr: "Après chaque épreuve vient une élévation.", en: "After every trial comes elevation.", ar: "بعد كل محنة منحة." },
      { fr: "La chasteté est une force, pas une faiblesse.", en: "Chastity is strength, not weakness.", ar: "العفة قوة لا ضعف." },
      { fr: "Le pardon au moment de la puissance est le plus noble.", en: "Forgiving when powerful is the noblest.", ar: "العفو عند المقدرة أعلى الكرم." },
    ],
    ayat: [A(12, 4, "يوسف"), A(12, 33, "السجن"), A(12, 92, "تثريب")],
  },
  {
    id: "ayyub", era: "trials", ar: "أَيُّوب", fr: "Ayyûb", en: "Ayyub",
    title: { fr: "Le modèle de la patience", en: "The model of patience", ar: "نبي الصبر" },
    people: { fr: "Son peuple, au pays de Châm", en: "His people, in the Levant", ar: "قومه في الشام" },
    story: {
      fr: "Ayyûb vivait dans l'abondance, entouré de biens et d'enfants. Allah l'éprouva : il perdit sa fortune, ses enfants et sa santé pendant de longues années, sans jamais cesser de louer son Seigneur. Il invoqua enfin avec douceur : « Le mal m'a touché, et Tu es le plus Miséricordieux », et Allah lui rendit tout au double.",
      en: "Ayyub lived in abundance, with wealth and children. Allah tested him: he lost his fortune, his children and his health for long years, never ceasing to praise his Lord. At last he called out gently: “Harm has touched me, and You are the Most Merciful”, and Allah restored everything to him twice over.",
      ar: "كان أيوب ذا مال وولد، فابتلاه الله في ماله وولده وجسده سنين طويلة، فصبر واحتسب، ثم نادى ربه: أني مسّني الضر وأنت أرحم الراحمين، فكشف الله ما به وآتاه أهله ومثلهم معهم.",
    },
    lessons: [
      { fr: "Se plaindre à Allah n'est pas contraire à la patience.", en: "Complaining to Allah does not contradict patience.", ar: "الشكوى إلى الله لا تنافي الصبر." },
      { fr: "L'épreuve purifie et élève.", en: "Trials purify and elevate.", ar: "البلاء تطهير ورفعة." },
      { fr: "Le soulagement vient avec la patience.", en: "Relief comes with patience.", ar: "الفرج مع الصبر." },
    ],
    ayat: [A(21, 83, "الضر"), A(38, 44, "صبرا"), A(38, 42, "برجلك")],
  },
  {
    id: "shuayb", era: "trials", ar: "شُعَيْب", fr: "Shu'ayb", en: "Shu'ayb",
    title: { fr: "L'orateur des prophètes", en: "The orator of the prophets", ar: "خطيب الأنبياء" },
    people: { fr: "Madyan, peuple de commerçants", en: "Madyan, a people of traders", ar: "أهل مدين وأصحاب الأيكة" },
    story: {
      fr: "Madyan trichaient sur les mesures et les poids et semaient la corruption. Shu'ayb les appela à l'unicité et à l'honnêteté dans le commerce, avec une éloquence remarquable. Ils se moquèrent : « Ta prière t'ordonne-t-elle de régenter nos biens ? ». Le tremblement de terre les saisit et Shu'ayb fut sauvé avec les croyants.",
      en: "Madyan cheated in measures and weights and spread corruption. Shu'ayb called them, with remarkable eloquence, to Oneness and honesty in trade. They mocked: “Does your prayer command you to control our wealth?”. The earthquake seized them and Shu'ayb was saved with the believers.",
      ar: "كان أهل مدين يطففون المكيال والميزان ويفسدون في الأرض، فدعاهم شعيب إلى التوحيد والعدل في المعاملة، فسخروا منه: أصلاتك تأمرك أن نترك ما يعبد آباؤنا؟ فأخذتهم الرجفة ونجّى الله شعيبًا والمؤمنين.",
    },
    lessons: [
      { fr: "La foi se voit aussi dans le commerce honnête.", en: "Faith shows in honest trade too.", ar: "الإيمان يظهر في نزاهة المعاملة." },
      { fr: "« Ma réussite ne dépend que d'Allah. »", en: "“My success is only through Allah.”", ar: "وما توفيقي إلا بالله." },
      { fr: "La religion concerne toute la vie, pas seulement la prière.", en: "Religion covers all of life, not only prayer.", ar: "الدين يشمل الحياة كلها لا الصلاة وحدها." },
    ],
    ayat: [A(11, 84, "شعيبا"), A(11, 85, "المكيل"), A(11, 88, "توفيقي")],
  },
  {
    id: "musa", era: "musa", ar: "مُوسَىٰ", fr: "Mûsâ", en: "Musa", ulul: true,
    title: { fr: "Celui à qui Allah a parlé", en: "The one to whom Allah spoke", ar: "كليم الله" },
    people: { fr: "Pharaon et les enfants d'Israël", en: "Pharaoh and the Children of Israel", ar: "فرعون وبنو إسرائيل" },
    story: {
      fr: "Sauvé du massacre dans un coffret sur le Nil, Mûsâ grandit dans le palais même de Pharaon. Après un exil à Madyan, Allah lui parla au mont Ṭûr et l'envoya avec Hârûn devant le tyran. Il triompha des magiciens, puis fendit la mer de son bâton : les croyants passèrent et Pharaon fut englouti.",
      en: "Saved from the massacre in a chest on the Nile, Musa grew up in Pharaoh's own palace. After exile in Madyan, Allah spoke to him at Mount Tur and sent him with Harun to the tyrant. He prevailed over the magicians, then split the sea with his staff: the believers crossed and Pharaoh was drowned.",
      ar: "ألقته أمه في اليمّ فنشأ في قصر فرعون، ثم خرج إلى مدين، وكلّمه الله عند الطور وأرسله مع هارون إلى فرعون. غلب السحرةَ فآمنوا، ثم ضرب البحر بعصاه فانفلق، فنجا بنو إسرائيل وغرق فرعون.",
    },
    lessons: [
      { fr: "Allah protège là où l'on croit le danger le plus grand.", en: "Allah protects where danger seems greatest.", ar: "الله يحفظ في قلب الخطر." },
      { fr: "Demander à Allah d'ouvrir son cœur avant d'agir.", en: "Ask Allah to expand your heart before acting.", ar: "رب اشرح لي صدري قبل كل مهمة." },
      { fr: "Aucune tyrannie ne dure face à la vérité.", en: "No tyranny lasts before the truth.", ar: "لا يدوم طغيان أمام الحق." },
    ],
    ayat: [A(20, 25, "اشرح"), A(4, 164, "تكليما"), A(26, 63, "بعصاك"), A(28, 24, "فقير")],
  },
  {
    id: "harun", era: "musa", ar: "هَارُون", fr: "Hârûn", en: "Harun",
    title: { fr: "Le frère et soutien de Mûsâ", en: "Musa's brother and support", ar: "وزير موسى وأخوه" },
    people: { fr: "Pharaon et les enfants d'Israël", en: "Pharaoh and the Children of Israel", ar: "فرعون وبنو إسرائيل" },
    story: {
      fr: "Mûsâ demanda à Allah de lui donner son frère Hârûn, plus éloquent, comme soutien : sa prière fut exaucée et Hârûn devint prophète. Il remplaça Mûsâ auprès du peuple pendant les quarante nuits au mont Ṭûr, et s'opposa avec douceur à ceux qui adorèrent le veau d'or.",
      en: "Musa asked Allah to grant him his more eloquent brother Harun as a helper: his prayer was answered and Harun became a prophet. He stood in for Musa among the people during the forty nights at Mount Tur, and gently opposed those who worshipped the golden calf.",
      ar: "سأل موسى ربه أن يجعل له وزيرًا من أهله هارون أخاه لأنه أفصح منه لسانًا، فاستجاب الله له. وخلفه في قومه أربعين ليلة، ونهاهم عن عبادة العجل برفق وحكمة.",
    },
    lessons: [
      { fr: "Le travail en équipe est une sunna prophétique.", en: "Teamwork is a prophetic way.", ar: "التعاون سنة الأنبياء." },
      { fr: "La douceur préserve l'unité.", en: "Gentleness preserves unity.", ar: "الرفق يحفظ الجماعة." },
      { fr: "Un frère est un soutien béni.", en: "A brother is a blessed support.", ar: "الأخ سند ونعمة." },
    ],
    ayat: [A(20, 29, "وزيرا"), A(20, 30, "هرون"), A(19, 53, "اخاه")],
  },
  {
    id: "dhulkifl", era: "musa", ar: "ذُو الْكِفْل", fr: "Dhul-Kifl", en: "Dhul-Kifl",
    title: { fr: "Celui qui tint son engagement", en: "The one true to his pledge", ar: "صاحب الكفالة" },
    people: { fr: "Les enfants d'Israël", en: "The Children of Israel", ar: "بنو إسرائيل" },
    story: {
      fr: "Le Coran cite Dhul-Kifl parmi les patients et les meilleurs, aux côtés d'Ismâ'îl et d'Idrîs. Son nom évoque un engagement (kifl) qu'il prit et respecta fidèlement. Le Coran ne détaille pas son histoire, mais l'honore par sa patience.",
      en: "The Quran names Dhul-Kifl among the patient and the best, alongside Isma'il and Idris. His name evokes a pledge (kifl) he took and faithfully kept. The Quran does not detail his story, but honours him for his patience.",
      ar: "ذكره القرآن مع إسماعيل وإدريس في الصابرين والأخيار، وسُمّي بذي الكفل لكفالة تكفّل بها فوفّى بها. لم يفصّل القرآن قصته، لكنه أثنى عليه بالصبر.",
    },
    lessons: [
      { fr: "Tenir ses engagements, même difficiles.", en: "Keep your commitments, even hard ones.", ar: "الوفاء بالعهد ولو شقّ." },
      { fr: "Être compté parmi les meilleurs vaut mieux qu'être célèbre.", en: "Being among the best beats being famous.", ar: "أن تُعدّ من الأخيار خير من الشهرة." },
      { fr: "La patience unit tous les prophètes.", en: "Patience unites all the prophets.", ar: "الصبر قاسم مشترك بين الأنبياء." },
    ],
    ayat: [A(21, 85, "الكفل"), A(38, 48, "الاخير")],
  },
  {
    id: "dawud", era: "kings", ar: "دَاوُود", fr: "Dâwûd", en: "Dawud",
    title: { fr: "Le roi prophète, la voix des Psaumes", en: "The prophet-king, voice of the Psalms", ar: "صاحب الزبور" },
    people: { fr: "Le royaume d'Israël", en: "The kingdom of Israel", ar: "مملكة بني إسرائيل" },
    story: {
      fr: "Jeune soldat de l'armée de Ṭâlût, Dâwûd tua le géant Jâlût. Allah lui donna la royauté, la sagesse et le Zabûr (Psaumes). Les montagnes et les oiseaux glorifiaient Allah avec lui, et le fer s'assouplissait entre ses mains pour forger des cottes de mailles. Il jeûnait un jour sur deux.",
      en: "A young soldier in Talut's army, Dawud slew the giant Jalut. Allah gave him kingship, wisdom and the Zabur (Psalms). The mountains and birds glorified Allah with him, and iron softened in his hands to forge coats of mail. He fasted every other day.",
      ar: "كان جنديًّا في جيش طالوت فقتل جالوت، فآتاه الله الملك والحكمة والزبور، وسخّر الجبال والطير يسبّحن معه، وألان له الحديد يصنع منه الدروع. وكان يصوم يومًا ويفطر يومًا.",
    },
    lessons: [
      { fr: "La victoire ne dépend pas de la taille.", en: "Victory does not depend on size.", ar: "النصر لا يتعلق بالحجم ولا بالعدد." },
      { fr: "Manger du travail de ses mains.", en: "Eat from the work of your own hands.", ar: "الأكل من عمل اليد." },
      { fr: "Le pouvoir est un dépôt pour juger avec justice.", en: "Power is a trust to judge with justice.", ar: "الملك أمانة للحكم بالعدل." },
    ],
    ayat: [A(2, 251, "جالوت"), A(34, 10, "الحديد"), A(38, 26, "خليفه")],
  },
  {
    id: "sulayman", era: "kings", ar: "سُلَيْمَان", fr: "Sulaymân", en: "Sulayman",
    title: { fr: "Le roi au royaume sans pareil", en: "The king of a matchless kingdom", ar: "صاحب الملك الذي لا ينبغي لأحد بعده" },
    people: { fr: "Israël, puis la reine de Saba", en: "Israel, then the Queen of Sheba", ar: "بنو إسرائيل وملكة سبأ" },
    story: {
      fr: "Héritier de Dâwûd, Sulaymân comprenait le langage des oiseaux et des fourmis ; le vent et les djinns lui étaient soumis. Informé par la huppe qu'une reine de Saba adorait le soleil, il l'invita à l'islam ; impressionnée par son palais de cristal, elle se soumit à Allah avec lui.",
      en: "Heir of Dawud, Sulayman understood the speech of birds and ants; the wind and the jinn were subjected to him. Told by the hoopoe that a queen of Sheba worshipped the sun, he invited her to Islam; awed by his crystal palace, she submitted to Allah with him.",
      ar: "ورث سليمان داود، وعُلّم منطق الطير وفهم كلام النملة، وسُخّرت له الريح والجن. أخبره الهدهد بملكة سبأ تسجد للشمس، فدعاها حتى أسلمت مع سليمان لله رب العالمين.",
    },
    lessons: [
      { fr: "Plus de bienfaits = plus de gratitude.", en: "More blessings = more gratitude.", ar: "كلما زادت النعمة وجب الشكر." },
      { fr: "Même une fourmi mérite d'être écoutée.", en: "Even an ant deserves to be heard.", ar: "حتى النملة تستحق أن يُصغى إليها." },
      { fr: "La da'wa avec sagesse et beauté.", en: "Inviting with wisdom and beauty.", ar: "الدعوة بالحكمة والإبهار الحسن." },
    ],
    ayat: [A(27, 16, "منطق"), A(27, 19, "تبسم"), A(38, 35, "ملكا")],
  },
  {
    id: "ilyas", era: "kings", ar: "إِلْيَاس", fr: "Ilyâs", en: "Ilyas",
    title: { fr: "L'adversaire de Ba'l", en: "The opponent of Ba'l", ar: "مُنكر عبادة بعل" },
    people: { fr: "Un peuple adorant l'idole Ba'l", en: "A people worshipping the idol Ba'l", ar: "قوم يعبدون بعلًا" },
    story: {
      fr: "Ilyâs fut envoyé à un peuple qui adorait l'idole Ba'l. Il leur demanda : « Invoquerez-vous Ba'l et délaisserez-vous le Meilleur des créateurs ? ». Ils le démentirent, mais Allah lui garda une louange parmi les générations futures : « Paix sur Ilyâsîn ».",
      en: "Ilyas was sent to a people who worshipped the idol Ba'l. He asked them: “Will you call upon Ba'l and abandon the Best of creators?”. They denied him, but Allah preserved his praise among later generations: “Peace be upon Ilyasin”.",
      ar: "أُرسل إلياس إلى قوم يعبدون صنمًا اسمه بعل فقال لهم: أتدعون بعلًا وتذرون أحسن الخالقين؟ فكذّبوه، وأبقى الله له الثناء في الآخرين: سلام على إل ياسين.",
    },
    lessons: [
      { fr: "Rien ne remplace le Créateur.", en: "Nothing replaces the Creator.", ar: "لا شيء يعوّض عن الخالق." },
      { fr: "La bonne mémoire est un don d'Allah.", en: "A good legacy is Allah's gift.", ar: "الذكر الحسن هبة من الله." },
      { fr: "Les idoles changent de nom, pas de nature.", en: "Idols change names, not nature.", ar: "الأصنام تتغير أسماؤها لا حقيقتها." },
    ],
    ayat: [A(37, 123, "الياس"), A(37, 125, "بعلا"), A(37, 130, "سلم")],
  },
  {
    id: "alyasa", era: "kings", ar: "الْيَسَع", fr: "Al-Yasa'", en: "Al-Yasa'",
    title: { fr: "Le successeur d'Ilyâs", en: "The successor of Ilyas", ar: "خليفة إلياس" },
    people: { fr: "Les enfants d'Israël", en: "The Children of Israel", ar: "بنو إسرائيل" },
    story: {
      fr: "Al-Yasa' est cité deux fois dans le Coran parmi les meilleurs et ceux qu'Allah a favorisés sur les mondes. La tradition rapporte qu'il succéda à Ilyâs pour guider les enfants d'Israël et poursuivre son appel.",
      en: "Al-Yasa' is mentioned twice in the Quran among the best and those Allah favoured above the worlds. Tradition reports that he succeeded Ilyas in guiding the Children of Israel and continuing his call.",
      ar: "ذُكر اليسع مرتين في القرآن في الأخيار وفيمن فضّلهم الله على العالمين، ويُروى أنه خلف إلياس في دعوة بني إسرائيل.",
    },
    lessons: [
      { fr: "Le bien continue à travers ceux qui reprennent le flambeau.", en: "Good continues through those who carry the torch.", ar: "الخير يستمر بمن يحمل الراية بعدك." },
      { fr: "Préparer la relève est une sagesse.", en: "Preparing successors is wisdom.", ar: "إعداد الخلف حكمة." },
      { fr: "Chaque prophète cité est un modèle.", en: "Every prophet mentioned is a model.", ar: "كل نبي ذُكر قدوة." },
    ],
    ayat: [A(38, 48, "واليسع"), A(6, 86, "واليسع")],
  },
  {
    id: "yunus", era: "kings", ar: "يُونُس", fr: "Yûnus", en: "Yunus", surah: 10,
    title: { fr: "L'homme de la baleine", en: "The man of the whale", ar: "ذو النون، صاحب الحوت" },
    people: { fr: "Ninive, plus de cent mille personnes", en: "Nineveh, over a hundred thousand", ar: "أهل نينوى، مائة ألف أو يزيدون" },
    story: {
      fr: "Lassé du refus de son peuple, Yûnus partit en colère avant l'ordre d'Allah. Jeté d'un navire, il fut avalé par une baleine. Dans les ténèbres, il invoqua : « Pas de divinité à part Toi ! Gloire à Toi ! J'ai été parmi les injustes ». Allah le sauva, et son peuple, repentant, fut le seul à être épargné du châtiment.",
      en: "Weary of his people's refusal, Yunus left in anger before Allah's command. Cast from a ship, he was swallowed by a whale. In the darkness he called out: “There is no god but You! Glory be to You! I was among the wrongdoers”. Allah saved him, and his repentant people were the only ones spared punishment.",
      ar: "ذهب يونس مغاضبًا قبل أن يؤذن له، فساهم في السفينة فالتقمه الحوت، فنادى في الظلمات: لا إله إلا أنت سبحانك إني كنت من الظالمين، فنجّاه الله. وآمن قومه فكشف الله عنهم العذاب.",
    },
    lessons: [
      { fr: "Aucune obscurité n'est trop profonde pour l'invocation.", en: "No darkness is too deep for supplication.", ar: "لا ظلمة أعمق من أن يصلها الدعاء." },
      { fr: "Patience avec les gens, même quand c'est dur.", en: "Patience with people, even when hard.", ar: "الصبر على الناس وإن شقّ." },
      { fr: "Le repentir collectif peut changer un destin.", en: "Collective repentance can change a fate.", ar: "توبة الجماعة تغيّر المصير." },
    ],
    ayat: [A(21, 87, "النون"), A(37, 142, "الحوت"), A(10, 98, "يونس")],
  },
  {
    id: "zakariyya", era: "isa", ar: "زَكَرِيَّا", fr: "Zakariyyâ", en: "Zakariyya",
    title: { fr: "Le gardien de Maryam", en: "The guardian of Maryam", ar: "كافل مريم" },
    people: { fr: "Les enfants d'Israël à Jérusalem", en: "The Children of Israel in Jerusalem", ar: "بنو إسرائيل في بيت المقدس" },
    story: {
      fr: "Zakariyyâ prit en charge Maryam au sanctuaire et trouvait auprès d'elle des provisions venues d'Allah. Âgé, sa femme stérile, il invoqua son Seigneur en secret pour avoir un héritier pieux. Les anges lui annoncèrent Yaḥyâ, et en signe il ne put parler aux gens pendant trois jours.",
      en: "Zakariyya took charge of Maryam at the sanctuary and found provisions from Allah with her. Old, with a barren wife, he called upon his Lord in secret for a righteous heir. The angels announced Yahya, and as a sign he could not speak to people for three days.",
      ar: "كفل زكريا مريم فكان كلما دخل عليها المحراب وجد عندها رزقًا. ودعا ربه نداءً خفيًّا وقد كبرت سنه وامرأته عاقر، فبشّرته الملائكة بيحيى، وآيته ألّا يكلم الناس ثلاث ليال.",
    },
    lessons: [
      { fr: "L'invocation discrète est la plus intime.", en: "Discreet supplication is the most intimate.", ar: "الدعاء الخفي أقرب للإخلاص." },
      { fr: "Rien n'est impossible pour Celui qui a créé de rien.", en: "Nothing is impossible for the One who created from nothing.", ar: "لا مستحيل على من خلق من العدم." },
      { fr: "Prendre soin des orphelins attire la grâce.", en: "Caring for orphans attracts grace.", ar: "كفالة اليتيم باب للبركة." },
    ],
    ayat: [A(19, 3, "خفيا"), A(3, 37, "المحرب"), A(21, 89, "فردا")],
  },
  {
    id: "yahya", era: "isa", ar: "يَحْيَىٰ", fr: "Yaḥyâ", en: "Yahya",
    title: { fr: "Celui qui reçut la sagesse enfant", en: "Given wisdom as a child", ar: "آتاه الله الحكم صبيًّا" },
    people: { fr: "Les enfants d'Israël", en: "The Children of Israel", ar: "بنو إسرائيل" },
    story: {
      fr: "Fils de Zakariyyâ, Yaḥyâ est le premier à porter ce nom. Allah lui ordonna de tenir fermement l'Écriture et lui donna la sagesse dès l'enfance, avec la tendresse et la pureté. Bon envers ses parents, ni arrogant ni désobéissant, il confirma la venue de 'Îsâ.",
      en: "Son of Zakariyya, Yahya was the first to bear this name. Allah commanded him to hold the Scripture firmly and gave him wisdom from childhood, along with tenderness and purity. Kind to his parents, neither arrogant nor disobedient, he confirmed the coming of 'Isa.",
      ar: "يحيى بن زكريا، لم يجعل الله له من قبل سميًّا. قال له: يا يحيى خذ الكتاب بقوة، وآتاه الحكم صبيًّا وحنانًا وزكاة، وكان برًّا بوالديه ولم يكن جبارًا عصيًّا، مصدّقًا بكلمة من الله.",
    },
    lessons: [
      { fr: "Prendre la religion avec sérieux et force.", en: "Take the religion with seriousness and strength.", ar: "أخذ الدين بقوة وجدّ." },
      { fr: "La jeunesse peut porter la sagesse.", en: "Youth can carry wisdom.", ar: "الحكمة لا تعرف سنًّا." },
      { fr: "La bonté envers les parents est une marque des prophètes.", en: "Kindness to parents is a prophetic mark.", ar: "برّ الوالدين من خلق الأنبياء." },
    ],
    ayat: [A(19, 12, "صبيا"), A(19, 14, "بوالديه"), A(19, 15, "ولد")],
  },
  {
    id: "isa", era: "isa", ar: "عِيسَىٰ", fr: "'Îsâ", en: "'Isa", ulul: true,
    title: { fr: "Le Messie, Parole d'Allah", en: "The Messiah, Word of Allah", ar: "المسيح، كلمة الله وروح منه" },
    people: { fr: "Les enfants d'Israël", en: "The Children of Israel", ar: "بنو إسرائيل" },
    story: {
      fr: "Né de la vierge Maryam sans père, 'Îsâ parla dès le berceau pour innocenter sa mère : « Je suis le serviteur d'Allah ». Il reçut l'Évangile, guérit l'aveugle-né et le lépreux et ressuscita les morts par la permission d'Allah. Ils ne l'ont ni tué ni crucifié : Allah l'a élevé vers Lui, et il annonça un messager nommé Aḥmad.",
      en: "Born of the virgin Maryam without a father, 'Isa spoke from the cradle to clear his mother: “I am the servant of Allah”. He received the Gospel, healed the blind and the leper and raised the dead by Allah's leave. They neither killed nor crucified him: Allah raised him to Himself, and he foretold a messenger named Ahmad.",
      ar: "وُلد من مريم البتول بلا أب، وتكلّم في المهد: إني عبد الله آتاني الكتاب وجعلني نبيًّا. أُوتي الإنجيل، وأبرأ الأكمه والأبرص وأحيا الموتى بإذن الله. وما قتلوه وما صلبوه بل رفعه الله إليه، وبشّر برسول يأتي من بعده اسمه أحمد.",
    },
    lessons: [
      { fr: "Les miracles viennent d'Allah, pas du prophète.", en: "Miracles come from Allah, not the prophet.", ar: "المعجزات بإذن الله لا بقوة النبي." },
      { fr: "La pureté de Maryam : un modèle pour tous.", en: "Maryam's purity: a model for all.", ar: "طهارة مريم قدوة للجميع." },
      { fr: "Tous les prophètes annoncent le même message.", en: "All prophets carry the same message.", ar: "الأنبياء دعوتهم واحدة." },
    ],
    ayat: [A(19, 30, "عبد"), A(3, 49, "الاكمه"), A(4, 157, "صلبوه"), A(61, 6, "احمد")],
  },
  {
    id: "muhammad", era: "seal", ar: "مُحَمَّد ﷺ", fr: "Muḥammad ﷺ", en: "Muhammad ﷺ", surah: 47, ulul: true,
    title: { fr: "Le Sceau des prophètes, miséricorde pour les mondes", en: "Seal of the Prophets, mercy to the worlds", ar: "خاتم النبيين ورحمة للعالمين" },
    people: { fr: "L'humanité entière", en: "All of mankind", ar: "الناس كافة" },
    story: {
      fr: "Né orphelin à La Mecque, surnommé « le Digne de confiance », Muḥammad ﷺ reçut la révélation dans la grotte de Ḥirâ' : « Lis ! ». Pendant treize ans il appela à l'unicité malgré les persécutions, puis émigra à Médine où naquit la première communauté. Il revint à La Mecque en pardonnant, et transmit le Coran, dernier message à l'humanité.",
      en: "Born an orphan in Makkah, called “the Trustworthy”, Muhammad ﷺ received revelation in the cave of Hira: “Read!”. For thirteen years he called to Oneness despite persecution, then migrated to Madinah where the first community was born. He returned to Makkah forgiving, and conveyed the Quran, the final message to mankind.",
      ar: "وُلد يتيمًا بمكة ولُقّب بالصادق الأمين، ونزل عليه الوحي في غار حراء: اقرأ. دعا إلى التوحيد ثلاث عشرة سنة رغم الأذى، ثم هاجر إلى المدينة فأقام أول مجتمع مسلم، وفتح مكة عافيًا، وبلّغ القرآن رسالةَ الله الأخيرة للناس.",
    },
    lessons: [
      { fr: "Le bon caractère est la plus grande preuve.", en: "Good character is the greatest proof.", ar: "حسن الخلق أعظم برهان." },
      { fr: "La miséricorde, même envers ceux qui nous ont fait du mal.", en: "Mercy, even to those who harmed us.", ar: "الرحمة حتى بمن آذانا." },
      { fr: "Tout commence par « Lis ! » : la science d'abord.", en: "It all began with “Read!”: knowledge first.", ar: "البداية كانت: اقرأ. العلم أولًا." },
    ],
    ayat: [A(96, 1, "اقرا"), A(33, 40, "خاتم"), A(21, 107, "رحمه"), A(68, 4, "خلق")],
  },
];
