// Urdu in Devanagari, as publishers in India print its poetry and novels for readers who speak it but learned the
// letters of Hindi. Urdu letters leave most short vowels out, so every word is in devanagari.json, with the dots that
// keep apart the sounds Hindi lets run together.
import words from './devanagari.json' with { type: 'json' };

const WORDS: Readonly<Record<string, string>> = words;
/** Words that Urdu letters write alike, by the way ur-Latn/ spells them. */
const ALIKE: Record<string, Record<string, string>> = {
  اس: { is: 'इस', us: 'उस' },
  اسے: { ise: 'इसे', use: 'उसे' },
  اسی: { isi: 'इसी', usi: 'उसी' },
  ان: { in: 'इन', un: 'उन' },
  انہی: { inhi: 'इन्हीं', unhi: 'उन्हीं' },
  انہیں: { inhein: 'इन्हें', unhein: 'उन्हें' },
  اتنا: { itna: 'इतना', utna: 'उतना' },
  اتنے: { itne: 'इतने', utne: 'उतने' },
  ادھر: { idhar: 'इधर', udhar: 'उधर' },
  میں: { mein: 'में', main: 'मैं' },
  ہوں: { hon: 'हों', hoon: 'हूँ' },
  کیا: { kya: 'क्या', kiya: 'किया' },
  گنا: { guna: 'गुना', gina: 'गिना' },
  دور: { door: 'दूर', daur: 'दौर' },
  چھوٹا: { chhota: 'छोटा', chhoota: 'छूटा' },
  چھوٹے: { chhote: 'छोटे', chhoote: 'छूटे' },
  سو: { sau: 'सौ', sue: 'सू' },
};
/** Written apart in Urdu letters and together in these. */
const JOINED =
  /(?<![ऀ-ॿ])(मिनी|नेगा|ऑन|ऑफ़|स्क्रीन|री|अप|वेब|नोट|सॉफ़्ट|शाह|आइस) (?=मैक्स|लाइन|शॉट|प्ले|लोड|साइट|बुक्स|वेयर|मुखी|लैंडी)|(?<=[ऀ-ॿ]) (?=ग[ाीे](?![ऀ-ॿ]))/gu;
/** A word in Arabic letters. */
const WORD = /([\u0621-\u0670\u0672-\u06d3\u200c]+)/gu;
/** The marks of a sentence. */
// prettier-ignore
const MARKS: Record<string, string> = {
  '۔': '।', '،': ',', '؛': ';', '؟': '?', '←': '→', '→': '←',
  // unseen marks that keep formulas from turning around
  '\u2066': '', '\u2069': '',
};

/** Says which of the words written alike each one is, one after the other, by the same text in Latin letters. */
function readingsOf(text: string, roman: string): (word: string) => string | undefined {
  if (!roman) return () => undefined; // a name
  const spoken = roman.toLowerCase().match(/\p{L}+/gu) ?? [];
  const readings = new Map(
    Object.entries(ALIKE).map(([word, ways]) => [
      word,
      spoken.filter((sound) => sound in ways).map((sound) => ways[sound]),
    ]),
  );
  for (const [word, found] of readings) {
    if (found.length !== text.split(WORD).filter((other) => other === word).length) {
      throw new Error(`ur-Latn does not say how "${word}" is read in "${text}"`);
    }
  }
  return (word) => readings.get(word)?.shift();
}

/** An Urdu text in Devanagari. `roman` is the same text in Latin letters. */
export function inDevanagari(text: string, roman = ''): string {
  const readingOf = readingsOf(text, roman);
  return text
    .replace(WORD, (word) => {
      const written = readingOf(word) ?? WORDS[word];
      if (written === undefined) throw new Error(`urdu/devanagari.json has no "${word}"`);
      return written;
    })
    .replace(/[۔،؛؟←→\u2066\u2069]/gu, (mark) => MARKS[mark])
    .replace(/^(\d+)।/, '$1.') // the number of a heading
    .normalize('NFD')
    .replace(JOINED, '$1')
    .normalize('NFC');
}
