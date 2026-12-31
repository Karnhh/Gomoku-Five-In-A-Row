// The spellers of the scripts that came last, most of them old ones, each on a few words. Where a word is known from a
// book, a stone or a guide of the script, the sample is that word.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inNagri } from './bengali/nagri.ts';
import { inZhuyin } from './chinese/zhuyin.ts';
import { inDeseret } from './english/deseret.ts';
import { inGothicLetters } from './gothic/letters.ts';
import { inCypriot } from './greek/cypriot.ts';
import { inKhojki } from './gujarati/khojki.ts';
import { inJawi } from './indonesian/jawi.ts';
import { inOldTurkic } from './kyrgyz/orkhon.ts';
import { inGlagolitic } from './macedonian/glagolitic.ts';
import { inNewa } from './maithili/newa.ts';
import { inModi } from './marathi/modi.ts';
import { inManichaean } from './persian/manichaean.ts';
import * as sanskrit from './sanskrit/scripts.ts';
import { inCacarakan } from './sundanese/cacarakan.ts';
import { inAjami } from './swahili/ajami.ts';

type Speller = (text: string, english?: string) => string;

const SAMPLES: Record<string, readonly [spell: Speller, ...words: (readonly [text: string, wanted: string])[]]> = {
  // from the guide of Ilham Nurwansah
  'Sundanese in Javanese letters': [
    inCacarakan,
    ['siki', 'ꦱꦶꦏꦶ'],
    ['poho', 'ꦥꦴꦲꦴ'],
    ['leuleus', 'ꦊꦴꦊꦴꦱ꧀'],
    ['jangjang', 'ꦗꦁꦗꦁ'],
    ['krama', 'ꦏꦿꦩ'],
    ['pandan', 'ꦥꦤ꧀ꦝꦤ꧀'],
  ],
  // as an inscription has the word for a man
  'Greek in the syllabary of Cyprus': [inCypriot, ['άνθρωπος', '𐠀𐠰𐠦𐠡𐠩'], ['5 δευτ.;', '5 𐠮𐠄𐠮.؟']],
  // the Lord's prayer in the Codex Argenteus, and a title page of 1869
  'Gothic in its alphabet': [inGothicLetters, ['Atta unsar þu in himinam', '𐌰𐍄𐍄𐌰 𐌿𐌽𐍃𐌰𐍂 𐌸𐌿 𐌹̈𐌽 𐌷𐌹𐌼𐌹𐌽𐌰𐌼']],
  'English in the Deseret alphabet': [
    inDeseret,
    ['The book of', '𐐜 𐐺𐐳𐐿 𐐱𐑂'],
    ['Read the picture again. The board as read.', '𐐡𐐨𐐼 𐑄 𐐹𐐮𐐿𐐽𐐲𐑉 𐐲𐑀𐐯𐑌. 𐐜 𐐺𐐬𐑉𐐼 𐐰𐑆 𐑉𐐯𐐼.'],
    ['Use of the site’s A', '𐐏𐐭𐑅 𐐱𐑂 𐑄 𐑅𐐴𐐻𐑅 A'],
  ],
  'Swahili in Arabic letters, with a sign for every vowel': [
    inAjami,
    ['Kiswahili', 'كِسْوَهِيلِ'],
    ['saa', 'سَاءَ'],
    ['mchezo, ng’ombe', 'مْچٖيزٗ، نݝٗونْبٖ'],
  ],
  'Indonesian in Jawi, with what stands before and behind a root': [
    inJawi,
    ['bahasa', 'بهاس'],
    ['menulis', 'منوليس'],
    ['permainan', 'ڤرماءينن'],
    ['keadaan', 'كأداءن'.replace('ك', 'ک')],
    ['langkah-langkahnya', 'لڠکه٢ڽ'],
  ],
  'Chinese in Zhuyin, as it is read in Taiwan': [
    inZhuyin,
    ['格子和棋子', 'ㄍㄜˊ ˙ㄗ ㄏㄢˋ ㄑㄧˊ ㄗˇ'],
    ['一行，看得到5顆', 'ㄧ ㄏㄤˊ，ㄎㄢˋ ˙ㄉㄜ ㄉㄠˋ 5 ㄎㄜ'],
    ['<b>重要</b>重新', '<b>ㄓㄨㄥˋ ㄧㄠˋ</b> ㄔㄨㄥˊ ㄒㄧㄣ'],
  ],
  'Marathi in Modi, with one i and one u': [inModi, ['मराठी', '𑘦𑘨𑘰𑘙𑘲'], ['१५', '15']],
  'Maithili in the Newar script': [inNewa, ['मैथिली।', '𑐩𑐿𑐠𑐶𑐮𑐷𑑋']],
  'Bengali in the Nagri of Sylhet, by ear': [inNagri, ['বাংলা', 'ꠛꠣꠋꠟꠣ'], ['দুঃখ', 'ꠖꠥꠇ꠆ꠈ'], ['খেলোয়াড়', 'ꠈꠦꠟꠧꠀꠠ']],
  'Gujarati in Khojki, with a sign for a doubled letter': [inKhojki, ['ગુજરાતી.', '𑈊𑈯𑈐𑈦𑈬𑈙𑈮𑈸'], ['નક્કી', '𑈞𑈈𑈷𑈮']],
  'Macedonian in Glagolitic': [inGlagolitic, ['Македонски', 'Ⰿⰰⰽⰵⰴⱁⱀⱄⰽⰹ'], ['Љубов', 'Ⰾⱐⱆⰱⱁⰲ']],
  'Kyrgyz in Old Turkic letters, whose consonants show the vowels': [
    inOldTurkic,
    ['түрк', '𐱆𐰈𐰼𐰛'],
    ['жок', '𐰗𐰆𐰵'],
    ['ата, эне', '𐰁𐱄𐰁، 𐰅𐰥𐰂'],
  ],
  'Persian in the letters of the Manichaeans': [inManichaean, ['آب و نان،', '𐫀𐫀𐫁 𐫈 𐫗𐫀𐫗𐫴'], ['۱۵ مهره‌ی', '15 𐫖𐫆𐫡𐫆‌𐫏']],
};

for (const [name, [spell, ...words]] of Object.entries(SAMPLES)) {
  test(name, () => {
    for (const [text, wanted] of words) assert.equal(spell(text), wanted.normalize('NFC'), text);
  });
}

test('Sanskrit is the same text in six scripts of India and Sri Lanka', () => {
  const written = {
    inBrahmi: '𑀓𑀾𑀱𑁆𑀡𑀂𑁇',
    inGrantha: '𑌕𑍃𑌷𑍍𑌣𑌃।',
    inNandinagari: '𑦮𑧖𑧌𑧠𑦼𑧟।',
    inSharada: '𑆑𑆸𑆰𑇀𑆟𑆂𑇅',
    inSiddham: '𑖎𑖴𑖬𑖿𑖜𑖾𑗂',
    inSinhala: 'කෘෂ්ණඃ.',
  };
  for (const [name, wanted] of Object.entries(written)) {
    assert.equal(sanskrit[name as keyof typeof written]('कृष्णः।'), wanted, name);
  }
  // three letters of Grantha never stand below each other
  assert.equal(sanskrit.inGrantha('पङ्क्तिः'), '𑌪𑌙𑍍\u200c𑌕𑍍𑌤𑌿𑌃');
  assert.equal(sanskrit.inSinhala('प्रज्ञा'), 'ප්\u200dරඥා');
});
