// Serbian in Latin letters. The two alphabets match letter for letter; three letters of Cyrillic have two in Latin.
const LETTERS = new Map(
  Object.entries({
    ...{ а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l' },
    ...{ љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h' },
    ...{ ц: 'c', ч: 'č', џ: 'dž', ш: 'š' },
  }),
);

export const toLatin = (text: string): string =>
  text.replace(/\p{Script=Cyrillic}/gu, (letter, at: number) => {
    const small = letter.toLowerCase();
    const latin = LETTERS.get(small);
    if (!latin) throw new Error(`No Serbian letter: ${letter} in "${text}"`);
    if (letter === small) return latin;
    // "Љубичасти" is "Ljubičasti", but in capitals "ЉУБАВ" is "LJUBAV"
    const inCapitals = /\p{Lu}/u.test(text[at + 1] ?? '');
    return inCapitals ? latin.toUpperCase() : latin[0].toUpperCase() + latin.slice(1);
  });
