// Unit tests for keepTogether() in text.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINE_RULES } from './lineBreaks.ts';
import { keepTogether, plainSpaces } from './text.ts';

const NO_BREAK = '\u00a0';

test('a board size stays whole', () => {
  assert.equal(keepTogether('a 15 × 15 board'), `a${NO_BREAK}15${NO_BREAK}×${NO_BREAK}15 board`);
  assert.equal(keepTogether('กระดาน 15 × 15 ใคร'), `กระดาน${NO_BREAK}15${NO_BREAK}×${NO_BREAK}15 ใคร`);
});

test('the rules of a language change nothing in another, and every space they tie can be found again', () => {
  const text = '5 stones, 5 वटा गोटी, 5 bước, w grze 5 · 10⁵ droe';
  for (const lang of Object.keys(LINE_RULES)) assert.equal(plainSpaces(keepTogether(text, lang)), text, lang);
  assert.equal(keepTogether('5 bước', 'vi'), `5${NO_BREAK}bước`);
  assert.equal(keepTogether('5 bước', 'ace'), '5 bước');
  assert.equal(keepTogether('10⁵ ปม', 'th-x-laisue'), `10⁵${NO_BREAK}ป\u2060ม`);
});

test('a range stays whole', () => {
  assert.equal(keepTogether('10–14 moves, α–β'), '10–\u206014 moves, α–\u2060β'.replace(' m', `${NO_BREAK}m`));
  assert.equal(plainSpaces(keepTogether('10–14 moves')), '10–14 moves');
});

test('keeps a short ending with the number, the abbreviation or the name in front of it', () => {
  assert.equal(keepTogether('AI-up, Google-a, 3-dən, B-ren'), 'AI-\u2060up, Google-\u2060a, 3-\u2060dən, B-\u2060ren');
  assert.equal(keepTogether('iPhone-ой Worker-ын'), 'iPhone-\u2060ой Worker-\u2060ын');
  assert.equal(keepTogether('Neuro-symbolic JSON-ngujariaqaqtuq all-in'), 'Neuro-symbolic JSON-ngujariaqaqtuq all-in');
  assert.equal(keepTogether('15 × 15 -laudalle', 'fi'), `15${NO_BREAK}×${NO_BREAK}15${NO_BREAK}-\u2060lau\u00addalle`);
});

test('a number keeps the word it counts', () => {
  assert.equal(keepTogether('ได้ 5 ตัวก่อนชนะ'), `ได้${NO_BREAK}5${NO_BREAK}ตัวก่อนชนะ`);
  assert.equal(keepTogether('Done in 1.0 s'), `Done in 1.0${NO_BREAK}s`);
  assert.equal(keepTogether('คิดเสร็จใน 1.0 วินาที'), `คิดเสร็จใน 1.0${NO_BREAK}วินาที`);
  assert.equal(keepTogether('0.3 วิ'), `0.3${NO_BREAK}วิ`);
  assert.equal(keepTogether('8 players'), `8${NO_BREAK}players`);
  assert.equal(keepTogether('Player 8'), `Player${NO_BREAK}8`);
});

test('a dot between two parts stays with the first one', () => {
  assert.equal(keepTogether('Black · moves first'), `Black${NO_BREAK}· moves first`);
  assert.equal(keepTogether(' · first'), `${NO_BREAK}· first`);
  assert.equal(keepTogether('𓅱𓈙𓃀𓏏 : 𓊪𓅱'), `𓅱𓈙𓃀𓏏${NO_BREAK}: 𓊪𓅱`);
  assert.equal(keepTogether('หมากจาง ๆ ก่อน'), `หมากจาง${NO_BREAK}ๆ ก่อน`);
});

test('text without numbers, long numbers and times are left alone', () => {
  assert.equal(keepTogether('Line up five in any direction to win.'), 'Line up five in any direction to win.');
  assert.equal(keepTogether('year 2026 now'), 'year 2026 now');
  assert.equal(keepTogether('15 ใครเรียงได้'), '15 ใครเรียงได้');
  assert.equal(keepTogether('at 10:30 today'), 'at 10:30 today');
  assert.equal(keepTogether('1. Getting around'), '1. Getting around');
});

test('plainSpaces undoes it for search', () => {
  assert.equal(plainSpaces(keepTogether('Player 8 wins')), 'Player 8 wins');
});

test('the goal stays in one piece', () => {
  assert.equal(
    keepTogether('First to five in a row wins.'),
    `First to five${NO_BREAK}in${NO_BREAK}a${NO_BREAK}row wins.`,
  );
  assert.equal(keepTogether('Line up 5 in a row'), `Line up${NO_BREAK}5${NO_BREAK}in${NO_BREAK}a${NO_BREAK}row`);
});

test('a Japanese number stays with its counter and the word before it', () => {
  const JOINER = '\u2060';
  assert.equal(keepTogether('先に5つ並べた方の勝ち'), `先に5${JOINER}つ並べた方の勝ち`);
  assert.equal(keepTogether('プレイヤー1の番'), `プレイヤー${JOINER}1${JOINER}の番`);
  assert.equal(keepTogether('3手目'), `3${JOINER}手${JOINER}目`);
  assert.equal(keepTogether('プレイヤー1が先手', 'ja'), `${[...'プレイヤー1が'].join(JOINER)}先手`); // whole, even on a small button
  assert.equal(keepTogether('約10⁵⁷年'), `約${JOINER}10⁵⁷${JOINER}年`);
  assert.equal(plainSpaces(keepTogether('第3節で5手')), '第3節で5手');
  // Cantonese has the same letters
  assert.equal(keepTogether('玩家1行先，每人5分鐘'), `玩家${JOINER}1${JOINER}行先，每人5${JOINER}分${JOINER}鐘`);
});

test('a Vietnamese number stays with the words around it', () => {
  assert.equal(keepTogether('Người 1 có 5 giây', 'vi'), `Người${NO_BREAK}1 có 5${NO_BREAK}giây`);
  assert.equal(
    keepTogether('khoảng 10⁵ nút, 15 dòng chữ', 'vi'),
    `khoảng${NO_BREAK}10⁵${NO_BREAK}nút, 15${NO_BREAK}dòng chữ`,
  );
});

test('a Nepali number and a case ending stay with their word', () => {
  assert.equal(keepTogether('खेलाडी १ वा ५ गोटी', 'ne'), `खेलाडी${NO_BREAK}१ वा ५${NO_BREAK}गोटी`);
  assert.equal(
    keepTogether('AI ले १५ × १५ को बोर्ड', 'ne'),
    `AI${NO_BREAK}ले १५${NO_BREAK}×${NO_BREAK}१५${NO_BREAK}को बोर्ड`,
  );
  assert.equal(keepTogether(' ले सुरु गर्छ', 'ne'), `${NO_BREAK}ले सुरु गर्छ`); // after a button
  assert.equal(keepTogether(' · ', 'ne'), `\u2060${NO_BREAK}· `); // or it would start a line after "।"
  assert.equal(keepTogether('“खेल्नुहोस्” मा MAX र MIN', 'ne'), `“खेल्नुहोस्”${NO_BREAK}मा MAX र MIN`);
});

test('a Telugu number stays with what it counts or numbers, whatever its ending', () => {
  assert.equal(keepTogether('ప్లేయర్ 1కు 5 పావులు', 'te'), `ప్లేయర్${NO_BREAK}1కు 5${NO_BREAK}పావులు`);
  assert.equal(keepTogether('తనిఖీ 2, 30 సెకన్లలోగా', 'te'), `తనిఖీ${NO_BREAK}2, 30${NO_BREAK}సెకన్లలోగా`);
});

test('a Tulu number stays with what it counts or numbers, whatever its ending', () => {
  assert.equal(keepTogether('ಗೊಬ್ಬುನಾರ್ 1 5 ಕಲ್ಲುಲು', 'tcy'), `ಗೊಬ್ಬುನಾರ್${NO_BREAK}1 5${NO_BREAK}ಕಲ್ಲುಲು`);
  assert.equal(keepTogether('ಬಾಕಿಲ್ 2, 30 ಸೆಕೆಂಡ್‌ಡ್', 'tcy'), `ಬಾಕಿಲ್${NO_BREAK}2, 30${NO_BREAK}ಸೆಕೆಂಡ್‌ಡ್`);
});

test('a Santali number stays with what it counts or numbers', () => {
  assert.equal(keepTogether('ᱡᱟᱸᱪ ᱒ ᱨᱮ ᱕ ᱫᱷᱤᱨᱤ', 'sat'), `ᱡᱟᱸᱪ${NO_BREAK}᱒ ᱨᱮ ᱕${NO_BREAK}ᱫᱷᱤᱨᱤ`);
  assert.equal(keepTogether(' · ', 'sat'), `\u2060${NO_BREAK}· `); // or it would start a line after "᱾"
});

test('an Acehnese number stays with what it counts', () => {
  assert.equal(keepTogether('Peumeu’èn 2 na 30 detik', 'ace'), `Peumeu’èn${NO_BREAK}2 na${NO_BREAK}30${NO_BREAK}detik`);
  assert.equal(keepTogether('bak 5 droe', 'ace'), `bak${NO_BREAK}5${NO_BREAK}droe`);
});

test('a Samoan number stays with the word before it and what it counts, with or without marks', () => {
  assert.equal(keepTogether('Toʻa 2 i le 30 sekone', 'sm'), `Toʻa${NO_BREAK}2 i le${NO_BREAK}30${NO_BREAK}sekone`);
  assert.equal(
    keepTogether('Toa 2 e 3 taumafaiga', 'sm-x-nomarks'),
    `Toa${NO_BREAK}2 e${NO_BREAK}3${NO_BREAK}taumafaiga`,
  );
});

test('a Tamazight number stays with the little word behind it and what it counts, in every script', () => {
  assert.equal(keepTogether('Amurar 1, 5 n iẓṛan', 'zgh-Latn'), `Amurar${NO_BREAK}1, 5${NO_BREAK}n${NO_BREAK}iẓṛan`);
  assert.equal(keepTogether('ⴰⵎⵓⵔⴰⵔ 1, 5 ⵏ ⵉⵥⵕⴰⵏ', 'zgh-Tfng'), `ⴰⵎⵓⵔⴰⵔ${NO_BREAK}1, 5${NO_BREAK}ⵏ${NO_BREAK}ⵉⵥⵕⴰⵏ`);
  assert.equal(keepTogether('أمورار 1، 5 ن إڞران', 'zgh-Arab'), `أمورار${NO_BREAK}1، 5${NO_BREAK}ن${NO_BREAK}إڞران`);
});

test('a Dhivehi number stays with what it counts, and in Latin letters an ending with its word', () => {
  assert.equal(keepTogether('5 މިނެޓު، 2 ފިޔަވަޅުގެ', 'dv'), `5${NO_BREAK}މިނެޓު، 2${NO_BREAK}ފިޔަވަޅުގެ`);
  assert.equal(keepTogether('ކުޅުންތެރިޔާ 1', 'dv'), `ކުޅުންތެރިޔާ${NO_BREAK}1`);
  assert.equal(keepTogether('5 minetu hure-eve', 'dv-Latn'), `5${NO_BREAK}minetu hure-\u2060eve`);
});

test('a Tswana number stays with the little word before it, an Urdu one with what it counts', () => {
  assert.equal(keepTogether('matlapa a le 5, Motshameki 2', 'tn'), `matlapa a le${NO_BREAK}5, Motshameki${NO_BREAK}2`);
  assert.equal(keepTogether('5 منٹ', 'ur'), `5${NO_BREAK}منٹ`);
  assert.equal(keepTogether('5 minute', 'ur-Latn'), `5${NO_BREAK}minute`);
});

test('a Tigrinya number stays with what it counts or numbers', () => {
  assert.equal(keepTogether('ተጻዋታይ 1 ኣብ ኣፍደገ 2', 'ti'), `ተጻዋታይ${NO_BREAK}1 ኣብ ኣፍደገ${NO_BREAK}2`);
  assert.equal(keepTogether('28 ኣእማን ን5 ካልኢት', 'ti'), `28${NO_BREAK}ኣእማን ን5${NO_BREAK}ካልኢት`);
});

test('an Udmurt number stays with its ending and with what it counts', () => {
  assert.equal(keepTogether('1-тӥ капка, 5 вамыш', 'udm'), `1-\u2060тӥ капка, 5${NO_BREAK}вамыш`);
  assert.equal(keepTogether('MAX-лы ог 10⁵ герӟет', 'udm'), `MAX-\u2060лы ог 10⁵${NO_BREAK}герӟет`);
});

test('a Korean number stays with the word before it', () => {
  assert.equal(keepTogether('플레이어 1 차례'), `플레이어${NO_BREAK}1 차례`);
  assert.equal(keepTogether('백돌 6개와 약 10⁷⁰'), `백돌${NO_BREAK}6개와 약${NO_BREAK}10⁷⁰`);
});

test('a one-letter Polish word moves to the next line with the word after it', () => {
  assert.equal(keepTogether('Kamień w rzędzie', 'pl'), `Kamień w${NO_BREAK}rzędzie`);
  assert.equal(keepTogether('I z kim, i o co?', 'pl'), `I${NO_BREAK}z${NO_BREAK}kim, i${NO_BREAK}o${NO_BREAK}co?`);
  assert.equal(keepTogether('Kamień w rzędzie'), 'Kamień w rzędzie');
});

test('a Georgian ending stays with its word, and long words get soft hyphens', () => {
  const SOFT_HYPHEN = '\u00ad';
  assert.equal(keepTogether('AI-ის 9-ვე', 'ka'), 'AI-\u2060ის 9-\u2060ვე');
  assert.equal(keepTogether('შემთხვევით', 'ka'), `შემთხ${SOFT_HYPHEN}ვე${SOFT_HYPHEN}ვით`);
  assert.equal(keepTogether('მოთამაშე', 'ka'), `მო${SOFT_HYPHEN}თა${SOFT_HYPHEN}მა${SOFT_HYPHEN}შე`);
  assert.equal(keepTogether('საშუალო', 'ka'), `სა${SOFT_HYPHEN}შუა${SOFT_HYPHEN}ლო`);
  assert.equal(keepTogether('მოჭრა', 'ka'), 'მოჭრა');
  assert.equal(plainSpaces(keepTogether('საანალიზო დაფა', 'ka')), 'საანალიზო დაფა');
});

test('a consonant of two letters is never divided, and a divided word still keeps its number', () => {
  const divided = (text: string, lang: string) =>
    keepTogether(text, lang).replaceAll('\u00ad', '·').replaceAll(NO_BREAK, '_');
  assert.equal(divided('Hilingon', 'bik'), 'Hili·ngon');
  assert.equal(divided('Pošaljite', 'sr-Latn'), 'Poša·ljite');
  assert.equal(divided('khatarnaak', 'bho-Latn'), 'kha·tar·naak');
  assert.equal(divided('Parakawat 1 enot', 'bik'), 'Para·ka·wat_1 enot');
  assert.equal(divided('прагледжаных', 'be'), 'праг·ле·джа·ных');
  assert.equal(divided('хьалхарачух', 'ce'), 'хьал·ха·ра·чух');
  assert.equal(divided('тӀулгийн', 'ce'), 'тӀул·гийн');
  assert.equal(divided('churaykunalla', 'qu'), 'chu·ray·ku·nalla');
});

test('no language divides a name in Latin letters', () => {
  const names = 'Gomoku Google Gemini Vercel TypeScript Safari Continuity Camera';
  for (const lang of Object.keys(LINE_RULES)) assert.ok(!keepTogether(names, lang).includes('\u00ad'), lang);
});

test('a Sanskrit word is never divided inside a cluster of consonants', () => {
  const divided = (text: string) => keepTogether(text, 'sa').replaceAll('\u00ad', '·');
  assert.equal(divided('क्रीडावृक्षस्य'), 'क्री·डा·वृ·क्ष·स्य');
  assert.equal(divided('कृष्णः'), 'कृष्णः');
});

test('a Mam letter with a hyphen stays with its word, and no Sanskrit line starts with a dash', () => {
  assert.equal(keepTogether('toj t-xaq', 'mam'), 'toj t-\u2060xaq');
  assert.equal(keepTogether('वारः – कृष्णः', 'sa'), `वारः${NO_BREAK}– कृष्णः`);
});

test('a Kapampangan number stays with the little word behind it and what it counts', () => {
  assert.equal(keepTogether('5 a batu', 'pam'), `5${NO_BREAK}a${NO_BREAK}batu`);
});

test('numbers stay with their words, and long words get their places, in scripts written after another one', () => {
  const shown = (text: string, lang: string) =>
    keepTogether(text, lang).replaceAll('\u00ad', '|').replaceAll(NO_BREAK, '_');
  assert.equal(shown('⠠⠛⠁⠞⠑ ⠼⠃ ⠕⠋ ⠼⠉ ⠛⠁⠞⠑⠎', 'en-Brai'), '⠠⠛⠁⠞⠑_⠼⠃ ⠕⠋ ⠼⠉_⠛⠁⠞⠑⠎');
  assert.equal(shown('⠎⠉⠗⠑⠑⠝⠎⠓⠕⠞ ⠼⠁⠃⠚⠚', 'en-Brai'), '⠎⠉⠗⠑⠑⠝|⠎⠓⠕⠞_⠼⠁⠃⠚⠚'); // no place in a number
  assert.equal(shown('⠝⠑⠥⠗⠕⠤⠎⠽⠍⠃⠕⠇⠊⠉ ⠼⠉⠤⠼⠓', 'en-Brai'), '⠝⠑⠥|⠗⠕⠤\u200b⠎⠽⠍⠃⠕|⠇⠊⠉_⠼⠉⠤⠼⠓');
  assert.equal(shown('charaktiristikon', 'el-Latn'), 'cha|rak|ti|ris|ti|kon');
  assert.equal(shown('Ⴋⴍⴇⴀⴋⴀⴘⴄ', 'ka-Geok'), 'Ⴋⴍⴇⴀ|ⴋⴀⴘⴄ');
  assert.equal(shown('krīḍakasaṅkhyā', 'sa-Latn'), 'krī|ḍa|ka|saṅkhyā');
  assert.equal(shown('ᮃᮒᮥᮛᮔ᮪', 'su-Sund'), 'ᮃᮒᮥ|ᮛᮔ᮪'); // never in front of a letter without a vowel
  assert.equal(shown('ᒪᓕᒐᐃᑦ', 'iu-Cans'), 'ᒪᓕᒐ|ᐃᑦ');
  assert.equal(shown('3 ᜀ ᜐᜓᜊᜓᜃ᜔', 'pam-x-kulitan'), '3_ᜀ_ᜐᜓᜊᜓᜃ᜔');
  assert.equal(keepTogether('MAX-er', 'bn-Latn'), 'MAX-\u2060er');
});

test('an equation and the keys to paste a picture stay whole in every language', () => {
  assert.equal(keepTogether('with b = 3 and m = 2'), `with b${NO_BREAK}=${NO_BREAK}3 and m${NO_BREAK}=${NO_BREAK}2`);
  assert.equal(keepTogether('粘贴（Ctrl/Cmd + V）', 'zh-CN'), `粘贴（Ctrl/Cmd${NO_BREAK}+${NO_BREAK}V）`);
  assert.equal(keepTogether('Web = 3'), 'Web = 3');
});

test('a number behind the name of a section or a player lets the next word go to another line', () => {
  assert.equal(
    keepTogether('Bagian 3 mengurangi 5 daun', 'id'),
    `Bagian${NO_BREAK}3 mengu\u00adrangi${NO_BREAK}5${NO_BREAK}daun`,
  );
  assert.equal(
    keepTogether('La sección 4 muestra 9 hojas', 'es'),
    `La sección${NO_BREAK}4 muestra${NO_BREAK}9${NO_BREAK}hojas`,
  );
  assert.equal(keepTogether('भाग 3 में 5 गोटियाँ', 'hi'), `भाग${NO_BREAK}3 में${NO_BREAK}5${NO_BREAK}गोटियाँ`);
  // the same with "0/3" and with two digits
  assert.equal(keepTogether('Jogadór 0/3 prontu', 'tet'), `Joga\u00addór${NO_BREAK}0/3 prontu`);
  assert.equal(keepTogether('Tulonkɛla 0/3 labɛnnen don', 'bm-Latn'), `Tulonkɛla${NO_BREAK}0/3 labɛnnen don`);
  assert.equal(keepTogether('La sección 12 muestra', 'es'), `La sección${NO_BREAK}12 muestra`);
});

test('an ending stays with the Latin letters or the figure in front of it in Marathi and Bengali', () => {
  assert.equal(keepTogether('MAX चा १५ मध्ये', 'mr'), `MAX${NO_BREAK}चा${NO_BREAK}१५${NO_BREAK}मध्ये`);
  assert.equal(keepTogether('MAX-এর', 'bn'), 'MAX-\u2060এর');
  assert.equal(keepTogether('৮-এর', 'bn'), '৮-\u2060এর');
});

test('no Russian line ends in a word of one letter or starts with a dash', () => {
  assert.equal(keepTogether('ход в игре — и ответ', 'ru'), `ход в${NO_BREAK}игре${NO_BREAK}— и${NO_BREAK}ответ`);
});

test('a Chinese number stays with its counter and with the word that leads up to it', () => {
  assert.equal(keepTogether('第1关，玩家1，5分钟', 'zh-CN'), '第\u20601\u2060关，玩家\u20601，5\u2060分\u2060钟');
});

test('a syllable of Zhuyin stays whole: its light tone in front of it, and lines end behind punctuation', () => {
  assert.equal(keepTogether('˙ㄉㄜ ㄑㄧˊ，ㄗˇ（ㄧ）', 'zh-Bopo'), '˙\u2060ㄉㄜ ㄑㄧˊ，\u200bㄗˇ\u200b（ㄧ）');
  assert.equal(keepTogether('ㄨㄢˊ ㄐㄧㄚ 1 ㄒㄧㄢ ㄗㄡˇ', 'zh-Bopo'), 'ㄨㄢˊ ㄐㄧㄚ\u00a01 ㄒㄧㄢ ㄗㄡˇ');
});

test('the old scripts divide long words between their syllables', () => {
  const parts = (text: string, lang: string) => keepTogether(text, lang).split('\u00ad');
  assert.deepEqual(parts('𐠀𐠚𐠡𐠊𐠮', 'el-Cprt'), ['𐠀𐠚', '𐠡', '𐠊𐠮']);
  assert.deepEqual(parts('𐌲𐌰𐌺𐌹𐌿𐍃𐌴𐌹𐌽𐌰𐌹𐍃', 'got-Goth').join('-'), '𐌲𐌰𐌺𐌹𐌿-𐍃𐌴𐌹-𐌽𐌰𐌹𐍃');
  assert.deepEqual(parts('𑌵𑌿𑌶𑍍𑌲𑍇𑌷𑌣𑌮𑍍', 'sa-Gran'), ['𑌵𑌿𑌶𑍍𑌲𑍇', '𑌷', '𑌣𑌮𑍍']); // not inside 𑌶𑍍𑌲
});
