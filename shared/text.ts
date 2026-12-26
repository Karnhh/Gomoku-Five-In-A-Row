// Line breaks a reader would never make: a number split from what it counts ("5 | ตัว",
// "15 × | 15", "Player | 1"). keepTogether() swaps the plain space in those spots for a
// no-break space (U+00A0), which looks the same but lets the browser break only elsewhere.
// Breaks inside Thai words are left to the browser's own Thai dictionary.
// Japanese has no spaces, and a line may break almost anywhere: there an invisible word joiner
// (U+2060) between the number and its neighbor does the same.

const NBSP = '\u00a0';
const JOINER = '\u2060';
const SOFT_HYPHEN = '\u00ad';
/** letters of the Thai block */
const TH = '\\u0E00-\\u0E7F';
/** Korean syllables */
const KO = '\\uAC00-\\uD7A3';

/** Thai words that count or measure the number before them (Thai has no spaces, so whatever follows is fine) */
const TH_UNITS = 'ตัว|ตา|คน|วินาที|นาที|วิ|ชั้น|จุด|ครั้ง|เม็ด|แถว|ช่อง|แบบ|ข้อ|รอบ|เท่า|ตำแหน่ง|ทาง|ด่าน';
/** English units, as whole words */
const EN_UNITS =
  'ms|s|px|players?|moves?|minutes?|seconds?|stones?|ply|plies|points?|rows?|times|ways?|nodes?|gates?|steps?';

/** "15 × 15", "3 – 8", "۱۵ × ۱۵": the sign and both numbers, in any digits */
const RANGE = /(\p{Nd}) ([×x–-]) (?=\p{Nd})/gu;
/** "10–14", "α–β": a line may not end in the dash */
const TIGHT_RANGE = /([\p{Nd}α]–)(?=[\p{Nd}β])/gu;
/** a number and the unit after it: "5 ตัว", "5 minutes", "1.0 วินาที" (but not "15 ใคร") */
const UNIT_AFTER = new RegExp(`(\\d) (?=(?:${TH_UNITS})|(?:${EN_UNITS})(?![A-Za-z])|%)`, 'g');
/** a word and a short number after it: "Player 1", "ผู้เล่น 8", "관문 2", "Move 21" (not times or decimals) */
const LABEL_NUMBER = new RegExp(`([A-Za-z${TH}${KO}]) (?=\\d{1,3}(?![\\d.,:]))`, 'g');

/** kana and kanji, also in Cantonese */
const JA = '\\u3041-\\u30ff\\u4e00-\\u9fff';
/** "5手", "10⁷⁰年": a number and the counter after it */
const JA_AFTER = new RegExp(`([\\d⁰¹²³⁴-⁹])(?=[${JA}])`, 'g');
/** "第3節", "ゲート1", "約10", in Cantonese "玩家1": a word that ends in katakana or leads up to a number */
const JA_BEFORE = /([第各約さ家\u30a1-\u30ff])(?=\d)/g;
/** counters of two letters, which stay whole too, in Cantonese "5分鐘" */
const JA_COUNTER = /(\d\u2060[手回人か番分])(?=[目所用鐘])/g;
/** "プレイヤー1": a line may end anywhere in Japanese, but on a small button half of this word is no word */
const JA_PLAYER = /プレイヤー(?=\d)/g;

/** Georgian endings joined to Latin letters or digits: "AI-ის", "9-ვე" */
const KA_ENDING = /([\p{Script=Latin}\p{Script=Greek}\p{Nd}]-)(?=[ა-ჰ])/gu;
const KA_LONG_WORD = /[ა-ჰ]{7,}/g;
/** the end of a syllable: the next one starts with the last consonant before a vowel */
const KA_SYLLABLE = /([აეიოუ][^აეიოუ]*?)(?=[^აეიოუ][აეიოუ])/g;

/** Udmurt endings joined to digits or Latin letters: "1-тӥ", "MAX-лы"; and "5 вамыш": what a number counts */
const UDM_ENDING = /([\p{Script=Latin}\p{Script=Greek}\p{Nd}⁰¹²³⁴-⁹)]-)(?=\p{Script=Cyrillic})/gu;
const UDM_AFTER = /([\p{Nd}⁰¹²³⁴-⁹]) (?=\p{Script=Cyrillic})/gu;

/** Tigrinya: "5 ኣእማን" and "ኣፍደገ 2", a number with what it counts or numbers */
const TI_UNITS =
  'ካልኢት|ካልኢታት|ደቒቕ|ደቓይቕ|ሰዓታት|ስጉምቲ|ስጉምትታት|ተጻወትቲ|ኣእማን|እምኒ|ነጥብታት|ነጥቢ|ኩርናዓት|ኣፍደገታት|ፈተነታት|ኣቝጽልቲ|መስመራት|ርቡዕ|ዓመት|ዓመታት|ዕጽፊ|ሰባት|ሰሌዳ';
const TI_AFTER = new RegExp(`([\\p{Nd}⁰¹²³⁴-⁹]) (?=(?:${TI_UNITS})(?!\\p{L}))`, 'gu');
const TI_BEFORE = /((?:ተጻዋታይ|ኣፍደገ|ክፋል|ክፋላት|ፈተነ|ዕምቈት|ምዕራፍ|ኣስታት)) (?=\d)/g;

/** Nepali: "५ गोटी" and "जाँच २", a number with what it counts or numbers; and "AI ले", "१५ मा", with its case ending */
const NE_UNITS =
  'सेकेन्ड|सेकेन्डको|सेकेन्डमा|सेकेन्डभित्र|मिनेट|घण्टा|वर्ष|अर्धचाल|अर्धचालभित्र|अर्धचालको|चाल|चालमा|खेलाडी|जना|गोटी|बिन्दु|बिन्दुमा|कुना|कुनाले|जाँच|प्रयास|पात|नोड|रेखा|कोठा|कदम|कदमभित्र|पङ्क्ति|पटक|गुणा|अर्ब|वटा|से';
const NE_ENDINGS = 'ले|लाई|को|का|की|मा|बाट|सँग|सम्म|देखि|भन्दा|मै|कै';
const NE_AFTER = new RegExp(`([\\p{Nd}⁰¹²³⁴-⁹]) (?=(?:${NE_UNITS})(?![\\p{L}\\p{M}]))`, 'gu');
const NE_BEFORE = /((?:खेलाडी|जाँच|खण्ड|प्रयास|गहिराइ|अध्याय|चरण|चाल|करिब)) (?=\p{Nd})/gu;
const NE_ENDING = new RegExp(
  `(^|[\\p{Script=Latin}\\p{Script=Greek}\\p{Nd}⁰¹²³⁴-⁹)”]) (?=(?:${NE_ENDINGS})(?![\\p{L}\\p{M}]))`,
  'gu',
);

/** a mark between two sentences: the first ends with "।" or "᱾", after which a line may end even before a no-break space */
const NE_MARK = /\u00a0[·:](?= )/g;

/** Telugu: "5 పావులు" and "తనిఖీ 2". What a number counts takes endings, so these are the starts of the words */
const TE_UNITS =
  'సె|నిమి|మి\\.సె|గంట|సంవత్స|ప్లేయర్|మంది|ఎత్తు|అంచె|బిందు|పావు|గడి|రెట్లు|కోట్ల|నోడ్|తనిఖీ|మూల|ఆకు|ప్రయత్న|అడుగు|వరుస|అక్షరా|వంతు|భాగా|గీత|నలుపు|తెలుపు';
const TE_AFTER = new RegExp(`([\\p{Nd}⁰¹²³⁴-⁹]) (?=${TE_UNITS})`, 'gu');
const TE_BEFORE =
  /((?:^|[^\p{L}\p{M}])(?:ప్లేయర్|తనిఖీ|ప్రయత్నం|లోతు|ఎత్తు|దశ|అధ్యాయం|భాగాలు|అంశాలు|స్కోరు|సుమారు|దాదాపు|మొత్తం|మొదటి|కనీసం)) (?=\d)/gu;

/** Santali: "᱕ ᱫᱷᱤᱨᱤ" and "ᱡᱟᱸᱪ ᱒", a number with what it counts or numbers */
const SAT_UNITS =
  'ᱠᱷᱮᱞᱚᱸᱰᱤᱭᱟᱹ|ᱢᱤᱱᱤᱴ|ᱥᱮᱠᱮᱱᱰ|ᱜᱷᱚᱱᱴᱟ|ᱪᱟᱞ|ᱫᱷᱟᱯ|ᱴᱩᱰᱟᱹᱜ|ᱫᱷᱤᱨᱤ|ᱠᱚᱴᱷᱟ|ᱜᱩᱱᱟ|ᱥᱮᱨᱢᱟ|ᱱᱳᱰ|ᱡᱟᱸᱪ|ᱫᱷᱟᱣ|ᱠᱚᱬ|ᱥᱟᱠᱟᱢ|ᱛᱷᱟᱨ|ᱪᱤᱠᱤ|ᱯᱟᱹᱨᱤ|ᱦᱚᱲ|ᱫᱚᱞ|ᱵᱤᱥᱚᱭ|ᱞᱟᱠᱷ|ᱠᱚᱴᱤ|ᱡᱚᱲ|ᱛᱷᱚᱠ|ᱜᱟᱨ|ᱥᱚᱨᱮᱥ';
const SAT_AFTER = new RegExp(`(\\p{Nd}) (?=(?:${SAT_UNITS})(?![\\p{L}\\p{M}]))`, 'gu');
const SAT_BEFORE = /((?:^|[^\p{L}\p{M}])(?:ᱠᱷᱮᱞᱚᱸᱰᱤᱭᱟᱹ|ᱡᱟᱸᱪ|ᱫᱷᱟᱯ|ᱫᱷᱟᱣ|ᱦᱟᱹᱴᱤᱧ|ᱪᱟᱞ|ᱜᱟᱦᱤᱨ|ᱥᱠᱳᱨ|ᱱᱚᱢᱵᱚᱨ|ᱡᱚᱛᱚ)) (?=\p{Nd})/gu;

/** Lai Sue Thai: a letter that another one follows in the same word, with the marks it carries */
const LAISUE_INSIDE =
  /([ก-ฮ\u0e30\u0e32\u0e40-\u0e44](?:[\u0e34-\u0e3a]|\u0e48|\u0e49)*)(?=[ก-ฮ\u0e30\u0e32\u0e40-\u0e44])/g;
/** "๕ ตวว", "๑๐ นาที": what is counted, in its spelling; and "ข้ ๓", "ผู้เหล้น ๑" */
const LAISUE_UNITS = 'ตวว|ตา|คน|วินาที|นาที|วิ|ช้นน|จุด|คร้งง|แถว|ช่อง|เท่า|ด่าน|ปม|ใบ|มุม|เส้น|ปี|รูป';
const LAISUE_AFTER = new RegExp(`(\\p{Nd}) (?=${LAISUE_UNITS})`, 'gu');
const LAISUE_BEFORE = new RegExp(`([${TH}]) (?=[๐-๙]{1,3}(?![๐-๙.,:]))`, 'g');

/** the name of the goal, which reads as one idea: "five in a row", "5 in a row" */
const IN_A_ROW = /\b(five|5) in a row\b/gi;

/** "Black · moves first", in Egyptian also " : ": the mark ends a line, it never starts one */
const LOOSE_MARK = / ([·:])(?= )/g;
/** "ต่าง ๆ": nor does the Thai sign that repeats a word */
const TH_REPEAT = / (?=ๆ)/g;

/** "5 giây", "10⁵ nút": Vietnamese words that count or measure the number before them */
const VI_UNITS =
  'giao điểm|giây|phút|năm|người|nước|quân|nút|lá|lần|góc|cổng|dòng|dãy|ô|bước|triệu|nghìn|tỷ|cách|chỗ|điểm|lượt';
const VI_AFTER = new RegExp(`([\\p{Nd}⁰¹²³⁴-⁹]) (?=(?:${VI_UNITS})(?!\\p{L}))`, 'gu');

/** "30 detik", "5 droe": Acehnese words that count or measure the number before them */
const ACE_UNITS =
  'detik|minèt|jeum|thôn|droe|peumeu’èn|langkah|tapak|titék|simpang|batèe|petak|baréh|garéh|sagoe|haraih|ôn|node|cabeueng|preksa|giliran|go|milyar|juta|asoe';
const ACE_AFTER = new RegExp(`([\\p{Nd}⁰¹²³⁴-⁹]) (?=(?:${ACE_UNITS})(?!\\p{L}))`, 'gu');

/** Polish words of one letter ("w", "i", "z"), which never end a line in print. */
const PL_SHORT = /(^|[^\p{L}\p{N}])((?:[aiouwz] )+)(?=\S)/giu;

/** Lower case and no accents, so "viet" finds "Việt" and "duc" finds "Đức". Thai and Indic vowel signs are kept. */
export const withoutAccents = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd');

/** Glue numbers to their neighbours (and the goal's name together) so a line never breaks inside them. */
export function keepTogether(text: string, lang?: string): string {
  if (lang === 'pl') text = text.replace(PL_SHORT, (_, before, words) => before + words.replace(/ /g, NBSP));
  if (lang === 'ka') text = georgian(text);
  if (lang === 'udm') text = text.replace(UDM_ENDING, `$1${JOINER}`).replace(UDM_AFTER, `$1${NBSP}`);
  if (lang === 'ne') text = text.replace(NE_ENDING, `$1${NBSP}`);
  if (lang === 'th-x-laisue') text = laiSueThai(text);
  if (/in a row/i.test(text)) text = text.replace(IN_A_ROW, (m) => m.replace(/ /g, NBSP));
  text = text.replace(TIGHT_RANGE, `$1${JOINER}`).replace(LOOSE_MARK, `${NBSP}$1`).replace(TH_REPEAT, NBSP);
  if (lang === 'ne' || lang === 'sat') text = text.replace(NE_MARK, `${JOINER}$&`);
  if (!/\p{Nd}/u.test(text)) return text;
  text = text.replace(RANGE, `$1${NBSP}$2${NBSP}`).replace(UNIT_AFTER, `$1${NBSP}`).replace(LABEL_NUMBER, `$1${NBSP}`);
  if (lang === 'ti') text = text.replace(TI_AFTER, `$1${NBSP}`).replace(TI_BEFORE, `$1${NBSP}`);
  if (lang === 'ne') text = text.replace(NE_AFTER, `$1${NBSP}`).replace(NE_BEFORE, `$1${NBSP}`);
  if (lang === 'sat') text = text.replace(SAT_AFTER, `$1${NBSP}`).replace(SAT_BEFORE, `$1${NBSP}`);
  if (lang === 'te') text = text.replace(TE_AFTER, `$1${NBSP}`).replace(TE_BEFORE, `$1${NBSP}`);
  if (lang === 'vi') text = text.replace(VI_AFTER, `$1${NBSP}`);
  if (lang === 'ace') text = text.replace(ACE_AFTER, `$1${NBSP}`);
  const join = `$1${JOINER}`;
  if (lang === 'ja') text = text.replace(JA_PLAYER, (word) => [...word].join(JOINER));
  return text.replace(JA_AFTER, join).replace(JA_BEFORE, join).replace(JA_COUNTER, join);
}

/**
 * No browser knows where to divide a Georgian word. Soft hyphens (U+00AD) mark the places, two letters
 * from either end at least; i18n/georgian.css says which parts of a page may use them.
 */
function georgian(text: string): string {
  return text
    .replace(KA_ENDING, `$1${JOINER}`)
    .replace(KA_LONG_WORD, (word) =>
      word.replace(KA_SYLLABLE, (part, _, start: number) => (start + part.length < 2 ? part : part + SOFT_HYPHEN)),
    );
}

/**
 * A browser's Thai dictionary does not know the spelling of the Sukhothai age and would divide words
 * anywhere. The texts mark the gaps between words themselves (U+200B); nothing else may be a gap.
 */
function laiSueThai(text: string): string {
  return text
    .replace(LAISUE_AFTER, `$1${NBSP}`)
    .replace(LAISUE_BEFORE, `$1${NBSP}`)
    .replace(LAISUE_INSIDE, `$1${JOINER}`);
}

/** The same text with ordinary spaces again, for searching and comparing. */
export const plainSpaces = (text: string): string => text.replace(/\u00a0/g, ' ').replace(/[\u2060\u00ad]/g, '');
