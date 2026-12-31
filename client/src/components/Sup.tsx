// Exponents such as 10⁷⁰ are written with Unicode superscripts in the text, which
// keeps the bilingual strings plain. They are drawn with <sup> and ordinary digits:
// in a monospace face every Unicode superscript takes a full-width cell, so "⁷⁰"
// shows a wide gap; <sup> uses the same face's own digits, just smaller.

import type { ReactNode } from 'react';

const PLAIN: Readonly<Record<string, string>> = {
  ...Object.fromEntries([...'⁰¹²³⁴⁵⁶⁷⁸⁹'].map((sign, digit) => [sign, String(digit)])),
  ᵐ: 'm',
  ⁿ: 'n',
  '⁺': '+',
  '⁻': '−',
};
const RUN = new RegExp(`([${Object.keys(PLAIN).join('')}]+)`);

/** Text with every run of superscript characters turned into a <sup>. */
export function sup(text: string): ReactNode {
  // split() keeps what the pattern found, at every odd place
  return text
    .split(RUN)
    .map((part, i) => (i % 2 ? <sup key={i}>{[...part].map((sign) => PLAIN[sign]).join('')}</sup> : part));
}
