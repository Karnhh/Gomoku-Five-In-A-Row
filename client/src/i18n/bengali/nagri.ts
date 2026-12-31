// Bengali in Sylheti Nagri, a script of twenty-seven letters made to be learned in a few days. Muslims of Sylhet wrote
// and printed their puthis in it, in Bengali near to what they spoke, from the 16th century to the 1970s. It writes
// what is heard: one s, one n, one i and one u, and no letter that is silent.
import { inOrder, LetterTable } from '../letterTable.ts';
import { applied, type Rules } from '../rules.ts';

/** The start of a word. */
const START = '(?<![ঀ-৿])';
/** A breathed consonant is doubled with the plain one in front of it. */
const BREATHED: Rules = ['খক', 'ঘগ', 'ছচ', 'ঠট', 'ঢড', 'থত', 'ধদ', 'ফপ', 'ভব'].map(([breathed, plain]) => [
  new RegExp(`${breathed}্${breathed}`, 'g'),
  `${plain}্${breathed}`,
]);

/** From the spelling to the sounds, still in Bengali letters. */
const HEARD: Rules = [
  // as English words are said: account, software, Thailand, minimax
  [/অ্যা/g, 'এ'],
  [/য়্যা/g, 'এ'],
  [/(?<=ল)্যা(?=ন্ড)|(?<=ম)্যা(?=ক্স)/g, 'ে'],
  [/ড়|ঢ়/g, 'ৰ'], // one letter for both, here a sign of its own
  [/য়/g, 'ৱ'],
  [/ঃ(?=([ক-হ]))/g, '$1্'], // দুঃখ dukkho
  [/[ঃঁ]/g, ''],
  [/ৎ/g, 'ত'],
  [/ঐ/g, 'ওই'],
  [/ঔ/g, 'ওউ'],
  [/ৌ/g, 'োউ'],
  [/ঋ/g, 'রি'],
  [/ৃ/g, '্রি'],
  // the glide between two vowels is not written
  [/ওৱা/g, 'ওা'],
  [/ৱা/g, 'আ'],
  [/ৱে/g, 'এ'],
  [/ৱ[িী]/g, 'ই'],
  [/ৱ[ুূ]/g, 'উ'],
  [/ৱো/g, 'ও'],
  [/(?<=[িী])ৱ্?/g, 'ও'], // নিয়ম niom
  [/ৱ্?/g, 'এ'], // সময় somoe
  [new RegExp(`${START}ক্ষ`, 'g'), 'খ'],
  [/ক্ষ/g, 'ক্খ'],
  [new RegExp(`${START}জ্ঞ`, 'g'), 'গ'],
  [/জ্ঞ/g, 'গ্গ'],
  [/(?<=্[ক-ধশ-স])্ব/g, ''],
  [new RegExp(`${START}([ক-হ])্ব`, 'g'), '$1'],
  [/(?<=[^্ঙম])([কতটথদধশষস])্ব/g, '$1্$1'],
  [/র্য/g, 'র্জ'],
  [new RegExp(`${START}((?:[ক-হ]্)*[ক-হ])্যা?`, 'g'), '$1ে'], // ব্যাখ্যা bekkha
  [/হ্য/g, 'জ্ঝ'],
  [/(?<=্[ক-হ])্য|(?<=ং[ক-হ])্য/g, ''],
  [/([ক-হ])্য/g, '$1্$1'],
  [/ত্ম/g, 'ত্ত'],
  ...BREATHED,
  [/হ্ন/g, 'ন্ন'],
  [/ঙ(?=[ািীুূেো])/g, 'ংগ'],
  [/ঙ্?/g, 'ং'],
  [/[ণঞ]/g, 'ন'],
  [/্(?![ক-হৰ])/g, ''],
];

const NAGRI = new LetterTable(
  'Sylheti Nagri',
  [
    ...inOrder('আই', 0xa800),
    ...inOrder('উএও্', 0xa803),
    ...inOrder('কখগঘংচছজঝটঠডঢতথদধনপফবভমরলৰসহািুেো', 0xa807),
    ['ৈ', 'ꠂ'],
  ],
  { অ: 'ও', ঈ: 'ই', ঊ: 'উ', 'ী': 'ি', 'ূ': 'ু', শ: 'স', ষ: 'স', য: 'জ' },
);

/** A Bengali text in Sylheti Nagri. */
export const inNagri = (text: string): string =>
  text.normalize('NFC').replace(/(?:(?![০-৯])\p{Script=Bengali})+/gu, (word) => NAGRI.spell(applied(HEARD, word)));
