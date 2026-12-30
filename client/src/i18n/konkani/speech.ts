// How Konkani words in Devanagari are spoken.
import { speaker, type Syllable } from '../devanagari/syllables.ts';

/** Where a word has parts that keep their a's to themselves: "खेळ|गडो", "कर|तना" (while doing), "कर|तलो" (will do). */
const JOINTS = new RegExp(
  [
    '(?<=^खेळ)(?=गड)|(?<=^संकेत)(?=थळ)|(?<=^पाठ्य)(?=पुस्त)|(?<=^वाक्य)(?=रचणूक)|(?<=^अर्द)(?=चाल)|(?<=^बुद्धि)(?=बळ)|(?<=^ब्राव)(?=झर)|(?<=^(?:उप|प्र))(?=करण)',
    '(?=कडेन|कडल्यान)|(?<=^(?:जा|ये|दि|व))(?=तल)',
    '(?<=[क-हळ])(?=[तट](?:ना$|नांय?$|कच$|ल(?:[ािीेो]|्य[ोा])(?:ंच?)?$))',
  ].join('|'),
);

/** Not in "दाखयात" and "दाखयिल्ली", whose verb ends in ya. */
const isVerbInYa = (next: Syllable, after?: Syllable): boolean =>
  next.consonants === 'य' && (next.vowel === 'ि' || (next.vowel === 'ा' && !next.nasal && after?.consonants === 'त'));

/** The words of a text in Devanagari. */
export const WORD = /[ऀ-ॣॱ-ॿ]+/gu;

/** The syllables of a word as it is spoken. */
export const spoken = speaker({ joints: JOINTS, isHeard: isVerbInYa, bare: 'य' });
