// Tumbuka in its older spelling, still that of newspapers and of many who learned to write at school: "banthu" and
// "chaka", where the official one has "ŵanthu" and "caka".
import { FORMULAS, MARKS } from '../markup.ts';

/** What stays as it is: the marks of a message, formulas and names. */
const KEPT = new RegExp(
  `${MARKS.source}|${FORMULAS.source}|\\b(?:JSON schema|quiescence search|Connect Four|Tic[- ]Tac[- ]Toe|Continuity|Control|Halloween|chess|Neuro-[Ss]ymbolic|neuro-symbolic|symbolic|[Cc]amera|Space|Mac|back|facing|Logic-LM|TypeScript|Vercel)\\b`,
  'gu',
);
const LETTERS: Record<string, string> = { ŵ: 'b', Ŵ: 'B', c: 'ch', C: 'Ch' };

export function inOldSpelling(text: string): string {
  let out = '';
  let at = 0;
  const spell = (part: string) => part.replace(/[ŵŴ]|[cC](?!h)/g, (letter) => LETTERS[letter]);
  for (const kept of text.matchAll(KEPT)) {
    out += spell(text.slice(at, kept.index)) + kept[0];
    at = kept.index + kept[0].length;
  }
  return out + spell(text.slice(at));
}
