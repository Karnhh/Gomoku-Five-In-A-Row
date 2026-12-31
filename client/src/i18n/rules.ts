// Spelling rules as a list of replacements.

/** Changes for a text, one after the other: what to look for, and what to write instead. */
export type Rules = readonly (readonly [found: RegExp, instead: string])[];

/** The text after all these changes. */
export const applied = (rules: Rules, text: string): string =>
  rules.reduce((changed, [found, instead]) => changed.replace(found, instead), text);
