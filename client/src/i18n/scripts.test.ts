// Languages that this site writes in several scripts: Arabic, Azerbaijani, Balinese, Basque, Bhojpuri, Bikol, Esperanto,
// French, Konkani, Nuer, Punjabi, Serbian, Tumbuka, Tibetan and Dzongkha.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inNabataean, inSafaitic, inSouthArabian } from './arabic/consonants.ts';
import { inGreek } from './arabic/greek.ts';
import { inLatin } from './arabic/latin.ts';
import { inHebrew, inKufic, inSamaritan, inSyriac } from './arabic/sisters.ts';
import { inArabic as azerbaijaniInArabic } from './azerbaijani/arabic.ts';
import { inArmenian } from './azerbaijani/armenian.ts';
import { inCyrillic } from './azerbaijani/cyrillic.ts';
import { inGeorgian } from './azerbaijani/georgian.ts';
import { inBalineseScript } from './balinese/script.ts';
import { inIrulegi } from './basque/irulegi.ts';
import { inKaithi } from './bhojpuri/kaithi.ts';
import { inLatin as bhojpuriInLatin } from './bhojpuri/latin.ts';
import { inBasahan } from './bikol/basahan.ts';
import { allLanguages, folderOf, type Language } from './catalog.ts';
import { inRoman } from './dzongkha/roman.ts';
import { inShavian } from './esperanto/shavian.ts';
import { inShorthand } from './french/shorthand.ts';
import { soundsOf } from './french/sounds.ts';
import { inKannada, inMalayalam, inModi } from './konkani/brahmic.ts';
import { inNawayathi } from './konkani/nawayathi.ts';
import { inRomi } from './konkani/romi.ts';
import { direction, numberLocales } from './languages.ts';
import { inArabic as nuerInArabic } from './nuer/arabic.ts';
import { ABBREVIATIONS, NAMES } from './properNames.ts';
import { inDevanagari } from './punjabi/devanagari.ts';
import { inLatin as punjabiInLatin } from './punjabi/latin.ts';
import { inMahajani } from './punjabi/mahajani.ts';
import { inShahmukhi } from './punjabi/shahmukhi.ts';
import { toLatin as serbianInLatin } from './serbian/latin.ts';
import { assertOwnScript, textsOf } from './testTexts.ts';
import { inPhagsPa, inSoyombo, inZanabazar } from './tibetan/mongol.ts';
import { parse } from './tibetan/syllables.ts';
import { inWylie } from './tibetan/wylie.ts';
import { inMwangwego } from './tumbuka/mwangwego.ts';
import { inOldSpelling } from './tumbuka/oldSpelling.ts';
import { charactersOf } from './woff2.ts';

type Speller = (text: string, english?: string) => string;

/** One text in several spellings. */
const spells = (title: string, text: string, cases: readonly (readonly [Speller, string])[], english = '') =>
  test(title, () => {
    for (const [spell, wanted] of cases) assert.equal(spell(text, english), wanted);
  });

spells(
  'spells Arabic in ten scripts',
  'اللعبة، {n} الأسود؟',
  [
    [inLatin, 'Al-lu3ba, {n} al-aswad?'],
    [inKufic, 'اللعٮه، {n} الاسود؟'],
    [inHebrew, 'אללעבה, {n} אלאסוד?'],
    [inSyriac, 'ܐܠܠܥܒܗ̈، {n} ܐܠܐܣܘܕ؟'],
    [inSamaritan, 'ࠀࠋࠋࠏࠁࠄ, {n} ࠀࠋࠀࠎࠅࠃ?'],
    [inGreek, 'ελλουγβεὑ, {n} ελεσοεδ?'],
    [inNabataean, '𐢁𐢑𐢑𐢗𐢃𐢞, {n} 𐢁𐢑𐢁𐢝𐢈𐢅?'],
    [inSafaitic, '𐪑𐪁𐪁𐪒𐪈𐪉, {n} 𐪑𐪁𐪑𐪊𐪅𐪕?'],
    [inSouthArabian, '𐩱𐩡𐩡𐩲𐩨𐩩, {n} 𐩱𐩡𐩱𐩪𐩥𐩵?'],
  ],
  'The Game',
);

test('a new Arabic word needs its sound', () => {
  assert.throws(() => inLatin('كلمةجديدة'), /readings\.json has no "كلمةجديدة"/);
  assert.equal(inKufic('كلمةجديدة'), 'كلمهحدٮده'); // letter for letter, without the sound
});

test('spells Tumbuka as before the reform and in Mwangwego', () => {
  assert.equal(inOldSpelling('Ŵanthu ŵa cilengiwa, chipambano {n}'), 'Banthu ba chilengiwa, chipambano {n}');
  // a name of the English text stays, also one letter: move C is not "Ch"
  assert.equal(
    inOldSpelling('Sitepe C, Mac na O(cᵐ): cakwamba', 'Move C, a Mac and O(cᵐ)'),
    'Sitepe C, Mac na O(cᵐ): chakwamba',
  );
  assert.equal(inMwangwego('Ŵanthu ŵa {n}'), '𖸁𖸭𖸵𖸓𖸣 𖸁𖸭 {n}');
});

test('takes a Tibetan syllable apart', () => {
  assert.deepEqual(parse('བསྒྲིགས'), { before: 'b', stack: ['s', 'g', 'r'], vowel: 'i', after: ['g', 's'] });
  assert.deepEqual(parse('པའི'), { before: '', stack: ['p'], vowel: 'a', after: ["'i"] });
  assert.deepEqual(parse('ལམ'), { before: '', stack: ['l'], vowel: 'a', after: ['m'] });
  assert.deepEqual(parse('བདག'), { before: 'b', stack: ['d'], vowel: 'a', after: ['g'] });
  assert.deepEqual(parse('དཀརཔོ'), { before: 'd', stack: ['k'], vowel: 'a', after: ['r', 'po'] }); // Dzongkha
  assert.throws(() => parse('ཀw'), /No Tibetan letter: w/);
});

spells('spells Tibetan in four other scripts', 'རྩེད་མོ་དང་གཡག', [
  [inWylie, 'rtsed mo dang g.yag'],
  [inPhagsPa, 'ꡲꡐꡠꡊ ꡏꡡ ꡊꡃ ꡂꡗꡂ'],
  [inSoyombo, '𑪆𑩵𑩔𑩭𑪚𑩴𑩕𑪚𑩭𑩠𑪚𑩞𑩻𑩞'],
  [inZanabazar, '𑨺𑨣𑨄𑨛𑩁𑨢𑨆𑩁𑨛𑨏𑩁𑨍𑨪𑨍'],
]);

spells('keeps the letters that Tibetan borrows for other languages', 'མོ་ཌིའི', [
  [inPhagsPa, 'ꡏꡡ ꡫꡞꡖꡞ'],
  [inSoyombo, '𑩴𑩕𑪚𑩨𑩑𑩺𑩑'],
  [inZanabazar, '𑨢𑨆𑩁𑨖𑨁𑨩𑨁'],
]);

test('ends a Tibetan sentence with the mark of each script, also where Tibetan leaves it out', () => {
  assert.equal(inPhagsPa('ལམ།'), 'ꡙꡏ\u00a0꡶'); // no line starts with it
  assert.equal(inWylie('ཆོག ལམ་ (ཆོག) →'), 'chog/ lam (chog) →');
});

test('spells Dzongkha as it is spoken, after the official guide', () => {
  for (const [dzongkha, roman] of [
    ['རྡོ', 'do'], // a stone
    ['ང', 'nga'], // I
    ['ལྔ', '’nga'], // five
    ['སྒོ', 'go'], // a door
    ['བརྒྱད', 'gä'],
    ['སྟག', 'tâ'],
    ['སྨན', '’men'],
    ['ལས', 'lä'],
    ['དཀརཔོ', 'kâp'],
    ['གནགཔོ', '’nap'],
    ['ཁྱོད', 'chö'],
    ['འབདཝ', 'beu'],
    ['ཡོདཔ', 'yöp'],
    ['ལྷག་ནི', 'lhâni'], // to read
    ['བཞག་ནི', 'zhâni'], // to put
    ['ལཱ་ཁག', 'lâkha'], // difficult
    ['བརྟག་དཔྱད', 'takcê'], // a test
    ['པར་ཆས', 'pâchä'], // a camera
    ['འཕྲུལ་ཆས', 'thrüchä'], // an engine
  ])
    assert.equal(inRoman(dzongkha), roman);
  assert.equal(inRoman('ཁྱོད་ཀྱི་རེས། རྡོ་ ༥ བཞག་གནང་།', 'Your turn. Place 5.'), 'Chö g°i rê, do 5 zhâ ’nang.');
  assert.equal(inRoman('<b>གནགཔོ་</b>གིས་ “ལོག་འབད”', '<b>Black</b> can “Redo”'), '<b>’Nap</b>g°i “Lok be”');
});

test('spells French as it sounds, for the shorthand', () => {
  for (const [word, sounds] of [
    ['oies', 'W'], // the examples on the card of 1912: oies, phoque, dort, était
    ['phoque', 'fok'],
    ['dort', 'dor'],
    ['était', 'ete'],
    ['demande', 'dmAd'], // an e that is not heard
    ['joueurs', 'ju2r'],
    ['essayez', 'eseie'],
    ['gagnants', 'gaNA'],
    ['meilleur', 'mei2r'],
    ['commencent', 'komAs'], // they start
    ['moment', 'momA'],
    ['question', 'kestiO'],
    ['position', 'pozisiO'],
    ['exemple', 'egzApl'],
    ['technique', 'teknik'],
  ])
    assert.equal(soundsOf(word), sounds, word);
});

test('writes in one stroke what hangs together in French, and keeps names, units and formulas', () => {
  const signs = (sounds: string) => inShorthand(sounds).normalize();
  assert.equal(inShorthand('l’adversaire'), inShorthand('ladversaire'));
  assert.equal(inShorthand('est-elle'), signs('étèl'));
  assert.equal(inShorthand('c’est'), signs('sé'));
  assert.equal(inShorthand('Gomoku'), 'Gomoku');
  assert.equal(inShorthand('5 min, O(bᵐ), H8, {point}'), '5 min, O(bᵐ), H8, {point}');
  assert.equal(inShorthand('l’IA.'), `${signs('le')}’IA\u2e3c`);
  assert.match(inShorthand('soleil'), /\u{1bc47}\u{1bc48}$/u); // Unicode has another i for behind an e
});

test('every word of the French shorthand is joined in its font (if not: open-fonts/fetch.py Duployan)', () => {
  const file = new URL('./open-fonts/fr-Dupl.words.txt', import.meta.url);
  const joined = new Set(readFileSync(file, 'utf8').split('\n'));
  const shown = [...textsOf('fr-Dupl').values()].flatMap((text) => text.match(/\p{Script=Duployan}+/gu) ?? []);
  assert.deepEqual(
    shown.filter((word) => !joined.has(word)),
    [],
  );
});

spells(
  'spells Konkani in five other scripts',
  'खेळगडो {n}, ब्रावझरांत कॅमेरो उगडात.',
  [
    [inRomi, 'Khellgoddo {n}, browserant kemero ugddat.'],
    [inKannada, 'ಖೆಳ್ಗಡೊ {n}, ಬ್ರಾವ್ಝರಾಂತ್ ಕ್ಯಾಮೇರೊ ಉಗ್ಡಾತ್.'],
    [inMalayalam, 'ഖെൾഗഡൊ {n}, ബ്രാവ്ഝരാന്ത് ക്യാമേരൊ ഉഗ്ഡാത്.'],
    [inModi, '𑘏𑘹𑘯𑘐𑘚𑘻 {n}, 𑘤𑘿𑘨𑘰𑘪𑘖𑘨𑘰𑘽𑘝 𑘎𑙀𑘦𑘹𑘨𑘻 𑘄𑘐𑘚𑘰𑘝.'],
    [inNawayathi, 'کھیلگڈو {n}، براوجھرانت کیمیرو اُگڈات.'],
  ],
  'Player {n}, open the camera in the browser.',
);

spells(
  'spells Punjabi in four other scripts',
  'ਪਹਿਲਾਂ ਕਾਲਾ ਖੇਡਦਾ ਹੈ, {n} ਗੋਟੀਆਂ ਰੱਖੋ। ਬੋਰਡ ਖੁੱਲ੍ਹਿਆ?',
  [
    [punjabiInLatin, 'Pehlan kaala khedda hai, {n} gotiyan rakkho. Board khullya?'],
    [inDevanagari, 'पहिलां काला खेडदा है, {n} गोटीआं रक्खो। बोरड खुल्ल्हिआ?'],
    [inShahmukhi, 'پہلاں کالا کھیڈدا اے، {n} گوٹیاں رکھو۔ بورڈ کھلیا؟'],
    [inMahajani, '𑅨𑅱𑅮 𑅕𑅮 𑅖𑅠𑅥 𑅱, {n} 𑅗𑅞 𑅭𑅖। 𑅪𑅭𑅠 𑅖𑅮𑅱?'],
  ],
  'Black moves first, place {n} stones. Is the board open?',
);

test('Punjabi in Shahmukhi has the words of Lahore', () => {
  for (const [gurmukhi, shahmukhi] of [
    ['ਵਿਸ਼ਲੇਸ਼ਣ ਲਈ', 'تجزیے لئی'], // for analysis
    ['ਤੁਸੀਂ ਖੇਡ ਸਕਦੇ ਹੋ', 'تسیں کھیڈ سکدے او'],
    ['ਵਿਰੋਧੀ ਹਾਰ ਜਾਵੇਗਾ', 'مخالف ہار جاوے گا'],
    ['ਕੰਪਿਊਟਰ', 'کمپیوٹر'],
    ['ਹਿੱਸਾ, ਹਿੱਸੇ', 'حصہ، حصے'],
  ])
    assert.equal(inShahmukhi(gurmukhi), shahmukhi);
  assert.throws(() => inShahmukhi('ਕਁ'), /No Shahmukhi letter/);
});

spells(
  'spells Bhojpuri in Kaithi and Latin letters',
  'राउर बारी ({color})। बोर्ड पर गोटी रखीं, फेर देखीं।',
  [
    [inKaithi, '𑂩𑂰𑂇𑂩 𑂥𑂰𑂩𑂲 ({color})𑃀 𑂥𑂷𑂩𑂹𑂙 𑂣𑂩 𑂏𑂷𑂗𑂲 𑂩𑂎𑂲𑂁, 𑂤𑂵𑂩 𑂠𑂵𑂎𑂲𑂁𑃀'],
    [bhojpuriInLatin, 'Raur baari ({color}). Board par goti rakhin, pher dekhin.'],
  ],
  'Your move ({color}). Place a stone on the board, then look.',
);

test('spells Serbian in Latin letters, one or two for each of its own', () => {
  assert.equal(
    serbianInLatin('Љубљана, ЧЕТИРИ џепа; Њ и ЊЕГОШ: {n} ћ, ђ'),
    'Ljubljana, ČETIRI džepa; Nj i NJEGOŠ: {n} ć, đ',
  );
  assert.throws(() => serbianInLatin('й'), /й/);
});

test('spells Esperanto in Shavian and keeps names, values and formulas', () => {
  assert.equal(inShavian('Ĉu {n} ŝtonoj? Google, MAX: O(bᵐ) aŭ Loy.'), '𐑗𐑪 {n} 𐑖𐑑𐑩𐑵𐑩𐑢? Google, MAX: O(bᵐ) 𐑨𐑘 𐑤𐑩𐑢.');
});

spells('spells Azerbaijani in the letters of its neighbors', 'Gözəl oyun, {n} İşıq?', [
  [inCyrillic, 'Ҝөзәл ојун, {n} Ишыг?'],
  [azerbaijaniInArabic, 'گؤزل اویون، {n} ایشیق؟'],
  [inArmenian, 'Կեօզեալ օյուն, {n} Իշը՞գ'],
  [inGeorgian, 'გოზელ ოჲუნ, {n} იშიყ?'],
]);
spells('keeps a name and spells the ending behind it', 'Google-a nəticəni göndərin.', [
  [inCyrillic, 'Google-а нәтиҹәни ҝөндәрин.'],
  [azerbaijaniInArabic, 'Google-ا نتیجه\u200cنی گؤندرین.'],
  [inArmenian, 'Google-ա նեաթիջեանի կեօնդեարին։'],
  [inGeorgian, 'Google-ა ნეთიჯენი გონდერინ.'],
]);

test('Azerbaijani in Arabic letters keeps those of Arabic words, and has the g of the south', () => {
  for (const [latin, arabic] of [
    ['əlavə', 'علاوه'], // not الوه
    ['nəzəriyyə', 'نظریه'],
    ['funksiya', 'فونکسیا'],
    ['bölmədə', 'بؤلمه\u200cده'], // a final ə stays apart from the ending
    ['birliyi', 'بیرلیگی'],
    ['düyün', 'دۆیون'], // but a y that is no k stays
  ])
    assert.equal(azerbaijaniInArabic(latin), arabic);
});

test('spells Bikol in Basahan as it is said', () => {
  for (const [latin, basahan] of [
    ['Mga parakawat, {n} tabla.', 'ᜋᜅ ᜉᜍᜃᜏᜆ᜔᜵ {n} ᜆᜊ᜔ᜎ᜶'],
    ['pag-isip', 'ᜉᜄ᜔ᜁᜐᜒᜉ᜔'],
    ['website', 'ᜏᜒᜊ᜔ᜐᜌ᜔ᜆ᜔'],
  ])
    assert.equal(inBasahan(latin), basahan);
});

test('spells Nuer in Arabic letters, with a sign for every vowel', () => {
  for (const [latin, arabic] of [
    ['Dhieec rɛy thäp kɛl', 'ذِيٕيچ رٖي ثٗپ كٖل'],
    ['/Ci̱ nhiam, {n} min gɔaa.', '/چِ نهِيَم، {n} مِن گٔوَا.'], // "min" is a word, not a unit
    ['ɛ nyɔk', 'اٖ ݧٔك'],
  ])
    assert.equal(nuerInArabic(latin), arabic.normalize('NFC'));
});

test('spells Balinese as schools teach it', () => {
  for (const [latin, balinese] of [
    ['anak', 'ᬳᬦᬓ᭄'], // a vowel at the start stands on an h, a last consonant loses its a
    ['wénten', 'ᬯᬾᬦ᭄ᬢᭂᬦ᭄'], // the next consonant hangs below
    ['ring, becik, puniki', 'ᬭᬶᬂ᭞ ᬩᭂᬘᬶᬓ᭄᭞ ᬧᬸᬦᬶᬓᬶ'],
    ['selem', 'ᬲᭂᬍᬫ᭄'], // le has a letter of its own
    ['ngrereh', 'ᬗᬺᬋᬄ'], // and so has re, below another letter too
    ['conto', 'ᬘᭀᬦ᭄ᬢᭀ'],
    ['panjang', 'ᬧᬜ᭄ᬚᬂ'],
    ['tiang', 'ᬢ᭄ᬬᬂ'],
    ['temblang', 'ᬢᭂᬫ᭄\u200cᬩ᭄ᬮᬂ'], // never three letters below each other
    ['bek raris', 'ᬩᭂ\u200bᬓ᭄ᬭᬭᬶᬲ᭄'], // no space between words
    ['{n, plural, other {batu MAX.}}', '{n, plural, other {ᬩᬢᬸ MAX᭟}}'],
    ['0,5 kotak: 1. ', '0,5 ᬓᭀᬢᬓ᭄᭝ 1᭟ '],
  ])
    assert.equal(inBalineseScript(latin), balinese, latin);
});

test('spells Basque in the signs of Irulegi, syllable by syllable', () => {
  for (const [basque, sounds] of [
    ['zorioneko', 'sorioneko'], // the hand begins with "sorioneku"
    ['Beltzak', 'belsaka'], // a consonant without a vowel borrows one
    ['blokeatu', 'bolokeatu'],
    ['harria', 'aRia'],
    ['partida', 'baRtida'],
    ['txanda', 'Sanda'],
    ['{color}k', '{color}ka'],
    ['Googlek 3 AA, α–β', 'Googlek 3 AA, α–β'],
  ]) {
    const written = inIrulegi(basque);
    assert.equal(written.normalize('NFKC'), sounds);
    assert.doesNotMatch(written, /[ｂｄｇｋｔ](?![ａｅｉｏｕ])/u, basque);
  }
});

test('Konkani in Roman letters leaves out the a that is not heard', () => {
  for (const [devanagari, roman] of [
    ['करता', 'korta'], // does; also the examples of the article on Konkani alphabets
    ['करप', 'korop'],
    ['करपाची', 'korpachi'],
    ['करतना', 'kortona'],
    ['देव', 'dev'],
    ['मिरसांग', 'mirsang'],
    ['मेळ्ळो', 'mell’lo'],
    ['केल्लो', 'kel’lo'],
    ['सगळ्यो', 'soglleo'],
    ['दाखयात', 'dakhoiat'],
    ['जावन', 'zaun'],
    ['घेवंक', 'gheunk'],
    ['हातांनी', 'hatamni'],
    ['न्हय', 'nhoi'],
    ['पयलो', 'poilo'],
    ['खंयचो', 'khoincho'],
    ['मनशाक', 'mon’xak'],
    ['कोडान', 'codan'],
  ])
    assert.equal(inRomi(devanagari, 'a word'), roman);
  assert.throws(() => inRomi('कz्'), /No syllable/);
});

test('the font of Kandevi has a glyph for every syllable (if not: konkani/kandevi-font/build.py)', () => {
  const drawn = new Set(
    readFileSync(new URL('./konkani/kandevi-font/syllables.txt', import.meta.url), 'utf8').split('\n'),
  );
  const syllable = /[क-हऱळ](?:्[क-हऱळ])*[ा-ौॅॉृ्]?[ंँ]?|(?:अॅ|[अ-औऍऑऋ])[ंँ]?/gu;
  const shown = [...textsOf('kok').values()].flatMap((text) => text.match(syllable) ?? []);
  assert.ok(shown.length > 1000);
  assert.deepEqual(
    shown.filter((part) => !drawn.has(part)),
    [],
  );
});

/** Terms that stand in brackets behind their translation, and the names of games and models. */
const TERMS = 'negamax quiescence search paranoid schema chess checkers Go ushabti Lai Sue Thai Ram Khamhaeng'.split(
  ' ',
);

/** Abbreviations, units and variables. */
const KEPT_WORDS = 'AI IA AA s ms min e px Eval k n α β'.split(' ');

/** The signs of each script. Digits and marks are not letters, so they need no place here. */
const SCRIPTS = {
  ar: /[\p{Script=Arabic}\p{M}]+/gu,
  'ar-x-kufic': /[\p{Script=Arabic}\p{M}]+/gu,
  'ar-Hebr': /[\p{Script=Hebrew}\p{M}]+/gu,
  'ar-Syrc': /[\p{Script=Syriac}\p{M}]+/gu,
  'ar-Samr': /[\p{Script=Samaritan}\p{M}]+/gu,
  'ar-Grek': /[\p{Script=Greek}\p{M}]+/gu,
  'ar-Nbat': /\p{Script=Nabataean}+/gu,
  'ar-Narb': /\p{Script=Old_North_Arabian}+/gu,
  'ar-Sarb': /\p{Script=Old_South_Arabian}+/gu,
  'az-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'az-Armn': /[\p{Script=Armenian}\p{M}]+/gu,
  'az-Cyrl': /\p{Script=Cyrillic}+/gu,
  'az-Geor': /\p{Script=Georgian}+/gu,
  'ban-Bali': /[\p{Script=Balinese}\p{M}]+/gu,
  bho: /[\p{Script=Devanagari}\p{M}]+/gu,
  'bho-Kthi': /[\p{Script=Kaithi}\p{M}]+/gu,
  'bik-Tglg': /[\p{Script=Tagalog}\p{M}]+/gu,
  bo: /[\p{Script=Tibetan}\p{M}]+/gu,
  'bo-Phag': /\p{Script=Phags_Pa}+/gu,
  'bo-Soyo': /[\p{Script=Soyombo}\p{M}]+/gu,
  'bo-Zanb': /[\p{Script=Zanabazar_Square}\p{M}]+/gu,
  dz: /[\p{Script=Tibetan}\p{M}]+/gu,
  'eo-Shaw': /\p{Script=Shavian}+/gu,
  'eu-x-irulegi': /[\uff21-\uff5a]+/gu,
  'fr-Dupl': /\p{Script=Duployan}+/gu,
  kok: /[\p{Script=Devanagari}\p{M}]+/gu,
  'kok-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'kok-Knda': /[\p{Script=Kannada}\p{M}]+/gu,
  'kok-Mlym': /[\p{Script=Malayalam}\p{M}]+/gu,
  'kok-Modi': /[\p{Script=Modi}\p{M}]+/gu,
  'nus-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  pa: /[\p{Script=Gurmukhi}\p{M}]+/gu,
  'pa-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'pa-Deva': /[\p{Script=Devanagari}\p{M}]+/gu,
  'pa-Mahj': /\p{Script=Mahajani}+/gu,
  sr: /\p{Script=Cyrillic}+/gu,
};
/** Names keep their letters, and in Basque their endings: "Googlek", "B-ren". */
const NAMED = new RegExp(`(?:${NAMES}|AA|${ABBREVIATIONS}|[ABC])-?\\p{Ll}*`, 'gu');
const NAMES_WITH_ENDINGS = [...textsOf('eu').values()]
  .flatMap((text) => text.match(NAMED) ?? [])
  .flatMap((name) => name.split(/[^\p{L}]+/u));

for (const [lang, sign] of Object.entries(SCRIPTS))
  test(`${lang}: no text is left in other letters, except the names and formulas Persian keeps too`, () => {
    const names = lang === 'eu-x-irulegi' ? NAMES_WITH_ENDINGS : [];
    assertOwnScript(textsOf(lang), sign, ...KEPT_WORDS, ...TERMS, ...names);
  });

const byCode = new Map<string, Language>(allLanguages.map((language) => [language.code, language]));

/** The fonts that open-fonts/fetch.py makes: family → files. */
const openFonts: readonly { family: string; files: Record<string, string> }[] = JSON.parse(
  readFileSync(new URL('./open-fonts/fonts.json', import.meta.url), 'utf8'),
);
const FILES = new Map([
  ...openFonts.map(({ family, files }) => [family, Object.keys(files).map((file) => `open-fonts/${file}`)] as const),
  ['Safaitic', ['arabic/safaitic-400.woff2', 'arabic/safaitic-700.woff2']] as const,
  ['Irulegi', ['basque/irulegi-400.woff2', 'basque/irulegi-700.woff2']] as const,
  ['Kandevi', ['konkani/kandevi-400.woff2', 'konkani/kandevi-700.woff2']] as const,
  ['Civilite', ['french/civilite-400.woff2', 'french/civilite-700.woff2']] as const,
]);

test('a font of this site has every sign its language shows', () => {
  let checked = 0;
  for (const language of byCode.values()) {
    const files = FILES.get(language.font?.family ?? '') ?? [];
    const script = SCRIPTS[folderOf(language) as keyof typeof SCRIPTS];
    if (!files.length || !script) continue;
    const texts = textsOf(language.code);
    texts.delete('photo.cameraSideWords'); // from the names a device gives its cameras
    const signs = new Set([...texts.values()].flatMap((text) => text.match(script) ?? []).join(''));
    for (const file of files) {
      const has = new Set(charactersOf(readFileSync(new URL(file, import.meta.url))));
      const lacks = [...signs].filter((sign) => !has.has(sign.codePointAt(0)!));
      assert.deepEqual(lacks, [], `${language.code}: ${file}`);
      checked++;
    }
  }
  assert.ok(checked >= 10, `only ${checked} fonts`);
});

test('the script decides which way a page of Arabic reads and which digits a page of Dzongkha has', () => {
  for (const { code } of allLanguages.filter(({ code }) => code.split('-')[0] === 'ar'))
    assert.equal(direction(code), /-(?:Latn|Grek)$/.test(code) ? 'ltr' : 'rtl', code);
  const digits = (lang: string) => new Intl.NumberFormat(numberLocales(lang)).format(123456);
  assert.equal(digits('dz'), '༡,༢༣,༤༥༦');
  assert.equal(digits('dz-x-joyig'), '༡,༢༣,༤༥༦');
  assert.equal(digits('dz-Latn'), '1,23,456');
  assert.equal(digits('ar-Samr'), '123,456');
});
