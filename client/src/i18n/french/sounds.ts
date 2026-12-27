// How French words sound, for the shorthand that writes sounds. One sign stands for each: small letters mostly for
// themselves, "e" for é and è, "u" for ou, "y" for u, "2" for eu, "W" for oi, "S" for ch, "N" for gn, and "A", "O",
// "I", "U" for an, on, in, un. An e that is not heard, as in "demande", leaves no sign.

const V = '[aàâeéèêëiîïoôuùûüyœ]';
/** A vowel letter in front of n or m is nasal unless a vowel or another n or m follows. */
const NASAL = `(?!${V}|[nm])`;
const SOFT = '(?=[eéèêëiîïy])';

/** From left to right the first rule that fits takes its letters. "^" and "$" are the ends of the word. */
const RULES: readonly (readonly [letters: string, sounds: string])[] = [
  // the ends of words
  ...([
    ['(?:e|es)$', ''],
    ['er$|(?<=i)ers$', 'e'],
    ['(?:ez|et|ed|eds|ets)$', 'e'],
    ['(?<=[vt]i)ents?$', 'I'],
    ['(?<=^(?:ai|for|fer|nom|affir|confir|expri|suppri|consom|résu)m)ent$', ''],
    ['(?<=m)ent$|ents$', 'A'],
    ['ent$', ''],
    ['(?<=[cs])ts?$', 't'],
    ['(?<=[ae])x$', 'ks'],
    ['(?<=n)[cg]s?$', ''],
    ['(?:[tdpszx]|[tdp]s)$', ''],
  ] as const),
  // two or more letters for a vowel
  ...([
    ['eaux?|aux?', 'o'],
    ['ue(?=il)|œu|eû|eu|œ', '2'],
    ['o[uùû]', 'u'],
    [`oin${NASAL}`, 'uI'],
    ['oi|oî', 'W'],
    [`oy(?=${V})`, 'Wi'],
    [`uy(?=${V})`, 'yi'],
    [`[ae]y(?=${V})`, 'ei'],
    [`(?:ai|ei)[nm]${NASAL}`, 'I'],
    [`(?<=[iéy])en(?!c)${NASAL}`, 'I'],
    ['a(?=il(?:l|s?$))', 'a'],
    ['e(?=il(?:l|s?$))', 'e'],
    ['(?<=[aeuœ])(?:ill|ils?$)', 'i'],
    ['(?<=^m)ill', 'il'],
    ['ai|aî|ei', 'e'],
    ['emm(?=ent)', 'am'],
    ['enn(?=[eui])', 'en'],
    [`(?:en|em|an|am)${NASAL}`, 'A'],
    [`(?:in|im|yn|ym)(?!h)${NASAL}`, 'I'],
    ['ompt', 'Ot'],
    [`(?:on|om)${NASAL}`, 'O'],
    ['um$', 'om'],
    [`(?:un|um)${NASAL}`, 'U'],
    [`(?<=[^aeou])ill(?=${V})`, 'ii'],
  ] as const),
  // e
  ...([
    ['[éèêë]', 'e'],
    ['e(?=bb|cc|dd|ff|gg|ll|mm|nn|pp|rr|ss|tt|x)', 'e'],
    [`e(?=(?!ch|ph|th|gn|qu|gu|[bcdfgptv][lr])[^aàâeéèêëiîïoôuùûüyœ]{2})`, 'e'],
    ['e(?=[cflrkmnp]$)', 'e'],
    ['e', ''],
  ] as const),
  // consonants
  ...([
    ['ch(?=[rl])', 'k'],
    ['sch|ch|sh', 'S'],
    [`cc${SOFT}`, 'ks'],
    [`s?c${SOFT}`, 's'],
    ['ç', 's'],
    ['cc|ck|cqu|qu|q|c', 'k'],
    ['ph|ff', 'f'],
    ['th|tt', 't'],
    ['gn', 'N'],
    ['ge(?=[aâoô])', 'j'],
    ['gu(?=[eéèêiîy])', 'g'],
    [`gg${SOFT}`, 'gj'],
    [`g${SOFT}`, 'j'],
    ['gg', 'g'],
    ['h', ''],
    ['(?<!s)t(?=ion|iel|ieux|ial|iau)', 's'],
    [`(?<=${V})s(?=${V})`, 'z'],
    ['ss', 's'],
    [`(?<=^e)xc${SOFT}`, 'ks'],
    [`(?<=^e)xh?(?=${V})`, 'gz'],
    ['x', 'ks'],
    ['w', 'u'],
    ['([bdklmnpr])\\1', '$1'],
  ] as const),
  // vowels and consonants that sound as they are written
  ...([
    ['[aàâ]', 'a'],
    ['[iîïy]', 'i'],
    ['[oô]', 'o'],
    ['[uùûü]', 'y'],
    ['[bdfgjklmnprstvz]', '$&'],
  ] as const),
];

const compiled = RULES.map(([letters, sounds]) => [new RegExp(letters, 'y'), sounds] as const);

/** Words the rules read wrongly. */
const SPOKEN: Record<string, string> = {
  ...{
    les: 'le',
    des: 'de',
    ces: 'se',
    ses: 'se',
    mes: 'me',
    est: 'e',
    cet: 'set',
    six: 'sis',
    dix: 'dis',
    huit: 'yit',
  },
  ...{ sept: 'set', sens: 'sAs', pays: 'pei', souvent: 'suvA', longtemps: 'lOtA', dessus: 'dsy', dessous: 'dsu' },
  ...{ examen: 'egzamI', égyptien: 'ejipsiI', seconde: 'sgOd', secondes: 'sgOd', outil: 'uti', outils: 'uti' },
  ...{
    hiver: 'iver',
    prudent: 'prydA',
    negamax: 'negamaks',
    web: 'ueb',
    zoom: 'zum',
    halloween: 'alouin',
    différent: 'diferA',
    précédent: 'presedA',
  },
  ...{ technique: 'teknik', techniques: 'teknik', lesquelles: 'lekel' },
  // names of languages and scripts
  ...{ archaïque: 'arkaik', maya: 'maia', mayas: 'maia', malayalam: 'malaialam', tahitien: 'taisiI', aceh: 'atSe' },
  ...{ sukhothai: 'sukotai', irulegi: 'irulegi', kandevi: 'kandevi', hunsrik: 'unsrik', wylie: 'uaili', chin: 'tSin' },
};

/** The signs of a word in small letters. */
export function soundsOf(word: string): string {
  if (Object.hasOwn(SPOKEN, word)) return SPOKEN[word];
  let sounds = '';
  for (let at = 0; at < word.length;) {
    const rule = compiled.find(([letters]) => {
      letters.lastIndex = at;
      return letters.test(word);
    });
    if (!rule) throw new Error(`No sound for "${word.slice(at)}" in "${word}"`);
    const [letters, signs] = rule;
    const length = letters.lastIndex - at;
    const taken = word.slice(at, at + length);
    sounds += signs === '$1' ? taken[0] : signs === '$&' ? taken : signs;
    at += length;
  }
  return sounds;
}
