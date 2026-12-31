// What single languages add to the line breaks of keepTogether() in text.ts: the words that count or number
// something, the endings that belong to a number, and where a word may be divided. Most languages need only
// `counted` and `labeled`, some nothing at all.

/** A space that no line ends in. It looks like any other. */
export const NBSP = '\u00a0';
/** An invisible mark between two characters that no line may divide. */
export const JOINER = '\u2060';
/** An invisible mark where a word may be divided. */
const SOFT_HYPHEN = '\u00ad';
/** An invisible mark where a line may end without a hyphen. */
const GAP = '\u200b';

type Replace = (match: string, ...groups: (string | number)[]) => string;
/** What to look for and what to put there, as for String.replace(). */
export type Rule = readonly [pattern: RegExp, replacement: string | Replace];

/** What one language needs. */
export interface LineRules {
  /** For every text, after all other rules: the marks inside a word would hide it from them. */
  words?: readonly Rule[];
  /** For a text with a number in it, after the rules for all languages. */
  numbers?: readonly Rule[];
  /** Its sentences end in a mark of their own, "।", "᱾" or "⸼", after which a line may end even before a no-break space. */
  ownFullStop?: true;
}

/** Digits of any script, also raised ones: 10⁵. */
const DIGIT = '[\\p{Nd}⁰¹²³⁴-⁹]';
/** Where a word starts and ends. A vowel sign is a mark (\p{M}), not a letter. */
const START = '(?:^|[^\\p{L}\\p{M}])';
const END = '(?![\\p{L}\\p{M}])';

/** Swaps the space behind what the pattern catches for one that never breaks. */
const tie = (pattern: string | RegExp): Rule => [new RegExp(pattern, 'gu'), `$1${NBSP}`];
/** Joins what the pattern catches to what follows without a space. */
const join = (pattern: RegExp): Rule => [pattern, `$1${JOINER}`];

/** "5 stones": a number stays with the words that count or measure it. */
const counted = (words: string): Rule => tie(`(${DIGIT}) (?=(?:${words})${END})`);
/** The same by the first letters of the words, for a language that puts many endings behind them. */
const countedByStem = (stems: string): Rule => tie(`(${DIGIT}) (?=${stems})`);
/** "Player 1": a number stays with the words that it numbers. */
const labeled = (words: string): Rule => tie(`(${START}(?:${words})) (?=\\p{Nd})`);

/** The end of a Georgian syllable: the next one starts with the last consonant before a vowel. */
const KA_SYLLABLE = /([აეიოუ][^აეიოუ]*?)(?=[^აეიოუ][აეიოუ])/g;

/** Samoan, with its marks or without. */
const SAMOAN: LineRules = {
  numbers: [
    counted('px|ms|sekone|minute|it[ūu]l[āa]|tausaga|laina|uliuli|paʻ?epaʻ?e|maʻ?a|pona|lau|laʻ?asaga|taumafaiga'),
    labeled('[Ee]|[Ll]e|[Tt]oʻ?a|[Tt]aʻ?alo|[Ss]iaki|[Vv]aega|[Tt]aumafaiga|[Mm]aga|[Mm]ataupu|[Ll]oloto|mamafa|tau'),
  ],
};

/** Tamazight: a number is joined to what it counts by a little word, "5 n imurarn". */
const tamazight = (of: string, labels: string): LineRules => ({
  numbers: [[new RegExp(`(${DIGIT}) ${of} (?=\\p{L})`, 'gu'), `$1${NBSP}${of}${NBSP}`], labeled(labels)],
});

/** Kapampangan joins a number to what it counts by a little word, "5 a batu". */
const KAPAMPANGAN: LineRules = {
  numbers: [[new RegExp(`(${DIGIT}) a (?=\\p{L})`, 'gu'), `$1${NBSP}a${NBSP}`], counted('px|ms|s|min')],
};

/** Tumbuka puts a number behind its noun, "malibwe 5"; it is spelled with c and ŵ or, in the older way, with ch and b. */
const TUMBUKA: LineRules = {
  numbers: [
    counted('sek|ms|px|biliyoni|zose|ghose'),
    labeled(
      '[Mm]asekondi|[Ss]ekondi|[Mm]aminiti|[Mm]aora|[Vv]yaka|[Mm]useŵeri|[Mm]useberi|[Ŵŵ]aseŵeri|[Bb]aseberi|[Mm]asitepe|[Ss]itepe|[Mm]alibwe|[Mm]alo|[Mm]akona|[Mm]ahamba|[Mm]anodi|[Vv]ipata|[Cc]h?ipata|[Vv]igaŵa|[Vv]igaba|[Cc]h?igaŵa|[Cc]h?igaba|[Kk]uyezga|[Kk]uzama|[Mm]izere|[Mm]apointi|[Mm]utu|[Nn]khani|[Uu]nandi|ghafipa|ghatuŵa|ghatuba|pafupifupi|kujumpha|kufika pa|kufuma pa|pa|na|ka|ya|gha|mu|ni|b =|m =|k =',
    ),
  ],
};

/** Tibetan has a dot behind every syllable, and a line may end there, but not between a word and its number. */
const TIBETAN: LineRules = { words: [tie(/(\u0f0b) (?=[\p{Nd}༠-༩~])/u)] };

// Safari before 16.4 cannot read a pattern that looks behind, "(?<=…)", and would not open the site at all.
// So these rules look at the text before a place themselves.

/** What a replace function gets last: where the match is, and the whole text. */
const placeOf = (found: readonly (string | number)[]) => {
  const [at, whole] = found.slice(-2);
  return { at: Number(at), whole: String(whole) };
};

/** A number stays with the word in front of it. */
const WITH_LAST = tie(/([\p{L}\p{M}]) (?=\p{Nd})/u);
/**
 * For a text whose words are not listed here: a number stays with the words on both sides. Behind `labels` it only
 * stays with the label, so that a button can divide "Ludanto 1 | unue".
 */
function bothSides(labels?: string): LineRules {
  const withNext = tie(`(${DIGIT}) (?=\\p{L})`);
  if (!labels) return { numbers: [withNext, WITH_LAST] };
  // also in front of the last digit of "12" and of "0/3"
  const labelBefore = new RegExp(`(?:${labels})[ ${NBSP}][\\p{Nd}/]*$`, 'u');
  const unlessLabeled: Replace = (match, digit, ...rest) => {
    const { at, whole } = placeOf(rest);
    return labelBefore.test(whole.slice(0, at)) ? match : digit + NBSP;
  };
  return { numbers: [[withNext[0], unlessLabeled], WITH_LAST] };
}
const BOTH_SIDES = bothSides();
/** The same for a script with a full stop of its own. */
const SENTENCES: LineRules = { ...BOTH_SIDES, ownFullStop: true };

/** More of a text than any pattern for the place between two syllables looks at, on either side. */
const REACH = 12;
/** Names that look like words with syllables, but are never divided. */
const NAMES = new Set(['Continuity', 'TypeScript']);
/** What ends in front of such a place, and what starts behind it. */
type Place = readonly [before: string, behind: string];

/**
 * The end of a text. "$" says the same, but Chrome 146 and its relatives (V8 14.6) then miss a letter of the old scripts,
 * which has two code units.
 */
const LAST = '(?![^])';

/** The letters on both sides of a place. */
const wordAround = (start: string, end: string): string =>
  (/\p{L}*$/u.exec(start)?.[0] ?? '') + (/^\p{L}*/u.exec(end)?.[0] ?? '');

/** Soft hyphens between two syllables. `inside` are two letters that write one sound: "pa-ngaran", not "pan-garan". */
function between(places: readonly Place[], inside = '(?!)'): Rule {
  const patterns = places.map(([before, behind]) => [
    new RegExp(`(?:${before})${LAST}`, 'iu'),
    new RegExp(`^(?:${behind})`, 'iu'),
  ]);
  const oneSound = new RegExp(`^(?:${inside})$`, 'iu');
  const divide: Replace = (_, ...found) => {
    const { at, whole } = placeOf(found);
    if (oneSound.test(whole.slice(at - 1, at + 1))) return '';
    const [start, end] = [whole.slice(Math.max(0, at - REACH), at), whole.slice(at, at + REACH)];
    if (NAMES.has(wordAround(start, end))) return '';
    return patterns.some(([before, behind]) => before.test(start) && behind.test(end)) ? SOFT_HYPHEN : '';
  };
  return [new RegExp(`(?=${places.map(([, behind]) => behind).join('|')})`, 'giu'), divide];
}

/** Words of one letter, as "w", "i" and "z" in Polish, never end a line in print. */
const notLast = (letters: string): Rule => [
  new RegExp(`(^|[^\\p{L}\\p{N}])((?:[${letters}] )+)(?=\\S)`, 'giu'),
  (_, before, words) => before + String(words).replaceAll(' ', NBSP),
];

/** A dash between two parts of a sentence never starts a line. */
const DASH_LAST: Rule = [/ (?=[—–] )/g, NBSP];

/** Languages that put endings upon endings: long words may be divided between syllables, three signs from either end. */
const divided = (rule: Rule, labels?: string): LineRules => ({ ...bothSides(labels), words: [rule] });
/** Behind a vowel or a vowel and a consonant, in front of one consonant with its vowel. */
const syllables = (vowels: string, consonant = `[^${vowels}\\P{L}]`, inside?: string): Rule =>
  between([[`[\\p{L}’]{2}[${vowels}](?:${consonant})?`, `${consonant}[${vowels}][\\p{L}’]`]], inside);
/** A stroke in front of a word says "not" in Nuer. A browser would let a line end behind it. */
const NUER: LineRules = { ...BOTH_SIDES, words: [join(/((?:^|[\s“(])\/)(?!api)(?=\p{L})/gu)] };
/** In front of a letter of Basahan that has its vowel, two signs or more from either end. */
const BASAHAN_SYLLABLE = between([['[\\u1700-\\u1714]{3}', '[\\u1700-\\u1711](?!\\u1714)[\\u1700-\\u1714]']]);
/** The same in Sundanese letters, where ᮪ takes the vowel away. */
const SUNDANESE_SYLLABLE = between([
  ['[\\u1b80-\\u1baf]{3}', '[\\u1b83-\\u1ba0\\u1bae\\u1baf](?!\\u1baa)[\\u1b80-\\u1baf]'],
]);
/** In front of a Javanese letter that has its vowel, but not of one that hangs below another. */
const CACARAKAN_SYLLABLE = between([
  ['[\\ua980-\\ua9c0]{2}[\\ua980-\\ua9bf]', '[\\ua984-\\ua9b2](?!\\ua9c0)[\\ua980-\\ua9bf]'],
]);
/** In front of an Old Turkic consonant whose vowel is written, two letters or more from either end. */
const OLD_TURKIC_SYLLABLE = between([['[𐰀-𐱈]{3}', '(?![𐰁𐰂𐰄𐰅𐰆𐰈])[𐰀-𐱈][𐰁𐰂𐰄𐰅𐰆𐰈]']]);
/** Between any two signs of the Cypriot syllabary, two or more from either end. */
const CYPRIOT_SYLLABLE = between([['[𐠀-𐠿]{2}', '[𐠀-𐠿]{2}']]);
/** In front of a syllable of Inuktitut, not of the small sign that closes one. */
const INUKTITUT_SYLLABLE = between([['[\\u1400-\\u167f]{3}', '(?![ᑉᑦᒃᒡᒻᓐᔅᓪᔾᕝᕐᖅᖕᖖᖦᕼ])[\\u1400-\\u167f]{2}']]);
/** Behind a vowel, or behind one of two consonants. "rr", "ts", "tx" and "tz" are one consonant. */
const BASQUE_SYLLABLE = between([['\\p{L}{2}[aeiou][nszlr]?', '(?:t[sxz]|rr|[^aeiou\\P{L}])[aeiou]\\p{L}']], 'll|rr');
/** A letter or a vowel sign of an Indian script: names in Latin letters stay whole. */
const INDIAN_SIGN = '(?![a-z])[\\p{L}\\p{M}]';
/** Takes the vowel of a letter away: in Devanagari, Kannada, Malayalam, Sinhala, Modi and the old scripts of Sanskrit. */
const VIRAMA = '[\\u094d\\u0ccd\\u0d4d\\u0dca\\u200d\\u{1163f}\\u{11046}\\u{111c0}\\u{1134d}\\u{115bf}\\u{119e0}]';
/** Behind a sign that no other one joins from below, in front of a letter with its vowel. */
const AKSHARA = between([
  [`(?:${INDIAN_SIGN}){2}(?!${VIRAMA})${INDIAN_SIGN}`, `(?![\\u0d7a-\\u0d7f]|\\p{M})(?:${INDIAN_SIGN}){3}`],
]);
/** Behind a vowel, or behind one of two consonants. A doubled letter or one with an h is one consonant. */
const KONKANI_SYLLABLE = between([
  ['[\\p{L}’]{2}[aeiou]', '(?:ll|nn|tth?|ddh?|[^aeiou’\\P{L}]h?)[aeiou][\\p{L}’]+'],
  ['[\\p{L}’]{2}[aeiou](?:ll|nn|[lnrsmkpxvb])', '(?:ll|nn|tth?|ddh?|[^aeiouhy’\\P{L}]h?)[aeiou][\\p{L}’]+'],
]);

/**
 * Braille has no digits of its own, only letters behind the sign ⠼. A number stays with the word that it numbers, or at
 * the end of a text with any word, and a short one that stands behind no such word stays with what it counts.
 */
const braille = (labels: string): Rule[] => [
  tie(`((?:^|[^\\u2801-\\u28ff])⠠?(?:${labels})) (?=⠼)`),
  tie(/([\u2801-\u28ff]) (?=\u283c[\u2801-\u28ff]{1,5}$)/u),
  tie(`((?:^|[^\\u2801-\\u28ff${NBSP}])⠼[\\u2801-\\u28ff]{1,2}) (?=[\\u2801-\\u28ff])`),
  // no browser knows that a line may end behind this hyphen
  [/([⠁-⠽]⠤)(?=(?!⠼)[⠁-⠽⠠])/gu, `$1${GAP}`],
];
const [BRAILLE_VOWEL, BRAILLE_CONSONANT] = ['[⠁⠑⠊⠕⠥]', '(?:[⠞⠎⠉⠏]⠓|[⠃⠉⠙⠋⠛⠓⠚⠅⠇⠍⠝⠏⠟⠗⠎⠞⠧⠺⠭⠵])'];
/** Behind a vowel, or behind one of two consonants, but not in a number. */
const BRAILLE_SYLLABLE = between(
  [
    [
      `(?:^|[^\\u2801-\\u28ff])(?:(?!⠼)[\\u2801-\\u28ff])+[⠁-⠽]${BRAILLE_VOWEL}${BRAILLE_CONSONANT}?`,
      `${BRAILLE_CONSONANT}${BRAILLE_VOWEL}[⠁-⠽]`,
    ],
  ],
  '[⠞⠎⠉⠏]⠓',
);

/** Behind a vowel. What starts a Bemba syllable may be a nasal, a consonant and a glide: "i-nta-mpu-lo", "ama-lwe". */
const BEMBA_SYLLABLE = between([['\\p{L}{2}[aeiou]', '[nm]?(?:sh|[^aeiou\\P{L}])[wy]?[aeiou]\\p{L}']]);
/** Behind a vowel: every Swahili syllable is open, and its consonants go together, "wa-nda", "u-ngwe". */
const SWAHILI_SYLLABLE = between([['\\p{L}{2}[aeiou]', '[^aeiou\\P{L}]{1,3}[aeiou]\\p{L}']]);
/** Behind a vowel, or behind the consonant that closes the syllable. "tl", "tz", "ch", "hu" and "qu" are one sound. */
const NAHUATL_SYLLABLE = between(
  [['\\p{L}{2}[aeiouí](?:t[lz]|ch|[^aeiouíhq\\P{L}])?', '(?:t[lz]|ch|[hq]u|[^aeiouíhq\\P{L}])[aeiouí]\\p{L}']],
  't[lz]|ch|[hq]u',
);

/** In front of the vowel of an ending, as Icelandic does it: "ferðar-innar". Two consonants may be the seam of a compound. */
const ICELANDIC_SYLLABLE = between([
  ['\\p{L}{2}[aáeéiíoóuúyýæö](?:([^aáeéiíoóuúyýæö\\P{L}])\\1|[^aáeéiíoóuúyýæö\\P{L}])', '[aiu]\\p{L}{2}'],
]);

/**
 * Behind a vowel, or behind one of two consonants. The soft sign belongs to a vowel, "хьаьрк", and the palochka and the
 * signs belong to a consonant, "тӀ", "къ", "кхь".
 */
const CHECHEN_CONSONANT = '(?:кх|[^аеёиоуыэюяьъӀ\\P{L}])[ьъӀ]?';
const CHECHEN_SYLLABLE = between(
  [[`\\p{L}{2}[аеёиоуыэюя]ь?(?:${CHECHEN_CONSONANT})?`, `${CHECHEN_CONSONANT}[аеёиоуыэюя]\\p{L}`]],
  'кх|\\p{L}[ьъӀ]',
);
/** Behind a vowel, or behind one of two consonants. "дз" and "дж" are one sound, and "ь" stays with its consonant. */
const BELARUSIAN_SYLLABLE = syllables('аеёіоуыэюя', '(?:д[зж]|[^аеёіоуыэюяь\\P{L}])ь?', 'д[зж]|\\p{L}ь');
/** Behind a vowel, or behind the consonant that closes the syllable. "ch" and "ll" are one sound. */
const QUECHUA_SYLLABLE = syllables('aiueoáéíóú', '(?:ch|ll|[^aiueoáéíóú\\P{L}])', 'ch|ll');

/** Sanskrit has long words, and a dash that never starts a line. */
const sanskrit = (labels: string): LineRules => ({
  ...bothSides(labels),
  words: [DASH_LAST, AKSHARA],
  ownFullStop: true,
});

/** Konkani in Devanagari. */
const KONKANI: LineRules = {
  // a case ending behind Latin letters: "AI क", "MAX चे"
  words: [tie(`([\\p{Script=Latin}\\p{Script=Greek}]) (?=(?:क|न|चो|ची|चें|चे|च्यो|चीं|च्या|चेर|हाका|हातूंत)${END})`)],
  numbers: [
    countedByStem(
      'सेकंद|मिनट|वरां|वर्सा|खेळगड|जाण|चाल|अर्दचाल|बिंदू|फातर|काळ|धव|कोन|तपास|यत्न|पान|गांठ|रेग|वळ|चवकोन|पटीन|पांवड|विशय|अब्ज|पाळ|अक्षर|क्रम|सगळ्यांत',
    ),
    labeled('खेळगडो|तपासणी|यत्न|भाग|चाल|पांवडो|प्रकरण|खोलाय|खोलाये|गूण|सुमार|विशय|पयल्यो|पयली|आनी|उणे|परस|मदलीं|सगळ्या|फकत'),
  ],
};

/** Dutch, also with its long s. */
const DUTCH: LineRules = {
  numbers: [
    counted(
      '[sſ]|min|m[sſ]|px|[sſ]econden|[sſ]econde|minuten|uur|jaar|[sſ]peler[sſ]?|zetten|zet|halve|punten|punt|[sſ]tenen|[sſ]teen|zwarte?|witte?|hoeken|regel[sſ]|lijnen|poorten|poging|pogingen|[sſ]tappen|knopen|bladeren|keer|teken[sſ]|onderwerpen|onderwerp|miljard|beurten|beurt|puntenparen|vak|druk',
    ),
    labeled(
      '[Ss]peler|[Pp]oort|[Pp]oging|[Dd]elen|[Dd]eel|[Hh]oofd[sſ]tuk|[Dd]iepte|[ſs]core|[Vv]ork|[Ss]tap|ongeveer|hoogſten[sſ]|hoogstens|minſten[sſ]|minstens|binnen|ruim|alle|onderwerpen|waarde',
    ),
  ],
};

/** By the code of the language; one that is not here needs only the rules for all languages. */
export const LINE_RULES: Partial<Record<string, LineRules>> = {
  ace: {
    numbers: [
      counted(
        'detik|minèt|jeum|thôn|droe|peumeu’èn|langkah|tapak|titék|simpang|batèe|petak|baréh|garéh|sagoe|haraih|ôn|node|cabeueng|preksa|giliran|go|milyar|juta|asoe',
      ),
    ],
  },
  ar: {
    numbers: [
      counted(
        'ث|ثانية|ثوانٍ|دقائق|ساعة|سنة|لاعبين|متفرج|متفرجين|متفرجًا|نقلة|نقلات|نقطة|نقاط|خطوة|خطوات|قطعة|قطع|سوداء|بيضاء|زوايا|سطرًا|خطًا|بوابات|محاولات|محاولة|عقدة|أوراق|مرة|مللي|بكسل|موضوع|موضوعًا|مواضيع|مليار|أحرف|أزواج|إلى',
      ),
      labeled(
        '[وال]*(?:لاعب|بوابة|قسم|قسمين|أقسام|محاولة|نقلة|مرحلة|فصل|عمق|ورقة|مواضيع)|إلى|من|نحو|في|أفضل|كل|على|مع|أكثر من',
      ),
    ],
  },
  'th-Brai': { words: braille('⠋⠇⠔⠝|⠙⠔⠡⠝') },
  'en-Brai': {
    words: [
      ...braille('⠏⠇⠁⠽⠑⠗|⠛⠁⠞⠑|⠎⠞⠑⠏|⠞⠗⠽|⠎⠑⠉⠞⠊⠕⠝|⠉⠓⠁⠏⠞⠑⠗'),
      [/⠞⠗⠁⠝⠎(?=⠇)|⠥⠝(?=⠅⠝)/gu, `$&${SOFT_HYPHEN}`],
      BRAILLE_SYLLABLE,
    ],
  },
  'el-Latn': divided(syllables('aeiouyáéíóúýïü', '(?:th|ch|ps|[^aeiouyáéíóúýïü\\P{L}])', 'th|ch|ps'), '[Pp]aiktis'),
  'ky-Arab': BOTH_SIDES,
  'fa-Latn': bothSides('[Bb]azikone'),
  'bal-Latn': bothSides('[Ll]èbòk'),
  'ur-Deva': { ...bothSides('खिलाड़ी'), ownFullStop: true },
  'ka-Geok': {
    // endings joined to Latin letters or digits, as in the usual letters
    words: [
      join(/([\p{Script=Latin}\p{Script=Greek}\p{Nd}]-)(?=[ⴀ-ⴥ])/gu),
      between([['[Ⴀ-Ⴥⴀ-ⴥ]{2}[ⴀⴄⴈⴍⴓ][^ⴀⴄⴈⴍⴓ\\P{L}]*', '[^ⴀⴄⴈⴍⴓ\\P{L}][ⴀⴄⴈⴍⴓ][ⴀ-ⴥ]']]),
    ],
  },
  'bm-Latn': bothSides('[Tt]ulonkɛla'),
  'ha-Arab': bothSides('طَنْ وَاسَا'),
  'hi-Latn': bothSides('[Kk]hilaadi'),
  // endings joined to digits, short names or a quotation: "8-er", "MAX-er"
  'bn-Latn': { ...bothSides('[Kk]heloyar'), words: [join(/([\p{Lu}\p{Nd}⁰¹²³⁴-⁹)”]-)(?=\p{Ll})/gu)] },
  'mai-Tirh': SENTENCES,
  'sa-Latn': {
    ...bothSides('krīḍakaḥ|parīkṣā|prayatnaḥ|bhāgaḥ|bhāge|adhyāyaḥ|padam|gahanatā'),
    words: [DASH_LAST, syllables('aāiīuūeoṛṝ', '(?:[kgcjṭḍtdpb]h|[^aāiīuūeoṛṝ\\P{L}])', '[kgcjṭḍtdpb]h')],
  },
  'tcy-Tutg': bothSides('𑎔𑏇𑎨𑏐𑎨𑎻𑎥𑎸𑎬𑏎'),
  'sat-Latn': bothSides('[Kk]helõḍiyạ'),
  'sat-Beng': { ...bothSides('খেলঁডিয়া'), ownFullStop: true },
  'sat-Deva': { ...bothSides('खेलँडिया़'), ownFullStop: true },
  'sat-Orya': { ...bothSides('ଖେଲଁଡିୟା'), ownFullStop: true },
  'su-Sund': divided(SUNDANESE_SYLLABLE, 'ᮕᮙᮆᮔ᮪'),
  'su-Java': { ...divided(CACARAKAN_SYLLABLE, 'ꦥꦩꦌꦤ꧀'), ownFullStop: true },
  'zh-Bopo': {
    ...bothSides('ㄐㄧㄚ'),
    words: [
      join(/(˙)(?=[ㄅ-ㄩ])/g), // the light tone stands in front of its syllable
      // Safari would divide a syllable rather than end a line behind one of these
      [/([，、。；：？！」）])(?=[ㄅ-ㄩ˙\d「（])/g, `$1${GAP}`],
      [/([ㄅ-ㄩˊˇˋ])(?=[「（])/g, `$1${GAP}`],
    ],
  },
  'id-Arab': bothSides('ڤماءين'),
  'sw-Arab': bothSides('مْچٖزَاجِ'),
  'mr-Modi': divided(AKSHARA, '𑘏𑘹𑘯𑘰𑘚𑘳'),
  'sa-Sinh': sanskrit('ක්‍රීඩකඃ'),
  'sa-Gran': sanskrit('𑌕𑍍𑌰𑍀𑌡𑌕𑌃'),
  'sa-Nand': sanskrit('𑦮𑧠𑧈𑧓𑦺𑦮𑧟'),
  'sa-Shrd': sanskrit('𑆑𑇀𑆫𑆵𑆝𑆑𑆂'),
  'sa-Sidd': sanskrit('𑖎𑖿𑖨𑖱𑖚𑖎𑖾'),
  'sa-Brah': sanskrit('𑀓𑁆𑀭𑀻𑀟𑀓𑀂'),
  'mai-Newa': SENTENCES,
  'bn-Sylo': { ...bothSides('ꠈꠦꠟꠧꠀꠠ'), ownFullStop: true },
  'gu-Khoj': { ...bothSides('𑈉𑈰𑈧𑈬𑈖𑈮'), ownFullStop: true },
  'mk-Glag': divided(syllables('ⰰⰵⰹⱁⱆ'), '[Ⰹⰹ]ⰳⱃⰰⱍ'),
  'got-Goth': divided(syllables('𐌰𐌴𐌹𐍉𐌿'), '𐌻𐌰𐌹𐌺𐌰𐌽𐌳𐍃'),
  'en-Dsrt': bothSides('[𐐑𐐹]𐑊𐐩𐐲𐑉'),
  'ky-Orkh': { ...divided(OLD_TURKIC_SYLLABLE, '𐰆𐰗𐰆𐰣𐰳𐰆'), ownFullStop: true },
  'fa-Mani': { ...bothSides('𐫁𐫀𐫉𐫏𐫐𐫗'), ownFullStop: true },
  'el-Cprt': divided(CYPRIOT_SYLLABLE, '𐠞𐠂𐠋𐠮𐠩'),
  'pam-x-kulitan': {
    numbers: [
      [new RegExp(`(${DIGIT}) ᜀ (?=\\p{L})`, 'gu'), `$1${NBSP}ᜀ${NBSP}`],
      ...(bothSides('ᜋᜋᜒ\u200cᜁᜀᜎᜓᜅ᜔').numbers ?? []),
    ],
    words: [BASAHAN_SYLLABLE],
    ownFullStop: true,
  },
  'iu-Cans': { ...divided(INUKTITUT_SYLLABLE), numbers: [WITH_LAST] },
  az: divided(syllables('aeəıioöuü'), '[Oo]yunçu'),
  'az-Arab': BOTH_SIDES,
  'az-Armn': { ...divided(syllables('աեէըիոօւ')), ownFullStop: true },
  'az-Cyrl': divided(syllables('аеәыиоөуү'), '[Оо]јунчу'),
  'az-Geor': divided(syllables('აეიოუ'), 'ოჲუნჩუ'),
  ban: divided(syllables('aeioué', '(?:ng|ny|[^aeiouéh\\P{L}])', 'n[gy]'), '[Pp]emain'),
  bal: bothSides('لیبوک'),
  'ban-Bali': {
    ...bothSides('ᬧᭂᬫᬳᬶᬦ᭄'),
    // a consonant that closes a syllable goes with it: browsers would let a line start with "ᬦ᭄"
    words: [join(/([\u1b00-\u1b44])(?=\p{L}\u1b44(?!\p{L}))/gu)],
    ownFullStop: true,
  },
  be: {
    ...bothSides(
      '[Гг]улец|[Рр]аздзел\\p{L}*|[Пп]раверк\\p{L}*|[Сс]проб\\p{L}*|[Гг]лыбін\\p{L}*|[Гг]лав\\p{L}*|[Кк]рок|[Лл]іст\\p{L}*',
    ),
    words: [notLast('абжзійоуўя'), DASH_LAST, BELARUSIAN_SYLLABLE],
  },
  bem: divided(BEMBA_SYLLABLE, '[Kk]ateya'),
  bho: SENTENCES,
  'bho-Kthi': SENTENCES,
  'bho-Latn': divided(syllables('aeiou', '(?:chh|[^aeiou\\P{L}]h?)', '[^aeiou\\P{L}]h')),
  bik: divided(syllables('aeiou', '(?:ng|[^aeiou\\P{L}])', 'ng'), '[Pp]arakawat|pahingalong'),
  'bik-Tglg': { ...divided(BASAHAN_SYLLABLE, 'ᜉᜍᜃᜏᜆ᜔|ᜉᜑᜒᜅᜎᜓᜅ᜔'), ownFullStop: true },
  'bm-Nkoo': bothSides('ߕߏߟߏ߲ߠߊ'),
  bn: {
    ...bothSides('খেলোয়াড়|অংশ|যাচাই|চেষ্টা|গভীরতা|অধ্যায়|ধাপ'),
    // endings joined to digits, Latin letters or a quotation: "৮-এর", "MAX-এর", "“ছবি”-তে"
    words: [join(/([\p{Script=Latin}\p{Script=Greek}\p{Nd}⁰¹²³⁴-⁹)”]-)(?=\p{Script=Bengali})/gu)],
    ownFullStop: true,
  },
  bo: TIBETAN,
  'bo-x-ume': TIBETAN,
  dz: TIBETAN,
  'dz-x-joyig': TIBETAN,
  bua: divided(syllables('аэиоуүөыеёюя'), '[Нн]аадагша'),
  ce: {
    ...bothSides('[Лл]овзархо|[Тт]аллам|[Хх]ьажар|[Гг]Ӏулч'),
    words: [DASH_LAST, CHECHEN_SYLLABLE],
  },
  chk: bothSides('[Cc]hon urumwot'),
  ckb: bothSides('یاریزانی'),
  cnh: {
    // a number stands behind what it counts: "lung 5"
    numbers: [
      counted('minute|sec|ms|px|hrawng|nak|vialte|tiang|lawng|chung|leng'),
      labeled(
        '[Ll]ung|[Cc]elhtu|[Kk]utka|[Dd]al|[Vv]oi|[Hh]mun|[Hh]nah|[Nn]ode|[Kk]um|[Ss]econd|[Kk]il|[Kk]ar|[Tt]lar|[Rr]in|[Cc]hiahnak|[Tt]huhnak|[Hh]mat|[Kk]uang|[Kk]ong|[Ss]uimilam|[Cc]afang|[Tt]ang|let|nak|rang|k =|b =|m =|dal',
      ),
    ],
  },
  cy: {
    // the first letter of a word changes behind some numbers: 1 carreg, 2 garreg, 6 charreg
    numbers: [
      counted(
        'eiliad|e|munud|awr|chwaraewr|berson|person|symudiad|hanner symudiad|pwynt|bwynt|phwynt|carreg|garreg|charreg|gwiriad|cynnig|gynnig|chynnig|cornel|nod|deilen|gwaith|llinell|rhes|cam|gam|du|gwyn|pwnc|bwnc|phwnc|pâr|biliwn|bl|o flynyddoedd|o sgwâr|o bwyntiau',
      ),
      labeled(
        'Chwaraewr|chwaraewr|Gwiriad|gwiriad|wiriad|adran|adrannau|Cynnig|cynnig|gynnig|Symudiad|Cam|Pennod|Bennod|dyfnder|ddyfnder|Dyfnder|sgôr|tua|leiaf|at|y|Yr|yr',
      ),
    ],
  },
  el: {
    numbers: [
      counted(
        'δευτ|δ|δευτερόλεπτα|δευτερόλεπτο|δευτερολέπτων|λεπτά|ώρες|χρόνια|έτη|παίκτες|παίκτης|θεατές|θεατής|κίνηση|κινήσεις|ημικίνηση|ημικινήσεις|ημικινήσεων|σημείο|σημεία|πέτρα|πέτρες|μαύρες|λευκές|γωνίες|γραμμές|γραμμών|έλεγχοι|ελέγχους|βήματα|προσπάθεια|προσπάθειες|κόμβοι|κόμβους|κόμβων|φύλλα|φορές|χαρακτήρων|θέμα|θέματα|δισεκατομμύρια|σειρά|σειρές|καρέ',
      ),
      labeled(
        'Παίκτης|παίκτης|Έλεγχος|έλεγχος|έλεγχο|ενότητα|Προσπάθεια|προσπάθεια|Κίνηση|Βήμα|Κεφάλαιο|Κεφαλαίου|βάθος|σκορ|περίπου|έως|πάνω από|όλα τα|από τα',
      ),
    ],
  },
  it: {
    numbers: [
      counted(
        's|min|ms|px|secondi|minuti|ore|anni|giocatori|spettatore|spettatori|mossa|mosse|semimossa|semimosse|punto|punti|pietra|pietre|nere|bianche|angoli|righe|linee|controlli|tentativo|tentativi|passi|nodi|foglie|volte|caratteri|argomento|argomenti|miliardi|turno|turni|coppie',
      ),
      labeled(
        'Giocatore|giocatore|Controllo|controllo|Tentativo|tentativo|sezione|sezioni|Mossa|Passo|capitolo|profondità|Profondità|punteggio|circa|fino a|sopra|tutti e|tutte e|almeno|b =|m =|k =',
      ),
    ],
  },
  ja: {
    // a line may end anywhere in Japanese, but on a small button half of "プレイヤー1" is no word
    numbers: [[/プレイヤー(?=\d)/g, (word) => [...word].join(JOINER)]],
  },
  dv: {
    numbers: [
      countedByStem(
        'ވަނަ|ހިލަ|މިނެޓ|ސިކުން|ގަޑިއިރ|އަހަރު|ތަން|ނުކުތާ|ގޮޅި|ހަރަކާތ|ފިޔަވަޅ|ފަހަރު|ޗެކ|ކަން|ފަތ|ގޮށ|ކުޅުން|މީހުން|އަކުރު|ރޮނގު|މަރުހަލާ|ޖޯޑު|މައުޟޫޢ|ބައި|ކަޅު|ހުދު|ދުރު|ގެ|ގައި|ގައެވެ|އަށް|އާއި|އާ|އިން|އެވެ|އަކީ|ވެސް',
      ),
      labeled('ކުޅުންތެރިޔާ|ފުންމިން|ޕޮއިންޓު|ފުންމިނުގައި|ގާތްގަނޑަކަށް|އެންމެ|ޖުމްލަ'),
    ],
  },
  'dv-Latn': {
    // an ending behind a hyphen: "kure-eve", "ekuveriyaa-ah"
    words: [join(/(\p{L}-)(?=(?:eve|ee|eh|ah|ai|aa|aai|aaeku|akee)(?!\p{L}))/gu)],
    numbers: [
      countedByStem(
        'vana|hila|minetu|sikunthu|gadiiru|aharu|than|nukuthaa|golhi|harakaa|fiyavalh|faharu|chek|kan|faiy|fath|goh|gosh|kulhun|meehun|akuru|rongu|maruhalaa|joadu|mauloo|bai|kalhu|hudhu|dhuru|ge|gai|ah|aai|aa|in|eve|akee|ves',
      ),
      labeled('[Kk]ulhuntheriyaa|[Ff]unmin|[Ff]unminugai|[Pp]ointu|gaaiygandakah|enme|[Jj]umla'),
    ],
  },
  ka: {
    words: [
      // endings joined to Latin letters or digits: "AI-ის", "9-ვე"
      join(/([\p{Script=Latin}\p{Script=Greek}\p{Nd}]-)(?=[ა-ჰ])/gu),
      // No browser knows where to divide a Georgian word. Soft hyphens mark the places, two letters from either
      // end at least; client/src/i18n/traits.css says which parts of a page may use them.
      [
        /[ა-ჰ]{7,}/g,
        (word) =>
          word.replace(KA_SYLLABLE, (part, _, start: number) => (start + part.length < 2 ? part : part + SOFT_HYPHEN)),
      ],
    ],
  },
  ne: {
    // a case ending behind Latin letters, digits or a quotation mark: "AI ले", "१५ मा"
    words: [
      tie(
        `(^|[\\p{Script=Latin}\\p{Script=Greek}\\p{Nd}⁰¹²³⁴-⁹)”]) (?=(?:ले|लाई|को|का|की|मा|बाट|सँग|सम्म|देखि|भन्दा|मै|कै)${END})`,
      ),
    ],
    ownFullStop: true,
    numbers: [
      counted(
        'सेकेन्ड|सेकेन्डको|सेकेन्डमा|सेकेन्डभित्र|मिनेट|घण्टा|वर्ष|अर्धचाल|अर्धचालभित्र|अर्धचालको|चाल|चालमा|खेलाडी|जना|गोटी|बिन्दु|बिन्दुमा|कुना|कुनाले|जाँच|प्रयास|पात|नोड|रेखा|कोठा|कदम|कदमभित्र|पङ्क्ति|पटक|गुणा|अर्ब|वटा|से',
      ),
      labeled('खेलाडी|जाँच|खण्ड|प्रयास|गहिराइ|अध्याय|चरण|चाल|करिब'),
    ],
  },
  eo: divided(syllables('aeiou'), '[Ll]udanto'),
  'eo-Shaw': bothSides('𐑤𐑪𐑛𐑨𐑵𐑑𐑩'),
  es: bothSides('[Jj]ugador|[Ss]ección|[Cc]ontrol|[Ii]ntento|[Pp]rofundidad|[Cc]apítulo|[Pp]aso'),
  eu: {
    numbers: [
      counted(
        's|min|ms|px|segundo|segundoko|segundora|segundorako|segundotan|segundoz|segundotik|minutu|ordu|orduz|ordura|urte|urteko|jokalari|jokalariko|jokalarirekin|jokalariek|jokalariren|pertsona|jokaldi|jokaldi-erdi|jokaldi-erdiko|jokaldi-erditan|puntu|puntutan|harri|harriko|beltz|zuri|izkina|izkinak|izkinekin|izkinek|lerro|lerroko|egiaztapen|egiaztapenak|saiakera|saiakerak|saiakeratan|urrats|urratsera|adabegi|adabegiko|hosto|hostoak|hostoetatik|aldiz|karaktere|karaktereko|gai|milioi|txanda|lauki|laukira|balio|ziur|jokaldiko|atalak|ataletako',
      ),
      labeled('gutxienez|gehienez|k =|b =|m =|baino|edo|eta|–'),
    ],
    words: [BASQUE_SYLLABLE],
  },
  'eu-x-irulegi': BOTH_SIDES,
  fi: {
    ...divided(syllables('aeiouyäö'), '[Pp]elaaja'),
    // "15 × 15 -laudalle": the hyphen joins a word to a number of several parts
    numbers: [...(bothSides('[Pp]elaaja').numbers ?? []), [/(\p{Nd}) -(?=\p{L})/gu, `$1${NBSP}-${JOINER}`]],
  },
  fr: {
    numbers: [
      counted(
        's|min|ms|px|secondes?|minutes|heures|ans|joueurs?|personnes?|coups?|demi-coups?|points?|pierres?|noires|blanches|coins|lignes?|contrôles|essais?|pas|nœuds|feuilles|fois|caractères|sujets?|milliards?|tours?|paires|case|mêmes|premiers|à|sur',
      ),
      labeled(
        '[Jj]oueur|[Cc]ontrôle|[Ee]ssai|l’essai|[Pp]arties?|[Cc]oup|[Éé]tape|[Cc]hapitre|[Pp]rofondeur|[Ss]core|sujets|[Ff]ourchette|environ|les|vaut|de|à|d’ici|b =|m =|k =',
      ),
    ],
  },
  'fr-Dupl': SENTENCES,
  gl: bothSides('[Xx]ogador'),
  gu: bothSides('ખેલાડી|વિભાગ|ભાગ|તપાસ|પ્રયાસ|ઊંડાઈ|પ્રકરણ|પગલું|પાંદડું'),
  ha: divided(syllables('aeiou', '(?:sh|ts|[^aeiou\\P{L}])', 'sh|ts'), '[Ɗɗ]an wasa|[Tt]antancewa|na'),
  hi: { ...bothSides('खिलाड़ी|भाग|जाँच|कोशिश|गहराई|अध्याय|कदम'), ownFullStop: true },
  iba: bothSides('[Pp]emain'),
  id: divided(
    syllables('aeiou', '(?:ng|ny|[^aeiouh\\P{L}])', 'n[gy]'),
    '[Pp]emain|[Bb]agian|[Pp]emeriksaan|[Pp]ercobaan|[Kk]edalaman|[Bb]ab|[Ll]angkah',
  ),
  is: divided(ICELANDIC_SYLLABLE, '[Ll]eikmaður'),
  // what is counted comes first, "minitsit 5"; with the long word behind it too, a line would not fit a small phone
  'iu-Latn': { ...divided(syllables('aiu', '(?:ng|[^aiu\\P{L}])', 'ng')), numbers: [WITH_LAST] },
  jam: bothSides('[Pp]lieya'),
  kek: bothSides('[Aa]j b’atz’unel'),
  kok: KONKANI,
  'kok-x-kandevi': KONKANI,
  'kok-Arab': BOTH_SIDES,
  'kok-Knda': divided(AKSHARA),
  'kok-Latn': divided(KONKANI_SYLLABLE),
  'kok-Mlym': divided(AKSHARA),
  'kok-Modi': divided(AKSHARA),
  ky: divided(syllables('аоуыэеиөүёюя'), '[Оо]юнчу'),
  ltg: divided(syllables('aāeēiīoōuūy'), '[Ss]pēlātuojs'),
  mai: SENTENCES,
  mam: {
    ...bothSides('[Aa]jsaqchal|[Nn]iky’ib’eb’il|[Mm]aj|[Pp]aso|[Cc]apítulo|[Tt]xol'),
    words: [join(/((?:^|[^\p{L}’])[ktx]-)(?=\p{L})/giu)], // a letter in front of a word: "t-xaq", "k-elil"
  },
  mh: bothSides('[Rr]i-ikkure'),
  mi: bothSides('[Kk]aitākaro'),
  mk: divided(syllables('аеиоу'), '[Ии]грач'),
  mr: {
    ...bothSides('खेळाडू|भाग|तपासणी|प्रयत्न|खोली|प्रकरण|टप्पा'),
    // a case ending behind Latin letters, digits or a quotation mark: "MAX चा", "१५ मध्ये"
    words: [
      tie(
        `([\\p{Script=Latin}\\p{Script=Greek}\\p{Nd}⁰¹²³⁴-⁹)”]) (?=(?:ला|ने|चा|ची|चे|च्या|शी|वर|वरून|कडे|मध्ये|मधला|मधली|मधले|मधल्या|पेक्षा|पर्यंत|साठी)${END})`,
      ),
    ],
  },
  // a number stands behind what it counts: "matanho 5"
  'ndc-ZW': { words: [SWAHILI_SYLLABLE], numbers: [counted('px|ms|s'), WITH_LAST] },
  nhe: divided(NAHUATL_SYLLABLE, '[Mm]ahuiltijquetl'),
  nl: DUTCH,
  'nl-Latf': DUTCH,
  no: bothSides('[Ss]piller|[Kk]ontroll|[Dd]el|[Ff]orsøk|[Dd]ybde|[Kk]apittel|[Ss]teg'),
  nus: NUER,
  'nus-Arab': NUER,
  pa: SENTENCES,
  'pa-Arab': BOTH_SIDES,
  'pa-Deva': SENTENCES,
  'pa-Latn': BOTH_SIDES,
  'pa-Mahj': SENTENCES,
  pam: { ...KAPAMPANGAN, words: [syllables('aeiou', '(?:ng|[^aeiou\\P{L}])', 'ng')] },
  pap: bothSides('[Hh]ungadó|[Kk]ontrol|[Pp]arti|[Pp]urba|[Pp]rofundidat|[Kk]apítulo|[Pp]aso|[Bb]lachi'),
  pl: { words: [notLast('aiouwz')] },
  'pt-BR': bothSides('[Jj]ogador|[Ss]eção|[Vv]erificação|[Tt]entativa|[Pp]rofundidade|[Cc]apítulo|[Pp]asso'),
  qu: divided(QUECHUA_SYLLABLE, '[Pp]ukllaq|[Qq]awapay|[Kk]uti|[Cc]apítulo|[Tt]atki|[Rr]aki'),
  ru: {
    ...bothSides('[Ии]грок|[Рр]аздел\\p{L}*|[Пп]роверк\\p{L}*|[Пп]опытк\\p{L}*|[Гг]лубин\\p{L}*|[Гг]лав\\p{L}*|[Шш]аг'),
    words: [notLast('авикосуя'), DASH_LAST, syllables('аеёиоуыэюя')],
  },
  sa: sanskrit('क्रीडकः|परीक्षा|प्रयत्नः|भागः|भागे|अध्यायः|पदम्|गहनता'),
  sat: {
    ownFullStop: true,
    numbers: [
      counted(
        'ᱠᱷᱮᱞᱚᱸᱰᱤᱭᱟᱹ|ᱢᱤᱱᱤᱴ|ᱥᱮᱠᱮᱱᱰ|ᱜᱷᱚᱱᱴᱟ|ᱪᱟᱞ|ᱫᱷᱟᱯ|ᱴᱩᱰᱟᱹᱜ|ᱫᱷᱤᱨᱤ|ᱠᱚᱴᱷᱟ|ᱜᱩᱱᱟ|ᱥᱮᱨᱢᱟ|ᱱᱳᱰ|ᱡᱟᱸᱪ|ᱫᱷᱟᱣ|ᱠᱚᱬ|ᱥᱟᱠᱟᱢ|ᱛᱷᱟᱨ|ᱪᱤᱠᱤ|ᱯᱟᱹᱨᱤ|ᱦᱚᱲ|ᱫᱚᱞ|ᱵᱤᱥᱚᱭ|ᱞᱟᱠᱷ|ᱠᱚᱴᱤ|ᱡᱚᱲ|ᱛᱷᱚᱠ|ᱜᱟᱨ|ᱥᱚᱨᱮᱥ',
      ),
      labeled('ᱠᱷᱮᱞᱚᱸᱰᱤᱭᱟᱹ|ᱡᱟᱸᱪ|ᱫᱷᱟᱯ|ᱫᱷᱟᱣ|ᱦᱟᱹᱴᱤᱧ|ᱪᱟᱞ|ᱜᱟᱦᱤᱨ|ᱥᱠᱳᱨ|ᱱᱚᱢᱵᱚᱨ|ᱡᱚᱛᱚ'),
    ],
  },
  sl: divided(syllables('aeiou', '(?:lj|nj|[^aeiou\\P{L}])', '[ln]j'), '[Ii]gralec'),
  sm: SAMOAN,
  'sm-x-nomarks': SAMOAN,
  sr: divided(syllables('аеиоу')),
  'sr-Latn': divided(syllables('aeiou', '(?:lj|nj|dž|[^aeiou\\P{L}])', '[ln]j|dž')),
  su: divided(syllables('aeioué', '(?:ng|ny|[^aeiouéh\\P{L}])', 'n[gy]'), '[Pp]amaén'),
  sw: divided(SWAHILI_SYLLABLE, '[Mm]chezaji|[Uu]kaguzi|ya|la|cha'),
  tcy: {
    numbers: [
      countedByStem(
        'ಸೆಕೆಂಡ|ನಿಮಿಷ|ಗಂಟೆ|ವರ್ಷ|ಜನ|ಗೊಬ್ಬುನಾರ|ನಡೆ|ಹೆಜ್ಜೆ|ಬಿಂದು|ಕಲ್ಲ|ಚೌಕ|ಪಾಲ|ಕೋಟಿ|ಗಂಟು|ಬಾಕಿಲ|ಮೂಲೆ|ಇರೆ|ಪ್ರಯತ್ನ|ಹಂತ|ಸಾಲ|ಅಕ್ಷರ|ಗೆರೆ|ಕಪ್ಪು|ಬೊಲ್ದು|ವಿಷಯ|ಫ್ರೇಮ|ಪಿಕ್ಸೆಲ',
      ),
      labeled('ಗೊಬ್ಬುನಾರ್|ಬಾಕಿಲ್|ಪ್ರಯತ್ನ|ನಡೆ|ಆಳ|ಹಂತ|ಅಧ್ಯಾಯ|ಭಾಗ|ವಿಷಯ|ಸ್ಕೋರ್|ಸುಮಾರ್|ಒಟ್ಟು|ಸುರುತ|ಕನಿಷ್ಠ|ಜಾಸ್ತಿ ಪಂಡ|ಮಾತ'),
    ],
  },
  tet: divided(syllables('aeiouáéíóú'), '[Jj]ogadór'),
  te: {
    numbers: [
      countedByStem(
        'సె|నిమి|మి\\.సె|గంట|సంవత్స|ప్లేయర్|మంది|ఎత్తు|అంచె|బిందు|పావు|గడి|రెట్లు|కోట్ల|నోడ్|తనిఖీ|మూల|ఆకు|ప్రయత్న|అడుగు|వరుస|అక్షరా|వంతు|భాగా|గీత|నలుపు|తెలుపు',
      ),
      labeled('ప్లేయర్|తనిఖీ|ప్రయత్నం|లోతు|ఎత్తు|దశ|అధ్యాయం|భాగాలు|అంశాలు|స్కోరు|సుమారు|దాదాపు|మొత్తం|మొదటి|కనీసం'),
    ],
  },
  'th-x-laisue': {
    // A browser's Thai dictionary does not know the spelling of the Sukhothai age and would divide words anywhere.
    // The texts mark the gaps between words themselves (U+200B); nothing else may be a gap.
    words: [
      countedByStem('ตวว|ตา|คน|วินาที|นาที|วิ|ช้นน|จุด|คร้งง|แถว|ช่อง|เท่า|ด่าน|ปม|ใบ|มุม|เส้น|ปี|รูป'),
      tie(/([\u0E00-\u0E7F]) (?=[๐-๙]{1,3}(?![๐-๙.,:]))/),
      // a letter that another one follows in the same word, with the marks it carries
      join(/([ก-ฮ\u0e30\u0e32\u0e40-\u0e44](?:[\u0e34-\u0e3a]|\u0e48|\u0e49)*)(?=[ก-ฮ\u0e30\u0e32\u0e40-\u0e44])/g),
    ],
  },
  ti: {
    numbers: [
      counted(
        'ካልኢት|ካልኢታት|ደቒቕ|ደቓይቕ|ሰዓታት|ስጉምቲ|ስጉምትታት|ተጻወትቲ|ኣእማን|እምኒ|ነጥብታት|ነጥቢ|ኩርናዓት|ኣፍደገታት|ፈተነታት|ኣቝጽልቲ|መስመራት|ርቡዕ|ዓመት|ዓመታት|ዕጽፊ|ሰባት|ሰሌዳ',
      ),
      labeled('ተጻዋታይ|ኣፍደገ|ክፋል|ክፋላት|ፈተነ|ዕምቈት|ንዕምቈት|ምዕራፍ|ኣስታት'),
    ],
  },
  tn: {
    // "le" stands between a noun and its number: "matlapa a le 5"
    numbers: [
      counted('px|ms|s'),
      labeled(
        '[Ll]e|jwa|nnang|maduo|[Mm]otshameki|[Bb]oteng|[Kk]gato|(?:[Tt]lhatlhobo|[Tt]eko|(?:[Kk]|[Dd]ik)arolo|(?:[Kk]|[Dd]ik)gaolo)(?:ng)?',
      ),
    ],
  },
  tr: divided(syllables('aâeıioöuü'), '[Oo]yuncu'),
  tum: TUMBUKA,
  'tum-x-old': TUMBUKA,
  udm: {
    // endings joined to digits or Latin letters, "1-тӥ", "MAX-лы"; and any word behind a number, "5 вамыш"
    words: [
      join(/([\p{Script=Latin}\p{Script=Greek}\p{Nd}⁰¹²³⁴-⁹)]-)(?=\p{Script=Cyrillic})/gu),
      tie(/([\p{Nd}⁰¹²³⁴-⁹]) (?=\p{Script=Cyrillic})/u),
    ],
  },
  vi: {
    numbers: [
      counted(
        'giao điểm|giây|phút|năm|người|nước|quân|nút|lá|lần|góc|cổng|dòng|dãy|ô|bước|triệu|nghìn|tỷ|cách|chỗ|điểm|lượt',
      ),
    ],
  },
  'zgh-Tfng': tamazight('ⵏ', 'ⴰⵎⵓⵔⴰⵔ|ⵓⵎⵓⵔⴰⵔ|ⵜⴰⴳⴳⵓⵔⵜ|ⵜⵉⵔⵎⵜ|ⴰⵙⵡⵉⵔ|ⵓⵙⵡⵉⵔ|ⵓⴳⵣⵣⵓⵎ|ⵉⴳⵣⵣⵓⵎⵏ|ⵉⵅⴼ|ⵢⵉⵅⴼ|ⵜⴰⵙⵓⵔⵉⴼⵜ|ⵏ|ⵙⴳ|ⵙ|ⴰⵔ|ⴳⵔ'),
  'zgh-Latn': tamazight(
    'n',
    '[Aa]murar|[Uu]murar|[Tt]aggurt|[Tt]irmt|[Aa]swir|[Uu]swir|[Uu]gzzum|[Ii]gzzumn|[Ii]xf|[Yy]ixf|[Tt]asurift|n|sg|s|ar|gr',
  ),
  'zgh-Arab': tamazight('ن', 'أمورار|أومورار|تاݣّورت|تيرمت|أسوير|أوسوير|أوݣزّوم|إݣزّومن|إخف|ييخف|تاسوريفت|ن|سݣ|س|أر|ݣر'),
  ur: {
    numbers: [
      counted(
        'منٹ|سیکنڈ|گھنٹے|سال|کھلاڑی|کھلاڑیوں|چالیں|چالوں|قدم|نقطہ|نقطے|نقطوں|مہرہ|مہرے|مہروں|سیاہ|سفید|کونے|کونوں|سطروں|سطریں|جانچیں|کوشش|کوششوں|کوششیں|پتے|نوڈ|بار|گنا|حروف|موضوع|جگہ',
      ),
      labeled('کھلاڑی|جانچ|کوشش|حصہ|حصے|حصوں|گہرائی|قدم|باب|موضوع|اسکور|تقریباً|کل|درجہ|زیادہ سے زیادہ|کم از کم'),
    ],
  },
  'ur-Latn': {
    numbers: [
      counted(
        'minute|second|ghante|saal|khiladi|khiladiyon|chaalein|chaalon|qadam|nuqta|nuqte|nuqton|mohra|mohre|mohron|siyah|safed|kone|konon|satron|satrein|jaanchein|koshish|koshishon|koshishein|patte|node|baar|guna|huroof|mauzu|jagah',
      ),
      labeled(
        '[Kk]hiladi|[Jj]aanch|[Kk]oshish|[Hh]issa|[Hh]isse|[Hh]isson|[Gg]ehrai|[Qq]adam|baab|mauzu|[Ss]core|taqreeban|kul|darja|zyada se zyada|kam az kam',
      ),
    ],
  },
};
