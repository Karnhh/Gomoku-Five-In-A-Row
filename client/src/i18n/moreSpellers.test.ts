// The spellers of Balochi, Bengali, English, Georgian, Greek, Hausa, Hindi, Inuktitut, Kapampangan, Kyrgyz, Maithili,
// Sanskrit, Santali, Sundanese, Thai, Tulu and Urdu, each on a few words. spellers.test.ts has the others.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inLatin as balochiInLatin } from './balochi/latin.ts';
import { inLatin as bengaliInLatin } from './bengali/latin.ts';
import { inEnglishBraille } from './braille/english.ts';
import { inThaiBraille } from './braille/thai.ts';
import { inChurchLetters } from './georgian/church.ts';
import { inLatin as greekInLatin } from './greek/latin.ts';
import { inAjami } from './hausa/ajami.ts';
import { inLatin as hindiInLatin } from './hindi/latin.ts';
import { inSyllabics } from './inuktitut/syllabics.ts';
import { inKulitan } from './kapampangan/kulitan.ts';
import { inArabic as kyrgyzInArabic } from './kyrgyz/arabic.ts';
import { inTirhuta } from './maithili/tirhuta.ts';
import { inLatin as sanskritInLatin } from './sanskrit/latin.ts';
import * as santali from './santali/scripts.ts';
import { inSundaneseScript } from './sundanese/script.ts';
import { namesOf, textsOf } from './testTexts.ts';
import { inTigalari } from './tulu/tigalari.ts';
import { inDevanagari as urduInDevanagari } from './urdu/devanagari.ts';

type Speller = (text: string, english?: string) => string;
type Sample = readonly [spell: Speller, text: string, wanted: string, english?: string];

const SAMPLES: Record<string, readonly Sample[]> = {
  'Greek as passports write it': [
    [greekInLatin, 'Αριθμοί παικτών πάνω στις πέτρες', 'Arithmoi paikton pano stis petres'],
    [greekInLatin, 'Η τιμή α ανεβαίνει', 'I timi α anevainei'], // the α of the search stays
  ],
  'Hindi and Bengali as in messages, with capitals where a sentence begins': [
    [hindiInLatin, 'गोटियों पर खिलाड़ी की संख्या। नियम', 'Gotiyon par khilaadi ki sankhya. Niyam'],
    [bengaliInLatin, 'ঘুঁটিতে খেলোয়াড়ের নম্বর', 'Ghutite kheloyarer nombor'],
  ],
  'Sanskrit with the marks of scholars, without capitals': [
    [sanskritInLatin, 'गुटिकासु क्रीडकसङ्ख्या', 'guṭikāsu krīḍakasaṅkhyā'],
    [sanskritInLatin, '२. नियमाः', '2. niyamāḥ'],
  ],
  'Balochi in the letters of Balòtin': [
    [balochiInLatin, 'سنگانی سرا لیبوکانی نمبر', 'Sengàni sarà lèbòkàni nambar'],
    [balochiInLatin, '2۔ رہبند', '2. Rahband'],
    [balochiInLatin, 'منی سنگت، منی میکس', 'Mani sangat, minimax'],
  ],
  'Urdu as it is printed in India': [
    [urduInDevanagari, 'مہروں پر کھلاڑی کے نمبر', 'मोहरों पर खिलाड़ी के नंबर'],
    [urduInDevanagari, '2۔ قواعد', '2. क़वायद'],
    [urduInDevanagari, 'میں', 'मैं', 'Main'], // "I", which looks like "in"
    [urduInDevanagari, 'اس میں، اس سے', 'इस में, उस से', 'Is mein, us se'],
  ],
  'Santali in four scripts': [
    [santali.inLatin, 'ᱫᱷᱤᱨᱤ ᱨᱮ ᱠᱷᱮᱞᱚᱸᱰᱤᱭᱟᱹ ᱱᱚᱢᱵᱚᱨ', 'Dhiri re khelõḍiyạ nombor'],
    [santali.inBengali, 'ᱫᱷᱤᱨᱤ ᱨᱮ ᱠᱷᱮᱞᱚᱸᱰᱤᱭᱟᱹ ᱱᱚᱢᱵᱚᱨ', 'ধিরি রে খেলঁডিয়া নম্বর'],
    [santali.inDevanagari, '᱒᱾ ᱱᱤᱭᱚᱢ', '2. नियम'],
    [santali.inOdia, 'ᱫᱷᱤᱨᱤ ᱨᱮ ᱠᱷᱮᱞᱚᱸᱰᱤᱭᱟᱹ ᱱᱚᱢᱵᱚᱨ', 'ଧିରି ରେ ଖେଲଁଡିୟା ନମ୍ବର'],
  ],
  'Hausa in Ajami, with every vowel': [[inAjami, 'Lambobin ƴan wasa a kan duwatsu', 'لَمْبُوبِنْ ۑَنْ وَاسَا اَ كَنْ دُوَاڟُو']],
  'Kyrgyz as in China': [[kyrgyzInArabic, 'Таштардагы оюнчулардын номери', 'تاشتارداعى ويۇنچۇلاردىن نومەرى']],
  'Georgian in the letters of the church, with their capitals': [
    [inChurchLetters, 'მოთამაშის ნომერი ქვებზე', 'Ⴋⴍⴇⴀⴋⴀⴘⴈⴑ ⴌⴍⴋⴄⴐⴈ ⴕⴅⴄⴁⴆⴄ'],
  ],
  'Inuktitut in syllabics': [
    [inSyllabics, 'Pinnguaqtiit naasautingit ujaqqani', 'ᐱᙳᐊᖅᑏᑦ ᓈᓴᐅᑎᖏᑦ ᐅᔭᖅᑲᓂ'],
    [inSyllabics, 'Maligait', 'ᒪᓕᒐᐃᑦ'],
  ],
  'Maithili in Tirhuta': [[inTirhuta, 'गोटीपर खेलाड़ीक संख्या', '𑒑𑒼𑒙𑒲𑒣𑒩 𑒐𑒹𑒪𑒰𑒛𑓃𑒲𑒏 𑒮𑓀𑒐𑓂𑒨𑒰']],
  'Tulu in Tigalari': [[inTigalari, 'ನಿಯಮೊಲು', '𑎥𑎹𑎫𑎪𑏇𑎭𑎻']],
  'Sundanese in its own script': [
    [inSundaneseScript, 'Nomer pamaén dina batu', 'ᮔᮧᮙᮨᮁ ᮕᮙᮆᮔ᮪ ᮓᮤᮔ ᮘᮒᮥ'],
    [inSundaneseScript, 'Aturan', 'ᮃᮒᮥᮛᮔ᮪'],
  ],
  'Kapampangan in Kulitan': [
    [inKulitan, 'Numeru ning mamyalung', 'ᜈᜓᜋᜁᜇᜓ ᜈᜒᜅ᜔ ᜋᜋᜒ\u200cᜁᜀᜎᜓᜅ᜔'],
    [inKulitan, 'Tuntunan', 'ᜆᜓᜈ᜔ᜆᜓᜈᜈ᜔'],
  ],
  'English and Thai in braille': [
    [inEnglishBraille, 'Player {n} of 3: “Gomoku”?', '⠠⠏⠇⠁⠽⠑⠗ {n} ⠕⠋ ⠼⠉⠒ ⠦Gomoku⠴⠦'],
    [inEnglishBraille, 'AI', '⠠⠠⠁⠊'],
    [inThaiBraille, 'หมายเลขผู้เล่น', '⠓⠍⠡⠽⠋⠇⠅\u200b⠏⠒⠲\u200b⠋⠇⠔⠝'],
    [inThaiBraille, '2. กติกา', '⠼⠃⠸⠲ ⠛⠳⠃⠛⠡'],
  ],
};

for (const [title, samples] of Object.entries(SAMPLES)) {
  test(`spells ${title}`, () => {
    for (const [spell, text, wanted, english = ''] of samples) assert.equal(spell(text, english), wanted);
  });
}

test('the lists of words stop at one they do not know', () => {
  assert.throws(() => urduInDevanagari('ککک'), /has no "ککک"/);
  assert.throws(() => urduInDevanagari('اس اس', 'is'), /does not say/);
  assert.throws(() => balochiInLatin('ککک'), /has no "ککک"/);
});

/** Kapampangan and Tulu are in fonts drawn for this site, which hold the syllables of the texts. */
for (const [lang, folder, syllable] of [
  ['pam-x-kulitan', 'kapampangan/kulitan-font', /[ᜀ-ᜐ](?:[ᜒᜓ]?[ᜀᜁᜂ]*(?:[ᜀ-ᜐ]᜔)?|᜔)/gu],
  [
    'tcy-Tutg',
    'tulu/tigalari-font',
    /\u{113d1}?[\u{11380}-\u{113b5}](?:\u{113d0}[\u{11380}-\u{113b5}])*[\u{113b8}-\u{113ce}]*/gu,
  ],
] as const) {
  test(`the font of ${lang} has a glyph for every syllable (if not: ${folder}/build.py)`, () => {
    const listed = readFileSync(new URL(`./${folder}/syllables.txt`, import.meta.url), 'utf8')
      .trim()
      .split('\n');
    const drawn = new Set(listed);
    const shown = [...textsOf(lang).values(), ...namesOf(lang).values()].flatMap((text) => text.match(syllable) ?? []);
    assert.ok(shown.length > 1000);
    assert.deepEqual(
      [...new Set(shown)].filter((part) => !drawn.has(part)),
      [],
    );
  });
}
