/** Changes for a text, one after the other: what to look for, and what to write instead. */
export type Rules = readonly (readonly [found: RegExp, instead: string])[];

export const applied = (rules: Rules, text: string): string =>
  rules.reduce((changed, [found, instead]) => changed.replace(found, instead), text);
