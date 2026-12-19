// Exponents such as 10⁷⁰ are written with Unicode superscripts in the text, which
// keeps the bilingual strings plain. They are drawn with <sup> and ordinary digits:
// in a monospace face every Unicode superscript takes a full-width cell, so "⁷⁰"
// shows a wide gap; <sup> uses the same face's own digits, just smaller.

import type { ReactNode } from 'react';

const PLAIN: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  ᵐ: 'm',
  ⁿ: 'n',
  '⁺': '+',
  '⁻': '−',
};
const RUN = /[⁰¹²³⁴⁵⁶⁷⁸⁹ᵐⁿ⁺⁻]+/g;

/** Text with every run of superscript characters turned into a <sup>. */
export function sup(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(RUN)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(<sup key={at}>{[...m[0]].map((c) => PLAIN[c]).join('')}</sup>);
    last = at + m[0].length;
  }
  if (!parts.length) return text;
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
