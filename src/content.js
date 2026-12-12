// Bilingual reminders. Every entry: Arabic, transliteration, English, source.

const TAWAKKUL = [
  { ar: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', tr: 'Wa man yatawakkal ʿalā Allāhi fahuwa ḥasbuh', en: 'And whoever relies upon Allah, He is sufficient for him.', ref: 'At-Talaq 65:3' },
  { ar: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', tr: 'Ḥasbunā Allāhu wa niʿmal-wakīl', en: 'Allah is sufficient for us, and He is the best Disposer of affairs.', ref: 'Al Imran 3:173' },
  { ar: 'وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ ۚ عَلَيْهِ تَوَكَّلْتُ', tr: 'Wa mā tawfīqī illā billāh, ʿalayhi tawakkalt', en: 'My success is only through Allah. Upon Him I have relied.', ref: 'Hud 11:88' },
  { ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', tr: 'Fa inna maʿal-ʿusri yusrā', en: 'For indeed, with hardship comes ease.', ref: 'Ash-Sharh 94:5' },
  { ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', tr: 'Lā yukallifu Allāhu nafsan illā wusʿahā', en: 'Allah does not burden a soul beyond what it can bear.', ref: 'Al-Baqarah 2:286' },
  { ar: 'قُل لَّن يُصِيبَنَا إِلَّا مَا كَتَبَ اللَّهُ لَنَا', tr: 'Qul lan yuṣībanā illā mā kataba Allāhu lanā', en: 'Say: nothing will befall us except what Allah has decreed for us.', ref: 'At-Tawbah 9:51' },
  { ar: 'وَعَسَىٰ أَن تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَّكُمْ', tr: 'Wa ʿasā an takrahū shayʾan wa huwa khayrun lakum', en: 'Perhaps you dislike a thing and it is good for you.', ref: 'Al-Baqarah 2:216' },
  { ar: 'اعْقِلْهَا وَتَوَكَّلْ', tr: 'Iʿqilhā wa tawakkal', en: 'Tie your camel, then rely upon Allah — do your part, the outcome is His.', ref: 'Tirmidhi 2517' },
  { ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', tr: 'Lā ḥawla wa lā quwwata illā billāh', en: 'There is no might nor power except with Allah.', ref: 'Bukhari 6384' },
];

const PRAYER_REMINDERS = [
  { ar: 'إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا', tr: 'Innaṣ-ṣalāta kānat ʿalal-muʾminīna kitāban mawqūtā', en: 'Prayer has been decreed upon the believers at fixed times.', ref: 'An-Nisa 4:103' },
  { ar: 'حَافِظُوا عَلَى الصَّلَوَاتِ', tr: 'Ḥāfiẓū ʿalaṣ-ṣalawāt', en: 'Guard strictly your prayers.', ref: 'Al-Baqarah 2:238' },
  { ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', tr: 'Alā bidhikrillāhi taṭmaʾinnul-qulūb', en: 'Verily, in the remembrance of Allah do hearts find rest.', ref: "Ar-Ra'd 13:28" },
  { ar: 'وَأَقِمِ الصَّلَاةَ لِذِكْرِي', tr: 'Wa aqimiṣ-ṣalāta lidhikrī', en: 'And establish prayer for My remembrance.', ref: 'Ta-Ha 20:14' },
  { ar: 'أَرِحْنَا بِهَا يَا بِلَالُ', tr: 'Ariḥnā bihā yā Bilāl', en: 'Give us rest through it, O Bilal.', ref: 'Abu Dawud 4985' },
];

// Short, authentic adhkar (Qur'an and sahih hadith), each with its source. Kept short to fit the status line.
const AZKAR = [
  { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', tr: 'Subḥān Allāhi wa biḥamdih', en: 'Glory be to Allah and His is the praise', ref: 'Muslim 2692' },
  { ar: 'سُبْحَانَ اللَّهِ الْعَظِيمِ', tr: 'Subḥān Allāhil-ʿAẓīm', en: 'Glory be to Allah, the Magnificent', ref: 'Bukhari 6406' },
  { ar: 'الْحَمْدُ لِلَّهِ', tr: 'Al-ḥamdu lillāh', en: 'All praise is for Allah', ref: 'Muslim 223' },
  { ar: 'اللَّهُ أَكْبَرُ', tr: 'Allāhu akbar', en: 'Allah is the Greatest', ref: 'Muslim 2137' },
  { ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', tr: 'Lā ilāha illā Allāh', en: 'None is worthy of worship but Allah', ref: 'Tirmidhi 3383' },
  { ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', tr: 'Lā ḥawla wa lā quwwata illā billāh', en: 'No might nor power except with Allah', ref: 'Bukhari 6384' },
  { ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', tr: 'Astaghfirullāha wa atūbu ilayh', en: 'I seek Allah’s forgiveness and repent to Him', ref: 'Bukhari 6307' },
  { ar: 'رَبِّ زِدْنِي عِلْمًا', tr: 'Rabbi zidnī ʿilmā', en: 'My Lord, increase me in knowledge', ref: 'Ta-Ha 20:114' },
  { ar: 'رَبِّ اشْرَحْ لِي صَدْرِي', tr: 'Rabbi-shraḥ lī ṣadrī', en: 'My Lord, expand my chest for me', ref: 'Ta-Ha 20:25' },
  { ar: 'حَسْبِيَ اللَّهُ', tr: 'Ḥasbiya Allāh', en: 'Allah is sufficient for me', ref: 'At-Tawbah 9:129' },
  { ar: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', tr: 'Allāhumma ṣalli ʿalā Muḥammad', en: 'O Allah, send blessings upon Muhammad ﷺ', ref: 'Bukhari 3370' },
  { ar: 'سُبْحَانَ اللَّهِ', tr: 'Subḥān Allāh', en: 'Glory be to Allah', ref: 'Muslim 2137' },
  { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ', tr: 'Subḥān Allāhi wa biḥamdihi ʿadada khalqih', en: 'Glory and praise be to Allah, as many as His creation', ref: 'Muslim 2726' },
  { ar: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', tr: 'Ḥasbunā Allāhu wa niʿmal-wakīl', en: 'Allah is sufficient for us, the best Disposer of affairs', ref: 'Al Imran 3:173' },
  { ar: 'تَوَكَّلْتُ عَلَى اللَّهِ', tr: 'Tawakkaltu ʿalā Allāh', en: 'I place my trust in Allah', ref: 'Abu Dawud 5095' },
  { ar: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ', tr: 'Lā ilāha illā anta subḥānak', en: 'None is worthy of worship but You, glory be to You', ref: 'Al-Anbiya 21:87' },
  { ar: 'رَبِّ اغْفِرْ لِي', tr: 'Rabbi-ghfir lī', en: 'My Lord, forgive me', ref: 'Ibn Majah 897' },
  { ar: 'رَبَّنَا تَقَبَّلْ مِنَّا', tr: 'Rabbanā taqabbal minnā', en: 'Our Lord, accept from us', ref: 'Al-Baqarah 2:127' },
  { ar: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ', tr: 'Rabbi innī limā anzalta ilayya min khayrin faqīr', en: 'My Lord, I am in need of whatever good You send me', ref: 'Al-Qasas 28:24' },
  { ar: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَىٰ دِينِكَ', tr: 'Yā Muqallibal-qulūb, thabbit qalbī ʿalā dīnik', en: 'O Turner of hearts, keep my heart firm on Your religion', ref: 'Tirmidhi 2140' },
  { ar: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', tr: 'Allāhumma innaka ʿAfuwwun tuḥibbul-ʿafwa faʿfu ʿannī', en: 'O Allah, You pardon and love to pardon, so pardon me', ref: 'Tirmidhi 3513' },
  { ar: 'اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ', tr: 'Allāhumma aʿinnī ʿalā dhikrika wa shukrika wa ḥusni ʿibādatik', en: 'O Allah, help me remember You, thank You and worship You well', ref: 'Abu Dawud 1522' },
];

// Encouragement for the status line: patience, hope and trust (Qur'an and sahih hadith).
// The dhikr itself lives in the tasbih counter; this line lifts the heart while you work.
// Kept short to fit one status-line row.
const ENCOURAGEMENT = [
  { ar: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', tr: 'Inna Allāha maʿaṣ-ṣābirīn', en: 'Allah is with the patient', ref: 'Al-Baqarah 2:153' },
  { ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', tr: 'Fa inna maʿal-ʿusri yusrā', en: 'With hardship comes ease', ref: 'Ash-Sharh 94:5' },
  { ar: 'فَصَبْرٌ جَمِيلٌ', tr: 'Fa ṣabrun jamīl', en: 'So patience is most beautiful', ref: 'Yusuf 12:18' },
  { ar: 'وَاصْبِرْ وَمَا صَبْرُكَ إِلَّا بِاللَّهِ', tr: 'Waṣbir wa mā ṣabruka illā billāh', en: 'Be patient; your patience is only by Allah', ref: 'An-Nahl 16:127' },
  { ar: 'وَبَشِّرِ الصَّابِرِينَ', tr: 'Wa bashshiriṣ-ṣābirīn', en: 'Give good news to the patient', ref: 'Al-Baqarah 2:155' },
  { ar: 'لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا', tr: 'Lā taḥzan inna Allāha maʿanā', en: 'Do not grieve; Allah is with us', ref: 'At-Tawbah 9:40' },
  { ar: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا', tr: 'Wa lā tahinū wa lā taḥzanū', en: 'Do not weaken and do not grieve', ref: 'Al Imran 3:139' },
  { ar: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ', tr: 'Lā taqnaṭū min raḥmatillāh', en: 'Never despair of Allah’s mercy', ref: 'Az-Zumar 39:53' },
  { ar: 'إِنَّ رَحْمَتَ اللَّهِ قَرِيبٌ مِّنَ الْمُحْسِنِينَ', tr: 'Inna raḥmatallāhi qarīb', en: 'Allah’s mercy is near to those who do good', ref: "Al-A'raf 7:56" },
  { ar: 'إِنَّ اللَّهَ لَا يُضِيعُ أَجْرَ الْمُحْسِنِينَ', tr: 'Lā yuḍīʿu ajral-muḥsinīn', en: 'Allah never lets good work go to waste', ref: 'At-Tawbah 9:120' },
  { ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', tr: 'Lā yukallifu Allāhu nafsan illā wusʿahā', en: 'No soul is burdened beyond it', ref: 'Al-Baqarah 2:286' },
  { ar: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', tr: 'Wa man yatawakkal ʿalā Allāh', en: 'Rely on Allah; He is enough for you', ref: 'At-Talaq 65:3' },
  { ar: 'وَعَسَىٰ أَن تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَّكُمْ', tr: 'Wa ʿasā an takrahū shayʾan', en: 'You may dislike what is good for you', ref: 'Al-Baqarah 2:216' },
  { ar: 'اعْقِلْهَا وَتَوَكَّلْ', tr: 'Iʿqilhā wa tawakkal', en: 'Do your part, then trust Allah', ref: 'Tirmidhi 2517' },
  { ar: 'احْرِصْ عَلَى مَا يَنْفَعُكَ وَاسْتَعِنْ بِاللَّهِ وَلَا تَعْجَزْ', tr: 'Iḥriṣ ʿalā mā yanfaʿuk', en: 'Strive, seek Allah’s help, never give up', ref: 'Muslim 2664' },
  { ar: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ', tr: 'Aḥabbul-aʿmāli adwamuhā', en: 'Small deeds done steadily are most loved', ref: 'Bukhari 6464' },
  { ar: 'عَجَبًا لِأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ', tr: 'ʿAjaban li-amril-muʾmin', en: 'All of a believer’s affairs are good', ref: 'Muslim 2999' },
  { ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', tr: 'Alā bidhikrillāhi taṭmaʾinnul-qulūb', en: 'Hearts find rest in remembering Allah', ref: "Ar-Ra'd 13:28" },
];

// Duas for the status line, most of all for forgiveness (Qur'an and sahih hadith). Kept short.
const DUAS = [
  { ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', tr: 'Astaghfirullāha wa atūbu ilayh', en: 'I seek Allah’s forgiveness and repent to Him', ref: 'Bukhari 6307' },
  { ar: 'رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ', tr: 'Rabbi-ghfir lī wa tub ʿalayy', en: 'My Lord, forgive me and accept my repentance', ref: 'Abu Dawud 1516' },
  { ar: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', tr: 'Allāhumma innaka ʿAfuwwun', en: 'O Allah, You love to pardon, so pardon me', ref: 'Tirmidhi 3513' },
  { ar: 'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ', tr: 'Rabbanā ẓalamnā anfusanā', en: 'Our Lord, we wronged ourselves; forgive us', ref: "Al-A'raf 7:23" },
  { ar: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', tr: 'Lā ilāha illā anta subḥānak', en: 'None but You, glory be to You; I did wrong', ref: 'Al-Anbiya 21:87' },
  { ar: 'رَبَّنَا اغْفِرْ لَنَا ذُنُوبَنَا وَإِسْرَافَنَا فِي أَمْرِنَا', tr: 'Rabbanā-ghfir lanā dhunūbanā', en: 'Our Lord, forgive us our sins and excesses', ref: 'Al Imran 3:147' },
  { ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً', tr: 'Rabbanā ātinā fid-dunyā ḥasanah', en: 'Our Lord, give us good here and hereafter', ref: 'Al-Baqarah 2:201' },
  { ar: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي', tr: 'Rabbi-shraḥ lī ṣadrī', en: 'My Lord, expand my chest and ease my task', ref: 'Ta-Ha 20:25' },
  { ar: 'رَبِّ زِدْنِي عِلْمًا', tr: 'Rabbi zidnī ʿilmā', en: 'My Lord, increase me in knowledge', ref: 'Ta-Ha 20:114' },
  { ar: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَىٰ دِينِكَ', tr: 'Yā Muqallibal-qulūb', en: 'O Turner of hearts, keep my heart firm', ref: 'Tirmidhi 2140' },
  { ar: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ', tr: 'Rabbi innī limā anzalta ilayya', en: 'My Lord, I need whatever good You send me', ref: 'Al-Qasas 28:24' },
  { ar: 'اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ', tr: 'Allāhumma aʿinnī ʿalā dhikrik', en: 'O Allah, help me remember and thank You', ref: 'Abu Dawud 1522' },
  { ar: 'رَبَّنَا تَقَبَّلْ مِنَّا', tr: 'Rabbanā taqabbal minnā', en: 'Our Lord, accept from us', ref: 'Al-Baqarah 2:127' },
];

// What the status line's ✦ row shows: 'both' (default, taking turns), 'encouragement' or 'duas'.
function words(kind) {
  if (kind === 'encouragement') return ENCOURAGEMENT;
  if (kind === 'duas') return DUAS;
  const out = [];
  for (let i = 0; i < Math.max(ENCOURAGEMENT.length, DUAS.length); i++) {
    if (ENCOURAGEMENT[i]) out.push(ENCOURAGEMENT[i]);
    if (DUAS[i]) out.push(DUAS[i]);
  }
  return out;
}

const PRAYER_NAMES = {
  fajr: { en: 'Fajr', ar: 'الفجر' },
  sunrise: { en: 'Sunrise', ar: 'الشروق' },
  dhuhr: { en: 'Dhuhr', ar: 'الظهر' },
  jumuah: { en: "Jumu'ah", ar: 'الجمعة' },
  asr: { en: 'Asr', ar: 'العصر' },
  maghrib: { en: 'Maghrib', ar: 'المغرب' },
  isha: { en: 'Isha', ar: 'العشاء' },
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];

module.exports = { TAWAKKUL, PRAYER_REMINDERS, AZKAR, ENCOURAGEMENT, DUAS, words, PRAYER_NAMES, pick };
